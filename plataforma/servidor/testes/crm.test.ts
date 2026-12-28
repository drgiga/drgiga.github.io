// CRM, parte 1 (28/12, Fernando): histórico, anotações, lembretes e o descanso entre mensagens. Clientes inventados.
import { describe, it, expect, beforeAll, afterAll, beforeEach, vi } from "vitest";
import { createRequire } from "node:module";
import { readFileSync, existsSync } from "node:fs";
import { resolve } from "node:path";
import { ambiente } from "./ambiente";
import worker from "../src/index";
import { importar } from "../src/catalogo";
import { avisarLembretes, listarCrm } from "../src/crm";
import { linhasDaCopia } from "../src/copia";
import * as push from "../src/webpush";

const { chromium } = createRequire(import.meta.url)("playwright");
const PUB = resolve(__dirname, "../publico"), BASE = "https://painel.teste", site = JSON.parse(readFileSync(resolve(__dirname, "./amostra/dados.json"), "utf8"));
const pronto = existsSync(resolve(PUB, "painel/index.html"));
const iso = (d: number) => new Date(Date.now() - d * 86400e3).toISOString().slice(0, 10);
let env: any, fim: any, nav: any, ctx: any, p: any, cookie = "", nped = 0, cai = false, segura: any = null, status = 0;
const erros: string[] = [];
const acha = (sku: string) => site.produtos.find((q: any) => q.sku === sku);
async function cliente(id: number, nome: string, compras: [number, string][]) {
  await env.DB.prepare("INSERT INTO olist_contatos (olist_id, codigo, nome, celular, situacao, detalhe_ok, lido_em) VALUES (?,?,?,?,'A',1,?)").bind(id, "c" + id, nome, "819" + (80000000 + id), iso(0)).run();
  for (const [dias, sku] of compras) await env.DB.prepare("INSERT INTO olist_pedidos (olist_id, numero, data, nome, valor, situacao, cliente_codigo, itens, itens_ok, lido_em) VALUES (?,?,?,?,9000,'Entregue',?,?,1,?)")
    .bind(++nped + 5000, String(nped), iso(dias), nome, "c" + id, JSON.stringify([{ sku, nome: acha(sku).n, q: 1, v: 9000 }]), iso(0)).run();
}
const api = async (m: string, c: string, b?: any, ck = cookie) => { const r = await worker.fetch(new Request(BASE + c, { method: m, headers: { Cookie: ck, Origin: BASE }, ...(b ? { body: JSON.stringify(b) } : {}) }), env); return { s: r.status, j: (await r.json()) as any }; };

beforeAll(async () => {
  ({ env, fim } = await ambiente({ SETUP_TOKEN: "codigo-de-instalacao-teste", OLIST_TOKEN: "x", CHAVE_CRIPTO: "c".repeat(40) }));
  const antes = globalThis.fetch;
  vi.stubGlobal("fetch", async (u: any, i?: any) => (String(u).endsWith("/descricoes.json") ? new Response("{}") : antes(u, i)));
  acha("ATL17").at = true; acha("ATL17").st = 5; await importar(env, site, "teste");
  await cliente(101, "Acaba Logo", [[48, "ATL17"]]); await cliente(102, "Outra Pessoa", [[48, "ATL17"]]); await cliente(103, "Sem Nada", []); await cliente(104, "Comprou Ontem", [[1, "ATL17"]]);
  await api("POST", "/api/admin/instalar", { setup: "codigo-de-instalacao-teste", nome: "Dono", email: "dono@exemplo.com", senha: "Senha-forte-123" }, "");
  const e = await worker.fetch(new Request(BASE + "/api/admin/entrar", { method: "POST", headers: { "Content-Type": "application/json", Origin: BASE }, body: JSON.stringify({ email: "dono@exemplo.com", senha: "Senha-forte-123" }) }), env);
  cookie = e.headers.get("set-cookie")!.split(";")[0];
  if (!pronto) return;
  nav = await chromium.launch(); ctx = await nav.newContext({ viewport: { width: 390, height: 844 } }); p = await ctx.newPage();
  await ctx.addCookies([{ name: cookie.split("=")[0], value: cookie.slice(cookie.indexOf("=") + 1), url: BASE }]);
  p.on("pageerror", (x: any) => erros.push(String(x)));
  await ctx.route("**/*", async (rt: any) => {
    const q = rt.request(), u = new URL(q.url());
    if (u.origin !== BASE) return rt.fulfill({ status: 200, body: "fora", contentType: "text/html" });
    if (u.pathname === "/api/admin/crm") {
      if (cai) return rt.abort();
      if (status) return rt.fulfill({ status, body: "{}", contentType: "application/json" });
      if (segura && q.method() === "GET") { const r = await worker.fetch(new Request(q.url(), { headers: { Cookie: cookie } }), env), b = await r.text(); segura.leu(); await segura.solta; return rt.fulfill({ status: 200, body: b, contentType: "application/json" }); } // resposta tirada antes, entregue depois
    }
    if (u.pathname.startsWith("/painel/")) { const f = resolve(PUB, "." + (u.pathname.endsWith("/") ? u.pathname + "index.html" : u.pathname)); return existsSync(f) ? rt.fulfill({ status: 200, body: readFileSync(f), contentType: f.endsWith(".js") ? "application/javascript" : "text/html" }) : rt.fulfill({ status: 404, body: "" }); }
    const r = await worker.fetch(new Request(q.url(), { method: q.method(), headers: { ...q.headers(), Cookie: cookie }, body: q.postData() ?? undefined }), env);
    await rt.fulfill({ status: r.status, headers: Object.fromEntries(r.headers), body: Buffer.from(await r.arrayBuffer()) });
  });
}, 90_000);
beforeEach(async () => { cai = false; segura = null; status = 0; await p?.evaluate(() => localStorage.clear()).catch(() => {}); await env.DB.batch(["crm_registros", "painel_estado", "avisos_aparelhos"].map((t) => env.DB.prepare("DELETE FROM " + t))); });
afterAll(async () => { await nav?.close(); await fim?.(); vi.unstubAllGlobals(); vi.restoreAllMocks(); });

const lemb = (o: any = {}) => ({ id: "lembrete-1", tipo: "lembrete", cliente: "101", fone: "80000101", nome: "Maria da Silva", texto: "Ver se o whey chegou", quando: iso(0), avisar: new Date(Date.now() - 60e3).toISOString(), em: new Date().toISOString(), ...o });
const banco = async (id = "lembrete-1") => env.DB.prepare("SELECT * FROM crm_registros WHERE id=?").bind(id).first();

describe("servidor", () => {
  it("só com login; grava, muda sem duplicar e apaga", async () => {
    expect((await api("GET", "/api/admin/crm", undefined, "")).s).toBe(401); expect((await api("PUT", "/api/admin/crm", { itens: [lemb()] }, "")).s).toBe(401);
    for (const texto of ["Ver se o whey chegou", "Outro texto"]) expect((await api("PUT", "/api/admin/crm", { itens: [lemb({ texto })] })).s).toBe(200);
    const L = (await listarCrm(env)).itens; expect(L).toHaveLength(1); expect(L[0]).toMatchObject({ texto: "Outro texto", por: null }); expect((await banco()).por).toBe("dono@exemplo.com"); // nome só aparece quando mais de uma pessoa usa
    await api("PUT", "/api/admin/crm", { apagar: ["lembrete-1"] }); expect((await listarCrm(env)).itens).toHaveLength(0);
  });
  it("recusa dado errado e não grava nada do pacote", async () => {
    for (const o of [{ tipo: "x" }, { texto: "" }, { texto: "a".repeat(501) }, { quando: "31/12" }, { quando: "2026-99-99" }, { id: "a'b" }, { avisar: "amanhã" }]) expect((await api("PUT", "/api/admin/crm", { itens: [lemb({ id: "lembrete-2" }), lemb(o)] })).s, JSON.stringify(o)).toBe(400);
    expect((await listarCrm(env)).itens).toHaveLength(0);
  });
  it("registro não fica com hora do futuro", async () => {
    await api("PUT", "/api/admin/crm", { itens: [lemb({ em: "2099-01-01T00:00:00Z" })] }); expect(Date.parse((await banco()).criado_em)).toBeLessThanOrEqual(Date.now());
  });
  it("entra na cópia de segurança", async () => {
    await api("PUT", "/api/admin/crm", { itens: [lemb()] }); let t = ""; for await (const l of linhasDaCopia(env) as any) t += JSON.stringify(l); expect(t).toContain("Ver se o whey chegou");
  });
});

describe("aviso do lembrete", () => {
  let mandou: any[] = [], resp = "ok";
  beforeEach(async () => { mandou = []; resp = "ok"; vi.spyOn(push, "mandarAviso").mockImplementation(async (_e: any, _a: any, c: any) => { mandou.push(c); return resp as any; });
    await env.DB.prepare("INSERT INTO avisos_aparelhos (admin_id, endereco, p256dh, auth, nome, criado_em) VALUES (1,'https://web.push.apple.com/a','x','y','iPhone',?)").bind(iso(0)).run(); });
  it("na hora, uma vez só, com o primeiro nome", async () => {
    await api("PUT", "/api/admin/crm", { itens: [lemb(), lemb({ id: "lembrete-2", avisar: new Date(Date.now() + 36e5).toISOString() }), lemb({ id: "lembrete-3", avisar: "" }), lemb({ id: "lembrete-4", feito: new Date().toISOString() })] });
    await Promise.all([avisarLembretes(env), avisarLembretes(env)]); await avisarLembretes(env);
    expect(mandou).toHaveLength(1); expect(mandou[0]).toMatchObject({ titulo: "Lembrete: Maria", texto: "Ver se o whey chegou", url: "/painel/?lembrete=lembrete-1" });
  });
  it("vários na mesma hora viram um aviso", async () => {
    await api("PUT", "/api/admin/crm", { itens: [lemb(), lemb({ id: "lembrete-2", nome: "João Lima" })] }); await avisarLembretes(env);
    expect(mandou).toHaveLength(1); expect(mandou[0]).toMatchObject({ titulo: "2 lembretes para agora", url: "/painel/?lembrete=hoje" }); expect(mandou[0].texto).toContain("João");
  });
  it("falhou: tenta de novo com espera e desiste depois de cinco", async () => {
    await api("PUT", "/api/admin/crm", { itens: [lemb()] }); resp = "erro 500"; const t = Date.now();
    await avisarLembretes(env, t); await avisarLembretes(env, t + 1000); expect(mandou).toHaveLength(1);
    for (let i = 1; i < 10; i++) await avisarLembretes(env, t + i * 2 * 36e5); expect(mandou).toHaveLength(5);
  });
  it("mudar a hora avisa de novo; mudar só o texto não", async () => {
    await api("PUT", "/api/admin/crm", { itens: [lemb()] }); const av = (await banco()).avisar_em; await avisarLembretes(env);
    await api("PUT", "/api/admin/crm", { itens: [lemb({ avisar: av, texto: "Outro" })] }); await avisarLembretes(env); expect(mandou).toHaveLength(1);
    await api("PUT", "/api/admin/crm", { itens: [lemb({ avisar: new Date(Date.now() - 1000).toISOString() })] }); await avisarLembretes(env); expect(mandou).toHaveLength(2);
  });
  it("entrada no painel vencida: o aviso vai sem nome nem texto", async () => {
    await env.DB.prepare("UPDATE avisos_aparelhos SET sessao='vencida'").run(); await api("PUT", "/api/admin/crm", { itens: [lemb()] }); await avisarLembretes(env);
    expect(mandou[0].titulo).toBe("Lembrete da loja"); expect(JSON.stringify(mandou[0])).not.toMatch(/Maria|whey/);
  });
});

const abrir = async (c = "") => { await p.goto(BASE + "/painel/" + c); await p.waitForFunction(() => (window as any).__painel?.S.cl?.length >= 4 && (window as any).__avisosPode); };
const clientes = async () => { await p.evaluate(() => { const P = (window as any).__painel; P.S.clModo = P.S.clQ = ""; P.go("clientes"); }); await p.waitForSelector(".pxhero"); };
const ficha = async (nome: string) => { await p.evaluate(() => (window as any).__painel.closeSheet()); await clientes(); await p.fill("#clQ", nome); await p.click(".rclist .rco"); await p.waitForSelector(".crmtb"); };
const gravou = async () => { await p.waitForTimeout(700); await p.evaluate(() => (window as any).__painelReal.espera()); };
const hoje = () => p.$$eval(".crmh .rcr", (l: any[]) => l.map((x) => x.querySelector("b").textContent + ": " + x.querySelector("small").textContent));
const fechar = () => p.click("#layer [data-close]");

describe.skipIf(!pronto)("no painel", () => {
  it("anotação e lembrete ficam depois de recarregar; Para hoje mostra cada cliente uma vez, com o lembrete na frente", async () => {
    await abrir(); await clientes(); expect((await hoje()).map((x: string) => x.split(":")[0]).sort()).toEqual(["Acaba Logo", "Outra Pessoa"]);
    await ficha("Acaba Logo"); await p.click("[data-crmnota]"); await p.click("[data-crmnotaok]"); expect(await p.$("#crmT.err")).toBeTruthy();
    await p.fill("#crmT", "Só gosta de <b>chocolate</b>"); await p.click("[data-crmnotaok]");
    await p.click("[data-crmlemb]"); await p.fill("#crmT", "Ver se chegou"); await p.click('.crmq .chip:has-text("Hoje")');
    await p.fill("#crmH", "00:00"); await p.click("[data-crmlembok]"); expect(await p.$("#crmH.err")).toBeTruthy(); // hora que já passou
    await p.click("label.sw:has(#crmA)"); await p.click("[data-crmlembok]"); await gravou();
    await abrir(); await clientes(); const L = await hoje(); expect(L[0]).toBe("Acaba Logo: Ver se chegou"); expect(L).toHaveLength(2);
    await ficha("Acaba Logo"); const t = await p.textContent(".crmtl"); expect(t).toContain("Só gosta de <b>chocolate</b>"); expect(t).toContain("Lembrar hoje"); expect(t).toContain("Comprou R$ 90,00");
    await p.click(".crme.lb .crmcx"); await p.click("[data-crmfeito]"); await gravou(); await clientes(); expect((await hoje())[0]).not.toContain("Ver se chegou");
    await ficha("Acaba Logo"); expect(await p.textContent(".crmtl")).toContain("Lembrete feito");
    await p.click('.crmcx:has-text("Anotação")'); await p.click("[data-crmapaga]"); await p.click("[data-crmsim]"); await gravou(); expect((await listarCrm(env)).itens.map((x: any) => x.tipo)).toEqual(["lembrete"]);
  });
  it("mensagem mandada fica gravada (sumia ao recarregar) e o cliente descansa em todas as ferramentas", async () => {
    await abrir(); await clientes(); const [n] = await Promise.all([ctx.waitForEvent("page"), p.click('.crmh .rcr:has-text("Acaba Logo") [data-recok]')]); await n.close(); await gravou();
    expect((await listarCrm(env)).itens).toMatchObject([{ tipo: "msg", texto: "Produto acabando", cliente: "101" }]);
    await abrir(); await clientes(); expect((await hoje()).join()).not.toContain("Acaba Logo");
    await ficha("Acaba Logo"); expect(await p.textContent(".crmtl")).toContain("Você chamou no WhatsApp"); await fechar();
    await clientes(); await p.click("[data-clpromo]"); await p.click('[data-clpgo="todos"]'); expect(await p.textContent(".sheet")).toContain("1 foi chamado nos últimos 7 dias");
    await p.click("[data-cpgo]"); const total = await p.textContent(".sheet h2"); expect(total).toBe("Enviando 1 de 3");
    const [m] = await Promise.all([ctx.waitForEvent("page"), p.click("[data-cpsent]")]); await m.close(); await gravou();
    expect((await listarCrm(env)).itens.filter((x: any) => x.texto === "Promoção")).toHaveLength(1);
  });
  it("promoção mandada por outra ferramenta tira da recompra; conversa na ficha não", async () => {
    await api("PUT", "/api/admin/crm", { itens: [lemb({ id: "promocao-1", tipo: "msg", texto: "Promoção", cliente: "101" }), lemb({ id: "conversa-1", tipo: "conversa", texto: "Conversa", cliente: "102", fone: "80000102" })] });
    await abrir(); await clientes(); expect((await hoje()).map((x: string) => x.split(":")[0])).toEqual(["Outra Pessoa"]);
  });
  it("Voltar para a lista desfaz o descanso daquele aviso", async () => {
    await abrir(); await clientes(); const [n] = await Promise.all([ctx.waitForEvent("page"), p.click('.crmh .rcr:has-text("Acaba Logo") [data-recok]')]); await n.close(); await p.waitForTimeout(500);
    await p.evaluate(() => { const P = (window as any).__painel; P.S.clModo = "rec"; P.S.recAba = "cham"; P.go("clientes"); }); await p.click("[data-recv]"); await p.click("[data-recvolta]"); await gravou(); await clientes(); expect((await hoje()).join()).toContain("Acaba Logo");
  });
  it("a ficha mudou de número: acha pelo celular", async () => {
    await api("PUT", "/api/admin/crm", { itens: [lemb({ cliente: "999999" })] }); await abrir(); await clientes(); expect((await hoje())[0]).toBe("Acaba Logo: Ver se o whey chegou");
  });
  it("sem internet não perde: guarda na tela e manda depois", async () => {
    await abrir(); await ficha("Sem Nada"); cai = true; await p.click("[data-crmnota]"); await p.fill("#crmT", "Anotado sem internet"); await p.click("[data-crmnotaok]"); await p.waitForTimeout(900); expect((await listarCrm(env)).itens).toHaveLength(0);
    cai = false; await p.click('[data-crmaba$="|dados"]'); await gravou(); expect((await listarCrm(env)).itens).toMatchObject([{ texto: "Anotado sem internet" }]);
  });
  const anota = async (nome: string, txt: string) => { await ficha(nome); await p.click("[data-crmnota]"); await p.fill("#crmT", txt); await p.click("[data-crmnotaok]"); };
  const textos = async () => (await listarCrm(env)).itens.map((x: any) => x.texto).sort();
  it("anotar enquanto a lista está sendo relida: a resposta velha não apaga a anotação", async () => {
    await api("PUT", "/api/admin/crm", { itens: [lemb({ id: "antiga-01", tipo: "nota", texto: "Antiga" })] }); await abrir(); await clientes();
    let leu: any, solta: any; const lido = new Promise((r) => (leu = r)); segura = { leu, solta: new Promise((r) => (solta = r)) };
    await p.evaluate(() => { (window as any).__rele = (window as any).__painelReal.relerCrm(true); }); await lido;
    await anota("Sem Nada", "Durante a leitura"); await gravou(); expect(await textos()).toEqual(["Antiga", "Durante a leitura"]);
    solta(); await p.evaluate(() => (window as any).__rele); segura = null; await p.click('[data-crmaba$="|dados"]'); await gravou(); expect(await textos()).toEqual(["Antiga", "Durante a leitura"]);
    await ficha("Sem Nada"); expect(await p.textContent(".crmtl")).toContain("Durante a leitura");
  });
  it("entrada vencida ao salvar: a anotação fica guardada e é salva na volta", async () => {
    await abrir(); await ficha("Sem Nada"); status = 401; await p.click("[data-crmnota]"); await p.fill("#crmT", "Antes de vencer"); await Promise.all([p.waitForNavigation(), p.click("[data-crmnotaok]")]); expect(await textos()).toEqual([]);
    status = 0; await abrir(); await p.click("#main"); await gravou(); expect(await textos()).toEqual(["Antes de vencer"]); expect(await p.evaluate(() => Object.keys(localStorage).filter((k) => k.startsWith("rl-crm")))).toEqual([]);
  });
  it("queda da internet no meio do dia não trava as anotações", async () => {
    await abrir(); await ficha("Sem Nada"); cai = true; await p.evaluate(() => (window as any).__painelReal.relerCrm(true)); await p.click("[data-crmnota]"); expect(await p.$("#crmT")).toBeTruthy(); await p.fill("#crmT", "Segue anotando"); await p.click("[data-crmnotaok]"); await p.waitForTimeout(600);
    cai = false; await p.click('[data-crmaba$="|dados"]'); await gravou(); expect(await textos()).toEqual(["Segue anotando"]);
  });
  it("abriu sem o histórico: avisa, aceita anotação e mensagem, e junta tudo quando a internet volta", async () => {
    await api("PUT", "/api/admin/crm", { itens: [lemb({ id: "antiga-01", tipo: "nota", texto: "Antiga", cliente: "103" })] }); cai = true; await abrir(); await anota("Sem Nada", "Sem histórico"); expect(await p.textContent(".sheet")).toContain("ainda não carregou");
    cai = false; await p.click('[data-crmaba$="|dados"]'); await gravou(); expect(await textos()).toEqual(["Antiga", "Sem histórico"]); await ficha("Sem Nada"); const t = await p.textContent(".crmtl"); expect(t).toContain("Antiga"); expect(t).toContain("Sem histórico");
  });
  it("cliente sem nome salva; registro recusado não prende os outros", async () => {
    await abrir(); await p.evaluate(() => { const S = (window as any).__painel.S, n = (id: string, txt: string, nome: string) => ({ id, tipo: "nota", cl: "103", fone: "", nome, txt, quando: "", avisar: "", feito: "", em: new Date().toISOString() });
      S.crm = [n("nota-boa-1", "Boa 1", ""), n("nota-ruim", "x".repeat(501), "Ruim"), n("nota-boa-2", "Boa 2", "Fulano"), ...S.crm]; });
    await p.click("#main"); await gravou(); expect(await textos()).toEqual(["Boa 1", "Boa 2"]); await p.waitForTimeout(500); await anota("Sem Nada", "Depois"); await gravou(); expect(await textos()).toEqual(["Boa 1", "Boa 2", "Depois"]);
  });
  it("Voltar para a lista não apaga chamadas antigas", async () => {
    await api("PUT", "/api/admin/crm", { itens: [lemb({ id: "chamada-velha", tipo: "msg", texto: "Produto acabando", em: new Date(Date.now() - 200 * 864e5).toISOString() })] });
    await abrir(); await clientes(); const [n] = await Promise.all([ctx.waitForEvent("page"), p.click('.crmh .rcr:has-text("Acaba Logo") [data-recok]')]); await n.close(); await p.waitForTimeout(500); expect(await textos()).toHaveLength(2);
    await p.evaluate(() => { const P = (window as any).__painel; P.S.clModo = "rec"; P.S.recAba = "cham"; P.go("clientes"); }); await p.click("[data-recv]"); await p.click("[data-recvolta]"); await gravou(); expect((await listarCrm(env)).itens.map((x: any) => x.id)).toEqual(["chamada-velha"]);
  });
  it("dois aparelhos: mudar o texto num não desfaz o que o outro marcou, nem traz de volta o apagado", async () => {
    await api("PUT", "/api/admin/crm", { itens: [lemb(), lemb({ id: "lembrete-2", texto: "Segundo" })] }); await abrir(); await clientes();
    await api("PUT", "/api/admin/crm", { mudar: [{ id: "lembrete-1", feito: new Date().toISOString() }], apagar: ["lembrete-2"] });
    await p.evaluate(() => { const S = (window as any).__painel.S; S.crm = S.crm.map((r: any) => ({ ...r, txt: r.txt + " mudado" })); }); await p.click("#main"); await gravou();
    const l = (await listarCrm(env)).itens; expect(l).toHaveLength(1); expect(l[0].texto).toBe("Ver se o whey chegou mudado"); expect(l[0].feito_em).toBeTruthy();
    await p.evaluate(() => (window as any).__painelReal.relerCrm(true)); expect(await p.evaluate(() => (window as any).__painel.S.crm.map((r: any) => [r.id, !!r.feito]))).toEqual([["lembrete-1", true]]);
  });
  it("muitas anotações longas acumuladas vão em pacotes", async () => {
    await abrir(); await p.evaluate(() => { const S = (window as any).__painel.S; S.crm = Array.from({ length: 150 }, (_, i) => ({ id: "longa-nota-" + i, tipo: "nota", cl: "103", fone: "", nome: "Sem Nada", txt: "ã".repeat(500), quando: "", avisar: "", feito: "", em: new Date().toISOString() })); });
    await p.click("#main"); await gravou(); expect(await textos()).toHaveLength(150);
  });
  it("tocar no aviso do celular abre o lembrete", async () => {
    await api("PUT", "/api/admin/crm", { itens: [lemb()] }); await abrir("?lembrete=lembrete-1"); await p.waitForSelector("[data-crmfeito]"); expect(await p.textContent(".sheet")).toContain("Ver se o whey chegou");
  });
  it("nada passa da largura do celular e nenhum erro na página", async () => {
    await api("PUT", "/api/admin/crm", { itens: [lemb({ texto: "palavraenorme".repeat(20) })] }); await abrir(); await clientes();
    const passa = () => p.evaluate(() => Math.max(document.documentElement.scrollWidth, ...[...document.querySelectorAll("#main *, #layer *")].filter((e: any) => !e.closest("svg,.tabs,.chips")).map((e) => e.getBoundingClientRect().right)));
    expect(await passa()).toBeLessThanOrEqual(391); await p.click("[data-crmver]"); expect(await passa()).toBeLessThanOrEqual(391); await p.click("#layer [data-clv]"); expect(await passa()).toBeLessThanOrEqual(391);
    expect(erros).toEqual([]);
  });
});
