// Faixa Publicar no celular (24/12, Fernando: mudou o letreiro no iPhone e o botão Publicar não apareceu; depois o texto antigo voltou).
// Causa: o editor só contava a mudança no "change", ao sair do campo. No Safari, se a tela é redesenhada com o campo aberto (o servidor
// respondeu nessa hora), esse aviso não vem. Aqui o "change" é bloqueado para imitar o Safari. Rode antes: ./montar-painel.sh
import { describe, it, expect, beforeAll, afterAll } from "vitest";
import { createRequire } from "node:module";
import { readFileSync, existsSync } from "node:fs";
import { resolve } from "node:path";

const { chromium } = createRequire(import.meta.url)("playwright");
const PUB = resolve(__dirname, "../publico"), BASE = "https://drgiga-plataforma.teste";
const DADOS = JSON.parse(readFileSync(resolve(__dirname, "./amostra/dados.json"), "utf8"));
const pronto = existsSync(resolve(PUB, "painel/index.html"));
let nav: any, p: any, erros: string[] = [], publicado: any = null, soltar: () => void = () => {};
const CAMPO = 'textarea[data-lj="cab.letreiro.msgs.0.t"]';
const tela = () => p.evaluate(() => ({ n: (window as any).__painel.S.pend.length, faixa: !document.querySelector("#pub")!.classList.contains("hide"), msg: (window as any).__painel.S.lj?.cab.letreiro.msgs[0].t }));

beforeAll(async () => {
  if (!pronto) return;
  const preso = new Promise<void>((ok) => { soltar = ok; });
  nav = await chromium.launch();
  const ctx = await nav.newContext({ viewport: { width: 390, height: 664 }, isMobile: true, hasTouch: true });
  p = await ctx.newPage(); p.setDefaultTimeout(15_000); p.on("pageerror", (e: any) => erros.push(String(e)));
  await p.addInitScript(() => addEventListener("change", (e) => { if ((window as any).__safari) e.stopImmediatePropagation(); }, true));
  await ctx.route("**/*", async (r: any) => {
    const u = new URL(r.request().url()), j = (x: any) => r.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify(x) });
    if (u.origin !== BASE) return r.abort();
    if (u.pathname === "/api/admin/config/publicar") { publicado = r.request().postDataJSON(); return j({ publicado: true, muda: true }); }
    if (u.pathname === "/api/admin/eu") return j({ nome: "Fernando", email: "dono@exemplo.com", papel: "dono" });
    if (u.pathname === "/api/admin/config") return j({ config: DADOS.config, publicar: true });
    if (u.pathname === "/api/admin/produtos") return j({ itens: [], categorias: [] });
    if (u.pathname === "/api/admin/pedidos") return j({ itens: [], situacoes: {}, agora: new Date().toISOString() });
    if (u.pathname === "/api/admin/clientes") { await preso; return j({ itens: [] }); } // a lista de clientes demora, como na loja
    if (u.pathname.startsWith("/api/")) return j({ itens: [] });
    const f = resolve(PUB, "." + (u.pathname.endsWith("/") ? u.pathname + "index.html" : u.pathname));
    return existsSync(f) ? r.fulfill({ path: f }) : r.fulfill({ status: 404, body: "" });
  });
}, 60_000);
afterAll(async () => { await nav?.close(); });

describe.skipIf(!pronto)("faixa Publicar no celular", () => {
  it("mudar o letreiro mostra a faixa na hora, sobrevive ao redesenho da tela e publica", async () => {
    await p.goto(BASE + "/painel/"); await p.waitForFunction(() => (window as any).__painel?.S.letreiro?.msgs?.length > 0 && (window as any).__painel.S.temOl !== undefined);
    await p.evaluate(() => (window as any).__painel.go("vitrine")); await p.locator('[data-ljsel="letreiro"]').first().evaluate((e: any) => e.click());
    expect(await tela()).toMatchObject({ n: 0, faixa: false });
    await p.evaluate(() => { (window as any).__safari = true; });
    await p.locator(CAMPO).click(); await p.locator(CAMPO).fill("LETREIRO NOVO"); await p.keyboard.type(" DE TESTE");
    expect(await tela()).toEqual({ n: 1, faixa: true, msg: "LETREIRO NOVO DE TESTE" }); // uma mudança, não uma por letra
    soltar(); await p.waitForTimeout(600); // o servidor responde e a tela é redesenhada com o campo aberto
    expect(await p.locator(CAMPO).inputValue()).toBe("LETREIRO NOVO DE TESTE");
    expect(await tela()).toMatchObject({ n: 1, faixa: true });
    const f = await p.locator("#pubGo").boundingBox(), menu = await p.locator("nav.bot").boundingBox();
    expect(f.y + f.height).toBeLessThanOrEqual(menu.y + 1); // inteira, acima da barra de baixo
    await p.locator("#pubGo").click(); await p.waitForTimeout(500);
    expect(publicado.config.letreiroTopo.mensagens[0]).toBe("LETREIRO NOVO DE TESTE");
    expect(Object.keys(publicado.config)).toEqual(["letreiroTopo"]);
    expect(erros).toEqual([]);
  }, 60_000);

  it("fora desse caso, sair do campo não conta a mudança duas vezes, e Desfazer volta o texto", async () => {
    await p.evaluate(() => { (window as any).__safari = false; });
    if (!(await p.locator(CAMPO).count())) await p.locator('[data-ljsel="letreiro"]').first().evaluate((e: any) => e.click());
    const antes = (await tela()).msg ?? (await p.locator(CAMPO).inputValue());
    await p.locator(CAMPO).click(); await p.locator(CAMPO).fill("OUTRO TEXTO"); await p.locator(CAMPO).evaluate((e: any) => e.blur());
    expect(await tela()).toMatchObject({ n: 1, faixa: true, msg: "OUTRO TEXTO" });
    await p.locator('[data-act="ljUndo"]').evaluate((e: any) => e.click());
    expect((await tela()).msg).toBe(antes);
    expect(erros).toEqual([]);
  }, 60_000);
});
