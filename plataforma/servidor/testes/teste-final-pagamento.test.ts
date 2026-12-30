// Teste final de pagamento (22/12): página escondida da loja -> /api/pedido/teste. Pix pela InfinitePay (simulada aqui),
// cartão no sandbox do Asaas. Pedido de teste: não reserva estoque, fica fora das vendas. Aviso da InfinitePay só vale
// depois de conferido em /payment_check, e no valor certo.
import { describe, it, expect, beforeAll, vi } from "vitest";
import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { ambiente } from "./ambiente";
import { importar } from "../src/catalogo";
import { Est } from "../src/estado-sync";

const dados = JSON.parse(readFileSync(resolve(__dirname, "./amostra/dados.json"), "utf8"));
let env: any, worker: any;
const links: any[] = [], checks: any[] = [], asaas: any[] = [];
let pagoValor = 0, ipFora = false;
beforeAll(async () => {
  ({ env } = await ambiente({ INFINITEPAY_API_KEY: "inchk_teste", INFINITEPAY_HANDLE: "$drgiga", ASAAS_ENV: "sandbox", ASAAS_API_KEY: "chave-falsa", PAGAMENTO_ONLINE: "desligado" }));
  await importar(env, dados, "teste");
  await env.KV.put("ajuste:empresasPagamento", JSON.stringify({ pix: "infinitepay", cartao: "asaas" })); // estes testes são do cartão pelo Asaas
  ({ default: worker } = await import("../src/index"));
  vi.stubGlobal("fetch", async (url: any, init?: any) => {
    const u = String(url);
    if (u === "https://api.checkout.infinitepay.io/links") { expect(init.headers["X-Api-Key"]).toBe("inchk_teste"); links.push(JSON.parse(init.body)); return new Response(JSON.stringify({ url: "https://checkout.infinitepay.io/drgiga/abc" })); }
    if (u === "https://api.checkout.infinitepay.io/payment_check" && ipFora) return new Response("erro", { status: 503 });
    if (u === "https://api.checkout.infinitepay.io/payment_check") { const b = JSON.parse(init.body); checks.push(b); return new Response(JSON.stringify({ success: true, paid: pagoValor > 0, amount: pagoValor, paid_amount: pagoValor, capture_method: "pix" })); }
    if (u === "https://api-sandbox.asaas.com/v3/checkouts") { asaas.push(JSON.parse(init.body)); return new Response(JSON.stringify({ id: "chk_t1", link: "https://sandbox.asaas.com/c/t1" })); }
    throw new Error("rede inesperada: " + u);
  });
});
const pedir = (corpo: any, ip = "1.2.3.4") => worker.fetch(new Request("https://srv/api/pedido/teste", { method: "POST", headers: { "Content-Type": "application/json", Origin: "https://drgiga.github.io", "CF-Connecting-IP": ip }, body: JSON.stringify(corpo) }), env);

describe("teste final de pagamento", () => {
  const prod = () => dados.produtos.find((p: any) => !p.v?.length && p.st >= 2 && p.at !== false);
  it("Pix: link na InfinitePay com preço cheio e desconto só no Pix; sem reservar estoque; pago só depois de conferido", async () => {
    const p = prod();
    const antes = await env.DB.prepare("SELECT reservado, estoque FROM produtos WHERE id=?").bind(p.id).first();
    const r = await pedir({ name: "Fernando Teste", phone: "81999990000", delivery: "retirada", paymentMethod: "pix", items: [{ productId: p.id, qty: 1 }] });
    expect(r.status).toBe(200);
    const o: any = await r.json();
    expect(o.checkoutUrl).toBe("https://checkout.infinitepay.io/drgiga/abc");
    expect(o.teste).toBe(true);
    const L = links.at(-1);
    expect(L.order_nsu).toBe(o.id);
    expect(L.handle).toBe("drgiga");
    expect(L.redirect_url).toBe("https://drgiga.github.io/teste-pagamento/?pagamento=ok");
    expect(L.items[0].price).toBe(o.totalCents + o.pixDiscountCents); // cheio
    expect(L.options.discounts.pix).toBeGreaterThan(4.9);
    expect(await env.DB.prepare("SELECT reservado, estoque FROM produtos WHERE id=?").bind(p.id).first()).toEqual(antes);
    expect(await env.DB.prepare("SELECT teste, controla_estoque FROM pedidos WHERE id=?").bind(o.id).first()).toEqual({ teste: 1, controla_estoque: 0 });
    // aviso com segredo errado: recusado
    const aviso = (seg: string, b: any) => worker.fetch(new Request("https://srv/api/infinitepay/aviso/" + seg, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(b) }), env);
    expect((await aviso("x".repeat(32), { order_nsu: o.id })).status).toBe(401);
    const seg = String(L.webhook_url).split("/").pop();
    expect(seg).toBe(await Est.get(env, "infinitepay:aviso"));
    // pagou menos que o total: não marca
    pagoValor = o.totalCents - 100;
    await aviso(seg!, { order_nsu: o.id, transaction_nsu: "tx1", invoice_slug: "abc", paid_amount: 999999 }); // o corpo do aviso não vale
    expect((await env.DB.prepare("SELECT situacao FROM pedidos WHERE id=?").bind(o.id).first()).situacao).toBe("aguardando_pagamento");
    // pagou certo, mas a InfinitePay está fora na hora: responde 5xx para eles mandarem o aviso de novo (26/12)
    pagoValor = o.totalCents; ipFora = true;
    expect((await aviso(seg!, { order_nsu: o.id, transaction_nsu: "tx1", invoice_slug: "abc" })).status).toBe(502);
    ipFora = false;
    // pagou certo: confere e marca pago
    pagoValor = o.totalCents;
    const ok = await aviso(seg!, { order_nsu: o.id, transaction_nsu: "tx1", invoice_slug: "abc" });
    expect(ok.status).toBe(200);
    expect(checks.at(-1)).toMatchObject({ order_nsu: o.id, transaction_nsu: "tx1", slug: "abc", handle: "drgiga" });
    const c = new URL(o.acompanharUrl).searchParams.get("c");
    const st: any = await (await worker.fetch(new Request(`https://srv/api/pedido/${o.id}?c=${c}`), env)).json();
    expect(st).toMatchObject({ situacao: "pago", pagamento: "pago" });
    // estoque continua igual mesmo pago
    expect(await env.DB.prepare("SELECT reservado, estoque FROM produtos WHERE id=?").bind(p.id).first()).toEqual(antes);
  });

  it("cartão: sempre no sandbox do Asaas, volta para a página de teste, com pagamento online desligado", async () => {
    const r = await pedir({ name: "Fernando Teste", phone: "81999990000", delivery: "retirada", paymentMethod: "cartao", installments: 3, items: [{ productId: prod().id, qty: 1 }] }, "5.6.7.8");
    expect(r.status).toBe(200);
    const o: any = await r.json();
    expect(o.checkoutUrl).toContain("sandbox.asaas.com");
    expect(asaas.at(-1).callback.successUrl).toBe(`https://drgiga.github.io/teste-pagamento/#pagamento-ok-${o.id}`);
    expect(asaas.at(-1).customerData).toBeUndefined();
  });

  it("pagamento online ligado: sem cartão na maquininha, nem na retirada", async () => {
    env.PAGAMENTO_ONLINE = "ligado";
    const corpo = (delivery: string) => JSON.stringify({ name: "X", phone: "81999990000", delivery, cep: "54430050", neighborhood: "Candeias", address: { street: "Rua", number: "1" }, paymentMethod: "cartao", items: [{ productId: prod().id, qty: 1 }] });
    const r = await worker.fetch(new Request("https://srv/api/pedido", { method: "POST", headers: { "Content-Type": "application/json", Origin: "https://drgiga.github.io" }, body: corpo("entrega") }), env);
    expect(r.status).toBe(400);
    expect(((await r.json()) as any).erro).toMatch(/cartão é pago pelo site/);
    const r2 = await worker.fetch(new Request("https://srv/api/pedido", { method: "POST", headers: { "Content-Type": "application/json", Origin: "https://drgiga.github.io" }, body: corpo("retirada") }), env);
    expect(r2.status).toBe(400);
    env.PAGAMENTO_ONLINE = "desligado";
  });

  it("limite de 10 pedidos de teste por hora por IP; o pedido normal continua desligado", async () => {
    let ultimo = 0;
    for (let i = 0; i < 11; i++) ultimo = (await pedir({ name: "X", phone: "81999990000", delivery: "retirada", paymentMethod: "dinheiro", items: [{ productId: prod().id, qty: 1 }] }, "9.9.9.9")).status;
    expect(ultimo).toBe(429);
    const normal = await worker.fetch(new Request("https://srv/api/pedido", { method: "POST", headers: { "Content-Type": "application/json", Origin: "https://drgiga.github.io" }, body: JSON.stringify({ name: "X", phone: "81999990000", delivery: "retirada", paymentMethod: "pix", online: true, items: [{ productId: prod().id, qty: 1 }] }) }), env);
    expect(normal.status).toBe(503);
  });
});
