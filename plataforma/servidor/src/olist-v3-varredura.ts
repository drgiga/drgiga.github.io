// Leitura do estoque INTEIRO do Olist pela API v3, em páginas (23/12). A v2 só lê 1 item por chamada (~40 min a volta
// completa); aqui a volta completa cabe em poucas chamadas, então qualquer mudança (venda, PDV, ajuste à mão, entrada de
// nota) aparece na volta seguinte, sem depender de saber "o que mudou".
// Só lê no Olist e só mexe em saldo: preço, promoção e cadastro não passam por aqui.
// Liga/desliga pelo banco, sem subir versão: estado_sync "olist3:leitura" = "ligado" | "sombra" (lê e compara, não grava).
// O rodízio da v2 continua como reserva: desligando aqui, tudo volta a ser como antes.
import { Est } from "./estado-sync";
import { olist } from "./olist";
import { aplicarOlistV2, SUMIU_VOLTAS, type Sumidos } from "./olist-v2";
import { completarOrigens, gravarOrigens, horaOlist } from "./olist-v3-prova";
import { passoVinculos } from "./olist-v3-vinculos";
import { agora } from "./util";
import type { Env, Raw } from "./tipos";

const inteiro = (v: unknown) => { if (v == null || v === "") return null; const n = Number(v); return Number.isFinite(n) ? Math.floor(n) : null; };
const num = (v: string | null) => (v == null || v === "" || !Number.isFinite(Number(v)) ? null : Number(v));

export interface Lida { completa: boolean; motivo?: string; chamadas: number; sobra: number | null; limite: number | null; ini: string; saldos: Map<number, { s: number; r: number }> }

/** Lê todas as páginas. Só é "completa" se veio tudo o que o Olist disse que existe; senão ninguém usa. */
export async function lerEstoqueV3(env: Env, porPagina: number): Promise<Lida> {
  const l: Lida = { completa: false, chamadas: 0, sobra: null, limite: null, ini: agora(), saldos: new Map() };
  let total = -1, recebidos = 0;
  for (let off = 0; l.chamadas < 40; ) {
    const pg = await olist(env, "GET", `/estoque?limit=${porPagina}&offset=${off}`, undefined, (h) => { l.sobra = num(h.get("x-ratelimit-remaining")) ?? l.sobra; l.limite = num(h.get("x-ratelimit-limit")) ?? l.limite; });
    l.chamadas++;
    const itens = (pg?.itens ?? []) as Raw[], t = Number(pg?.paginacao?.total);
    if (!Number.isFinite(t) || t <= 0) { l.motivo = "o Olist respondeu vazio"; return l; }
    if (total >= 0 && t !== total) { l.motivo = "a lista mudou de tamanho durante a leitura"; return l; }
    total = t; recebidos += itens.length;
    for (const i of itens) { const id = Number(i.idProduto), s = inteiro(i.saldo); if (id > 0 && s != null) l.saldos.set(id, { s, r: inteiro(i.reservado) ?? 0 }); }
    if (recebidos >= total) break;
    if (!itens.length) { l.motivo = `faltaram itens (${recebidos} de ${total})`; return l; }
    off += itens.length;
  }
  l.completa = recebidos >= total;
  if (!l.completa) l.motivo = `faltaram itens (${recebidos} de ${total})`;
  return l;
}

/** Uma volta: lê tudo, compara, grava só o que mudou e atualiza a loja. Item que não veio NUNCA vira zero. */
export async function voltaOlistV3(env: Env, gravar: boolean, porPagina: number) {
  const l = await lerEstoqueV3(env, porPagina);
  const res: Raw = { em: l.ini, chamadas: l.chamadas, sobra: l.sobra, limite: l.limite, mudou: 0, gravou: false };
  if (!l.completa) return { ...res, erro: l.motivo };
  const nossos = (await env.DB.prepare("SELECT olist_id, saldo, reservado FROM olist_itens WHERE tipo<>'P' AND saldo_em IS NOT NULL").all<Raw>()).results;
  const mud: { id: number; s: number; r: number }[] = [];
  let tinham = 0, zerados = 0, semPar = 0;
  const faltou: number[] = []; // com saldo aqui e sem vir na leitura: a loja continua vendendo um número que ninguém atualiza
  for (const n of nossos) {
    const v = l.saldos.get(Number(n.olist_id));
    if (!v) { semPar++; if (Number(n.saldo) > Number(n.reservado ?? 0)) faltou.push(Number(n.olist_id)); continue; }
    if (Number(n.saldo) > 0) { tinham++; if (v.s <= 0) zerados++; }
    if (v.s !== Number(n.saldo) || v.r !== Number(n.reservado ?? 0)) mud.push({ id: Number(n.olist_id), ...v });
  }
  res.mudou = mud.length; res.semPar = semPar;
  // trava: muita coisa zerando de uma vez é sinal de resposta estranha do Olist, não de venda
  if (zerados >= 10 && zerados > tinham * 0.05) return { ...res, erro: `${zerados} itens com saldo vieram zerados de uma vez. Nada foi mudado; confira no Olist.` };
  if (!gravar) return res;
  await anotarSumidos(env, faltou, l.ini);
  // só grava por cima de leitura mais antiga que esta (a v2 roda ao lado e pode ter lido o item depois)
  const fim = agora(); // marca posterior ao começo de qualquer leitura da v2 em andamento, para ela não devolver o número velho
  for (let i = 0; i < mud.length; i += 80) await env.DB.batch(mud.slice(i, i + 80).map((m) => env.DB.prepare("UPDATE olist_itens SET saldo=?, reservado=?, saldo_em=? WHERE olist_id=? AND saldo_em<=?").bind(m.s, m.r, fim, m.id, l.ini)));
  // a marca fica até a loja ser atualizada de fato: se cair no meio, a volta seguinte termina o serviço
  if (mud.length) await Est.put(env, "olist3:aplicar", "1");
  if ((mud.length || (await Est.get(env, "olist3:aplicar")) === "1") && (await Est.get(env, "olist2:auto")) === "1") { await aplicarOlistV2(env, "automático (Olist)"); await Est.put(env, "olist3:aplicar", "0"); }
  await Est.put(env, "olist3:varrido", l.ini); // tudo o que o Olist tinha até esta hora já está no painel
  return { ...res, gravou: true };
}

/** Conta em quantas leituras completas SEGUIDAS cada item faltou. Voltou uma vez, sai da conta. Só avisa: o saldo nunca é zerado sozinho. */
async function anotarSumidos(env: Env, faltou: number[], em: string) {
  const txt = (await Est.get(env, "olist3:sumidos")) ?? "{}", antes: Sumidos = JSON.parse(txt), novo: Sumidos = {};
  for (const id of faltou) { const a = antes[id]; novo[id] = { n: Math.min(SUMIU_VOLTAS, (a?.n ?? 0) + 1), desde: a?.desde ?? em }; }
  const depois = JSON.stringify(novo);
  if (depois !== txt) await Est.put(env, "olist3:sumidos", depois); // conta cheia e lista igual: não grava de novo
}

/** Quantas voltas cabem no minuto sem passar de 2/3 do limite da conta (Operizy e TrafegoHub dividem o mesmo limite). */
export function voltasPorMinuto(limite: number | null, chamadasPorVolta: number) {
  return Math.max(1, Math.min(6, Math.floor(((limite || 30) * 2) / 3 / Math.max(1, chamadasPorVolta))));
}

/** Entre uma volta e outra: há venda nova ou alterada (loja, PDV, pedido)? Se houver, lê só os itens dela, na hora.
 *  Medido em 23/12: 0,2 s por pergunta. O que escapar daqui (ajuste à mão, entrada de nota) a volta completa pega.
 *  Guarda só número interno do pedido + situação + valor, para saber o que já viu. */
export async function vigiarVendas(env: Env, gravar: boolean, folga: number | null) {
  let chamadas = 0, sobra = folga, mudou = 0;
  const ler = async (cam: string) => { chamadas++; return olist(env, "GET", cam, undefined, (h) => { sobra = num(h.get("x-ratelimit-remaining")) ?? sobra; }); };
  const antes = await Est.get(env, "olist3:vendas"), vistas: Record<string, string> = JSON.parse(antes ?? "{}");
  const pg = await ler(`/pedidos?dataAtualizacao=${encodeURIComponent(horaOlist(Date.now() - 15 * 60_000))}&limit=100`);
  const agoraVistas: Record<string, string> = {}, novas: number[] = [];
  for (const p of (pg?.itens ?? []) as Raw[]) { const m = `${p.situacao}|${p.valor}`; if (vistas[p.id] !== m) novas.push(Number(p.id)); agoraVistas[p.id] = m; }
  const res = { chamadas, sobra, vendas: novas.length, itens: 0, mudou };
  if (antes == null) { await Est.put(env, "olist3:vendas", JSON.stringify(agoraVistas)); return { ...res, vendas: 0 }; } // 1ª vez: só anota
  if (!novas.length) return res;
  const ids = new Set<number>();
  for (const id of novas) {
    if (sobra != null && sobra < 4) { delete agoraVistas[id]; continue; } // sem folga: fica para a próxima pergunta
    for (const i of ((await ler(`/pedidos/${id}`))?.itens ?? []) as Raw[]) if (Number(i.produto?.id) > 0) ids.add(Number(i.produto.id));
  }
  for (const id of ids) {
    if (sobra != null && sobra < 3) break; // o resto vem na volta completa
    const ini = agora(), e = await ler(`/estoque/${id}`), s = inteiro(e?.saldo), rv = inteiro(e?.reservado) ?? 0;
    if (s == null || !gravar) continue; // sem número não vira zero
    const u = await env.DB.prepare("UPDATE olist_itens SET saldo=?1, reservado=?2, saldo_em=?3 WHERE olist_id=?4 AND saldo_em<=?5 AND (saldo<>?1 OR COALESCE(reservado,0)<>?2)").bind(s, rv, agora(), id, ini).run();
    mudou += u.meta.changes;
  }
  if (mudou) await Est.put(env, "olist3:aplicar", "1");
  if (mudou && (await Est.get(env, "olist2:auto")) === "1") { await aplicarOlistV2(env, "automático (venda no Olist)"); await Est.put(env, "olist3:aplicar", "0"); }
  await Est.put(env, "olist3:vendas", JSON.stringify(agoraVistas));
  // etiqueta PDV/Olist da tela Pedidos: já veio nesta mesma resposta, sem chamada a mais. Depois do estoque, para não atrasá-lo
  try { await gravarOrigens(env, (pg?.itens ?? []) as Raw[]); } catch (e) { console.log("olist v3 origens", e); }
  const l = JSON.parse((await Est.get(env, "olist3:vendasLog")) ?? "[]");
  await Est.put(env, "olist3:vendasLog", JSON.stringify([...l, { em: agora(), vendas: novas.length, itens: ids.size, mudou, gravou: gravar }].slice(-30)));
  return { chamadas, sobra, vendas: novas.length, itens: ids.size, mudou };
}

const PERGUNTA_MS = 10_000, FIM_MS = 54_000;
const dormir = (ms: number) => new Promise((ok) => setTimeout(ok, ms));
/** Cron de 1 minuto: faz as voltas do minuto, espaçadas. Uma execução por vez (trava no banco). */
export async function minutoOlistV3(env: Env, esperar: (ms: number) => Promise<unknown> = dormir) {
  const modo = await Est.get(env, "olist3:leitura");
  if (modo !== "ligado" && modo !== "sombra") return { voltas: 0 };
  const ini = Date.now(), t = new Date(ini).toISOString();
  const tr = await env.DB.prepare("INSERT INTO estado_sync (chave, valor, em) VALUES ('olist3:trava','1',?1) ON CONFLICT(chave) DO UPDATE SET valor='1', em=?1 WHERE valor<>'1' OR em<?2").bind(t, new Date(ini - 120_000).toISOString()).run();
  if (!tr.meta.changes) return { voltas: 0, ocupado: true };
  let feitas = 0, perguntas = 0, ultima: Raw = {};
  try {
    const porPagina = Number((await Est.get(env, "olist3:porPagina")) ?? "100") || 100;
    for (let n = 1; feitas < n; ) {
      try { ultima = await voltaOlistV3(env, modo === "ligado", porPagina); } catch (e: any) { ultima = { em: agora(), erro: String(e?.message ?? e).slice(0, 250) }; }
      feitas++;
      await Est.put(env, "olist3:volta", JSON.stringify(ultima));
      if (ultima.erro) break; // tenta de novo no próximo minuto; o rodízio da v2 segue cobrindo
      n = voltasPorMinuto(ultima.limite, ultima.chamadas);
      if (ultima.sobra != null && ultima.sobra < ultima.chamadas + 5) n = feitas; // sem folga para outra volta completa (ou outro sistema usando o limite)
      // a cada 5 min, completa a origem das vendas que ficaram sem etiqueta (1 página, e só se faltar; com erro do Olist, olist() repete)
      if (feitas === 1 && new Date(ini).getUTCMinutes() % 5 === 0 && (ultima.sobra == null || ultima.sobra > 6)) {
        try { if (await completarOrigens(env) && ultima.sobra != null) ultima.sobra--; } catch (e) { console.log("olist v3 origens", e); }
      }
      // de qual cadastro é cada venda (28/12): 1 página por minuto, só com sobra no limite, até fechar a volta do dia
      if (feitas === 1 && modo === "ligado" && (ultima.sobra == null || ultima.sobra > 10)) {
        try { if (await passoVinculos(env) && ultima.sobra != null) ultima.sobra--; } catch (e: any) { await Est.put(env, "olist3:vinculosErro", `${agora()} ${String(e?.message ?? e).slice(0, 200)}`); }
      }
      // até a próxima volta (ou o fim do minuto), pergunta por vendas novas a cada 10 s
      const ate = feitas < n ? (feitas * 60_000) / n : FIM_MS;
      let folga: number | null = ultima.sobra, relogio = Date.now() - ini;
      while (relogio + PERGUNTA_MS <= ate) {
        await esperar(PERGUNTA_MS); relogio = Math.max(relogio + PERGUNTA_MS, Date.now() - ini);
        if (folga != null && folga < 4) { folga = null; continue; } // pula uma vez: o limite se renova a cada minuto
        try { const v = await vigiarVendas(env, modo === "ligado", folga); folga = v.sobra; perguntas++; }
        catch (e: any) { await Est.put(env, "olist3:vendasErro", `${agora()} ${String(e?.message ?? e).slice(0, 200)}`); break; } // a volta completa segue cobrindo
      }
      if (feitas < n && relogio < ate) await esperar(ate - relogio);
    }
  } finally { await env.DB.prepare("UPDATE estado_sync SET valor='0' WHERE chave='olist3:trava' AND em=?").bind(t).run(); }
  return { voltas: feitas, perguntas, ultima };
}
