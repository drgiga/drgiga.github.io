// Prova de leitura do aplicativo do Olist (API v3), 23/12. A extensão de estoque em tempo real (v2) e os webhooks exigem
// plano Evoluir; a v3 tem GET /estoque?dataAlteracao=... (lista só o que mudou, 100 por chamada, com depósitos). Se isso
// funcionar no plano Crescer, a loja acompanha o Olist com 1 chamada por minuto. Esta prova só LÊ e guarda contagens
// (nenhum nome, preço ou cliente) em estado_sync "olist3:prova", para conferir antes de trocar a leitura.
import { Est } from "./estado-sync";
import { olist } from "./olist";
import { pedirReleitura } from "./olist-v2";
import { temEsquema } from "./esquema";
import type { Env, Raw } from "./tipos";

/** "Y-m-d H:i:s" no horário de Recife (o Olist trabalha no horário local). */
export function horaOlist(ms: number) {
  const d = new Date(ms - 3 * 3_600_000).toISOString();
  return `${d.slice(0, 10)} ${d.slice(11, 19)}`;
}

async function mudadosDesde(env: Env, ms: number) {
  const pg = await olist(env, "GET", `/estoque?dataAlteracao=${encodeURIComponent(horaOlist(ms))}&limit=100`);
  return { total: Number(pg?.paginacao?.total ?? (pg?.itens ?? []).length), itens: (pg?.itens ?? []) as Raw[] };
}

export async function provaOlistV3(env: Env): Promise<Raw> {
  const r: Raw = { em: new Date().toISOString(), ok: false };
  try {
    r.totalSemFiltro = Number((await olist(env, "GET", "/estoque?limit=1"))?.paginacao?.total ?? 0);
    const dia = await mudadosDesde(env, Date.now() - 86_400_000);
    r.mudados24h = dia.total;
    r.mudados2h = (await mudadosDesde(env, Date.now() - 2 * 3_600_000)).total;
    r.comDepositos = dia.itens.filter((i) => Array.isArray(i.depositos) && i.depositos.length).length;
    // confere com o saldo que a leitura da v2 guardou (mesmo id de produto no Olist)
    let iguais = 0, diferentes = 0, semPar = 0;
    for (const i of dia.itens) {
      const v2 = await env.DB.prepare("SELECT saldo FROM olist_itens WHERE olist_id=?").bind(Number(i.idProduto)).first<Raw>();
      if (!v2) semPar++; else if (Number(i.saldo) === Number(v2.saldo)) iguais++; else diferentes++;
    }
    Object.assign(r, { conferidos: dia.itens.length, iguaisV2: iguais, diferentesV2: diferentes, semParV2: semPar, ok: true });
    // 23/12: onde aparecem as vendas do PDV? (a v2 não tem pesquisa de PDV). Só nomes de campos, contagens e campos de origem.
    r.pdv = await sondarPdv(env);
  } catch (e: any) {
    r.erro = String(e?.message ?? e).slice(0, 300);
  }
  await Est.put(env, "olist3:prova", JSON.stringify(r));
  return r;
}

/** A cada minuto (23/12): pergunta à API v3 o que mudou desde a última vez (com 2 min de folga) e põe esses itens na
 *  frente da releitura da v2, que continua sendo quem grava o saldo (caminho já provado: vazio nunca zera etc.).
 *  Só leitura. Erro aqui não para nada: a releitura em rodízio segue cobrindo tudo. */
export async function mudancasOlistV3(env: Env): Promise<number> {
  const inicio = Date.now();
  const desde = Date.parse((await Est.get(env, "olist3:desde")) ?? "") || inicio - 10 * 60_000;
  let chamadas = 0;
  try {
    const ids: string[] = [];
    for (let offset = 0; offset < 300; offset += 100) {
      const pg = await olist(env, "GET", `/estoque?dataAlteracao=${encodeURIComponent(horaOlist(desde - 2 * 60_000))}&limit=100&offset=${offset}`); chamadas++;
      for (const i of (pg?.itens ?? []) as Raw[]) if (Number(i.idProduto) > 0) ids.push("#" + Number(i.idProduto));
      if ((pg?.itens ?? []).length < 100) break;
    }
    if (ids.length) await pedirReleitura(env, ids);
    await Est.put(env, "olist3:desde", new Date(inicio).toISOString());
    await Est.put(env, "olist3:ultima", JSON.stringify({ em: new Date(inicio).toISOString(), mudados: ids.length }));
  } catch (e: any) {
    await Est.put(env, "olist3:ultima", JSON.stringify({ em: new Date(inicio).toISOString(), erro: String(e?.message ?? e).slice(0, 200) }));
  }
  return chamadas;
}

const chaves = (x: unknown) => (x && typeof x === "object" ? Object.keys(x as object).join(",") : typeof x);
const origem = (x: Raw) => Object.fromEntries(Object.entries(x ?? {}).filter(([k, v]) => /origem|tipo|modulo|canal|situacao|ecommerce/i.test(k) && (typeof v !== "object" || v === null)));
async function sondarPdv(env: Env): Promise<Raw> {
  const out: Raw = {};
  const hoje = horaOlist(Date.now()).slice(0, 10);
  for (const [nome, cam] of [["pedidos", `/pedidos?dataInicial=${hoje}&dataFinal=${hoje}&limit=10`], ["pdv", `/pdv/pedidos?dataInicial=${hoje}&limit=10`]] as const) {
    try { const pg = await olist(env, "GET", cam); const l = (pg?.itens ?? []) as Raw[]; out[nome] = { total: pg?.paginacao?.total ?? l.length, campos: chaves(l[0]), origens: l.map(origem) }; }
    catch (e: any) { out[nome] = { erro: String(e?.message ?? e).slice(0, 120) }; }
  }
  // movimentos de estoque de hoje de um item vendido no PDV hoje (Zig Fit Dois Queijos): mostra de onde veio a baixa
  try {
    const it = await env.DB.prepare("SELECT olist_id FROM olist_itens WHERE UPPER(codigo) LIKE 'NUT013%' AND LOWER(grade) LIKE '%dois queijos%' LIMIT 1").first<Raw>();
    if (it) { const pg = await olist(env, "GET", `/estoque/${it.olist_id}/logs-movimentacao?dataInicio=${hoje}&dataFim=${hoje}&limit=5`); const l = (pg?.itens ?? pg?.registros ?? []) as Raw[]; out.logs = { total: pg?.paginacao?.total ?? l.length, chavesResposta: chaves(pg), campos: chaves(l[0]), origens: l.map(origem) }; }
  } catch (e: any) { out.logs = { erro: String(e?.message ?? e).slice(0, 120) }; }
  return out;
}

export async function gravarOrigens(env: Env, l: Raw[]) {
  const t = new Date().toISOString();
  const st = l.filter((p) => Number(p.id) > 0).map((p) => env.DB.prepare("INSERT INTO olist_pedido_origem (olist_id, numero, origem, ecommerce, criado, em) VALUES (?,?,?,?,?,?) ON CONFLICT(olist_id) DO UPDATE SET numero=excluded.numero, origem=COALESCE(excluded.origem, origem), ecommerce=COALESCE(excluded.ecommerce, ecommerce), criado=COALESCE(excluded.criado, criado), em=excluded.em WHERE numero IS NOT excluded.numero OR origem IS NOT COALESCE(excluded.origem, origem) OR ecommerce IS NOT COALESCE(excluded.ecommerce, ecommerce) OR criado IS NOT COALESCE(excluded.criado, criado)")
    .bind(Number(p.id), p.numeroPedido != null ? String(p.numeroPedido) : null, p.origemPedido != null ? Number(p.origemPedido) : null, p.ecommerce?.numeroPedidoEcommerce ? String(p.ecommerce.numeroPedidoEcommerce) : null, p.dataCriacao ? String(p.dataCriacao) : null, t));
  // de qual cadastro é a venda (28/12): só esta lista diz. Grava só quando muda (a volta diária relê todas as vendas)
  if (await temEsquema(env, "vinculo")) for (const p of l) if (Number(p.id) > 0 && Number(p.cliente?.id) > 0) st.push(env.DB.prepare("UPDATE olist_pedido_origem SET contato_id=?1 WHERE olist_id=?2 AND contato_id IS NOT ?1").bind(Number(p.cliente.id), Number(p.id)));
  for (let i = 0; i < st.length; i += 50) await env.DB.batch(st.slice(i, i + 50));
}

/** Vendas dos últimos 7 dias que ficaram sem origem (23/12): lê 1 página por vez e só quando falta alguma. A posição fica
 *  guardada entre uma vez e outra. No fim da volta, a venda que o Olist não devolveu (apagada lá, por exemplo) recebe -1,
 *  "não encontrada", para não prender a fila; se voltar a aparecer, a origem certa substitui. Devolve as páginas lidas. */
export async function completarOrigens(env: Env): Promise<number> {
  const dia = (ms: number) => horaOlist(ms).slice(0, 10), falta = "FROM olist_pedidos o LEFT JOIN olist_pedido_origem g ON g.olist_id=o.olist_id WHERE o.data>=? AND g.origem IS NULL";
  const f = await env.DB.prepare(`SELECT MIN(o.data) d ${falta}`).bind(dia(Date.now() - 7 * 86_400_000)).first<Raw>();
  if (!f?.d) { if (await Est.get(env, "olist3:origemFalta")) await Est.put(env, "olist3:origemFalta", ""); return 0; }
  const guardada = await Est.get(env, "olist3:origemFalta");
  const v: { de: string; ini: string; off: number } = guardada ? JSON.parse(guardada) : { de: f.d, ini: new Date().toISOString(), off: 0 };
  const pg = await olist(env, "GET", `/pedidos?dataInicial=${v.de}&dataFinal=${dia(Date.now())}&limit=100&offset=${v.off}`);
  const l = (pg?.itens ?? []) as Raw[], total = Number(pg?.paginacao?.total ?? NaN);
  await gravarOrigens(env, l);
  const fim = Number.isFinite(total) ? v.off + l.length >= total : l.length < 100;
  // resposta vazia não prova que a venda sumiu: recomeça a volta sem marcar nada
  if (!l.length) { await Est.put(env, "olist3:origemFalta", ""); return 1; }
  // 10 de sobra entre as páginas: se uma venda sair da lista no meio da volta, nenhuma outra é pulada
  if (!fim) { await Est.put(env, "olist3:origemFalta", JSON.stringify({ ...v, off: v.off + Math.max(1, l.length - 10) })); return 1; }
  // só as que já existiam no painel quando a volta começou; as que chegaram depois ficam para a próxima
  await env.DB.prepare(`INSERT INTO olist_pedido_origem (olist_id, numero, origem, em) SELECT o.olist_id, o.numero, -1, ? ${falta} AND o.lido_em<? ON CONFLICT(olist_id) DO UPDATE SET origem=-1, em=excluded.em`)
    .bind(new Date().toISOString(), v.de, v.ini).run();
  await Est.put(env, "olist3:origemFalta", "");
  return 1;
}

/** Origem das vendas do Olist (23/12): a cada minuto, os pedidos mudados hoje; até terminar, 1 página por minuto dos
 *  últimos 90 dias. Guarda id, número, origem (0 pedido de venda, 1 PDV), nº do e-commerce e hora. Só leitura. */
export async function origensPedidosV3(env: Env): Promise<number> {
  let chamadas = 0;
  try {
    const hoje = horaOlist(Date.now()).slice(0, 10);
    for (let offset = 0; offset < 300; offset += 100) {
      const pg = await olist(env, "GET", `/pedidos?dataAtualizacao=${hoje}&limit=100&offset=${offset}`); chamadas++;
      await gravarOrigens(env, pg?.itens ?? []);
      if ((pg?.itens ?? []).length < 100) break;
    }
    const v = await Est.get(env, "olist3:pedOrigemVolta");
    if (v !== "fim") {
      const off = Number(v ?? 0) || 0, de = horaOlist(Date.now() - 90 * 86_400_000).slice(0, 10);
      const pg = await olist(env, "GET", `/pedidos?dataInicial=${de}&dataFinal=${hoje}&limit=100&offset=${off}`); chamadas++;
      await gravarOrigens(env, pg?.itens ?? []);
      await Est.put(env, "olist3:pedOrigemVolta", (pg?.itens ?? []).length < 100 ? "fim" : String(off + 100));
    }
  } catch (e: any) {
    await Est.put(env, "olist3:pedOrigemErro", JSON.stringify({ em: new Date().toISOString(), erro: String(e?.message ?? e).slice(0, 200) }));
  }
  return chamadas;
}
