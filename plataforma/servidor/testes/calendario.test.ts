// Janela "Escolher datas" nos filtros do painel (Fernando, 02/01/2027): Pedidos, Vendas e Contas em aberto. Clientes está em clientes-dia.test.ts.
// Servidor de verdade no banco local. Rode antes: ./montar-painel.sh
import { describe, it, expect, beforeAll, afterAll } from "vitest";
import { createRequire } from "node:module";
import { readFileSync, existsSync } from "node:fs";
import { resolve, join } from "node:path";
import { ambiente } from "./ambiente";
import worker from "../src/index";
import { importar } from "../src/catalogo";
import { diasNoCalendario } from "./calendario-escolha";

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
const itens = [{ productId: Number(comSabor.id), flavor: sabor.l, qty: 2, unitCents: 9990, name: "x", sku: "SKU-SABOR" }, { productId: Number(semSabor.id), flavor: null, qty: 1, unitCents: 5000, name: "y", sku: "SKU-UNICO" }];


describe.skipIf(!existsSync(resolve(PUB, "painel/index.html")))("Janela Escolher datas", () => {
  let cookie = ""; const erros: string[] = [];
  async function abrir(tam = { width: 390, height: 844 }, tela = "receber", falta = "") {
    const p = await (await nav.newContext({ viewport: tam, timezoneId: "America/Recife", deviceScaleFactor: FOTOS ? 2 : 1 })).newPage();
    p.setDefaultTimeout(15000); p.on("pageerror", (e: any) => erros.push(String(e)));
    await p.route("**/*", async (rt: any) => {
      const q = rt.request(), u = new URL(q.url()); if (u.origin !== BASE || falta && u.pathname.endsWith(falta)) return rt.fulfill({ status: 404, body: "" });
      if (u.pathname.startsWith("/painel/")) { const f = resolve(PUB, "." + (u.pathname.endsWith("/") ? u.pathname + "index.html" : u.pathname)); return existsSync(f) ? rt.fulfill({ body: readFileSync(f), contentType: f.endsWith(".js") ? "application/javascript" : f.endsWith(".html") ? "text/html; charset=utf-8" : "application/octet-stream" }) : rt.fulfill({ status: 404, body: "" }); }
      const s = await worker.fetch(new Request(q.url(), { method: q.method(), headers: { ...q.headers(), Cookie: cookie }, body: q.postData() ?? undefined }), env), corpo = Buffer.from(await s.arrayBuffer());
      await rt.fulfill({ status: s.status, headers: Object.fromEntries(s.headers), body: corpo });
    });
    await p.goto(BASE + "/painel/#" + tela); await p.waitForSelector(tela === "receber" ? ".clgoals" : ".nv-et, .nv-col"); await p.waitForFunction(() => (window as any).__painel?.S.pedidos.every((x: any) => x.real));
    return p;
  }
  const foto = async (p: any, n: string) => { if (FOTOS) { await p.waitForTimeout(600); await p.screenshot({ path: join(FOTOS, n + ".png") }); } };
  const base = { subtotalCents: 24980, totalCents: 24980, items: itens };
  beforeAll(async () => {
    const r = await worker.fetch(new Request(BASE + "/api/admin/entrar", { method: "POST", headers: J, body: JSON.stringify({ email: "d@exemplo.com", senha: "Senha-forte-123" }) }), env); cookie = r.headers.get("Set-Cookie")!.split(";")[0];
  });


  const dia = (n: number) => new Date(Date.now() - 3 * 3600e3 - n * 86400e3).toISOString().slice(0, 10), mesDe = (s: string) => s.slice(0, 7);
  const curto = (s: string) => s.slice(8) + "/" + s.slice(5, 7); // o ano só aparece em data distante
  const ver = (p: any) => p.innerText("[data-cok]"), marc = (p: any) => p.$$eval(".calx :is(.i,.e,.m) [data-cd]", (l: any[]) => l.map((x) => x.dataset.cd)), toque = async (p: any, d: string) => { await p.locator(".calx [data-cs]").last().selectOption(mesDe(d)); await p.click(`.calx [data-cd="${d}"]`); };
  const vendas = async (p: any) => { await p.click("[data-fnhoje]"); await p.click('[data-feop="fi"]'); }, INT = '[data-fef="q|int"]';
  const contas = async (p: any) => { await p.click('[data-fngo^="ab|"]'); await p.click("[data-fnop=f]"); };
  beforeAll(async () => {
    // pedidos pagos há 2, 5 e 40 dias, e uma conta em aberto que vence daqui a 20 dias
    for (const [i, d] of [[1, 2], [2, 5], [3, 40]]) { const x = await enviar({ ref: "820" + i, name: "Pessoa " + i, phone: "(81) 98888-200" + i, delivery: "retirada", paymentMethod: "pix", ...base }), em = new Date(Date.now() - d * 86400e3).toISOString();
      await env.DB.prepare("UPDATE pedidos SET situacao='retirado', pagamento_status='pago', criado_em=? WHERE id=?").bind(em, x.id).run();
      await env.DB.prepare("INSERT INTO recebimentos (pedido_id, valor, forma, recebido_em, por, criado_em) VALUES (?,24980,'Pix',?,'dono',?)").bind(x.id, dia(d) + "T12:00", em).run(); }
    const ab = await enviar({ ref: "8209", name: "Conta Futura", delivery: "retirada", paymentMethod: "pix", ...base }); await env.DB.prepare("UPDATE pedidos SET vence_em=? WHERE id=?").bind(dia(-20), ab.id).run();
  });

  it("Vendas: dois toques fazem o período, a conta anda junto, Voltar não muda nada e Ver aplica", async () => {
    const p = await abrir(); await vendas(p); const antes = await p.innerText(".feh"); await p.click(INT); expect(await p.locator("#feDe").count()).toBe(0); await foto(p, "cal-vendas-0");
    await toque(p, dia(5)); expect(await marc(p)).toEqual([dia(5)]); expect(await ver(p)).toBe("Ver 1 venda"); expect(await p.innerText(".cald")).toContain("Só esse dia?"); await foto(p, "cal-vendas-1");
    await toque(p, dia(1)); expect(await ver(p)).toBe("Ver 2 vendas"); expect(await p.innerText(".cald")).toBe("5 dias escolhidos"); await foto(p, "cal-vendas-2");
    await p.click(".calx .cjo[data-cv]"); expect(await p.locator(".calx").count()).toBe(0); expect(await p.innerText(".feh")).toBe(antes); expect(await p.getAttribute('[data-fef="q|hoje"]', "aria-pressed")).toBe("true");
    // de trás para a frente também vale
    await p.click(INT); await toque(p, dia(1)); await toque(p, dia(5)); expect(await p.innerText(".cald")).toBe("5 dias escolhidos"); await p.click("[data-cok]");
    expect(await p.innerText(".feh")).toContain("2 vendas"); expect(await p.innerText(".fnfx")).toContain(`${curto(dia(5))} a ${curto(dia(1))}`); expect(await p.locator(".fnpan").count()).toBe(0);
    // de novo: abre com o período marcado; o terceiro toque recomeça e um dia só vale por ele
    await p.click('[data-feop="fi"]'); expect(await p.innerText(INT)).toBe(`${curto(dia(5))} a ${curto(dia(1))}`); await foto(p, "cal-vendas-3"); await p.click(INT); expect(await p.innerText(".cald")).toBe("5 dias escolhidos");
    await toque(p, dia(2)); expect(await ver(p)).toBe("Ver 1 venda"); await p.click("[data-cok]"); expect(await p.innerText(".fnfx")).toContain(curto(dia(2))); expect(await p.innerText(".feh")).toContain("1 venda");
    expect(await p.evaluate(() => history.state?.cal)).toBeFalsy(); await p.context().close(); expect(erros).toEqual([]);
  }, 60_000);

  it("atalhos, Limpar, mudar só uma ponta, mês pela lista e dias que ainda não chegaram", async () => {
    const p = await abrir(); await vendas(p); await p.click(INT); const pontas = () => p.$$eval(".calp b", (l: any[]) => l.map((x) => x.textContent));
    await p.click('[data-ca="1"]'); expect(await p.innerText(".cald")).toBe("30 dias escolhidos"); expect(await ver(p)).toBe("Ver 2 vendas"); expect(await p.getAttribute('[data-ca="1"]', "aria-pressed")).toBe("true");
    await p.click('[data-ca="3"]'); const [a, b] = await p.evaluate(() => { const d = new Date(), f = (x: Date) => `${x.getFullYear()}-${String(x.getMonth() + 1).padStart(2, "0")}-${String(x.getDate()).padStart(2, "0")}`; return [f(new Date(d.getFullYear(), d.getMonth() - 1, 1)), f(new Date(d.getFullYear(), d.getMonth(), 0))]; });
    expect(await marc(p)).toEqual(Array.from({ length: +b.slice(8) }, (_, i) => a.slice(0, 8) + String(i + 1).padStart(2, "0")));
    // tocar em "Até" troca só o fim; em "De", só o começo
    await p.click('[data-cf="ate"]'); await p.click(`[data-cd="${a.slice(0, 8)}20"]`); await p.click('[data-cf="de"]'); await p.click(`[data-cd="${a.slice(0, 8)}11"]`); expect(await p.innerText(".cald")).toBe("10 dias escolhidos");
    await p.click("[data-cl]"); expect(await pontas()).toEqual(["Toque no dia", "—"]); expect(await p.locator(".calx [data-cl]:visible").count()).toBe(0);
    await p.locator("[data-cs]").selectOption(mesDe(dia(0))); expect(await p.locator('[data-cm="1"]').isDisabled()).toBe(true); for (const d of await p.$$eval("[data-cd]", (l: any[]) => l.map((x) => [x.dataset.cd, x.disabled]))) expect(d[1]).toBe(d[0] > dia(0));
    const alto = () => p.evaluate(() => document.querySelector(".calm")!.getBoundingClientRect().y), y = await alto(); for (let i = 0; i < 8; i++) { await p.click('[data-cm="-1"]'); expect(await alto()).toBe(y); } await p.locator("[data-cs]").selectOption(mesDe(dia(0)));
    await p.click('[data-cm="-1"]'); expect(await p.locator("[data-cd]").first().getAttribute("data-cd")).toBe(a);
    await p.context().close(); expect(erros).toEqual([]);
  }, 60_000);

  it("Pedidos: conta com os outros filtros marcados, o botão mostra as datas; Sem filtro tira", async () => {
    const p = await abrir(undefined, "pedidos"); await p.click("[data-pfopen]"); await p.click('[data-pfk="pg|Pix"]'); const DT = '[data-pfk="per|datas"]'; await p.click(DT); expect(await p.locator("#pfDe").count()).toBe(0);
    await toque(p, dia(40)); await toque(p, dia(5)); expect(await ver(p)).toBe("Ver 2 pedidos"); await foto(p, "cal-pedidos"); await p.click(".calx .cjb"); expect(await p.locator("#layer .sheet").count()).toBe(1); expect(await p.getAttribute(DT, "aria-pressed")).toBe("false"); expect(await p.getAttribute('[data-pfk="pg|Pix"]', "aria-pressed")).toBe("true");
    await p.click(DT); await toque(p, dia(40)); await toque(p, dia(5)); await p.click("[data-cok]"); expect(await p.locator("#layer .sheet, .calx").count()).toBe(0); expect(await p.locator("#main .pcard").count()).toBe(2); expect(await p.innerText(".fchips")).toContain(`${curto(dia(40))} a ${curto(dia(5))}`);
    await p.click("[data-pfopen]"); expect(await p.innerText(DT)).toBe(`${curto(dia(40))} a ${curto(dia(5))}`); await foto(p, "cal-pedidos-botao"); await p.click('[data-pfk="per|"]'); expect(await p.innerText(DT)).toBe("Escolher datas");
    // limpar dentro do calendário e tocar em Ver tira o período
    await p.click(DT); await p.click('[data-ca="0"]'); await p.click("[data-cl]"); await p.click("[data-cok]"); expect(await p.innerText(".fchips")).not.toMatch(/\d\d\/\d\d/); await p.context().close(); expect(erros).toEqual([]);
  }, 60_000);

  it("Contas em aberto: vencimento aceita dia que ainda não chegou", async () => {
    const p = await abrir(); await contas(p); await p.click('[data-fnq="int"]'); expect(await p.innerText(".calx .cjh small")).toBe("Contas · Vencimento"); await toque(p, dia(-19)); expect(await ver(p)).toBe("Ver 0 contas"); await toque(p, dia(-21)); expect(await ver(p)).toBe("Ver 1 conta"); await foto(p, "cal-contas");
    await p.click("[data-cok]"); expect(await p.innerText("#main .rclist")).toContain("Conta Futura"); expect(await p.innerText(".fnfx")).toContain(`Vencimento: ${curto(dia(-19))} a ${curto(dia(-21))}`); expect(await p.locator(".fnpan").count()).toBe(0); await p.context().close(); expect(erros).toEqual([]);
  }, 60_000);

  it("voltar do aparelho e Esc fecham só o calendário; tela que se redesenha não o fecha", async () => {
    const p = await abrir(undefined, "pedidos"); await p.click("[data-pfopen]"); await p.click('[data-pfk="per|datas"]'); await toque(p, dia(5)); await p.evaluate(() => (window as any).__painel.render()); expect(await marc(p)).toEqual([dia(5)]);
    await p.goBack(); await p.waitForSelector(".calx", { state: "detached" }); expect(await p.locator("#layer .sheet").count()).toBe(1); await p.goBack(); await p.waitForSelector("#layer .sheet", { state: "detached" }); expect(new URL(p.url()).hash).toBe("#pedidos");
    await p.click("[data-pfopen]"); await p.click('[data-pfk="per|datas"]'); await p.keyboard.press("Escape"); expect(await p.locator(".calx").count()).toBe(0); expect(await p.locator("#layer .sheet").count()).toBe(1); await p.waitForTimeout(200);
    await p.goBack(); await p.waitForSelector("#layer .sheet", { state: "detached" }); expect(new URL(p.url()).hash).toBe("#pedidos"); await p.context().close();
    const q = await abrir(); await vendas(q); await q.click(INT); await q.goBack(); await q.waitForSelector(".calx", { state: "detached" }); expect(await q.locator(".feh").count()).toBe(1); expect(await q.locator(".fnpan").count()).toBe(1); await q.context().close(); expect(erros).toEqual([]);
  }, 60_000);

  it("cabe do celular pequeno ao computador, com botões de tamanho de dedo", async () => {
    for (const [width, height] of [[320, 568], [390, 844], [820, 1100], [1366, 768]]) {
      const p = await abrir({ width, height }); await vendas(p); await p.click(INT); await p.click('[data-ca="1"]'); await foto(p, "cal-larg-" + width);
      const m = await p.evaluate(() => { const c = document.querySelector(".calx>div") as HTMLElement, r = c.getBoundingClientRect(), b = [...c.querySelectorAll(".calg button,.calm>button,.calat button,.calp button,.cjb,.cjo")].map((x: any) => [x.offsetWidth, x.offsetHeight]); return { x: r.x, d: innerWidth - r.right, y: r.y, baixo: innerHeight - r.bottom, sobra: c.scrollWidth - c.clientWidth, rola: c.scrollHeight - c.clientHeight, meses: c.querySelectorAll(".calg").length, menor: Math.min(...b.map((z) => z[1])), estreito: Math.min(...b.map((z) => z[0])) }; });
      expect(m.x).toBeGreaterThanOrEqual(0); expect(m.d).toBeGreaterThanOrEqual(0); expect(m.y).toBeGreaterThanOrEqual(0); expect(m.baixo).toBeGreaterThanOrEqual(0); expect(m.sobra).toBeLessThanOrEqual(0); expect(m.menor).toBeGreaterThanOrEqual(44); expect(m.estreito).toBeGreaterThanOrEqual(width < 390 ? 40 : 44); expect(m.meses).toBe(width > 860 ? 2 : 1); if (width !== 320) expect(m.rola).toBeLessThanOrEqual(0);
      await p.context().close();
    }
    expect(erros).toEqual([]);
  }, 90_000);

  it("puxar para baixo fecha só o calendário, sem recarregar o painel nem fechar a janela de baixo", async () => {
    const p = await abrir(); const cdp = await p.context().newCDPSession(p); await cdp.send("Emulation.setTouchEmulationEnabled", { enabled: true });
    const puxa = async (sel: string, d: number) => { await p.waitForTimeout(300); const r = await p.locator(sel).boundingBox(), x = r.x + r.width / 2, y = r.y + r.height / 2, t = (type: string, yy?: number) => cdp.send("Input.dispatchTouchEvent", { type, touchPoints: yy === undefined ? [] : [{ x, y: yy }] }); await t("touchStart", y); for (let i = 1; i <= 8; i++) await t("touchMove", y + d * i / 8); await t("touchEnd"); await p.waitForTimeout(350); };
    await p.evaluate(() => { (window as any).__vivo = 1; }); const vivo = () => p.evaluate(() => (window as any).__vivo === 1); p.on("dialog", (d: any) => { erros.push("perguntou: " + d.message()); d.dismiss(); });
    await contas(p); await p.click('[data-fnq="int"]'); await p.click('[data-ca="0"]');
    await puxa(".calx .cald", 200); expect(await vivo()).toBe(true); expect(await p.locator(".calx").count()).toBe(1); expect(await p.locator("#rl-puxar").count()).toBe(0); // pelo meio: nada acontece
    await puxa(".calx h2", 50); expect(await p.locator(".calx").count()).toBe(1); await puxa(".calx h2", 200); expect(await p.locator(".calx").count()).toBe(0); expect(await vivo()).toBe(true); expect(await p.locator(".fnpan").count()).toBe(1);
    await p.evaluate(() => (window as any).__painel.go("pedidos", "")); await p.click("[data-pfopen]"); await p.click('[data-pfk="per|datas"]'); await puxa(".calx .grab", 220); expect(await p.locator(".calx").count()).toBe(0); expect(await p.locator("#layer .sheet").count()).toBe(1); expect(await vivo()).toBe(true);
    await p.context().close(); expect(erros).toEqual([]);
  }, 60_000);

  it("valor inválido no filtro: o painel fica aberto com o erro e já com as datas novas", async () => {
    const p = await abrir(); await vendas(p); await p.fill("#feV0", "50"); await p.fill("#feV1", "10"); await p.click(INT); await toque(p, dia(5)); await toque(p, dia(1)); await p.click("[data-cok]"); expect(await p.innerText(INT)).toBe(`${curto(dia(5))} a ${curto(dia(1))}`); expect(await p.locator("#feV1.err").count()).toBe(1);
    await p.click("[data-fnhome]"); await contas(p); await p.fill("#fnVde", "50"); await p.fill("#fnVate", "10"); await p.click('[data-fnq="int"]'); await toque(p, dia(5)); await toque(p, dia(1)); await p.click("[data-cok]"); expect(await p.innerText('[data-fnq="int"]')).toBe(`${curto(dia(5))} a ${curto(dia(1))}`); expect(await p.locator("#fnVate.err").count()).toBe(1); expect(await p.inputValue("#fnVde")).toBe("50");
    await p.context().close(); expect(erros).toEqual([]);
  }, 60_000);

  it("sem o arquivo do calendário, os campos de data antigos continuam valendo", async () => {
    const p = await abrir(undefined, "receber", "/calendario.js"); await vendas(p); await p.click(INT); await p.fill("#feDe", dia(5)); await p.fill("#feAte", dia(1)); await p.click("[data-fever]"); expect(await p.innerText(".feh")).toContain("2 vendas");
    await p.click("[data-fnhome]"); await contas(p); await p.click('[data-fnq="int"]'); expect(await p.locator("#fnDe").count()).toBe(1); await p.evaluate(() => (window as any).__painel.go("pedidos", "")); await p.click("[data-pfopen]"); await p.click('[data-pfk="per|datas"]'); await p.fill("#pfDe", dia(40)); await p.fill("#pfAte", dia(5)); await p.click("[data-pfok]"); expect(await p.locator("#main .pcard").count()).toBe(2);
    await p.context().close(); expect(erros).toEqual([]);
  }, 60_000);
});
