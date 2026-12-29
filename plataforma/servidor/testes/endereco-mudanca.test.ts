// Mudança de endereço (endereco.js): quem abre o endereço antigo chega ao novo na mesma página, com o carrinho, e nada estranho entra pelo "#".
// A loja é a de verdade (index.html e app.js deste repositório); o endereço novo passa pelo plataforma/endereco, como no ar.
import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest";
import { createRequire } from "node:module";
import { existsSync, readFileSync } from "node:fs";
import { extname, resolve } from "node:path";
import { atender } from "../../endereco/entrada";

const { chromium } = createRequire(import.meta.url)("playwright");
const RAIZ = resolve(__dirname, "../../.."), VELHO = "https://drgiga.github.io", NOVO = "https://drgigasuplementos.com.br", HOST = "drgigasuplementos.com.br";
const TIPO: Record<string, string> = { ".html": "text/html; charset=utf-8", ".js": "text/javascript", ".json": "application/json", ".css": "text/css", ".webp": "image/webp" };
const dados = JSON.parse(readFileSync(resolve(__dirname, "amostra/dados.json"), "utf8"));
/** O Pages: arquivo do repositório; página que não existe em arquivo devolve a loja com 404, como no ar. */
function pages(url: string): Response {
  const c = decodeURIComponent(new URL(url).pathname), f = c === "/dados.json" ? resolve(__dirname, "amostra/dados.json") : resolve(RAIZ, "." + (c === "/" ? "/index.html" : c));
  if (existsSync(f) && extname(f)) /* as páginas de produto e categoria são geradas do index.html na publicação */ return new Response(readFileSync(f), { headers: { "Content-Type": TIPO[extname(f)] ?? "application/octet-stream" } });
  return new Response(readFileSync(resolve(RAIZ, "index.html")), { status: extname(c) ? 404 : 200, headers: { "Content-Type": TIPO[".html"]! } });
}
let nav: any, ctx: any, p: any, visitas: string[], erros: string[];
beforeAll(async () => { nav = await chromium.launch(); });
afterAll(async () => { await nav?.close(); });
beforeEach(async () => {
  await ctx?.close(); visitas = []; erros = [];
  ctx = await nav.newContext({ viewport: { width: 390, height: 844 } }); p = await ctx.newPage();
  p.on("pageerror", (e: Error) => erros.push(e.message));
  p.on("request", (r: any) => { if (r.isNavigationRequest()) visitas.push(new URL(r.url()).host); });
  await ctx.route("**/*", async (rota: any) => {
    const u = new URL(rota.request().url()); let r: Response;
    if (u.host === "drgiga.github.io") r = pages(u.href);
    else if (u.host === HOST) r = await atender(new Request(u.href), { ORIGEM: VELHO, DOMINIO: HOST, ABERTO: "sim" }, (async (x: any) => pages(String(x))) as any);
    else return rota.abort();
    await rota.fulfill({ status: r.status, headers: Object.fromEntries(r.headers), body: Buffer.from(await r.arrayBuffer()) });
  });
});
const guardar = (o: Record<string, unknown>, onde = VELHO) => ctx.addInitScript(([h, g]: any) => { if (location.origin === h && !sessionStorage.getItem("semeado")) { sessionStorage.setItem("semeado", "1"); for (const k in g) localStorage.setItem(k, typeof g[k] === "string" ? g[k] : JSON.stringify(g[k])); } }, [onde, o]);
const guarda = (k: string) => p.evaluate((x: string) => localStorage.getItem(x), k);
const abrir = async (u: string) => { await p.goto(u, { waitUntil: "commit" }).catch(() => {}); await p.waitForURL((x: URL) => x.host === HOST); await p.waitForLoadState("load"); await p.waitForSelector("#drgiga-app *"); };
const linha = (id: number, qty = 2, flavor = "") => ({ key: `${id}|${flavor}`, productId: id, flavor, qty });
const pacote = (d: unknown) => "#mudanca=" + Buffer.from(JSON.stringify(d)).toString("base64url");
const A = dados.produtos.find((x: any) => x.at !== false && x.img && !x.v?.length).id;

describe("do endereço antigo para o novo", () => {
  it("leva carrinho, favoritos, cupom e indicação; nome, telefone e CEP ficam; muda uma vez só, sem ficar recarregando", async () => {
    const em = Date.now() - 1000;
    await guardar({ "drgiga-carrinho": [{ ...linha(A), preco: 1 }, linha(7, 1, "Maçã Verde")], "drgiga-carrinho-ts": String(em), "drgiga-favoritos": [A, 9], "drgiga-cupom": "PRIMEIRA10",
      "drgiga-indicacao": { code: "SAMUELNUTRI", at: em }, "drgiga-cliente": { name: "Maria", phone: "81999999999" }, "drgiga-cep": "54430050" });
    await abrir(`${VELHO}/ofertas/?utm=zap`);
    expect(p.url()).toBe(`${NOVO}/ofertas/?utm=zap`);
    expect(JSON.parse(await guarda("drgiga-carrinho"))).toEqual([linha(A), linha(7, 1, "Maçã Verde")]);
    expect([await guarda("drgiga-favoritos"), await guarda("drgiga-cupom"), JSON.parse(await guarda("drgiga-indicacao"))]).toEqual([`[${A},9]`, "PRIMEIRA10", { code: "SAMUELNUTRI", at: em }]);
    expect([await guarda("drgiga-cliente"), await guarda("drgiga-cep")]).toEqual([null, null]);
    await p.waitForTimeout(1500);
    expect(visitas).toEqual(["drgiga.github.io", HOST]); expect(erros).toEqual([]);
    // comprou no novo (carrinho vazio) e abriu de novo um link antigo: o carrinho velho não volta
    await p.evaluate(() => localStorage.setItem("drgiga-carrinho", "[]")); await abrir(VELHO + "/");
    expect(await guarda("drgiga-carrinho")).toBe("[]");
  });
  it("o que já está no novo não é trocado", async () => {
    await guardar({ "drgiga-carrinho": [linha(A)], "drgiga-favoritos": [A] }); await guardar({ "drgiga-carrinho": [linha(7, 3)], "drgiga-favoritos": [5] }, NOVO);
    await abrir(VELHO + "/");
    expect([JSON.parse(await guarda("drgiga-carrinho")), await guarda("drgiga-favoritos")]).toEqual([[linha(7, 3)], "[5]"]);
  });
  it("os links antigos com # chegam inteiros, com ou sem carrinho", async () => {
    await abrir(VELHO + "/#ofertas"); expect(p.url()).toBe(NOVO + "/ofertas/");
    await guardar({ "drgiga-carrinho": [linha(A)] });
    for (const h of ["#lista-QUJDKjE_-", "#pagamento-ok-DG1"]) {
      await p.goto("about:blank"); const visto: string[] = [];
      const ver = (f: any) => { if (f === p.mainFrame() && f.url().startsWith(NOVO)) visto.push(f.url()); }; p.on("framenavigated", ver);
      await abrir(VELHO + "/" + h); p.off("framenavigated", ver);
      expect(visto.some((u) => u === NOVO + "/" + h), visto.join(" ")).toBe(true); expect(await p.evaluate(() => location.hash)).not.toContain("mudanca");
    }
  });
  it("pedido que ainda não chegou ao painel: fica no antigo até a loja enviar, e muda na visita seguinte; cópia vencida não segura", async () => {
    const fila = "drgiga:pedidos-a-enviar", copia = (em: number) => [{ id: "1:81999999999", em, dados: { ref: "1", phone: "81999999999" } }]; let enviados = 0, fora = true;
    await ctx.route("**/api/pedido/site", (r: any) => (fora ? r.abort() : (enviados++, r.fulfill({ status: 200, headers: { "Access-Control-Allow-Origin": "*" }, json: { ok: true } }))));
    await guardar({ [fila]: copia(Date.now() - 3600_000), "drgiga-carrinho": [linha(A)] });
    await p.goto(VELHO + "/"); await p.waitForSelector("#drgiga-app *"); await p.waitForTimeout(800);
    expect(new URL(p.url()).host).toBe("drgiga.github.io"); expect(await guarda(fila)).not.toBe(null);
    fora = false; await p.reload(); await p.waitForFunction((k: string) => !localStorage.getItem(k), fila); expect(enviados).toBe(1); expect(new URL(p.url()).host).toBe("drgiga.github.io");
    await abrir(VELHO + "/"); expect(JSON.parse(await guarda("drgiga-carrinho"))).toEqual([linha(A)]); expect(await guarda(fila)).toBe(null);
    await p.evaluate(() => localStorage.clear()); await p.goto(VELHO + "/manutencao.js"); await p.evaluate(([k, v]: any) => localStorage.setItem(k, v), [fila, JSON.stringify(copia(Date.now() - 25 * 3600_000))]);
    await abrir(VELHO + "/"); expect(p.url()).toBe(NOVO + "/"); expect(erros).toEqual([]);
  });
  it("aparelho sem nada guardado: endereço limpo", async () => { await abrir(`${VELHO}/ofertas/?a=1&b=2`); expect(p.url()).toBe(`${NOVO}/ofertas/?a=1&b=2`); expect(await guarda("drgiga-mudou")).toBe(null); });
});

describe("no endereço novo, o que vem no # é conferido", () => {
  it("só entra produto, sabor e quantidade válidos; código estranho e data velha ou futura não", async () => {
    await abrir(NOVO + "/" + pacote({ i: [[A, "", 2, 1], [A, "", 5], [-1, "", 1], [3, "", 100], [3, "", 1.5], ["4", "", 1], [5, "x".repeat(81), 1], { productId: 6 }], f: ["a", 0, A],
      c: "<b>", p: ["COD", Date.now() + 9e6], a: ["AMIGO22", 5], extra: "x" }));
    expect(p.url()).toBe(NOVO + "/");
    expect(JSON.parse(await guarda("drgiga-carrinho"))).toEqual([linha(A)]); expect(await guarda("drgiga-favoritos")).toBe(`[${A}]`);
    for (const k of ["drgiga-cupom", "drgiga-indicacao", "drgiga-amigo"]) expect(await guarda(k), k).toBe(null);
  });
  it("lista enorme para em 40; pacote estragado ou grande demais abre a loja normal", async () => {
    await abrir(NOVO + "/" + pacote({ i: Array.from({ length: 90 }, (_, i) => [i + 1, "", 1]) })); expect(JSON.parse(await guarda("drgiga-carrinho")).length).toBe(40);
    await p.evaluate(() => localStorage.clear()); await p.goto("about:blank");
    for (const h of ["#mudanca=%%%", "#mudanca=", "#mudanca=" + "A".repeat(12001), pacote(null), pacote([1])]) {
      await abrir(NOVO + "/" + h); expect(p.url()).toBe(NOVO + "/"); expect(await guarda("drgiga-carrinho")).toBe("[]"); await p.evaluate(() => localStorage.clear()); await p.goto("about:blank");
    }
    expect(erros).toEqual([]);
  });
});

it("todas as peças falam do mesmo endereço", () => {
  const t = (f: string) => readFileSync(resolve(RAIZ, f), "utf8"), srv = t("plataforma/servidor/wrangler.toml");
  const site = srv.match(/^SITE_URL = "([^"]+)"/m)![1]!, painel = t("plataforma/servidor/publico/painel/real.js");
  expect(t("index.html")).toContain(`<link rel="canonical" href="${site}/">`); expect(t("index.html")).toContain(`<meta name="loja-endereco" content="${site}"`);
  expect(t("_ferramentas/gerar-paginas.mjs")).toContain(`const SITE = "${site}"`); expect(painel).toContain(`const LINK = "${site}/"`);
  expect(srv.match(/^ALLOWED_ORIGINS = "([^"]+)"/m)![1]!.split(",")).toEqual(expect.arrayContaining([site, "https://drgiga.github.io"]));
  expect(srv).toMatch(/^SITE_ARQUIVOS = "https:\/\/drgiga\.github\.io"/m); expect(t("plataforma/endereco/wrangler.toml")).toMatch(/^ABERTO = "sim"/m);
});
