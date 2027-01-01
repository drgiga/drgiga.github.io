// Aviso de recompra (25/12, Fernando): quem entra na lista, o que a mensagem leva e o que fica gravado. Clientes inventados.
import { describe, it, expect, beforeAll, afterAll, vi } from "vitest";
import { createRequire } from "node:module";
import { readFileSync, existsSync } from "node:fs";
import { resolve } from "node:path";
import { ambiente } from "./ambiente";
import worker from "../src/index";
import { importar } from "../src/catalogo";
import { lerEstado } from "../src/financeiro";
import { porcoesDe } from "../src/recompra";
import { marketplace } from "../src/olist-v2-clientes";

const { chromium } = createRequire(import.meta.url)("playwright");
const PUB = resolve(__dirname, "../publico"), BASE = "https://painel.teste", site = JSON.parse(readFileSync(resolve(__dirname, "./amostra/dados.json"), "utf8"));
const pronto = existsSync(resolve(PUB, "painel/index.html"));
const iso = (d: number) => new Date(Date.now() - d * 86400e3).toISOString().slice(0, 10);
const acha = (sku: string) => site.produtos.find((q: any) => q.sku === sku);
let env: any, fim: any, nav: any, p: any, cookie = "", nped = 0;
const erros: string[] = [];

async function cliente(id: number, nome: string, compras: [number, string, number?][]) {
  const fone = "819" + String(80000000 + id);
  await env.DB.prepare("INSERT INTO olist_contatos (olist_id, codigo, nome, celular, situacao, detalhe_ok, lido_em) VALUES (?,?,?,?,'A',1,?)").bind(id, "c" + id, nome, fone, iso(0)).run();
  for (const [dias, sku, q] of compras) await env.DB.prepare("INSERT INTO olist_pedidos (olist_id, numero, data, nome, valor, situacao, cliente_codigo, itens, itens_ok, lido_em) VALUES (?,?,?,?,9000,'Entregue',?,?,1,?)")
    .bind(++nped + 5000, String(nped), iso(dias), nome, "c" + id, JSON.stringify([{ sku, nome: acha(sku)?.n ?? sku, q: q ?? 1, v: 9000 }]), iso(0)).run();
}

beforeAll(async () => {
  ({ env, fim } = await ambiente({ SETUP_TOKEN: "codigo-de-instalacao-teste", OLIST_TOKEN: "x" }));
  const antes = globalThis.fetch;
  vi.stubGlobal("fetch", async (u: any, i?: any) => (String(u).endsWith("/descricoes.json") ? new Response(JSON.stringify({ [acha("ATL17").id]: "Rende 100 porções por pote", [acha("BYO18").id]: "<p>Rende 30 porções por embalagem.</p>" })) : antes(u, i)));
  for (const s of ["ATL17", "MAX003", "BYO18"]) { acha(s).at = true; acha(s).st = 5; }
  acha("BYO41").at = true; acha("BYO41").st = 0; delete acha("BYO41").v;
  await importar(env, site, "teste");
  await cliente(101, "Acaba Logo", [[48, "ATL17"]]); // creatina 300 g / 6 g = 50 dias, mesmo com 100 porções no rótulo
  await cliente(102, "Trocou Marca", [[48, "ATL17"], [20, "MAX003"]]); // já comprou outra creatina
  await cliente(103, "Ritmo Proprio", [[120, "ATL17"], [80, "ATL17"], [40, "ATL17"]]); // volta a cada 40 dias
  await cliente(104, "Sumiu Faz Tempo", [[300, "ATL17"]]);
  await cliente(105, "Levou Duas", [[48, "ATL17", 2]]);
  await cliente(106, "Em Falta", [[58, "BYO41"]]); // glutamina 300 g / 5 g = 60 dias, sem estoque
  await cliente(107, "Termogenico", [[31, "BYO18"]]);
  await cliente(108, "Nao Quer", [[48, "ATL17"]]);
  await env.DB.prepare("INSERT INTO painel_estado (chave, valor, atualizado_em, por) VALUES ('clExtra', '{\"108\":{\"optout\":true}}', ?, 't')").bind(iso(0)).run();
  const r = await worker.fetch(new Request(BASE + "/api/admin/instalar", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ setup: "codigo-de-instalacao-teste", nome: "Dono", email: "dono@exemplo.com", senha: "Senha-forte-123" }) }), env);
  expect(r.status).toBeLessThan(300);
  const e = await worker.fetch(new Request(BASE + "/api/admin/entrar", { method: "POST", headers: { "Content-Type": "application/json", Origin: BASE }, body: JSON.stringify({ email: "dono@exemplo.com", senha: "Senha-forte-123" }) }), env);
  cookie = e.headers.get("set-cookie")!.split(";")[0];
  if (!pronto) return;
  nav = await chromium.launch();
  const ctx = await nav.newContext({ viewport: { width: 390, height: 844 } }); p = await ctx.newPage();
  await ctx.addCookies([{ name: cookie.split("=")[0], value: cookie.slice(cookie.indexOf("=") + 1), url: BASE }]);
  p.on("pageerror", (x: any) => erros.push(String(x)));
  await ctx.route("**/*", async (rt: any) => {
    const q = rt.request(), u = new URL(q.url());
    if (u.origin !== BASE) return rt.fulfill({ status: 404, body: "" });
    if (u.pathname.startsWith("/painel/")) { const f = resolve(PUB, "." + (u.pathname.endsWith("/") ? u.pathname + "index.html" : u.pathname)); return existsSync(f) ? rt.fulfill({ status: 200, body: readFileSync(f), contentType: f.endsWith(".js") ? "application/javascript" : "text/html" }) : rt.fulfill({ status: 404, body: "" }); }
    const r = await worker.fetch(new Request(q.url(), { method: q.method(), headers: { ...q.headers(), Cookie: cookie }, body: q.postData() ?? undefined }), env);
    await rt.fulfill({ status: r.status, headers: Object.fromEntries(r.headers), body: Buffer.from(await r.arrayBuffer()) });
  });
  await abrir();
}, 90_000);
afterAll(async () => { await nav?.close(); await fim?.(); vi.unstubAllGlobals(); });

async function abrir() { await p.goto(BASE + "/painel/"); await p.waitForFunction(() => (window as any).__painel?.S.cl?.length >= 8 && (window as any).__painel.S.produtos.some((x: any) => x.real)); await p.evaluate(() => (window as any).__painel.go("crm")); await p.click('[data-crmg="rec"]'); await p.waitForSelector(".crmh .recr"); }
const lista = () => p.evaluate(() => Object.fromEntries([...document.querySelectorAll(".recr")].map((x: any) => [x.querySelector("b").textContent, x.querySelector(".recp").textContent])));
const gravou = async () => { await p.waitForTimeout(900); await p.evaluate(() => (window as any).__painelReal.espera()); };

describe("porções lidas da descrição", () => {
  it.each([
    ["<p>Porções por embalagem: 60</p>", { por: 60 }], ["Rende 100 porções por pote", { por: 100 }], ["cerca de 30 doses", { por: 30 }],
    ["O frasco contém 90 porções. Uma cápsula por vez, duas ou três vezes ao dia", { por: 90, dia: 2 }], ["Uma cápsula, uma ou duas vezes ao dia", {}],
    ["Tomar 4 cápsulas ao dia", { cd: 4 }], ["Consumir em até 90 dias após aberto", {}], ["", {}],
  ])("%s", (t, r) => expect(porcoesDe(t as string)).toEqual(r));
});

it.each([["Mercado Livre", "Mercado Livre"], ["MercadoLivre Full", "Mercado Livre"], ["Shopee - loja", "Shopee"], ["Nuvemshop", ""], ["Yampi", ""], ["Site Dr. Giga", ""], [null, ""]])("canal %s", (c, m) => expect(marketplace(c)).toBe(m));

describe.skipIf(!pronto)("aviso de recompra no painel", () => {
  it("entra quem está acabando; não entra quem recomprou, sumiu, levou mais ou não quer mensagem", async () => {
    const L = await lista();
    expect(Object.keys(L).sort()).toEqual(["Acaba Logo", "Em Falta", "Ritmo Proprio", "Termogenico"]);
    expect(L["Acaba Logo"]).toBe("acaba em 2 dias"); expect(L["Ritmo Proprio"]).toBe("acaba hoje"); expect(L["Termogenico"]).toBe("acabou ontem"); expect(L["Em Falta"]).toContain("em falta na loja");
  });
  it("a mensagem vai para o número do cliente, com o carrinho; produto em falta vai sem link", async () => {
    const h = (n: string) => p.evaluate((n: string) => ([...document.querySelectorAll(".recr")].find((x: any) => x.querySelector("b").textContent === n) as any).querySelector("[data-crmat]").href, n);
    const a = new URL(await h("Acaba Logo")), t = a.searchParams.get("text")!;
    expect(a.pathname).toBe("/5581980000101"); expect(t).toContain("Oi, Acaba!"); expect(t).toContain("SAIR"); expect(t).not.toContain("{");
    expect(Buffer.from(t.match(/#lista-([\w-]+)/)![1], "base64url").toString()).toBe("ATL17*1");
    const f = new URL(await h("Em Falta")).searchParams.get("text")!; expect(f).toContain("em falta"); expect(f).not.toContain("#lista-");
  });
  it("chamado e 'agora não' saem da lista e continuam fora depois de reabrir", async () => {
    const [w] = await Promise.all([p.context().waitForEvent("page"), p.evaluate(() => ([...document.querySelectorAll(".recr")].find((x: any) => x.querySelector("b").textContent === "Acaba Logo") as any).querySelector("[data-crmat]").click())]);
    await w.close(); await p.waitForTimeout(400);
    await p.click('.crmh [data-crmsel="103"]'); await p.click("[data-recnao]"); await gravou();
    const g = (await lerEstado(env)).recompra as any;
    expect(g["c:101:amino-creatina"]).toMatchObject({ a: "env", u: iso(48) }); expect(g["c:103:amino-creatina"].a).toBe("nao");
    await abrir(); expect(Object.keys(await lista()).sort()).toEqual(["Em Falta", "Termogenico"]);
    await p.click('[data-recaba="cham"]'); expect(Object.keys(await lista())).toEqual(["Acaba Logo"]);
  });
  it("quem compra depois do aviso aparece como 'voltou'", async () => {
    await env.DB.prepare("INSERT INTO olist_pedidos (olist_id, numero, data, nome, valor, situacao, cliente_codigo, itens, itens_ok, lido_em) VALUES (9999,'9',?,'Acaba Logo',9000,'Entregue','c101',?,1,?)").bind(iso(0), JSON.stringify([{ sku: "MAX003", nome: "x", q: 1, v: 9000 }]), iso(0)).run();
    await abrir(); await p.click('[data-recaba="cham"]');
    expect((await lista())["Acaba Logo"]).toMatch(/voltou: R\$\s90,00/);
    await p.click('[data-recaba=""]');
  });
  it("corrigir a duração vale na hora e fica gravado; 0 desliga o aviso; mensagem sem o link é recusada", async () => {
    await p.click("[data-reccfg]"); await p.fill("#recM", "Oi"); await p.click("[data-reccfgok]"); expect(await p.locator("#recM").count()).toBe(1);
    await p.click("[data-recpad]"); await p.selectOption("#recA", "0"); await p.click("[data-reccfgok]");
    await p.click("[data-reccfg]"); await p.click("[data-recdur]"); await p.fill("#recQ", "Lipo Z"); await p.fill('[data-recd="BYO18"]', "0"); await p.press('[data-recd="BYO18"]', "Tab");
    await p.waitForTimeout(100); expect(Object.keys(await lista())).not.toContain("Termogenico");
    await gravou(); const g = (await lerEstado(env)).recompra as any; expect(g["d:BYO18"]).toBe(0); expect(g.cfg.antes).toBe(0);
  });
  it("mesmo item em duas linhas soma a quantidade no carrinho; melatonina de 120 dura 120 dias", async () => {
    await env.DB.prepare("INSERT INTO olist_contatos (olist_id, codigo, nome, celular, situacao, detalhe_ok, lido_em) VALUES (120,'c120','Duas Linhas','81980000120','A',1,?)").bind(iso(0)).run();
    await env.DB.prepare("INSERT INTO olist_pedidos (olist_id, numero, data, nome, valor, situacao, cliente_codigo, itens, itens_ok, lido_em) VALUES (9998,'8',?,'Duas Linhas',9000,'Entregue','c120',?,1,?)").bind(iso(100), JSON.stringify([1, 1].map((q) => ({ sku: "ATL17", nome: "x", q, v: 9000 }))), iso(0)).run();
    await abrir();
    const t = new URL(await p.locator('[data-crmat="120"]').getAttribute("href")).searchParams.get("text")!;
    expect(Buffer.from(t.match(/#lista-([\w-]+)/)![1], "base64url").toString()).toBe("ATL17*2");
    await p.click("[data-reccfg]"); await p.click("[data-recdur]"); await p.fill("#recQ", "Melatonina 3mg 120tbs"); expect(await p.inputValue('[data-recd="GNC012"]')).toBe("120");
  });
  it("creatina: mudar as gramas por dia muda o prazo", async () => {
    const dias = async () => { await p.click("[data-reccfg]"); await p.click("[data-recdur]"); await p.fill("#recQ", "Creatina 100% 300g / Atlhetica"); const v = await p.inputValue('[data-recd="ATL17"]'); await p.click(".sheet [data-close]"); return v; };
    await abrir(); expect(await dias()).toBe("50");
    await p.click("[data-reccfg]"); await p.fill("#recG", "3"); await p.click("[data-reccfgok]"); expect(await dias()).toBe("100");
    await p.click("[data-reccfg]"); await p.fill("#recG", "6"); await p.click("[data-reccfgok]"); await gravou();
    expect(((await lerEstado(env)).recompra as any).cfg.creat).toBe(6);
  });
  it("quem nunca comprou pelo site recebe a apresentação com o cupom; quem já comprou, a mensagem de sempre", async () => {
    await cliente(130, "Nunca No Site", [[50, "ATL17"]]); await cliente(131, "Ja No Site", [[50, "ATL17"]]);
    const c = await env.DB.prepare("INSERT INTO clientes (telefone, nome, criado_em) VALUES ('81980000131','Ja No Site',?) RETURNING id").bind(iso(200)).first();
    await env.DB.prepare("INSERT INTO pedidos (id, numero, cliente_id, situacao, pagamento_forma, parcelas, entrega, subtotal, desconto, desconto_pix, frete, total, ref_site, criado_em, atualizado_em) VALUES ('ped131',99131,?,'entregue','pix',1,'retirada',9000,0,0,0,9000,'r131',?,?)").bind(c.id, iso(200), iso(200)).run();
    const msg = (n: string) => p.evaluate((n: string) => new URL(([...document.querySelectorAll(".recr")].find((x: any) => x.querySelector("b").textContent === n) as any).querySelector("[data-crmat]").href).searchParams.get("text"), n);
    await abrir();
    const a = await msg("Nunca No Site"); expect(a).toContain("loja online"); expect(a).toContain("10% de desconto com o cupom *PRIMEIRA10*"); expect(a).toContain("#lista-"); expect(a).not.toMatch(/[{}]/);
    const b = await msg("Ja No Site"); expect(b).not.toContain("loja online"); expect(b).not.toContain("PRIMEIRA10"); expect(b).toContain("#lista-");
    // cupom desligado depois: a linha some, o resto vai
    await p.evaluate(() => { const S = (window as any).__painel.S; S.cupons.forEach((x: any) => (x.on = false)); (window as any).__painel.render?.(); }); await p.click('[data-recaba="cham"]'); await p.click('[data-recaba=""]');
    const s = await msg("Nunca No Site"); expect(s).toContain("loja online"); expect(s).not.toMatch(/cupom|undefined|[{}]/);
    await abrir(); await p.click("[data-reccfg]"); await p.selectOption("#recC", ""); await p.click("[data-reccfgok]"); expect(await msg("Nunca No Site")).not.toContain("cupom");
    await p.click("[data-reccfg]"); await p.click("label.sw:has(#recNv)"); expect(await p.isVisible("#recMN")).toBe(false); await p.click("[data-reccfgok]"); expect(await msg("Nunca No Site")).not.toContain("loja online");
    await gravou(); expect(((await lerEstado(env)).recompra as any).cfg).toMatchObject({ novo: false, cup: "" });
  });
  it("fora: quem só comprou no Mercado Livre, recomprou por lá ou não tem WhatsApp; celular antigo ganha o 9", async () => {
    await cliente(140, "So Mercado", [[50, "ATL17"]]); await cliente(141, "Recomprou La", [[90, "BYO18"], [30, "BYO18"]]); await cliente(142, "Tambem Direto", [[200, "BYO18"], [50, "ATL17"]]); await cliente(143, "Tel Fixo", [[50, "ATL17"]]); await cliente(144, "Celular Antigo", [[50, "ATL17"]]); await cliente(145, "Sem Numero", [[50, "ATL17"]]);
    await env.DB.prepare("UPDATE olist_pedidos SET canal='Mercado Livre - Conta 1' WHERE cliente_codigo='c140' OR (cliente_codigo='c141' AND data=?) OR (cliente_codigo='c142' AND data=?)").bind(iso(30), iso(200)).run();
    for (const [id, f] of [[143, "8133330143"], [144, "(81) 8888-0144"], [145, "(00) 00000-0000"]] as const) await env.DB.prepare("UPDATE olist_contatos SET celular=? WHERE olist_id=?").bind(f, id).run();
    await p.evaluate(() => {}); await abrir(); await p.click("[data-reccfg]"); await p.selectOption("#recA", "5"); await p.click("[data-reccfgok]"); const L = Object.keys(await lista());
    for (const n of ["So Mercado", "Recomprou La", "Tel Fixo", "Sem Numero"]) expect(L).not.toContain(n);
    expect(L).toContain("Tambem Direto"); expect(await p.locator('[data-crmat="144"]').getAttribute("href")).toContain("/5581988880144?");
    // a mesma regra vale para "Mandar promoção"
    const n = await p.evaluate(() => { const S = (window as any).__painel.S; return [S.cl.some((c: any) => c.id == 140), S.clMkt.find((c: any) => c.id == 140).soMkt]; }); expect(n).toEqual([false, "Mercado Livre"]); // à parte: fora de grupo e total (28/12)
    await p.click('[data-crmg=""]'); await p.click("[data-clpromo]"); await p.click('[data-clpgo="todos"]').catch(() => {});
    const t = await p.locator("#main").innerText(); expect(t).toContain("Quem não quer mensagem"); expect(t).not.toContain("marketplace");
  });
  it("só marketplace: não aparece em Clientes, nem na busca (Fernando, 30/12); quem também comprou direto conta e mostra só as diretas", async () => {
    await p.keyboard.press("Escape"); await p.evaluate(() => { const P = (window as any).__painel; P.closeSheet?.(); P.S.clModo = ""; P.S.clQ = ""; P.go("clientes"); });
    const x = await p.evaluate(() => { const S = (window as any).__painel.S, a = S.cl.find((c: any) => c.id == 142); return { ped: a.ped, tot: a.tot, dias: a.dias, mk: S.clMkt.length, total: S.cl.length }; });
    expect(x).toMatchObject({ ped: 1, tot: 9000, mk: 1 });
    expect([49, 50]).toContain(x.dias); await p.click('[data-clitab="grupos"]'); expect(await p.locator(".cnres").innerText()).toContain(String(x.total)); expect(await p.locator('[data-clmodo="mkt"]').count()).toBe(0); expect(await p.locator("#main").innerText()).not.toMatch(/marketplace|mercado livre/i);
    await p.fill("#clQ", "Tambem Direto"); await p.click('[data-clv="142"]'); await p.click('[data-crmaba="142|hist"]'); await p.waitForSelector(".sheet .crmtl"); expect(await p.locator(".sheet .crmtl").innerText()).toContain("Comprou"); expect(await p.locator(".sheet").innerText()).not.toContain("Mercado Livre");
    await p.click('.cjb'); await p.click('.sheet [data-crmaba$="|prod"]'); expect(await p.locator(".sheet").innerText()).not.toContain("Mercado Livre"); await p.keyboard.press("Escape"); await p.fill("#clQ", "");
    // a ficha de quem só comprou em marketplace abre, guarda a anotação e continua fora do CRM (junção com o CRM, 28/12)
    await p.evaluate(() => { const P = (window as any).__painel, c = P.S.clMkt[0]; P.S.crm = [{ id: "mk-nota-1", tipo: "nota", cl: String(c.id), fone: "", nome: c.nome, txt: "Perguntou da loja", quando: "", avisar: "", feito: "", em: new Date().toISOString() }, ...(P.S.crm || [])]; P.crmMexeu?.(); const b = document.createElement("button"); b.dataset.clv = String(c.id); document.querySelector("#main")!.append(b); b.click(); }); // sem lista que mostre: abre a ficha direto
     await p.click('.cjm [data-crmaba$="|hist"]'); await p.waitForSelector(".sheet .crmtl"); expect(await p.locator(".sheet .crmtl").innerText()).toContain("Perguntou da loja"); expect(await p.locator(".sheet [data-crmwa], .sheet [data-negnova]").count()).toBe(0);
    await p.keyboard.press("Escape"); await p.evaluate(() => (window as any).__painel.go("crm")); await p.waitForSelector(".crm3, .crmmt2, .crmct"); expect(await p.locator("#main").innerText()).not.toContain("So Mercado");
    // lembrete e negociação antigos dele: a tela abre e deixa resolver, sem travar e sem oferecer mensagem
    await p.evaluate(() => { const P = (window as any).__painel, c = P.S.clMkt[0], h = new Date(Date.now() - 5 * 864e5).toISOString(), r = (id: string, m: any) => ({ id, cl: String(c.id), fone: "", nome: c.nome, quando: "", avisar: "", feito: "", em: h, ...m });
      P.S.crm = [r("mk-lemb-1", { tipo: "lembrete", txt: "Lembrete antigo", quando: h.slice(0, 10) }), r("mk-neg-1", { tipo: "neg", txt: "Queria creatina", etapa: "preco", etapaEm: h, valor: 5000, motivo: "" }), ...P.S.crm]; P.crmMexeu(); P.go("crm"); });
    await p.locator("#main button, #main [data-crmat]").filter({ hasText: "So Mercado" }).first().click(); const cx = p.locator(".sheet, .crmct").filter({ hasText: "Lembrete antigo" }).first(); await cx.waitFor(); expect(await cx.locator('a[href*="wa.me"], a[href*="whatsapp"]').count()).toBe(0);
    await p.evaluate(() => (window as any).__painel.closeSheet?.()); await p.click('[data-crmtab="neg"]'); await p.click('[data-neg="mk-neg-1"]'); await p.waitForSelector(".sheet #ngT"); expect(erros).toEqual([]);
    await p.keyboard.press("Escape"); await p.evaluate(() => { const P = (window as any).__painel; P.S.crm = P.S.crm.filter((r: any) => !/^mk-/.test(r.id)); P.S.clModo = ""; P.go("clientes"); });
    if (process.env.FOTO) await p.screenshot({ path: process.env.FOTO, fullPage: true });
    await p.fill("#clQ", "So Mercado"); await p.waitForTimeout(300); expect(await p.locator('[data-clv="140"]').count()).toBe(0);
    await p.evaluate(() => { const P = (window as any).__painel; P.closeSheet(); P.S.clQ = ""; });
  });
  it("Só Byopure: entra no lugar de Academias e times; outra marca ou item sem marca fica fora (Fernando, 28/12)", async () => {
    const sabor = "BYO04-5"; // a venda do Olist traz o código do sabor
    await env.DB.prepare("UPDATE variacoes SET sku=? WHERE rowid=(SELECT MIN(v.rowid) FROM variacoes v JOIN produtos q ON q.id=v.produto_id WHERE q.sku='BYO04')").bind(sabor).run();
    await cliente(160, "So Byo", [[50, sabor], [20, "BYO18"]]); await cliente(161, "Byo E Outra", [[50, sabor], [20, "ATL17"]]); await cliente(162, "Byo E Misterio", [[50, "BYO18"], [20, "XX-FORA"]]);
    await cliente(163, "Byo No Direto", [[50, "BYO18"], [20, "ATL17"]]); await cliente(164, "Byo E Antigo", [[50, "BYO18"], [20, "YY-FORA"]]); await cliente(165, "Byo Lendo", [[50, "BYO18"], [20, "ATL17"]]);
    await env.DB.prepare("UPDATE olist_pedidos SET canal='Mercado Livre' WHERE cliente_codigo='c163' AND data=?").bind(iso(20)).run();
    await env.DB.prepare("UPDATE olist_pedidos SET itens=replace(itens,'\"nome\":\"YY-FORA\"','\"nome\":\"Creatina antiga / Vindix\"') WHERE cliente_codigo='c164'").run();
    await env.DB.prepare("UPDATE olist_pedidos SET itens=NULL, itens_ok=0 WHERE cliente_codigo='c165' AND data=?").bind(iso(20)).run();
    const antes = [{ id: "lac", nome: "Academias e times", cor: "az", tipo: "manual", ids: [101, 102], F: null }, { id: "lvip", nome: "VIP", cor: "wa", tipo: "manual", ids: [103], F: null }];
    await env.DB.prepare("INSERT OR REPLACE INTO painel_estado (chave, valor, atualizado_em, por) VALUES ('clListas', ?, 'x', 't')").bind(JSON.stringify(antes)).run();
    const sql = readFileSync(resolve(__dirname, "../migrations/0056_lista_so_byopure.sql"), "utf8").replace(/^--.*$/gm, "").split(";").map((x) => x.trim()).filter(Boolean);
    for (let i = 0; i < 2; i++) for (const q of sql) await env.DB.prepare(q).run(); // rodar de novo não muda nada
    const e = (await lerEstado(env)) as any; expect(e.clListasAntes0056).toEqual(antes); expect(e.clListas).toEqual([{ id: "lbyo", nome: "Só Byopure", cor: "az", tipo: "auto", ids: [], F: { soMarca: "Byopure" } }, antes[1]]);
    await abrir(); await p.evaluate(() => { const P = (window as any).__painel; P.S.clModo = ""; P.S.clF = {}; P.go("clientes"); });
    await p.click('[data-clitab="grupos"]'); expect(await p.locator(".cnseg").innerText()).not.toContain("Academias e times");
    if (process.env.FOTO) await p.locator(".cnseg").screenshot({ path: process.env.FOTO + ".grupos.png" });
    await p.click('[data-clmodo="l:lbyo"]'); const t = await p.locator(".rclist").innerText();
    expect(t).toContain("So Byo"); expect(t).toContain("Byo No Direto"); for (const n of ["Byo E Outra", "Byo E Misterio", "Byo E Antigo", "Byo Lendo", "Termogenico X"]) expect(t).not.toContain(n);
    expect(await p.locator("main, body").first().innerText()).toContain("Mais 2 clientes compraram Byopure");
    // o filtro Marca acha a venda pelo código do sabor
    await p.evaluate(() => { const P = (window as any).__painel; P.S.clModo = "todos"; P.S.clF = { marca: "Byopure" }; P.render(); }); expect(await p.locator(".rclist").innerText()).toContain("Byo E Outra");
    if (process.env.FOTO) { await p.evaluate(() => { const P = (window as any).__painel; P.S.clModo = "l:lbyo"; P.S.clF = {}; P.render(); }); await p.screenshot({ path: process.env.FOTO + ".byo.png" }); }
    await p.evaluate(() => { const P = (window as any).__painel; P.S.clModo = ""; P.S.clF = {}; P.render(); });
  });
  it("textos com {cupom} fora do lugar, configuração que falhou, celular 11 91xxx e pedido ainda não lido", async () => {
    await cliente(150, "Sao Paulo", [[50, "ATL17"]]); await env.DB.prepare("UPDATE olist_contatos SET celular='(11) 91234-5670' WHERE olist_id=150").run();
    await cliente(151, "Ainda Lendo", [[50, "ATL17"]]); await env.DB.prepare("UPDATE olist_pedidos SET itens=NULL, itens_ok=0 WHERE cliente_codigo='c151'").run();
    await abrir(); const txt = () => p.locator('[data-crmat="150"]').getAttribute("href").then((h: string) => { const u = new URL(h); return u.pathname + " " + u.searchParams.get("text"); });
    expect(await p.evaluate(() => (window as any).__painel.S.cl.find((c: any) => c.id == 151).lendo)).toBe(true);
    await p.click("[data-reccfg]"); await p.fill("#recM", "Oi {nome} {link} {desconto}"); await p.click("[data-reccfgok]"); expect(await p.locator("#recM").count()).toBe(1); // mesma linha do link
    await p.fill("#recM", "Oi {nome}\n{link}\n{desconto} com {cupom}"); await p.evaluate(() => { const x = document.querySelector("#recNv") as any; if (x.checked) x.click(); }); await p.click("[data-reccfgok]");
    let t = await txt(); expect(t).toContain("/5511912345670 "); expect(t).toContain("#lista-"); expect(t).not.toMatch(/undefined|[{}]| com /);
    await p.click("[data-reccfg]"); await p.click("[data-recpad]"); await p.click("label.sw:has(#recNv)"); await p.selectOption("#recC", "PRIMEIRA10"); await p.click("[data-reccfgok]"); expect(await txt()).toContain("PRIMEIRA10");
    await p.evaluate(() => { (window as any).__painel.S.cfgFalhou = true; }); await p.click('[data-recaba="cham"]'); await p.click('[data-recaba=""]'); t = await txt(); expect(t).toContain("loja online"); expect(t).not.toContain("PRIMEIRA10");
    await p.evaluate(() => { (window as any).__painel.S.cfgFalhou = false; });
  });
  it("porções sem resposta não seguram a lista de clientes", async () => {
    await p.route("**/api/admin/recompra/porcoes", () => {}); // nunca responde
    await abrir(); expect(Object.keys(await lista())).toContain("Duas Linhas");
    await p.unroute("**/api/admin/recompra/porcoes");
  });
  it("sem erro de página", () => expect(erros).toEqual([]));
});
