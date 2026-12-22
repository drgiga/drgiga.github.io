// Pedido de teste (22/12): Fernando testa o ambiente antes de vender. Fica fora de vendas, relatórios e clientes,
// aparece em Pedidos com "TESTE" e pode ser apagado. Não reserva nem baixa estoque e nada vai ao Olist.
import type { Env, Raw } from "./tipos";
import { ErroUsuario, agora, auditar } from "./util";
import { registrarPedidoSite } from "./pedidos";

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

export async function marcarTeste(env: Env, id: string, teste: boolean, por: string) {
  const r = await env.DB.prepare("UPDATE pedidos SET teste=?, atualizado_em=? WHERE id=?").bind(teste ? 1 : 0, agora(), id).run();
  if (!r.meta.changes) throw new ErroUsuario("Pedido não encontrado.", 404);
  await auditar(env, por, "pedido", id, teste ? "marcar como teste" : "desmarcar teste", null, null);
  return { ok: true };
}

export async function apagarPedidoTeste(env: Env, id: string, por: string) {
  const p = await env.DB.prepare("SELECT teste, reserva_ativa, controla_estoque FROM pedidos WHERE id=?").bind(id).first<Raw>();
  if (!p) throw new ErroUsuario("Pedido não encontrado.", 404);
  if (!p.teste) throw new ErroUsuario("Só pedido de teste pode ser apagado. Marque como teste antes.", 409);
  if (p.reserva_ativa && p.controla_estoque) throw new ErroUsuario("Este pedido ainda segura estoque. Cancele antes de apagar.", 409);
  await env.DB.batch([
    env.DB.prepare("DELETE FROM recebimentos WHERE pedido_id=?").bind(id),
    env.DB.prepare("DELETE FROM pedido_eventos WHERE pedido_id=?").bind(id),
    env.DB.prepare("DELETE FROM pedido_itens WHERE pedido_id=?").bind(id),
    env.DB.prepare("DELETE FROM pedidos WHERE id=? AND teste=1").bind(id),
  ]);
  await auditar(env, por, "pedido", id, "apagar pedido de teste", null, null);
  return { ok: true };
}
