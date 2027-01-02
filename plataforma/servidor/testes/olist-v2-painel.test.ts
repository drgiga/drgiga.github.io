// Tela "Estoque do Olist" do painel no Chromium (22/12): ler, conferir o que muda, aplicar com confirmação.
// Olist simulado (API v2). Rode antes: ./montar-painel.sh.
import { describe, it, expect, beforeAll, afterAll, vi } from "vitest";
import { createRequire } from "node:module";
import { readFileSync, existsSync } from "node:fs";
import { resolve } from "node:path";
import { ambiente } from "./ambiente";
import worker from "../src/index";
import { importar } from "../src/catalogo";

const { chromium } = createRequire(import.meta.url)("playwright");
const PUB = resolve(__dirname, "../publico");
const DADOS = readFileSync(resolve(__dirname, "./amostra/dados.json"), "utf8");
const dados = JSON.parse(DADOS);
const pronto = existsSync(resolve(PUB, "painel/index.html"));
const comSabor = dados.produtos.find((p: any) => p.v?.length >= 2 && p.at !== false);
const [s1, s2] = comSabor.v.map((v: any) => v.l);
const BASE = "https://drgiga-plataforma.teste";
let env: any, nav: any;
const resp = (retorno: any) => new Response(JSON.stringify({ retorno: { status_processamento: 3, status: "OK", ...retorno } }));

beforeAll(async () => {
  ({ env } = await ambiente({ SETUP_TOKEN: "codigo-setup", OLIST_TOKEN: "token-de-teste" }));
  await importar(env, dados, "teste");
  const antes = globalThis.fetch;
  vi.stubGlobal("fetch", async (url: any, init?: any) => {
    const u = String(url);
    if (u.startsWith("https://raw.githubusercontent.com/") && u.endsWith("/dados.json")) return new Response(DADOS);
    if (u.startsWith("https://api.tiny.com.br/api2/")) {
      const m = u.slice(29).replace(".php", ""), b = new URLSearchParams(init.body);
      if (m === "produtos.pesquisa") return resp({ numero_paginas: 1, produtos: [{ produto: { id: 10, codigo: comSabor.sku, tipoVariacao: "P" } }] });
      if (m === "produto.obter") return resp({ produto: { id: 10, variacoes: [{ variacao: { id: 11, codigo: "A1", grade: { Sabor: s1 } } }, { variacao: { id: 12, codigo: "A2", grade: { Sabor: s2 } } }] } });
      if (m === "produto.obter.estoque") return resp({ produto: { id: b.get("id"), saldo: b.get("id") === "11" ? 37 : 0, saldoReservado: 0 } });
      return resp({ status: "Erro", codigo_erro: 20 });
    }
    return antes(url, init);
  });
  nav = await chromium.launch();
  await worker.fetch(new Request(BASE + "/api/admin/instalar", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ setup: "codigo-setup", nome: "Teste", email: "dono@exemplo.com", senha: "Senha-forte-123" }) }), env);
});
afterAll(async () => { await nav?.close(); vi.unstubAllGlobals(); });

describe.skipIf(!pronto)("painel: estoque do Olist", () => {
  it("lê, mostra o que muda, aplica só depois de confirmar", async () => {
    const ctx = await nav.newContext({ viewport: { width: 390, height: 844 } });
    const p = await ctx.newPage();
    const erros: string[] = []; p.on("pageerror", (e: any) => erros.push(String(e)));
    await p.route("**/*", async (rt: any) => {
      const q = rt.request(), u = new URL(q.url());
      if (u.origin !== BASE) return rt.fulfill({ status: 404, body: "" });
      if (u.pathname.startsWith("/painel/")) {
        const f = resolve(PUB, "." + (u.pathname.endsWith("/") ? u.pathname + "index.html" : u.pathname));
        return existsSync(f) ? rt.fulfill({ status: 200, body: readFileSync(f), contentType: f.endsWith(".js") ? "application/javascript" : "text/html" }) : rt.fulfill({ status: 404, body: "" });
      }
      if (u.pathname === "/api/admin/olist2" && atraso) await new Promise((ok) => setTimeout(ok, atraso));
      const r = await worker.fetch(new Request(q.url(), { method: q.method(), headers: q.headers(), body: q.postData() ?? undefined }), env);
      await rt.fulfill({ status: r.status, headers: Object.fromEntries(r.headers), body: Buffer.from(await r.arrayBuffer()) });
    });
    let atraso = 2500; // internet lenta: a resposta do Olist chega com a janela "+ Criar" já aberta
    await p.goto(BASE + "/painel/");
    await p.waitForSelector("#rl-login");
    await p.fill("#rl-e", "dono@exemplo.com"); await p.fill("#rl-s", "Senha-forte-123"); await p.click("#rl-login form > button");
    await p.waitForSelector("#rl-faixa"); await p.click('[data-act="criar"]'); expect(await p.locator(".vbal").count()).toBe(0);
    await p.waitForSelector("#rl-ol2", { state: "attached" });
    await p.evaluate(() => (window as any).__painel.closeSheet()); await p.waitForSelector("nav.side .vbs", { state: "attached" }); // aparece ao fechar a janela
    // na abertura seguinte já vem pronto, antes da resposta
    atraso = 8000; await p.reload(); await p.waitForSelector("nav.side .vbs", { state: "attached", timeout: 6000 }); expect(await p.locator("#rl-ol2").count()).toBe(0); atraso = 0; // a capa de abertura ainda pode estar por cima
    await p.reload(); await p.waitForSelector("#rl-ol2", { state: "attached" });
    // Vender no balcão (28/12): Olist ligado = item no menu do computador, fora do Início (30/12); só abre o PDV do Olist
    expect(await p.locator("#main .vbal").count()).toBe(0);
    expect(await p.getAttribute("nav.side .vbs", "href")).toBe("https://erp.olist.com/pdv"); expect(await p.getAttribute("nav.side .vbs", "rel")).toBe("noopener");
    await p.click('[data-act="criar"]'); await p.waitForSelector(".atg"); expect(await p.locator('#layer .vbal, [data-go="pdv"]').count()).toBe(0); // fora dos Atalhos (Fernando, 01/01/2027); segue no menu do computador
    expect(await p.getAttribute("nav.side .vbs", "aria-label")).toBe("PDV Olist"); // nome pedido pelo Fernando em 30/12
    await p.evaluate(() => (window as any).__painel.closeSheet());
    await p.setViewportSize({ width: 1280, height: 800 }); expect(await p.isVisible("nav.side .vbs")).toBe(true); await p.setViewportSize({ width: 390, height: 844 });
    await p.click("#rl-mais"); await p.click("#rl-ol2");
    await p.waitForSelector("#rl-ol2-ler");
    expect(await p.textContent("#rl-ol2-c")).toContain("Nada muda na loja");
    await p.click("#rl-ol2-ler");
    await p.waitForSelector("#rl-ol2-ap", { timeout: 20000 });
    const txt = await p.textContent("#rl-ol2-c");
    expect(txt).toContain(s1);
    expect(txt).toMatch(/→ 37/);
    expect(txt).toContain("sem par no Olist");
    await p.screenshot({ path: "/tmp/olist2-conferir.png" });
    // cancelar a confirmação não muda nada
    p.once("dialog", (d: any) => d.dismiss());
    await p.click("#rl-ol2-ap");
    await p.waitForTimeout(300);
    expect(await env.KV.get("dono:estoque")).toBeNull();
    // confirmar aplica
    let msg = ""; p.once("dialog", (d: any) => { msg = d.message(); d.accept(); });
    await p.click("#rl-ol2-ap");
    await p.waitForSelector("#rl-ol2-auto", { timeout: 10000 });
    expect(msg).toMatch(/seguir o Olist/);
    expect((await env.DB.prepare("SELECT estoque FROM variacoes WHERE produto_id=? AND rotulo=?").bind(comSabor.id, s1).first()).estoque).toBe(37);
    expect(await env.KV.get("dono:estoque")).toBe("plataforma");
    expect(await p.isChecked("#rl-ol2-auto")).toBe(true);
    await p.click("#rl-ol2-rt summary");
    await p.click("#rl-ol2-url");
    await p.waitForSelector("#rl-ol2-urlv");
    expect(await p.inputValue("#rl-ol2-urlv")).toMatch(/\/api\/olist\/estoque\/[\w-]{20,}$/);
    await p.screenshot({ path: "/tmp/olist2-aplicado.png" });
    // item que sumiu do Olist e continua à venda: aviso na faixa abre a lista
    const por = (k: string, v: string) => env.DB.prepare("INSERT INTO estado_sync (chave, valor, em) VALUES (?1,?2,'x') ON CONFLICT(chave) DO UPDATE SET valor=?2").bind(k, v).run();
    await por("olist3:leitura", "ligado"); await por("olist3:varrido", new Date().toISOString()); await por("olist3:sumidos", JSON.stringify({ 11: { n: 10, desde: new Date().toISOString() }, 12: { n: 3, desde: new Date().toISOString() } }));
    await p.reload(); await p.waitForSelector("#rl-ol2-sumiu");
    expect(await p.textContent("#rl-ol2-sumiu")).toBe("1 item sumiu do Olist");
    expect(await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
    await p.screenshot({ path: "/tmp/olist2-sumiu-faixa.png" });
    await p.click("#rl-ol2-sumiu"); await p.waitForSelector(".rl-ol2-sum");
    expect(await p.textContent(".rl-ol2-sum")).toContain(s1); expect(await p.textContent(".rl-ol2-sum")).toContain("37 un.");
    await p.screenshot({ path: "/tmp/olist2-sumiu.png" });
    await p.click("#rl-ol2-x");
    // pedido de teste pela faixa
    await p.click("#rl-mais"); await p.click("#rl-teste");
    await p.click("#rl-t-novo");
    await p.waitForSelector("[data-tdel]", { timeout: 10000 });
    await p.screenshot({ path: "/tmp/pedido-teste.png" });
    expect((await env.DB.prepare("SELECT COUNT(*) AS n FROM pedidos WHERE teste=1").first()).n).toBe(1);
    p.once("dialog", (d: any) => d.accept());
    await p.click("[data-tdel]");
    await expect.poll(async () => (await env.DB.prepare("SELECT COUNT(*) AS n FROM pedidos").first()).n).toBe(0);
    expect(erros).toEqual([]);
    await ctx.close();
  }, 60000);
});
