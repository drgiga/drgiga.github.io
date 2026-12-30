// Painel servido pelo servidor (publico/painel) no Chromium: login, importar catálogo, − e + do estoque gravando no banco.
// Rode antes: ./montar-painel.sh (o deploy roda sozinho). O dados.json do GitHub é simulado com o arquivo do repositório.
import { describe, it, expect, beforeAll, afterAll, vi } from "vitest";
import { createRequire } from "node:module";
import { readFileSync, existsSync } from "node:fs";
import { resolve } from "node:path";
import { ambiente } from "./ambiente";
import worker from "../src/index";

const { chromium } = createRequire(import.meta.url)("playwright");
const PUB = resolve(__dirname, "../publico");
const DADOS = readFileSync(resolve(__dirname, "./amostra/dados.json"));
const pronto = existsSync(resolve(PUB, "painel/index.html"));
let env: any, fim: any, nav: any;
let NO_SITE: Buffer = DADOS; const PUTS: any[] = []; // dados.json "no GitHub" e cada publicação feita
const BASE = "https://drgiga-plataforma.teste";

beforeAll(async () => {
  ({ env, fim } = await ambiente({ SETUP_TOKEN: "codigo-de-instalacao-teste" }));
  const antes = globalThis.fetch;
  vi.stubGlobal("fetch", async (url: any, init?: any) => {
    if (String(url).startsWith("https://raw.githubusercontent.com/") && String(url).endsWith("/dados.json")) return new Response(DADOS);
    if (String(url).includes("api.github.com/repos/") && String(url).includes("/contents/dados.json")) {
      if (init?.method === "PUT") { const b = JSON.parse(init.body); NO_SITE = Buffer.from(b.content, "base64"); PUTS.push(JSON.parse(NO_SITE.toString())); return new Response(JSON.stringify({ content: { sha: "s" + PUTS.length } })); }
      return new Response(JSON.stringify({ sha: "abc" + PUTS.length, content: NO_SITE.toString("base64") }));
    }
    return antes(url, init);
  });
  nav = await chromium.launch();
  await worker.fetch(new Request(BASE + "/api/admin/instalar", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ setup: "codigo-de-instalacao-teste", nome: "Fernando Teste", email: "dono@exemplo.com", senha: "Senha-forte-123" }) }), env);
});
afterAll(async () => { await nav?.close(); await fim?.(); });

async function abrir() {
  const ctx = await nav.newContext({ viewport: { width: 390, height: 844 } });
  const p = await ctx.newPage();
  const erros: string[] = []; p.on("pageerror", (e: any) => erros.push(String(e)));
  await p.route("**/*", async (rt: any) => {
    const q = rt.request(), u = new URL(q.url());
    if (u.origin !== BASE) return rt.fulfill({ status: 404, body: "" }); // fotos da loja e fontes: fora do teste
    if (u.pathname.startsWith("/painel/")) { // o que o [assets] da Cloudflare serve
      const f = resolve(PUB, "." + (u.pathname.endsWith("/") ? u.pathname + "index.html" : u.pathname));
      return existsSync(f) ? rt.fulfill({ status: 200, body: readFileSync(f), contentType: f.endsWith(".js") ? "application/javascript" : "text/html" }) : rt.fulfill({ status: 404, body: "" });
    }
    const r = await worker.fetch(new Request(q.url(), { method: q.method(), headers: q.headers(), body: q.postData() ?? undefined }), env);
    await rt.fulfill({ status: r.status, headers: Object.fromEntries(r.headers), body: Buffer.from(await r.arrayBuffer()) });
  });
  await p.goto(BASE + "/painel/");
  return { p, erros };
}


// Regressão 22/12 (Fernando): no celular o painel balançava para os lados. Nenhuma tela pode ser mais larga que o iPhone.
describe.skipIf(!pronto)("painel parado na largura do iPhone", () => {
  it("nenhuma tela passa de 390 px", async () => {
    const { p } = await abrir();
    await p.waitForSelector("#rl-login");
    await p.fill("#rl-e", "dono@exemplo.com"); await p.fill("#rl-s", "Senha-forte-123"); await p.click("#rl-login form > button");
    await p.waitForSelector("#rl-faixa"); await p.click("#rl-mais"); await p.click("#rl-imp");
    await p.waitForTimeout(4000);
    const telas = ["inicio","pedidos","financeiro","clientes","relatorios","vitrine","vendas","produtos","estoque","configurar","compartilhar","parceiros"];
    for (const t of telas) {
      await p.evaluate((t: string) => { try { (window as any).__painel.go(t, ""); } catch (e) {} }, t);
      await p.waitForTimeout(500);
      const r = await p.evaluate(() => {
        const W = document.documentElement.clientWidth; const out: string[] = [];
        for (const e of document.querySelectorAll("body *")) {
          const b = (e as HTMLElement).getBoundingClientRect(); if (b.width === 0) continue;
          if (b.right > W + 1 || b.left < -1) {
            let a: any = e.parentElement, scr = false; while (a && a !== document.body) { const cs = getComputedStyle(a); if (/(auto|scroll|hidden)/.test(cs.overflowX)) { scr = true; break; } a = a.parentElement; }
            if (!scr) out.push(`${e.tagName}#${e.id}.${String((e as any).className).slice(0,40)} L${Math.round(b.left)} R${Math.round(b.right)}`);
          }
        }
        const tc = document.querySelector(".todo-c"); const pa = tc ? (() => { let a: any = tc.parentElement; const r: string[] = []; for (let i = 0; i < 4 && a; i++, a = a.parentElement) r.push(a.className + ":" + getComputedStyle(a).paddingLeft); return r.join(" | "); })() : ""; return { pa, sw: document.documentElement.scrollWidth, bw: document.body.scrollWidth, W, ox: getComputedStyle(document.body).overflowX + "/" + getComputedStyle(document.documentElement).overflowX, out: out.slice(0, 6) };
      });
      expect({ t, sw: r.sw, out: r.out }).toEqual({ t, sw: 390, out: [] });
    }
  }, 120000);

  // 24/12 (Fernando): em Loja > Ver loja, a prévia abria na largura do texto do letreiro (1.292 px) e aparecia ampliada e cortada.
  it("a prévia da loja cabe na tela em Celular e Computador, no iPhone e no PC", async () => {
    const { p } = await abrir();
    await p.waitForSelector("#rl-login");
    await p.fill("#rl-e", "dono@exemplo.com"); await p.fill("#rl-s", "Senha-forte-123"); await p.click("#rl-login form > button");
    await p.waitForSelector("#rl-faixa");
    await p.waitForTimeout(1500);
    for (const W of [390, 1100, 1440]) {
      await p.setViewportSize({ width: W, height: 844 });
      await p.evaluate(() => { const q = (window as any).__painel; q.S.vmode = "loja"; q.go("vitrine", ""); q.S.lj.cab.letreiro.msgs = [{ t: "Mensagem comprida do letreiro da loja ".repeat(8) }]; });
      for (const d of ["cel", "pc"]) {
        await p.click(`[data-vdev=${d}]`);
        const r = await p.evaluate(() => {
          const m = document.querySelector("#ljPrev .mk")!.getBoundingClientRect(), c = document.querySelector(".mk-wrap")!.getBoundingClientRect();
          return { dentro: m.left >= c.left - 1 && m.right <= c.right + 1, meio: Math.abs(m.left + m.right - c.left - c.right) < 3, larga: m.width >= 290 };
        });
        expect({ W, d, ...r }).toEqual({ W, d, dentro: true, meio: true, larga: true });
      }
    }
  }, 120000);

  // 24/12 (Fernando): ao descer em Ver loja o dedo "travava": a caixa da prévia tinha rolagem própria (4 px de sobra) e segurava o gesto.
  it("no celular quem rola é a página, não a caixa da prévia", async () => {
    const { p } = await abrir();
    await p.waitForSelector("#rl-login");
    await p.fill("#rl-e", "dono@exemplo.com"); await p.fill("#rl-s", "Senha-forte-123"); await p.click("#rl-login form > button");
    await p.waitForSelector("#rl-faixa"); await p.waitForTimeout(1500);
    await p.evaluate(() => { const q = (window as any).__painel; q.S.vmode = "loja"; q.go("vitrine", ""); });
    for (const d of ["cel", "pc"]) {
      await p.click(`[data-vdev=${d}]`);
      const r = await p.evaluate(() => { // nada entre a prévia e a página pode rolar sozinho
        const out: string[] = [];
        for (let e: any = document.querySelector("#ljPrev .mk .ez"); e && e.id !== "rol" && e !== document.body; e = e.parentElement) if (/auto|scroll/.test(getComputedStyle(e).overflowY)) out.push(e.className || e.id);
        return out;
      });
      expect({ d, r }).toEqual({ d, r: [] });
      await p.evaluate(() => { document.querySelector("#rol")!.scrollTop = 0; }); await p.mouse.move(195, 600); await p.mouse.wheel(0, 300); await p.waitForTimeout(300);
      expect(await p.evaluate(() => document.querySelector("#rol")!.scrollTop)).toBeGreaterThan(250); expect(await p.evaluate(() => scrollY)).toBe(0);
    }
    // no PC a prévia rola dentro da caixa, até o fim, nas duas opções (Computador ficava cortada na metade)
    await p.setViewportSize({ width: 1440, height: 844 }); await p.evaluate(() => { (window as any).__painel.go("vitrine", ""); scrollTo(0, 0); });
    for (const d of ["cel", "pc"]) {
      await p.click(`[data-vdev=${d}]`); await p.waitForTimeout(500); // a troca de tamanho e de opção precisa assentar
      const c = await p.evaluate(() => { const b = document.querySelector("#ljPrev .mk")!.getBoundingClientRect(); return [b.left + b.width / 2, b.top + 150]; });
      await p.mouse.move(c[0], c[1]); await p.mouse.wheel(0, 9000); await p.waitForTimeout(400);
      const f = await p.evaluate(() => { const e = document.querySelector("#ljPrev .mk")!; return { sobra: e.scrollHeight > e.clientHeight + 100, falta: Math.round(e.scrollHeight - e.clientHeight - e.scrollTop) }; });
      expect({ d, sobra: f.sobra, noFim: f.falta <= 1 }).toEqual({ d, sobra: true, noFim: true });
    }
  }, 60000);
});
