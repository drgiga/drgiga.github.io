// Cancelar no painel também cancela a venda no Olist e devolve o estoque (28/12, pedido do Fernando). DESLIGADO:
//  - CANCELAR_OLIST = "ligado" no wrangler.toml (só com o ok dele) E o botão do painel (desligado | teste | ligado);
//  - "teste" só mexe em venda de cliente com o nome começando por TESTE, e é nele que o sistema descobre se o Olist devolve o
//    estoque sozinho ao cancelar ou se é preciso pedir (a documentação não diz). Sem essa prova, "ligado" é recusado.
//  - venda feita direto no Olist (29/12) também cancela por aqui: entra na fila como 'OL' + id da venda, sem pedido do site;
//  - a conta a receber em aberto sai junto (estornar-contas). Conta já recebida, no todo ou em parte: não mexe em nada e avisa.
//    A prova de que a conta sai também vem do modo teste, com uma venda aprovada; sem ela, "ligado" é recusado.
// Produto que ainda está com o cliente: o pedido é cancelado aqui e a venda do Olist espera o dono dizer que ele voltou.
import { olist, OlistIncerto } from "./olist";
import { Est } from "./estado-sync";
import { mudarSituacao } from "./pedidos";
import { ErroUsuario, agora, auditar } from "./util";
import type { Env, Raw } from "./tipos";

type Modo = "desligado" | "teste" | "ligado";
type Cfg = { modo: Modo; volta: null | "sozinho" | "pedir"; contas: boolean };
const MODOS: Modo[] = ["desligado", "teste", "ligado"], CHAVE = "olist:cancelar", CANCELADA = 2, FATURADA = 1;
const FORA = ["saiu_entrega", "nao_entregue", "postado", "em_transito", "entregue", "retirado"]; // o produto já saiu da loja
const TRAVA = 120, VEZES = 3, MAX_ERROS = 10;
const daqui = (seg: number) => new Date(Date.now() + seg * 1000).toISOString();
const eTeste = (nome: unknown) => /^teste\b/i.test(String(nome ?? "").trim());

export const cancelarExiste = (env: Env) => env.CANCELAR_OLIST === "ligado";
export async function cfgCancelar(env: Env): Promise<Cfg> {
  if (!cancelarExiste(env)) return { modo: "desligado", volta: null, contas: false };
  const v: Raw = JSON.parse((await Est.get(env, CHAVE)) ?? "{}");
  return { modo: MODOS.includes(v.modo) ? v.modo : "desligado", volta: v.volta === "sozinho" || v.volta === "pedir" ? v.volta : null, contas: v.contas === true };
}
export async function mudarCancelar(env: Env, modo: unknown, por: string) {
  if (!cancelarExiste(env)) throw new ErroUsuario("Esta função ainda não foi liberada.", 409);
  if (!MODOS.includes(modo as Modo)) throw new ErroUsuario("Escolha desligado, teste ou ligado.");
  const c = await cfgCancelar(env);
  if (modo === "ligado" && !c.volta) throw new ErroUsuario("Faça primeiro o teste com uma venda de cliente TESTE: é ele que mostra como o Olist devolve o estoque.", 409);
  if (modo === "ligado" && !c.contas) throw new ErroUsuario("Falta o teste com uma venda APROVADA de cliente TESTE: é ele que mostra se a conta a receber sai.", 409);
  await Est.put(env, CHAVE, JSON.stringify({ ...c, modo }));
  await auditar(env, por, "olist", "cancelar", "cancelamento no Olist", { modo: c.modo }, { modo });
  return situacaoCancelar(env);
}
export async function situacaoCancelar(env: Env) {
  if (!cancelarExiste(env)) return { existe: false };
  const itens = (await env.DB.prepare("SELECT c.pedido_id, p.numero, c.olist_numero, c.valor, c.estado, c.erro, c.mexeu, c.criado_em FROM olist_cancelamentos c LEFT JOIN pedidos p ON p.id=c.pedido_id ORDER BY c.criado_em DESC LIMIT 20").all<Raw>()).results;
  return { existe: true, ...(await cfgCancelar(env)), itens };
}

const eVenda = (id: string) => /^OL\d+$/.test(id), RECEBIDA = ["pago", "parcial"];
const contasDaVenda = async (env: Env, id: string | number) => (((await olist(env, "GET", `/contas-receber?idVenda=${id}&limit=100`))?.itens ?? []) as Raw[]).filter((x) => x.situacao !== "cancelada");
const temNota = (o: Raw) => Number(o.situacao) === FATURADA || Number(o.idNotaFiscal) > 0 || Number(o.notaFiscal?.id) > 0;
const JA_RECEBIDA = "Esta venda já tem dinheiro recebido no Olist. Estorne o recebimento lá e depois cancele de novo.";
/** Venda feita direto no Olist, dos últimos 60 dias, que não é de marketplace nem a de um pedido do site. */
async function vendaDireta(env: Env, id: string, diretas: () => Promise<Raw[]>) { const n = Number(id.slice(2)); return (await diretas()).find((v) => Number(v.olist_id) === n && !v.mkt); }
/** O que o Olist tem agora: serve para mostrar antes de confirmar. Só leitura. */
async function olharVenda(env: Env, id: string | number) {
  const o = await olist(env, "GET", `/pedidos/${id}`), contas = await contasDaVenda(env, id), itens: Raw[] = [];
  for (const i of ((o.itens ?? []) as Raw[]).slice(0, 12)) if (Number(i.produto?.id) > 0) itens.push({ nome: i.produto.descricao ?? i.produto.nome ?? "Produto", q: Number(i.quantidade), saldo: await saldo(env, i.produto.id) });
  return { itens, contas: contas.map((x) => ({ valor: Math.round(Number(x.valor) * 100), recebida: RECEBIDA.includes(x.situacao) })),
    impede: temNota(o) ? "Esta venda tem nota fiscal. Cancele a nota e a venda no Olist." : contas.some((x) => RECEBIDA.includes(x.situacao)) ? JA_RECEBIDA : null };
}
const RECEBIDO = "(SELECT COALESCE(SUM(r.valor),0) FROM recebimentos r WHERE r.pedido_id=p.id AND r.desfeito_em IS NULL)";
const vale = (cfg: Cfg, venda: Raw | null | undefined) => cfg.modo === "ligado" || (cfg.modo === "teste" && !!venda && eTeste(venda.nome));
/** O que vai acontecer com cada pedido, para o dono conferir antes. `vendas` = venda do Olist ligada a cada pedido (index.ts). */
export async function preverCancelar(env: Env, ids: string[], vendas: Map<string, Raw>, diretas: () => Promise<Raw[]> = async () => []) {
  const cfg = await cfgCancelar(env), L = [...new Set(ids)].filter((i) => /^(DG|OL)\d+$/.test(i)).slice(0, 50);
  if (!L.length) throw new ErroUsuario("Escolha os pedidos.");
  const D = L.filter((i) => !eVenda(i)), itens: Raw[] = [];
  if (D.length) for (const p of (await env.DB.prepare(`SELECT p.id, p.numero, p.situacao, COALESCE(p.nome_pedido, c.nome) AS nome, ${RECEBIDO} AS recebido FROM pedidos p LEFT JOIN clientes c ON c.id=p.cliente_id WHERE p.id IN (${D.map(() => "?").join(",")}) ORDER BY p.numero DESC`).bind(...D).all<Raw>()).results) {
    const v = vendas.get(p.id);
    itens.push({ id: p.id, numero: p.numero, nome: p.nome, fora: FORA.includes(p.situacao), recebido: p.recebido, auto: vale(cfg, v),
      olist: v ? { id: v.olist_id, numero: v.numero, nome: v.nome, valor: v.valor, data: v.data, cancelada: /^cancel/i.test(String(v.situacao ?? "")) } : null });
  }
  for (const id of L.filter(eVenda)) {
    const v = await vendaDireta(env, id, diretas); if (!v) continue;
    // o Olist não diz se o cliente já levou: sempre pergunta
    itens.push({ id, numero: v.numero, nome: v.nome, fora: true, recebido: 0, direta: true, auto: vale(cfg, v), olist: { id: v.olist_id, numero: v.numero, nome: v.nome, valor: v.total, data: v.data, cancelada: /^cancel/i.test(String(v.situacao ?? "")) } });
  }
  // um só: mostra o estoque e a conta como estão no Olist agora
  if (itens.length === 1 && itens[0].auto && itens[0].olist && !itens[0].olist.cancelada) itens[0].agora = await olharVenda(env, itens[0].olist.id);
  return { modo: cfg.modo, itens };
}

/** O cancelamento comum (rota /situacao) não pode cancelar só aqui um pedido que tem venda no Olist: a tela pode estar velha ou sem o cancelar.js. */
export async function barrarSoAqui(env: Env, vendas: () => Promise<Map<string, Raw>>, id: string) {
  const cfg = await cfgCancelar(env); if (cfg.modo === "desligado") return;
  const v = (await vendas()).get(id);
  if (v && vale(cfg, v) && !/^cancel/i.test(String(v.situacao ?? ""))) throw new ErroUsuario(`Este pedido tem a venda ${v.numero} no Olist. Atualize a tela e cancele de novo, para cancelar nos dois lugares.`, 409);
}

/** Cancela o pedido aqui e põe a venda do Olist na fila. Tudo é conferido de novo: a tela pode estar velha. */
export async function cancelarPedido(env: Env, id: string, b: Raw, venda: Raw | undefined, por: string) {
  const cfg = await cfgCancelar(env);
  if (!vale(cfg, venda)) throw new ErroUsuario("O cancelamento no Olist não vale para este pedido. Atualize a tela.", 409);
  if ((venda?.olist_id ?? null) !== (b.olistId ?? null)) throw new ErroUsuario("A venda do Olist ligada a este pedido mudou. Atualize a tela e confira.", 409);
  const p = await env.DB.prepare(`SELECT p.situacao, ${RECEBIDO} AS recebido FROM pedidos p WHERE p.id=?`).bind(id).first<Raw>();
  if (!p) throw new ErroUsuario("Pedido não encontrado.", 404);
  if (p.recebido > 0) throw new ErroUsuario("Este pedido tem recebimento registrado. Devolva o dinheiro e desfaça o recebimento no Financeiro antes de cancelar.", 409);
  const fora = FORA.includes(p.situacao);
  if (fora && typeof b.voltou !== "boolean") throw new ErroUsuario("Diga se o produto já voltou para a loja.", 400, "voltou");
  const espera = fora && !b.voltou, t = agora();
  let posNaFila = false;
  if (venda) {
    try {
      const r = await env.DB.prepare("INSERT INTO olist_cancelamentos (pedido_id, olist_id, olist_numero, valor, teste, estado, proxima_em, por, criado_em) VALUES (?,?,?,?,?,?,?,?,?) ON CONFLICT(pedido_id) DO NOTHING")
        .bind(id, venda.olist_id, String(venda.numero ?? ""), Number(venda.valor ?? 0), eTeste(venda.nome) ? 1 : 0, espera ? "espera" : "fila", t, por, t).run();
      posNaFila = r.meta.changes > 0;
    } catch (e: any) { if (/UNIQUE/i.test(String(e?.message))) throw new ErroUsuario("Esta venda do Olist já está sendo cancelada por outro pedido.", 409); throw e; }
    if (!posNaFila) throw new ErroUsuario("Este pedido já está com o cancelamento em andamento.", 409);
  }
  // a fila só anda com o pedido cancelado aqui (andarCancelamentos), então a ordem não abre brecha; se não cancelar, sai da fila
  try { await mudarSituacao(env, id, "cancelado", por, { devolucao: true, foraDaLoja: espera, nota: espera ? "Cancelado; o produto ainda não voltou para a loja" : fora ? "Cancelado; o produto já voltou para a loja" : undefined }); }
  catch (e) { if (posNaFila) await env.DB.prepare("DELETE FROM olist_cancelamentos WHERE pedido_id=? AND estado IN ('fila','espera') AND antes IS NULL").bind(id).run(); throw e; }
  return { ok: true, estado: venda ? (espera ? "espera" : "fila") : "sem_venda" };
}

/** Cancela a venda feita direto no Olist: só entra na fila; quem mexe lá é o andarCancelamentos, com as mesmas travas. */
export async function cancelarVenda(env: Env, id: string, b: Raw, diretas: () => Promise<Raw[]>, por: string) {
  const cfg = await cfgCancelar(env), v = await vendaDireta(env, id, diretas);
  if (!v) throw new ErroUsuario("Esta venda mudou ou já faz parte de um pedido do site. Atualize a tela.", 409);
  if (!vale(cfg, v)) throw new ErroUsuario("Cancelar no Olist pelo painel ainda não vale para esta venda.", 409);
  if (/^cancel/i.test(String(v.situacao ?? ""))) throw new ErroUsuario("Esta venda já está cancelada no Olist.", 409);
  if (typeof b.voltou !== "boolean") throw new ErroUsuario("Diga se o produto está na loja.", 400, "voltou");
  const t = agora(), estado = b.voltou ? "fila" : "espera";
  const r = await env.DB.prepare("INSERT INTO olist_cancelamentos (pedido_id, olist_id, olist_numero, valor, teste, estado, proxima_em, por, criado_em) VALUES (?,?,?,?,?,?,?,?,?) ON CONFLICT DO NOTHING")
    .bind(id, v.olist_id, String(v.numero ?? ""), Number(v.total ?? 0), eTeste(v.nome) ? 1 : 0, estado, t, por, t).run();
  if (!r.meta.changes) throw new ErroUsuario("Esta venda já está com o cancelamento em andamento.", 409);
  await auditar(env, por, "venda", id, "cancelar no Olist", null, { numero: v.numero, voltou: b.voltou });
  return { ok: true, estado };
}

/** Decisão do dono sobre um cancelamento: o produto voltou, tentar de novo (só se nada foi mexido) ou já resolvi no Olist. */
export async function resolverCancelar(env: Env, id: string, acao: unknown, por: string) {
  const t = agora(), Q: Record<string, D1PreparedStatement> = {
    voltou: env.DB.prepare("UPDATE olist_cancelamentos SET estado='fila', proxima_em=?1 WHERE pedido_id=?2 AND estado='espera'").bind(t, id),
    tentar: env.DB.prepare("UPDATE olist_cancelamentos SET estado='fila', proxima_em=?1, tentativas=0, erros=0, erro=NULL WHERE pedido_id=?2 AND estado='parado' AND mexeu=0").bind(t, id),
    resolvido: env.DB.prepare("UPDATE olist_cancelamentos SET estado='feito', terminado_em=?1, erro=NULL WHERE pedido_id=?2 AND estado IN ('parado','espera')").bind(t, id),
  };
  const q = Q[String(acao)]; if (!q) throw new ErroUsuario("Ação desconhecida.");
  if (acao !== "resolvido" && (await cfgCancelar(env)).modo === "desligado") throw new ErroUsuario("O cancelamento no Olist está desligado.", 409);
  if (!(await q.run()).meta.changes) throw new ErroUsuario("Este cancelamento já mudou. Atualize a tela.", 409);
  await auditar(env, por, "pedido", id, "cancelamento no Olist: " + acao, null, null);
  return situacaoCancelar(env);
}

/** Situação para a tela Pedidos: só o que ainda pede atenção. */
export async function cancelamentosAbertos(env: Env): Promise<Map<string, Raw>> {
  if (!cancelarExiste(env)) return new Map();
  const r = (await env.DB.prepare("SELECT pedido_id, olist_numero, estado, erro, mexeu FROM olist_cancelamentos WHERE estado<>'feito'").all<Raw>()).results;
  return new Map(r.map((x) => [x.pedido_id, { numero: x.olist_numero, estado: x.estado, erro: x.erro, mexeu: x.mexeu }]));
}

const grava = (env: Env, id: string, m: Raw) => { const k = Object.keys(m); return env.DB.prepare(`UPDATE olist_cancelamentos SET ${k.map((x) => x + "=?").join(", ")} WHERE pedido_id=?`).bind(...k.map((x) => m[x]), id).run(); };
const saldo = async (env: Env, id: string | number) => { const s = Number((await olist(env, "GET", `/estoque/${id}`)).saldo); if (!Number.isFinite(s)) throw new Error("O Olist não informou o saldo do produto."); return s; };
class Parar extends Error {}

async function andar(env: Env, c: Raw, cfg: Cfg) {
  const id = c.pedido_id, fim = async (nota: string | null) => {
    await grava(env, id, { estado: "feito", erro: nota, terminado_em: agora() });
    if (c.contas > 0 && c.teste && !cfg.contas) await Est.put(env, CHAVE, JSON.stringify({ ...(await cfgCancelar(env)), contas: true })); // havia conta em aberto e ela saiu: a segunda prova
    await env.DB.prepare("UPDATE olist_pedidos SET situacao='Cancelado' WHERE olist_id=?").bind(c.olist_id).run(); // a cópia das vendas demora; a tela já mostra
    if (eVenda(id)) return auditar(env, "olist", "venda", id, nota ?? `Venda ${c.olist_numero} cancelada no Olist, com estoque e contas acertados`, null, null);
    await env.DB.prepare("INSERT INTO pedido_eventos (pedido_id, de, para, nota, por, em) VALUES (?,'cancelado','cancelado',?,'olist',?)").bind(id, nota ?? `Venda ${c.olist_numero} cancelada no Olist, com estoque e contas acertados`, agora()).run();
  };
  if (c.estado === "fila") {
    const o = await olist(env, "GET", `/pedidos/${c.olist_id}`), sit = Number(o.situacao);
    if (sit === CANCELADA && !c.antes) return fim(`A venda ${c.olist_numero} já estava cancelada no Olist. Nada foi mexido lá.`);
    if (sit !== CANCELADA) {
      if (temNota(o)) throw new Parar("A venda tem nota fiscal. Cancele a nota e a venda no Olist.");
      if (Math.round(Number(o.valorTotalPedido) * 100) !== c.valor) throw new Parar("O valor da venda mudou no Olist. Confira e cancele lá.");
      const q: Record<string, number> = {}; for (const i of (o.itens ?? []) as Raw[]) if (Number(i.produto?.id) > 0) q[i.produto.id] = (q[i.produto.id] ?? 0) + Number(i.quantidade);
      if (!Object.keys(q).length) throw new Parar("A venda do Olist está sem produtos. Confira e cancele lá.");
      const contas = await contasDaVenda(env, c.olist_id);
      if (contas.some((x) => RECEBIDA.includes(x.situacao))) throw new Parar(JA_RECEBIDA);
      const antes: Raw = {}; for (const k of Object.keys(q)) antes[k] = [await saldo(env, k), q[k]];
      await grava(env, id, { antes: JSON.stringify(antes), contas: contas.length }); // antes de mexer: se cair no meio, sabemos que fomos nós
      await olist(env, "PUT", `/pedidos/${c.olist_id}/situacao`, { situacao: CANCELADA });
      if (Number((await olist(env, "GET", `/pedidos/${c.olist_id}`)).situacao) !== CANCELADA) throw new Parar("O Olist não aceitou cancelar a venda. Cancele lá.");
    }
    return grava(env, id, { mexeu: 1, estado: cfg.volta === "pedir" ? "estornar" : "conferindo", tentativas: 0, erro: null, proxima_em: cfg.volta === "pedir" ? agora() : daqui(60) });
  }
  if (c.estado === "estornar") {
    await grava(env, id, { estado: "estornando" }); // não repete: se cair depois daqui, só confere
    try { await olist(env, "POST", `/pedidos/${c.olist_id}/estornar-estoque`); }
    catch (e: any) { if (!(e instanceof OlistIncerto)) throw new Parar("A venda foi cancelada, mas o Olist recusou devolver o estoque. Confira o estoque lá."); }
    return grava(env, id, { estado: "conferindo2", tentativas: 0, proxima_em: daqui(60) });
  }
  if (c.estado === "contas" || c.estado === "contas2") { // o estoque já está certo; falta a conta a receber
    const vivas = await contasDaVenda(env, c.olist_id);
    if (!vivas.length) return fim(null);
    if (vivas.some((x) => RECEBIDA.includes(x.situacao))) throw new Parar("A venda foi cancelada e o estoque voltou, mas a conta a receber já tinha sido recebida. Acerte a conta no Olist.");
    if (c.estado === "contas") {
      await grava(env, id, { estado: "contas2", tentativas: 0, proxima_em: daqui(30) }); // antes: se cair no meio, só confere
      try { await olist(env, "POST", `/pedidos/${c.olist_id}/estornar-contas`); }
      catch (e: any) { if (!(e instanceof OlistIncerto)) throw new Parar("A venda foi cancelada e o estoque voltou, mas o Olist recusou tirar a conta a receber. Exclua a conta lá."); }
      return;
    }
    if (c.tentativas + 1 < VEZES) return grava(env, id, { tentativas: c.tentativas + 1, proxima_em: daqui(60) });
    throw new Parar("A venda foi cancelada e o estoque voltou, mas a conta a receber continua no Olist. Exclua a conta lá.");
  }
  // conferindo | conferindo2 | estornando (o servidor caiu no meio do estorno)
  const antes: Record<string, [number, number]> = JSON.parse(c.antes), falta: string[] = [];
  // só vale o número exato: venda ou entrada de mercadoria no meio da conferência não pode virar prova nem levar a devolver duas vezes
  let parado = true;
  for (const [k, [s, q]] of Object.entries(antes)) { const n = await saldo(env, k); if (n !== s) parado = false; if (n !== s + q) falta.push(`${s} antes, ${n} agora, esperado ${s + q}`); }
  const depois = c.estado !== "conferindo";
  if (!falta.length) {
    if (c.teste && !cfg.volta) await Est.put(env, CHAVE, JSON.stringify({ ...(await cfgCancelar(env)), volta: depois ? "pedir" : "sozinho" })); // a prova que libera o "ligado"
    return grava(env, id, { estado: "contas", tentativas: 0, erro: null, proxima_em: agora() });
  }
  if (c.tentativas + 1 < VEZES) return grava(env, id, { estado: depois ? "conferindo2" : "conferindo", tentativas: c.tentativas + 1, proxima_em: daqui(60) });
  if (!depois && parado && cfg.volta !== "sozinho") return grava(env, id, { estado: "estornar", tentativas: 0, proxima_em: agora() });
  throw new Parar(`A venda foi cancelada, mas o estoque não ficou como esperado (${falta.join("; ")}). Pode ter havido outra venda ou entrada na mesma hora. Confira no Olist.`);
}

/** A cada minuto. Pega a vez no banco: duas execuções juntas não mexem na mesma venda. */
export async function andarCancelamentos(env: Env, max = 3) {
  const cfg = await cfgCancelar(env); if (cfg.modo === "desligado") return { andou: 0 };
  let andou = 0;
  for (; andou < max; andou++) {
    const c = await env.DB.prepare(`SELECT c.* FROM olist_cancelamentos c LEFT JOIN pedidos p ON p.id=c.pedido_id
      WHERE (p.situacao='cancelado' OR c.pedido_id LIKE 'OL%') AND c.estado NOT IN ('espera','feito','parado') AND c.proxima_em<=? ${cfg.modo === "teste" ? "AND c.teste=1" : ""} ORDER BY c.proxima_em LIMIT 1`).bind(agora()).first<Raw>();
    if (!c) break;
    const vez = await env.DB.prepare("UPDATE olist_cancelamentos SET proxima_em=? WHERE pedido_id=? AND estado=? AND proxima_em=?").bind(daqui(TRAVA), c.pedido_id, c.estado, c.proxima_em).run();
    if (!vez.meta.changes) continue;
    try { await andar(env, c, cfg); if (c.erros) await grava(env, c.pedido_id, { erros: 0 }); }
    catch (e: any) {
      const msg = String(e?.message ?? e).slice(0, 300), n = Number(c.erros) + 1;
      if (e instanceof Parar || n >= MAX_ERROS) await grava(env, c.pedido_id, { estado: "parado", erro: e instanceof Parar ? msg : "O Olist não respondeu. Confira a venda lá. " + msg });
      else await grava(env, c.pedido_id, { erros: n, proxima_em: daqui(60 * n), erro: msg });
    }
  }
  return { andou };
}
