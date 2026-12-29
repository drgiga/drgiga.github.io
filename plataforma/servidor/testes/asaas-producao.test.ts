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
let recusarCliente = false, pagoValor = 0, resposta = "", asaasFora: false | number = false;
const asaasPagos = new Map<string, string>(); // página de cobrança (checkout) -> status do pagamento no Asaas
const cancelados: string[] = [];
beforeAll(async () => {
  ({ env } = await ambiente({ ASAAS_ENV: "producao", ASAAS_API_KEY: "chave-sandbox", ASAAS_WEBHOOK_TOKEN: "senha-sandbox", ASAAS_API_KEY_PRODUCAO: "chave-real", ASAAS_WEBHOOK_TOKEN_PRODUCAO: "senha-real", INFINITEPAY_API_KEY: "inchk_x", INFINITEPAY_HANDLE: "drgiga", PAGAMENTO_ONLINE: "ligado" }));
  await importar(env, dados, "teste");
  await env.KV.put("ajuste:empresasPagamento", JSON.stringify({ pix: "infinitepay", cartao: "asaas" })); // estes testes são do cartão pelo Asaas
  ({ default: worker } = await import("../src/index"));
  vi.stubGlobal("fetch", async (url: any, init?: any) => {
    const u = String(url);
    // sem externalReference de propósito: a busca é pela página de cobrança (checkoutSession)
    const mpg = u.match(/\/v3\/payments\?checkoutSession=(chk_\w+)/);
    if (mpg) return asaasFora ? new Response("{}", { status: asaasFora }) : new Response(JSON.stringify({ data: asaasPagos.has(mpg[1]) ? [{ id: "pay_" + mpg[1], status: asaasPagos.get(mpg[1]) }] : [] }));
    const canc = u.match(/\/v3\/checkouts\/(chk_\w+)\/cancel$/);
    if (canc) { cancelados.push(canc[1]); return new Response("{}"); }
    if (u.endsWith("/checkouts")) { chamadas.push({ url: u, chave: init.headers.access_token, body: JSON.parse(init.body) }); return new Response(JSON.stringify({ id: "chk_p" + chamadas.length, link: u.includes("sandbox") ? "https://sandbox.asaas.com/c/x" : "https://asaas.com/c/x" })); }
    if (u === "https://api.checkout.infinitepay.io/payment_check" && resposta === "ilegivel") return new Response("<html>ok</html>");
    if (u === "https://api.checkout.infinitepay.io/payment_check" && resposta === "parcial") return new Response(JSON.stringify({ success: true, paid: true, amount: 100, paid_amount: 100, capture_method: "pix" }));
    if (u === "https://api.checkout.infinitepay.io/payment_check") return new Response(JSON.stringify({ success: true, paid: pagoValor > 0, amount: pagoValor, paid_amount: pagoValor, capture_method: "pix" }));
    if (u === "https://api.checkout.infinitepay.io/links" && recusarCliente && JSON.parse(init.body).customer) { chamadas.push({ url: u, chave: init.headers["X-Api-Key"], body: JSON.parse(init.body) }); return new Response(JSON.stringify({ message: "invalid phone" }), { status: 422 }); }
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
  it("InfinitePay: nome, e-mail e WhatsApp vão preenchidos (28/12); dado inválido fica de fora", async () => {
    await req("/api/pedido", { name: "Maria Silva", phone: "(81) 91234-0099", email: "maria@exemplo.com", delivery: "retirada", paymentMethod: "pix", online: true, items: [{ productId: prod().id, qty: 1 }] });
    expect(chamadas.at(-1)!.body.customer).toEqual({ name: "Maria Silva", email: "maria@exemplo.com", phone_number: "+5581912340099" });
    await req("/api/pedido", { name: "Jo", phone: "81912340098", email: "sem-arroba", delivery: "retirada", paymentMethod: "pix", online: true, items: [{ productId: prod().id, qty: 1 }] });
    expect(chamadas.at(-1)!.body.customer).toEqual({ name: "Jo", phone_number: "+5581912340098" });
  });
  it("InfinitePay recusa o cliente: tenta uma vez sem ele e o link abre", async () => {
    recusarCliente = true;
    try {
      const antes = chamadas.length;
      const r = await req("/api/pedido", { name: "Maria", phone: "81912340097", delivery: "retirada", paymentMethod: "pix", online: true, items: [{ productId: prod().id, qty: 1 }] });
      const o: any = await r.json();
      expect(r.status, JSON.stringify(o)).toBe(200);
      expect(o.checkoutUrl).toBe("https://checkout.infinitepay.io/drgiga/p");
      const ls = chamadas.slice(antes);
      expect(ls.length).toBe(2);
      expect(ls[0].body.customer).toBeTruthy();
      expect(ls[1].body.customer).toBeUndefined();
    } finally { recusarCliente = false; }
  });
  it("página de teste com ASAAS_ENV=producao: conta REAL (compra pequena e estorno), volta para a página de teste; no sandbox, sandbox", async () => {
    const r = await req("/api/pedido/teste", { name: "Teste", phone: "81912340003", delivery: "retirada", paymentMethod: "cartao", items: [{ productId: prod().id, qty: 1 }] });
    expect(r.status, await r.clone().text()).toBe(200);
    expect(chamadas.at(-1)).toMatchObject({ url: "https://api.asaas.com/v3/checkouts", chave: "chave-real" });
    expect(chamadas.at(-1)!.body.callback.successUrl).toMatch(/^https:\/\/drgiga\.github\.io\/teste-pagamento\/#pagamento-ok-DG/);
    env.ASAAS_ENV = "sandbox";
    try {
      const r2 = await req("/api/pedido/teste", { name: "Teste", phone: "81912340003", delivery: "retirada", paymentMethod: "cartao", items: [{ productId: prod().id, qty: 1 }] });
      expect(r2.status).toBe(200);
      expect(chamadas.at(-1)).toMatchObject({ url: "https://api-sandbox.asaas.com/v3/checkouts", chave: "chave-sandbox" });
    } finally { env.ASAAS_ENV = "producao"; }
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
    // a senha real também confirma o pedido da página de teste (27/12: ele usa a conta real)
    const t = await req("/api/pedido/teste", { name: "T", phone: "81912340011", delivery: "retirada", paymentMethod: "cartao", items: [{ productId: prod().id, qty: 1 }] });
    const ot: any = await t.json();
    const chkT = (await env.DB.prepare("SELECT asaas_checkout_id FROM pedidos WHERE id=?").bind(ot.id).first()).asaas_checkout_id;
    const w = await req("/api/asaas/webhook", { id: "t3", event: "CHECKOUT_PAID", checkout: { id: chkT } }, { "asaas-access-token": "senha-real" });
    expect((await w.json()).resultado).toBe("pago");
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
  it("padrão de 28/12: cartão e Pix pela InfinitePay", async () => {
    await env.KV.delete("ajuste:empresasPagamento");
    await req("/api/pedido", { name: "C", phone: "81912340041", delivery: "retirada", paymentMethod: "cartao", installments: 3, online: true, items: [{ productId: prod().id, qty: 1 }] });
    expect(chamadas.at(-1)!.url).toBe("https://api.checkout.infinitepay.io/links");
    expect(chamadas.at(-1)!.body.options.payment_methods_enabled).toEqual(["credit_card"]);
    await req("/api/pedido", { name: "C", phone: "81912340042", delivery: "retirada", paymentMethod: "pix", online: true, items: [{ productId: prod().id, qty: 1 }] });
    expect(chamadas.at(-1)!.url).toBe("https://api.checkout.infinitepay.io/links");
  });
  it("cartão pela InfinitePay (escolhida no painel): só cartão, total do cartão, loja paga a taxa até 3x", async () => {
    const H = { "Content-Type": "application/json" };
    await env.KV.put("ajuste:empresasPagamento", JSON.stringify({ pix: "infinitepay", cartao: "infinitepay" }));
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

describe("Asaas: confere se o pedido aberto foi pago antes de encerrar (27/12)", () => {
  const novo = async (tel: string, extra: any = {}) => {
    await env.KV.put("ajuste:empresasPagamento", JSON.stringify({ pix: "asaas", cartao: "asaas" }));
    const r = await req("/api/pedido", { name: "C", phone: tel, delivery: "retirada", paymentMethod: "cartao", installments: 3, online: true, items: [{ productId: prod().id, qty: 1 }], ...extra });
    const o: any = await r.json();
    expect(r.status, JSON.stringify(o)).toBe(200);
    return { ...o, c: new URL(o.acompanharUrl).searchParams.get("c")! };
  };
  const chkDe = async (id: string) => String((await env.DB.prepare("SELECT asaas_checkout_id FROM pedidos WHERE id=?").bind(id).first()).asaas_checkout_id);
  const pagar = async (id: string, st: string) => asaasPagos.set(await chkDe(id), st);
  const sit = async (id: string) => (await env.DB.prepare("SELECT situacao, pagamento_status FROM pedidos WHERE id=?").bind(id).first()) as any;
  it("Pix pelo Asaas: abre na conta real com o valor do Pix", async () => {
    await env.KV.put("ajuste:empresasPagamento", JSON.stringify({ pix: "asaas", cartao: "asaas" }));
    const o: any = await (await req("/api/pedido", { name: "C", phone: "81912340060", delivery: "retirada", paymentMethod: "pix", online: true, items: [{ productId: prod().id, qty: 1 }] })).json();
    expect(chamadas.at(-1)).toMatchObject({ url: "https://api.asaas.com/v3/checkouts", chave: "chave-real" });
    expect(chamadas.at(-1)!.body.billingTypes).toEqual(["PIX"]);
    expect(chamadas.at(-1)!.body.items[0].value).toBe(o.totalCents / 100);
  });
  it("tentar de novo com o anterior pago no Asaas (aviso atrasado): marca pago e não cria outro", async () => {
    const velho = await novo("81912340061");
    await pagar(velho.id, "CONFIRMED");
    const r: any = await (await req("/api/pedido", { name: "C", phone: "81912340061", delivery: "retirada", paymentMethod: "cartao", installments: 3, online: true, anterior: { id: velho.id, c: velho.c }, items: [{ productId: prod().id, qty: 1 }] })).json();
    expect(r).toMatchObject({ id: velho.id, jaPago: true });
    expect(await sit(velho.id)).toMatchObject({ situacao: "pago", pagamento_status: "pago" });
  });
  it("Asaas fora do ar: não encerra o anterior nem cria outro (pede para tentar de novo)", async () => {
    const velho = await novo("81912340062");
    asaasFora = 500;
    const r = await req("/api/pedido", { name: "C", phone: "81912340062", delivery: "retirada", paymentMethod: "cartao", online: true, anterior: { id: velho.id, c: velho.c }, items: [{ productId: prod().id, qty: 1 }] });
    asaasFora = false;
    expect(r.status).toBe(503);
    expect((await sit(velho.id)).situacao).toBe("aguardando_pagamento");
  });
  it("anterior sem pagamento: encerra e fecha a página de cobrança antiga", async () => {
    const velho = await novo("81912340065");
    const r = await req("/api/pedido", { name: "C", phone: "81912340065", delivery: "retirada", paymentMethod: "cartao", online: true, anterior: { id: velho.id, c: velho.c }, items: [{ productId: prod().id, qty: 1 }] });
    expect(r.status).toBe(200);
    expect((await sit(velho.id)).situacao).toBe("expirado");
    expect(cancelados).toContain(await chkDe(velho.id));
  });
  it("pagamento em análise de risco: não encerra, não abre outro; a reserva não vence", async () => {
    const { expirarReservas } = await import("../src/pedidos");
    const { pagoNoAsaas } = await import("../src/asaas");
    const velho = await novo("81912340066");
    await pagar(velho.id, "AWAITING_RISK_ANALYSIS");
    const antes = chamadas.length;
    const r = await req("/api/pedido", { name: "C", phone: "81912340066", delivery: "retirada", paymentMethod: "cartao", online: true, anterior: { id: velho.id, c: velho.c }, items: [{ productId: prod().id, qty: 1 }] });
    expect(r.status).toBe(409);
    expect(await r.text()).toMatch(/análise/);
    expect(chamadas.length).toBe(antes);
    expect((await sit(velho.id)).situacao).toBe("aguardando_pagamento");
    await env.DB.prepare("UPDATE pedidos SET reserva_expira_em='2000-01-01T00:00:00.000Z' WHERE id=?").bind(velho.id).run();
    await expirarReservas(env, async (id) => (await pagoNoAsaas(env, id)) !== "nao");
    expect((await sit(velho.id)).situacao).toBe("aguardando_pagamento");
  });
  it("chave recusada pelo Asaas (401): não encerra e deixa uma nota só no pedido", async () => {
    const { pagoNoAsaas } = await import("../src/asaas");
    const velho = await novo("81912340067");
    asaasFora = 401;
    try {
      expect(await pagoNoAsaas(env, velho.id)).toBe("erro");
      expect(await pagoNoAsaas(env, velho.id)).toBe("erro");
    } finally { asaasFora = false; }
    const n: any = await env.DB.prepare("SELECT COUNT(*) n FROM pedido_eventos WHERE pedido_id=? AND nota LIKE '%recusou a consulta%'").bind(velho.id).first();
    expect(n.n).toBe(1);
  });
  it("prazo vencido: pago no Asaas não expira; sem pagamento expira", async () => {
    const { expirarReservas } = await import("../src/pedidos");
    const { pagoNoAsaas } = await import("../src/asaas");
    const pago = await novo("81912340063"), nada = await novo("81912340064");
    await pagar(pago.id, "RECEIVED");
    for (const id of [pago.id, nada.id]) await env.DB.prepare("UPDATE pedidos SET reserva_expira_em='2000-01-01T00:00:00.000Z' WHERE id=?").bind(id).run();
    await expirarReservas(env, async (id) => (await pagoNoAsaas(env, id)) !== "nao");
    expect((await sit(pago.id)).situacao).toBe("pago");
    expect((await sit(nada.id)).situacao).toBe("expirado");
  });
  it("aviso do Asaas no mesmo instante em que o cliente tenta de novo: pago, 'já pago', sem ATENÇÃO", async () => {
    for (let i = 0; i < 6; i++) {
      const tel = "8191235" + String(100 + i);
      const velho = await novo(tel);
      const chk = (await env.DB.prepare("SELECT asaas_checkout_id FROM pedidos WHERE id=?").bind(velho.id).first()).asaas_checkout_id;
      await pagar(velho.id, "CONFIRMED");
      const espera = (ms: number) => new Promise((r) => setTimeout(r, ms));
      const [rNovo, rAviso] = await Promise.all([
        req("/api/pedido", { name: "C", phone: tel, delivery: "retirada", paymentMethod: "cartao", online: true, anterior: { id: velho.id, c: velho.c }, items: [{ productId: prod().id, qty: 1 }] }),
        espera(i * 2).then(() => req("/api/asaas/webhook", { id: "corrida" + i, event: "CHECKOUT_PAID", checkout: { id: chk } }, { "asaas-access-token": "senha-real" })),
      ]);
      const o: any = await rNovo.json();
      expect(rNovo.status, JSON.stringify(o)).toBe(200);
      expect(o).toMatchObject({ id: velho.id, jaPago: true });
      expect(rAviso.status).toBe(200);
      expect(await sit(velho.id)).toMatchObject({ situacao: "pago", pagamento_status: "pago" });
      const at: any = await env.DB.prepare("SELECT COUNT(*) n FROM pedido_eventos WHERE pedido_id=? AND nota LIKE 'ATENÇÃO%'").bind(velho.id).first();
      expect(at.n).toBe(0);
    }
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
  it("devolvido no painel (InfinitePay): a mesma transação não volta a pago nem derruba o pagamento novo; outra transação vale", async () => {
    await env.KV.delete("ajuste:empresasPagamento");
    const { marcarDevolvido, cobrarDeNovo, registrarRecebimento } = await import("../src/financeiro"), { conferirInfinitePay } = await import("../src/infinitepay");
    await env.DB.prepare("UPDATE produtos SET estoque=estoque+5 WHERE id=?").bind(prod().id).run(); // o que este teste gasta
    const o: any = await (await req("/api/pedido", { name: "C", phone: "81912340071", delivery: "retirada", paymentMethod: "pix", online: true, items: [{ productId: prod().id, qty: 1 }] })).json();
    const st = async () => (await env.DB.prepare("SELECT pagamento_status FROM pedidos WHERE id=?").bind(o.id).first()).pagamento_status, conf = (tx: string, estorno = false) => conferirInfinitePay(env, { order_nsu: o.id, transaction_nsu: tx, slug: "s", estorno });
    pagoValor = o.totalCents; await conf("tx-dev"); expect(await st()).toBe("pago");
    await marcarDevolvido(env, o.id, "t"); await conf("tx-dev"); expect(await st()).toBe("estornado");
    await cobrarDeNovo(env, o.id, "t"); await conf("tx-dev"); expect(await st()).toBe("pendente");
    await registrarRecebimento(env, { pedidoId: o.id, valor: o.totalCents, forma: "Dinheiro" }, "t"); pagoValor = 0; await conf("tx-dev", true); expect(await st()).toBe("pago");
    const n = (await env.DB.prepare("SELECT nota FROM pedido_eventos WHERE pedido_id=?").bind(o.id).all()).results.map((x: any) => x.nota).join("|"); expect(n).not.toMatch(/ATENÇÃO|não deu para confirmar/);
    await marcarDevolvido(env, o.id, "t"); await cobrarDeNovo(env, o.id, "t"); pagoValor = o.totalCents; await conf("tx-novo"); expect(await st()).toBe("pago");
  });
  it("devolvido no painel (Asaas): pago ou estorno atrasado da mesma página não muda o pedido; página ainda não paga continua valendo", async () => {
    const { marcarDevolvido, cobrarDeNovo, registrarRecebimento } = await import("../src/financeiro"), { pagoNoAsaas } = await import("../src/asaas");
    await env.DB.prepare("UPDATE produtos SET estoque=estoque+5 WHERE id=?").bind(prod().id).run(); // o que este teste gasta
    let ev = 0;
    const novo = async (tel: string) => { await env.KV.put("ajuste:empresasPagamento", JSON.stringify({ pix: "asaas", cartao: "asaas" })); const o: any = await (await req("/api/pedido", { name: "C", phone: tel, delivery: "retirada", paymentMethod: "cartao", installments: 3, online: true, items: [{ productId: prod().id, qty: 1 }] })).json(); return { ...o, chk: (await env.DB.prepare("SELECT asaas_checkout_id AS c FROM pedidos WHERE id=?").bind(o.id).first()).c }; };
    const avisa = async (event: string, corpo: any) => (await (await req("/api/asaas/webhook", { id: "dev" + ++ev, event, ...corpo }, { "asaas-access-token": "senha-real" })).json()).resultado;
    const st = async (id: string) => (await env.DB.prepare("SELECT pagamento_status FROM pedidos WHERE id=?").bind(id).first()).pagamento_status;
    const o = await novo("81912340072"), pago = { checkout: { id: o.chk } }, est = { payment: { id: "pay_velho", externalReference: o.id } }, cheio = (id: string) => env.DB.prepare("SELECT total FROM pedidos WHERE id=?").bind(id).first().then((x: any) => x.total);
    expect(await avisa("CHECKOUT_PAID", pago)).toBe("pago"); await marcarDevolvido(env, o.id, "t");
    expect(await avisa("CHECKOUT_PAID", pago)).toBe("ja_devolvido"); expect(await st(o.id)).toBe("estornado"); asaasPagos.set(o.chk, "CONFIRMED"); expect(await pagoNoAsaas(env, o.id)).toBe("nao");
    await cobrarDeNovo(env, o.id, "t"); await registrarRecebimento(env, { pedidoId: o.id, valor: await cheio(o.id), forma: "Dinheiro" }, "t"); expect(await avisa("PAYMENT_REFUNDED", est)).toBe("ja_devolvido"); expect(await st(o.id)).toBe("pago");
    // estorno avisado pelo próprio Asaas: repetido depois de cobrar de novo, também não derruba
    const b = await novo("81912340073"), estB = { payment: { id: "pay_b", externalReference: b.id } }; await avisa("CHECKOUT_PAID", { checkout: { id: b.chk } }); expect(await avisa("PAYMENT_REFUNDED", estB)).toBe("estornado");
    await cobrarDeNovo(env, b.id, "t"); await registrarRecebimento(env, { pedidoId: b.id, valor: await cheio(b.id), forma: "Dinheiro" }, "t"); expect(await avisa("PAYMENT_REFUNDED", estB)).toBe("ja_devolvido"); expect(await st(b.id)).toBe("pago");
    // o dinheiro da loja foi devolvido e a página do Asaas nunca tinha sido paga: se pagar agora, vale
    const c = await novo("81912340074"); await registrarRecebimento(env, { pedidoId: c.id, valor: await cheio(c.id), forma: "Dinheiro" }, "t"); await marcarDevolvido(env, c.id, "t"); await cobrarDeNovo(env, c.id, "t");
    expect(await avisa("CHECKOUT_PAID", { checkout: { id: c.chk } })).toMatch(/^pago/); expect(await st(c.id)).toBe("pago"); await env.KV.delete("ajuste:empresasPagamento");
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
describe("servidor novo antes da migração 0066 (28/12)", () => {
  // a subida publica o servidor mesmo quando a migração fica para depois (limite diário do banco grátis)
  it("sem a tabela e sem a coluna: recebimento, conferências, Devolvi e Cobrar de novo funcionam; outro erro do banco não é engolido", async () => {
    const { marcarDevolvido, cobrarDeNovo, registrarRecebimento } = await import("../src/financeiro"), { conferirInfinitePay } = await import("../src/infinitepay"), { semA0066, jaDevolvido } = await import("../src/devolvidos");
    for (const q of ["DROP TABLE pagamentos_devolvidos", "DROP INDEX recebimentos_chave", "ALTER TABLE recebimentos DROP COLUMN chave", "UPDATE produtos SET estoque=estoque+5"]) await env.DB.prepare(q).run();
    const novo = async (tel: string, emp: string) => { await env.KV.put("ajuste:empresasPagamento", JSON.stringify({ pix: emp, cartao: emp })); const r = await req("/api/pedido", { name: "C", phone: tel, delivery: "retirada", paymentMethod: "pix", online: true, items: [{ productId: prod().id, qty: 1 }] }), o: any = await r.json(); expect(r.status, JSON.stringify(o)).toBe(200); return o; };
    const p = async (id: string) => env.DB.prepare("SELECT pagamento_status AS st, asaas_pagamento_id AS ref, asaas_checkout_id AS chk FROM pedidos WHERE id=?").bind(id).first() as any;
    const o = await novo("81912340081", "infinitepay"); resposta = ""; pagoValor = o.totalCents;
    await conferirInfinitePay(env, { order_nsu: o.id, transaction_nsu: "tx-sem", slug: "s" }); expect((await p(o.id)).st).toBe("pago");
    expect(await marcarDevolvido(env, o.id, "t")).toEqual({ ok: true }); expect(await p(o.id)).toMatchObject({ st: "estornado", ref: "ip:tx-sem" });
    expect(await cobrarDeNovo(env, o.id, "t")).toEqual({ ok: true });
    const rec = (valor: number) => registrarRecebimento(env, { pedidoId: o.id, valor, forma: "Dinheiro", chave: "p1" }, "t");
    expect(await rec(o.totalCents)).toMatchObject({ ok: true }); expect((await p(o.id)).st).toBe("pago"); await expect(rec(o.totalCents)).rejects.toThrow("já está pago"); // a trava pelo valor continua
    const a = await novo("81912340082", "asaas"), w = await req("/api/asaas/webhook", { id: "sem66", event: "CHECKOUT_PAID", checkout: { id: (await p(a.id)).chk } }, { "asaas-access-token": "senha-real" }); expect((await w.json()).resultado).toBe("pago");
    await env.KV.delete("ajuste:empresasPagamento");
    for (const m of ["no such table: pedidos", "no such column: total", "UNIQUE constraint failed: recebimentos.chave", "D1_ERROR: too many requests"]) expect(semA0066(new Error(m)), m).toBe(false);
    await expect(jaDevolvido({ DB: { prepare: () => { throw new Error("D1_ERROR: fora do ar"); } } } as any, "ip:x")).rejects.toThrow("fora do ar");
  });
});
