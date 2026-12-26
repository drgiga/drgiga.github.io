// Conta real do Asaas (25/12): com ASAAS_ENV=producao, pedidos de clientes usam a chave da conta real e o
// endereço de produção; o teste do painel e a página de teste continuam no sandbox. O aviso aceita as duas senhas.
// Pix de cliente vai para a InfinitePay (Fernando 22/12), não para o Asaas.
import { describe, it, expect, beforeAll, vi } from "vitest";
import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { ambiente } from "./ambiente";
import { importar } from "../src/catalogo";

const dados = JSON.parse(readFileSync(resolve(__dirname, "./amostra/dados.json"), "utf8"));
let env: any, worker: any;
const chamadas: { url: string; chave: string; body: any }[] = [];
let pagoValor = 0, resposta = "";
beforeAll(async () => {
  ({ env } = await ambiente({ ASAAS_ENV: "producao", ASAAS_API_KEY: "chave-sandbox", ASAAS_WEBHOOK_TOKEN: "senha-sandbox", ASAAS_API_KEY_PRODUCAO: "chave-real", ASAAS_WEBHOOK_TOKEN_PRODUCAO: "senha-real", INFINITEPAY_API_KEY: "inchk_x", INFINITEPAY_HANDLE: "drgiga", PAGAMENTO_ONLINE: "ligado" }));
  await importar(env, dados, "teste");
  await env.KV.put("ajuste:empresasPagamento", JSON.stringify({ pix: "infinitepay", cartao: "asaas" })); // estes testes são do cartão pelo Asaas
  ({ default: worker } = await import("../src/index"));
  vi.stubGlobal("fetch", async (url: any, init?: any) => {
    const u = String(url);
    if (u.endsWith("/checkouts")) { chamadas.push({ url: u, chave: init.headers.access_token, body: JSON.parse(init.body) }); return new Response(JSON.stringify({ id: "chk_p" + chamadas.length, link: u.includes("sandbox") ? "https://sandbox.asaas.com/c/x" : "https://asaas.com/c/x" })); }
    if (u === "https://api.checkout.infinitepay.io/payment_check" && resposta === "ilegivel") return new Response("<html>ok</html>");
    if (u === "https://api.checkout.infinitepay.io/payment_check" && resposta === "parcial") return new Response(JSON.stringify({ success: true, paid: true, amount: 100, paid_amount: 100, capture_method: "pix" }));
    if (u === "https://api.checkout.infinitepay.io/payment_check") return new Response(JSON.stringify({ success: true, paid: pagoValor > 0, amount: pagoValor, paid_amount: pagoValor, capture_method: "pix" }));
    if (u === "https://api.checkout.infinitepay.io/links") { chamadas.push({ url: u, chave: init.headers["X-Api-Key"], body: JSON.parse(init.body) }); return new Response(JSON.stringify({ url: "https://checkout.infinitepay.io/drgiga/p" })); }
    throw new Error("rede inesperada: " + u);
  });
});
const prod = () => dados.produtos.filter((p: any) => !p.v?.length && !p.pc && p.at !== false).sort((a: any, b: any) => (b.st ?? 0) - (a.st ?? 0))[0];
const req = (path: string, corpo: any, h: Record<string, string> = {}) => worker.fetch(new Request("https://srv" + path, { method: "POST", headers: { "Content-Type": "application/json", Origin: "https://drgiga.github.io", "CF-Connecting-IP": "9.9.9." + Math.floor(Math.random() * 200), ...h }, body: JSON.stringify(corpo) }), env);

describe("Asaas conta real", () => {
  it("cartão de cliente: chave e endereço da conta real; o painel diz que a chave real existe", async () => {
    const r = await req("/api/pedido", { name: "Cliente", phone: "81912340001", delivery: "retirada", paymentMethod: "cartao", installments: 3, online: true, items: [{ productId: prod().id, qty: 1 }] });
    expect(r.status, await r.clone().text()).toBe(200);
    expect(chamadas.at(-1)).toMatchObject({ url: "https://api.asaas.com/v3/checkouts", chave: "chave-real" });
    const s: any = await (await worker.fetch(new Request("https://srv/api/saude"), env)).json();
    expect(JSON.stringify(s)).not.toContain("chave-real");
  });
  it("Pix de cliente vai para a InfinitePay com o desconto do Pix", async () => {
    const r = await req("/api/pedido", { name: "Cliente", phone: "81912340002", delivery: "retirada", paymentMethod: "pix", online: true, items: [{ productId: prod().id, qty: 1 }] });
    const o: any = await r.json();
    expect(r.status, JSON.stringify(o)).toBe(200);
    expect(o.checkoutUrl).toBe("https://checkout.infinitepay.io/drgiga/p");
    const L = chamadas.at(-1)!;
    expect(L.url).toBe("https://api.checkout.infinitepay.io/links");
    expect(L.body.order_nsu).toBe(o.id);
    expect(L.body.items[0].price).toBe(o.totalCents + o.pixDiscountCents);
  });
  it("página de teste: cartão continua no sandbox, com a chave de testes", async () => {
    const r = await req("/api/pedido/teste", { name: "Teste", phone: "81912340003", delivery: "retirada", paymentMethod: "cartao", items: [{ productId: prod().id, qty: 1 }] });
    expect(r.status, await r.clone().text()).toBe(200);
    expect(chamadas.at(-1)).toMatchObject({ url: "https://api-sandbox.asaas.com/v3/checkouts", chave: "chave-sandbox" });
  });
  it("aviso de pagamento: aceita a senha de cada conta e recusa as outras", async () => {
    const aviso = (senha: string, id: string) => req("/api/asaas/webhook", { id, event: "CHECKOUT_PAID", checkout: { id: "nao-existe" } }, { "asaas-access-token": senha });
    expect((await aviso("errada", "e1")).status).toBe(401);
    expect((await aviso("senha-real", "e2")).status).toBe(200);
    expect((await aviso("senha-sandbox", "e3")).status).toBe(200);
  });
  it("sem a chave real, o cartão pelo Asaas não abre (nem com a de testes)", async () => {
    const k = env.ASAAS_API_KEY_PRODUCAO; delete env.ASAAS_API_KEY_PRODUCAO;
    const r = await req("/api/pedido", { name: "C", phone: "81912340004", delivery: "retirada", paymentMethod: "cartao", online: true, items: [{ productId: prod().id, qty: 1 }] });
    expect(r.status).toBe(503);
    env.ASAAS_API_KEY_PRODUCAO = k;
  });
  it("aviso de cada conta só mexe no seu tipo de pedido", async () => {
    const r = await req("/api/pedido", { name: "C", phone: "81912340010", delivery: "retirada", paymentMethod: "cartao", online: true, items: [{ productId: prod().id, qty: 1 }] });
    const o: any = await r.json();
    const chk = (await env.DB.prepare("SELECT asaas_checkout_id FROM pedidos WHERE id=?").bind(o.id).first()).asaas_checkout_id;
    const aviso = (senha: string, id: string) => req("/api/asaas/webhook", { id, event: "CHECKOUT_PAID", checkout: { id: chk } }, { "asaas-access-token": senha });
    expect((await (await aviso("senha-sandbox", "t1")).json()).resultado).toBe("ignorado");
    expect((await env.DB.prepare("SELECT situacao FROM pedidos WHERE id=?").bind(o.id).first()).situacao).toBe("aguardando_pagamento");
    expect((await (await aviso("senha-real", "t2")).json()).resultado).toBe("pago");
    // e a senha real não mexe em pedido de teste
    const t = await req("/api/pedido/teste", { name: "T", phone: "81912340011", delivery: "retirada", paymentMethod: "cartao", items: [{ productId: prod().id, qty: 1 }] });
    const ot: any = await t.json();
    const chkT = (await env.DB.prepare("SELECT asaas_checkout_id FROM pedidos WHERE id=?").bind(ot.id).first()).asaas_checkout_id;
    const w = await req("/api/asaas/webhook", { id: "t3", event: "CHECKOUT_PAID", checkout: { id: chkT } }, { "asaas-access-token": "senha-real" });
    expect((await w.json()).resultado).toBe("ignorado");
    // emergência: servidor volta para o sandbox com um link real aberto; o aviso da conta real ainda registra o pagamento
    const r2: any = await (await req("/api/pedido", { name: "C", phone: "81912340012", delivery: "retirada", paymentMethod: "cartao", online: true, items: [{ productId: prod().id, qty: 1 }] })).json();
    const chk2 = (await env.DB.prepare("SELECT asaas_checkout_id FROM pedidos WHERE id=?").bind(r2.id).first()).asaas_checkout_id;
    env.ASAAS_ENV = "sandbox";
    try {
      expect((await (await req("/api/asaas/webhook", { id: "t4", event: "CHECKOUT_PAID", checkout: { id: chk2 } }, { "asaas-access-token": "senha-real" })).json()).resultado).toBe("pago");
    } finally { env.ASAAS_ENV = "producao"; }
  });
  it("Pix: uma transação confirma um pedido só; link vale o mesmo tempo da reserva", async () => {
    const um = async (tel: string) => (await (await req("/api/pedido", { name: "C", phone: tel, delivery: "retirada", paymentMethod: "pix", online: true, items: [{ productId: prod().id, qty: 1 }] })).json()) as any;
    const a = await um("81912340020"), b = await um("81912340021");
    const L = chamadas.at(-1)!;
    const min = (Date.parse(L.body.options.valid_until) - Date.now()) / 60_000;
    expect(min).toBeGreaterThan(58); expect(min).toBeLessThanOrEqual(60);
    pagoValor = a.totalCents;
    const conferir = (id: string) => req("/api/infinitepay/conferir", { order_nsu: id, transaction_nsu: "tx-unica", slug: "s" });
    expect((await (await conferir(a.id)).json()).pago).toBe(true);
    expect((await (await conferir(a.id)).json()).pago).toBe(true); // de novo no mesmo pedido: continua ok
    expect((await (await conferir(b.id)).json()).pago).toBe(false);
    expect((await env.DB.prepare("SELECT situacao FROM pedidos WHERE id=?").bind(b.id).first()).situacao).toBe("aguardando_pagamento");
  });
  it("tentar de novo com a última unidade: encerra o pedido aberto do próprio aparelho, nunca pelo telefone", async () => {
    const [pu, vu] = dados.produtos.filter((p: any) => p.at !== false && !p.pc && p.v?.length).flatMap((p: any) => p.v.filter((v: any) => v.st === 1).map((v: any) => [p, v]))[0];
    const corpo = (extra: any = {}) => ({ name: "C", phone: "81912340030", delivery: "retirada", paymentMethod: "cartao", online: true, items: [{ productId: pu.id, flavor: vu.l, qty: 1 }], ...extra });
    const r1: any = await (await req("/api/pedido", corpo())).json();
    expect(r1.situacao).toBe("aguardando_pagamento");
    const c = new URL(r1.acompanharUrl).searchParams.get("c")!;
    // sem o código, ou com código errado: não encerra (esgotado)
    const sem = await req("/api/pedido", corpo()); expect(await sem.text()).toMatch(/esgot|dispon/i);
    const errado = await req("/api/pedido", corpo({ anterior: { id: r1.id, c: "x".repeat(32) } })); expect(await errado.text()).toMatch(/esgot|dispon/i);
    expect((await env.DB.prepare("SELECT situacao FROM pedidos WHERE id=?").bind(r1.id).first()).situacao).toBe("aguardando_pagamento");
    const r2 = await req("/api/pedido", corpo({ anterior: { id: r1.id, c } }));
    expect(r2.status, await r2.clone().text()).toBe(200);
    expect((await env.DB.prepare("SELECT situacao FROM pedidos WHERE id=?").bind(r1.id).first()).situacao).toBe("expirado");
  });
  it("cartão pela InfinitePay (padrão de 26/12): só cartão, total do cartão, loja paga a taxa até 3x; painel escolhe a empresa", async () => {
    const H = { "Content-Type": "application/json" };
    await env.KV.delete("ajuste:empresasPagamento");
    const r = await req("/api/pedido", { name: "C", phone: "81912340040", delivery: "retirada", paymentMethod: "cartao", installments: 3, online: true, items: [{ productId: prod().id, qty: 1 }] });
    const o: any = await r.json();
    expect(r.status, JSON.stringify(o)).toBe(200);
    const L = chamadas.at(-1)!;
    expect(L.url).toBe("https://api.checkout.infinitepay.io/links");
    expect(L.body.items[0].price).toBe(o.totalCents);
    expect(L.body.options.payment_methods_enabled).toEqual(["credit_card"]);
    expect(L.body.options.assured_installments).toBe(3);
    expect(L.body.options.discounts).toBeUndefined();
    void H;
  });
});

describe("Asaas e InfinitePay: segurança antes de ligar (26/12)", () => {
  it("servidor no sandbox: pedido de cliente pelo Asaas não abre (não cai na conta de testes)", async () => {
    await env.KV.put("ajuste:empresasPagamento", JSON.stringify({ pix: "infinitepay", cartao: "asaas" }));
    env.ASAAS_ENV = "sandbox";
    try {
      const r = await req("/api/pedido", { name: "C", phone: "81912340050", delivery: "retirada", paymentMethod: "cartao", online: true, items: [{ productId: prod().id, qty: 1 }] });
      expect(r.status).toBe(503);
    } finally { env.ASAAS_ENV = "producao"; }
  });
  it("estorno da InfinitePay: só marca estornado quando a própria InfinitePay diz que não está mais pago", async () => {
    await env.KV.delete("ajuste:empresasPagamento");
    const o: any = await (await req("/api/pedido", { name: "C", phone: "81912340051", delivery: "retirada", paymentMethod: "pix", online: true, items: [{ productId: prod().id, qty: 1 }] })).json();
    pagoValor = o.totalCents;
    expect((await (await req("/api/infinitepay/conferir", { order_nsu: o.id, transaction_nsu: "tx-est", slug: "s" })).json()).pago).toBe(true);
    const { conferirInfinitePay } = await import("../src/infinitepay");
    // avisou estorno, mas a InfinitePay ainda diz pago: não muda
    await conferirInfinitePay(env, { order_nsu: o.id, transaction_nsu: "tx-est", slug: "s", estorno: true });
    expect((await env.DB.prepare("SELECT pagamento_status FROM pedidos WHERE id=?").bind(o.id).first()).pagamento_status).toBe("pago");
    // outra transação não estorna este pedido
    pagoValor = 0;
    await conferirInfinitePay(env, { order_nsu: o.id, transaction_nsu: "tx-outra", slug: "s", estorno: true });
    expect((await env.DB.prepare("SELECT pagamento_status FROM pedidos WHERE id=?").bind(o.id).first()).pagamento_status).toBe("pago");
    // 1) conferência pública SEM aviso de estorno, com paid:false (ex.: slug errado): não desfaz um pagamento bom
    expect((await (await req("/api/infinitepay/conferir", { order_nsu: o.id, transaction_nsu: "tx-est", slug: "errado" })).json()).pago).toBe(false);
    expect((await env.DB.prepare("SELECT pagamento_status FROM pedidos WHERE id=?").bind(o.id).first()).pagamento_status).toBe("pago");
    // 2) aviso de estorno com resposta 200 ilegível: não muda
    resposta = "ilegivel";
    await conferirInfinitePay(env, { order_nsu: o.id, transaction_nsu: "tx-est", slug: "s", estorno: true });
    expect((await env.DB.prepare("SELECT pagamento_status FROM pedidos WHERE id=?").bind(o.id).first()).pagamento_status).toBe("pago");
    // 3) aviso de estorno com paid:true e valor menor (parcial): não vira estornado
    resposta = "parcial";
    await conferirInfinitePay(env, { order_nsu: o.id, transaction_nsu: "tx-est", slug: "s", estorno: true });
    expect((await env.DB.prepare("SELECT pagamento_status FROM pedidos WHERE id=?").bind(o.id).first()).pagamento_status).toBe("pago");
    resposta = "";
    const notas = (await env.DB.prepare("SELECT nota FROM pedido_eventos WHERE pedido_id=?").bind(o.id).all()).results.map((x: any) => x.nota);
    expect(notas.some((n: string) => /não deu para confirmar/.test(n))).toBe(true);
    const r = await conferirInfinitePay(env, { order_nsu: o.id, transaction_nsu: "tx-est", slug: "s", estorno: true });
    expect(r).toMatchObject({ estornado: true });
    expect((await env.DB.prepare("SELECT pagamento_status FROM pedidos WHERE id=?").bind(o.id).first()).pagamento_status).toBe("estornado");
  });
});
