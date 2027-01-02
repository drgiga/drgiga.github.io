// Trocar o sabor no meio da separação (Fernando, 02/01/2027): acabou na prateleira e o cliente topou outro do mesmo produto.
// O valor do pedido não muda: se o preço for diferente, a loja combina com o cliente. Nada é escrito no Olist.
import { Est } from "./estado-sync";
import { espelhoAtivo } from "./espelho-site";
import { ErroUsuario, agora, auditar } from "./util";
import type { Env, Raw } from "./tipos";

const MUDOU = "Este pedido acabou de ser alterado por outra pessoa ou pelo sistema. Atualize a tela e confira.";
const ACABOU = "estoque:acabou";

/** Marcado como acabado na separação enquanto o Olist ainda conta alguma unidade: a loja fica sem ele só enquanto o número de lá for o mesmo.
 *  Guarda, por "produto|sabor", o número que o Olist mostrava e o que ele vai mostrar quando a venda já lançada for corrigida.
 *  Qualquer outro número quer dizer que alguém acertou o estoque lá: a marca sai sozinha. A tela Produtos mostra a lista e devolve à loja. */
type Marcas = Record<string, number[]>;
const lerMarcas = async (env: Env): Promise<Marcas> => JSON.parse((await Est.get(env, ACABOU)) ?? "{}");
export async function acabados(env: Env) {
  const m = await lerMarcas(env);
  return { esconde: (chave: string, d: number) => !!m[chave]?.includes(d), vale: (chave: string, d: number) => !m[chave] || m[chave].includes(d) };
}
export async function soltarAcabados(env: Env, chaves: string[]) {
  if (!chaves.length) return;
  const m = await lerMarcas(env), antes = Object.keys(m).length;
  for (const k of chaves) delete m[k];
  if (Object.keys(m).length !== antes) await Est.put(env, ACABOU, JSON.stringify(m));
}
const noOlistAgora = async (env: Env) => { const { conferirOlistV2 } = await import("./olist-v2"); return new Map((await conferirOlistV2(env)).pares.map((x) => [`${x.produtoId}|${x.rotulo ?? ""}`, x])); };
/** O que está fora da loja por ter acabado na separação, para a tela Produtos. */
export async function listarAcabados(env: Env) {
  const m = await lerMarcas(env), ch = Object.keys(m); if (!ch.length) return [];
  const ol = await noOlistAgora(env);
  return ch.map((k) => { const x = ol.get(k); return { produto: Number(k.split("|")[0]), sabor: k.slice(k.indexOf("|") + 1), nome: x?.nome ?? "", noOlist: x?.noOlist ?? m[k][0] }; });
}
/** "Devolver à loja": volta a valer o número do Olist, na hora. */
export async function devolverALoja(env: Env, b: Raw, por: string) {
  const id = Number(b?.produto), sabor = String(b?.sabor ?? ""), k = `${id}|${sabor}`;
  if (!(await lerMarcas(env))[k]) return { ok: true, igual: true };
  const x = (await noOlistAgora(env)).get(k), v = await env.DB.prepare("SELECT estoque, reservado FROM variacoes WHERE produto_id=? AND rotulo=?").bind(id, sabor).first<Raw>();
  await soltarAcabados(env, [k]);
  const antes = Number(v?.estoque ?? 0), fica = Math.max(Number(v?.reservado ?? 0), Number(x?.noOlist ?? antes));
  if (v && fica !== antes) await env.DB.batch([
    env.DB.prepare("UPDATE variacoes SET estoque=MAX(reservado,?) WHERE produto_id=? AND rotulo=?").bind(fica, id, sabor),
    env.DB.prepare("INSERT INTO movimentos_estoque (produto_id, rotulo, tipo, quantidade, delta, antes, depois, motivo, por, em, olist_status) VALUES (?,?,'B',?,?,?,?,'Devolvido à loja: não tinha acabado',?,?,'so_site')").bind(id, sabor, fica, fica - antes, antes, fica, por, agora())]);
  await auditar(env, por, "estoque", k, "devolver à loja", antes, fica);
  return { ok: true, estoque: fica };
}
/** O estoque vem do Olist e o painel não escreve lá: zerar aqui seria desfeito na próxima leitura sem a marca. */
const seguemOlist = async (env: Env) => env.OLIST_ESCRITA !== "ligado" && ((await Est.get(env, "olist2:auto")) === "1" || !!(await env.KV.get("olist:tokens")));

async function linhaDoPedido(env: Env, id: string, pos: unknown) {
  const n = Number(pos), p = await env.DB.prepare("SELECT id, numero, situacao, controla_estoque, teste FROM pedidos WHERE id=?").bind(id).first<Raw>();
  if (!p) throw new ErroUsuario("Pedido não encontrado.", 404);
  if (p.situacao !== "separando") throw new ErroUsuario("Só dá para trocar o sabor enquanto o pedido está em Separando.", 409);
  const i = Number.isInteger(n) && n >= 0 ? (await env.DB.prepare("SELECT * FROM pedido_itens WHERE pedido_id=? ORDER BY linha LIMIT 1 OFFSET ?").bind(id, n).first<Raw>()) : null;
  if (!i) throw new ErroUsuario("Produto não encontrado neste pedido.", 404);
  if (!i.variacao) throw new ErroUsuario("Este produto não tem outra opção para trocar.", 409);
  return { p, i };
}
// mesma ordem da loja (preco.ts): promoção do sabor, preço do sabor, promoção do produto, preço do produto
const preco = (v: Raw, p: Raw) => Number(v.preco_promo ?? v.preco ?? p.preco_promo ?? p.preco ?? 0);

/** Os outros sabores do mesmo produto com estoque livre, e quanto mudam no preço de hoje (por unidade). */
export async function opcoesDeTroca(env: Env, id: string, pos: unknown) {
  const { p, i } = await linhaDoPedido(env, id, pos);
  const prod = await env.DB.prepare("SELECT preco, preco_promo FROM produtos WHERE id=?").bind(i.produto_id).first<Raw>();
  const vs = (await env.DB.prepare("SELECT rotulo, preco, preco_promo, estoque, reservado, ativo FROM variacoes WHERE produto_id=? ORDER BY ordem, rotulo").bind(i.produto_id).all<Raw>()).results;
  const de = vs.find((v) => v.rotulo === i.variacao), base = de ? preco(de, prod ?? {}) : null;
  // o que este pedido já tirou do estoque volta com a troca: conta para saber se a loja ainda mostraria o sabor antigo
  const volta = p.controla_estoque !== 0 ? Number(i.quantidade) : 0;
  return { de: i.variacao, q: i.quantidade, naLoja: !(await espelhoAtivo(env)) && !!de?.ativo && Number(de.estoque ?? 0) - Number(de.reservado ?? 0) + volta > 0,
    opcoes: vs.filter((v) => v.rotulo !== i.variacao && v.ativo && Number(v.estoque ?? 0) - Number(v.reservado ?? 0) > 0)
      .map((v) => ({ sabor: v.rotulo, livre: Number(v.estoque) - Number(v.reservado), dif: base == null ? 0 : preco(v, prod ?? {}) - base })) };
}

/** `venda` = número da venda do Olist ligada ao pedido, quando já existe: o painel lembra de trocar lá também. */
export async function trocarSabor(env: Env, id: string, b: Raw, por: string, venda: () => Promise<string | null>) {
  const { p, i } = await linhaDoPedido(env, id, b?.pos), q = Number(b?.q), para = String(b?.para ?? "");
  if (b?.de !== i.variacao) throw new ErroUsuario(MUDOU, 409); // a tela mostrava outro sabor: não troca a linha errada
  if (b?.aceitou !== true) throw new ErroUsuario("Confirme que o cliente aceitou a troca.");
  if (!Number.isInteger(q) || q < 1 || q > i.quantidade) throw new ErroUsuario("Quantidade inválida.", 400, "quantidade");
  const op = (await opcoesDeTroca(env, id, b.pos)).opcoes.find((o) => o.sabor === para);
  if (!op) throw new ErroUsuario("Este sabor não está mais disponível. Escolha outro.", 409);
  if (op.livre < q) throw new ErroUsuario(`Só ${op.livre === 1 ? "tem 1 unidade" : `tem ${op.livre} unidades`} de ${para}.`, 409, "quantidade");
  const e = await env.DB.prepare("SELECT estado, tentou_em, olist_id, olist_numero FROM olist_envios WHERE pedido_id=?").bind(id).first<Raw>().catch(() => null);
  if (e && ["enviando", "incerto"].includes(e.estado)) throw new ErroUsuario("Este pedido está sendo enviado ao Olist agora. Tente de novo em um minuto.", 409);
  const nVenda = e?.olist_id ? String(e.olist_numero ?? "") : e && !e.tentou_em ? null : await venda(), noOlist = !!e?.olist_id || !!e?.tentou_em || nVenda != null;

  const t = agora(), novo = await env.DB.prepare("SELECT sku FROM variacoes WHERE produto_id=? AND rotulo=?").bind(i.produto_id, para).first<Raw>();
  // tudo no mesmo lote: cada comando confere que a linha e a etapa ainda são as que a pessoa viu
  const GUARDA = "EXISTS (SELECT 1 FROM pedido_itens x JOIN pedidos d ON d.id=x.pedido_id WHERE x.pedido_id=?4 AND x.linha=?5 AND x.variacao=?6 AND x.quantidade=?7 AND d.situacao='separando' AND NOT EXISTS (SELECT 1 FROM olist_envios o WHERE o.pedido_id=d.id AND o.estado IN ('enviando','incerto')))";
  const g = [id, i.linha, i.variacao, i.quantidade], st: D1PreparedStatement[] = [];
  const acabou = b.acabou === true && !(await espelhoAtivo(env)), segue = acabou && (await seguemOlist(env)), baixa = p.controla_estoque !== 0;
  const antes = await env.DB.prepare("SELECT estoque, reservado FROM variacoes WHERE produto_id=? AND rotulo=?").bind(i.produto_id, i.variacao).first<Raw>();
  if (baixa) {
    // o CHECK do banco (reservado <= estoque) derruba o lote se o sabor novo acabou de ser vendido
    st.push(env.DB.prepare(`UPDATE variacoes SET estoque=estoque-?1 WHERE produto_id=?2 AND rotulo=?3 AND ${GUARDA}`).bind(q, i.produto_id, para, ...g));
    st.push(env.DB.prepare(`UPDATE variacoes SET estoque=estoque+?1 WHERE produto_id=?2 AND rotulo=?3 AND estoque IS NOT NULL AND ${GUARDA}`).bind(q, i.produto_id, i.variacao, ...g));
  }
  if (acabou && antes?.estoque != null) {
    const tinha = Number(antes.estoque) + (baixa ? q : 0), fica = Number(antes.reservado);
    st.push(env.DB.prepare(`UPDATE variacoes SET estoque=reservado+0*?1 WHERE produto_id=?2 AND rotulo=?3 AND ${GUARDA}`).bind(q, i.produto_id, i.variacao, ...g));
    if (tinha !== fica) st.push(env.DB.prepare("INSERT INTO movimentos_estoque (produto_id, rotulo, tipo, quantidade, delta, antes, depois, motivo, por, em, olist_status) SELECT ?,?,'B',?,?,?,?,?,?,?,? WHERE changes()>0")
      .bind(i.produto_id, i.variacao, fica, fica - tinha, tinha, fica, `Acabou na separação do pedido nº ${p.numero}`, por, t, segue ? "so_site" : "sem_olist"));
  }
  const todo = q === i.quantidade, pos = st.length;
  st.push(todo
    ? env.DB.prepare("UPDATE pedido_itens SET variacao=?1, sku=COALESCE(?2, sku) WHERE pedido_id=?4 AND linha=?5 AND variacao=?6 AND quantidade=?7 AND EXISTS (SELECT 1 FROM pedidos WHERE id=?4 AND situacao='separando') AND NOT EXISTS (SELECT 1 FROM olist_envios WHERE pedido_id=?4 AND estado IN ('enviando','incerto')) AND ?3=?3").bind(para, novo?.sku ?? null, 0, ...g)
    : env.DB.prepare("UPDATE pedido_itens SET quantidade=quantidade-?1 WHERE pedido_id=?4 AND linha=?5 AND variacao=?6 AND quantidade=?7 AND EXISTS (SELECT 1 FROM pedidos WHERE id=?4 AND situacao='separando') AND NOT EXISTS (SELECT 1 FROM olist_envios WHERE pedido_id=?4 AND estado IN ('enviando','incerto')) AND ?2=?2 AND ?3=?3").bind(q, 0, 0, ...g));
  // parte trocada vira uma linha nova, no fim: a posição das outras não muda
  if (!todo) st.push(env.DB.prepare(`INSERT INTO pedido_itens (pedido_id, linha, produto_id, variacao, sku, nome, quantidade, unitario)
    SELECT pedido_id, (SELECT MAX(linha)+1 FROM pedido_itens WHERE pedido_id=?1), produto_id, ?2, COALESCE(?3, sku), nome, ?4, unitario FROM pedido_itens WHERE pedido_id=?1 AND linha=?5 AND changes()=1`).bind(id, para, novo?.sku ?? null, q, i.linha));
  const r$ = (c: number) => "R$ " + (Math.abs(c) / 100).toFixed(2).replace(".", ","), oque = `${q}x ${i.nome}, de ${i.variacao} para ${para}`;
  const nota = `Trocou o sabor: ${oque}. O cliente aceitou${op.dif ? `. Diferença de preço: ${r$(op.dif * q)} ${op.dif > 0 ? "a mais" : "a menos"}, o total do pedido não mudou` : ""}`.slice(0, 500);
  st.push(env.DB.prepare("INSERT INTO pedido_eventos (pedido_id, de, para, nota, por, em) SELECT ?1,'separando','separando',?2,?3,?4 WHERE changes()=1").bind(id, nota, por, t));
  if (noOlist) st.push(env.DB.prepare("INSERT INTO pedido_eventos (pedido_id, de, para, nota, por, em) SELECT ?1,'separando','separando',?2,?3,?4 WHERE changes()=1").bind(id, `Falta trocar no Olist${nVenda ? `, venda ${nVenda}` : ""}: ${oque}`.slice(0, 500), por, t));
  st.push(env.DB.prepare("UPDATE pedidos SET atualizado_em=? WHERE id=? AND changes()=1").bind(t, id));
  let res: D1Result[];
  try { res = await env.DB.batch(st); }
  catch (x: any) { if (/CHECK constraint/.test(String(x?.message))) throw new ErroUsuario(`${para} acabou de ser vendido em outro pedido. Escolha outro sabor.`, 409); throw x; }
  if (!res[pos].meta.changes) throw new ErroUsuario(MUDOU, 409);
  if (segue) { // número do Olist agora; se a venda já saiu lá com o sabor antigo, ele volta a contar quando ela for corrigida
    const k = `${i.produto_id}|${i.variacao}`, d = (await noOlistAgora(env)).get(k)?.noOlist;
    if (d != null) { const m = await lerMarcas(env); m[k] = noOlist ? [d, d + q] : [d]; await Est.put(env, ACABOU, JSON.stringify(m)); }
  }
  await auditar(env, por, "pedido", id, "trocar sabor", { sabor: i.variacao, q: i.quantidade }, { sabor: para, q, acabou });
  const agr = (await env.DB.prepare("SELECT rotulo, estoque FROM variacoes WHERE produto_id=? AND rotulo IN (?,?)").bind(i.produto_id, i.variacao, para).all<Raw>()).results;
  return { ok: true, estoque: Object.fromEntries(agr.map((x) => [x.rotulo, x.estoque])), produto: i.produto_id, dif: op.dif * q, olist: noOlist ? nVenda || true : null, acertarNoOlist: acabou && segue };
}

/** "Já troquei no Olist": tira o lembrete do pedido, que continua no histórico. */
export async function trocaNoOlistFeita(env: Env, id: string, por: string) {
  const u = await env.DB.prepare("SELECT p.situacao, (SELECT nota FROM pedido_eventos WHERE pedido_id=p.id AND (nota LIKE 'Falta trocar no Olist%' OR nota='Sabor trocado no Olist') ORDER BY id DESC LIMIT 1) AS nota FROM pedidos p WHERE p.id=?").bind(id).first<Raw>();
  if (!u) throw new ErroUsuario("Pedido não encontrado.", 404);
  if (!String(u.nota ?? "").startsWith("Falta")) return { ok: true, igual: true };
  await env.DB.prepare("INSERT INTO pedido_eventos (pedido_id, de, para, nota, por, em) VALUES (?,?,?,'Sabor trocado no Olist',?,?)").bind(id, u.situacao, u.situacao, por, agora()).run();
  return { ok: true };
}
