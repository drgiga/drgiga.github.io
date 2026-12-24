// Pedido do site pelo WhatsApp registrado no painel (espelho): não mexe em estoque, não duplica, valida formato.
import { describe, it, expect, beforeAll, afterAll } from "vitest";
import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { ambiente } from "./ambiente";
import worker from "../src/index";
import { importar } from "../src/catalogo";

const dados = JSON.parse(readFileSync(resolve(__dirname, "./amostra/dados.json"), "utf8"));
let env: any, fim: any;
const prod = dados.produtos.find((p: any) => p.v?.some((v: any) => v.st > 0) && p.at !== false);
const sabor = prod.v.find((v: any) => v.st > 0);
beforeAll(async () => { ({ env, fim } = await ambiente({ SETUP_TOKEN: "x-setup-token-teste" })); await importar(env, dados, "teste"); });
afterAll(async () => fim?.());
const enviar = (corpo: any, ip = "1.1.1.1") => worker.fetch(new Request("https://srv/api/pedido/site", { method: "POST", headers: { "Content-Type": "text/plain", Origin: "https://drgiga.github.io", "CF-Connecting-IP": ip }, body: JSON.stringify(corpo) }), env);
const base = (extra: any = {}) => ({ ref: "482913", name: "Cliente Zap", phone: "(81) 98888-1234", delivery: "retirada", paymentMethod: "pix",
  items: [{ productId: Number(prod.id), flavor: sabor.l, qty: 2, unitCents: 9990, name: "nome do navegador" }], subtotalCents: 19980, discountCents: 0, pixDiscountCents: 999, shippingFeeCents: 0, totalCents: 18981, ...extra });

describe("pedido do site pelo WhatsApp no painel", () => {
  it("registra com os valores do site, nome do catálogo, sem reservar nem baixar estoque; repetição não duplica", async () => {
    const est = async () => env.DB.prepare("SELECT estoque, reservado FROM variacoes WHERE produto_id=? AND rotulo=?").bind(Number(prod.id), sabor.l).first();
    const antes = await est();
    const r = await enviar(base());
    expect(r.status).toBe(200);
    expect(r.headers.get("Access-Control-Allow-Origin")).toBe("https://drgiga.github.io");
    const j: any = await r.json();
    const p = await env.DB.prepare("SELECT * FROM pedidos WHERE id=?").bind(j.id).first();
    expect(p).toMatchObject({ situacao: "novo", total: 18981, controla_estoque: 0, reserva_ativa: 0, ref_site: "482913", reserva_expira_em: null });
    const it0 = await env.DB.prepare("SELECT nome, quantidade, unitario FROM pedido_itens WHERE pedido_id=?").bind(j.id).first();
    expect(it0.nome).toBe(prod.n); expect(it0.quantidade).toBe(2);
    expect(await est()).toEqual(antes);
    const r2: any = await (await enviar(base())).json();
    expect(r2).toMatchObject({ id: j.id, repetido: true });
    // mudar situação não mexe no estoque (separar e cancelar)
    const login = await worker.fetch(new Request("https://srv/api/admin/instalar", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ setup: "x-setup-token-teste", nome: "Dono", email: "d@exemplo.com", senha: "Senha-forte-123" }) }), env);
    expect(login.status).toBe(200);
    const e = await worker.fetch(new Request("https://srv/api/admin/entrar", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ email: "d@exemplo.com", senha: "Senha-forte-123" }) }), env);
    const cookie = e.headers.get("Set-Cookie")!.split(";")[0];
    const mudar = (para: string) => worker.fetch(new Request(`https://srv/api/admin/pedidos/${j.id}/situacao`, { method: "POST", headers: { "Content-Type": "application/json", Cookie: cookie }, body: JSON.stringify({ para }) }), env);
    expect((await mudar("separando")).status).toBe(200);
    expect(await est()).toEqual(antes);
    expect((await mudar("cancelado")).status).toBe(200);
    expect(await est()).toEqual(antes);
  });
  it("aceita exatamente o que a loja manda (cópias gravadas da compra no navegador)", async () => {
    const { readdirSync } = await import("node:fs");
    const pasta = resolve(__dirname, "copias-do-site");
    for (const f of readdirSync(pasta)) {
      const corpo = JSON.parse(readFileSync(resolve(pasta, f), "utf8"));
      const r = await enviar(corpo, "3.3.3." + f.replace(/\D/g, ""));
      expect(r.status, f).toBe(200);
      const j: any = await r.json();
      const p = await env.DB.prepare("SELECT total, ref_site, controla_estoque FROM pedidos WHERE id=?").bind(j.id).first();
      expect(p).toEqual({ total: corpo.totalCents, ref_site: corpo.ref, controla_estoque: 0 });
    }
  });
  it("recusa formato errado e segura abuso por IP", async () => {
    expect((await enviar(base({ ref: "" }))).status).toBe(400);
    expect((await enviar(base({ phone: "123" }))).status).toBe(400);
    expect((await enviar(base({ items: [] }))).status).toBe(400);
    expect((await enviar(base({ totalCents: -5 }))).status).toBe(400);
    expect((await enviar(base({ items: [{ productId: 1, qty: 1, unitCents: 1.5 }] }))).status).toBe(400);
    let ultimo = 0;
    for (let i = 0; i < 31; i++) ultimo = (await enviar(base({ ref: String(700000 + i), phone: "8197777" + String(1000 + i) }), "2.2.2.2")).status;
    expect(ultimo).toBe(429);
  });
});
