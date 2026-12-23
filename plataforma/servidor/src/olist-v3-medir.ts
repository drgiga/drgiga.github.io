// Medição da velocidade do Olist (23/12, Fernando: "a mais rápida e mais eficiente, sem erros possível"). SÓ LÊ.
// Não grava saldo, não mexe na loja, não toca em preço. Guarda só números (tempos, contagens, limite que sobra) em
// estado_sync "olist3:medida*"; nenhum nome, valor ou dado de cliente.
// Liga pelo banco: estado_sync "olist3:medir" = data/hora ISO até quando medir (o workflow "medir" grava). Passou da hora, para sozinho.
import { Est } from "./estado-sync";
import { olist } from "./olist";
import { v2 } from "./olist-v2";
import { horaOlist } from "./olist-v3-prova";
import type { Env, Raw } from "./tipos";

const num = (v: unknown) => (v == null || v === "" || !Number.isFinite(Number(v)) ? null : Number(v));

/** Uma leitura cronometrada, com o que o Olist disse do limite. */
async function cronometrar(env: Env, caminho: string) {
  const ini = Date.now();
  const r: Raw = {};
  try {
    const corpo = await olist(env, "GET", caminho, undefined, (h, status) => { r.status = status; r.limite = num(h.get("x-ratelimit-limit")); r.sobra = num(h.get("x-ratelimit-remaining")); r.zera = num(h.get("x-ratelimit-reset")); if (status === 429) r.recusas = (r.recusas ?? 0) + 1; });
    return { ...r, ms: Date.now() - ini, itens: (corpo?.itens ?? []) as Raw[], total: num(corpo?.paginacao?.total), devolveu: num(corpo?.paginacao?.limit) };
  } catch (e: any) { return { ...r, ms: Date.now() - ini, itens: [] as Raw[], total: null, devolveu: null, erro: String(e?.message ?? e).slice(0, 160) }; }
}
const resumo = ({ itens, ...x }: Raw) => ({ ...x, n: itens.length });

/** Perguntas feitas uma vez só (~12 leituras na v3 e 4 na v2). */
export async function medirUmaVez(env: Env): Promise<Raw> {
  const out: Raw = { em: new Date().toISOString() };
  // 1) quantos itens por chamada? (a documentação só diz que o padrão é 100)
  for (const l of [100, 500, 1500]) out["pagina" + l] = resumo(await cronometrar(env, `/estoque?limit=${l}`));
  // 2) a v2 e a v3 gastam o mesmo limite? sobra da v3 antes e depois de 4 leituras na v2 (se só caiu 1, são separados)
  const a = await cronometrar(env, "/estoque?limit=1");
  const it = await env.DB.prepare("SELECT olist_id FROM olist_itens WHERE tipo<>'P' AND saldo_em IS NOT NULL ORDER BY saldo_em LIMIT 4").all<Raw>();
  const v2ms: number[] = [];
  for (const x of it.results) { const i = Date.now(); try { await v2(env, "produto.obter.estoque", { id: x.olist_id }); v2ms.push(Date.now() - i); } catch { v2ms.push(-1); } }
  const b = await cronometrar(env, "/estoque?limit=1");
  out.limiteV2V3 = { antes: a.sobra, zeraAntes: a.zera, depois: b.sobra, zeraDepois: b.zera, v2ms };
  // 3) saldo de um item só (conferência na hora do pedido)
  if (it.results[0]) out.umItem = resumo(await cronometrar(env, `/estoque/${it.results[0].olist_id}`));
  // 4) pedidos: busca pelo número de ligação funciona? (número que não existe tem que voltar vazio, senão o filtro é ignorado)
  out.pedidoInexistente = resumo(await cronometrar(env, "/pedidos?numeroPedidoEcommerce=DG-NAO-EXISTE-000&limit=1"));
  const hoje = horaOlist(Date.now()).slice(0, 10);
  out.pedidosAtualizadosHoje = resumo(await cronometrar(env, `/pedidos?dataAtualizacao=${hoje}&limit=100`));
  out.pedidosAtualizadosHora = resumo(await cronometrar(env, `/pedidos?dataAtualizacao=${encodeURIComponent(horaOlist(Date.now() - 3_600_000))}&limit=100`));
  await Est.put(env, "olist3:medidaUma", JSON.stringify(out));
  return out;
}

/** Lê o estoque inteiro e compara com o que o painel tem (sem gravar). */
export async function medirVarredura(env: Env, porPagina: number): Promise<Raw> {
  const ini = Date.now(), vistos = new Map<number, Raw>(), pags: Raw[] = [];
  let total = 0;
  for (let off = 0; off < 5000; off += porPagina) {
    const p = await cronometrar(env, `/estoque?limit=${porPagina}&offset=${off}`);
    pags.push(p);
    if (p.erro) break;
    total = p.total ?? total;
    for (const i of p.itens) if (Number(i.idProduto) > 0) vistos.set(Number(i.idProduto), i);
    if (!p.itens.length || off + p.itens.length >= total) break;
  }
  const nossos = (await env.DB.prepare("SELECT olist_id, saldo, reservado, saldo_em FROM olist_itens WHERE tipo<>'P' AND saldo_em IS NOT NULL").all<Raw>()).results;
  let iguais = 0, faltam = 0, semNumero = 0; const difs: Raw[] = [];
  for (const n of nossos) {
    const v = vistos.get(Number(n.olist_id));
    if (!v) { faltam++; continue; }
    const s = num(v.saldo), r = num(v.reservado) ?? 0;
    if (s == null) { semNumero++; continue; }
    if (Math.floor(s) === Number(n.saldo) && Math.floor(r) === Number(n.reservado ?? 0)) iguais++;
    else difs.push({ id: n.olist_id, v3: Math.floor(s), painel: n.saldo, rv3: Math.floor(r), rpainel: n.reservado, lidoPainel: n.saldo_em });
  }
  return { em: new Date(ini).toISOString(), ms: Date.now() - ini, chamadas: pags.length, maiorPagina: Math.max(...pags.map((p) => p.ms)), menorPagina: Math.min(...pags.map((p) => p.ms)), sobra: pags.at(-1)?.sobra, limite: pags.at(-1)?.limite,
    recusas: pags.reduce((s, p) => s + (p.recusas ?? 0), 0), erro: pags.find((p) => p.erro)?.erro, total, lidos: vistos.size, nossos: nossos.length, iguais, faltam, semNumero, difs: difs.slice(0, 20), nDifs: difs.length };
}

/** Chamado a cada minuto. Fora da janela de medição, custa uma leitura de uma linha no banco. */
export async function medirOlist(env: Env) {
  const ate = Date.parse((await Est.get(env, "olist3:medir")) ?? "") || 0;
  if (Date.now() > ate) return false;
  try {
    const feita = await Est.get(env, "olist3:medidaUma");
    if (!feita) { await medirUmaVez(env); return true; } // neste minuto só as perguntas, para não passar do limite
    const m = JSON.parse(feita);
    const porPagina = m.pagina1500?.n > 1000 ? 1500 : m.pagina500?.n > 100 ? 500 : 100;
    const v = await medirVarredura(env, porPagina);
    const l: Raw[] = JSON.parse((await Est.get(env, "olist3:medidas")) ?? "[]");
    await Est.put(env, "olist3:medidas", JSON.stringify([...l, { porPagina, ...v }].slice(-40)));
  } catch (e: any) { await Est.put(env, "olist3:medidaErro", String(e?.message ?? e).slice(0, 300)); }
  return true;
}
