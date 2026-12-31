// Pedido de teste (22/12): Fernando testa o ambiente antes de vender. Fica fora de vendas, relatórios e clientes,
// aparece em Pedidos com "TESTE" e pode ser apagado. Não reserva nem baixa estoque e nada vai ao Olist.
import type { Env, Raw } from "./tipos";
import { ErroUsuario, agora, auditar } from "./util";
import { mudarSituacao, registrarPedidoSite } from "./pedidos";

export async function criarPedidoTeste(env: Env, por: string) {
  const p = await env.DB.prepare("SELECT id, nome, sku, preco, preco_promo FROM produtos WHERE ativo=1 ORDER BY ordem LIMIT 1").first<Raw>();
  if (!p) throw new ErroUsuario("Importe o catálogo antes do pedido de teste.", 409);
  const v = p.preco_promo ?? p.preco;
  const r = await registrarPedidoSite(env, {
    name: "Pedido de teste", phone: "0000000000", ref: String(Date.now()).slice(-10),
    items: [{ productId: p.id, name: p.nome, sku: p.sku, qty: 1, unitCents: v }],
    subtotalCents: v, discountCents: 0, pixDiscountCents: 0, shippingFeeCents: 0, totalCents: v,
    paymentMethod: "pix", delivery: "retirada", notes: "Pedido de teste criado no painel",
  }, "painel-teste");
  await env.DB.prepare("UPDATE pedidos SET teste=1 WHERE id=?").bind(r.id).run();
  await auditar(env, por, "pedido", r.id, "criar pedido de teste", null, { total: v });
  return { id: r.id, numero: r.numero };
}

/** Por que o pedido `p` não pode virar teste agora ('' = pode). Marcado, ele some da fila e nada mais vai ao Olist nem volta de lá:
 *  venda viva no Olist ficaria órfã. Venda já cancelada lá não prende (28/12, supervisor). */
const CANCELADA_LA = `(EXISTS (SELECT 1 FROM olist_cancelamentos x WHERE x.pedido_id=p.id AND x.estado='feito')
  OR EXISTS (SELECT 1 FROM olist_pedidos q WHERE q.olist_id IN (p.olist_pedido_id, (SELECT v.olist_id FROM olist_envios v WHERE v.pedido_id=p.id)) AND LOWER(COALESCE(q.situacao,'')) LIKE 'cancel%'))`;
const NAO_MARCA = `(CASE
  WHEN EXISTS (SELECT 1 FROM olist_cancelamentos x WHERE x.pedido_id=p.id AND x.estado<>'feito') THEN 'cancelando'
  WHEN EXISTS (SELECT 1 FROM olist_envios o WHERE o.pedido_id=p.id AND (o.estado IN ('enviando','incerto') OR (o.tentou_em IS NOT NULL AND o.estado<>'cancelado')))
    OR EXISTS (SELECT 1 FROM assistente_propostas a WHERE a.ref=p.id AND a.tipo='pedido' AND a.estado IN ('enviando','incerto')) THEN 'enviando'
  WHEN (p.olist_pedido_id IS NOT NULL OR EXISTS (SELECT 1 FROM olist_envios o WHERE o.pedido_id=p.id AND (o.olist_id IS NOT NULL OR o.estado IN ('enviado','conferido','divergente')))) AND NOT ${CANCELADA_LA} THEN 'olist'
  WHEN EXISTS (SELECT 1 FROM assistente_propostas a WHERE a.ref=p.id AND a.tipo='pedido' AND a.estado IN ('feita','divergente')) THEN 'olist'
  WHEN EXISTS (SELECT 1 FROM clube_pedidos k WHERE k.pedido_id=p.id AND k.usou>0 AND k.resolvido=0) THEN 'credito'
  ELSE '' END)`;
const PORQUE: Record<string, string> = {
  cancelando: "O cancelamento no Olist ainda não terminou. Espere terminar antes de marcar como teste.",
  enviando: "O envio ao Olist está em andamento ou sem resposta. Resolva o envio antes de marcar como teste.",
  olist: "Já foi para o Olist; cancele lá antes de marcar como teste.",
  credito: "Usou crédito do clube; cancele o pedido antes, para o crédito voltar.",
};

export async function marcarTeste(env: Env, id: string, teste: boolean, por: string) {
  if (teste) {
    // A trava vai dentro da gravação: se o envio pegar a vez um instante antes, nada é marcado; se marcar antes, o envio não acha mais a linha.
    const [r] = await env.DB.batch([
      env.DB.prepare(`UPDATE pedidos AS p SET teste=1, atualizado_em=? WHERE p.id=? AND ${NAO_MARCA}=''`).bind(agora(), id),
      env.DB.prepare(`DELETE FROM olist_envios WHERE pedido_id=? AND estado IN ('fila','parado') AND olist_id IS NULL AND tentou_em IS NULL
        AND EXISTS (SELECT 1 FROM pedidos p WHERE p.id=olist_envios.pedido_id AND p.teste=1)`).bind(id),
    ]);
    if (!r.meta.changes) {
      const p = await env.DB.prepare(`SELECT ${NAO_MARCA} AS m FROM pedidos p WHERE p.id=?`).bind(id).first<Raw>();
      if (!p) throw new ErroUsuario("Pedido não encontrado.", 404);
      throw new ErroUsuario(PORQUE[p.m] ?? "O pedido mudou agora. Tente de novo.", 409);
    }
  } else {
    const r = await env.DB.prepare("UPDATE pedidos SET teste=0, atualizado_em=? WHERE id=?").bind(agora(), id).run();
    if (!r.meta.changes) throw new ErroUsuario("Pedido não encontrado.", 404);
  }
  await auditar(env, por, "pedido", id, teste ? "marcar como teste" : "desmarcar teste", null, null);
  return { ok: true };
}

export async function apagarPedidoTeste(env: Env, id: string, por: string, estornoConfirmado = false) {
  const p = await env.DB.prepare("SELECT teste, reserva_ativa, controla_estoque, pagamento_status FROM pedidos WHERE id=?").bind(id).first<Raw>();
  if (!p) throw new ErroUsuario("Pedido não encontrado.", 404);
  if (!p.teste) throw new ErroUsuario("Só pedido de teste pode ser apagado. Marque como teste antes.", 409);
  if (p.reserva_ativa && p.controla_estoque) throw new ErroUsuario("Este pedido ainda segura estoque. Cancele antes de apagar.", 409);
  if (await env.DB.prepare("SELECT 1 FROM olist_cancelamentos WHERE pedido_id=? AND estado<>'feito'").bind(id).first()) throw new ErroUsuario("O cancelamento deste pedido no Olist ainda não terminou. Resolva antes de apagar.", 409);
  // teste com dinheiro de verdade (26/12, Pix real): só sai depois que o dono confirma que já devolveu o valor
  if (p.pagamento_status === "pago" && !estornoConfirmado) throw new ErroUsuario("Este pedido de teste foi pago de verdade. Devolva o valor (estorno) no app da empresa de pagamento antes de apagar.", 409, "estorno");
  await env.DB.batch([
    env.DB.prepare("DELETE FROM recebimentos WHERE pedido_id=?").bind(id),
    env.DB.prepare("DELETE FROM pedido_eventos WHERE pedido_id=?").bind(id),
    env.DB.prepare("DELETE FROM pedido_itens WHERE pedido_id=?").bind(id),
    env.DB.prepare("DELETE FROM pedidos WHERE id=? AND teste=1").bind(id),
  ]);
  await auditar(env, por, "pedido", id, p.pagamento_status === "pago" ? "apagar pedido de teste (pago; estorno confirmado pelo dono)" : "apagar pedido de teste", null, null);
  return { ok: true };
}

/** Vários pedidos de teste de uma vez (28/12). Cada um é conferido aqui, não na tela: o que não pode sair fica, com o motivo.
 *  Pago nunca sai em lote (depende do estorno, um por um). Quem ainda segura estoque é cancelado antes, para soltar a reserva. */
export async function apagarPedidosTeste(env: Env, ids: unknown, por: string) {
  if (!Array.isArray(ids) || !ids.length || ids.some((i) => !/^DG\d+$/.test(String(i)))) throw new ErroUsuario("Escolha os pedidos de teste.");
  const L = [...new Set(ids.map(String))];
  if (L.length > 40) throw new ErroUsuario("No máximo 40 pedidos de cada vez.");
  const apagados: string[] = [], ficaram: { id: string; numero: number | null; motivo: string }[] = [];
  for (const id of L) {
    const p = await env.DB.prepare(`SELECT p.numero, p.teste, p.reserva_ativa, p.controla_estoque, p.pagamento_status, p.situacao, p.olist_pedido_id,
      EXISTS (SELECT 1 FROM recebimentos r WHERE r.pedido_id=p.id AND r.desfeito_em IS NULL) AS recebido,
      EXISTS (SELECT 1 FROM pedido_eventos e WHERE e.pedido_id=p.id AND e.para='separando') AS baixou,
      EXISTS (SELECT 1 FROM olist_envios o WHERE o.pedido_id=p.id AND (o.olist_id IS NOT NULL OR o.estado IN ('enviando','incerto')))
        OR EXISTS (SELECT 1 FROM olist_cancelamentos x WHERE x.pedido_id=p.id AND x.estado<>'feito') AS no_olist,
      EXISTS (SELECT 1 FROM clube_pedidos k WHERE k.pedido_id=p.id AND k.usou>0 AND k.resolvido=0) AS credito
      FROM pedidos p WHERE p.id=?`).bind(id).first<Raw>();
    const motivo = !p ? "já não existe" : !p.teste ? "não está marcado como teste" : p.pagamento_status === "pago" ? "foi pago; depende do estorno, apague um por um"
      // o aviso de um Pix ou cartão pago logo depois não acharia mais o pedido, e o dinheiro entraria sem registro
      : p.situacao === "aguardando_pagamento" ? "ainda espera o pagamento; cancele antes ou espere vencer"
      : p.recebido ? "tem recebimento registrado; desfaça antes no Financeiro"
      : p.olist_pedido_id || p.no_olist ? "já foi para o Olist; cancele lá antes" : p.controla_estoque && p.baixou && !["novo", "pago", "cancelado"].includes(p.situacao) ? "já deu baixa no estoque; acerte o estoque e apague um por um"
      : p.credito ? "usou crédito do clube; cancele antes, para o crédito voltar" : "";
    if (motivo) { ficaram.push({ id, numero: p?.numero ?? null, motivo }); continue; }
    try {
      if (p!.reserva_ativa && p!.controla_estoque) await mudarSituacao(env, id, "cancelado", por, { nota: "Pedido de teste excluído" });
      await apagarPedidoTeste(env, id, por);
      apagados.push(id);
    } catch (e: any) {
      if (!(e instanceof ErroUsuario)) console.log("apagar teste", id, e?.message);
      ficaram.push({ id, numero: p!.numero, motivo: e instanceof ErroUsuario ? e.message : "não deu para apagar agora; tente de novo" });
    }
  }
  return { apagados, ficaram };
}

/** Teste do Asaas pelo painel (22/12): pedido de teste + checkout NO SANDBOX. Clientes não veem nada. */
export async function testeAsaas(env: Env, forma: string, por: string) {
  if (!env.ASAAS_API_KEY) throw new ErroUsuario("Falta a chave do Asaas (segredo ASAAS_API_KEY).", 409);
  const { criarCheckout } = await import("./asaas");
  const r = await criarPedidoTeste(env, por);
  const p = await env.DB.prepare("SELECT total FROM pedidos WHERE id=?").bind(r.id).first<Raw>();
  const cartao = forma === "cartao";
  await env.DB.prepare("UPDATE pedidos SET situacao='aguardando_pagamento', pagamento_forma=?, parcelas=?, atualizado_em=? WHERE id=?").bind(cartao ? "cartao" : "pix", cartao ? 3 : 1, agora(), r.id).run();
  const link = await criarCheckout(env, { id: r.id, total: p!.total, parcelas: cartao ? 3 : 1, forma: cartao ? "cartao" : "pix", nome: "Pedido de teste", telefone: "81999999999", resumo: "Teste do painel (sandbox)" }, 3, true);
  return { id: r.id, numero: r.numero, link };
}
