// Painel do parceiro (22/12): link particular + PIN, só leitura. Fernando: ver o necessário das vendas e do crédito, e nada além.
// A resposta é montada campo a campo aqui (contaDoParceiro). Nunca repassar o objeto de listarParceiros: ele traz o nome do cliente,
// a chave Pix, a anotação do pagamento e quem registrou. Também ficam de fora: itens comprados, número do pedido, custo e outros parceiros.
import type { Env, Raw } from "./tipos";
import { ErroUsuario, agora, auditar, sha256Hex, tokenAleatorio } from "./util";
import { hashSenha, conferirSenha } from "./auth";
import { CLIENTES, listarParceiros } from "./parceiros";

const DIAS = 30, POR_VEZ = 5, MAX_FALHAS = 20, ESPERA_MIN = 15;
const semAcesso = () => new ErroUsuario("Este acesso não está funcionando. Fale com a loja.", 404);
const config = async (env: Env, k: string): Promise<any> => { const r = await env.DB.prepare("SELECT valor FROM config WHERE chave=?").bind(k).first<{ valor: string }>(); return r ? JSON.parse(r.valor) : null; };
const doCupom = async (env: Env, codigo: string) => ((await config(env, "cupons")) ?? []).find((c: Raw) => String(c.codigo).toUpperCase() === codigo) as Raw | undefined;
const primeiro = (nome: string) => nome.trim().split(/\s+/)[0];

function pinNovo() {
  for (;;) {
    const n = crypto.getRandomValues(new Uint32Array(1))[0];
    if (n >= 4_294_000_000) continue; // sem isso alguns números sairiam mais que outros
    const p = String(n % 1_000_000).padStart(6, "0");
    if (new Set(p).size >= 4 && !"01234567890".includes(p) && !"09876543210".includes(p)) return p;
  }
}

// ----- lado da loja (painel do Fernando) -----
/** Situação do acesso de cada parceiro. Sem a migração 0026 no banco, o resto da tela continua funcionando. */
export async function acessosParceiros(env: Env, origem: string): Promise<Record<number, Raw>> {
  try {
    const r = await env.DB.prepare("SELECT parceiro_id, token, ativo, falhas, ultimo_acesso FROM parceiro_acesso").all<Raw>();
    return Object.fromEntries(r.results.map((a) => [a.parceiro_id, { link: `${origem}/parceiro/#${a.token}`, ativo: !!a.ativo, travado: a.falhas >= MAX_FALHAS, ultimo: a.ultimo_acesso }]));
  } catch (e) { console.log("acesso dos parceiros", e); return {}; }
}
/** criar | pin | bloquear | liberar. O PIN só aparece nesta resposta; depois fica apenas o hash. */
export async function mudarAcesso(env: Env, id: number, acao: string, por: string, origem: string) {
  const p = await env.DB.prepare("SELECT tipo FROM parceiros WHERE id=?").bind(id).first<{ tipo: string }>();
  if (!p) throw new ErroUsuario("Parceiro não encontrado.", 404);
  if (p.tipo === CLIENTES) throw new ErroUsuario("O link dos clientes antigos não gera ganho, então não tem painel.", 400);
  const a = await env.DB.prepare("SELECT token FROM parceiro_acesso WHERE parceiro_id=?").bind(id).first<{ token: string }>();
  const derrubar = env.DB.prepare("DELETE FROM parceiro_sessoes WHERE parceiro_id=?").bind(id);
  let pin: string | undefined, token = a?.token;
  if (acao === "criar") {
    if (a) throw new ErroUsuario("Esse parceiro já tem acesso.", 409);
    pin = pinNovo(); token = tokenAleatorio();
    await env.DB.prepare("INSERT INTO parceiro_acesso (parceiro_id, token, pin_hash, criado_em) VALUES (?,?,?,?)").bind(id, token, await hashSenha(pin), agora()).run();
  } else if (!a) throw new ErroUsuario("Esse parceiro ainda não tem acesso.", 409);
  else if (acao === "pin") {
    pin = pinNovo();
    await env.DB.batch([env.DB.prepare("UPDATE parceiro_acesso SET pin_hash=?, falhas=0, bloqueado_ate=NULL WHERE parceiro_id=?").bind(await hashSenha(pin), id), derrubar]);
  } else if (acao === "bloquear") await env.DB.batch([env.DB.prepare("UPDATE parceiro_acesso SET ativo=0 WHERE parceiro_id=?").bind(id), derrubar]);
  else if (acao === "liberar") await env.DB.prepare("UPDATE parceiro_acesso SET ativo=1 WHERE parceiro_id=?").bind(id).run();
  else throw new ErroUsuario("Ação desconhecida.");
  await auditar(env, por, "parceiro", String(id), "painel do parceiro: " + acao, null, null);
  return { ok: true, link: `${origem}/parceiro/#${token}`, ...(pin ? { pin } : {}) };
}

// ----- lado do parceiro -----
async function acharAcesso(env: Env, token: unknown) {
  const t = String(token ?? "");
  const a = /^[\w-]{40,50}$/.test(t) ? await env.DB.prepare("SELECT a.parceiro_id, a.pin_hash, p.nome, p.cupom FROM parceiro_acesso a JOIN parceiros p ON p.id=a.parceiro_id WHERE a.token=? AND a.ativo=1").bind(t).first<Raw>() : null;
  if (!a) throw semAcesso();
  return a;
}
const lojaPublica = async (env: Env) => { const l = (await config(env, "loja")) ?? {}; return { nome: l.nome ?? "", whatsapp: l.whatsappNumero ?? "", logo: l.logo ? `${env.SITE_URL}/${l.logo}` : null }; };
const fotoDe = (env: Env, c?: Raw) => (c?.pagina?.foto ? `${env.SITE_URL}/${c.pagina.foto}` : null);

/** Antes do PIN: só o primeiro nome, a foto que já é pública na página dele e o WhatsApp da loja. */
export async function portaParceiro(env: Env, token: unknown) {
  const a = await acharAcesso(env, token);
  return { nome: primeiro(a.nome), foto: fotoDe(env, await doCupom(env, a.cupom)), loja: await lojaPublica(env) };
}
export async function entrarParceiro(env: Env, token: unknown, pin: unknown) {
  const a = await acharAcesso(env, token), t = agora();
  if (!/^\d{6}$/.test(String(pin ?? ""))) throw new ErroUsuario("O PIN tem 6 números.", 400, "pin");
  // conta a tentativa ANTES de conferir: muitos pedidos ao mesmo tempo não ganham tentativas extras
  const r = await env.DB.prepare(`UPDATE parceiro_acesso SET falhas=falhas+1, bloqueado_ate=CASE WHEN (falhas+1)%${POR_VEZ}=0 THEN ? ELSE bloqueado_ate END
    WHERE parceiro_id=? AND ativo=1 AND falhas<${MAX_FALHAS} AND (bloqueado_ate IS NULL OR bloqueado_ate<=?) RETURNING falhas`)
    .bind(new Date(Date.now() + ESPERA_MIN * 60_000).toISOString(), a.parceiro_id, t).first<{ falhas: number }>();
  if (!r) {
    const s = await env.DB.prepare("SELECT falhas FROM parceiro_acesso WHERE parceiro_id=?").bind(a.parceiro_id).first<{ falhas: number }>();
    throw new ErroUsuario((s?.falhas ?? 0) >= MAX_FALHAS ? "Acesso travado por segurança. Peça um PIN novo para a loja." : `Muitas tentativas. Espere ${ESPERA_MIN} minutos e tente de novo.`, 429);
  }
  if (!(await conferirSenha(String(pin), a.pin_hash))) throw new ErroUsuario(r.falhas % POR_VEZ === POR_VEZ - 1 ? "PIN incorreto. Você tem mais 1 tentativa." : "PIN incorreto. Confira e tente de novo.", 401, "pin");
  const sessao = tokenAleatorio();
  const res = await env.DB.batch([
    env.DB.prepare("DELETE FROM parceiro_sessoes WHERE parceiro_id=? AND expira_em<=?").bind(a.parceiro_id, t),
    // só entra se o PIN e o acesso continuam os mesmos: trocar ou bloquear no meio do caminho vale na hora
    env.DB.prepare("INSERT INTO parceiro_sessoes (token_hash, parceiro_id, expira_em) SELECT ?, parceiro_id, ? FROM parceiro_acesso WHERE parceiro_id=? AND pin_hash=? AND ativo=1")
      .bind(await sha256Hex(sessao), new Date(Date.now() + DIAS * 864e5).toISOString(), a.parceiro_id, a.pin_hash),
    env.DB.prepare("UPDATE parceiro_acesso SET falhas=0, bloqueado_ate=NULL, ultimo_acesso=? WHERE parceiro_id=? AND pin_hash=?").bind(t, a.parceiro_id, a.pin_hash),
  ]);
  if (!res[1].meta.changes) throw semAcesso();
  return sessao;
}
export const cookieParceiro = (t: string, max = DIAS * 86400) => `dg_parceiro=${t}; Path=/api/parceiro; HttpOnly; Secure; SameSite=Strict; Max-Age=${max}`;
const sessaoDe = (req: Request) => /(?:^|;\s*)dg_parceiro=([\w-]+)/.exec(req.headers.get("Cookie") ?? "")?.[1];
export async function sairParceiro(env: Env, req: Request) {
  const s = sessaoDe(req);
  if (s) await env.DB.prepare("DELETE FROM parceiro_sessoes WHERE token_hash=?").bind(await sha256Hex(s)).run();
}

const diaLocal = (iso: string) => new Date(Date.parse(iso) - 3 * 3600_000).toISOString().slice(0, 10); // Recife, sem horário de verão
export async function contaDoParceiro(env: Env, req: Request, token: unknown) {
  const s = sessaoDe(req);
  // o link aberto e a sessão precisam ser do mesmo parceiro
  const a = s ? await env.DB.prepare("SELECT s.parceiro_id AS id FROM parceiro_sessoes s JOIN parceiro_acesso a ON a.parceiro_id=s.parceiro_id WHERE s.token_hash=? AND s.expira_em>? AND a.ativo=1 AND a.token=?")
    .bind(await sha256Hex(s), agora(), String(token ?? "")).first<{ id: number }>() : null;
  if (!a) throw new ErroUsuario("Digite seu PIN.", 401);
  const [[p], loja] = await Promise.all([listarParceiros(env, a.id), lojaPublica(env)]);
  if (!p) throw semAcesso();
  const c = await doCupom(env, p.cupom), ligado = !!c && c.ativo !== false, pagina = ligado ? c!.pagina : null;
  const pcts: number[] = c?.tipo === "percent" ? (Array.isArray(c.skus) ? c.skus.map((k: string) => c.pcts?.[k] ?? c.valor) : [c.valor]) : [];
  const meses: Record<string, Raw> = {};
  const vendas = p.vendas.map((v) => {
    const dia = diaLocal(v.em), m = (meses[dia.slice(0, 7)] ??= { mes: dia.slice(0, 7), vendas: 0, compras: 0, credito: 0 });
    if (v.base > 0) m.vendas++; m.compras += v.base; m.credito += v.credito;
    return { dia, compra: v.base, credito: v.credito, liberado: v.liberado, ...(v.devolvido ? { devolvido: v.devolvido } : {}), ...(v.proprio ? { proprio: true } : {}) };
  });
  return {
    nome: p.nome, primeiro: primeiro(p.nome), tipo: p.tipo, recebe: p.recebe, foto: fotoDe(env, c), loja,
    linha: p.recebe === "pix" ? "" : String(c?.pagina?.marca ?? ""), // onde o crédito vale (Fernando, 28/12: só na linha do parceiro)
    pct: p.pct, saldo: p.saldo, aLiberar: p.aLiberar, usado: p.usado,
    meses: Object.values(meses).sort((x, y) => (x.mes < y.mes ? -1 : 1)), vendas: vendas.slice(0, 500),
    usos: p.usos.filter((u) => !u.desfeito).map((u) => ({ dia: diaLocal(u.em), valor: u.valor, forma: u.forma })),
    indicar: pagina ? { cupom: p.cupom, link: `${env.SITE_URL}/?nutri=${encodeURIComponent(p.cupom)}`, marca: pagina.marca ?? "", desconto: Math.max(...pcts), ate: Math.min(...pcts) < Math.max(...pcts), pagina: true }
      // cupom da loja toda, sem página: o cliente digita o código no site
      : ligado && pcts.length ? { cupom: p.cupom, link: `${env.SITE_URL}/`, marca: "", desconto: Math.max(...pcts), ate: Math.min(...pcts) < Math.max(...pcts), pagina: false } : null,
    produtos: p.recebe === "pix" ? [] : await cabemNoSaldo(env, p.saldo, c?.pagina?.marca),
  };
}
/** "Seu crédito já paga": até 3 produtos à venda na loja, com foto e estoque, pelo preço que já é público. */
async function cabemNoSaldo(env: Env, saldo: number, marca?: string) {
  if (saldo <= 0) return [];
  const r = await env.DB.prepare(`SELECT nome, COALESCE(preco_promo, preco) AS preco, json_extract(extra,'$.img') AS img FROM produtos
    WHERE ativo=1 AND CASE WHEN EXISTS (SELECT 1 FROM variacoes v WHERE v.produto_id=produtos.id)
      THEN EXISTS (SELECT 1 FROM variacoes v WHERE v.produto_id=produtos.id AND v.ativo=1 AND (v.estoque IS NULL OR v.estoque-v.reservado>0)) ELSE (estoque IS NULL OR estoque-reservado>0) END AND COALESCE(preco_promo, preco)<=? AND json_extract(extra,'$.img') IS NOT NULL ${marca ? "AND marca=?" : ""} ORDER BY 2 DESC LIMIT 3`).bind(saldo, ...(marca ? [marca] : [])).all<Raw>();
  return r.results.map((x) => ({ nome: String(x.nome).replace(marca ? new RegExp(`\\s*[-/]\\s*${marca.replace(/[^\p{L}\p{N} ]/gu, ".")}\\s*$`, "iu") : /$^/, ""), preco: x.preco, foto: `${env.SITE_URL}/${x.img}` }));
}
