// Mercado Pago dentro da loja (26/12): Pix com QR Code na tela, cartão com token dos campos do Mercado Pago,
// aviso assinado e conferência sempre no próprio Mercado Pago.
import { describe, it, expect, beforeAll, vi } from "vitest";
import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { createHmac } from "node:crypto";
import { ambiente } from "./ambiente";
import { importar } from "../src/catalogo";
import { assinaturaMpValida } from "../src/mercadopago";

const dados = JSON.parse(readFileSync(resolve(__dirname, "./amostra/dados.json"), "utf8"));
let env: any, worker: any;
const criados: { body: any; idem: string; auth: string }[] = [];
const pagamentos = new Map<string, any>(); // o "Mercado Pago" de mentira
let cartaoStatus = "approved", cartaoDetalhe = "accredited", cartaoValorPago = 0, leituraFora = false, perderResposta = false, pixLento = false, comLimite = false;
beforeAll(async () => {
  ({ env } = await ambiente({ INFINITEPAY_API_KEY: "inchk_x", MERCADOPAGO_ACCESS_TOKEN: "APP_USR-segredo", MERCADOPAGO_PUBLIC_KEY: "APP_USR-publica", MERCADOPAGO_WEBHOOK_SECRET: "assinatura", PAGAMENTO_ONLINE: "ligado" }));
  await importar(env, dados, "teste");
  await env.KV.put("ajuste:empresasPagamento", JSON.stringify({ pix: "mercadopago", cartao: "mercadopago" }));
  ({ default: worker } = await import("../src/index"));
  vi.stubGlobal("fetch", async (url: any, init?: any) => {
    const u = String(url);
    if (u === "https://api.mercadopago.com/v1/payments" && init?.method === "POST") {
      const body = JSON.parse(init.body);
      if (body.payment_method_id === "pix") comLimite = !!init.signal;
      if (pixLento && body.payment_method_id === "pix") throw new DOMException("passou do tempo", "TimeoutError"); // o limite de 15 s estourou
      criados.push({ body, idem: init.headers["X-Idempotency-Key"], auth: init.headers.Authorization });
      const id = String(1000 + criados.length);
      const pix = body.payment_method_id === "pix";
      const pg = { id: Number(id), status: pix ? "pending" : cartaoStatus, status_detail: pix ? "pending_waiting_transfer" : cartaoDetalhe, external_reference: body.external_reference, transaction_amount: body.transaction_amount, currency_id: "BRL", payment_type_id: pix ? "bank_transfer" : "credit_card", installments: body.installments ?? 1, transaction_details: { total_paid_amount: cartaoValorPago || body.transaction_amount }, point_of_interaction: pix ? { transaction_data: { qr_code: "00020126PIX" + id, qr_code_base64: "iVBOR" } } : undefined };
      pagamentos.set(id, pg);
      if (perderResposta) throw new Error("conexão caiu"); // o Mercado Pago aprovou, mas a resposta não chegou
      return new Response(JSON.stringify(pg), { status: 201 });
    }
    if (leituraFora && u.startsWith("https://api.mercadopago.com/v1/payments")) return new Response("{}", { status: 500 });
    const busca = u.match(/^https:\/\/api\.mercadopago\.com\/v1\/payments\/search\?external_reference=(DG\d+)&status=approved/);
    if (busca) return new Response(JSON.stringify({ results: [...pagamentos.values()].filter((x) => x.external_reference === busca[1] && x.status === "approved") }));
    const m = u.match(/^https:\/\/api\.mercadopago\.com\/v1\/payments\/(\d+)$/);
    if (m && init?.method === "PUT") { const pg = pagamentos.get(m[1]); if (!pg || pg.status !== "pending") return new Response("{}", { status: 400 }); pg.status = JSON.parse(init.body).status; return new Response(JSON.stringify(pg)); }
    if (m) return pagamentos.has(m[1]) ? new Response(JSON.stringify(pagamentos.get(m[1]))) : new Response("{}", { status: 404 });
    throw new Error("rede inesperada: " + u);
  });
});
const prod = () => dados.produtos.filter((p: any) => !p.v?.length && !p.pc && p.at !== false).sort((a: any, b: any) => (b.st ?? 0) - (a.st ?? 0))[0];
const req = (path: string, corpo: any, h: Record<string, string> = {}) => worker.fetch(new Request("https://srv" + path, { method: "POST", headers: { "Content-Type": "application/json", Origin: "https://drgiga.github.io", "CF-Connecting-IP": "8.8.8." + Math.floor(Math.random() * 200), ...h }, body: JSON.stringify(corpo) }), env);
const pedido = async (forma: "pix" | "cartao", tel: string) => {
  const r = await req("/api/pedido", { name: "Maria Silva", phone: tel, delivery: "retirada", paymentMethod: forma, installments: forma === "cartao" ? 3 : 1, online: true, items: [{ productId: prod().id, qty: 1 }] });
  const o: any = await r.json();
  expect(r.status, JSON.stringify(o)).toBe(200);
  return { ...o, c: new URL(o.acompanharUrl).searchParams.get("c")! };
};
const situacao = async (id: string) => (await env.DB.prepare("SELECT situacao, pagamento_status, parcelas, asaas_pagamento_id FROM pedidos WHERE id=?").bind(id).first()) as any;
const aviso = (dataId: string, segredo = "assinatura", ts = Math.floor(Date.now() / 1000)) => {
  const v1 = createHmac("sha256", segredo).update(`id:${dataId};request-id:req-1;ts:${ts};`).digest("hex");
  return req(`/api/mercadopago/aviso?data.id=${dataId}&type=payment`, { type: "payment", action: "payment.updated", data: { id: dataId } }, { "x-signature": `ts=${ts},v1=${v1}`, "x-request-id": "req-1" });
};

describe("Mercado Pago dentro da loja", () => {
  it("Pix: devolve o QR Code na resposta (sem página de fora), com o valor do servidor e a chave secreta só no servidor", async () => {
    const o = await pedido("pix", "81955550001");
    expect(o.checkoutUrl).toBeNull();
    expect(o.mp).toMatchObject({ forma: "pix", qr: expect.stringContaining("00020126PIX"), qrImagem: "data:image/png;base64,iVBOR" });
    const c = criados.at(-1)!;
    expect(c.auth).toBe("Bearer APP_USR-segredo");
    expect(c.idem).toBe(`dg-pix-${o.id}`);
    expect(c.body).toMatchObject({ payment_method_id: "pix", external_reference: o.id, transaction_amount: o.totalCents / 100, notification_url: "https://srv/api/mercadopago/aviso" });
    expect(c.body.payer.email).toMatch(/@/);
    expect(JSON.stringify(o)).not.toContain("APP_USR-segredo");
  });
  it("Pix: aviso assinado + conferência no Mercado Pago marca pago; aviso sem assinatura certa é recusado", async () => {
    const o = await pedido("pix", "81955550002");
    const pid = String(criados.at(-1)!.body && [...pagamentos.keys()].at(-1));
    pagamentos.get(pid).status = "approved";
    expect((await aviso(pid, "errada")).status).toBe(401);
    expect((await situacao(o.id)).situacao).toBe("aguardando_pagamento");
    expect((await aviso(pid)).status).toBe(200);
    expect(await situacao(o.id)).toMatchObject({ situacao: "pago", pagamento_status: "pago", asaas_pagamento_id: "mp:" + pid });
  });
  it("Pix: a tela confere sozinha (aviso atrasado) só com o código do aparelho", async () => {
    const o = await pedido("pix", "81955550003");
    const pid = [...pagamentos.keys()].at(-1)!;
    expect(await (await req("/api/mercadopago/conferir", { id: o.id, c: o.c })).json()).toMatchObject({ pago: false });
    pagamentos.get(pid).status = "approved";
    expect(await (await req("/api/mercadopago/conferir", { id: o.id, c: "x".repeat(30) })).json()).toMatchObject({ ok: false });
    expect((await situacao(o.id)).situacao).toBe("aguardando_pagamento");
    expect(await (await req("/api/mercadopago/conferir", { id: o.id, c: o.c })).json()).toMatchObject({ pago: true });
    expect((await situacao(o.id)).situacao).toBe("pago");
  });
  it("valor menor que o pedido ou pagamento de outro pedido não marcam pago", async () => {
    const a = await pedido("pix", "81955550004");
    const pa = [...pagamentos.keys()].at(-1)!;
    pagamentos.get(pa).status = "approved"; pagamentos.get(pa).transaction_amount = 1;
    await aviso(pa);
    expect((await situacao(a.id)).situacao).toBe("aguardando_pagamento");
    // o mesmo pagamento não serve para dois pedidos
    const b = await pedido("pix", "81955550005");
    const pb = [...pagamentos.keys()].at(-1)!;
    pagamentos.get(pb).status = "approved";
    await aviso(pb);
    expect((await situacao(b.id)).situacao).toBe("pago");
    pagamentos.get(pb).external_reference = a.id; pagamentos.get(pb).transaction_amount = a.totalCents / 100;
    await aviso(pb);
    expect((await situacao(a.id)).situacao).toBe("aguardando_pagamento");
  });
  it("cartão: responde a chave pública e as parcelas; o pagamento usa o valor do servidor, não o da loja", async () => {
    const o = await pedido("cartao", "81955550006");
    expect(o.checkoutUrl).toBeNull();
    expect(o.mp).toMatchObject({ forma: "cartao", chavePublica: "APP_USR-publica", totalCents: o.totalCents, parcelasMax: 3 });
    const antes = criados.length;
    cartaoStatus = "approved";
    const r: any = await (await req("/api/mercadopago/cartao", { id: o.id, c: o.c, cartao: { token: "tok_abcdef123", payment_method_id: "master", issuer_id: "24", installments: 3, transaction_amount: 1, payer: { email: "maria@exemplo.com", identification: { type: "CPF", number: "123.456.789-09" } } } })).json();
    expect(r).toEqual({ status: "aprovado" });
    expect(criados.length).toBe(antes + 1);
    expect(criados.at(-1)!.body).toMatchObject({ token: "tok_abcdef123", installments: 3, transaction_amount: o.totalCents / 100, binary_mode: true, payer: { email: "maria@exemplo.com", identification: { type: "CPF", number: "12345678909" } } });
    expect(await situacao(o.id)).toMatchObject({ situacao: "pago", parcelas: 3 });
  });
  it("cartão: parcelas acima do sem juros viram o máximo; recusado explica e deixa tentar outro cartão; código errado não paga", async () => {
    const o = await pedido("cartao", "81955550007");
    expect((await req("/api/mercadopago/cartao", { id: o.id, c: "y".repeat(30), cartao: { token: "tok_abcdef123", payment_method_id: "visa" } })).status).toBe(404);
    cartaoStatus = "rejected"; cartaoDetalhe = "cc_rejected_insufficient_amount";
    const r1: any = await (await req("/api/mercadopago/cartao", { id: o.id, c: o.c, cartao: { token: "tok_1aaaaaaaa", payment_method_id: "visa", installments: 12 } })).json();
    expect(r1.status).toBe("recusado");
    expect(r1.motivo).toContain("limite");
    expect(criados.at(-1)!.body.installments).toBe(3);
    expect((await situacao(o.id)).situacao).toBe("aguardando_pagamento");
    cartaoStatus = "approved";
    const r2: any = await (await req("/api/mercadopago/cartao", { id: o.id, c: o.c, cartao: { token: "tok_2aaaaaaaa", payment_method_id: "visa", installments: 1 } })).json();
    expect(r2.status).toBe("aprovado");
    expect(criados.at(-1)!.idem).not.toBe(criados.at(-2)!.idem);
  });
  it("cartão: no máximo 5 tentativas por pedido", async () => {
    const o = await pedido("cartao", "81955550008");
    cartaoStatus = "rejected"; cartaoDetalhe = "cc_rejected_other_reason";
    for (let i = 0; i < 5; i++) expect((await req("/api/mercadopago/cartao", { id: o.id, c: o.c, cartao: { token: "tok_aaaaaaaa" + i, payment_method_id: "visa" } })).status).toBe(200);
    expect((await req("/api/mercadopago/cartao", { id: o.id, c: o.c, cartao: { token: "tok_bbbbbbbbb", payment_method_id: "visa" } })).status).toBe(429);
    cartaoStatus = "approved";
  });
  it("cartão: cliente pagou com juros (parcelamento sem juros não configurado na conta) deixa nota no pedido", async () => {
    const o = await pedido("cartao", "81955550009");
    cartaoValorPago = o.totalCents / 100 + 20;
    await req("/api/mercadopago/cartao", { id: o.id, c: o.c, cartao: { token: "tok_juros1234", payment_method_id: "visa", installments: 3 } });
    cartaoValorPago = 0;
    const ev: any = await env.DB.prepare("SELECT nota FROM pedido_eventos WHERE pedido_id=? AND para='pago'").bind(o.id).first();
    expect(ev.nota).toContain("com juros");
  });
  it("estorno no Mercado Pago marca o pedido como estornado", async () => {
    const o = await pedido("pix", "81955550010");
    const pid = [...pagamentos.keys()].at(-1)!;
    pagamentos.get(pid).status = "approved";
    await aviso(pid);
    pagamentos.get(pid).status = "refunded";
    await aviso(pid);
    expect((await situacao(o.id)).pagamento_status).toBe("estornado");
  });
  it("Pix pago depois do pedido expirado: não volta sozinho, deixa o ATENÇÃO para a loja", async () => {
    const o = await pedido("pix", "81955550011");
    const pid = [...pagamentos.keys()].at(-1)!;
    await env.DB.prepare("UPDATE pedidos SET situacao='expirado' WHERE id=?").bind(o.id).run();
    pagamentos.get(pid).status = "approved";
    await aviso(pid);
    expect(await situacao(o.id)).toMatchObject({ situacao: "expirado", pagamento_status: "pago" });
  });
  it("cartão: aprovado com a resposta perdida; na nova tentativa acha o aprovado e não cobra de novo", async () => {
    const o = await pedido("cartao", "81955550012");
    cartaoStatus = "approved"; perderResposta = true;
    const r1 = await req("/api/mercadopago/cartao", { id: o.id, c: o.c, cartao: { token: "tok_perdida1", payment_method_id: "visa" } });
    perderResposta = false;
    expect(r1.status).toBeGreaterThanOrEqual(500);
    const antes = criados.length;
    const r2: any = await (await req("/api/mercadopago/cartao", { id: o.id, c: o.c, cartao: { token: "tok_perdida2", payment_method_id: "visa" } })).json();
    expect(r2).toEqual({ status: "aprovado" });
    expect(criados.length).toBe(antes); // não criou outra cobrança
    expect((await situacao(o.id)).situacao).toBe("pago");
  });
  it("segundo pagamento aprovado no mesmo pedido deixa ATENÇÃO para estornar (uma vez)", async () => {
    const o = await pedido("pix", "81955550013");
    const p1 = [...pagamentos.keys()].at(-1)!;
    pagamentos.get(p1).status = "approved";
    await aviso(p1);
    const p2 = "99" + p1;
    pagamentos.set(p2, { ...pagamentos.get(p1), id: Number(p2) });
    await aviso(p2); await aviso(p2);
    const ev = (await env.DB.prepare("SELECT nota FROM pedido_eventos WHERE pedido_id=? AND nota LIKE 'ATENÇÃO%DUAS VEZES%'").bind(o.id).all()).results;
    expect(ev.length).toBe(1);
    expect((ev[0] as any).nota).toContain(p2);
  });
  it("devolvido no painel: conferência ou estorno atrasado do mesmo pagamento não muda nada; pagamento novo entra sem 'DUAS VEZES'", async () => {
    const { marcarDevolvido, cobrarDeNovo, registrarRecebimento } = await import("../src/financeiro");
    await env.DB.prepare("UPDATE produtos SET estoque=estoque+5 WHERE id=?").bind(prod().id).run(); // o que este teste gasta
    const o = await pedido("pix", "81955550071"), velho = [...pagamentos.keys()].at(-1)!, notas = async () => (await env.DB.prepare("SELECT nota FROM pedido_eventos WHERE pedido_id=?").bind(o.id).all()).results.map((x: any) => x.nota).join("|");
    pagamentos.get(velho).status = "approved"; await aviso(velho); expect((await situacao(o.id)).pagamento_status).toBe("pago");
    await marcarDevolvido(env, o.id, "t"); expect((await aviso(velho)).status).toBe(200); expect((await situacao(o.id)).pagamento_status).toBe("estornado"); expect(await notas()).not.toContain("ATENÇÃO");
    // cobrou de novo e recebeu em dinheiro: o aviso do estorno antigo não derruba
    await cobrarDeNovo(env, o.id, "t"); await aviso(velho); expect((await situacao(o.id)).pagamento_status).toBe("pendente");
    const total = (await env.DB.prepare("SELECT total FROM pedidos WHERE id=?").bind(o.id).first()).total; await registrarRecebimento(env, { pedidoId: o.id, valor: total, forma: "Dinheiro" }, "t");
    pagamentos.get(velho).status = "refunded"; await aviso(velho); expect((await situacao(o.id)).pagamento_status).toBe("pago");
    // devolveu também o dinheiro e o cliente pagou por um Pix novo: vale, sem falar em cobrança dupla
    await marcarDevolvido(env, o.id, "t"); await cobrarDeNovo(env, o.id, "t"); pagamentos.set("99071", { ...pagamentos.get(velho), id: 99071, status: "approved" }); await aviso("99071");
    expect(await situacao(o.id)).toMatchObject({ pagamento_status: "pago", asaas_pagamento_id: "mp:99071" }); expect(await notas()).not.toContain("DUAS VEZES");
    // estorno avisado pelo próprio Mercado Pago, cobrado de novo e pago: o mesmo aviso repetido também não derruba
    pagamentos.get("99071").status = "refunded"; await aviso("99071"); expect((await situacao(o.id)).pagamento_status).toBe("estornado");
    await cobrarDeNovo(env, o.id, "t"); await registrarRecebimento(env, { pedidoId: o.id, valor: total, forma: "Dinheiro" }, "t"); await aviso("99071"); expect((await situacao(o.id)).pagamento_status).toBe("pago");
  });
  it("aviso com o Mercado Pago fora: responde 5xx para ele mandar de novo", async () => {
    const o = await pedido("pix", "81955550014");
    const pid = [...pagamentos.keys()].at(-1)!;
    pagamentos.get(pid).status = "approved";
    leituraFora = true;
    const r = await aviso(pid);
    leituraFora = false;
    expect(r.status).toBe(502);
    expect((await situacao(o.id)).situacao).toBe("aguardando_pagamento");
    expect((await aviso(pid)).status).toBe(200);
    expect((await situacao(o.id)).situacao).toBe("pago");
  });
  it("prazo vencido: confere no Mercado Pago antes de expirar (pago não expira; sem resposta espera; sem pagamento expira)", async () => {
    const { expirarReservas } = await import("../src/pedidos");
    const { pagoNoMercadoPago } = await import("../src/mercadopago");
    const pago = await pedido("pix", "81955550015"), semResp = await pedido("pix", "81955550016"), nada = await pedido("pix", "81955550017");
    const pPago = [...pagamentos.values()].find((x) => x.external_reference === pago.id);
    pPago.status = "approved";
    const vencer = (id: string) => env.DB.prepare("UPDATE pedidos SET reserva_expira_em='2000-01-01T00:00:00.000Z' WHERE id=?").bind(id).run();
    await vencer(pago.id); await vencer(nada.id);
    await expirarReservas(env, async (id) => (await pagoNoMercadoPago(env, id)) !== "nao");
    expect((await situacao(pago.id)).situacao).toBe("pago");
    expect((await situacao(nada.id)).situacao).toBe("expirado");
    await vencer(semResp.id);
    leituraFora = true;
    await expirarReservas(env, async (id) => (await pagoNoMercadoPago(env, id)) !== "nao");
    leituraFora = false;
    expect((await situacao(semResp.id)).situacao).toBe("aguardando_pagamento");
  });
  it("tentar de novo pelo site: o pedido velho pago no Mercado Pago (aviso atrasado) não é encerrado", async () => {
    const velho = await pedido("pix", "81955550018");
    [...pagamentos.values()].find((x) => x.external_reference === velho.id).status = "approved";
    const r = await req("/api/pedido", { name: "Maria Silva", phone: "81955550018", delivery: "retirada", paymentMethod: "pix", online: true, anterior: { id: velho.id, c: velho.c }, items: [{ productId: prod().id, qty: 1 }] });
    expect(r.status).toBe(200);
    expect((await situacao(velho.id)).situacao).toBe("pago");
    // não cria outro pedido nem outro Pix: responde que o pedido velho já está pago
    const o: any = await r.json();
    expect(o).toMatchObject({ id: velho.id, jaPago: true });
    expect(o.mp).toBeUndefined();
    const n: any = await env.DB.prepare("SELECT COUNT(*) n FROM pedidos p JOIN clientes c ON c.id=p.cliente_id WHERE c.telefone LIKE '%955550018'").first();
    expect(n.n).toBe(1);
  });
  it("refez o pedido sem ter pago: o Pix antigo é cancelado no Mercado Pago (o código copiado no banco para de valer)", async () => {
    const velho = await pedido("pix", "81955550031");
    const pid = [...pagamentos.keys()].at(-1)!;
    const r = await req("/api/pedido", { name: "Maria Silva", phone: "81955550031", delivery: "retirada", paymentMethod: "pix", online: true, anterior: { id: velho.id, c: velho.c }, items: [{ productId: prod().id, qty: 1 }] });
    expect(r.status).toBe(200);
    expect(pagamentos.get(pid).status).toBe("cancelled");
    expect((await situacao(velho.id)).situacao).toBe("expirado");
    const ev: any = await env.DB.prepare("SELECT nota FROM pedido_eventos WHERE pedido_id=? AND nota LIKE 'Pix antigo cancelado%'").bind(velho.id).first();
    expect(ev).toBeTruthy();
  });
  it("Mercado Pago não responde a tempo no Pix: pedido encerrado e a mesma chave do site pode tentar de novo", async () => {
    const corpo = { name: "Maria Silva", phone: "81955550041", delivery: "retirada", paymentMethod: "pix", online: true, items: [{ productId: prod().id, qty: 1 }] };
    pixLento = true;
    const r1 = await req("/api/pedido", corpo, { "Idempotency-Key": "dg-lento-12345678" });
    pixLento = false;
    expect(r1.status).toBe(502);
    expect(comLimite).toBe(true);
    const r2 = await req("/api/pedido", corpo, { "Idempotency-Key": "dg-lento-12345678" });
    const o: any = await r2.json();
    expect(r2.status, JSON.stringify(o)).toBe(200);
    expect(o.mp?.forma).toBe("pix");
  });
  it("refez o pedido e o Mercado Pago recusou cancelar o Pix antigo: o pedido novo sai normal", async () => {
    const velho = await pedido("pix", "81955550032");
    const pid = [...pagamentos.keys()].at(-1)!;
    pagamentos.get(pid).status = "in_process"; // não é mais "pending": o PUT de mentira recusa
    const r = await req("/api/pedido", { name: "Maria Silva", phone: "81955550032", delivery: "retirada", paymentMethod: "pix", online: true, anterior: { id: velho.id, c: velho.c }, items: [{ productId: prod().id, qty: 1 }] });
    const o: any = await r.json();
    expect(r.status, JSON.stringify(o)).toBe(200);
    expect(o.mp?.forma).toBe("pix");
    expect((await situacao(velho.id)).situacao).toBe("expirado");
  });
  it("tentar de novo com o pedido velho já marcado pago (aviso chegou): também não cria outro", async () => {
    const velho = await pedido("pix", "81955550022");
    const pid = [...pagamentos.keys()].at(-1)!;
    pagamentos.get(pid).status = "approved";
    await aviso(pid);
    const o: any = await (await req("/api/pedido", { name: "Maria Silva", phone: "81955550022", delivery: "retirada", paymentMethod: "pix", online: true, anterior: { id: velho.id, c: velho.c }, items: [{ productId: prod().id, qty: 1 }] })).json();
    expect(o).toMatchObject({ id: velho.id, jaPago: true });
  });
  it("aprovado com valor menor: o pedido pode expirar e fica um ATENÇÃO para conferir", async () => {
    const { expirarReservas } = await import("../src/pedidos");
    const { pagoNoMercadoPago } = await import("../src/mercadopago");
    const o = await pedido("pix", "81955550023");
    const pg = [...pagamentos.values()].find((x) => x.external_reference === o.id);
    pg.status = "approved"; pg.transaction_amount = 1;
    await env.DB.prepare("UPDATE pedidos SET reserva_expira_em='2000-01-01T00:00:00.000Z' WHERE id=?").bind(o.id).run();
    await expirarReservas(env, async (id) => (await pagoNoMercadoPago(env, id)) !== "nao");
    expect((await situacao(o.id)).situacao).toBe("expirado");
    const ev: any = await env.DB.prepare("SELECT nota FROM pedido_eventos WHERE pedido_id=? AND nota LIKE 'ATENÇÃO%não fecha%'").bind(o.id).first();
    expect(ev?.nota).toContain(String(pg.id));
  });
  it("cartão: parcelas vêm do sem juros do pagamento, mesmo se o pedido chegou com 1x", async () => {
    const r = await req("/api/pedido", { name: "Maria Silva", phone: "81955550019", delivery: "retirada", paymentMethod: "cartao", installments: 1, online: true, items: [{ productId: prod().id, qty: 1 }] });
    const o: any = await r.json(); const c = new URL(o.acompanharUrl).searchParams.get("c")!;
    cartaoStatus = "approved";
    await req("/api/mercadopago/cartao", { id: o.id, c, cartao: { token: "tok_parc3aaa", payment_method_id: "visa", installments: 3 } });
    expect(criados.at(-1)!.body.installments).toBe(3);
  });
  it("e-mail e CPF do checkout vão prontos: no cartão para os campos do Mercado Pago, no Pix para o pagador", async () => {
    const r: any = await (await req("/api/pedido", { name: "Ana Lima", phone: "81955550020", email: "Ana@Exemplo.com", cpf: "529.982.247-25", delivery: "retirada", paymentMethod: "cartao", installments: 3, online: true, items: [{ productId: prod().id, qty: 1 }] })).json();
    expect(r.mp).toMatchObject({ email: "ana@exemplo.com", cpf: "52998224725" });
    await req("/api/pedido", { name: "Ana Lima", phone: "81955550021", email: "ana@exemplo.com", cpf: "52998224725", delivery: "retirada", paymentMethod: "pix", online: true, items: [{ productId: prod().id, qty: 1 }] });
    expect(criados.at(-1)!.body.payer).toEqual({ email: "ana@exemplo.com", identification: { type: "CPF", number: "52998224725" } });
  });
  it("aviso chegando no mesmo instante em que o cliente tenta de novo: pago, 'já pago' para o cliente, sem ATENÇÃO falso", async () => {
    for (let i = 0; i < 7; i++) {
      const tel = "8195556" + String(100 + i);
      const velho = await pedido("pix", tel);
      const pid = [...pagamentos.keys()].at(-1)!;
      pagamentos.get(pid).status = "approved";
      const espera = (ms: number) => new Promise((r) => setTimeout(r, ms));
      const [rNovo] = await Promise.all([
        req("/api/pedido", { name: "Maria Silva", phone: tel, delivery: "retirada", paymentMethod: "pix", online: true, anterior: { id: velho.id, c: velho.c }, items: [{ productId: prod().id, qty: 1 }] }),
        espera(i * 2).then(() => aviso(pid)),
        espera(i).then(() => req("/api/mercadopago/conferir", { id: velho.id, c: velho.c })),
      ]);
      const o: any = await rNovo.json();
      expect(rNovo.status, JSON.stringify(o)).toBe(200);
      expect(o).toMatchObject({ id: velho.id, jaPago: true });
      expect(await situacao(velho.id)).toMatchObject({ situacao: "pago", pagamento_status: "pago" });
      const falso: any = await env.DB.prepare("SELECT COUNT(*) n FROM pedido_eventos WHERE pedido_id=? AND nota LIKE 'ATENÇÃO%'").bind(velho.id).first();
      expect(falso.n).toBe(0);
    }
  });
  it("assinatura: igual ao validador oficial; recusa outro segredo, outro id e sem v1", async () => {
    const ts = Math.floor(Date.now() / 1000);
    const v1 = createHmac("sha256", "s").update(`id:123;request-id:abc;ts:${ts};`).digest("hex");
    expect(await assinaturaMpValida("s", `ts=${ts},v1=${v1}`, "abc", "123")).toBe(true);
    expect(await assinaturaMpValida("s", `ts=${ts},v1=${v1}`, "abc", "124")).toBe(false);
    expect(await assinaturaMpValida("s", `ts=${ts}`, "abc", "123")).toBe(false);
    expect(await assinaturaMpValida("outra", `ts=${ts},v1=${v1}`, "abc", "123")).toBe(false);
  });
  it("painel: Mercado Pago aparece na lista e como pronto quando as chaves existem", async () => {
    const { empresasProntas, EMPRESAS_PAGAMENTO } = await import("../src/pedidos");
    expect(EMPRESAS_PAGAMENTO).toContain("mercadopago");
    expect(empresasProntas(env).mercadopago).toBe(true);
    expect(empresasProntas({ ...env, MERCADOPAGO_PUBLIC_KEY: "" }).mercadopago).toBe(false);
  });
});
