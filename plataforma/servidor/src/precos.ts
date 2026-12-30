// Preço e custo com ou sem o Olist (Fernando, 28/12): "quero poder mudar o produto sem depender do Olist e quero poder enviar o preço do
// Olist direto para o site". Cada produto segue o Olist ou é definido aqui (preco_local / custo_local); a chave geral vale por cima, sem
// apagar a escolha de cada um. Preço do Olist só chega à loja quando a loja manda trazer e publica: nada muda sozinho. Nada é enviado ao Olist.
import type { Env, Raw } from "./tipos";
import { ErroUsuario, agora, auditar, auditarVarios } from "./util";
import { Est } from "./estado-sync";
import { custosDoPar, pareador } from "./custos";
import { lerPaginasProdutos } from "./olist-v2";

const CHAVE = "precos:central";
export const PRECO_MAX = 9_999_999; // R$ 99.999,99
export const temOlist = async (env: Env) => !!env.OLIST_TOKEN || !!(await env.KV.get("olist:tokens"));
/** Quem manda no preço e no custo: "aqui" quando a loja escolheu assim ou quando não há Olist nenhum. */
export async function centralPrecos(env: Env): Promise<"olist" | "aqui"> {
  if ((await Est.get(env, CHAVE)) === "aqui") return "aqui";
  return (await temOlist(env)) ? "olist" : "aqui";
}
export async function mudarCentralPrecos(env: Env, para: unknown, por: string) {
  if (para !== "olist" && para !== "aqui") throw new ErroUsuario("Escolha entre seguir o Olist e definir aqui.");
  if (para === "olist" && !(await temOlist(env))) throw new ErroUsuario("O Olist não está conectado. Os preços e custos são definidos aqui.", 409);
  const antes = await centralPrecos(env);
  await Est.put(env, CHAVE, para);
  if (antes !== para) await auditar(env, por, "ajuste", "precos", "quem define preço e custo", antes, para);
  return { central: await centralPrecos(env) };
}

/** Preço de cada produto no Olist (última leitura), em centavos; "varios" = os sabores têm preços diferentes lá; null = sem preço ou sem par. */
export const precosDoOlist = async (env: Env) => precosDoPar(await pareador(env));
export function precosDoPar(par: Awaited<ReturnType<typeof pareador>>) {
  return (id: number, sabores: { rotulo: string; sku?: string | null }[] = []): number | "varios" | null => {
    const pr = (i?: Raw) => (Number(i?.preco) > 0 ? Number(i!.preco) : null);
    const l = [...new Set(sabores.map((s) => pr(par.item(id, s.rotulo, s.sku))).filter((x): x is number => x != null))];
    return l.length > 1 ? "varios" : l[0] ?? pr(par.pai(id));
  };
}

/** Relê os preços no Olist agora, sem esperar a volta de hora em hora. A tela chama de novo enquanto pronto=false. */
export async function lerPrecosAgora(env: Env, desde: string) {
  if (!env.OLIST_TOKEN) throw new ErroUsuario("O Olist não está conectado.", 409);
  if ((await Est.get(env, "olist2:fase")) !== "pronto") throw new ErroUsuario("A primeira leitura do Olist ainda está em andamento. Tente daqui a alguns minutos.", 409);
  const t = Date.parse(desde), fim = async () => ({ em: await Est.get(env, "olist2:extraEm") });
  const comeco = Number.isFinite(t) && Date.now() - t < 10 * 60_000 ? t : 0;
  if (!comeco) { await Est.delete(env, "olist2:extra"); await Est.delete(env, "olist2:extraLista:pagina"); await Est.delete(env, "olist2:extraLista:letra"); }
  const inicio = comeco ? desde : agora();
  const r = await lerPaginasProdutos(env, 4);
  const em = (await fim()).em;
  return { inicio, pronto: !!em && Date.parse(em) >= Date.parse(inicio), espera: r.espera, em };
}

/** Confere o pedido de preço da tela e devolve o que gravar. a = produto no banco (id, nome, preco, preco_promo, preco_local). */
export function validarPreco(x: Raw, a: Raw, central: "olist" | "aqui", noOlist: number | "varios" | null) {
  const de = x.precoDe ?? "aqui";
  if (de !== "olist" && de !== "aqui") throw new ErroUsuario(`${a.nome}: escolha entre seguir o Olist e definir aqui.`, 400, "preco");
  if (de === "olist" && central === "aqui") throw new ErroUsuario(`${a.nome}: os preços desta loja são definidos aqui, não no Olist.`, 409, "preco");
  if (x.precoVisto !== a.preco) throw new ErroUsuario(`${a.nome}: o preço mudou em outra tela do painel. Toque em Atualizar para ver como ficou e tente de novo.`, 409, "preco");
  const preco = "preco" in x ? x.preco : a.preco;
  if (!(Number.isInteger(preco) && preco > 0 && preco <= PRECO_MAX)) throw new ErroUsuario(`${a.nome}: digite um preço maior que zero e até R$ 99.999,99.`, 400, "preco");
  if (de === "olist" && "preco" in x && preco !== noOlist) throw new ErroUsuario(`${a.nome}: o preço no Olist mudou de novo. Traga os preços outra vez.`, 409, "preco");
  const promo = "preco_promo" in x ? x.preco_promo : a.preco_promo;
  if (promo != null && promo >= preco) throw new ErroUsuario(`${a.nome}: a promoção precisa ficar abaixo do preço novo. Mude ou tire a promoção.`, 400, "preco_promo");
  return { preco, preco_local: de === "aqui" ? 1 : 0 };
}

/** Custo definido no painel (null = volta a seguir o Olist). Vale para o produto e todos os sabores. O número não vai para o histórico, que toda a equipe lê. */
export async function salvarCusto(env: Env, id: number, custo: unknown, por: string) {
  if (custo !== null && !(Number.isInteger(custo) && (custo as number) > 0 && (custo as number) <= PRECO_MAX)) throw new ErroUsuario("Digite um custo maior que zero e até R$ 99.999,99.", 400, "custo");
  const r = await env.DB.prepare("UPDATE produtos SET custo_local=?, atualizado_em=? WHERE id=?").bind(custo, agora(), id).run();
  if (!r.meta.changes) throw new ErroUsuario("Produto não encontrado.", 404);
  await auditar(env, por, "produto", String(id), custo === null ? "custo volta a seguir o Olist" : "custo definido no painel", null, null);
  return { ok: true };
}

/** Vários produtos voltam ao custo do Olist de uma vez (Fernando, 28/12). Fica de fora quem não tem custo lá, para o número digitado não se perder,
 *  e quem outra tela mudou depois que esta abriu. Mesmo número de consultas para um ou para a loja inteira. */
export async function custosVoltamAoOlist(env: Env, l: unknown, por: string) {
  if (!Array.isArray(l) || !l.length || l.length > 2000 || l.some((x) => !Number.isInteger(x?.id))) throw new ErroUsuario("Escolha pelo menos um produto.");
  const par = await pareador(env), custos = custosDoPar(par), vai: number[] = [];
  let semOlist = 0, mudou = 0;
  for (const id of new Set(l.map((x) => Number(x?.id)))) {
    const visto = l.find((x) => Number(x?.id) === id).custoVisto, c = custos.de(id);
    if (!par.produto(id)) throw new ErroUsuario("Produto não encontrado.", 404);
    if (!c || !("aqui" in c) || c.custo !== visto) mudou++;
    else if (!custos.temOlist(id)) semOlist++;
    else vai.push(id);
  }
  if (vai.length) await env.DB.batch([
    env.DB.prepare("UPDATE produtos SET custo_local=NULL, atualizado_em=? WHERE id IN (SELECT value FROM json_each(?))").bind(agora(), JSON.stringify(vai)),
    auditarVarios(env, por, "produto", vai.map((id) => ({ chave: id, acao: "custo volta a seguir o Olist", antes: null, depois: null }))),
  ]);
  return { ok: true, feitos: vai.length, semOlist, mudou };
}
