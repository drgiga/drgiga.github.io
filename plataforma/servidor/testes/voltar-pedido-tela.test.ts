// Voltar etapa, Histórico e Duplicar na tela (30/12), no celular e no computador. Rode antes: ./montar-painel.sh
import { describe, it, expect, beforeAll, afterAll } from "vitest";
import { createRequire } from "node:module";
import { readFileSync, existsSync } from "node:fs";
import { resolve, join } from "node:path";
import { ambiente } from "./ambiente";
import worker from "../src/index";
import { importar } from "../src/catalogo";

const { chromium } = createRequire(import.meta.url)("playwright");
const PUB = resolve(__dirname, "../publico"), BASE = "https://painel.teste", FOTOS = process.env.FOTOS, J = { "Content-Type": "application/json" };
let env: any, fim: any, nav: any;
beforeAll(async () => {
  ({ env, fim } = await ambiente({ SETUP_TOKEN: "codigo-de-instalacao-teste" })); await importar(env, JSON.parse(readFileSync(resolve(__dirname, "./amostra/dados.json"), "utf8")), "teste"); nav = await chromium.launch();
  await worker.fetch(new Request(BASE + "/api/admin/instalar", { method: "POST", headers: J, body: JSON.stringify({ setup: "codigo-de-instalacao-teste", nome: "Dono", email: "d@exemplo.com", senha: "Senha-forte-123" }) }), env);
  // aqui a loja está com "Separar bipando" desligado (confere marcando na tela); ligado, quem testa é painel-bipar.test.ts
  await env.DB.prepare("INSERT INTO painel_estado (chave, valor, atualizado_em, por) VALUES ('pedBipCfg', '{\"on\":false}', '2027-01-02', 'teste')").run();
}, 60_000);
afterAll(async () => { await nav?.close(); await fim?.(); });

const dados = JSON.parse(readFileSync(resolve(__dirname, "./amostra/dados.json"), "utf8"));
const comSabor = dados.produtos.find((p: any) => p.at !== false && p.v?.some((v: any) => v.st > 0)), semSabor = dados.produtos.find((p: any) => p.at !== false && !p.v?.length);
const sabor = comSabor.v.find((v: any) => v.st > 0);
const enviar = async (x: any) => { const r = await worker.fetch(new Request(BASE + "/api/pedido/site", { method: "POST", headers: { "Content-Type": "text/plain", Origin: "https://drgiga.github.io", "CF-Connecting-IP": "1.1.1.1" }, body: JSON.stringify({ name: "Maria Exemplo", phone: "(81) 98888-1234", discountCents: 0, pixDiscountCents: 0, shippingFeeCents: 0, ...x }) }), env); expect(r.status).toBe(200); return (await r.json()) as any; };
const endereco = { cep: "54430-050", street: "Rua Exemplo", number: "120", complement: "Apto 302", neighborhood: "Candeias", city: "Jaboatão dos Guararapes", state: "PE", reference: "perto da padaria" };
const itens = [{ productId: Number(comSabor.id), flavor: sabor.l, qty: 2, unitCents: 9990, name: "x", sku: "SKU-SABOR" }, { productId: Number(semSabor.id), flavor: null, qty: 1, unitCents: 5000, name: "y", sku: "SKU-UNICO" }];

const sit = async (id: string) => env.DB.prepare("SELECT situacao, pagamento_status AS pg FROM pedidos WHERE id=?").bind(id).first();

describe.skipIf(!existsSync(resolve(PUB, "painel/index.html")))("voltar etapa, histórico e duplicar na tela", () => {
  let cookie = ""; const erros: string[] = [], lentidao = { ms: 0 };
  const api = async (c: string, corpo?: unknown) => { const r = await worker.fetch(new Request(BASE + "/api/admin/" + c, { method: corpo === undefined ? "GET" : "POST", headers: { ...J, Cookie: cookie }, ...(corpo === undefined ? {} : { body: JSON.stringify(corpo) }) }), env); return { st: r.status, j: (await r.json()) as any }; };
  async function abrir(tam = { width: 390, height: 844 }) {
    const p = await (await nav.newContext({ viewport: tam, deviceScaleFactor: FOTOS ? 2 : 1 })).newPage();
    p.setDefaultTimeout(15000); p.on("pageerror", (e: any) => erros.push(String(e)));
    await p.route("**/*", async (rt: any) => {
      const q = rt.request(), u = new URL(q.url()); if (u.origin !== BASE) return rt.fulfill({ status: 404, body: "" });
      if (u.pathname.startsWith("/painel/")) { const f = resolve(PUB, "." + (u.pathname.endsWith("/") ? u.pathname + "index.html" : u.pathname)); return existsSync(f) ? rt.fulfill({ body: readFileSync(f), contentType: f.endsWith(".js") ? "application/javascript" : f.endsWith(".html") ? "text/html; charset=utf-8" : "application/octet-stream" }) : rt.fulfill({ status: 404, body: "" }); }
      const s = await worker.fetch(new Request(q.url(), { method: q.method(), headers: { ...q.headers(), Cookie: cookie }, body: q.postData() ?? undefined }), env), corpo = Buffer.from(await s.arrayBuffer());
      if (lentidao.ms) await new Promise((f) => setTimeout(f, lentidao.ms));
      await rt.fulfill({ status: s.status, headers: Object.fromEntries(s.headers), body: corpo });
    });
    await p.goto(BASE + "/painel/#pedidos"); await p.waitForSelector(".nv-et, .nv-col"); await p.waitForFunction(() => (window as any).__painel?.S.pedidos.every((x: any) => x.real));
    return p;
  }
  const foto = async (p: any, n: string) => { if (FOTOS) { await p.waitForTimeout(600); await p.screenshot({ path: join(FOTOS, n + ".png") }); } };
  const etapa = (p: any, k: string) => p.click(`.nv-et [data-ofil="${k}"]`);
  const cartao = (p: any, n: number) => p.locator(`.pcard[data-ped="${n}"]`);
  const base = { subtotalCents: 24980, totalCents: 24980, items: itens };
  beforeAll(async () => {
    const r = await worker.fetch(new Request(BASE + "/api/admin/entrar", { method: "POST", headers: J, body: JSON.stringify({ email: "d@exemplo.com", senha: "Senha-forte-123" }) }), env); cookie = r.headers.get("Set-Cookie")!.split(";")[0];
  });

  const ficha = async (p: any, n: number) => { await cartao(p, n).click({ position: { x: 60, y: 20 } }); await p.waitForSelector("#vth ol"); };

  it("Separando volta para Novos perguntando antes, e o histórico conta quem fez", async () => {
    const a = await enviar({ ref: "8801", delivery: "entrega", address: endereco, paymentMethod: "dinheiro", ...base }); await api(`pedidos/${a.id}/situacao`, { para: "separando" });
    const p = await abrir(); await etapa(p, "1"); await ficha(p, a.numero); await p.click(`[data-pck="${a.numero}|0"]`);
    expect(await p.innerText("#vth")).toMatch(/Dono começou a separar[\s\S]*Pedido do site/); await foto(p, "v1-historico"); await p.evaluate(() => { document.querySelector(".sheet>div")!.scrollTop = 0; }); await foto(p, "v1-separando");
    const bt = await p.locator("[data-vt]").boundingBox(), azul = await p.locator("#layer .jc-r .btn.p").boundingBox(); expect(bt.height).toBeGreaterThanOrEqual(44); expect(azul.x - bt.x - bt.width).toBeGreaterThan(20); // mesma linha, um de cada lado (desenho de 02/01)
    await p.click("[data-vt]"); expect(await p.innerText("#layer")).toMatch(/Voltar etapa\?[\s\S]*Separando[\s\S]*Novo[\s\S]*não é avisado/); await foto(p, "v2-pergunta"); expect((await sit(a.id)).situacao).toBe("separando");
    await p.click("[data-vtok]"); await expect.poll(async () => (await sit(a.id)).situacao).toBe("novo");
    await expect.poll(() => p.innerText("#vth")).toMatch(/Dono voltou para Novos/); expect(await p.locator("[data-vt]").count()).toBe(0); await foto(p, "v3-voltou");
    await expect.poll(async () => { await p.evaluate(() => document.body.click()); return (await api("estado")).j.pedConf?.[a.numero] ?? null; }, { timeout: 10000 }).toBeNull();
    await p.close(); expect(erros).toEqual([]);
  });
  it("tela velha: outra pessoa já tinha voltado, o painel avisa e não volta duas vezes", async () => {
    const a = await enviar({ ref: "8802", delivery: "retirada", paymentMethod: "dinheiro", ...base }); for (const para of ["separando", "pronto_retirada"]) await api(`pedidos/${a.id}/situacao`, { para });
    const p = await abrir(); await etapa(p, "2"); await ficha(p, a.numero); expect(await p.innerText("[data-vt]")).toContain("Voltar etapa"); await p.click("[data-vt]");
    await api(`pedidos/${a.id}/voltar`, { de: "pronto_retirada" }); await p.click("[data-vtok]"); await p.waitForFunction(() => /acabou de ser alterado/.test(document.body.innerText)); expect((await sit(a.id)).situacao).toBe("separando");
    await p.close(); expect(erros).toEqual([]);
  });
  it("cancelado: duplica num pedido novo, aberto na tela, no computador", async () => {
    const a = await enviar({ ref: "8803", delivery: "retirada", paymentMethod: "pix", ...base }); await api(`pedidos/${a.id}/situacao`, { para: "cancelado" });
    const p = await abrir({ width: 1366, height: 768 }); await p.evaluate((n: number) => (window as any).__painel.pedSheet(n), a.numero); await p.waitForSelector("#vth ol"); expect(await p.innerText("#vth")).toContain("Dono cancelou o pedido"); expect(await p.locator("[data-vt]").count()).toBe(0); await foto(p, "v4-cancelado");
    await p.click("[data-vtdup]"); expect(await p.innerText("#layer")).toMatch(/Duplicar pedido\?[\s\S]*sem pagamento/); await foto(p, "v5-duplicar"); await p.click("[data-vtdok]");
    await expect.poll(() => p.innerText("#layer")).toMatch(/Cópia do pedido nº/); await foto(p, "v6-copia");
    const c = await env.DB.prepare("SELECT situacao, pagamento_status, total FROM pedidos ORDER BY numero DESC LIMIT 1").first(); expect(c).toEqual({ situacao: "novo", pagamento_status: "pendente", total: 24980 }); expect((await sit(a.id)).situacao).toBe("cancelado");
    await p.close(); expect(erros).toEqual([]);
  });
  it("cancelar: só nos três pontinhos, em toda etapa que o servidor deixa cancelar", async () => {
    const a = await enviar({ ref: "8804", delivery: "entrega", address: endereco, paymentMethod: "dinheiro", ...base }), p = await abrir();
    for (const s of ["aguardando_pagamento", "novo", "pago", "separando", "saiu_entrega", "nao_entregue", "postado", "em_transito", "entregue", "retirado", "pronto_retirada", "cancelado"]) {
      await env.DB.prepare("UPDATE pedidos SET situacao=? WHERE id=?").bind(s, a.id).run(); await p.evaluate(() => (window as any).__painel.S.recarregarPedidos());
      const r = await p.evaluate((n: number) => { const P = (window as any).__painel; P.pedSheet(n); const solto = /Cancelar/.test(document.querySelector("#layer .st-m")!.textContent!); (document.querySelector("#layer [data-pmais]") as any).click(); const i = document.querySelector(`#layer .am-i[data-setst="${n}|5"]`); return [solto, i?.textContent?.includes("Cancelar pedido") ?? false]; }, a.numero);
      expect([s, ...r]).toEqual([s, false, s !== "cancelado"]);
    }
    await p.close(); expect(erros).toEqual([]);
  });
});
