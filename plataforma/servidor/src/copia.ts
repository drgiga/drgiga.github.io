// Cópia de segurança do banco (24/12, passo 2 do plano aprovado por Fernando). O servidor monta a cópia inteira e entrega a quem
// tem a chave; quem guarda (o Google Drive da loja) vem buscar todo dia. Assim nada passa pelo GitHub, que é público.
// A Cloudflare já volta o banco no tempo por 30 dias; esta cópia existe para o caso de perder a conta ou o próprio banco.
// Formato: texto compactado (gzip), uma linha JSON por registro, com a contagem no fim. Volta com restaurar-copia.mjs.
import type { Env, Raw } from "./tipos";
import { ErroUsuario, agora, auditar, iguaisSeguro, sha256Hex, tokenAleatorio } from "./util";
import { Est } from "./estado-sync";

export const FORMATO = "drgiga-copia-1";
const CHAVE = "copia:chave", ULTIMA = "copia:ultima", LIGADA = "copia:ligadaEm";
const ATRASO_H = 48;

// Ficam de fora: logins abertos, senhas e segredos (nada disso serve para reconstruir a loja, e vazado abriria o painel).
const FORA = new Set(["sessoes", "tentativas_login", "parceiro_sessoes", "avisos_aparelhos", "convites"]);
// eventos_externos do Olist têm dado de cliente e prazo de guarda de 30 dias (retencao.ts); do Asaas é só o id do pagamento
const SO: Record<string, string> = { estado_sync: "chave NOT LIKE '%:aviso' AND chave NOT LIKE 'copia:%' AND chave NOT IN ('avisos:chave','assistente:chave')", eventos_externos: "origem='asaas'" };
const TROCAR: Record<string, Record<string, string>> = { admins: { senha_hash: "refazer" }, parceiro_acesso: { pin_hash: "refazer" } };
// Tabelas grandes e sem ligação com outras: lidas em partes. Todo o resto sai numa leitura só (mesmo instante para pedido, itens e cliente).
const GRANDES = new Set(["olist_contatos", "olist_pedidos", "olist_pedido_origem", "olist_itens", "auditoria", "movimentos_estoque", "eventos_externos", "avaliacao_fotos"]);
const PARTE = 1000, PARTES: Record<string, number> = { avaliacao_fotos: 10 }; // foto pesa: poucas por vez
// Ajustes que moram no KV (a chave do Olist, que também mora lá, NÃO entra)
const KV_PREFIXOS = ["ajuste:", "dono:", "olist:auto"];

const nome = (t: string) => `"${t.replace(/"/g, '""')}"`;

export async function* linhasDaCopia(env: Env): AsyncGenerator<Raw> {
  const esq = (await env.DB.prepare("SELECT type, name, tbl_name, sql FROM sqlite_master WHERE sql IS NOT NULL ORDER BY rowid").all<Raw>()).results
    .filter((x) => !/^(sqlite_|_cf_)/.test(x.tbl_name));
  yield { formato: FORMATO, em: agora() };
  for (const x of esq) yield { esquema: x.type, sql: x.sql };
  const tabelas = esq.filter((x) => x.type === "table" && !FORA.has(x.name)).map((x) => x.name as string);
  const conta: Record<string, number> = {};
  const linha = (t: string, r: Raw) => {
    const { _linha, ...v } = r;
    for (const [k, novo] of Object.entries(TROCAR[t] ?? {})) if (k in v) v[k] = novo;
    conta[t] = (conta[t] ?? 0) + 1;
    return { t, n: _linha, v };
  };
  const consulta = (t: string) => `SELECT rowid AS _linha, * FROM ${nome(t)} WHERE ${SO[t] ?? "1"}`;
  const juntas = tabelas.filter((t) => !GRANDES.has(t));
  const res = juntas.length ? await env.DB.batch<Raw>(juntas.map((t) => env.DB.prepare(`${consulta(t)} ORDER BY rowid`))) : [];
  for (let i = 0; i < juntas.length; i++) { conta[juntas[i]] = 0; for (const r of res[i].results) yield linha(juntas[i], r); }
  for (const t of tabelas.filter((x) => GRANDES.has(x))) {
    conta[t] = 0;
    for (let de = -1; ;) {
      const p = (await env.DB.prepare(`${consulta(t)} AND rowid > ? ORDER BY rowid LIMIT ${PARTES[t] ?? PARTE}`).bind(de).all<Raw>()).results;
      for (const r of p) yield linha(t, r);
      if (p.length < (PARTES[t] ?? PARTE)) break;
      de = p[p.length - 1]._linha;
    }
  }
  let kv = 0;
  for (const prefix of KV_PREFIXOS) for (let cursor: string | undefined; ;) {
    const l = await env.KV.list({ prefix, cursor });
    for (const k of l.keys) { const v = await env.KV.get(k.name); if (v !== null) { kv++; yield { kv: k.name, v }; } }
    if (l.list_complete) break;
    cursor = l.cursor;
  }
  yield { fim: conta, kv };
}

export function montarCopia(env: Env): ReadableStream<Uint8Array> {
  const it = linhasDaCopia(env), enc = new TextEncoder();
  const texto = new ReadableStream<Uint8Array>({
    async pull(ctl) {
      try {
        let s = "";
        while (s.length < 64_000) {
          const r = await it.next();
          if (r.done) { if (s) ctl.enqueue(enc.encode(s)); ctl.close(); return; }
          s += JSON.stringify(r.value) + "\n";
        }
        ctl.enqueue(enc.encode(s));
      } catch (e) { console.log("copia", e); ctl.error(e); } // corta o arquivo: sem a linha final, quem recebe recusa
    },
  });
  return texto.pipeThrough(new CompressionStream("gzip") as unknown as ReadableWritablePair<Uint8Array, Uint8Array>);
}

async function conferirChave(env: Env, req: Request) {
  const certo = await Est.get(env, CHAVE), veio = (req.headers.get("Authorization") ?? "").replace(/^Bearer /, "");
  if (!certo || !veio || !iguaisSeguro(await sha256Hex(veio), certo)) throw new ErroUsuario("Chave da cópia inválida.", 401);
}

export async function entregarCopia(env: Env, req: Request) {
  await conferirChave(env, req);
  return new Response(montarCopia(env), { headers: { "Content-Type": "application/x-gzip", "Cache-Control": "no-store", "X-Content-Type-Options": "nosniff" } });
}

/** Quem guardou avisa que o arquivo chegou inteiro. Só isso conta como "cópia feita". */
export async function confirmarCopia(env: Env, req: Request, b: Raw) {
  await conferirChave(env, req);
  const bytes = Number(b?.bytes);
  if (!Number.isInteger(bytes) || bytes <= 0) throw new ErroUsuario("Tamanho da cópia inválido.");
  await Est.put(env, ULTIMA, JSON.stringify({ em: agora(), bytes }));
  return { ok: true };
}

/** Chave nova (a anterior para de valer). Só aparece nesta resposta; no banco fica o hash. */
export async function ligarCopia(env: Env, por: string) {
  const chave = tokenAleatorio(32);
  await Est.put(env, CHAVE, await sha256Hex(chave));
  await Est.put(env, LIGADA, agora());
  await auditar(env, por, "copia", "banco", "ligar", null, null);
  return chave;
}
export async function desligarCopia(env: Env, por: string) {
  for (const k of [CHAVE, LIGADA]) await Est.delete(env, k);
  await auditar(env, por, "copia", "banco", "desligar", null, null);
}

export async function situacaoCopia(env: Env, t = Date.now()) {
  const [chave, desde, u] = await Promise.all([Est.get(env, CHAVE), Est.get(env, LIGADA), Est.get(env, ULTIMA)]);
  const ultima = u ? (JSON.parse(u) as { em: string; bytes: number }) : null;
  // conta do que for mais novo: ligou agora e ainda não veio a primeira não é atraso
  const ref = Math.max(Date.parse(desde ?? "") || 0, Date.parse(ultima?.em ?? "") || 0);
  return { ligada: !!chave, ultima, atrasada: !!chave && t - ref > ATRASO_H * 3_600_000 };
}
