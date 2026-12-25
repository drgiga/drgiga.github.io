// Conferência do pedido que chega pelo WhatsApp (Fernando, 24/12): o servidor refaz a conta com as regras da loja e avisa no
// painel quando o valor não bate. Nunca recusa o pedido: a mensagem do cliente já foi, quem decide é a loja.
import type { Env, Raw } from "./tipos";
import { ErroUsuario, soDigitos } from "./util";
import { exportar } from "./catalogo";
import { calcularPedido, normalizar, type Contexto } from "./preco";
import { lerBase } from "./publicar";

const brl = (c: number) => (c / 100).toLocaleString("pt-BR", { style: "currency", currency: "BRL" });
export interface ValoresPedido { subtotal: number; desconto: number; pix: number; frete: number; total: number; clube: number }

/** Sem o estoque: produto que acabou depois da compra não impede conferir o preço. */
const semEstoque = (produtos: Raw[]) => produtos.map((p) => ({ ...p, st: null, v: p.v?.map((v: Raw) => ({ ...v, st: null })) }));

async function refazer(d: Raw, b: Raw, v: ValoresPedido, telefone: string, ctx: Contexto) {
  const c = await calcularPedido({ ...d, produtos: semEstoque(d.produtos ?? []) }, {
    items: b.items.map((i: Raw) => ({ productId: Number(i.productId), flavor: i.flavor || null, qty: Number(i.qty) })),
    couponCode: String(b.typedCoupon || b.couponCode || ""), creditoClube: v.clube, delivery: b.delivery === "entrega" ? "entrega" : "retirada",
    cep: b.address?.cep, neighborhood: b.address?.neighborhood, paymentMethod: b.paymentMethod, installments: Number(b.installments) || 1, phone: telefone,
  }, ctx);
  // CEP fora da nossa lista ou lista fora do ar: aceita o frete se for o de uma das faixas da loja
  const taxas = (d.config?.frete?.faixasKm ?? []).map((f: Raw) => f.taxaCentavos), semCep = c.shippingStatus === "to-confirm" && v.frete > 0 && taxas.includes(v.frete);
  const frete = semCep ? v.frete : c.shippingFeeCents, total = c.totalCents + (semCep ? v.frete : 0);
  const itens = b.items.every((i: Raw, k: number) => Number(i.unitCents) === c.linhas[k].unit);
  return { total, bate: itens && total === v.total && c.subtotalCents === v.subtotal && c.discountCents === v.desconto && c.pixDiscountCents === v.pix && frete === v.frete };
}

/** Devolve o aviso para a loja, ou null se a conta bate com o painel ou com o que está publicado na loja agora. */
export async function conferirValor(env: Env, b: Raw, v: ValoresPedido, telefone: string, contexto: Contexto): Promise<string | null> {
  // primeira compra e limite de uso não mudam a conta que o cliente viu
  const ctx: Contexto = { ...contexto, jaComprou: async () => false, usosCupom: async () => 0 };
  try {
    const banco = await exportar(env);
    if (!banco.produtos?.length) return null;
    let r: Awaited<ReturnType<typeof refazer>> | null = null, motivo = "";
    try { r = await refazer(banco, b, v, telefone, ctx); } catch (e) { if (!(e instanceof ErroUsuario)) throw e; motivo = e.message; }
    if (r?.bate) return null;
    // mudança feita no painel e ainda não publicada: vale o que o cliente viu na loja (os cupons vêm do banco; os de parceiro vão cifrados)
    const txt = await lerBase(env);
    if (txt) {
      const loja = JSON.parse(txt);
      try { if ((await refazer({ ...loja, config: { ...loja.config, cupons: banco.config?.cupons } }, b, v, telefone, ctx)).bate) return null; } catch (e) { if (!(e instanceof ErroUsuario)) throw e; }
    }
    if (!r) return `Confira o valor: não consegui refazer a conta deste pedido (${motivo})`;
    return r.total === v.total ? "Confira o valor: o total bate, mas o preço dos itens, o desconto ou o frete não."
      : `Confira o valor: o pedido chegou com ${brl(v.total)} e a conta do painel dá ${brl(r.total)}.`;
  } catch (e) {
    console.log("conferir valor", String(e).slice(0, 200));
    return "Confira o valor: não consegui refazer a conta deste pedido agora.";
  }
}

/** O cadastro do cliente não muda por um pedido (qualquer um pode digitar o telefone de outro). A diferença vira aviso. */
export function conferirCadastro(antes: { nome: string | null; email: string | null } | null, nome: string, email: string | null): string | null {
  if (!antes) return null;
  const primeiro = (x: unknown) => normalizar(String(x ?? "")).split(" ")[0], a: string[] = [];
  if (antes.nome && primeiro(antes.nome) !== primeiro(nome)) a.push(`Este WhatsApp está cadastrado como ${antes.nome}, mas o pedido veio em nome de ${nome}.`);
  if (email && antes.email && antes.email.toLowerCase() !== email) a.push(`O e-mail do pedido (${email}) é diferente do cadastro.`);
  return a.length ? "Confira o cliente: " + a.join(" ") : null;
}

/** A loja reenvia sozinha o pedido que não chegou na hora: avisa, porque ele pode já ter sido atendido pelo WhatsApp. */
export function conferirAtraso(segundos: unknown, agora = Date.now()): string | null {
  const s = Number(segundos); // contado pelo próprio aparelho: relógio errado não atrapalha
  if (!(s >= 600 && s <= 48 * 3600)) return null;
  const quando = new Date(agora - s * 1000).toLocaleString("pt-BR", { timeZone: "America/Recife", day: "2-digit", month: "2-digit", hour: "2-digit", minute: "2-digit" });
  return `Confira se já foi atendido: o cliente fez este pedido em ${quando}, mas ele só chegou ao painel agora.`;
}

/** Cupom de primeira compra: a loja só sabe do aparelho. Aqui olha o telefone (8 últimos números) no site e nas vendas do Olist.
 *  Só avisa; o desconto fica como o cliente viu. Rodar antes de gravar o pedido novo. */
export async function conferirPrimeiraCompra(env: Env, cupom: Raw | null, telefone: string): Promise<string | null> {
  if (!cupom?.primeira) return null;
  const fone = soDigitos(telefone).slice(-8);
  try {
    const site = await env.DB.prepare(`SELECT p.numero, substr(datetime(p.criado_em,'-3 hours'),1,10) AS dia FROM pedidos p JOIN clientes c ON c.id=p.cliente_id
      WHERE substr(c.telefone,-8)=? AND p.teste=0 AND p.situacao NOT IN ('cancelado','expirado') ORDER BY p.criado_em LIMIT 1`).bind(fone).first<{ numero: number; dia: string }>();
    const olist = site ? null : await env.DB.prepare(`SELECT numero, substr(data,1,10) AS dia FROM olist_pedidos
      WHERE substr(cliente_fone,-8)=? AND COALESCE(situacao,'') NOT LIKE 'Cancel%' ORDER BY data LIMIT 1`).bind(fone).first<{ numero: string; dia: string }>();
    const v = site ?? olist;
    if (!v) return null;
    const dia = String(v.dia ?? "").split("-").reverse().join("/");
    return `Confira o cupom: ${cupom.codigo} é só para a primeira compra, e este WhatsApp já comprou em ${dia} (${site ? "pedido" : "venda do Olist"} nº ${v.numero}). Você decide se mantém o desconto.`;
  } catch (e) { console.log("conferir primeira compra", String(e).slice(0, 200)); return null; }
}
