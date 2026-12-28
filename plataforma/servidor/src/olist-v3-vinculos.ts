// Venda ligada ao cadastro certo (28/12, Fernando: cliente que já comprou aparecia em "Nunca compraram"). A v2 não diz de
// qual cadastro é a venda: só repete nome, CPF, celular..., que quase sempre vêm vazios na venda do balcão. A lista de
// vendas da v3 traz o número interno do cadastro (cliente.id). Uma vez por dia, aos poucos, esta volta lê todas as vendas e
// todos os cadastros; assim também acompanha cadastros que foram juntados ou excluídos lá. SÓ LÊ o Olist.
import { Est } from "./estado-sync";
import { temEsquema } from "./esquema";
import { olist } from "./olist";
import { gravarOrigens, horaOlist } from "./olist-v3-prova";
import { agora } from "./util";
import type { Env, Raw } from "./tipos";

interface Volta { fase: "pedidos" | "contatos" | "sumidos" | "fim"; off: number; ini: string; fim?: string }
const CHAVE = "olist3:vinculos", DE_NOVO_MS = 20 * 3_600_000;
const txt = (v: unknown) => String(v ?? "").trim() || null;

/** Um passo (1 pergunta ao Olist). Devolve quantas perguntas fez; 0 = nada a fazer agora. */
export async function passoVinculos(env: Env): Promise<number> {
  if (!(await temEsquema(env, "vinculo"))) return 0;
  const g = await Est.get(env, CHAVE), nova = (): Volta => ({ fase: "pedidos", off: 0, ini: agora() });
  let v: Volta = g ? JSON.parse(g) : nova();
  if (v.fase === "fim") { if (Date.now() - Date.parse(v.fim!) < DE_NOVO_MS) return 0; v = nova(); }
  const guarda = (x: Volta) => Est.put(env, CHAVE, JSON.stringify(x));

  if (v.fase === "sumidos") { // não veio na lista: pergunta um por um antes de dizer que não existe mais
    const c = await env.DB.prepare("SELECT olist_id FROM olist_contatos WHERE visto_em IS NOT ? AND sumiu_em IS NULL AND COALESCE(situacao,'') NOT LIKE 'E%' LIMIT 1").bind(v.ini).first<Raw>();
    if (!c) { await guarda({ ...v, fase: "fim", fim: agora() }); return 0; }
    let existe = true;
    try { existe = (await olist(env, "GET", `/contatos/${c.olist_id}`)).situacao !== "E"; }
    catch (e: any) { if (/→ 404/.test(String(e?.message))) existe = false; else if (!/→ 4\d\d/.test(String(e?.message))) throw e; }
    await env.DB.prepare("UPDATE olist_contatos SET visto_em=?1, sumiu_em=?2 WHERE olist_id=?3").bind(v.ini, existe ? null : agora(), c.olist_id).run();
    return 1;
  }

  const ped = v.fase === "pedidos";
  const pg = await olist(env, "GET", ped ? `/pedidos?dataInicial=2000-01-01&dataFinal=${horaOlist(Date.now()).slice(0, 10)}&limit=100&offset=${v.off}` : `/contatos?limit=100&offset=${v.off}`);
  const l = (pg?.itens ?? []) as Raw[], total = Number(pg?.paginacao?.total ?? NaN);
  if (ped) await gravarOrigens(env, l); else await gravarCadastros(env, l, v.ini);
  const fim = Number.isFinite(total) ? v.off + l.length >= total : l.length < 100;
  if (fim && (l.length || v.off)) await guarda({ ...v, fase: ped ? "contatos" : "sumidos", off: 0 });
  else if (!l.length) await guarda({ ...v, off: 0 }); // vazio no meio não prova nada: recomeça esta lista
  else await guarda({ ...v, off: v.off + Math.max(1, l.length - 5) }); // sobra entre as páginas: item que sai da lista no meio não faz pular outro
  return 1;
}

/** Marca os que existem e guarda os que faltavam aqui (a ficha completa vem depois, pela v2). */
async function gravarCadastros(env: Env, l: Raw[], ini: string) {
  const ok = l.filter((c) => Number(c.id) > 0 && c.situacao !== "E"), t = agora();
  if (!ok.length) return;
  await env.DB.batch(ok.map((c) => env.DB.prepare(`INSERT INTO olist_contatos (olist_id, codigo, nome, fantasia, tipo, cpf_cnpj, fone, celular, email, cep, endereco, numero, complemento, bairro, cidade, uf, situacao, vendedor, criado, lido_em, visto_em)
    VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?) ON CONFLICT(olist_id) DO UPDATE SET visto_em=excluded.visto_em, sumiu_em=NULL`)
    .bind(Number(c.id), txt(c.codigo), txt(c.nome), txt(c.fantasia), txt(c.tipoPessoa), txt(c.cpfCnpj), txt(c.telefone), txt(c.celular), txt(c.email), txt(c.endereco?.cep), txt(c.endereco?.endereco), txt(c.endereco?.numero), txt(c.endereco?.complemento),
      txt(c.endereco?.bairro), txt(c.endereco?.municipio), txt(c.endereco?.uf), "A", txt(c.vendedor?.nome), txt(c.dataCriacao)?.slice(0, 10) ?? null, t, ini)));
}
