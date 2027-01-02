// Leitor de código de barras do painel (23/12, Fernando: "tem que ser 100% preciso"), no Chromium com o leitor do iPhone
// (zxing) e uma câmera de mentira que filma códigos desenhados. Rode antes: ./montar-painel.sh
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
  p = await ctx.newPage(); p.on("pageerror", (e: any) => aba.push(String(e)));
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

describe.skipIf(!pronto)("leitor de código de barras", () => {
  it("regra: leitura errada no meio não passa, código sem cadastro pede mais confirmações, etiqueta interna não conta", async () => {
    const r = await p.evaluate(() => {
      const R = (window as any).__leitor.regra, sabe = (c: string) => c.endsWith("7891000100103");
      const rodar = (l: (string | [string, boolean] | string[] | null)[], passo = 40) => { const ver = R(sabe); return l.map((x: any, i) => ver(x == null ? [] : Array.isArray(x) && typeof x[1] === "boolean" ? [{ t: x[0], fraco: x[1] }] : (Array.isArray(x) ? x : [x]).map((t: string) => ({ t })), i * passo)).map((y: any) => (y.e === "ok" ? "ok:" + y.t : y.e)); };
      const C = "7891000100103", E = "7894900011517";
      return { certo: rodar([C, C, C]), errada1: rodar([E, C, C, C, C, C, C]), so2: rodar([C, C]), fora: rodar([E, E, E, E, E, E]), alterna: rodar([C, E, C, E, C, E, C, E]), etiqueta: rodar(Array(12).fill(["LOTE123", true])), dois: rodar(Array(6).fill([C, E])), invalido: rodar(Array(8).fill("7891000100104")), parado: rodar([C, C, C, C, C, C, C, C]) };
    });
    expect(r.certo).toEqual(["lendo", "lendo", "ok:7891000100103"]);
    expect(r.errada1.filter((x: string) => x.startsWith("ok"))).toEqual(["ok:7891000100103"]);
    expect(r.so2.join()).not.toContain("ok");
    expect(r.fora.slice(0, 5).join()).not.toContain("ok"); expect(r.fora[5]).toBe("ok:7894900011517");
    for (const k of ["alterna", "etiqueta", "dois", "invalido"]) expect(r[k].join(), k).not.toContain("ok");
    expect(r.parado.filter((x: string) => x.startsWith("ok")).length).toBe(1);
  });

  it("longe e fora de foco: lê com a imagem grande da câmera, sem nenhum código errado, e a luz não tira a aproximação", async () => {
    const r = await p.evaluate(async (EAN: string) => {
      const Z = (window as any).__leitor, L = ["0001101","0011001","0010011","0111101","0100011","0110001","0101111","0111011","0110111","0001011"], R = L.map((x) => [...x].map((b) => (b === "1" ? "0" : "1")).join("")), G = R.map((x) => [...x].reverse().join("")), PAR = ["LLLLLL","LLGLGG","LLGGLG","LLGGGL","LGLLGG","LGGLLG","LGGGLL","LGLGLG","LGLGGL","LGGLGL"];
      const bits = (c: string) => { let o = "101"; for (let i = 0; i < 6; i++) o += (PAR[+c[0]][i] === "L" ? L : G)[+c[i + 1]]; o += "01010"; for (let i = 7; i < 13; i++) o += R[+c[i]]; return o + "101"; };
      await (window as any).__leitorPrep(); const out: any = {};
      for (const [nome, px, bl] of [["longe", 3, 1.5], ["foco", 5, 2.5], ["muitoFora", 8, 4]] as any) {
        const ver = Z.regra((c: string) => c === EAN), lidos: string[] = [];
        for (let n = 0; n < 30; n++) { const a = document.createElement("canvas"), b0 = document.createElement("canvas"); a.width = b0.width = 1720; a.height = b0.height = 620; const g = b0.getContext("2d")!, f = a.getContext("2d", { willReadFrequently: true })!; g.fillStyle = "#7b726c"; g.fillRect(0, 0, 1720, 620); g.translate(860 + Math.random() * 20, 310); g.rotate((Math.random() - .5) * .08); const w = 95 * px, h = w * .45; g.fillStyle = "#e8e6e2"; g.fillRect(-w / 2 - 11 * px, -h / 2 - 12, w + 22 * px, h + 24); g.fillStyle = "#222"; [...bits(EAN)].forEach((b, i) => { if (b === "1") g.fillRect(-w / 2 + i * px, -h / 2, px + .3, h); });
          f.filter = `blur(${bl}px)`; f.drawImage(b0, 0, 0); const im = f.getImageData(0, 0, 1720, 620), d = im.data; for (let i = 0; i < d.length; i += 4) { const v = (Math.random() - .5) * 30; d[i] += v; d[i + 1] += v; d[i + 2] += v; }
          const e = ver(await Z.zx(im, n), n * 60); if (e.e === "ok") lidos.push(e.t); }
        out[nome] = lidos; }
      return out;
    }, EAN);
    expect(r).toEqual({ longe: [EAN], foco: [EAN], muitoFora: [EAN] });
    // câmera com aproximação e luz: cada pedido leva tudo junto
    await p.evaluate(() => { const w = window as any; w.__pediu = []; w.__tc = MediaStreamTrack.prototype.getCapabilities; w.__ta = MediaStreamTrack.prototype.applyConstraints; MediaStreamTrack.prototype.getCapabilities = () => ({ zoom: { min: 1, max: 6 }, torch: true }) as any; MediaStreamTrack.prototype.applyConstraints = async (c: any) => { w.__pediu.push(JSON.parse(JSON.stringify(c))); }; });
    await mostrar(); await abrirLeitor('[data-act="scanBusca"]'); await p.click("[data-cl]");
    expect((await p.evaluate(() => (window as any).__pediu)).pop()).toEqual({ width: { ideal: 3840 }, height: { ideal: 2160 }, advanced: [{ zoom: 2, torch: true }] });
    await p.evaluate(() => { const w = window as any; MediaStreamTrack.prototype.getCapabilities = w.__tc; MediaStreamTrack.prototype.applyConstraints = w.__ta; w.__painel.closeSheet(); });
  }, 60_000);

  it("busca: código americano de 12 números no cadastro abre o sabor certo (antes: não encontrado)", async () => {
    await mostrar([UPC, 0.5]); await abrirLeitor('[data-act="scanBusca"]');
    await p.waitForSelector(".achado", { timeout: 8000 });
    expect(await p.locator(".achado [data-setq]").first().getAttribute("data-setq")).toBe(`${A.sku}|1`);
    await foto("achado");
  });

  it("mira: ignora o código do vizinho fora da mira e não escolhe quando há dois dentro", async () => {
    await mostrar([EAN, 0.1], [UPC, 0.92]); await abrirLeitor('[data-act="scanBusca"]');
    await p.waitForSelector("#camV"); await p.waitForTimeout(1500);
    expect(await p.locator("#camV").count()).toBe(1); expect(await p.textContent("#camMsg")).toBe("Deixe o código dentro da mira");
    await mostrar([EAN, 0.41], [UPC, 0.6]); await p.waitForFunction(() => /mais de um código/.test(document.querySelector("#camMsg")!.textContent!));
    await foto("dois"); await p.waitForTimeout(800); expect(await p.locator("#camV").count()).toBe(1);
  });

  it("código sem cadastro: diz que leu certo, cadastra no produto e continua lá depois de recarregar", async () => {
    await mostrar([FORA, 0.5]); await abrirLeitor('[data-act="scanBusca"]');
    await p.waitForSelector("[data-camcad]", { timeout: 8000 });
    expect(await lista()).toContain(`Código ${FORA} não está em nenhum produto`); await foto("sem-cadastro");
    await p.click("[data-camcad]"); await p.fill("#ccQ", A.v[0].l); await p.fill("#ccQ", `${A.sku} ${A.v[0].l}`); await foto("cadastrar");
    await p.click(`[data-ccp="${A.sku}|0"]`);
    await p.waitForTimeout(600); await p.evaluate(() => (window as any).__painelReal.espera());
    expect(await env.DB.prepare("SELECT rotulo, ean FROM codigos_painel WHERE produto_id=?").bind(A.id).first()).toMatchObject({ rotulo: A.v[0].l, ean: FORA });
    await p.reload(); await p.waitForSelector("#rl-faixa");
    await p.waitForFunction(([s, c]: any) => (window as any).__painel.S.produtos.find((x: any) => x.sku === s && x.real)?.ean[0] === c, [A.sku, FORA]);
    await p.waitForFunction(() => (window as any).__painel.S.cl?.length !== undefined);
  });

  it("entrada: parado no código soma 1 só; tirar e voltar soma outra; código repetido pergunta o sabor", async () => {
    const est = async () => (await env.DB.prepare("SELECT estoque FROM produtos WHERE id=?").bind(S1.id).first() as any).estoque, n0 = await est();
    await mostrar([EAN, 0.5]); await abrirLeitor("[data-nfentrada]"); await p.click('[data-act="scanIn"]');
    await p.waitForFunction(() => /1 entrada\b/.test(document.querySelector("#camList")?.textContent || ""), null, { timeout: 8000 });
    await p.waitForTimeout(3000); expect(await lista()).toMatch(/1 entrada\b/); // antes: +1 a cada 1,5 s parado
    await mostrar(); await p.waitForTimeout(1800); await mostrar([EAN, 0.5]);
    await p.waitForFunction(() => /2 entradas/.test(document.querySelector("#camList")?.textContent || ""), null, { timeout: 5000 });
    await mostrar([REPETIDO, 0.5]); await p.waitForSelector("[data-camesc]", { timeout: 8000 });
    expect(await p.locator("[data-camesc]").count()).toBe(2); await foto("repetido");
    await p.waitForTimeout(500); await p.evaluate(() => (window as any).__painelReal.espera());
    expect(await est()).toBe(n0 + 2);
    await p.evaluate(() => { (window as any).__painel.S.entradaBloq = "Aviso de teste"; });
    // a trava vale para as três entradas: Dar entrada, nota fiscal e leitor (24/12: a nota passava e o Olist apagava depois)
    for (const alvo of ["nfentrada", "nfstart"]) {
      await p.evaluate((a: string) => { const P = (window as any).__painel; P.closeSheet(); const b = document.createElement("button"); b.dataset[a] = ""; document.body.append(b); b.click(); b.remove(); }, alvo);
      expect(await p.textContent(".sheet")).toContain("Dê a entrada no Olist"); await p.waitForTimeout(300);
    }
    await p.evaluate(() => { (window as any).__painel.closeSheet(); const b = document.createElement("button"); b.dataset.act = "scanIn"; document.body.append(b); b.click(); b.remove(); });
    expect(await p.textContent(".sheet")).toContain("Dê a entrada no Olist"); expect(await p.locator("#camV").count()).toBe(0);
    await p.evaluate(() => { (window as any).__painel.S.entradaBloq = ""; (window as any).__painel.closeSheet(); });
  }, 40_000);

  it("bipe: um agudo quando acha, dois graves quando não acha, volta se o iPhone pausar o áudio, e dá para desligar", async () => {
    const notas = () => p.evaluate(() => (window as any).__som.notas.splice(0));
    await notas(); await mostrar([UPC, 0.5]); await abrirLeitor('[data-act="scanBusca"]');
    await p.waitForSelector(".achado", { timeout: 8000 }); await p.waitForTimeout(300); expect(await notas()).toEqual([1800]);
    await mostrar([NOVO, 0.5]); await abrirLeitor('[data-act="scanBusca"]');
    await p.waitForSelector("[data-camcad]", { timeout: 8000 }); await p.waitForTimeout(300); expect(await notas()).toEqual([420, 420]);
    // código repetido em dois sabores: abre os dois, com o som de "olhe a tela"
    await mostrar([REPETIDO, 0.5]); await abrirLeitor('[data-act="scanBusca"]');
    await p.waitForSelector(".achado", { timeout: 8000 }); await p.waitForTimeout(300); expect(await notas()).toEqual([420, 420]);
    // entrada: um bipe por unidade; áudio pausado no meio volta sozinho
    await mostrar([EAN, 0.5]); await abrirLeitor("[data-nfentrada]"); await p.click('[data-act="scanIn"]');
    await p.waitForFunction(() => /1 entrada\b/.test(document.querySelector("#camList")?.textContent || ""), null, { timeout: 8000 });
    await p.waitForTimeout(1500); expect(await notas()).toEqual([1800]);
    await mostrar(); await p.evaluate(() => (window as any).__som.ac.suspend()); await p.waitForTimeout(1800); await mostrar([EAN, 0.5]);
    await p.waitForFunction(() => /2 entradas/.test(document.querySelector("#camList")?.textContent || ""), null, { timeout: 8000 });
    await p.waitForTimeout(300); expect(await notas()).toEqual([1800]); await foto("bipe");
    expect(await p.evaluate(() => (window as any).__som.audios)).toBe(1);
    // desligado: fica guardado no aparelho e não toca
    await p.click("#camBip"); expect(await p.getAttribute("#camBip", "aria-pressed")).toBe("false");
    await mostrar([UPC, 0.5]); await abrirLeitor('[data-act="scanBusca"]'); await p.waitForSelector(".achado", { timeout: 8000 });
    await p.waitForTimeout(300); expect(await notas()).toEqual([]);
    await mostrar(); await abrirLeitor('[data-act="scanBusca"]'); expect(await p.getAttribute("#camBip", "aria-pressed")).toBe("false");
    await p.click("#camBip"); await p.waitForTimeout(200); expect(await notas()).toEqual([1800]);
    await p.evaluate(() => (window as any).__painelReal.espera()); await p.evaluate(() => (window as any).__painel.closeSheet());
  }, 60_000);

  // a venda no balcão está escondida no painel real; confere na prévia, de onde ela vem
  it("venda no balcão com leitor USB: código fora do cadastro ou repetido dá o som grave e não põe nada na venda", async () => {
    const q = await nav.newPage();
    await q.addInitScript(() => { const n: any[] = ((window as any).__notas = []); const st = OscillatorNode.prototype.start; OscillatorNode.prototype.start = function (t?: number) { n.push(Math.round(this.frequency.value)); return st.call(this, t); }; });
    await q.goto("file://" + resolve(__dirname, "../../painel-previa/dist/index.html"));
    await q.evaluate(([bom, rep]: string[]) => {
      const S = (window as any).__qa.S, [a, b] = S.produtos.filter((x: any) => x.v?.length > 1); a.ean[0] = bom; b.ean[0] = b.ean[1] = rep; S.caixa.aberto = true;
      const x = document.createElement("button"); x.dataset.go = "pdv"; document.body.append(x); x.click(); x.remove();
    }, [EAN, REPETIDO]);
    for (const [c, som, itens] of [[FORA, [420, 420], 0], [REPETIDO, [420, 420], 0], [EAN, [1800], 1]] as any) {
      await q.fill("#pdvq", c, { timeout: 5000 }); await q.press("#pdvq", "Enter"); await q.waitForTimeout(250);
      expect(await q.evaluate(() => (window as any).__notas.splice(0)), c).toEqual(som);
      expect(await q.evaluate(() => (window as any).__qa.S.pdv.itens.length), c).toBe(itens);
    }
    await q.close();
  }, 30_000);

  it("ficha: não salva código errado nem de outro produto; leitor USB limpa o campo quando não acha", async () => {
    const ficha = () => p.evaluate((s: string) => { const P = (window as any).__painel; P.closeSheet(); P.S.pview = "produtos"; P.go("produtos", ""); }, S1.sku);
    await ficha(); await p.click(`[data-pmenu="${S1.sku}"]`); await p.click(`[data-pa="ean|${S1.sku}"]`);
    const salvar = async (c: string) => { await p.fill('[data-eani="0"]', c); await p.click('[data-pa^="eanOk|"]'); await p.waitForTimeout(80); return p.evaluate(() => document.querySelector(".toast")?.textContent); };
    expect(await salvar("789600400085")).toContain("incompleto"); expect(await salvar("0" + UPC)).toContain("já é de");
    expect(await salvar(NOVO)).toContain("salvos");
    await p.waitForTimeout(600); await p.evaluate(() => (window as any).__painelReal.espera());
    expect((await env.DB.prepare("SELECT ean FROM codigos_painel WHERE produto_id=?").bind(S1.id).first() as any).ean).toBe(NOVO);
    await ficha(); await p.fill("[data-prq]", "7891234567895"); await p.press("[data-prq]", "Enter");
    expect(await p.inputValue("[data-prq]")).toBe(""); expect(await p.evaluate(() => document.querySelector(".toast")?.textContent)).toContain("não está em nenhum produto");
    expect(aba).toEqual([]);
  });
});
