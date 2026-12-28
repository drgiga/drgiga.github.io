// Abertura do painel (28/12): os dados são pedidos todos juntos e as imagens ficam fora da página. Rode antes: ./montar-painel.sh
import { describe, it, expect, beforeAll, afterAll } from "vitest";
import { createRequire } from "node:module";
import { readFileSync, existsSync, statSync } from "node:fs";
import { resolve } from "node:path";

const { chromium } = createRequire(import.meta.url)("playwright");
const PUB = resolve(__dirname, "../publico"), BASE = "https://drgiga-plataforma.teste";
const DADOS = JSON.parse(readFileSync(resolve(__dirname, "./amostra/dados.json"), "utf8"));
const pronto = existsSync(resolve(PUB, "painel/index.html"));
let nav: any;
beforeAll(async () => { if (pronto) nav = await chromium.launch(); });
afterAll(async () => { await nav?.close(); });

/** `segura`: rotas que só respondem quando o teste soltar. */
async function abrir(o: { segura?: boolean; falha?: Record<string, number>; falhaUmaVez?: string } = {}) {
  const ctx = await nav.newContext({ viewport: { width: 390, height: 844 } }), p = await ctx.newPage(), pedidos: string[] = [], erros: string[] = [], perdidas: string[] = [];
  let soltar = () => {}; const espera = o.segura ? new Promise<void>((ok) => { soltar = ok; }) : Promise.resolve();
  p.on("pageerror", (e: any) => erros.push(String(e)));
  await ctx.route("**/*", async (r: any) => {
    const u = new URL(r.request().url()), j = (x: any, status = 200) => r.fulfill({ status, contentType: "application/json", body: JSON.stringify(x) }).catch(() => {});
    if (u.origin !== BASE) return r.abort();
    if (u.pathname.startsWith("/api/")) {
      pedidos.push(u.pathname); await espera;
      if (o.falhaUmaVez === u.pathname && pedidos.filter((x) => x === u.pathname).length === 1) return r.abort();
      if (o.falha?.[u.pathname]) return j({ erro: "Falhou no teste." }, o.falha[u.pathname]);
    }
    if (u.pathname === "/api/admin/eu") return j({ nome: "Fernando", email: "dono@exemplo.com", papel: "dono" });
    if (u.pathname === "/api/admin/estado") return j({ pedNotas: { 1001: "Nota " + pedidos.filter((x) => x === u.pathname).length } });
    if (u.pathname === "/api/admin/config") return j({ config: DADOS.config, publicar: true });
    if (u.pathname === "/api/admin/produtos") return j({ itens: [{ id: 1, sku: "REAL1", nome: "Produto real", marca: "Marca", ativo: true, estoque: 5, preco: 1000, variacoes: [], fotos: [] }], categorias: [] });
    if (u.pathname === "/api/admin/pedidos") return j({ itens: [], situacoes: {}, agora: new Date().toISOString() });
    if (u.pathname.startsWith("/api/")) return j({ itens: [] });
    const f = resolve(PUB, "." + (u.pathname.endsWith("/") ? u.pathname + "index.html" : u.pathname));
    if (!existsSync(f)) { perdidas.push(u.pathname); return r.fulfill({ status: 404, body: "" }); }
    return r.fulfill({ path: f });
  });
  await p.goto(BASE + "/painel/#produtos");
  return { p, ctx, pedidos, erros, perdidas, soltar };
}
const vezes = (l: string[], c: string) => l.filter((x) => x === "/api/admin/" + c).length;

describe.skipIf(!pronto)("abertura rápida do painel", () => {
  it("pede tudo junto, sem esperar uma resposta para fazer o próximo pedido, e uma vez só", async () => {
    const { p, ctx, pedidos, erros, soltar } = await abrir({ segura: true });
    const da = ["eu", "estado", "produtos", "pedidos", "recebimentos", "loja/manutencao", "config", "integracoes"];
    await expect.poll(() => da.filter((c) => !vezes(pedidos, c))).toEqual([]); // nada respondeu ainda
    expect(await p.locator("#rl-abrindo").count()).toBe(1);
    soltar(); await p.waitForSelector("#rl-abrindo", { state: "detached" });
    for (const c of ["eu", "produtos", "pedidos", "recebimentos", "config"]) expect(vezes(pedidos, c), c).toBe(1);
    await p.waitForSelector("#rl-faixa"); expect(vezes(pedidos, "estado")).toBe(2); // abertura + lista de clientes, que lê de novo
    expect(erros).toEqual([]); await ctx.close();
  }, 40_000);

  it("depois de aberto, reler busca do servidor de novo (nada velho da abertura)", async () => {
    const { p, ctx, pedidos } = await abrir(); await p.waitForSelector("#rl-faixa");
    const antes = [vezes(pedidos, "pedidos"), vezes(pedidos, "estado")];
    await p.evaluate(() => (window as any).__relerPedidos());
    expect([vezes(pedidos, "pedidos"), vezes(pedidos, "estado")]).toEqual([antes[0] + 1, antes[1] + 1]); await ctx.close();
  }, 40_000);

  it("sem login mostra a entrada; sem produtos avisa em vez de abrir com exemplo", async () => {
    const a = await abrir({ falha: { "/api/admin/eu": 401, "/api/admin/produtos": 401 } }); await a.p.waitForSelector("#rl-login");
    expect(a.erros).toEqual([]); await a.ctx.close();
    const b = await abrir({ falha: { "/api/admin/produtos": 500 } }); await b.p.waitForSelector("#rl-abrindo.parou");
    expect(await b.p.innerText("#rl-abrindo")).toContain("Não consegui carregar os produtos"); await b.ctx.close();
  }, 40_000);

  it("anotações que falharam na abertura são pedidas de novo para a lista de pedidos", async () => {
    const { p, ctx, pedidos, erros } = await abrir({ falhaUmaVez: "/api/admin/estado" }); await p.waitForSelector("#rl-faixa");
    expect(vezes(pedidos, "estado")).toBe(3); // a que falhou, a repetida na abertura e a da lista de clientes
    expect(erros).toEqual([]); await ctx.close();
  }, 40_000);

  it("se os pedidos não carregarem, nenhuma venda de exemplo aparece como real", async () => {
    const { p, ctx } = await abrir({ falha: { "/api/admin/pedidos": 500 } }); await p.waitForSelector("#rl-faixa");
    expect(await p.evaluate(() => { const { S } = (window as any).__painel; return [S.pedidos.length, S.pedOl.length]; })).toEqual([0, 0]); await ctx.close();
  }, 40_000);

  it("as imagens saem da página, existem todas e a página fica leve", async () => {
    const h = readFileSync(resolve(PUB, "painel/index.html"), "utf8"), img = [...new Set(h.match(/\/painel\/img\/[\w.]+/g) ?? [])];
    expect(img.length).toBeGreaterThan(15);
    for (const i of img) expect(existsSync(resolve(PUB, "." + i)), i).toBe(true);
    expect((h.match(/data:image\/\w+;base64,/g) ?? []).length).toBeLessThan(3); // só a logo
    expect(statSync(resolve(PUB, "painel/index.html")).size).toBeLessThan(1_000_000);
    const { p, ctx, perdidas, erros } = await abrir(); await p.waitForSelector("#rl-faixa");
    for (const t of ["inicio", "vitrine", "produtos", "temas"]) { await p.evaluate((x: string) => (window as any).__painel.go(x), t); await p.waitForTimeout(200); }
    expect(perdidas.filter((x) => x.startsWith("/painel/"))).toEqual([]); expect(erros).toEqual([]); await ctx.close();
  }, 40_000);
});
