// Pedidos no padrão da tela de Clientes (Fernando, 01/01/2027): bolinha de filtrar, três pontinhos azuis, "Selecionar todos" e "Ordem" nas listas grandes, janela do
// filtro com Voltar. Servidor de verdade no banco local. Rode antes: ./montar-painel.sh
import { describe, it, expect, beforeAll, afterAll } from "vitest";
import { createRequire } from "node:module";
import { readFileSync, existsSync } from "node:fs";
import { resolve, join } from "node:path";
import { ambiente } from "./ambiente";
import worker from "../src/index";
import { importar } from "../src/catalogo";

const { chromium } = createRequire(import.meta.url)("playwright");
const PUB = resolve(__dirname, "../publico"), BASE = "https://painel.teste", FOTOS = process.env.FOTOS, J = { "Content-Type": "application/json" };
let env: any, fim: any, nav: any;
beforeAll(async () => {
  ({ env, fim } = await ambiente({ SETUP_TOKEN: "codigo-de-instalacao-teste" })); await importar(env, JSON.parse(readFileSync(resolve(__dirname, "./amostra/dados.json"), "utf8")), "teste"); nav = await chromium.launch();
  await worker.fetch(new Request(BASE + "/api/admin/instalar", { method: "POST", headers: J, body: JSON.stringify({ setup: "codigo-de-instalacao-teste", nome: "Dono", email: "d@exemplo.com", senha: "Senha-forte-123" }) }), env);
}, 60_000);
afterAll(async () => { await nav?.close(); await fim?.(); });

const dados = JSON.parse(readFileSync(resolve(__dirname, "./amostra/dados.json"), "utf8"));
const comSabor = dados.produtos.find((p: any) => p.at !== false && p.v?.some((v: any) => v.st > 0)), semSabor = dados.produtos.find((p: any) => p.at !== false && !p.v?.length);
const sabor = comSabor.v.find((v: any) => v.st > 0);
const enviar = async (x: any) => { const r = await worker.fetch(new Request(BASE + "/api/pedido/site", { method: "POST", headers: { "Content-Type": "text/plain", Origin: "https://drgiga.github.io", "CF-Connecting-IP": "1.1.1.1" }, body: JSON.stringify({ name: "Maria Exemplo", phone: "(81) 98888-1234", discountCents: 0, pixDiscountCents: 0, shippingFeeCents: 0, ...x }) }), env); expect(r.status).toBe(200); return (await r.json()) as any; };
const endereco = { cep: "54430-050", street: "Rua Exemplo", number: "120", complement: "Apto 302", neighborhood: "Candeias", city: "Jaboatão dos Guararapes", state: "PE", reference: "perto da padaria" };
const itens = [{ productId: Number(comSabor.id), flavor: sabor.l, qty: 2, unitCents: 9990, name: "x", sku: "SKU-SABOR" }, { productId: Number(semSabor.id), flavor: null, qty: 1, unitCents: 5000, name: "y", sku: "SKU-UNICO" }];

const sit = async (id: string) => env.DB.prepare("SELECT situacao, pagamento_status AS pg FROM pedidos WHERE id=?").bind(id).first();
const recs = async (id: string) => (await env.DB.prepare("SELECT valor, forma, desfeito_em IS NOT NULL AS desf FROM recebimentos WHERE pedido_id=? ORDER BY id").bind(id).all()).results;

describe.skipIf(!existsSync(resolve(PUB, "painel/index.html")))("Pedidos no padrão novo", () => {
  let cookie = ""; const erros: string[] = [], lentidao = { ms: 0 };
  const api = async (c: string, corpo?: unknown) => { const r = await worker.fetch(new Request(BASE + "/api/admin/" + c, { method: corpo === undefined ? "GET" : "POST", headers: { ...J, Cookie: cookie }, ...(corpo === undefined ? {} : { body: JSON.stringify(corpo) }) }), env); return { st: r.status, j: (await r.json()) as any }; };
  async function abrir(tam = { width: 390, height: 844 }) {
    const p = await (await nav.newContext({ viewport: tam, deviceScaleFactor: FOTOS ? 2 : 1 })).newPage();
    p.setDefaultTimeout(15000); p.on("pageerror", (e: any) => erros.push(String(e)));
    await p.route("**/*", async (rt: any) => {
      const q = rt.request(), u = new URL(q.url()); if (u.origin !== BASE) return rt.fulfill({ status: 404, body: "" });
      if (u.pathname.startsWith("/painel/")) { const f = resolve(PUB, "." + (u.pathname.endsWith("/") ? u.pathname + "index.html" : u.pathname)); return existsSync(f) ? rt.fulfill({ body: readFileSync(f), contentType: f.endsWith(".js") ? "application/javascript" : f.endsWith(".html") ? "text/html; charset=utf-8" : "application/octet-stream" }) : rt.fulfill({ status: 404, body: "" }); }
      const s = await worker.fetch(new Request(q.url(), { method: q.method(), headers: { ...q.headers(), Cookie: cookie }, body: q.postData() ?? undefined }), env), corpo = Buffer.from(await s.arrayBuffer());
      if (lentidao.ms) await new Promise((f) => setTimeout(f, lentidao.ms));
      await rt.fulfill({ status: s.status, headers: Object.fromEntries(s.headers), body: corpo });
    });
    await p.goto(BASE + "/painel/#pedidos"); await p.waitForSelector(".nv-et, .nv-col"); await p.waitForFunction(() => (window as any).__painel?.S.pedidos.every((x: any) => x.real));
    return p;
  }
  const foto = async (p: any, n: string) => { if (FOTOS) { await p.waitForTimeout(600); await p.screenshot({ path: join(FOTOS, n + ".png") }); } };
  const etapa = (p: any, k: string) => p.click(`.nv-et [data-ofil="${k}"]`);
  const cartao = (p: any, n: number) => p.locator(`.pcard[data-ped="${n}"]`);
  const base = { subtotalCents: 24980, totalCents: 24980, items: itens };
  beforeAll(async () => {
    const r = await worker.fetch(new Request(BASE + "/api/admin/entrar", { method: "POST", headers: J, body: JSON.stringify({ email: "d@exemplo.com", senha: "Senha-forte-123" }) }), env); cookie = r.headers.get("Set-Cookie")!.split(";")[0];
  });

  const nums = (p: any) => p.$$eval("#main .pcard[data-ped]", (l: any[]) => l.map((x) => +x.dataset.ped)), marc = (p: any) => p.evaluate(() => Object.keys((window as any).__painel.S.psel).map(Number).sort());
  let F: any[] = [], novo: any;
  beforeAll(async () => {
    // três concluídos com valores fora da ordem das datas e um novo, para conferir que as etapas em andamento não mudam
    for (const [i, t] of [[1, 20000], [2, 90000], [3, 10000]]) {
      const x = await enviar({ ref: "790" + i, name: "Pessoa " + i, phone: "(81) 98888-100" + i, delivery: "retirada", paymentMethod: "pix", ...base });
      await env.DB.prepare("UPDATE pedidos SET situacao='retirado', pagamento_status='pago', total=?, criado_em=? WHERE id=?").bind(t, new Date(Date.now() - (4 - i) * 86400e3).toISOString(), x.id).run(); F.push(x);
    }
    novo = await enviar({ ref: "7909", delivery: "retirada", paymentMethod: "pix", ...base });
  });

  it("Concluídos: ordem troca a lista e a planilha, e Selecionar todos marca e desmarca a lista inteira", async () => {
    const p = await abrir(), [a, b, c] = F.map((x) => x.numero);
    expect(await p.locator(".pdo").count()).toBe(0); expect((await p.innerText(".nv-g .pckh")).trim()).toBe("Selecionar todos"); // Novos segue por grupo, sem ordem
    await etapa(p, "f"); expect(await nums(p)).toEqual([c, b, a]); expect(await p.innerText(".pdo")).toMatch(/Ordem:\s*Mais novo/); await foto(p, "pp1-concluidos");
    const troca = async (k: string) => { await p.click("[data-pdord]"); await p.click(`[data-pdok="${k}"]`); };
    await troca("valor"); expect(await nums(p)).toEqual([b, a, c]); expect(await p.locator(".pcards h3.nv-g").count()).toBe(0); // por valor, sem datas
    await troca("ant"); expect(await nums(p)).toEqual([a, b, c]); expect(await p.locator(".pcards h3.nv-g").count()).toBeGreaterThan(0);
    await p.click("[data-pdmenu]"); const [d] = await Promise.all([p.waitForEvent("download"), p.click('[data-act="pedCsv"]')]), csv = readFileSync(await d.path(), "utf8");
    expect([a, b, c].map((n) => csv.indexOf(`"${n}"`)).every((x, i, l) => x > 0 && (!i || x > l[i - 1]))).toBe(true);
    await p.click(".pdl .pckh"); expect(await marc(p)).toEqual([a, b, c].sort()); expect((await p.innerText(".pdl .pckh")).trim()).toBe("Desmarcar todos"); expect(await p.innerText(".pbk-h b")).toContain("3 selecionados");
    await p.click(".pdl .pckh"); expect(await marc(p)).toEqual([]); expect(await p.locator(".pbulk").count()).toBe(0);
    await p.close(); expect(erros).toEqual([]);
  }, 60_000);

  it("trocar de etapa desmarca: nada que saiu da tela fica selecionado; tocar na mesma etapa mantém", async () => {
    const p = await abrir(); const marcados = async () => [await marc(p), await p.locator(".pbulk").count()];
    await etapa(p, "f"); await p.click(".pdl .pckh"); expect((await marc(p)).length).toBe(3); await etapa(p, "f"); expect((await marc(p)).length).toBe(3);
    await etapa(p, "0"); expect(await marcados()).toEqual([[], 0]);
    await p.click(`[data-psel="${novo.numero}"]`); expect(await marc(p)).toEqual([novo.numero]); await p.click("[data-pdmenu]"); await p.click('#layer [data-ofil="todos"]'); expect(await marcados()).toEqual([[], 0]);
    await p.click("#main .back:visible"); await p.click("[data-pfopen]"); await p.click('[data-pfk="per|7"]'); await p.click("[data-pfok]"); await p.click(".pdl .pckh"); expect((await marc(p)).length).toBe(4); // o filtro mostra todas as etapas
    await etapa(p, "0"); expect(await marcados()).toEqual([[], 0]); await p.close();
    const q = await abrir({ width: 1366, height: 800 }); await q.click(`[data-psel="${novo.numero}"]`); await q.click('.nv-col.kf [data-ofil="f"]'); expect(await marc(q)).toEqual([]); expect(await q.locator(".pbulk").count()).toBe(0);
    // pelo menu, sair de "Todos os pedidos" também volta para a fila: nada fica marcado
    await q.click("[data-pdmenu]"); await q.click('#layer [data-ofil="todos"]'); await q.click(".pdl .pckh"); expect((await marc(q)).length).toBeGreaterThan(1);
    await q.click('#side [data-go="pedidos"]:visible'); expect(await marc(q)).toEqual([]); expect(await q.locator(".pbulk").count()).toBe(0);
    await q.close(); expect(erros).toEqual([]);
  }, 60_000);

  it("menu da ordem: fica aberto quando a tela se redesenha, fecha tocando fora sem abrir o pedido, e Esc fecha", async () => {
    const p = await abrir(); await etapa(p, "f"); await p.click("[data-pdord]"); await p.evaluate(() => (window as any).__painel.render()); expect(await p.locator(".pdm").count()).toBe(1); await foto(p, "pp2-ordem");
    await p.locator("#main .pcard").first().click({ position: { x: 90, y: 20 } }); expect(await p.locator(".pdm").count()).toBe(0); expect(await p.locator("#layer .sheet").count()).toBe(0);
    await p.click("[data-pdord]"); await p.keyboard.press("Escape"); expect(await p.locator(".pdm").count()).toBe(0);
    await p.locator("#main .pcard").first().click({ position: { x: 90, y: 20 } }); expect(await p.locator("#layer .sheet").count()).toBe(1); await p.close(); expect(erros).toEqual([]);
  }, 60_000);

  it("filtro: bolinha com o número, Sem filtro, Limpar no alto, Voltar não aplica nada", async () => {
    const p = await abrir(); const n0 = await nums(p); await p.click("[data-pfopen]"); expect(await p.getAttribute('[data-pfk="per|"]', "aria-pressed")).toBe("true"); expect(await p.locator("#layer [data-pfreset]").count()).toBe(0);
    await p.click('[data-pfk="per|7"]'); await p.click("#layer .cjo[data-close]"); expect(await p.locator("#layer .sheet").count()).toBe(0); expect(await nums(p)).toEqual(n0); expect(await p.locator(".pfn").count()).toBe(0);
    await p.click("[data-pfopen]"); await p.click('[data-pfk="per|7"]'); await p.click('[data-pfk="per|"]'); expect(await p.getAttribute('[data-pfk="per|"]', "aria-pressed")).toBe("true");
    await p.click('[data-pfk="per|7"]'); await p.click('[data-pfk="pg|Pix"]'); await foto(p, "pp3-filtro"); expect(await p.innerText("[data-pfok]")).toBe("Ver 4 pedidos"); await p.click("[data-pfok]");
    expect(await p.innerText(".pfn")).toBe("2"); expect((await nums(p)).length).toBe(4); expect(await p.locator(".pdo").count()).toBe(1); // o filtro olha todas as etapas: é lista grande
    await p.click("[data-pfopen]"); await p.click("#layer .sh [data-pfreset]"); await p.click("[data-pfok]"); expect(await p.locator(".pfn").count()).toBe(0); await p.close(); expect(erros).toEqual([]);
  }, 60_000);

  it("botões com tamanho de dedo e nada passando da largura, do celular pequeno ao computador", async () => {
    for (const [width, height] of [[320, 640], [390, 844], [820, 1100], [1120, 800], [1366, 800]]) {
      const p = await abrir({ width, height }); const [c, m] = await p.evaluate(() => ["[data-pfopen]", "[data-pdmenu]"].map((s) => { const r = document.querySelector(s)!.getBoundingClientRect(); return { width: r.width, height: r.height }; })); // num passo só: a tela pode se redesenhar no meio
      expect(c.width).toBe(c.height); expect(c.width).toBeGreaterThanOrEqual(width < 1100 ? 44 : 40); expect(m.width).toBeGreaterThanOrEqual(width < 861 ? 44 : 40);
      if (width >= 1240) await p.click('.nv-col.kf [data-ofil="f"]'); else await p.click('[data-ofil="f"]');
      await p.click("[data-pdord]"); const q = await p.evaluate(() => document.querySelector(".pdm")!.getBoundingClientRect().toJSON()); expect(q.x).toBeGreaterThanOrEqual(0); expect(q.x + q.width).toBeLessThanOrEqual(width);
      expect(await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true); await foto(p, "pp4-" + width); await p.close();
    }
    expect(erros).toEqual([]);
  }, 90_000);

  it("sem o arquivo do padrão, a tela antiga continua funcionando", async () => {
    const ctx = await nav.newContext({ viewport: { width: 390, height: 844 } }), p = await ctx.newPage(), er: string[] = []; p.on("pageerror", (e: any) => er.push(String(e)));
    await p.route("**/*", async (rt: any) => { const q = rt.request(), u = new URL(q.url()); if (u.origin !== BASE || u.pathname.endsWith("/pedidos.js")) return rt.fulfill({ status: 404, body: "" });
      if (u.pathname.startsWith("/painel/")) { const f = resolve(PUB, "." + (u.pathname.endsWith("/") ? u.pathname + "index.html" : u.pathname)); return existsSync(f) ? rt.fulfill({ body: readFileSync(f), contentType: f.endsWith(".js") ? "application/javascript" : f.endsWith(".html") ? "text/html; charset=utf-8" : "application/octet-stream" }) : rt.fulfill({ status: 404, body: "" }); }
      const s = await worker.fetch(new Request(q.url(), { method: q.method(), headers: { ...q.headers(), Cookie: cookie }, body: q.postData() ?? undefined }), env); await rt.fulfill({ status: s.status, headers: Object.fromEntries(s.headers), body: Buffer.from(await s.arrayBuffer()) }); });
    await p.goto(BASE + "/painel/#pedidos"); await p.waitForSelector(".nv-et"); await p.waitForFunction(() => (window as any).__painel?.S.pedidos.every((x: any) => x.real)); await p.click('[data-ofil="f"]');
    expect((await nums(p)).length).toBe(3); await p.click("[data-pfopen]"); await p.click('[data-pfk="per|7"]'); await p.click("[data-pfok]"); expect((await nums(p)).length).toBe(4); expect(er).toEqual([]); await ctx.close();
  }, 60_000);

  it("Relatórios (02/01): origem Todas, Site e Olist, com PDV e digitadas somados, período numa barra e três pontinhos azuis", async () => {
    for (const w of [320, 390, 820, 1120, 1366]) {
      const p = await abrir({ width: w, height: 844 });
      await p.evaluate(() => { const P = (window as any).__painel, ol = (or: string, tot: number) => ({ ol: true, id: tot, n: String(tot), or, cli: "x", tel: "—", quando: "", tot, pag: "Pix", ent: "", sit: "", st: 3, dias: 0, min: 5, _em: Date.now() - 1000, _forma: "pix", _bairro: "", itens: [], _itens: [] });
        P.S.pedOl = [ol("PDV", 5000), ol("Olist", 7000)]; P.go("relatorios", ""); });
      expect(await p.locator("#main [data-ror]").allInnerTexts()).toEqual(["Todas", "Site", "Olist"]); expect(await p.locator("#main [data-rper]").allInnerTexts()).toEqual(["7 dias", "30 dias", "Este mês"]);
      const vendas = async () => Number((await p.innerText('[data-rmet="vendas"] b')).replace(/\D/g, "")), todas = await vendas();
      await p.click('[data-ror="Olist"]'); expect(await vendas()).toBe(12000); expect(await p.getAttribute('[data-ror="Olist"]', "aria-pressed")).toBe("true"); await foto(p, "rl-" + w);
      await p.click('[data-ror="Site"]'); expect(await vendas()).toBe(todas - 12000);
      await p.click('[data-rper="30"]'); expect(await p.locator("#main [data-rper].on").innerText()).toBe("30 dias"); expect(await p.innerText("#main")).toContain("vs. 30 dias anteriores");
      const m = await p.evaluate(() => ({ larg: document.documentElement.scrollWidth - innerWidth, alt: [...document.querySelectorAll("#main [data-ror], #main [data-rper]")].map((b: any) => [b.offsetHeight, b.scrollWidth - b.clientWidth]), pt: (document.querySelector("#main [data-tmais=rel]") as HTMLElement)?.offsetHeight ?? 0 }));
      expect(m.larg).toBeLessThanOrEqual(0); for (const [h, s] of m.alt) { expect(h).toBeGreaterThanOrEqual(42); expect(s).toBeLessThanOrEqual(0); }
      if (w <= 860) { expect(m.pt).toBe(54); await p.click("[data-tmais=rel]"); expect(await p.locator("#layer [data-plan=rel], #layer [data-act=exportar]").count()).toBe(2); }
      await p.context().close();
    }
    expect(erros).toEqual([]);
  }, 90_000);
});
