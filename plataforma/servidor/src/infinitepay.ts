// Pix pela InfinitePay (Fernando, 22/12: Pix pela InfinitePay, que é grátis; cartão até 3x pelo Asaas).
// Docs: https://www.infinitepay.io/checkout-documentacao. Não tem sandbox: o teste é um Pix real de poucos reais.
// O link leva o preço CHEIO (sem o desconto do Pix) e o desconto vai em options.discounts.pix (exige a chave),
// porque a página deles sempre oferece cartão também: quem pagar no cartão por lá paga o preço cheio.
// O aviso (webhook) não tem assinatura: a URL leva um segredo e o conteúdo só dispara a conferência em /payment_check.
import type { Env, Raw } from "./tipos";
import { ErroUsuario, agora, iguaisSeguro, tokenAleatorio } from "./util";
import { Est } from "./estado-sync";
import { avisarPagoEmDobro, mudarSituacao, RESERVA_ONLINE_MIN } from "./pedidos";
import { jaDevolvido } from "./devolvidos";

const API = "https://api.checkout.infinitepay.io";

export const infinitePayPronto = (env: Env) => !!env.INFINITEPAY_API_KEY;

async function segredoAviso(env: Env) {
  let s = await Est.get(env, "infinitepay:aviso");
  if (!s) { s = tokenAleatorio(24); await Est.put(env, "infinitepay:aviso", s); }
  return s;
}

/** Cria o link de pagamento do Pix. `retorno` = página para onde o cliente volta (a InfinitePay acrescenta order_nsu etc.). */
// Cartão (26/12): mesmo link, só com cartão (o Pix sai da página), pelo total do cartão, e a loja paga a taxa até
// `cartao.semJuros` parcelas (assured_installments); acima disso, até 12x, a taxa é do cliente.
// cliente (28/12): nome, e-mail e WhatsApp vão preenchidos na página da InfinitePay (o código de confirmação dela continua,
// não dá para tirar; só não precisa digitar tudo de novo). Dado inválido fica de fora, para não travar o link.
function clienteInfinitePay(c?: { nome?: string; telefone?: string; email?: unknown }) {
  if (!c) return undefined;
  let tel = String(c.telefone ?? "").replace(/\D/g, ""); if (tel.length >= 12 && tel.startsWith("55")) tel = tel.slice(2);
  const email = String(c.email ?? "").trim();
  const out: Raw = {};
  if (c.nome && String(c.nome).trim().length >= 2) out.name = String(c.nome).trim().slice(0, 80);
  if (/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email)) out.email = email.slice(0, 120);
  if (/^\d{10,11}$/.test(tel)) out.phone_number = "+55" + tel;
  return Object.keys(out).length ? out : undefined;
}
export async function criarLinkInfinitePay(env: Env, origem: string, pedido: { id: string; total: number; descontoPix: number; resumo: string; cliente?: { nome?: string; telefone?: string; email?: unknown } }, retorno: string, cartao?: { semJuros: number }) {
  if (!infinitePayPronto(env)) throw new ErroUsuario(cartao ? "O cartão online ainda não está configurado. Mande o pedido pelo WhatsApp." : "O Pix online ainda não está configurado. Mande o pedido pelo WhatsApp.", 503);
  const cheio = pedido.total + (cartao ? 0 : Math.max(0, pedido.descontoPix));
  const pct = !cartao && pedido.descontoPix > 0 ? Math.round((pedido.descontoPix / cheio) * 10000) / 100 : 0;
  const body: Raw = {
    items: [{ description: `Pedido Dr. Giga ${pedido.id}: ${pedido.resumo}`.slice(0, 120), price: cheio, quantity: 1 }],
    order_nsu: pedido.id,
    redirect_url: retorno,
    webhook_url: `${origem}/api/infinitepay/aviso/${await segredoAviso(env)}`,
    options: {
      single_payment: true, valid_until: new Date(Date.now() + RESERVA_ONLINE_MIN * 60_000).toISOString(),
      ...(cartao ? { payment_methods_enabled: ["credit_card"], assured_installments: Math.max(0, Math.min(12, Math.trunc(cartao.semJuros))) } : {}),
      ...(pct > 0 ? { discounts: { pix: pct } } : {}),
    },
  };
  const cli = clienteInfinitePay(pedido.cliente);
  if (cli) body.customer = cli;
  if (env.INFINITEPAY_HANDLE) body.handle = env.INFINITEPAY_HANDLE.replace(/^\$/, "");
  const criar = () => fetch(`${API}/links`, { method: "POST", headers: { "Content-Type": "application/json", "X-Api-Key": env.INFINITEPAY_API_KEY! }, body: JSON.stringify(body) });
  let r = await criar();
  // dado do cliente recusado (só serve para preencher): tenta uma vez sem ele, para o cliente não perder o pagamento (supervisor 28/12)
  if ((r.status === 400 || r.status === 422) && body.customer) { console.log("infinitepay recusou customer", r.status); delete body.customer; r = await criar(); }
  const out: Raw = await r.json().catch(() => ({}));
  const link = out.url ?? out.link ?? out.checkout_url ?? out.data?.url ?? out.data?.link;
  if (!r.ok || !link) {
    console.log("infinitepay erro", r.status, JSON.stringify(out).slice(0, 400));
    throw new ErroUsuario(`O ${cartao ? "cartão" : "Pix"} online está fora do ar agora. Mande o pedido pelo WhatsApp que a gente resolve.`, 502);
  }
  await env.DB.prepare("INSERT INTO pedido_eventos (pedido_id, de, para, nota, por, em) VALUES (?,?,?,?,?,?)").bind(pedido.id, null, "aguardando_pagamento", cartao ? `Link de cartão InfinitePay criado (${(cheio / 100).toFixed(2)}, até ${cartao.semJuros}x sem juros)` : `Link Pix InfinitePay criado (${(cheio / 100).toFixed(2)} cheio, ${pct}% no Pix)`, "infinitepay", agora()).run();
  return String(link);
}

/** Confere na InfinitePay se o pedido foi pago e, se foi (no valor certo), marca pago. Seguro chamar mais de uma vez. */
export async function conferirInfinitePay(env: Env, d: { order_nsu?: unknown; transaction_nsu?: unknown; slug?: unknown; estorno?: boolean }) {
  const id = String(d.order_nsu ?? ""), tx = String(d.transaction_nsu ?? ""), slug = String(d.slug ?? "");
  if (!/^DG\d+$/.test(id) || !tx || !slug || !infinitePayPronto(env)) return { ok: false };
  const ped = await env.DB.prepare("SELECT id, situacao, pagamento_status, total, desconto_pix, asaas_pagamento_id FROM pedidos WHERE id=?").bind(id).first<Raw>();
  const estornoAvisado = d.estorno === true;
  if (!ped) return { ok: false };
  if (await jaDevolvido(env, "ip:" + tx)) return { ok: true, pago: false }; // a loja já devolveu este pagamento: conferência ou estorno atrasado não muda mais nada
  const body: Raw = { order_nsu: id, transaction_nsu: tx, slug };
  if (env.INFINITEPAY_HANDLE) body.handle = env.INFINITEPAY_HANDLE.replace(/^\$/, "");
  const r = await fetch(`${API}/payment_check`, { method: "POST", headers: { "Content-Type": "application/json", "X-Api-Key": env.INFINITEPAY_API_KEY! }, body: JSON.stringify(body) });
  const out: Raw = await r.json().catch(() => ({}));
  if (!r.ok && r.status >= 500) return { ok: false, erro: true }; // InfinitePay fora: o aviso responde 5xx e eles mandam de novo
  // folga: a porcentagem do Pix vai com 2 casas, então o valor cobrado pode ficar alguns centavos abaixo do total
  const folga = 2 + Math.ceil((Number(ped.total) + Number(ped.desconto_pix ?? 0)) * 0.00005);
  const pago = !!(r.ok && out.success !== false && out.paid === true && Number(out.paid_amount ?? out.amount ?? 0) >= Number(ped.total) - folga);
  // estorno (26/12): a InfinitePay avisa; só vale depois de a própria InfinitePay dizer que não está mais pago, e só para a
  // transação que pagou este pedido
  if (estornoAvisado && ped.pagamento_status === "pago" && ped.asaas_pagamento_id === "ip:" + tx && r.ok && out.success === true && out.paid === false) {
    await env.DB.batch([
      env.DB.prepare("UPDATE pedidos SET pagamento_status='estornado', atualizado_em=? WHERE id=? AND pagamento_status='pago'").bind(agora(), id),
      env.DB.prepare("INSERT INTO pedido_eventos (pedido_id, de, para, nota, por, em) VALUES (?,?,?,?,?,?)").bind(id, ped.situacao, ped.situacao, "Pagamento estornado na InfinitePay", "infinitepay", agora()),
    ]);
    return { ok: true, pago: false, estornado: true };
  }
  if (estornoAvisado && ped.pagamento_status === "pago") {
    // avisou estorno, mas não deu para confirmar (ainda pago, resposta com erro ou outra transação): não muda nada, deixa a nota
    await env.DB.prepare("INSERT INTO pedido_eventos (pedido_id, de, para, nota, por, em) VALUES (?,?,?,?,?,?)").bind(id, ped.situacao, ped.situacao, "A InfinitePay avisou um estorno, mas não deu para confirmar. Confira no app da InfinitePay.", "infinitepay", agora()).run();
  }
  if (!pago) return { ok: true, pago: false };
  // uma transação vale para um pedido só (gravado de uma vez: dois avisos ao mesmo tempo não usam a mesma)
  const ref = "ip:" + tx;
  if (ped.asaas_pagamento_id !== ref) {
    const ok = await env.DB.prepare("UPDATE pedidos SET asaas_pagamento_id=? WHERE id=? AND asaas_pagamento_id IS NULL AND NOT EXISTS (SELECT 1 FROM pedidos WHERE asaas_pagamento_id=?)").bind(ref, id, ref).run();
    if (!ok.meta.changes) return { ok: true, pago: false };
  }
  if (ped.situacao === "aguardando_pagamento") {
    const como = out.capture_method === "credit_card" ? `Cartão${Number(out.installments) > 1 ? " " + Number(out.installments) + "x" : ""}` : "Pix";
    const parc = Math.trunc(Number(out.installments));
    if (out.capture_method === "credit_card" && parc >= 1 && parc <= 12) await env.DB.prepare("UPDATE pedidos SET parcelas=? WHERE id=?").bind(parc, id).run(); // parcelas que o cliente escolheu de verdade
    await mudarSituacao(env, id, "pago", "infinitepay", { sistema: true, nota: `${como} confirmado na InfinitePay (${tx})` });
  } else if (ped.pagamento_status !== "pago") {
    await env.DB.batch([
      env.DB.prepare("UPDATE pedidos SET pagamento_status='pago', atualizado_em=? WHERE id=?").bind(agora(), id),
      env.DB.prepare("INSERT INTO pedido_eventos (pedido_id, de, para, nota, por, em) VALUES (?,?,?,?,?,?)").bind(id, ped.situacao, ped.situacao, "ATENÇÃO: pagamento confirmado na InfinitePay com o pedido já " + ped.situacao + ". Confira o estoque e fale com o cliente (estornar ou reativar).", "infinitepay", agora()),
    ]);
    await avisarPagoEmDobro(env, id);
  }
  return { ok: true, pago: true };
}

/** Aviso da InfinitePay. Responde rápido; 400 quando não reconhece (eles tentam de novo em erro). */
export async function avisoInfinitePay(env: Env, segredo: string, req: Request) {
  const s = await Est.get(env, "infinitepay:aviso");
  if (!s || !iguaisSeguro(segredo, s)) return { status: 401, corpo: { ok: false } };
  const b: Raw = await req.json().catch(() => null);
  if (!b?.order_nsu) return { status: 400, corpo: { ok: false } };
  const estorno = /refund|estorn|chargeback/i.test(`${b.status ?? ""} ${b.event ?? ""} ${b.type ?? ""}`);
  const r = await conferirInfinitePay(env, { order_nsu: b.order_nsu, transaction_nsu: b.transaction_nsu, slug: b.invoice_slug ?? b.slug, estorno });
  return { status: (r as Raw).erro ? 502 : 200, corpo: r };
}
