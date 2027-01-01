// Menu novo (01/01): Loja abre em Produtos, tela Loja vira Aparência e submenu em barra. Celular e computador. Rode antes: ./montar-painel.sh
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
}, 60_000);
afterAll(async () => { await nav?.close(); await fim?.(); });

describe.skipIf(!existsSync(resolve(PUB, "painel/index.html")))("menu novo na tela", () => {
  let cookie = ""; const erros: string[] = [];
  async function abrir(tam = { width: 390, height: 844 }) {
    const p = await (await nav.newContext({ viewport: tam, deviceScaleFactor: FOTOS ? 2 : 1 })).newPage();
    p.setDefaultTimeout(15000); p.on("pageerror", (e: any) => erros.push(String(e)));
    await p.route("**/*", async (rt: any) => {
      const q = rt.request(), u = new URL(q.url()); if (u.origin !== BASE) return rt.fulfill({ status: 404, body: "" });
      if (u.pathname.startsWith("/painel/")) { const f = resolve(PUB, "." + (u.pathname.endsWith("/") ? u.pathname + "index.html" : u.pathname)); return existsSync(f) ? rt.fulfill({ body: readFileSync(f), contentType: f.endsWith(".js") ? "application/javascript" : f.endsWith(".html") ? "text/html; charset=utf-8" : "application/octet-stream" }) : rt.fulfill({ status: 404, body: "" }); }
      const s = await worker.fetch(new Request(q.url(), { method: q.method(), headers: { ...q.headers(), Cookie: cookie }, body: q.postData() ?? undefined }), env), corpo = Buffer.from(await s.arrayBuffer());
      await rt.fulfill({ status: s.status, headers: Object.fromEntries(s.headers), body: corpo });
    });
    await p.goto(BASE + "/painel/#pedidos"); await p.waitForSelector(".nv-et, .nv-col"); await p.waitForFunction(() => (window as any).__painel?.S.pedidos.every((x: any) => x.real));
    return p;
  }
  beforeAll(async () => {
    const r = await worker.fetch(new Request(BASE + "/api/admin/entrar", { method: "POST", headers: J, body: JSON.stringify({ email: "d@exemplo.com", senha: "Senha-forte-123" }) }), env); cookie = r.headers.get("Set-Cookie")!.split(";")[0];
  });
  const nomes = (p: any, c: string) => p.evaluate((c: string) => [...document.querySelectorAll(c)].map((b: any) => b.textContent.trim()), c);
  const titulo = (p: any, t: string) => p.waitForFunction((t: string) => document.querySelector("#main h1")?.textContent?.trim() === t, t);

  it("celular: Loja abre na lista de produtos, mesmo depois de ver o estoque", async () => {
    const p = await abrir();
    expect(await nomes(p, "#bot button span:not(.cnt), #bot [data-go]")).toContain("Loja");
    await p.click('#bot button:has-text("Loja")'); await titulo(p, "Produtos");
    expect(await nomes(p, ".ptm .ptile")).toEqual(["Produtos", "Cupons", "Aparência", "Compartilhar", "Configurar"]);
    expect((await nomes(p, ".sg2 button")).slice(0, 2)).toEqual(["Lista", "Estoque"]);
    expect(await p.locator("#main .ptiles").count()).toBe(1); // só o menu fica em quadrados
    expect(await p.textContent("#bot .on")).toContain("Loja"); expect(await p.textContent(".sg2 .on")).toBe("Lista");
    await p.click(".sg2 [data-pview=estoque]"); await p.waitForFunction(() => document.querySelector(".sg2 .on")?.textContent === "Estoque");
    await p.click('#bot [data-go="pedidos"]'); await p.click('#bot button:has-text("Loja")'); await titulo(p, "Produtos"); expect(await p.textContent(".sg2 .on")).toBe("Lista");
    for (const k of ["vitrine", "compartilhar", "mais", "vendas"]) { await p.click(`.ptm [data-go="${k}"]`); await p.waitForTimeout(300); expect(await p.textContent("#bot .on"), k).toContain("Loja"); expect(await p.locator(".ptm .on").count(), k).toBe(1); }
  }, 60_000);

  it("celular: Aparência edita a loja e Compartilhar usa a mesma barra, sem passar da tela", async () => {
    const p = await abrir({ width: 360, height: 780 }); await p.click('#bot button:has-text("Loja")');
    await p.click('.ptm [data-go="vitrine"]'); await titulo(p, "Aparência"); expect(await p.locator("[data-ljsel]").count()).toBeGreaterThan(3);
    await p.click('.ptm [data-go="compartilhar"]'); await p.waitForSelector(".shh .sg2"); expect(await nomes(p, ".sg2 button")).toEqual(["Toda loja", "Itens", "Ofertas", "Categorias", "Kits"]);
    const m = await p.evaluate(() => { const e = document.querySelector(".sg2")!; return [e.scrollWidth - e.clientWidth, document.documentElement.scrollWidth - innerWidth]; }); expect(m[0]).toBeLessThanOrEqual(1); expect(m[1]).toBeLessThanOrEqual(0);
    await p.click('.sg2 button:has-text("Itens")'); await p.waitForSelector("[data-shpick]"); expect(await p.textContent(".shsub h1")).toBe("Produtos e kits");
  }, 60_000);

  it("computador: Produtos e Aparência no menu, nada sai", async () => {
    const p = await abrir({ width: 1366, height: 768 });
    expect(await p.evaluate(() => [...document.querySelectorAll("#side [data-go]")].map((b: any) => b.dataset.go + ":" + b.querySelector(".sdn").textContent))).toEqual(["inicio:Início", "crm:CRM", "pedidos:Pedidos", "receber:Financeiro", "clientes:Clientes", "parceiros:Parceiros", "clube:Clube", "avaliacoes:Avaliações", "relatorios:Relatórios", "produtos:Produtos", "vendas:Cupons", "vitrine:Aparência", "compartilhar:Compartilhar", "mais:Configurar"]);
    await p.click('#side [data-go="produtos"]'); await titulo(p, "Produtos"); expect(await p.textContent("#side .on")).toContain("Produtos"); expect((await p.locator(".sg2").boundingBox()).width).toBeLessThan(500);
    await p.click('#side [data-go="vitrine"]'); await titulo(p, "Aparência"); expect(await p.textContent("#side .on")).toContain("Aparência"); expect(erros).toEqual([]);
  }, 60_000);
});
