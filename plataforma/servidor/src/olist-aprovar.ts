// Dinheiro entrou -> venda aprovada no Olist (29/12, Fernando: "Quando o dinheiro entrar"). DESLIGADO junto com o envio (olist-envio.ts):
// vale a mesma variável PEDIDOS_OLIST e o mesmo botão do painel, mais a escolha "Quando aprovar".
//  - paga pelo site: o envio cria a venda, confere, e daqui ela sai aprovada em seguida;
//  - dinheiro ou WhatsApp: espera em aberto até a loja registrar o pagamento inteiro no painel (pedidos.pagamento_status = 'pago');
//  - se a aprovação deixou conta a receber em aberto, dá baixa nela, pelo valor cheio, no Pix, no dinheiro e no cartão (Fernando, 29/12:
//    "a empresa aprova, não precisa botar receber"). Só com o pagamento confirmado: em análise não é 'pago';
//  - dinheiro devolvido ou recebimento desfeito depois disso: não mexe lá, avisa a loja para acertar a venda e a conta.
// Como garante: uma linha por pedido, vez pega no banco; a baixa só sai com UMA conta, do mesmo cliente e do mesmo valor da venda;
// baixa sem resposta clara nunca é pedida de novo, só conferida. Qualquer outra coisa para e avisa a loja.
import { olist, OlistIncerto } from "./olist";
import { eTeste } from "./assistente";
import { Est } from "./estado-sync";
import { cfgPedidosOlist, pedidosOlistExiste, motivoOlist, CHAVE } from "./olist-envio";
import { ErroUsuario, agora, auditar } from "./util";
import type { Env, Raw } from "./tipos";

const ABERTA = 0, CANCELADA = 2, APROVADA = 3, INCOMPLETA = 8;
// a busca de cada minuto não relê a história inteira: aprova venda enviada até 60 dias atrás; devolução avisa até 180 (contestação de cartão demora)
const TRAVA = 120, VEZES = 3, MAX_ERROS = 10, DIAS_APROVAR = 60, DIAS_DEVOLVIDO = 180;
const daqui = (seg: number) => new Date(Date.now() + seg * 1000).toISOString();
const cent = (v: unknown) => Math.round(Number(v) * 100);
class Parar extends Error {}
const grava = (env: Env, id: string, m: Raw) => { const k = Object.keys(m); return env.DB.prepare(`UPDATE olist_aprovacoes SET ${k.map((x) => x + "=?").join(", ")} WHERE pedido_id=?`).bind(...k.map((x) => m[x]), id).run(); };
const PAGO = "p.teste=0 AND p.pagamento_status='pago' AND p.situacao NOT IN ('cancelado','expirado') AND NOT EXISTS (SELECT 1 FROM olist_cancelamentos c WHERE c.pedido_id=p.id)";
const lerPago = (env: Env, id: string) => env.DB.prepare(`SELECT p.id, p.total, p.situacao, p.pagamento_forma, COALESCE(p.nome_pedido, c.nome) AS nome, e.olist_id, e.olist_numero FROM pedidos p JOIN olist_envios e ON e.pedido_id=p.id LEFT JOIN clientes c ON c.id=p.cliente_id WHERE p.id=? AND ${PAGO}`).bind(id).first<Raw>();

/** Lido de novo antes de CADA gravação no Olist: desligar para na hora, e pagamento desfeito também. */
async function exigir(env: Env, id: string) {
  const cfg = await cfgPedidosOlist(env), p = await lerPago(env, id);
  if (!p) throw new Parar("O pagamento ou o pedido mudou aqui no painel. Confira a venda no Olist.");
  if (cfg.modo === "desligado" || cfg.aprovar !== "pago" || (cfg.modo === "teste" && !eTeste(p.nome)) || (cfg.modo === "ligado" && !cfg.provadoAprovar)) throw new Error("A aprovação no Olist foi desligada. Nada foi gravado.");
  return p;
}
const hoje = () => new Date(Date.now() - 3 * 3_600_000).toISOString().slice(0, 10).split("-").reverse().join("/"); // a API pede 31/12/2026

async function andar(env: Env, a: Raw) {
  const id = a.pedido_id, p = await lerPago(env, id);
  if (!p) throw new Parar("O pagamento ou o pedido mudou aqui no painel. Confira a venda no Olist.");
  const o = await olist(env, "GET", `/pedidos/${p.olist_id}`), sit = Number(o.situacao);
  const fim = async (nota: string, como: "recebida" | "sem_conta") => {
    await grava(env, id, { estado: "feito", fim: como, erro: null, terminado_em: agora() });
    await env.DB.prepare("INSERT INTO pedido_eventos (pedido_id, de, para, nota, por, em) VALUES (?,?,?,?,'olist',?)").bind(id, p.situacao, p.situacao, nota, agora()).run();
    const c = await cfgPedidosOlist(env);
    // a prova que libera o "ligado": a conta ficou recebida por uma baixa nossa, no Pix ou no cartão (dinheiro pode nem criar conta)
    if (como === "recebida" && a.baixou_em && ["pix", "cartao"].includes(p.pagamento_forma) && eTeste(p.nome) && c.modo === "teste" && !c.provadoAprovar) await Est.put(env, CHAVE, JSON.stringify({ ...c, provadoAprovar: true }));
  };
  if (!Number.isInteger(sit)) throw new Error("O Olist não informou a situação da venda.");
  if (sit === CANCELADA) throw new Parar(`A venda ${p.olist_numero} está cancelada no Olist, mas o pedido está pago aqui.`);
  if (sit === INCOMPLETA) throw new Parar(`A venda ${p.olist_numero} está com dados incompletos no Olist. Complete e aprove lá.`);
  if (cent(o.valorTotalPedido ?? o.valor) !== p.total) throw new Parar(`O valor da venda ${p.olist_numero} mudou no Olist. Confira e aprove lá.`);
  if (a.estado === "fila") {
    if (sit === ABERTA) {
      await exigir(env, id);
      await grava(env, id, { aprovou: 1 }); // antes: se cair no meio, uma devolução ainda avisa a loja
      try { await olist(env, "PUT", `/pedidos/${p.olist_id}/situacao`, { situacao: APROVADA }); }
      catch (e: any) { if (/→ (400|404|409|422):/.test(String(e?.message))) throw new Parar("O Olist não aceitou aprovar a venda. " + motivoOlist(e)); throw e; }
    } // já aprovada por alguém da loja: segue para a conta
    return grava(env, id, { estado: "contas", tentativas: 0, erro: null, proxima_em: agora() });
  }
  if (sit === ABERTA) throw new Parar("O Olist não aprovou a venda. Aprove lá.");
  // contas: a resposta não diz de qual venda é cada conta, então o valor e o cliente têm que bater com os da venda
  const contas = ((await olist(env, "GET", `/contas-receber?idVenda=${p.olist_id}&limit=100`))?.itens ?? []) as Raw[], vivas = contas.filter((x) => x.situacao !== "cancelada");
  const outraVez = () => grava(env, id, { tentativas: Number(a.tentativas) + 1, erro: null, proxima_em: daqui(60) }), ultima = Number(a.tentativas) + 1 >= VEZES;
  if (!vivas.length) {
    if (a.baixou_em) throw new Parar(`Pedi a baixa, mas a conta a receber da venda ${p.olist_numero} sumiu do Olist. Confira lá.`);
    return ultima ? fim(`Venda ${p.olist_numero} aprovada no Olist, sem conta a receber em aberto`, "sem_conta") : outraVez(); // forma que já entra no caixa não cria conta
  }
  const c = vivas[0];
  if (vivas.length > 1 || cent(c.valor) !== p.total || !(Number(o.cliente?.id) > 0) || Number(c.cliente?.id) !== Number(o.cliente.id)) throw new Parar(`Não tenho certeza de qual conta a receber é a da venda ${p.olist_numero}. Dê a baixa no Olist.`);
  if (c.situacao === "pago") return fim(`Venda ${p.olist_numero} aprovada no Olist, com a conta recebida`, "recebida");
  if (a.baixou_em) { if (ultima) throw new Parar(`Pedi a baixa da conta da venda ${p.olist_numero}, e ela segue em aberto no Olist. Confira lá.`); return outraVez(); }
  if (c.situacao === "parcial" || (c.saldo != null && cent(c.saldo) !== p.total)) throw new Parar(`A conta da venda ${p.olist_numero} já tem um recebimento no Olist. Confira lá.`);
  await exigir(env, id);
  await grava(env, id, { baixou_em: agora() });
  try { await olist(env, "POST", `/contas-receber/${Number(c.id)}/baixar`, { data: hoje(), valorPago: p.total / 100, historico: `Pedido do site ${id}` }); }
  catch (e: any) {
    if (!(e instanceof OlistIncerto)) { await grava(env, id, { baixou_em: null }); if (/→ 4\d\d:/.test(String(e?.message))) throw new Parar("A venda foi aprovada, mas o Olist não aceitou a baixa da conta. " + motivoOlist(e)); }
    throw e;
  }
  return grava(env, id, { tentativas: 0, erro: null, proxima_em: agora() }); // a próxima volta confere se ficou recebida
}

/** Depois do envio e a cada minuto: aprova as vendas já conferidas cujo pedido está pago. */
export async function aprovarVendasOlist(env: Env, max = 3) {
  if (!pedidosOlistExiste(env)) return { andou: 0 };
  await env.DB.prepare(`UPDATE olist_aprovacoes SET estado='desfeito', erro='O dinheiro deste pedido voltou ou o recebimento foi desfeito, mas a venda segue aprovada no Olist. Acerte a venda e a conta lá.'
    WHERE estado='feito' AND proxima_em>=? AND (aprovou=1 OR baixou_em IS NOT NULL) AND EXISTS (SELECT 1 FROM pedidos p WHERE p.id=olist_aprovacoes.pedido_id AND p.pagamento_status<>'pago')`).bind(daqui(-DIAS_DEVOLVIDO * 86_400)).run(); // vale também desligado: a venda já está lá
  const cfg = await cfgPedidosOlist(env), so = cfg.modo === "teste" ? "AND TRIM(COALESCE(p.nome_pedido, cl.nome)) LIKE 'teste%'" : "";
  if (cfg.modo === "desligado" || cfg.aprovar !== "pago" || (cfg.modo === "ligado" && !cfg.provadoAprovar)) return { andou: 0 };
  const t = agora(), limite = daqui(-DIAS_APROVAR * 86_400), desde = cfg.aprovarDesde && cfg.aprovarDesde > limite ? cfg.aprovarDesde : limite;
  // só venda enviada depois de escolher "quando o dinheiro entrar": as de antes a loja já tratou à mão
  await env.DB.prepare(`INSERT OR IGNORE INTO olist_aprovacoes (pedido_id, estado, proxima_em, criado_em) SELECT p.id, 'fila', ?1, ?1 FROM pedidos p JOIN olist_envios e ON e.pedido_id=p.id LEFT JOIN clientes cl ON cl.id=p.cliente_id
    WHERE e.estado='conferido' AND e.olist_id IS NOT NULL AND e.enviado_em>=?2 AND NOT EXISTS (SELECT 1 FROM olist_aprovacoes a WHERE a.pedido_id=p.id) AND ${PAGO} ${so} LIMIT 50`).bind(t, desde).run();
  let andou = 0;
  for (; andou < max; andou++) {
    const a = await env.DB.prepare(`SELECT a.* FROM olist_aprovacoes a JOIN pedidos p ON p.id=a.pedido_id LEFT JOIN clientes cl ON cl.id=p.cliente_id WHERE a.estado IN ('fila','contas') AND a.proxima_em<=? ${so} ORDER BY a.proxima_em LIMIT 1`).bind(agora()).first<Raw>();
    if (!a) break;
    const vez = await env.DB.prepare("UPDATE olist_aprovacoes SET proxima_em=? WHERE pedido_id=? AND estado=? AND proxima_em=?").bind(daqui(TRAVA), a.pedido_id, a.estado, a.proxima_em).run();
    if (!vez.meta.changes) continue;
    try { await andar(env, a); if (a.erros) await grava(env, a.pedido_id, { erros: 0 }); }
    catch (e: any) {
      const msg = String(e?.message ?? e).slice(0, 300), n = Number(a.erros) + 1;
      if (e instanceof Parar || n >= MAX_ERROS) await grava(env, a.pedido_id, { estado: "parado", erro: e instanceof Parar ? msg : "O Olist não respondeu. Confira a venda lá. " + msg });
      else await grava(env, a.pedido_id, { erros: n, proxima_em: daqui(60 * n), erro: msg });
    }
  }
  return { andou };
}

/** Aprovação parada: "tentar" recomeça (nunca repete uma baixa sem resposta); "resolvido" = a loja já acertou no Olist. */
export async function resolverAprovacao(env: Env, id: string, acao: unknown, por: string) {
  // dinheiro devolvido e já acertado lá: a linha sai, e se o cliente pagar de novo a venda volta a ser conferida
  if (acao === "resolvido" && (await env.DB.prepare("DELETE FROM olist_aprovacoes WHERE pedido_id=? AND (estado='desfeito' OR (estado='parado' AND EXISTS (SELECT 1 FROM pedidos p WHERE p.id=olist_aprovacoes.pedido_id AND p.pagamento_status<>'pago')))").bind(id).run()).meta.changes) { await auditar(env, por, "pedido", id, "aprovação no Olist: acertada depois da devolução", null, null); return { ok: true }; }
  const t = agora(), q = acao === "tentar" ? env.DB.prepare("UPDATE olist_aprovacoes SET estado='fila', tentativas=0, erros=0, erro=NULL, proxima_em=?1 WHERE pedido_id=?2 AND estado='parado'")
    : acao === "resolvido" ? env.DB.prepare("UPDATE olist_aprovacoes SET estado='feito', fim='loja', erro=NULL, terminado_em=?1 WHERE pedido_id=?2 AND estado='parado'") : null;
  if (!q) throw new ErroUsuario("Ação desconhecida.");
  if (!(await q.bind(t, id).run()).meta.changes) throw new ErroUsuario("Esta venda já mudou. Atualize a tela.", 409);
  await auditar(env, por, "pedido", id, "aprovação no Olist: " + acao, null, null);
  return { ok: true };
}
