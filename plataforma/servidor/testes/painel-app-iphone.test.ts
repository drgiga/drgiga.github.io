// Dois defeitos que o Fernando gravou no app do painel no iPhone (25/12):
// 1) ao descer a lista, a barra de baixo e a faixa Publicar subiam junto (o iPhone passa a tratar position:fixed como preso à página);
// 2) ao recarregar, a tela de exemplo aparecia como se fosse a loja dele. Rode antes: ./montar-painel.sh
import { describe, it, expect, beforeAll, afterAll } from "vitest";
import { createRequire } from "node:module";
import { readFileSync, existsSync } from "node:fs";
import { resolve } from "node:path";

const { chromium } = createRequire(import.meta.url)("playwright");
const PUB = resolve(__dirname, "../publico"), BASE = "https://drgiga-plataforma.teste";
const DADOS = JSON.parse(readFileSync(resolve(__dirname, "./amostra/dados.json"), "utf8"));
const pronto = existsSync(resolve(PUB, "painel/index.html"));
const PRODUTOS = Array.from({ length: 40 }, (_, i) => ({ id: i + 1, sku: "REAL" + i, nome: "Produto real " + i, marca: "Marca", ativo: true, estoque: 5, precoCentavos: 1000, preco: 1000, variacoes: [], fotos: [], categorias: [] }));
let nav: any;

/** Abre o painel; `resposta` decide produtos e login (devolver undefined = resposta comum). */
async function abrir(resposta: (rota: string) => Promise<{ status?: number; json: any } | undefined> | undefined, tela = "produtos", largura = 390) {
  const ctx = await nav.newContext({ viewport: { width: largura, height: 844 }, hasTouch: largura < 800 }), p = await ctx.newPage(), erros: string[] = [];
  p.on("pageerror", (e: any) => erros.push(String(e)));
  await ctx.route("**/*", async (r: any) => {
    const u = new URL(r.request().url()), j = (x: any, status = 200) => r.fulfill({ status, contentType: "application/json", body: JSON.stringify(x) }).catch(() => {});
    if (u.origin !== BASE) return r.abort();
    const dada = await resposta(u.pathname); if (dada) return j(dada.json, dada.status);
    if (u.pathname === "/api/admin/eu") return j({ nome: "Fernando", email: "dono@exemplo.com", papel: "dono" });
    if (u.pathname === "/api/admin/config") return j({ config: DADOS.config, publicar: true });
    if (u.pathname === "/api/admin/produtos") return j({ itens: PRODUTOS, categorias: [] });
    if (u.pathname === "/api/admin/pedidos") return j({ itens: [], situacoes: {}, agora: new Date().toISOString() });
    if (u.pathname.startsWith("/api/")) return j({ itens: [] });
    const f = resolve(PUB, "." + (u.pathname.endsWith("/") ? u.pathname + "index.html" : u.pathname));
    return existsSync(f) ? r.fulfill({ path: f }) : r.fulfill({ status: 404, body: "" });
  });
  await p.goto(BASE + "/painel/#" + tela);
  return { p, erros, ctx };
}
const aberto = (p: any) => p.waitForSelector("#rl-faixa");
/** O que a pessoa vê de verdade (texto escondido pela capa não conta). */
const visto = (p: any) => p.evaluate(() => document.body.innerText as string);

beforeAll(async () => { if (pronto) nav = await chromium.launch(); });
afterAll(async () => { await nav?.close(); });

describe.skipIf(!pronto)("painel no app do iPhone", () => {
  it("barra de baixo e faixa Publicar ficam no rodapé mesmo quando o iPhone solta o position:fixed", async () => {
    const { p, erros, ctx } = await abrir(() => undefined); await aberto(p);
    await p.evaluate(() => { const P = (window as any).__painel; P.S.pend.push("Teste"); P.render(); });
    await p.addStyleTag({ content: "nav.bot,.pub{position:absolute!important}" }); // imita o defeito: fixo vira preso à página
    const fim = () => p.evaluate(() => [Math.round(document.querySelector("nav.bot")!.getBoundingClientRect().bottom), Math.round(document.querySelector("#pub")!.getBoundingClientRect().bottom)]);
    const antes = await fim(); expect(antes[0]).toBe(844);
    for (const aba of ["produtos", "estoque"]) {
      await p.click(`[data-pview=${aba}]`); await p.mouse.move(195, 500); await p.mouse.wheel(0, 700); await p.waitForTimeout(300);
      expect(await p.evaluate(() => [document.querySelector("#rol")!.scrollTop > 400, scrollY]), aba).toEqual([true, 0]);
      expect(await fim(), aba).toEqual(antes);
      await p.evaluate(() => { document.querySelector("#rol")!.scrollTop = 0; });
    }
    expect(erros).toEqual([]); await ctx.close();
  }, 40_000);

  it("no fim de cada tela, o último item fica inteiro acima da barra de baixo, com e sem a faixa Publicar", async () => {
    const { p, erros, ctx } = await abrir(async (r) => (r.startsWith("/api/admin/clube") ? { status: 500, json: { erro: "Sem o Clube neste teste." } } : undefined)); await aberto(p);
    const cobertos: string[] = [];
    for (const faixa of [false, true]) for (const t of ["inicio", "pedidos", "receber", "clientes", "parceiros", "clube", "relatorios", "vitrine", "vendas", "produtos", "compartilhar", "mais", "temas"]) {
      await p.evaluate(([t, f]: any) => { const P = (window as any).__painel; P.S.pend = f ? ["Teste"] : []; P.go(t); }, [t, faixa]); await p.waitForTimeout(250);
      const r = await p.evaluate(() => {
        const rol = document.querySelector("#rol")!; rol.scrollTop = 1e6;
        const barra = [...document.querySelectorAll("nav.bot,#pub>div")].map((e) => e.getBoundingClientRect()).filter((b) => b.height).map((b) => b.top);
        const itens = [...document.querySelectorAll("#main *")].filter((e: any) => { for (let a = e; a && a.id !== "main"; a = a.parentElement) if (/fixed|sticky/.test(getComputedStyle(a).position)) return false; return e.children.length === 0 && e.getBoundingClientRect().height > 0; });
        return { fim: Math.max(...itens.map((e) => e.getBoundingClientRect().bottom)), barra: Math.min(...barra) };
      });
      if (r.fim > r.barra) cobertos.push(`${t}${faixa ? " com faixa" : ""}: ${Math.round(r.fim)} > ${Math.round(r.barra)}`);
    }
    expect(cobertos).toEqual([]); expect(erros).toEqual([]); await ctx.close();
  }, 60_000);

  it("abrir e fechar uma janela devolve a lista ao mesmo ponto, no celular e no computador; trocar de tela volta ao topo", async () => {
    for (const w of [390, 1366]) {
      const { p, erros, ctx } = await abrir(() => undefined, "produtos", w); await aberto(p);
      const y = () => p.evaluate(() => document.querySelector("#rol")!.scrollTop + scrollY);
      await p.click("[data-pview=produtos]"); await p.mouse.move(w / 2, 500); await p.mouse.wheel(0, 600); await p.waitForTimeout(300);
      const y0 = await y(); expect(y0).toBeGreaterThan(300);
      await p.evaluate(() => (window as any).__painel.sheet("Teste", "<p>oi</p>")); await p.waitForTimeout(100);
      await p.evaluate(() => (window as any).__painel.closeSheet()); await p.waitForTimeout(400);
      expect(await y(), String(w)).toBe(y0);
      await p.evaluate(() => (window as any).__painel.go("clientes")); await p.waitForTimeout(200); expect(await y()).toBe(0);
      expect(erros).toEqual([]); await ctx.close();
    }
  }, 40_000);

  it("voltar pelo gesto devolve a lista ao ponto em que estava; ir por um botão abre no topo; nada anda para o lado", async () => {
    const { p, erros, ctx } = await abrir(() => undefined); await aberto(p);
    const y = () => p.evaluate(() => Math.round(document.querySelector("#rol")!.scrollTop)), ir = (t: string) => p.evaluate((t: string) => (window as any).__painel.go(t), t);
    const lado = () => p.evaluate(() => { const r = document.querySelector("#rol")!; return r.scrollWidth - r.clientWidth; });
    const rola = async (n: number) => { await p.evaluate((n: number) => { document.querySelector("#rol")!.scrollTop = n; }, n); await p.waitForTimeout(80); };
    await rola(1500); expect(await y()).toBe(1500);
    await ir("vitrine"); expect(await lado()).toBe(0); await p.waitForTimeout(300); expect(await y()).toBe(0); await rola(250);
    await p.goBack(); await p.waitForTimeout(300); expect(await p.textContent("#main h1")).toBe("Produtos"); expect(await y()).toBe(1500);
    await p.goForward(); await p.waitForTimeout(300); expect(await y()).toBe(250);
    await ir("produtos"); await p.waitForTimeout(300); expect(await y()).toBe(0); // botão do menu: sempre no topo
    expect(erros).toEqual([]); await ctx.close();
  }, 40_000);

  it("uma tela com erro ao desenhar não prende o painel na capa", async () => {
    const { p, ctx } = await abrir(async (r) => (r.startsWith("/api/admin/clube") ? { json: {} } : undefined), "clube");
    await aberto(p); expect(await p.locator("#rl-abrindo").count()).toBe(0); expect(await visto(p)).toContain("Esta tela não abriu");
    await p.click("nav.bot button:last-child"); await p.waitForTimeout(300); expect(await visto(p)).toContain("Com variações"); await ctx.close();
  }, 40_000);

  it("enquanto os dados não chegam, mostra só a capa: nenhum produto, aviso ou número de exemplo", async () => {
    let soltar = () => {}; const preso = new Promise<void>((ok) => { soltar = ok; });
    const { p, erros, ctx } = await abrir(async (r) => { if (r === "/api/admin/produtos") await preso; return undefined; });
    await p.waitForTimeout(700); expect((await visto(p)).trim()).toBe("Abrindo o painel...");
    soltar(); await p.waitForSelector("#rl-abrindo", { state: "detached" });
    const t = await visto(p); expect(t).toContain("Produto real 0"); expect(t).not.toContain("Prévia para aprovação");
    expect(await p.locator("nav.bot").isVisible()).toBe(true); expect(erros).toEqual([]); await ctx.close();
  }, 40_000);

  it("produtos que não carregam: diz o que houve e oferece tentar de novo, sem exemplo no lugar", async () => {
    let cair = true;
    const { p, ctx } = await abrir(async (r) => (cair && r === "/api/admin/produtos" ? { status: 500, json: { erro: "Banco fora do ar." } } : undefined));
    await p.waitForSelector("#rl-abrindo.parou"); expect(await visto(p)).toContain("Banco fora do ar."); expect(await visto(p)).not.toContain("Com variações");
    cair = false; await p.click("#rl-abrindo button"); await aberto(p); expect(await visto(p)).toContain("Produto real 0"); await ctx.close();
  }, 40_000);

  it("real.js que não chega: avisa na hora, nunca o exemplo", async () => {
    const { p, ctx } = await abrir(async (r) => (r === "/painel/real.js" ? { status: 503, json: {} } : undefined));
    await p.waitForSelector("#rl-abrindo.parou"); expect(await visto(p)).toContain("O painel não carregou inteiro"); expect(await visto(p)).not.toContain("Com variações"); await ctx.close();
  }, 40_000);

  it("sem estar logado, a capa dá lugar à tela de entrar", async () => {
    const { p, ctx } = await abrir(async (r) => (r === "/api/admin/eu" ? { status: 401, json: { erro: "Entre" } } : undefined));
    await p.waitForSelector("#rl-login"); expect(await p.locator("#rl-abrindo").count()).toBe(0); expect(await p.locator("#rl-e").isVisible()).toBe(true); await ctx.close();
  }, 40_000);
});
