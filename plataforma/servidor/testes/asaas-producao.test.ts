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
beforeAll(async () => {
  ({ env } = await ambiente({ ASAAS_ENV: "producao", ASAAS_API_KEY: "chave-sandbox", ASAAS_WEBHOOK_TOKEN: "senha-sandbox", ASAAS_API_KEY_PRODUCAO: "chave-real", ASAAS_WEBHOOK_TOKEN_PRODUCAO: "senha-real", INFINITEPAY_API_KEY: "inchk_x", INFINITEPAY_HANDLE: "drgiga", PAGAMENTO_ONLINE: "ligado" }));
  await importar(env, dados, "teste");
  ({ default: worker } = await import("../src/index"));
  vi.stubGlobal("fetch", async (url: any, init?: any) => {
    const u = String(url);
    if (u.endsWith("/checkouts")) { chamadas.push({ url: u, chave: init.headers.access_token, body: JSON.parse(init.body) }); return new Response(JSON.stringify({ id: "chk_p" + chamadas.length, link: u.includes("sandbox") ? "https://sandbox.asaas.com/c/x" : "https://asaas.com/c/x" })); }
    if (u === "https://api.checkout.infinitepay.io/links") { chamadas.push({ url: u, chave: init.headers["X-Api-Key"], body: JSON.parse(init.body) }); return new Response(JSON.stringify({ url: "https://checkout.infinitepay.io/drgiga/p" })); }
    throw new Error("rede inesperada: " + u);
  });
});
const prod = () => dados.produtos.find((p: any) => !p.v?.length && p.st >= 3 && p.at !== false);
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
  it("sem a chave real, o pagamento online fica desligado mesmo com a de testes", async () => {
    const k = env.ASAAS_API_KEY_PRODUCAO; delete env.ASAAS_API_KEY_PRODUCAO;
    const r = await req("/api/pedido", { name: "C", phone: "81912340004", delivery: "retirada", paymentMethod: "cartao", online: true, items: [{ productId: prod().id, qty: 1 }] });
    expect(r.status).toBe(503);
    env.ASAAS_API_KEY_PRODUCAO = k;
  });
});
