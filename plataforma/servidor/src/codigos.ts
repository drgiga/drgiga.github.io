// Códigos de barras cadastrados no painel (23/12). O do Olist continua em produtos.ean / variacoes.ean; o do painel fica por cima.
import type { Env } from "./tipos";
import { ErroUsuario, agora, auditar } from "./util";

type Raw = Record<string, any>;
/** Mesmo código com ou sem os zeros da frente (UPC de 12 números = EAN de 13 com zero antes). */
export const codigoIgual = (c: unknown) => String(c ?? "").trim().replace(/^0+/, "");
/** Código de barras de produto (8, 12, 13 ou 14 números) com o número verificador certo. */
export function codigoValido(c: string) {
  if (!/^(\d{8}|\d{12,14})$/.test(c)) return false;
  let t = 0;
  for (let i = c.length - 2, k = 3; i >= 0; i--, k = 4 - k) t += Number(c[i]) * k;
  return (10 - (t % 10)) % 10 === Number(c[c.length - 1]);
}
const chave = (id: unknown, rotulo: unknown) => `${id}|${rotulo ?? ""}`;

/** Códigos do painel por produto e sabor. Banco ainda sem a migração 0030: nenhum. */
export async function codigosDoPainel(env: Env) {
  const m = new Map<string, string>();
  try {
    for (const x of (await env.DB.prepare("SELECT produto_id, rotulo, ean FROM codigos_painel").all<Raw>()).results) m.set(chave(x.produto_id, x.rotulo), x.ean);
  } catch (e) { if (!/no such table/i.test(String(e))) throw e; }
  return { de: (id: unknown, rotulo: unknown, olist: unknown) => m.get(chave(id, rotulo)) ?? (olist as string | null) ?? null };
}

/** Grava os códigos mudados de um produto: { rótulo do sabor ("" = produto sem sabores): código }. Vazio volta ao do Olist. */
export async function salvarCodigos(env: Env, id: number, corpo: Raw, por: string) {
  const pedidos = Object.entries(corpo?.codigos ?? {}).map(([r, c]) => [r, String(c ?? "").trim()] as const);
  if (!pedidos.length || pedidos.length > 100) throw new ErroUsuario("Nenhum código para salvar.");
  const [ps, vs, painel] = await Promise.all([
    env.DB.prepare("SELECT id, nome, ean FROM produtos").all<Raw>(),
    env.DB.prepare("SELECT produto_id, rotulo, ean FROM variacoes").all<Raw>(),
    codigosDoPainel(env),
  ]);
  const nome = new Map(ps.results.map((p) => [p.id, String(p.nome)]));
  if (!nome.has(id)) throw new ErroUsuario("Produto não encontrado.", 404);
  const comSabor = new Set(vs.results.map((v) => v.produto_id));
  const itens = [...ps.results.filter((p) => !comSabor.has(p.id)).map((p) => ({ id: p.id, rotulo: "", olist: p.ean })), ...vs.results.map((v) => ({ id: v.produto_id, rotulo: v.rotulo, olist: v.ean }))];
  const novo = new Map(pedidos.map(([r, c]) => [chave(id, r), c]));
  for (const [r, c] of pedidos) {
    if (!itens.some((i) => i.id === id && i.rotulo === r)) throw new ErroUsuario(`Sabor não encontrado: ${r || "produto"}.`, 404);
    if (!c) continue;
    if (!codigoValido(c)) throw new ErroUsuario(`Código incompleto ou digitado errado: ${c}`);
    const outro = itens.find((i) => !(i.id === id && i.rotulo === r) && codigoIgual(novo.get(chave(i.id, i.rotulo)) ?? painel.de(i.id, i.rotulo, i.olist)) === codigoIgual(c));
    if (outro) throw new ErroUsuario(`Este código já é de ${nome.get(outro.id)}${outro.rotulo ? " · " + outro.rotulo : ""}.`, 409);
  }
  const antes: Raw = {}, st: D1PreparedStatement[] = [];
  for (const [r, c] of pedidos) {
    const i = itens.find((x) => x.id === id && x.rotulo === r)!;
    antes[r] = painel.de(id, r, i.olist);
    // igual ao do Olist (ou apagado): não precisa ficar por cima
    if (!c || codigoIgual(c) === codigoIgual(i.olist)) st.push(env.DB.prepare("DELETE FROM codigos_painel WHERE produto_id=? AND rotulo=?").bind(id, r));
    else st.push(env.DB.prepare("INSERT INTO codigos_painel (produto_id, rotulo, ean, em, por) VALUES (?,?,?,?,?) ON CONFLICT(produto_id, rotulo) DO UPDATE SET ean=excluded.ean, em=excluded.em, por=excluded.por").bind(id, r, c, agora(), por));
  }
  await env.DB.batch(st);
  await auditar(env, por, "produto", String(id), "código de barras", antes, Object.fromEntries(pedidos));
  const depois = await codigosDoPainel(env);
  return { ok: true, codigos: Object.fromEntries(pedidos.map(([r]) => [r, depois.de(id, r, itens.find((x) => x.id === id && x.rotulo === r)!.olist) ?? ""])) };
}
