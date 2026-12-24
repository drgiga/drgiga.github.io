// POST /api/pedido (pagamento online): só com a chave ligada, e com limite por IP e por telefone.
import { describe, it, expect, beforeAll, afterAll } from "vitest";
import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { ambiente } from "./ambiente";
import worker from "../src/index";
import { importar } from "../src/catalogo";
import { LIMITE_PEDIDOS } from "../src/pedidos";

const dados = JSON.parse(readFileSync(resolve(__dirname, "./amostra/dados.json"), "utf8"));
const [prod, sab] = dados.produtos.filter((p: any) => p.at !== false && !p.pc && p.v?.length).flatMap((p: any) => p.v.map((v: any) => [p, v])).sort((a: any, b: any) => (b[1].st ?? 0) - (a[1].st ?? 0))[0];
let env: any, fim: any;
beforeAll(async () => { ({ env, fim } = await ambiente()); await importar(env, dados, "teste"); await env.DB.prepare("UPDATE variacoes SET estoque=500 WHERE produto_id=? AND rotulo=?").bind(prod.id, sab.l).run(); }, 60_000);
afterAll(() => fim?.());
const pedir = async (phone: string, ip = "1.1.1.1", mais: any = {}, cab: any = {}) => {
  const r = await worker.fetch(new Request("https://srv/api/pedido", { method: "POST", headers: { "Content-Type": "application/json", Origin: "https://drgiga.github.io", "CF-Connecting-IP": ip, ...cab },
    body: JSON.stringify({ name: "Ana", phone, delivery: "retirada", paymentMethod: "pix", items: [{ productId: prod.id, flavor: sab.l, qty: 1 }], ...mais }) }), env);
  return { st: r.status, j: (await r.json()) as any };
};
const fotografia = async () => env.DB.prepare(`SELECT (SELECT COUNT(*) FROM pedidos) pedidos, (SELECT COUNT(*) FROM clientes) clientes, (SELECT COUNT(*) FROM pedido_chaves) chaves,
  (SELECT SUM(reservado) FROM produtos) rp, (SELECT SUM(reservado) FROM variacoes) rv, (SELECT COUNT(*) FROM tentativas_login) contadores`).first();
const ligar = (v: boolean) => Object.assign(env, { PAGAMENTO_ONLINE: v ? "ligado" : "desligado", ASAAS_API_KEY: v ? "chave-falsa" : undefined });

describe("pedido com pagamento online", () => {
  it("desligado (ou sem a chave do Asaas): recusa sem gravar nada", async () => {
    const antes = await fotografia();
    for (const mais of [{}, { online: true }, { paymentMethod: "dinheiro" }]) expect((await pedir("81911112222", "1.1.1.1", mais, { "Idempotency-Key": "chave-teste-1" })).st).toBe(503);
    env.PAGAMENTO_ONLINE = "ligado"; expect((await pedir("81911112222")).st).toBe(503); env.PAGAMENTO_ONLINE = "desligado";
    expect(await fotografia()).toEqual(antes);
  });
  it("desligado: o pedido do WhatsApp continua entrando, sem reservar", async () => {
    const antes: any = await fotografia();
    const r = await worker.fetch(new Request("https://srv/api/pedido/site", { method: "POST", headers: { "CF-Connecting-IP": "9.9.9.9" }, body: JSON.stringify({ ref: "5001", name: "Bia", phone: "81933334444", delivery: "retirada", paymentMethod: "pix", items: [{ productId: prod.id, flavor: sab.l, qty: 1, unitCents: 10000, name: "x" }], subtotalCents: 10000, discountCents: 0, pixDiscountCents: 500, shippingFeeCents: 0, totalCents: 9500 }) }), env);
    expect(r.status).toBe(200); const d: any = await fotografia(); expect(d.pedidos).toBe(antes.pedidos + 1); expect(d.rv).toBe(antes.rv);
  });
  it("ligado: no máximo 3 pedidos em aberto por telefone, com ou sem 55, e a repetição da mesma compra não conta", async () => {
    ligar(true);
    const a = await pedir("81955550001", "2.2.2.1", {}, { "Idempotency-Key": "compra-0001" }); expect(a.st).toBe(200);
    expect((await pedir("5581955550001", "2.2.2.2")).st).toBe(200); expect((await pedir("81955550001", "2.2.2.3")).st).toBe(200);
    const antes: any = await fotografia();
    for (const t of ["81955550001", "5581955550001"]) expect((await pedir(t, "2.2.2.4")).st).toBe(429);
    const d: any = await fotografia(); expect([d.pedidos, d.rv]).toEqual([antes.pedidos, antes.rv]);
    const b = await pedir("81955550001", "2.2.2.1", {}, { "Idempotency-Key": "compra-0001" }); expect([b.st, b.j.id]).toEqual([200, a.j.id]);
    expect((await pedir("81955550002", "2.2.2.4")).st).toBe(200); // outro cliente segue comprando
    ligar(false);
  });
  it("ligado: limite por hora no mesmo IP, e IPv6 da mesma rede conta junto", async () => {
    ligar(true);
    await env.DB.prepare("UPDATE tentativas_login SET falhas=? WHERE chave LIKE 'rl:pedido:%'").bind(LIMITE_PEDIDOS.ipHora).run();
    expect((await pedir("81955550003", "2.2.2.4")).st).toBe(429); expect((await pedir("81955550003", "2.2.2.9")).st).toBe(200);
    expect((await pedir("81955550004", "2804:14c:1:2::1")).st).toBe(200);
    await env.DB.prepare("UPDATE tentativas_login SET falhas=? WHERE chave LIKE 'rl:pedido:2804%'").bind(LIMITE_PEDIDOS.ipHora).run();
    expect((await pedir("81955550005", "2804:14c:1:2:aaaa:bbbb:cccc:dddd")).st).toBe(429);
    ligar(false);
  });
});
