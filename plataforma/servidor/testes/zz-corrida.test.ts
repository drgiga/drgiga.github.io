// Faixa Publicar no celular (24/12, Fernando: mudou o letreiro no iPhone e o botão Publicar não apareceu; depois o texto antigo voltou).
// Causa: o editor só contava a mudança no "change", ao sair do campo. No Safari, se a tela é redesenhada com o campo aberto (o servidor
// respondeu nessa hora), esse aviso não vem. Aqui o "change" é bloqueado para imitar o Safari. Rode antes: ./montar-painel.sh
import { describe, it, expect, beforeAll, afterAll } from "vitest";
import { createRequire } from "node:module";
import { appendFileSync, readFileSync, existsSync } from "node:fs";
import { resolve } from "node:path";

const { chromium } = createRequire(import.meta.url)("playwright");
const PUB = resolve(__dirname, "../publico"), BASE = "https://drgiga-plataforma.teste";
const DADOS = JSON.parse(readFileSync(resolve(__dirname, "./amostra/dados.json"), "utf8"));
const pronto = existsSync(resolve(PUB, "painel/index.html"));
let rota: any, nav: any, ctx: any, versao = "", chegou = false, cair = false, vezes = 0, teste = "", config: any = DADOS.config, p: any, erros: string[] = [], avisos: string[] = [], publicado: any = null, soltar: () => void = () => {};
const CAMPO = 'textarea[data-lj="cab.letreiro.msgs.0.t"]';
const abrirLetreiro = (q: any) => q.evaluate(async () => {
  await new Promise((ok) => setTimeout(ok, 200));
  if (location.hash !== "#vitrine") { const mudou = new Promise((ok) => addEventListener("hashchange", ok, { once: true })); (window as any).__painel.go("vitrine"); await mudou; }
  (document.querySelector('[data-ljsel="letreiro"]') as HTMLElement).click();
});
const tela = () => p.evaluate(() => ({ n: (window as any).__painel.S.pend.length, faixa: !document.querySelector("#pub")!.classList.contains("hide"), msg: (window as any).__painel.S.lj?.cab.letreiro.msgs[0].t }));

beforeAll(async () => {
  if (!pronto) return;
  const preso = new Promise<void>((ok) => { soltar = ok; });
  nav = await chromium.launch();
  ctx = await nav.newContext({ viewport: { width: 390, height: 664 }, isMobile: true, hasTouch: true });
  p = await ctx.newPage(); p.setDefaultTimeout(15_000); p.on("pageerror", (e: any) => erros.push(String(e))); p.on("dialog", (d: any) => { avisos.push(d.message()); d.accept(); });
  await p.addInitScript(() => addEventListener("change", (e) => { if ((window as any).__safari) e.stopImmediatePropagation(); }, true));
  rota = async (r: any) => {
    const u = new URL(r.request().url()), j = (x: any) => r.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify(x) });
    if (u.origin !== BASE) return r.abort();
    if (u.pathname === "/api/admin/config/publicar") { vezes++; if (cair) return r.abort(); publicado = r.request().postDataJSON(); return j({ publicado: true, muda: true }); }
    if (u.pathname === "/api/admin/integracoes") return j(teste ? { teste } : {});
    if (u.pathname === "/teste/agora.json") return j({ titulo: "Loja: faixa nova [teste]" });
    if (u.pathname === "/teste/") return r.fulfill({ contentType: "text/html", body: "teste" });
    if (u.pathname === "/api/admin/site/chegou") return j({ chegou });
    if (u.pathname === "/painel/versao.json") return j(versao ? { v: versao } : JSON.parse(readFileSync(resolve(PUB, "painel/versao.json"), "utf8")));
    if (u.pathname === "/api/admin/eu") return j({ nome: "Fernando", email: "dono@exemplo.com", papel: "dono" });
    if (u.pathname === "/api/admin/config") return j({ config, publicar: true });
    if (u.pathname === "/api/admin/produtos") return j({ itens: [], categorias: [] });
    if (u.pathname === "/api/admin/pedidos") return j({ itens: [], situacoes: {}, agora: new Date().toISOString() });
    if (u.pathname === "/api/admin/clientes") { await preso; return j({ itens: [] }); } // a lista de clientes demora, como na loja
    if (u.pathname.startsWith("/api/")) return j({ itens: [] });
    const f = resolve(PUB, "." + (u.pathname.endsWith("/") ? u.pathname + "index.html" : u.pathname));
    return existsSync(f) ? r.fulfill({ path: f }) : r.fulfill({ status: 404, body: "" });
  };
  await ctx.route("**/*", rota);
}, 60_000);
afterAll(async () => { await nav?.close(); });

describe("x", () => { it("corrida", async () => {
 const fim = Date.now() + 100000; let n = 0, f = 0, solto = 0;
 while (Date.now() < fim) { n++; const nv = await chromium.launch();
  const c = await nv.newContext({ viewport: { width: 390, height: 664 }, isMobile: true, hasTouch: true }); await c.route("**/*", rota); const q = await c.newPage();
  await q.addInitScript(() => { (window as any).__l = []; const L = (x: any) => (window as any).__l.push([Math.round(performance.now()), x]); addEventListener("load", () => L("load")); addEventListener("hashchange", () => L("hash")); addEventListener("click", (e: any) => L("click " + e.target.isConnected), true); const t = setInterval(() => { const m = document.querySelector("#main"); if (m) { clearInterval(t); new MutationObserver(() => L("render sel=" + (window as any).__painel?.S.ljSel + " w=" + innerWidth)).observe(m, { childList: true }); } }, 1); });
  await q.goto(BASE + "/painel/"); await q.waitForFunction(() => (window as any).__painel?.S.letreiro?.msgs?.length > 0 && (window as any).__painel.S.temOl !== undefined);
  await abrirLetreiro(q);
  const ok = await q.locator(".ljver").isVisible();
  const l = await q.evaluate(() => JSON.stringify([(window as any).__l, (window as any).__painel.S.ljSel, innerWidth, document.querySelectorAll(".ljver").length, document.body.className]));
  if (l.includes("ligado=false")) solto++;
  if (!ok) { f++; if (f < 6) appendFileSync("/tmp/corrida.txt", `FALHA ${l}\n`); } else if (n < 3) appendFileSync("/tmp/corrida.txt", `ok ${l}\n`);
  await nv.close(); }
 appendFileSync("/tmp/corrida.txt", `${f} falhas de ${n}; botao ja trocado: ${solto}\n`);
}, 150000); });
