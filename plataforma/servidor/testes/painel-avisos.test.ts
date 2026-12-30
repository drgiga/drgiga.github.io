// Sino e aviso no celular na tela do painel (26/12). Rode antes: ./montar-painel.sh
// O aparelho é imitado (o navegador do teste não tem serviço de aviso); o envio de verdade está em avisos.test.ts.
import { describe, it, expect, beforeAll, afterAll } from "vitest";
import { createRequire } from "node:module";
import { readFileSync, existsSync } from "node:fs";
import { resolve } from "node:path";
const { chromium } = createRequire(import.meta.url)("playwright");
const PUB = resolve(__dirname, "../publico"), BASE = "https://drgiga-plataforma.teste", FOTO = process.env.FOTO;
const DADOS = JSON.parse(readFileSync(resolve(__dirname, "./amostra/dados.json"), "utf8"));
const pronto = existsSync(resolve(PUB, "painel/index.html"));
let nav: any;
const ped = (numero: number, situacao: string, forma: string, pago = false) => ({ id: "DG" + numero, numero, situacao, pagamento_forma: forma, pagamento_status: pago ? "pago" : "pendente", parcelas: 1, entrega: "retirada", endereco: null, subtotal: 25990, desconto: 0, desconto_pix: 0, frete: 0, total: 25990, nome: "Cliente " + numero, telefone: "81999998888", itens: [], criado_em: new Date().toISOString(), atualizado_em: new Date().toISOString(), teste: 0 });

async function abrir(o: { ua?: string; aparelho?: boolean; caminho?: string; atraso?: number; semSw?: boolean } = {}) {
  const s = { pedidos: [ped(1, "aguardando_pagamento", "pix"), ped(2, "pago", "pix", true), ped(3, "novo", "dinheiro"), ped(4, "novo", "pix")], marca: "1", tipos: { pago: true, dinheiro: true, whatsapp: false } as any, aparelhos: [{ id: 9, fim: "outro", nome: "Android", dono: "Lia", desde: "2026-12-20T12:00:00Z", ultimo: null, erro: null }] as any[], leituras: 0, mandou: [] as any[] };
  const ctx = await nav.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: FOTO ? 2 : 1, serviceWorkers: "block", ...(o.ua ? { userAgent: o.ua } : {}) }), p = await ctx.newPage(), erros: string[] = [];
  p.on("pageerror", (e: any) => erros.push(String(e)));
  await p.addInitScript(([tem, semSw]: boolean[]) => {
    const w = window as any, ep = "https://web.push.apple.com/este-aparelho-de-teste-1234567890";
    if (!tem) { delete w.PushManager; return; }
    let sub: any = null; const faz = () => ({ endpoint: ep, options: {}, toJSON: () => ({ endpoint: ep, keys: { p256dh: "x", auth: "y" } }), unsubscribe: async () => { sub = null; return true; } });
    const reg = { pushManager: { getSubscription: async () => sub, subscribe: async () => (sub = faz()) } };
    const ouvintes: any[] = []; w.__sw = (data: any) => ouvintes.forEach((f) => f({ data }));
    Object.defineProperty(navigator, "serviceWorker", { value: { register: async () => { if (semSw) throw new Error("não registrou"); return reg; }, addEventListener: (_: string, f: any) => ouvintes.push(f) } });
    w.PushManager = function () {}; w.Notification = { permission: "default", requestPermission: async () => (w.Notification.permission = "granted") };
  }, [o.aparelho !== false, !!o.semSw]);
  await ctx.route("**/*", async (r: any) => {
    const u = new URL(r.request().url()), m = r.request().method(), j = (x: any, status = 200) => r.fulfill({ status, contentType: "application/json", body: JSON.stringify(x) }).catch(() => {});
    if (u.origin !== BASE) return r.abort();
    const c = u.pathname, b = m === "GET" ? null : JSON.parse(r.request().postData() || "{}");
    if (c.startsWith("/api/admin/avisos") && b) s.mandou.push([m, c.slice(17), b]);
    const sit = () => ({ chave: "BA", tipos: s.tipos, aparelhos: s.aparelhos });
    if (c === "/api/admin/avisos") { if (b) Object.assign(s.tipos, b); return j(sit()); }
    if (c === "/api/admin/avisos/marca") return j({ marca: s.marca });
    if (c === "/api/admin/avisos/aparelho") { s.aparelhos.push({ id: 10, fim: b.sub.endpoint.slice(-24), nome: b.nome, dono: "Fernando", desde: "2026-12-26T12:00:00Z", ultimo: null, erro: null }); return j(sit()); }
    if (c === "/api/admin/avisos/remover") { s.aparelhos = s.aparelhos.filter((a) => a.id !== b.id && !(b.endpoint || "").endsWith(a.fim)); return j({ ok: true }); }
    if (c === "/api/admin/avisos/teste") return j({ ok: true });
    if (c === "/api/admin/eu") return j({ nome: "Fernando", email: "dono@exemplo.com", papel: "dono" });
    if (c === "/api/admin/config") return j({ config: DADOS.config, publicar: true });
    if (c === "/api/admin/produtos") return j({ itens: [], categorias: [] });
    if (c === "/api/admin/pedidos") { s.leituras++; return j({ itens: s.pedidos, situacoes: {}, agora: new Date().toISOString() }); }
    if (c.startsWith("/api/")) return j({ itens: [] });
    if (o.atraso && c.endsWith("/avisos.js")) await new Promise((ok) => setTimeout(ok, o.atraso));
    const f = resolve(PUB, "." + (c.endsWith("/") ? c + "index.html" : c));
    return existsSync(f) ? r.fulfill({ path: f }) : r.fulfill({ status: 404, body: "" });
  });
  await p.goto(BASE + (o.caminho ?? "/painel/")); await p.waitForSelector("#rl-faixa");
  return { p, s, erros, fim: () => ctx.close() };
}
const sino = (p: any) => p.locator("#bellN").innerText();
beforeAll(async () => { if (pronto) nav = await chromium.launch(); });
afterAll(async () => { await nav?.close(); });

describe.skipIf(!pronto)("sino e aviso no celular", () => {
  it("o sino conta só pago e em dinheiro; ligar o WhatsApp soma; esperando pagamento nunca entra", async () => {
    const { p, s, erros, fim } = await abrir(); await expect.poll(() => sino(p)).toBe("2");
    await p.click("#bell"); await p.waitForSelector("[data-avz=eu]");
    expect(await p.locator("#layer .nt-i").allInnerTexts()).toEqual([expect.stringContaining("Cliente 2"), expect.stringContaining("Cliente 3")]);
    if (FOTO) await p.screenshot({ path: FOTO + "/sino-desligado.png" });
    await p.locator("[data-avz=whatsapp]").check({ force: true }); await expect.poll(() => sino(p)).toBe("3"); expect(s.mandou.at(-1)).toEqual(["PUT", "", { whatsapp: true }]);
    expect(erros).toEqual([]); await fim();
  });
  it("liga neste aparelho, testa, remove outro aparelho e desliga; ao sair, para de avisar", async () => {
    const { p, s, erros, fim } = await abrir(); await p.click("#bell"); await p.waitForSelector("[data-avz=eu]:enabled", { state: "attached" });
    await p.locator("[data-avz=eu]").check({ force: true }); await p.waitForSelector("[data-avzt]:enabled"); expect(s.aparelhos).toHaveLength(2);
    if (FOTO) { await p.waitForTimeout(3500); await p.locator("[data-avz=whatsapp]").scrollIntoViewIfNeeded(); await p.screenshot({ path: FOTO + "/sino-ligado.png" }); }
    await p.click("[data-avzt]"); await expect.poll(() => s.mandou.at(-1)[1]).toBe("/teste"); await p.waitForSelector("[data-avzt]:enabled");
    await p.click("[data-avzx='9']"); await expect.poll(() => s.aparelhos.length).toBe(1); await expect.poll(() => p.locator("[data-avzx]").count()).toBe(0);
    await p.locator("[data-avz=eu]").uncheck({ force: true }); await expect.poll(() => s.aparelhos.length).toBe(0); await p.waitForSelector("[data-avz=eu]:enabled", { state: "attached" });
    await p.locator("[data-avz=eu]").check({ force: true }); await expect.poll(() => s.aparelhos.length).toBe(1); await p.waitForSelector("[data-avzt]:enabled");
    await p.evaluate(() => (window as any).__avisosSair()); expect(s.aparelhos).toHaveLength(0);
    expect(erros).toEqual([]); await fim();
  });
  it("pedido que entra com o painel aberto aparece sozinho, menos enquanto a pessoa mexe; tocar no aviso abre o pedido", async () => {
    const { p, s, erros, fim } = await abrir(); await expect.poll(() => sino(p)).toBe("2"); await p.waitForTimeout(300);
    const antes = s.leituras; s.pedidos.unshift(ped(5, "pago", "cartao", true)); s.marca = "2";
    await p.mouse.click(5, 400); await p.evaluate(() => (window as any).__sw({ aviso: "novo" })); await p.waitForTimeout(500); expect(s.leituras).toBe(antes);
    await p.waitForTimeout(5000); await p.evaluate(() => (window as any).__sw({ aviso: "novo" })); await expect.poll(() => sino(p)).toBe("3");
    await p.evaluate(() => (window as any).__sw({ aviso: "abrir", pedido: "5" })); await expect.poll(() => p.locator("#layer").innerText()).toMatch(/Cliente 5/);
    expect(erros).toEqual([]); await fim();
  });
  it("internet lenta: o arquivo do sino chega depois do painel pronto e começa sozinho", async () => {
    const { p, erros, fim } = await abrir({ atraso: 3000 }); await expect.poll(() => sino(p), { timeout: 10_000 }).toBe("2");
    await p.click("#bell"); await p.waitForSelector("[data-avz=eu]:enabled", { state: "attached" }); expect(erros).toEqual([]); await fim();
  });
  it("aparelho que não prepara o aviso: diz o motivo em vez de travar a chave calada", async () => {
    const { p, erros, fim } = await abrir({ semSw: true }); await expect.poll(() => sino(p)).toBe("2"); await p.click("#bell"); await p.waitForSelector("[data-avz=eu]", { state: "attached" });
    expect(await p.locator("#avz").innerText()).toMatch(/Feche o painel, abra de novo/); expect(await p.locator("[data-avz=eu]").isDisabled()).toBe(true); expect(erros).toEqual([]); await fim();
  });
  it("abrir pelo aviso com o painel fechado vai direto ao pedido", async () => {
    const { p, erros, fim } = await abrir({ caminho: "/painel/?pedido=3" }); await expect.poll(() => p.locator("#layer").innerText()).toMatch(/Cliente 3/);
    expect(p.url()).not.toContain("pedido="); expect(erros).toEqual([]); await fim();
  });
  it("iPhone fora do ícone: explica como instalar, sem erro", async () => {
    const { p, erros, fim } = await abrir({ aparelho: false, ua: "Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.0 Mobile/15E148 Safari/604.1" });
    await p.click("#bell"); await p.waitForSelector("[data-avz=eu]", { state: "attached" });
    expect(await p.locator("#avz").innerText()).toMatch(/Adicionar à Tela de Início/); expect(await p.locator("[data-avz=eu]").isDisabled()).toBe(true);
    if (FOTO) await p.screenshot({ path: FOTO + "/sino-safari.png" });
    expect(erros).toEqual([]); await fim();
  });
});
