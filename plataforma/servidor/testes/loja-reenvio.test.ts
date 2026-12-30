// O pedido que não chegou ao painel é reenviado pela loja (24/12): app.js da raiz + servidor de verdade no banco local.
import { describe, it, expect, beforeAll, afterAll } from "vitest";
import { createRequire } from "node:module";
import { readFileSync, existsSync, statSync } from "node:fs";
import { resolve, join } from "node:path";
import { ambiente } from "./ambiente";
import worker from "../src/index";
import { importar } from "../src/catalogo";

let pw: any = null; try { pw = createRequire(import.meta.url)("playwright"); } catch { /* sem navegador nesta máquina */ }
const SITE = resolve(__dirname, "../../.."), LOJA = "https://drgigasuplementos.com.br", CHAVE = "drgiga:pedidos-a-enviar";
const TIPOS: Record<string, string> = { html: "text/html", js: "text/javascript", css: "text/css", json: "application/json", webp: "image/webp", png: "image/png", svg: "image/svg+xml", jpg: "image/jpeg" };
let env: any, fim: any, nav: any, ctx: any, p: any, zap = 0, envios = 0;
let painel: "fora" | "503" | "400" | "ok" | "grava-e-cai" = "ok";
beforeAll(async () => {
  ({ env, fim } = await ambiente()); await importar(env, JSON.parse(readFileSync(resolve(__dirname, "./amostra/dados.json"), "utf8")), "teste");
  if (pw) nav = await pw.chromium.launch();
}, 60_000);
afterAll(async () => { await nav?.close(); await fim?.(); });

async function comprar() {
  await ctx?.close(); envios = 0; zap = 0;
  ctx = await nav.newContext({ ...pw.devices["iPhone 13"], deviceScaleFactor: 1 }); p = await ctx.newPage(); p.setDefaultTimeout(10_000);
  await ctx.route("**/*", async (rt: any) => {
    const q = rt.request(), u = new URL(q.url());
    if (u.hostname.endsWith("workers.dev")) {
      const pedido = u.pathname === "/api/pedido/site"; if (pedido) envios++;
      if (pedido && painel === "fora") return rt.abort();
      const cors = { "Access-Control-Allow-Origin": LOJA };
      if (pedido && painel === "503") return rt.fulfill({ status: 503, headers: cors, body: "{}" });
      if (pedido && painel === "400") return rt.fulfill({ status: 400, headers: cors, body: "{}" });
      const r = await worker.fetch(new Request(q.url(), { method: q.method(), headers: { Origin: LOJA, "Content-Type": "text/plain" }, body: q.postData() ?? undefined }), env);
      if (pedido && painel === "grava-e-cai") return rt.abort();
      return rt.fulfill({ status: r.status, headers: Object.fromEntries(r.headers), body: Buffer.from(await r.arrayBuffer()) });
    }
    if (/wa\.me|whatsapp/.test(u.hostname)) { zap++; return rt.fulfill({ body: "ok" }); }
    if (u.origin !== LOJA) return rt.abort();
    let f = u.pathname === "/dados.json" ? resolve(__dirname, "./amostra/dados.json") : join(SITE, decodeURIComponent(u.pathname)); if (existsSync(f) && statSync(f).isDirectory()) f = join(f, "index.html");
    return existsSync(f) ? rt.fulfill({ body: readFileSync(f), contentType: TIPOS[f.split(".").pop()!] ?? "application/octet-stream" }) : rt.fulfill({ status: 404, body: "" });
  });
  const D = p.locator("[role=dialog]"), seguir = async () => { await D.locator("button:visible", { hasText: /^\s*(continuar|finalizar compra|ir para)/i }).last().click(); await p.waitForTimeout(600); };
  await p.goto(LOJA + "/#produto-whey-2w-concentrado-e-isolado-907g-zero-lactose-byopure-byo10"); await p.waitForTimeout(1500);
  await p.locator("button").filter({ hasText: /^Chocolate$/ }).first().click();
  await p.locator("button:visible").filter({ hasText: /^\s*comprar(\s*[•·].*)?\s*$/i }).last().click(); await p.waitForTimeout(900);
  await seguir(); await D.locator("#co-name").fill("Cliente Reenvio"); await D.locator("#co-phone").fill("81977770001"); await seguir();
  await D.locator("label:visible,button:visible", { hasText: /Retirar|Retirada/i }).first().click(); await p.waitForTimeout(300); await seguir();
  await D.locator("a:visible", { hasText: /enviar pedido|prefiro finalizar pelo whatsapp/i }).last().click(); await expect.poll(() => zap).toBe(1);
}
const guardados = () => p.evaluate((k: string) => JSON.parse(localStorage.getItem(k) ?? "[]"), CHAVE);
const abrirLoja = async () => { await p.goto(LOJA + "/"); await p.waitForTimeout(1200); };
const pedidos = async () => (await env.DB.prepare("SELECT COUNT(*) n FROM pedidos").first()).n;

describe.skipIf(!pw)("loja: pedido que não chegou ao painel", () => {
  it("deu certo: nada fica guardado no aparelho e nada é repetido", async () => {
    painel = "ok"; const n = await pedidos(); await comprar(); await expect.poll(pedidos).toBe(n + 1);
    await abrirLoja(); expect(await guardados()).toEqual([]); const e = envios; await abrirLoja(); expect(envios).toBe(e); expect(await pedidos()).toBe(n + 1);
  }, 60_000);
  it("painel fora do ar: o WhatsApp abre igual, a cópia fica guardada e vai ao reabrir a loja, uma vez só", async () => {
    for (const modo of ["fora", "503"] as const) {
      painel = modo; const n = await pedidos(); await comprar(); expect(await pedidos()).toBe(n);
      await abrirLoja(); expect(await guardados()).toHaveLength(1);
      painel = "ok"; await abrirLoja(); await expect.poll(pedidos).toBe(n + 1); await expect.poll(guardados).toEqual([]);
      await abrirLoja(); expect(await pedidos()).toBe(n + 1);
    }
  }, 90_000);
  it("o painel gravou mas a resposta se perdeu: o reenvio não duplica", async () => {
    painel = "grava-e-cai"; const n = await pedidos(); await comprar(); await expect.poll(pedidos).toBe(n + 1);
    painel = "ok"; await abrirLoja(); await expect.poll(guardados).toEqual([]); expect(await pedidos()).toBe(n + 1);
  }, 60_000);
  it("recusado de vez ou vencido (24 horas): sai do aparelho; atrasado chega com aviso", async () => {
    painel = "fora"; await comprar(); await abrirLoja(); painel = "400"; await abrirLoja(); await expect.poll(guardados).toEqual([]);
    const idade = (h: number) => p.evaluate(([k, h]: any) => localStorage.setItem(k, JSON.stringify(JSON.parse(localStorage.getItem(k)!).map((x: any) => ({ ...x, em: Date.now() - h * 3600_000 })))), [CHAVE, h]);
    painel = "fora"; await comprar(); await abrirLoja(); await idade(25); painel = "ok"; const n = await pedidos(), e = envios; await abrirLoja(); expect(await guardados()).toEqual([]); expect([await pedidos(), envios]).toEqual([n, e]);
    painel = "fora"; await comprar(); await abrirLoja(); await idade(3); painel = "ok"; await abrirLoja(); await expect.poll(pedidos).toBe(n + 1);
    expect((await env.DB.prepare("SELECT aviso FROM pedidos ORDER BY numero DESC LIMIT 1").first()).aviso).toMatch(/Confira se já foi atendido: o cliente fez este pedido em \d\d\/\d\d/);
  }, 120_000);
});
