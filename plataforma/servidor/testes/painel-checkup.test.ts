// Checkup de 25/12 (Fernando): defeitos achados percorrendo o painel em tamanho de iPhone. Cada um tem a sua conferência aqui.
import { describe, it, expect, beforeAll, afterAll } from "vitest";
import { createRequire } from "node:module";
import { readFileSync, existsSync } from "node:fs";
import { resolve } from "node:path";
import { ambiente } from "./ambiente";
import worker from "../src/index";

const { chromium } = createRequire(import.meta.url)("playwright");
const PUB = resolve(__dirname, "../publico"), BASE = "https://drgiga-plataforma.teste";
const pronto = existsSync(resolve(PUB, "painel/index.html"));
let env: any, fim: any, nav: any, p: any;

beforeAll(async () => {
  if (!pronto) return;
  ({ env, fim } = await ambiente({ SETUP_TOKEN: "codigo-de-instalacao-teste" }));
  await worker.fetch(new Request(BASE + "/api/admin/instalar", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ setup: "codigo-de-instalacao-teste", nome: "Fernando Teste", email: "dono@exemplo.com", senha: "Senha-forte-123" }) }), env);
  nav = await chromium.launch();
  p = await (await nav.newContext({ viewport: { width: 390, height: 844 } })).newPage();
  await p.route("**/*", async (rt: any) => {
    const q = rt.request(), u = new URL(q.url());
    if (u.origin !== BASE) return rt.fulfill({ status: 404, body: "" });
    if (u.pathname.startsWith("/painel/")) {
      const f = resolve(PUB, "." + (u.pathname.endsWith("/") ? u.pathname + "index.html" : u.pathname));
      return existsSync(f) ? rt.fulfill({ status: 200, body: readFileSync(f), contentType: f.endsWith(".js") ? "application/javascript" : "text/html" }) : rt.fulfill({ status: 404, body: "" });
    }
    const r = await worker.fetch(new Request(q.url(), { method: q.method(), headers: q.headers(), body: q.postData() ?? undefined }), env);
    await rt.fulfill({ status: r.status, headers: Object.fromEntries(r.headers), body: Buffer.from(await r.arrayBuffer()) });
  });
  await p.goto(BASE + "/painel/");
  await p.waitForSelector("#rl-login");
  await p.fill("#rl-e", "dono@exemplo.com"); await p.fill("#rl-s", "Senha-forte-123"); await p.click("#rl-login form > button");
  await p.waitForSelector("#rl-faixa"); await p.waitForTimeout(500);
}, 120000);
afterAll(async () => { await nav?.close(); await fim?.(); });
const ir = (t: string, s = "") => p.evaluate(([t, s]: string[]) => { const q = (window as any).__painel; q.closeSheet(); q.go(t, s); }, [t, s]);

describe.skipIf(!pronto)("checkup do painel no iPhone", () => {
  it("Loja > Editar: o olhinho aparece inteiro e dá para tocar", async () => {
    await ir("vitrine");
    const r = await p.evaluate(() => [...document.querySelectorAll("#main .ljrow .ljeye")].map((e) => { const b = e.getBoundingClientRect(), c = e.closest(".rows")!.getBoundingClientRect(); return b.width >= 28 && b.right <= c.right; }));
    expect(r.length).toBeGreaterThan(5); expect(r.every(Boolean)).toBe(true);
  });

  it("Loja > Editar: nenhuma seção é mais larga que a tela", async () => {
    await ir("vitrine");
    const ids: string[] = await p.evaluate(() => [...document.querySelectorAll("#main [data-ljsel]")].map((e: any) => e.dataset.ljsel));
    expect(ids).toContain("rodape");
    for (const id of ids) {
      await p.evaluate((id: string) => { const q = (window as any).__painel; q.S.ljSel = null; q.go("vitrine", ""); (document.querySelector(`#main [data-ljsel="${id}"]`) as any).click(); }, id);
      const sobra = await p.evaluate(() => { const c = document.querySelector(".ljpanel")!; return c.scrollWidth - c.clientWidth; });
      expect({ id, sobra }).toEqual({ id, sobra: 0 });
    }
  });

  it("menu da seção: opções uma por linha, na largura da janela", async () => {
    await p.evaluate(() => { const q = (window as any).__painel; q.S.ljSel = null; q.go("vitrine", ""); (document.querySelector('#main [data-ljsel="s_banners"]') as any).click(); (document.querySelector("[data-ljsecm]") as any).click(); });
    const r = await p.evaluate(() => [...document.querySelectorAll("#layer [data-ljsec]")].map((e) => { const b = e.getBoundingClientRect(); return b.width > 300 && b.height >= 44; }));
    expect(r.length).toBeGreaterThan(1); expect(r.every(Boolean)).toBe(true);
  });

  it("Financeiro > Receber de quem: a inicial do cliente é um círculo; Dados da loja: a etiqueta Agora não estica", async () => {
    await p.evaluate(() => { const q = (window as any).__painel; q.closeSheet(); q.S.pedidos = [{ n: 1, cli: "Maria Teste", tot: 1000, st: 0, pg: "aguardando", pag: "Pix", ent: "Retirada", itens: [], quando: "Hoje", _em: Date.now() }]; q.go("receber", ""); (document.querySelector("[data-fnpick]") as any).click(); });
    const c = await p.evaluate(() => { const b = document.querySelector("#layer .clav")!.getBoundingClientRect(); return [b.width, b.height]; });
    expect(c[0]).toBe(c[1]);
    await ir("mais", "loja");
    expect(await p.evaluate(() => document.querySelector(".lst.on .bd")!.getBoundingClientRect().width)).toBeLessThan(90);
  });

  it("Financeiro > Receber de quem: o pedido mais novo vem em cima, mesmo com conta vencida, Pix atrasado e dinheiro com entregador", async () => {
    const r = await p.evaluate(() => {
      const q = (window as any).__painel, antes = q.S.pedidos; q.closeSheet();
      const o = (n: number, x: any) => ({ n, cli: "Cliente " + n, tot: 1000, st: 0, pg: "aguardando", pag: "Pix", ent: "Retirada", itens: [], quando: "Hoje", min: 5, _em: Date.now(), ...x });
      q.S.pedidos = [o(1003, { min: 900 }), o(1005, { pag: "Cartão" }), o(1001, { vence: "2020-01-01" }), o(1004, { pg: "pago" }), o(1006, {}), o(1002, { pag: "Dinheiro", comEnt: "João" })];
      q.go("receber", ""); (document.querySelector("[data-fnpick]") as any).click();
      const L = [...document.querySelectorAll("#layer [data-rcb]")].map((e: any) => [e.dataset.rcb, e.textContent]);
      q.closeSheet(); q.S.pedidos = antes; q.render(); return L;
    });
    expect(r.map((x: any) => x[0])).toEqual(["1006", "1005", "1003", "1002", "1001"]);
    expect(r[2][1]).toContain("Pix atrasado"); expect(r[4][1]).toContain("Venceu"); // o aviso de atraso continua na linha
  });

  it("sino: mostra os pedidos novos, sem interruptor que não funciona", async () => {
    await p.evaluate(() => (document.querySelector(".top .bell[aria-label='Notificações']") as any).click());
    const t = await p.evaluate(() => document.querySelector("#layer [role=dialog]")!.textContent);
    expect(t).toContain("1 pedido novo"); expect(t).toContain("Maria Teste"); expect(t).not.toContain("Como avisar");
  });

  it("nada de texto de exemplo: plural certo, sem 0% inventado, sem carrinho de exemplo, sem foto velha da loja", async () => {
    await p.evaluate(() => { const q = (window as any).__painel; q.closeSheet(); q.S.pend = ["a", "b"]; q.go("inicio", ""); });
    const t = await p.evaluate(() => document.querySelector("#main")!.textContent);
    expect(t).toContain("2 alterações para publicar"); expect(t).not.toContain("↑ 0%");
    await p.evaluate(() => { (window as any).__painel.S.pend = []; });
    await ir("clientes"); expect(await p.locator('#main [data-clmodo="carr"]').count()).toBe(0);
    await p.evaluate(() => { const q = (window as any).__painel; q.S.vmode = "loja"; q.S.vdev = "pc"; q.go("vitrine", ""); });
    expect(await p.locator("[data-ljfoto]").count()).toBe(0);
  });

  it("ao rolar, o topo e a barra de selecionados ficam embaixo da faixa, não atrás dela", async () => {
    const medir = (sel: string) => p.evaluate((sel: string) => { const e = document.querySelector(sel)!.getBoundingClientRect(), f = document.querySelector("#rl-faixa")!.getBoundingClientRect(); return { topo: e.top - f.bottom, base: e.bottom - f.bottom }; }, sel);
    const rolar = async () => { await p.evaluate(() => { document.querySelector("#main")!.insertAdjacentHTML("beforeend", '<div style="height:3000px"></div>'); document.querySelector("#rol")!.scrollTop = 500; scrollTo(0, 500); }); await p.waitForTimeout(150); };
    await ir("clientes"); await rolar();
    expect((await medir(".top")).base).toBeLessThanOrEqual(0);
    await p.setViewportSize({ width: 1366, height: 768 }); await p.waitForTimeout(500);
    await ir("clientes"); await p.evaluate(() => document.querySelector("#main")!.insertAdjacentHTML("afterbegin", '<div class="clselb" id="t-sel">2 selecionados</div>')); await rolar();
    expect((await medir("#t-sel")).topo).toBeGreaterThan(56);
    expect(Math.abs((await medir(".top")).topo)).toBeLessThan(1);
    await p.setViewportSize({ width: 390, height: 844 });
  });

  it("clientes marcados e algo a publicar: a faixa Publicar não cobre os botões da seleção", async () => {
    await p.evaluate(() => { const q = (window as any).__painel; q.S.pend = ["a"]; q.go("clientes", ""); });
    await p.waitForTimeout(400);
    await p.evaluate(() => document.querySelector("#main")!.insertAdjacentHTML("beforeend", '<div class="clselb" style="height:100px"></div>'));
    const r = await p.evaluate(() => document.querySelector("#pub")!.getBoundingClientRect().top - document.querySelector(".clselb")!.getBoundingClientRect().bottom);
    expect(r).toBeGreaterThanOrEqual(0);
    await p.evaluate(() => { const q = (window as any).__painel; q.S.pend = []; q.go("inicio", ""); });
  });

  it("sem as configurações da loja, a tela avisa em vez de mostrar cupom e texto de exemplo", async () => {
    await p.route("**/api/admin/config", (rt: any) => rt.fulfill({ status: 500, contentType: "application/json", body: '{"erro":"fora do ar"}' }));
    await p.goto(BASE + "/painel/?r=1"); await p.waitForSelector("#rl-faixa");
    for (const [t, s] of [["vitrine", ""], ["vendas", ""], ["mais", "entrega"], ["mais", "pagamento"], ["mais", "loja"]]) {
      await ir(t, s);
      expect({ t, s, avisa: await p.locator("#main [data-cfgdenovo]").count() }).toEqual({ t, s, avisa: 1 });
    }
    await ir("pedidos"); expect(await p.locator("#main [data-cfgdenovo]").count()).toBe(0);
    await p.evaluate(() => { (window as any).__painel.closeSheet(); document.body.insertAdjacentHTML("beforeend", '<button data-act="novoCupom" id="t-cup">x</button>'); (document.querySelector("#t-cup") as any).click(); });
    expect(await p.locator("#layer [role=dialog]").count()).toBe(0);
    expect(await p.evaluate(() => document.body.textContent)).toContain("As configurações da loja não carregaram");
    await p.unroute("**/api/admin/config"); await ir("vendas"); await p.click("#main [data-cfgdenovo]");
    await p.waitForSelector("#rl-faixa"); await ir("vendas"); expect(await p.locator("#main [data-cfgdenovo]").count()).toBe(0);
  }, 30000);
});
