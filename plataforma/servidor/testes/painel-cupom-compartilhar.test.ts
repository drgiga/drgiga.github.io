// Compartilhar cupom com um toque (30/12). Rode antes: ./montar-painel.sh
import { describe, it, expect, beforeAll, afterAll } from "vitest";
import { createRequire } from "node:module";
import { readFileSync, existsSync } from "node:fs";
import { resolve } from "node:path";
const { chromium } = createRequire(import.meta.url)("playwright");
const PUB = resolve(__dirname, "../publico"), BASE = "https://drgiga-plataforma.teste", SITE = "https://drgigasuplementos.com.br/";
const DADOS = JSON.parse(readFileSync(resolve(__dirname, "./amostra/dados.json"), "utf8")), pronto = existsSync(resolve(PUB, "painel/index.html"));
const c = (codigo: string, x: any = {}) => ({ codigo, tipo: "percent", valor: 10, min: null, primeira: false, ativo: true, ...x });
const CUPONS = [c("PRIMEIRA10", { primeira: true }), c("VOLTA20", { tipo: "fixed", valor: 2000, min: 15000, validade: "2099-01-31" }), c("SAMUEL", { skus: ["A"], pagina: { nome: "Samuel", marca: "Byopure" } }), c("ANTIGOS", { skus: ["A"], pagina: { nome: "Antigos", marca: "Byopure", tipo: "cli" } }), c("VENCIDO", { validade: "2020-01-31" }), c("PARADO", { ativo: false })];
let nav: any;
async function abrir(largura = 390) {
  const ctx = await nav.newContext({ viewport: { width: largura, height: 844 }, serviceWorkers: "block", deviceScaleFactor: 2 }), p = await ctx.newPage(), erros: string[] = [];
  p.on("pageerror", (e: any) => erros.push(String(e)));
  await ctx.route("**/*", (r: any) => {
    const u = new URL(r.request().url()), j = (v: any) => r.fulfill({ contentType: "application/json", body: JSON.stringify(v) });
    if (u.origin !== BASE) return r.abort();
    if (u.pathname === "/api/admin/eu") return j({ nome: "Fernando", email: "dono@exemplo.com", papel: "dono" });
    if (u.pathname === "/api/admin/config") return j({ config: { ...DADOS.config, cupons: CUPONS }, publicar: true });
    if (u.pathname === "/api/admin/produtos") return j({ itens: [], categorias: [] });
    if (u.pathname.startsWith("/api/")) return j({ itens: [] });
    const f = resolve(PUB, "." + (u.pathname.endsWith("/") ? u.pathname + "index.html" : u.pathname));
    return existsSync(f) ? r.fulfill({ path: f }) : r.fulfill({ status: 404, body: "" });
  });
  await p.goto(BASE + "/painel/"); await p.waitForSelector("#rl-faixa"); await p.waitForFunction(() => (window as any).__painel.S.cupons.length === 6);
  await p.evaluate(() => (window as any).__painel.go("vendas"));
  const toca = async (cod: string) => { await p.getByRole("button", { name: "Compartilhar o cupom " + cod, exact: true }).click(); };
  return { p, erros, toca, zap: async () => new URL(await p.locator(".sheet a[data-app=wa]").getAttribute("href")).searchParams.get("text"), fim: () => ctx.close() };
}
beforeAll(async () => { if (pronto) nav = await chromium.launch(); });
afterAll(async () => { await nav?.close(); });

describe.skipIf(!pronto)("Compartilhar cupom", () => {
  it.each([360, 390, 1280])("mensagem com código, regra e link que aplica (%i)", async (largura) => {
    const { p, erros, toca, zap, fim } = await abrir(largura);
    expect(await p.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBeLessThanOrEqual(0);
    await p.waitForTimeout(500);
    expect(await p.evaluate(() => [...document.querySelectorAll(".tbl")].every((t) => t.scrollWidth <= t.parentElement!.clientWidth + 1))).toBe(true);
    if (process.env.FOTO) await p.screenshot({ path: `${process.env.FOTO}/lista-${largura}.png` });
    await toca("PRIMEIRA10"); let t = await zap();
    for (const x of ["*PRIMEIRA10*", "*10% de desconto*", "primeira compra", SITE + "?cupom=PRIMEIRA10"]) expect(t).toContain(x);
    if (process.env.FOTO) { await p.locator(".sheet details.edt summary").click(); await p.waitForTimeout(500); await p.screenshot({ path: `${process.env.FOTO}/abrir-${largura}.png` }); }
    await p.keyboard.press("Escape"); await p.locator(".sheet").waitFor({ state: "detached" });
    await toca("VOLTA20"); t = (await zap())!.replace(/\s/g, " "); for (const x of ["*R$ 20,00 de desconto*", "a partir de R$ 150,00.", "Válido até 31/01."]) expect(t).toContain(x);
    expect(erros).toEqual([]); await fim();
  });
  it("cupom de página manda o link da página; vencido, desligado e não publicado não são enviados", async () => {
    const { p, erros, toca, zap, fim } = await abrir(); const fecha = async () => { await p.keyboard.press("Escape"); await p.locator(".sheet").waitFor({ state: "detached" }); };
    await toca("SAMUEL"); expect(await zap()).toContain(SITE + "?nutri=SAMUEL"); await fecha(); await toca("ANTIGOS"); expect(await zap()).toContain(SITE + "?cliente=ANTIGOS"); await fecha();
    await toca("VENCIDO"); await p.getByText("Esse cupom venceu em 31/01").first().waitFor(); expect(await p.locator(".sheet").count()).toBe(0);
    expect(await p.getByRole("button", { name: "Compartilhar o cupom PARADO" }).count()).toBe(0);
    await p.evaluate(() => { const P = (window as any).__painel; P.S.cupons.push({ c: "NOVO5", tipo: "5% de desconto", regra: "Todos os clientes", on: true }); P.render(); });
    await toca("NOVO5"); await p.getByText("Publique primeiro").first().waitFor(); expect(await p.locator(".sheet").count()).toBe(0); expect(erros).toEqual([]); await fim();
  });
});
