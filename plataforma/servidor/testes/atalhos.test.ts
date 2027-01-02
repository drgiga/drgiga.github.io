// Atalhos, o botão do meio da barra no celular (Fernando, 01/01/2027): Produtos, Categorias, Cupom e Estoque, com busca e leitor na mesma tela.
// Câmera de mentira igual à do painel-leitor.test.ts. Rode antes: ./montar-painel.sh
import { describe, it, expect, beforeAll, afterAll } from "vitest";
import { createRequire } from "node:module";
import { readFileSync, existsSync } from "node:fs";
import { resolve } from "node:path";
import { ambiente } from "./ambiente";
import worker from "../src/index";
import { importar } from "../src/catalogo";

const { chromium } = createRequire(import.meta.url)("playwright");
const PUB = resolve(__dirname, "../publico"), BASE = "https://drgiga-plataforma.teste";
const DADOS = JSON.parse(readFileSync(resolve(__dirname, "./amostra/dados.json"), "utf8"));
const pronto = existsSync(resolve(PUB, "painel/index.html"));
const UPC = "680193736445", EAN = "7891000100103", REPETIDO = "7897395002213", FORA = "7894900011517", NOVO = "7896004000855";
let env: any, fim: any, nav: any, p: any, A: any, B: any, S1: any, aba: string[] = [];

beforeAll(async () => {
  ({ env, fim } = await ambiente({ SETUP_TOKEN: "codigo-de-instalacao-teste" }));
  await importar(env, DADOS, "teste");
  await env.KV.put("dono:estoque", "plataforma"); // estoque do painel vale (sem Olist mandando)
  await worker.fetch(new Request(BASE + "/api/admin/instalar", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ setup: "codigo-de-instalacao-teste", nome: "Fernando Teste", email: "dono@exemplo.com", senha: "Senha-forte-123" }) }), env);
  // A: sabor com código americano de 12 números; B: dois sabores com o mesmo código; S1: produto sem sabores
  const ps = DADOS.produtos.filter((x: any) => x.at !== false);
  [A, B] = ps.filter((x: any) => x.v?.length >= 3); S1 = ps.find((x: any) => !x.v?.length && x.st > 0);
  const v = (id: number, r: string, c: string) => env.DB.prepare("UPDATE variacoes SET ean=? WHERE produto_id=? AND rotulo=?").bind(c, id, r).run();
  await v(A.id, A.v[1].l, UPC); await v(B.id, B.v[0].l, REPETIDO); await v(B.id, B.v[2].l, REPETIDO);
  await env.DB.prepare("UPDATE produtos SET ean=? WHERE id=?").bind(EAN, S1.id).run();
  nav = await chromium.launch();
  const ctx = await nav.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: process.env.FOTOS ? 2 : 1 });
  p = await ctx.newPage(); p.setDefaultTimeout(9000); p.on("pageerror", (e: any) => aba.push(String(e)));
  await p.addInitScript(() => {
    const L = ["0001101","0011001","0010011","0111101","0100011","0110001","0101111","0111011","0110111","0001011"];
    const R = L.map((x) => [...x].map((b) => (b === "1" ? "0" : "1")).join("")), G = R.map((x) => [...x].reverse().join(""));
    const PAR = ["LLLLLL","LLGLGG","LLGGLG","LLGGGL","LGLLGG","LGGLLG","LGGGLL","LGLGLG","LGLGGL","LGGLGL"];
    const bits = (c: string) => { let o = "101"; for (let i = 0; i < 6; i++) o += (PAR[+c[0]][i] === "L" ? L : G)[+c[i + 1]]; o += "01010"; for (let i = 7; i < 13; i++) o += R[+c[i]]; return o + "101"; };
    // anota cada nota tocada e quantos áudios foram criados (28/12: bipe)
    const som: any = (window as any).__som = { notas: [], audios: 0 };
    const AC = window.AudioContext; (window as any).AudioContext = class extends AC { constructor() { super(); som.audios++; som.ac = this; } };
    const st = OscillatorNode.prototype.start; OscillatorNode.prototype.start = function (t?: number) { som.notas.push(Math.round(this.frequency.value)); return st.call(this, t); };
    delete (window as any).BarcodeDetector; // iPhone: sem leitor próprio, usa o do painel
    const cam: any = (window as any).__cam = { mostra: [] as { c: string; y: number }[] }; // y: centro, em fração da altura visível
    const cv = document.createElement("canvas"); cv.width = 1080; cv.height = 1920; const g = cv.getContext("2d")!;
    setInterval(() => {
      g.fillStyle = "#8a7f78"; g.fillRect(0, 0, 1080, 1920);
      for (const { c, y } of cam.mostra) {
        const m = 5, w = 95 * m, x = (1080 - w) / 2 + Math.random() * 6, h = 110, topo = (1920 - 810) / 2 + y * 810 - h / 2; // 4:3 no meio
        g.fillStyle = "#fff"; g.fillRect(x - 60, topo - 12, w + 120, h + 24); g.fillStyle = "#111";
        [...bits(c.padStart(13, "0"))].forEach((b, i) => { if (b === "1") g.fillRect(x + i * m, topo, m, h); });
      }
      g.fillStyle = "#" + (Date.now() % 4096).toString(16).padStart(3, "0"); g.fillRect(0, 0, 4, 4);
    }, 33);
    Object.defineProperty(navigator, "mediaDevices", { value: { getUserMedia: async () => (cv as any).captureStream(30) } });
  });
  await p.route("**/*", async (rt: any) => {
    const q = rt.request(), u = new URL(q.url());
    if (u.origin !== BASE) return rt.fulfill({ status: 404, body: "" });
    if (u.pathname.startsWith("/painel/")) {
      const f = resolve(PUB, "." + (u.pathname.endsWith("/") ? u.pathname + "index.html" : u.pathname));
      return existsSync(f) ? rt.fulfill({ status: 200, body: readFileSync(f), contentType: f.endsWith(".js") ? "application/javascript" : f.endsWith(".wasm") ? "application/wasm" : "text/html" }) : rt.fulfill({ status: 404, body: "" });
    }
    const r = await worker.fetch(new Request(q.url(), { method: q.method(), headers: q.headers(), body: q.postData() ?? undefined }), env);
    await rt.fulfill({ status: r.status, headers: Object.fromEntries(r.headers), body: Buffer.from(await r.arrayBuffer()) });
  });
  await p.goto(BASE + "/painel/"); await p.waitForSelector("#rl-login");
  await p.fill("#rl-e", "dono@exemplo.com"); await p.fill("#rl-s", "Senha-forte-123"); await p.click("#rl-login form > button");
  await p.waitForSelector("#rl-faixa");
  await p.waitForFunction(() => (window as any).__painel.S.cl?.length !== undefined && (window as any).__painel.S.produtos.some((x: any) => x.real));
}, 60_000);
afterAll(async () => { await nav?.close(); await fim?.(); });

const mostrar = (...m: [string, number][]) => p.evaluate((x: any) => { (window as any).__cam.mostra = x.map(([c, y]: any) => ({ c, y })); }, m);
const abrirLeitor = async (alvo: string) => { await p.evaluate(() => { const P = (window as any).__painel; P.closeSheet(); P.S.pview = "estoque"; P.S._inLog = []; P.go("produtos", ""); }); await p.click(alvo); };
const lista = () => p.textContent("#camList");
const foto = async (n: string) => { if (process.env.FOTOS) await p.screenshot({ path: `${process.env.FOTOS}/${n}.png` }); };


describe.skipIf(!pronto)("Atalhos do painel", () => {
  const P = (f: string) => p.evaluate(f), abrir = async () => { await p.evaluate(() => { const w = (window as any).__painel; w.closeSheet(); w.go("inicio"); }); await p.click('.bot [data-act="criar"]'); await p.waitForSelector(".atg"); };
  const fotoA = async (n: string) => { await p.waitForTimeout(process.env.FOTOS ? 500 : 0); await foto(n); };
  const titulo = () => p.innerText("#layer .sh h2");

  it("o botão se chama Atalhos e abre os quatro, sem PDV Olist nem Entrada por nota", async () => {
    await abrir(); expect((await p.innerText(".bot .bnew")).trim()).toBe("Atalhos"); expect(await p.getAttribute(".bot .bnew", "aria-label")).toBe("Atalhos");
    expect(await p.locator(".atg b").allInnerTexts()).toEqual(["Produtos", "Categorias", "Cupom", "Estoque"]);
    expect(await p.locator("#layer .vbal, #layer [data-nfstart]").count()).toBe(0); await fotoA("at1-atalhos");
  });

  it("Produtos e Categorias abrem direto a tela de marcar e mandar o link", async () => {
    await abrir(); await p.click('[data-atl="produtos"]'); await p.waitForSelector("[data-shpick]"); expect(await p.locator("#layer .sheet").count()).toBe(0); await fotoA("at2-produtos");
    await abrir(); await p.click('[data-atl="categorias"]'); await p.waitForSelector("[data-shcpick]"); await fotoA("at3-categorias");
  });

  it("Cupom: mostra só o que o cliente consegue usar, envia com um toque e volta", async () => {
    const antes = await p.evaluate(() => { const S = (window as any).__painel.S, g = S.cupons; S.cupons = [
      { c: "VALE10", tipo: "10% de desconto", regra: "Todos os clientes", ate: "", on: true, _cfg: { codigo: "VALE10", ativo: true } }, { c: "DESLIGADO", tipo: "5% de desconto", regra: "Todos os clientes", on: false, _cfg: { ativo: false } },
      { c: "VENCIDO", tipo: "5% de desconto", regra: "Todos os clientes", ate: "01/01", on: true, _cfg: { ativo: true, validade: "2020-01-01" } }, { c: "NOVO<b>", tipo: "5% de desconto", regra: "Todos os clientes", on: true }]; (window as any).__cup = g; return g.length; });
    expect(antes).toBeGreaterThanOrEqual(0);
    await abrir(); await p.click('[data-atl="cupom"]'); expect(await titulo()).toBe("Mandar cupom"); await fotoA("at4-cupom");
    expect(await p.locator(".atk b").allInnerTexts()).toEqual(["VALE10", "NOVO<b>"]); expect(await p.innerText(".atk")).toContain("Falta publicar"); expect(await p.locator('.atk [data-sh="cup"]').count()).toBe(1);
    await p.click('.atk [data-sh="cup"]'); expect(await p.getAttribute("#layer .wa-big", "href")).toContain(encodeURIComponent("?cupom=VALE10"));
    await p.click("#layer .shbk"); expect(await titulo()).toBe("Mandar cupom"); await p.click("#layer .shbk"); expect(await titulo()).toBe("Atalhos");
    await p.click('[data-atl="cupom"]'); await p.click('#layer [data-act="novoCupom"]'); expect(await titulo()).toBe("Criar cupom"); await p.click("#layer .shbk"); expect(await titulo()).toBe("Mandar cupom");
    await P("window.__painel.S.cupons=window.__cup;window.__painel.closeSheet()");
  });

  it("Estoque digitando: preço, sabores, esgotado e Enviar ao cliente; voltar guarda a busca", async () => {
    const q0 = await p.evaluate(() => JSON.stringify((window as any).__painel.S.produtos.map((x: any) => [x.sku, x.v, x.st])));
    await abrir(); await p.click('[data-atl="estoque"]'); expect(await p.evaluate(() => document.activeElement?.id)).toBe("atq"); expect(await p.locator(".atc").count()).toBe(0);
    await p.keyboard.type(A.sku); await p.waitForSelector(".atc"); await fotoA("at5-digitando");
    const x = await p.evaluate((s: string) => { const y = (window as any).__painel.S.produtos.find((z: any) => z.sku === s); return { n: y.v.length, zero: y.v.filter((v: any) => v[1] <= 0).length, soma: y.v.reduce((a: number, v: any) => a + v[1], 0), pr: y.pp || y.pr }; }, A.sku);
    const c = p.locator(".atc").first(); expect(await c.locator(".atv span").count()).toBe(x.n); expect(await c.locator(".atv .z").count()).toBe(x.zero);
    expect((await c.locator("strong").innerText()).replace(/\s/g, " ")).toBe("R$ " + (x.pr / 100).toLocaleString("pt-BR", { minimumFractionDigits: 2 })); if (x.soma > 0) expect(await c.locator(".atf").innerText()).toContain(x.soma + " em estoque");
    await c.locator('[data-sh="p"]').click(); expect(await titulo()).toBe("Compartilhar"); expect(await p.inputValue("#shTxt")).toContain("/produto/");
    await p.click("#layer .shbk"); expect(await p.inputValue("#atq")).toBe(A.sku); expect(await p.locator(".atc").count()).toBeGreaterThan(0);
    await p.fill("#atq", "xyzw nada"); expect(await p.innerText("#atr")).toContain("Nenhum produto"); await p.fill("#atq", "a"); expect(await p.locator(".atc").count()).toBeLessThanOrEqual(15);
    expect(await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth && document.querySelector(".atw")!.scrollWidth <= document.querySelector(".atw")!.clientWidth)).toBe(true);
    expect(await p.evaluate(() => JSON.stringify((window as any).__painel.S.produtos.map((z: any) => [z.sku, z.v, z.st])))).toBe(q0); // só olhou: nada mudou
  });

  it("Estoque: sabor escondido da loja vem marcado e fica fora da conta", async () => {
    const e = await p.evaluate((s: string) => { const y = (window as any).__painel.S.produtos.find((z: any) => z.sku === s); (window as any).__vel = [y.vh, y.v[0][1]]; y.v[0][1] = 7; y.vh = [y.v[0][0]]; return { nome: y.v[0][0], resto: y.v.slice(1).reduce((a: number, v: any) => a + v[1], 0) }; }, A.sku);
    await abrir(); await p.click('[data-atl="estoque"]'); await p.fill("#atq", A.sku); const c = p.locator(".atc").first();
    expect((await c.locator(".atv span").first().innerText()).replace(/\s+/g, " ")).toBe(`${e.nome} 7 · fora do site`); expect(await c.locator(".atv span").nth(1).innerText()).not.toContain("fora do site");
    expect(await c.locator(".atf").innerText()).toContain(e.resto > 0 ? e.resto + " em estoque" : "Esgotado");
    await p.evaluate((s: string) => { const w = window as any, y = w.__painel.S.produtos.find((z: any) => z.sku === s); [y.vh, y.v[0][1]] = w.__vel; w.__painel.closeSheet(); }, A.sku);
  });

  it("Estoque pelo código: mesma tela com o sabor marcado; repetido avisa; sem cadastro diz; o leitor de Produtos não muda", async () => {
    const ler = async () => { await abrir(); await p.click('[data-atl="estoque"]'); await p.click('[data-atl="ler"]'); await p.waitForSelector("#camV"); };
    await mostrar([UPC, 0.5]); await ler(); await p.waitForSelector(".atv .ach", { timeout: 8000 }); expect(await titulo()).toBe("Ver estoque"); expect(await p.locator("#camV").count()).toBe(0);
    expect(await p.innerText(".atv .ach")).toContain(A.v[1].l); expect(await p.locator(".atc").count()).toBe(1); await fotoA("at6-codigo");
    await p.fill("#atq", S1.sku); expect(await p.locator(".atv .ach").count()).toBe(0);
    await mostrar([REPETIDO, 0.5]); await ler(); await p.waitForSelector(".atv .ach", { timeout: 8000 }); expect(await p.locator(".atv .ach").count()).toBe(2); expect(await p.innerText("#atr")).toContain("mais de um item");
    await mostrar([NOVO, 0.5]); await ler(); await p.waitForSelector("[data-camcad]", { timeout: 8000 }); expect(await lista()).toContain("não está em nenhum produto"); await p.click("#layer .shbk"); expect(await titulo()).toBe("Ver estoque"); expect(await p.evaluate(() => (window as any).__painel.S._stream)).toBeNull();
    await mostrar([UPC, 0.5]); await abrirLeitor('[data-act="scanBusca"]'); await p.waitForSelector(".achado", { timeout: 8000 }); expect(await p.locator(".atw").count()).toBe(0);
    await P("window.__painel.closeSheet()"); expect(aba).toEqual([]);
  });
});
