// Gerenciar > Avise-me na tela do painel (27/12). Rode antes: ./montar-painel.sh
import { describe, it, expect, beforeAll, afterAll } from "vitest";
import { createRequire } from "node:module";
import { readFileSync, existsSync } from "node:fs";
import { resolve } from "node:path";
const { chromium } = createRequire(import.meta.url)("playwright");
const PUB = resolve(__dirname, "../publico"), BASE = "https://drgiga-plataforma.teste";
const DADOS = JSON.parse(readFileSync(resolve(__dirname, "./amostra/dados.json"), "utf8")), pronto = existsSync(resolve(PUB, "painel/index.html"));
let nav: any;
async function abrir(o: { largura?: number; caminho?: string; falha?: boolean; atraso?: number; emailLigado?: boolean } = {}) {
  const x = (id: number, c: any) => ({ id, produto_id: 1, rotulo: "Coco", nome: "Whey <b>X</b>", img: "c/1.webp", telefone: null, email: null, chegou_em: "2026-12-27T12:00:00Z", texto: "Oi! Whey & Coco voltou.", ...c });
  const s = { falha: !!o.falha, mandou: [] as any[], d: { ajuste: { ativo: true, lista: true, email: true, celular: true, texto: "{produto} voltou!" }, feitos: o.feitos, padrao: "Original {produto}", emailLigado: o.emailLigado !== false, total: 42, avisados: 3, compraram: 1,
    faltam: [x(1, { telefone: "81988887777" }), x(2, { email: "ana@b.com" })], esperando: Array.from({ length: 40 }, (_, i) => ({ produto_id: i, rotulo: i ? "" : "Morango", nome: "Produto " + i, img: null, n: 3, e: 1 })) } };
  const ctx = await nav.newContext({ viewport: { width: o.largura ?? 390, height: 844 }, serviceWorkers: "block" }), p = await ctx.newPage(), erros: string[] = [], saiu: string[] = [];
  p.on("pageerror", (e: any) => erros.push(String(e)));
  await ctx.route("**/*", async (r: any) => {
    const u = new URL(r.request().url()), m = r.request().method(), j = (v: any, status = 200) => r.fulfill({ status, contentType: "application/json", body: JSON.stringify(v) }).catch(() => {});
    if (u.hostname === "wa.me") { saiu.push(decodeURIComponent(u.href)); return r.fulfill({ status: 200, contentType: "text/html", body: "zap" }); }
    if (u.origin !== BASE) return r.abort();
    const c = u.pathname, b = m === "GET" ? null : JSON.parse(r.request().postData() || "{}");
    if (c.startsWith("/api/admin/avise") && !c.startsWith("/api/admin/avisos")) {
      if (b) s.mandou.push([m, c.slice(16), b]);
      if (o.atraso) await new Promise((k) => setTimeout(k, o.atraso));
      if (s.falha) return j({ erro: "Fora do ar" }, 500);
      if (m === "PUT") { Object.assign(s.d.ajuste, b); return j({ ajuste: s.d.ajuste }); }
      if (c.endsWith("/teste")) return j({ ok: true, para: "dono@exemplo.com" });
      if (m === "POST") { s.d.faltam = s.d.faltam.filter((f) => f.id !== b.id); return j({ ok: true }); }
      return j(s.d);
    }
    if (c === "/api/admin/eu") return j({ nome: "Fernando", email: "dono@exemplo.com", papel: "dono" });
    if (c === "/api/admin/config") return j({ config: DADOS.config, publicar: true });
    if (c === "/api/admin/produtos") return j({ itens: [], categorias: [] });
    if (c.startsWith("/api/")) return j({ itens: [] });
    const f = resolve(PUB, "." + (c.endsWith("/") ? c + "index.html" : c));
    return existsSync(f) ? r.fulfill({ path: f }) : r.fulfill({ status: 404, body: "" });
  });
  await p.goto(BASE + (o.caminho ?? "/painel/")); await p.waitForSelector("#rl-faixa");
  return { p, s, erros, saiu, ir: async () => { await p.evaluate(() => { const P = (window as any).__painel; P.S.pview = "produtos"; P.go("produtos"); }); await p.getByText("Avise-me", { exact: true }).first().click(); }, fim: () => ctx.close() };
}
beforeAll(async () => { if (pronto) nav = await chromium.launch(); });
afterAll(async () => { await nav?.close(); });

describe.skipIf(!pronto)("Avise-me no painel", () => {
  it.each([360, 390, 1280])("lista, contas e quem falta avisar, sem estourar a tela (%i)", async (largura) => {
    const { p, erros, ir, fim } = await abrir({ largura, atraso: 300 }); await ir(); await p.getByText("Voltou ao estoque: falta avisar").waitFor();
    const t = await p.locator("body").innerText(); for (const x of ["42", "(81) 98888-7777", "ana@b.com", "Whey <b>X</b>, Coco", "1 por e-mail, 2 só WhatsApp"]) expect(t).toContain(x);
    expect(await p.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBeLessThanOrEqual(0);
    await p.getByText("Produto 39").scrollIntoViewIfNeeded(); expect(await p.getByText("Produto 39").isVisible()).toBe(true); expect(erros).toEqual([]); await fim();
  });
  it("Avisar abre o WhatsApp na mesma aba e marca; o X pede confirmação antes de tirar", async () => {
    const { p, s, saiu, erros, ir, fim } = await abrir(); await ir(); const x = p.locator("[data-avmtirar='2']"); await x.click(); expect(s.mandou).toEqual([]); await x.click(); await expect.poll(() => s.mandou).toEqual([["POST", "/avisado", { id: 2, tirar: true }]]);
    await p.locator("[data-avmok='1']").click(); await expect.poll(() => saiu).toEqual(["https://wa.me/5581988887777?text=Oi! Whey & Coco voltou."]); await expect.poll(() => s.mandou.at(-1)).toEqual(["POST", "/avisado", { id: 1, tirar: false }]); expect(erros).toEqual([]); await fim();
  });
  it("já avisados: contato, produto, por onde foi e quando; mostra 5 e abre o resto", async () => {
    const em = "2026-12-30T12:05:00Z", f = (c: any) => ({ rotulo: "Chocolate", nome: "Whey <b>2W</b> 907g", img: null, email: null, telefone: null, canal: "email", em, ...c });
    const feitos = [f({ email: "ana@exemplo.com", telefone: "81911112222" }), f({ telefone: "81933334444", canal: "whatsapp" }), f({ email: "bia@exemplo.com", canal: "whatsapp" }), ...[1, 2, 3, 4].map((i) => f({ email: `c${i}@exemplo.com`, rotulo: "" }))];
    const { p, erros, ir, fim } = await abrir({ feitos }); await ir(); const c = p.locator(".card", { hasText: "Voltou ao estoque: já avisados" }).last(), t = await c.innerText();
    expect(t).toContain("ana@exemplo.com"); expect(t).toContain("E-mail automático"); expect(t).toContain("(81) 93333-4444"); expect(t).toContain("E-mail da loja"); expect(t).not.toContain("81911112222"); expect(t).toContain("Whey <b>2W</b> 907g, Chocolate");
    expect(await c.locator(".avr").count()).toBe(5); if (process.env.FOTO) await p.screenshot({ path: process.env.FOTO, fullPage: true });
    await c.getByText("Ver todos (7)").click(); expect(await p.locator(".card", { hasText: "Voltou ao estoque: já avisados" }).last().locator(".avr").count()).toBe(7);
    expect(await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true); expect(await p.locator("body").innerText()).not.toMatch(/chegou/i); expect(erros).toEqual([]); await fim();
    const v = await abrir({}); await v.ir(); expect(await v.p.getByText("já avisados").count()).toBe(0); await v.fim();
  });
  it("mandar teste: um envio por toque, diz para onde foi; sem e-mail ligado o botão não aparece", async () => {
    const { p, s, erros, ir, fim } = await abrir({}); await ir(); await p.click("[data-avmaj]"); await p.click("[data-avmtst]"); await p.getByText("Teste enviado para dono@exemplo.com").first().waitFor();
    expect(s.mandou.filter((x) => x[1] === "/teste")).toHaveLength(1); expect(await p.locator("[data-avmtst]").isEnabled()).toBe(true);
    if (process.env.FOTO) await p.screenshot({ path: process.env.FOTO }); expect(erros).toEqual([]); await fim();
    const b = await abrir({ emailLigado: false }); await b.ir(); await b.p.click("[data-avmaj]"); expect(await b.p.locator("[data-avmtst]").count()).toBe(0); await b.fim();
  });
  it("ajustes gravam na hora; sem domínio o e-mail fica travado e explicado", async () => {
    const { p, s, erros, ir, fim } = await abrir({ emailLigado: false }); await ir(); await p.click("[data-avmaj]"); expect(await p.locator("#layer").innerText()).toContain("Falta ligar o domínio"); expect(await p.locator("[data-avm=email]").isDisabled()).toBe(true); expect(await p.locator("[data-avm=zap]").isDisabled()).toBe(true);
    await p.locator("[data-avm=lista]").uncheck({ force: true }); await expect.poll(() => s.mandou.splice(0)).toEqual([["PUT", "", { lista: false }]]);
    await p.locator("[data-avm=ativo]").uncheck({ force: true }); await expect.poll(() => s.mandou).toEqual([["PUT", "", { ativo: false }]]); await p.click("[data-avmpad]"); expect(await p.inputValue("#avmT")).toBe("Original {produto}"); await p.click("[data-avmtx]"); await expect.poll(() => s.mandou.at(-1)).toEqual(["PUT", "", { texto: "Original {produto}" }]);
    await p.getByText("O Avise-me está desligado na loja.").waitFor(); expect(erros).toEqual([]); await fim();
  });
  it("sem resposta: avisa e tenta de novo; não recusa gravação em silêncio", async () => {
    const { p, s, erros, ir, fim } = await abrir({ falha: true }); await ir(); await p.getByText("Não consegui carregar").waitFor(); s.falha = false; await p.click("[data-avmrec]"); await p.getByText("Voltou ao estoque: falta avisar").waitFor();
    await p.click("[data-avmaj]"); s.falha = true; await p.locator("[data-avm=celular]").uncheck({ force: true }); await expect.poll(() => p.locator("[data-avm=celular]").isChecked()).toBe(true); await p.getByText("Fora do ar").first().waitFor(); expect(erros).toEqual([]); await fim();
  });
  it("tocar no aviso do celular abre a tela; o Início mostra quem falta avisar", async () => {
    const { p, erros, fim } = await abrir({ caminho: "/painel/?avise=1" }); await p.getByText("Voltou ao estoque: falta avisar").waitFor(); expect(p.url()).not.toContain("avise=1");
    await p.evaluate(() => (window as any).__painel.go("inicio")); await p.evaluate(() => { const g = (window as any).__painel; g.S.pview = "interessados"; g.go("produtos"); }); await p.getByText("Mais esperados").waitFor(); expect(erros).toEqual([]); await fim();
  });
});
