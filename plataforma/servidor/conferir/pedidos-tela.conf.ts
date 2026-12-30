// Abre o PAINEL DE VERDADE com a lista real de pedidos e conta o que cada filtro mostra. O registro é público: só CONTAGENS.
import { it } from "vitest";
import { createRequire } from "node:module";
import { readFileSync, existsSync, writeFileSync } from "node:fs";
import { resolve } from "node:path";
import { ambiente } from "../testes/ambiente";
import worker from "../src/index";
const LISTA = process.env.LISTA!, PUB = resolve(__dirname, "../publico"), BASE = "https://painel.teste", { chromium } = createRequire(import.meta.url)("playwright");
const L: string[] = [], diz = (...x: unknown[]) => { L.push(x.map((v) => (typeof v === "string" ? v : JSON.stringify(v))).join(" ")); writeFileSync(LISTA + ".txt", L.join("\n") + "\n"); };
const limpa = (e: unknown) => String(e).replace(/["'`][^"'`]*["'`]/g, "'…'").replace(/\d{4,}/g, "#").slice(0, 160);
it("filtros da tela de Pedidos", async () => {
  const { env } = await ambiente({ SETUP_TOKEN: "codigo-de-instalacao-teste", OLIST_TOKEN: "x" }), J = { "Content-Type": "application/json", Origin: BASE }, lista = readFileSync(LISTA);
  await worker.fetch(new Request(BASE + "/api/admin/instalar", { method: "POST", headers: J, body: JSON.stringify({ setup: "codigo-de-instalacao-teste", nome: "Dono", email: "dono@exemplo.com", senha: "Senha-forte-123" }) }), env);
  const e = await worker.fetch(new Request(BASE + "/api/admin/entrar", { method: "POST", headers: J, body: JSON.stringify({ email: "dono@exemplo.com", senha: "Senha-forte-123" }) }), env), cookie = e.headers.get("set-cookie")!.split(";")[0];
  const nav = await chromium.launch();
  for (const [nome, width, height] of [["celular", 390, 844], ["computador", 1440, 900]] as const) {
    const ctx = await nav.newContext({ viewport: { width, height } }), p = await ctx.newPage();
    p.on("pageerror", (x: any) => diz(nome, "ERRO na página:", limpa(x)));
    await ctx.addCookies([{ name: cookie.split("=")[0], value: cookie.slice(cookie.indexOf("=") + 1), url: BASE }]);
    await ctx.route("**/*", async (rt: any) => {
      const q = rt.request(), u = new URL(q.url());
      if (u.origin !== BASE) return rt.fulfill({ status: 404, body: "" });
      if (u.pathname.startsWith("/painel/")) { const f = resolve(PUB, "." + (u.pathname.endsWith("/") ? u.pathname + "index.html" : u.pathname)); return existsSync(f) ? rt.fulfill({ status: 200, body: readFileSync(f), contentType: f.endsWith(".js") ? "application/javascript" : f.endsWith(".html") ? "text/html" : undefined }) : rt.fulfill({ status: 404, body: "" }); }
      if (u.pathname === "/api/admin/pedidos" && u.searchParams.get("completo") === "1") return rt.fulfill({ status: 200, contentType: "application/json", body: lista });
      const r = await worker.fetch(new Request(q.url(), { method: q.method(), headers: { ...q.headers(), Cookie: cookie }, body: q.postData() ?? undefined }), env);
      await rt.fulfill({ status: r.status, headers: Object.fromEntries(r.headers), body: Buffer.from(await r.arrayBuffer()) });
    });
    await p.goto(BASE + "/painel/"); await p.waitForTimeout(6000);
    const conta = async (t: string) => diz(nome, t + ":", await p.evaluate(() => { const S = (window as any).__painel?.S, d = document; return { site: S?.pedidos?.length, olist: S?.pedOl?.length, filtro: S?.ofil, pilula: S?.ppl || "", origem: S?.oor || "", busca: S?.pq ? 1 : 0, cartoes: d.querySelectorAll(".nv-c").length, visiveis: [...d.querySelectorAll(".nv-c")].filter((x: any) => x.offsetHeight > 0).length, etapas: [...d.querySelectorAll(".nv-et b.n, .nv-col h2 > span")].map((x) => x.textContent!.trim()) }; }));
    await p.evaluate(() => { location.hash = "#pedidos"; }); await p.waitForTimeout(800); await conta("Pedidos ao abrir");
    for (const k of ["0", "1", "2", "f", "5", "todos", "ts"]) { await p.evaluate((k: string) => { const b = document.createElement("button"); b.dataset.ofil = k; document.body.appendChild(b); b.click(); b.remove(); }, k); await p.waitForTimeout(400); await conta("filtro " + k); }
    await p.evaluate(() => { location.hash = "#inicio"; }); await p.waitForTimeout(500);
    const ini = await p.evaluate(() => [...document.querySelectorAll("[data-ini]")].map((x: any) => x.dataset.ini)); diz(nome, "atalhos do Início:", ini);
    for (const k of ini) { await p.evaluate(() => { location.hash = "#inicio"; }); await p.waitForTimeout(300); await p.evaluate((k: string) => (document.querySelector(`[data-ini="${k}"]`) as any)?.click(), k); await p.waitForTimeout(400); await conta("do Início, " + k); await p.evaluate(() => { const b = document.createElement("button"); b.dataset.ofil = "f"; document.body.appendChild(b); b.click(); b.remove(); }); await p.waitForTimeout(300); await conta("  e depois Concluídos"); }
    await ctx.close();
  }
  await nav.close();
}, 120_000);
