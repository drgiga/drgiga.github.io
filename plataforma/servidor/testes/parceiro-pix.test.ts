// Quem indica a loja (22/12): cupom na loja toda, comissão em Pix, 5% e 5%. O frete NUNCA entra na conta (regra do Fernando).
import { describe, it, expect, beforeAll, afterAll, vi } from "vitest";
import { createRequire } from "node:module";
import { readFileSync, existsSync } from "node:fs";
import { resolve } from "node:path";
import { ambiente } from "./ambiente";
import worker from "../src/index";
import { importar } from "../src/catalogo";

const { chromium } = createRequire(import.meta.url)("playwright");
const PUB = resolve(__dirname, "../publico"), BASE = "https://drgiga-plataforma.teste", dados = JSON.parse(readFileSync(resolve(__dirname, "./amostra/dados.json"), "utf8"));
const CHAVE = "joao.chave@pix.teste", prod = dados.produtos.find((p: any) => p.at !== false && !p.v?.length);
let env: any, fim: any, nav: any, cookie = "", NO_SITE = JSON.stringify(dados), ref = 5000;
const api = async (m: string, c: string, b?: any) => { const r = await worker.fetch(new Request(BASE + c, { method: m, headers: { "Content-Type": "application/json", Cookie: cookie }, body: b ? JSON.stringify(b) : undefined }), env); return { st: r.status, j: (await r.json()) as any }; };
const lista = async () => (await api("GET", "/api/admin/parceiros")).j, achar = async (cupom: string) => (await lista()).itens.find((x: any) => x.cupom === cupom);
const doSite = (cupom: string) => JSON.parse(NO_SITE).config.cupons.find((c: any) => c.codigo === cupom);
const pedir = async (cupom: string, extra: any = {}) => {
  const r = await worker.fetch(new Request(BASE + "/api/pedido/site", { method: "POST", body: JSON.stringify({ ref: String(++ref), name: "Cliente Sigiloso", phone: "81988881234", delivery: "entrega", paymentMethod: "pix",
    items: [{ productId: prod.id, qty: 1, unitCents: 20000, name: "x" }], subtotalCents: 20000, discountCents: 1000, couponCode: cupom, typedCoupon: cupom, pixDiscountCents: 950, shippingFeeCents: 1500, totalCents: 19550, ...extra }) }), env);
  expect(r.status).toBe(200); return ((await r.json()) as any).id as string;
};
const situacao = (id: string, s: string) => env.DB.prepare("UPDATE pedidos SET situacao=? WHERE id=?").bind(s, id).run();

beforeAll(async () => {
  ({ env, fim } = await ambiente({ SETUP_TOKEN: "codigo-de-instalacao-teste", GITHUB_TOKEN: "chave-de-teste", PUBLICAR_SITE: "ligado" }));
  const antes = globalThis.fetch;
  vi.stubGlobal("fetch", async (url: any, init?: any) => {
    if (String(url).includes("/contents/dados.json")) { if (init?.method === "PUT") NO_SITE = Buffer.from(JSON.parse(init.body).content, "base64").toString(); return new Response(JSON.stringify({ sha: "s", content: Buffer.from(NO_SITE).toString("base64") })); }
    if (String(url).startsWith("https://drgiga.github.io/dados.json")) return new Response(NO_SITE);
    return antes(url, init);
  });
  await importar(env, dados, "teste");
  await env.KV.put("dono:estoque", "plataforma"); await env.KV.put("publicado:base", NO_SITE);
  await api("POST", "/api/admin/instalar", { setup: "codigo-de-instalacao-teste", nome: "Dono", email: "d@exemplo.com", senha: "Senha-forte-123" });
  const e = await worker.fetch(new Request(BASE + "/api/admin/entrar", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ email: "d@exemplo.com", senha: "Senha-forte-123" }) }), env);
  cookie = e.headers.get("Set-Cookie")!.split(";")[0]; nav = await chromium.launch();
});
afterAll(async () => { await nav?.close(); await fim?.(); });

const abrir = async (ck = cookie) => {
  const ctx = await nav.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, timezoneId: "America/Recife", locale: "pt-BR" }), p = await ctx.newPage(); p.setDefaultTimeout(8000); let jar = ck;
  const erros: string[] = []; p.on("pageerror", (e: any) => erros.push(String(e))); p.on("dialog", (d: any) => { if (d.type() === "alert") erros.push(d.message()); d.accept(); });
  await p.route("**/*", async (rt: any) => {
    const q = rt.request(), u = new URL(q.url());
    if (u.hostname === "drgiga.github.io") { const f = resolve(__dirname, "../../..", "." + u.pathname); return existsSync(f) && /\.\w+$/.test(f) ? rt.fulfill({ status: 200, body: readFileSync(f) }) : rt.fulfill({ status: 404, body: "" }); }
    if (u.origin !== BASE) return rt.fulfill({ status: 404, body: "" });
    if (/^\/(painel|parceiro)\//.test(u.pathname)) { const f = resolve(PUB, "." + (u.pathname.endsWith("/") ? u.pathname + "index.html" : u.pathname)); return existsSync(f) ? rt.fulfill({ status: 200, body: readFileSync(f), contentType: f.endsWith(".js") ? "application/javascript" : f.endsWith(".css") ? "text/css" : f.endsWith(".html") ? "text/html" : "application/octet-stream" }) : rt.fulfill({ status: 404, body: "" }); }
    const r = await worker.fetch(new Request(q.url(), { method: q.method(), headers: { ...q.headers(), Cookie: jar }, body: q.postData() ?? undefined }), env);
    const sc = r.headers.get("Set-Cookie"); if (sc?.startsWith("dg_parceiro")) jar = sc.split(";")[0];
    await rt.fulfill({ status: r.status, headers: Object.fromEntries(r.headers), body: Buffer.from(await r.arrayBuffer()) });
  });
  return { p, erros };
};
const foto = async (p: any, n: string) => { if (process.env.FOTOS) { await p.waitForTimeout(1300); await p.screenshot({ path: `${process.env.FOTOS}/${n}.png` }); } };

describe("parceiro que recebe em Pix", () => {
  it("padrão 5% + 5% para os três tipos, na loja toda; muda de uma vez e não mexe no nutricionista", async () => {
    const { padroes } = await lista();
    for (const t of ["infl", "acad", "pers"]) expect(padroes[t]).toMatchObject({ desconto: 5, credito: 5, marca: "", skus: [] });
    const nutri = JSON.stringify(padroes.nutri);
    expect((await api("PUT", "/api/admin/parceiros/padrao/indica", { desconto: 7, credito: 6, marca: "" })).st).toBe(200);
    const d = (await lista()).padroes; for (const t of ["infl", "acad", "pers"]) expect(d[t]).toMatchObject({ desconto: 7, credito: 6 });
    expect(JSON.stringify(d.nutri)).toBe(nutri); await api("PUT", "/api/admin/parceiros/padrao/indica", { desconto: 5, credito: 5, marca: "" });
  });

  it("a migração passa para Pix quem já era de indicação e mantém nutricionista e pagamentos antigos em crédito", async () => {
    await env.DB.prepare("INSERT INTO parceiros (id,nome,tipo,cupom,criado_em) VALUES (91,'Antigo Infl','infl','ANTIGO1','2026-01-01'),(92,'Antigo Nutri','nutri','ANTIGO2','2026-01-01')").run();
    const up = readFileSync(resolve(__dirname, "../migrations/0027_parceiro_pix.sql"), "utf8").match(/UPDATE parceiros[^;]+/)![0]; await env.DB.prepare(up).run();
    expect([(await achar("ANTIGO1")).recebe, (await achar("ANTIGO2")).recebe]).toEqual(["pix", "credito"]);
    await env.DB.prepare("DELETE FROM parceiros WHERE id IN (91,92)").run();
  });

  it("o frete não entra na comissão, seja qual for o valor dele", async () => {
    await api("POST", "/api/admin/parceiros", { nome: "Frete Teste", tipo: "infl", pct: 5, cupom: "FRETE5" });
    const base = async (extra: any) => { await pedir("FRETE5", extra); const v = (await achar("FRETE5")).vendas[0]; return [v.base, v.credito]; };
    // 200,00 em produtos - 10,00 do cupom - 9,50 do Pix = 180,50; 5% = 9,03
    for (const f of [0, 1500, 3000, 99900]) expect(await base({ shippingFeeCents: f, totalCents: 18050 + f })).toEqual([18050, 903]);
    // no cartão não tem o desconto do Pix
    expect(await base({ paymentMethod: "cartao", pixDiscountCents: 0, shippingFeeCents: 3000, totalCents: 22000 })).toEqual([19000, 950]);
    // cupom de linha (como o do nutricionista) também não
    await env.DB.prepare("UPDATE pedidos SET base_cupom=9000, frete=5000 WHERE cupom='FRETE5'").run();
    for (const v of (await achar("FRETE5")).vendas) expect(v.credito).toBe(450);
    await env.DB.prepare("UPDATE pedidos SET cupom=NULL, cupom_digitado=NULL WHERE cupom='FRETE5'").run();
  });

  it("recusa forma inválida, não paga mais que o liberado nem duas vezes, e a chave Pix não vai para o histórico", async () => {
    const n = (await api("POST", "/api/admin/parceiros", { nome: "Ana Personal", tipo: "pers", pct: 5, cupom: "ANA5", chavePix: "chave-secreta-ana" })).j.id;
    expect(await achar("ANA5")).toMatchObject({ recebe: "pix", chavePix: "chave-secreta-ana" });
    expect((await api("POST", "/api/admin/parceiros", { nome: "Zé", tipo: "pers", pct: 5, cupom: "ZE5" })).st).toBe(400);
    expect((await api("PATCH", "/api/admin/parceiros/" + n, { nome: "Ana Personal", tipo: "pers", pct: 5, recebe: "cheque" })).st).toBe(400);
    await api("PATCH", "/api/admin/parceiros/" + n, { nome: "Ana Personal", tipo: "pers", pct: 5 }); expect(await achar("ANA5")).toMatchObject({ recebe: "pix", chavePix: "chave-secreta-ana" }); // o que não veio não muda
    const id = await pedir("ANA5"), pagar = (valor: number) => api("POST", `/api/admin/parceiros/${n}/usos`, { valor });
    expect((await pagar(100)).st).toBe(409); // ainda não entregue
    await situacao(id, "entregue"); expect((await achar("ANA5")).saldo).toBe(903); expect((await pagar(904)).st).toBe(409);
    expect((await Promise.all([pagar(903), pagar(903)])).map((x) => x.st).sort()).toEqual([200, 409]);
    expect(await achar("ANA5")).toMatchObject({ saldo: 0, usado: 903 }); expect((await achar("ANA5")).usos[0].forma).toBe("pix");
    await api("PATCH", "/api/admin/parceiros/" + n, { nome: "Ana Personal", tipo: "pers", pct: 5, recebe: "credito" }); expect((await achar("ANA5")).usos[0].forma).toBe("pix"); // histórico não muda
    await situacao(id, "cancelado"); expect(await achar("ANA5")).toMatchObject({ saldo: -903 }); // cancelado depois de pago: desconta das próximas
    await api("PATCH", "/api/admin/parceiros/" + n, { nome: "Ana Personal", tipo: "pers", pct: 5, recebe: "pix" }); // saldo negativo dela não diminui o que os outros têm a receber
    expect(JSON.stringify((await env.DB.prepare("SELECT * FROM auditoria").all()).results)).not.toContain("chave-secreta-ana");
  });

  it.skipIf(!existsSync(resolve(PUB, "painel/index.html")))("no navegador: cadastra o influenciador, paga e desfaz; o painel dele fala em comissão", async () => {
    const { p, erros } = await abrir(), v = (i: string) => p.inputValue("#" + i);
    await p.goto(BASE + "/painel/"); await p.waitForSelector("#rl-faixa"); await p.evaluate(() => (window as any).__painel.go("parceiros", ""));
    await p.waitForSelector('[data-rppad="indica"]'); expect(await p.textContent('[data-rppad="indica"]')).toContain("5% para o cliente, na loja toda · 5% de comissão");
    await p.click('[data-rppad="indica"]'); expect([await v("rpD"), await v("rpP"), await v("rpO1")]).toEqual(["5", "5", "loja"]); await foto(p, "1-padrao"); await p.click("[data-rppadok]"); await p.waitForSelector("#rpForm", { state: "detached" });
    await p.click("[data-rpnovo]"); expect(await v("rpR")).toBe("credito"); expect(await p.isVisible("#rpK")).toBe(false);
    await p.selectOption("#rpT", "infl"); await p.fill("#rpN", "João Silva"); await p.fill("#rpC", "joao5");
    expect([await v("rpD"), await v("rpP"), await v("rpO1"), await v("rpR")]).toEqual(["5", "5", "loja", "pix"]); expect(await p.textContent("#rpPl")).toContain("Comissão"); await p.fill("#rpK", CHAVE); await foto(p, "2-cadastro");
    await p.locator("#rpK").scrollIntoViewIfNeeded(); await foto(p, "2b-cadastro");
    await p.click('[data-rpok="0"]'); await p.waitForSelector("text=O parceiro ganha 5%"); await p.waitForSelector("text=No ar. O cupom já pode");
    expect(doSite("JOAO5")).toMatchObject({ tipo: "percent", valor: 5, ativo: true }); expect(doSite("JOAO5").skus).toBeUndefined(); expect(NO_SITE).not.toContain(CHAVE);
    expect(await p.textContent(".sheet")).not.toMatch(/crédito/i);
    const j = await achar("JOAO5"); await situacao(await pedir("JOAO5"), "entregue"); await situacao(await pedir("JOAO5"), "retirado"); await pedir("JOAO5"); await situacao(await pedir("JOAO5"), "cancelado");
    await p.click("[data-close]"); await p.evaluate(() => (window as any).__painel.go("inicio", "")); await p.click('[data-go="clientes"]:visible'); await p.click('[data-go="parceiros"]:visible');
    await expect.poll(() => p.textContent(`[data-rpver="${j.id}"]`)).toContain("18,06"); expect(await p.textContent(".pxhero")).toMatch(/18,06 em Pix a pagar/); expect(await p.textContent(".pxbig")).toContain("0,00"); await foto(p, "3-lista");
    await p.click(`[data-rpver="${j.id}"]`); await foto(p, "4-ficha"); await p.click("[data-rpuso]"); expect(await v("rpV")).toBe("18,06"); expect(await p.textContent(".sheet")).toContain(CHAVE); await foto(p, "5-pagar");
    await p.fill("#rpV", "10,00"); await p.fill("#rpO", "nota interna"); await p.click("[data-rpusook]"); await p.waitForSelector("[data-rpdesf]"); expect(await achar("JOAO5")).toMatchObject({ usado: 1000, saldo: 806, aLiberar: 903 });
    await p.locator("[data-rpdesf]").scrollIntoViewIfNeeded(); await foto(p, "6-pago");
    // painel do parceiro
    const a = (await api("POST", `/api/admin/parceiros/${j.id}/acesso`, { acao: "criar" })).j, { p: q, erros: e2 } = await abrir(""); await q.goto(a.link); await q.waitForSelector(".tc"); await q.keyboard.type(a.pin); await q.waitForSelector(".hero"); await foto(q, "7-parceiro");
    const tudo = [await q.textContent("#app")]; expect(tudo[0]).toContain("Comissão a receber"); expect(tudo[0]).toContain("Pedir meu Pix");
    await q.click('.nav [data-aba="vendas"]'); tudo.push(await q.textContent("#app")); expect(tudo[1]).toContain("Você recebeu em Pix");
    await q.click('.nav [data-aba="indicar"]'); tudo.push(await q.textContent("#app")); expect(tudo[2]).toContain("Digite o cupom JOAO5"); expect(tudo[2]).not.toContain("?nutri="); await foto(q, "8-indicar");
    for (const t of tudo) { expect(t).not.toMatch(/crédito/i); for (const s of [CHAVE, "Cliente Sigiloso", "nota interna"]) expect(t).not.toContain(s); }
    // desfaz e desliga o cupom: para na loja
    await p.click("[data-rpdesf]"); await expect.poll(async () => (await achar("JOAO5")).saldo).toBe(1806);
    await p.click("[data-rplig]"); await expect.poll(() => doSite("JOAO5").ativo).toBe(false); await p.waitForSelector("text=Ligar cupom");
    await q.reload(); await q.waitForSelector(".hero"); await q.click('.nav [data-aba="indicar"]'); expect(await q.textContent("#app")).toContain("Seu cupom está pausado");
    // editar mantém forma e chave
    await p.click("[data-rpedit]"); expect([await v("rpR"), await v("rpK")]).toEqual(["pix", CHAVE]);
    expect([...erros, ...e2]).toEqual([]);
  }, 90_000);
});
