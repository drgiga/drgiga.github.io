// CRM (28/12, Fernando): histórico, lembretes, fila única, descanso entre mensagens, negociações e resultado. Clientes inventados.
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
const hojeLocal = () => { const d = new Date(); return new Date(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate())).toISOString().slice(0, 10); };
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
  it("negociação: confere etapa e valor; mudar a etapa não mexe em outro tipo de registro", async () => {
    const n = lemb({ id: "negocio-1", tipo: "neg", quando: "", avisar: "", etapa: "preco", etapaEm: iso(1), valor: 12990 });
    for (const x of [{ etapa: "Outra etapa" }, { valor: -1 }, { valor: 1.5 }, { valor: "9" }]) expect((await api("PUT", "/api/admin/crm", { itens: [{ ...n, ...x }] })).s).toBe(400);
    expect((await api("PUT", "/api/admin/crm", { itens: [n, lemb()] })).s).toBe(200); await api("PUT", "/api/admin/crm", { mudar: [{ id: "negocio-1", etapa: "nao", motivo: "Preço" }, { id: "lembrete-1", etapa: "fechou" }] });
    expect(await banco("negocio-1")).toMatchObject({ etapa: "nao", motivo: "Preço", valor: 12990, texto: "Ver se o whey chegou" }); expect((await banco())!.etapa).toBeNull();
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
  beforeEach(async () => { mandou = []; resp = "ok"; vi.spyOn(push, "mandarAviso").mockImplementation(async (_e: any, a: any, c: any) => { mandou.push({ ...c, para: a.endereco }); return resp as any; });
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
  it("cada pessoa recebe só os seus; de quem saiu da equipe, todos recebem", async () => {
    await env.DB.batch([env.DB.prepare("INSERT INTO admins (id, email, nome, senha_hash, papel, ativo, criado_em) VALUES (9,'ana@exemplo.com','Ana','x','completo',1,'2026-01-01')"), env.DB.prepare("INSERT INTO avisos_aparelhos (admin_id, endereco, p256dh, auth, nome, criado_em) VALUES (9,'https://web.push.apple.com/ana','x','y','iPhone',?)").bind(iso(0))]);
    await api("PUT", "/api/admin/crm", { itens: [lemb(), lemb({ id: "lembrete-2", nome: "João Lima" })] }); await env.DB.prepare("UPDATE crm_registros SET por='ana@exemplo.com' WHERE id='lembrete-2'").run(); await avisarLembretes(env);
    expect(mandou.map((m) => [m.para.split("/").pop(), m.titulo]).sort()).toEqual([["a", "Lembrete: Maria"], ["ana", "Lembrete: João"]]);
    mandou = []; await env.DB.batch([env.DB.prepare("UPDATE admins SET ativo=0 WHERE id=9"), env.DB.prepare("DELETE FROM avisos_aparelhos WHERE admin_id=9"), env.DB.prepare("UPDATE crm_registros SET avisado_em=NULL, tentativas=0 WHERE id='lembrete-2'")]); await avisarLembretes(env);
    expect(mandou.map((m) => m.para.split("/").pop())).toEqual(["a"]); await env.DB.prepare("DELETE FROM admins WHERE id=9").run();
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
const clientes = async () => { await p.evaluate(() => { const P = (window as any).__painel; P.S.clModo = P.S.clQ = ""; P.S.clTab = ""; P.go("clientes"); }); await p.waitForSelector(".cjt"); };
const ficha = async (nome: string) => { await p.evaluate(() => (window as any).__painel.closeSheet()); await clientes(); await p.fill("#clQ", nome); await p.click(".rclist .rco"); await p.waitForSelector("#layer [data-crmaba]"); if (await p.locator('.cjm [data-crmaba$="|hist"]').count()) await p.click('.cjm [data-crmaba$="|hist"]'); };
const gravou = async () => { await p.waitForTimeout(700); await p.evaluate(() => (window as any).__painelReal.espera()); };
const comecar = async () => { if (!(await p.inputValue("#flN"))) await p.fill("#flN", "Novidade"); await p.locator('[data-fl="comeca"]:visible').click(); await p.waitForSelector("#flNome"); };
const encerrar = async () => { await p.click('.flh .ic'); await p.click('[data-fl="encerra"]'); await p.click('[data-fl="encerrasim"]'); await p.waitForSelector('.crmtabs'); };
const crm = async (aba = "") => { await p.evaluate((a: string) => { const P = (window as any).__painel; P.closeSheet(); P.S.crmG = P.S.recAba = ""; P.S.crmAba = a; P.S.crmSel = null; P.S.crmQ = ""; P.go("crm"); }, aba); await p.waitForSelector(".crmtabs"); };
const fila = async () => { await crm(); return p.$$eval(".crmh .rcr", (l: any[]) => l.map((x) => x.querySelector("b").textContent + ": " + x.querySelector("small").textContent)); };
const chamar = async (nome: string) => { await crm(); const [n] = await Promise.all([ctx.waitForEvent("page"), p.click(`.crmh .rcr:has-text("${nome}") [data-crmat]`)]); const u = n.url(); await n.close(); await p.waitForTimeout(400); return u; };
const fechar = () => p.evaluate(() => (window as any).__painel.closeSheet(true));

describe.skipIf(!pronto)("no painel", () => {
  it("anotação e lembrete ficam depois de recarregar; Para hoje mostra cada cliente uma vez, com o lembrete na frente", async () => {
    await abrir(); expect((await fila()).map((x: string) => x.split(":")[0]).sort()).toEqual(["Acaba Logo", "Outra Pessoa"]);
    await ficha("Acaba Logo"); await p.click("[data-crmnota]"); await p.click("[data-crmnotaok]"); expect(await p.$("#crmT.err")).toBeTruthy();
    await p.fill("#crmT", "Só gosta de <b>chocolate</b>"); await p.click("[data-crmnotaok]");
    await p.click("[data-crmlemb]"); await p.fill("#crmT", "Ver se chegou"); await p.click('.crmq .chip:has-text("Hoje")');
    await p.fill("#crmH", "00:00"); await p.click("[data-crmlembok]"); expect(await p.$("#crmH.err")).toBeTruthy(); // hora que já passou
    await p.click("label.sw:has(#crmA)"); await p.click("[data-crmlembok]"); await gravou();
    await abrir(); const L = await fila(); expect(L[0]).toBe("Acaba Logo: Ver se chegou"); expect(L).toHaveLength(2);
    await ficha("Acaba Logo"); const t = await p.textContent(".crmtl"); expect(t).toContain("Só gosta de <b>chocolate</b>"); expect(t).toContain("Lembrar hoje"); expect(t).toContain("Comprou R$ 90,00");
    await p.click(".crme.lb .crmcx"); await p.click("[data-crmfeito]"); await gravou(); expect((await fila())[0]).not.toContain("Ver se chegou");
    await ficha("Acaba Logo"); expect(await p.textContent(".crmtl")).toContain("Lembrete feito");
    await p.click('.crmcx:has-text("Anotação")'); await p.click("[data-crmapaga]"); await p.click("[data-crmsim]"); await gravou(); expect((await listarCrm(env)).itens.map((x: any) => x.tipo)).toEqual(["lembrete"]);
  });
  it("mensagem mandada fica gravada (sumia ao recarregar) e o cliente descansa em todas as ferramentas", async () => {
    await abrir(); await chamar("Acaba Logo"); await gravou();
    expect((await listarCrm(env)).itens).toMatchObject([{ tipo: "msg", texto: "Produto acabando", cliente: "101" }]);
    await abrir(); expect((await fila()).join()).not.toContain("Acaba Logo");
    await ficha("Acaba Logo"); expect(await p.textContent(".crmtl")).toContain("Você chamou no WhatsApp"); await fechar();
    await crm(); await p.click("[data-clpromo]"); await p.click('[data-clpgo="todos"]'); expect(await p.textContent("#main")).toMatch(/Faltam\s*2\s*Já receberam\s*1/);
    await comecar(); expect(await p.textContent(".flcl small")).toContain("Cliente 1 de 2");
    const [m] = await Promise.all([ctx.waitForEvent("page"), p.click('[data-fl="abre"]')]); await m.close(); await gravou(); expect((await listarCrm(env)).itens.filter((x: any) => x.texto === "Promoção: Novidade")).toHaveLength(0); // abrir não prova envio
    const [m2] = await Promise.all([ctx.waitForEvent("page"), p.click('[data-fl="enviei"]')]); await m2.close(); await gravou();
    expect((await listarCrm(env)).itens.filter((x: any) => x.texto === "Promoção: Novidade")).toHaveLength(1);
  });
  it("promoção mandada por outra ferramenta tira da recompra; conversa na ficha não", async () => {
    await api("PUT", "/api/admin/crm", { itens: [lemb({ id: "promocao-1", tipo: "msg", texto: "Promoção", cliente: "101" }), lemb({ id: "conversa-1", tipo: "conversa", texto: "Conversa", cliente: "102", fone: "80000102" })] });
    await abrir(); expect((await fila()).map((x: string) => x.split(":")[0])).toEqual(["Outra Pessoa"]);
  });
  it("Voltar para a lista desfaz o descanso daquele aviso", async () => {
    await abrir(); await chamar("Acaba Logo"); await p.waitForTimeout(500);
    await p.evaluate(() => { const P = (window as any).__painel; P.S.crmAba = "rec"; P.S.recAba = "cham"; P.go("crm"); }); await p.click("[data-recv]"); await p.click("[data-recvolta]"); await gravou(); expect((await fila()).join()).toContain("Acaba Logo");
  });
  it("a ficha mudou de número: acha pelo celular", async () => {
    await api("PUT", "/api/admin/crm", { itens: [lemb({ cliente: "999999" })] }); await abrir(); expect((await fila())[0]).toBe("Acaba Logo: Ver se o whey chegou");
  });
  it("sem internet não perde: guarda na tela e manda depois", async () => {
    await abrir(); await ficha("Sem Nada"); cai = true; await p.click("[data-crmnota]"); await p.fill("#crmT", "Anotado sem internet"); await p.click("[data-crmnotaok]"); await p.waitForTimeout(900); expect((await listarCrm(env)).itens).toHaveLength(0);
    cai = false; await p.click("#layer .cjb"); await gravou(); expect((await listarCrm(env)).itens).toMatchObject([{ texto: "Anotado sem internet" }]);
  });
  const anota = async (nome: string, txt: string) => { await ficha(nome); await p.click("[data-crmnota]"); await p.fill("#crmT", txt); await p.click("[data-crmnotaok]"); };
  const textos = async () => (await listarCrm(env)).itens.map((x: any) => x.texto).sort();
  it("anotar enquanto a lista está sendo relida: a resposta velha não apaga a anotação", async () => {
    await api("PUT", "/api/admin/crm", { itens: [lemb({ id: "antiga-01", tipo: "nota", texto: "Antiga" })] }); await abrir(); await clientes();
    let leu: any, solta: any; const lido = new Promise((r) => (leu = r)); segura = { leu, solta: new Promise((r) => (solta = r)) };
    await p.evaluate(() => { (window as any).__rele = (window as any).__painelReal.relerCrm(true); }); await lido;
    await anota("Sem Nada", "Durante a leitura"); await gravou(); expect(await textos()).toEqual(["Antiga", "Durante a leitura"]);
    solta(); await p.evaluate(() => (window as any).__rele); segura = null; await p.click("#layer .cjb"); await gravou(); expect(await textos()).toEqual(["Antiga", "Durante a leitura"]);
    await ficha("Sem Nada"); expect(await p.textContent(".crmtl")).toContain("Durante a leitura");
  });
  it("entrada vencida ao salvar: a anotação fica guardada e é salva na volta", async () => {
    await abrir(); await ficha("Sem Nada"); status = 401; await p.click("[data-crmnota]"); await p.fill("#crmT", "Antes de vencer"); await Promise.all([p.waitForNavigation(), p.click("[data-crmnotaok]")]); expect(await textos()).toEqual([]);
    status = 0; await abrir(); await gravou(); expect(await textos()).toEqual(["Antes de vencer"]); // vai sozinha, sem tocar em nada
    expect(await p.evaluate(() => Object.keys(localStorage).filter((k) => k.startsWith("rl-crm")))).toEqual([]);
  });
  it("entrada vencida na releitura: quem está escrevendo não perde o texto", async () => {
    await abrir(); await ficha("Sem Nada"); await p.click("[data-crmnota]"); await p.fill("#crmT", "Escrevendo agora"); status = 401; await p.evaluate(() => { (window as any).__mesma = 1; return (window as any).__painelReal.relerCrm(true); });
    await p.waitForTimeout(400); expect(await p.inputValue("#crmT")).toBe("Escrevendo agora"); expect(await p.evaluate(() => (window as any).__mesma)).toBe(1); status = 0;
    await p.click("[data-crmnotaok]"); await gravou(); expect(await textos()).toEqual(["Escrevendo agora"]); await fechar(); status = 401; await Promise.all([p.waitForNavigation(), p.evaluate(() => { (window as any).__painelReal.relerCrm(true); })]);
  });
  it("queda da internet no meio do dia não trava as anotações", async () => {
    await abrir(); await ficha("Sem Nada"); cai = true; await p.evaluate(() => (window as any).__painelReal.relerCrm(true)); await p.click("[data-crmnota]"); expect(await p.$("#crmT")).toBeTruthy(); await p.fill("#crmT", "Segue anotando"); await p.click("[data-crmnotaok]"); await p.waitForTimeout(600);
    cai = false; await p.click("#layer .cjb"); await gravou(); expect(await textos()).toEqual(["Segue anotando"]);
  });
  it("abriu sem o histórico: avisa, aceita anotação e mensagem, e junta tudo quando a internet volta", async () => {
    await api("PUT", "/api/admin/crm", { itens: [lemb({ id: "antiga-01", tipo: "nota", texto: "Antiga", cliente: "103" })] }); cai = true; await abrir(); await anota("Sem Nada", "Sem histórico"); expect(await p.textContent(".sheet")).toContain("ainda não carregou");
    cai = false; await p.click("#layer .cjb"); await gravou(); expect(await textos()).toEqual(["Antiga", "Sem histórico"]); await ficha("Sem Nada"); const t = await p.textContent(".crmtl"); expect(t).toContain("Antiga"); expect(t).toContain("Sem histórico");
  });
  it("cliente sem nome salva; registro recusado não prende os outros", async () => {
    await abrir(); await p.evaluate(() => { const S = (window as any).__painel.S, n = (id: string, txt: string, nome: string) => ({ id, tipo: "nota", cl: "103", fone: "", nome, txt, quando: "", avisar: "", feito: "", em: new Date().toISOString() });
      S.crm = [n("nota-boa-1", "Boa 1", ""), n("nota-ruim", "x".repeat(501), "Ruim"), n("nota-boa-2", "Boa 2", "Fulano"), ...S.crm]; });
    await p.click("#main"); await gravou(); expect(await textos()).toEqual(["Boa 1", "Boa 2"]); await p.waitForTimeout(500); await anota("Sem Nada", "Depois"); await gravou(); expect(await textos()).toEqual(["Boa 1", "Boa 2", "Depois"]);
    let puts = 0; const conta = (q: any) => { if (q.method() === "PUT" && q.url().endsWith("/admin/crm")) puts++; }; p.on("request", conta); await abrir(); await p.click("#main"); await gravou(); p.off("request", conta); // recarregou: o recusado continua na tela e não é mandado de novo
    expect(await p.evaluate(() => (window as any).__painel.S.crm.some((r: any) => r.id === "nota-ruim"))).toBe(true); expect(puts).toBe(0);
  });
  it("Voltar para a lista não apaga chamadas antigas", async () => {
    await api("PUT", "/api/admin/crm", { itens: [lemb({ id: "chamada-velha", tipo: "msg", texto: "Produto acabando", em: new Date(Date.now() - 200 * 864e5).toISOString() })] });
    await abrir(); await chamar("Acaba Logo"); await p.waitForTimeout(500); expect(await textos()).toHaveLength(2);
    await p.evaluate(() => { const P = (window as any).__painel; P.S.crmAba = "rec"; P.S.recAba = "cham"; P.go("crm"); }); await p.click("[data-recv]"); await p.click("[data-recvolta]"); await gravou(); expect((await listarCrm(env)).itens.map((x: any) => x.id)).toEqual(["chamada-velha"]);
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
  const neg = (o: any = {}) => lemb({ id: "negocio-1", tipo: "neg", cliente: "103", fone: "80000103", nome: "Sem Nada", texto: "Quer creatina", quando: "", avisar: "", etapa: "perg", etapaEm: new Date().toISOString(), valor: 9990, ...o });
  const ha = (d: number) => new Date(Date.now() - d * 864e5).toISOString();
  it("fila única: um motivo por cliente, aniversário, quem sumiu com limite por dia, e Agora não", async () => {
    await cliente(105, "Sumiu Um", [[150, "ATL17"], [200, "ATL17"]]); await cliente(106, "Sumiu Dois", [[160, "ATL17"], [210, "ATL17"], [260, "ATL17"]]);
    await env.DB.prepare("UPDATE olist_contatos SET nascimento=? WHERE olist_id=103").bind("1990" + hojeLocal().slice(4)).run();
    await api("PUT", "/api/admin/crm", { itens: [neg({ cliente: "104", nome: "Comprou Ontem", fone: "80000104", etapaEm: ha(3), em: new Date().toISOString() })] });
    await abrir(); const L = await fila(); expect(L.map((x: string) => x.split(":")[0])).toEqual(["Comprou Ontem", "Acaba Logo", "Outra Pessoa", "Sem Nada", "Sumiu Dois", "Sumiu Um"]); expect(L[0]).toContain("parado há 3 dias"); expect(L[3]).toContain("Faz aniversário hoje");
    const u = decodeURIComponent(await p.getAttribute('.crmh .rcr:has-text("Sumiu Dois") [data-crmat]', "href")); expect(u).toContain("Aqui é Dono, da "); expect(u).toContain("responda SAIR");
    await p.click("[data-crmcfg]"); await p.selectOption("#crmCq", "5"); await p.click("label.sw:has(#crmCa)"); await p.selectOption("#recDs", "10"); await p.click("[data-crmcfgok]"); await gravou();
    await p.click('[data-crmsel="106"]'); await p.click("[data-crmpula]"); await gravou(); await abrir(); expect((await fila()).map((x: string) => x.split(":")[0])).toEqual(["Comprou Ontem", "Acaba Logo", "Outra Pessoa", "Sumiu Um"]);
    await p.evaluate(() => (document.querySelector("[data-crmcfg]") as any).click()); await p.click("#layer [data-reccfg]"); await p.click("[data-reccfgok]"); await gravou(); await abrir(); await p.evaluate(() => (window as any).__painel.go("crm")); await p.click("[data-crmcfg]"); // salvar o aviso de recompra não desfaz os ajustes do CRM
    expect([await p.inputValue("#crmCq"), await p.inputValue("#recDs"), await p.isChecked("#crmCa")]).toEqual(["5", "10", false]);
    await env.DB.batch([env.DB.prepare("DELETE FROM olist_contatos WHERE olist_id>104"), env.DB.prepare("DELETE FROM olist_pedidos WHERE cliente_codigo IN ('c105','c106')"), env.DB.prepare("UPDATE olist_contatos SET nascimento=NULL")]);
  });
  it("dizer quem está falando: desliga no aparelho; mudar o texto vale para o link", async () => {
    await abrir(); await crm(); await p.click('[data-crmsel="101"]'); expect(await p.textContent(".crmtx")).toContain("Aqui é Dono"); await p.click(".crmsou"); expect(await p.textContent(".crmtx")).not.toContain("Dono");
    await p.click("[data-crmed]"); await p.fill("#crmMt", "Texto & meu"); expect(await p.getAttribute("#layer [data-crmat]", "href")).toContain(encodeURIComponent("Texto & meu"));
    await abrir(); await crm(); await p.click('[data-crmsel="101"]'); expect(await p.textContent(".crmtx")).not.toContain("Dono");
  });
  it("copiar a mensagem: só o Enviei vira registro, com o motivo da fila; Ainda não volta; vale o texto mudado", async () => {
    await api("PUT", "/api/admin/crm", { itens: [] }); await ctx.grantPermissions(["clipboard-read", "clipboard-write"]).catch(() => {});
    const copiado = async () => { await p.waitForSelector(".crmcop"); return p.evaluate(() => (window as any).__cop); };
    await abrir(); await p.evaluate(() => { Object.defineProperty(navigator, "clipboard", { configurable: true, value: { writeText: async (t: string) => { (window as any).__cop = t; } } }); });
    const msgs = async () => (await listarCrm(env)).itens.filter((x: any) => x.tipo === "msg"), antes = (await msgs()).length;
    await crm(); await p.click('[data-crmsel="101"]'); await p.click("#layer [data-crmed]"); await p.fill("#crmMt", "Texto meu"); await p.click("#layer [data-crmcop]"); expect(await copiado()).toBe("Texto meu");
    expect(await p.textContent(".crmcop")).toContain("Você enviou?"); expect(await p.$("#layer [data-crmat]")).toBeNull(); await gravou(); expect((await msgs()).length).toBe(antes);
    await p.click("[data-crmcopnao]"); expect(await p.textContent("#layer .crmtx")).toContain("Texto meu"); await p.click("#layer [data-crmcop]"); await copiado(); await p.click("[data-crmcopok]"); await gravou();
    const m = await msgs(); expect(m.length).toBe(antes + 1); expect(m.find((x: any) => x.cliente === "101")).toMatchObject({ texto: "Produto acabando" }); expect(await p.$("#layer .sheet")).toBeNull(); expect(erros).toEqual([]);
  });
  it("promoção copiada: dois toques no Enviei contam uma vez e não pulam o próximo", async () => {
    await api("PUT", "/api/admin/crm", { itens: [] }); await abrir(); await p.evaluate(() => { Object.defineProperty(navigator, "clipboard", { configurable: true, value: { writeText: async () => {} } }); (window as any).open = () => ({}); });
    await crm(); await p.click("[data-clpromo]"); await p.click('[data-clpgo="todos"]'); await comecar(); const a = await p.textContent("#flNome"), sub = () => p.textContent(".flcl small"); expect(await sub()).toContain("Cliente 1 de ");
    await p.click('[data-fl="soTx"]'); await p.waitForFunction(() => document.querySelector("#flNome")?.textContent?.startsWith("Enviou para")); await p.evaluate(() => { const b = document.querySelector('[data-fl="enviei"]') as any; b.click(); b.click(); (document.querySelector('[data-fl="pula"]') as any).click(); });
    await p.waitForTimeout(800); expect(await sub()).toContain("Cliente 2 de "); await p.click('[data-fl="nao"]'); expect(await p.textContent("#flNome")).not.toBe(a); expect(await p.isVisible('[data-fl="soTx"]')).toBe(true);
    await gravou(); expect((await listarCrm(env)).itens.filter((x: any) => x.texto === "Promoção: Novidade")).toHaveLength(1); await encerrar(); expect(erros).toEqual([]);
  });
  it("promoção: descansa 15 dias, quem nunca recebeu vem primeiro, e a tela separa Faltam de Já receberam (30/12)", async () => {
    const m = (id: string, cliente: string, texto: string, d: number) => lemb({ id, tipo: "msg", texto, cliente, fone: "80000" + cliente, quando: undefined, avisar: undefined, em: new Date(Date.now() - d * 864e5).toISOString() });
    expect((await api("PUT", "/api/admin/crm", { itens: [m("msg-pro-a", "101", "Promoção", 10), m("msg-pro-b", "102", "Produto acabando", 10), m("msg-pro-c", "104", "Promoção: Compram sempre", 16)] })).s).toBe(200); await abrir(); await crm();
    const nomes = ["Acaba Logo", "Outra Pessoa", "Comprou Ontem"]; // quem nunca comprou fica em A conquistar, fora de "todos" (01/01/2027)
    await p.click("[data-clpromo]"); expect(await p.innerText('[data-clpgo="todos"]')).toContain(`${nomes.length - 1} faltam · 1 já recebeu`); await p.click('[data-clpgo="todos"]');
    expect(await p.innerText("#cpFal")).toBe(String(nomes.length - 1)); expect(await p.innerText("#cpJa")).toBe("1"); await p.click("#cpJaL summary"); const v = new Date(Date.now() + 5 * 864e5), dm = String(v.getDate()).padStart(2, "0") + "/" + String(v.getMonth() + 1).padStart(2, "0"); expect(await p.innerText("#cpJaL")).toContain(nomes[0]); expect(await p.innerText("#cpJaL")).toContain("volta em " + dm);
    await comecar(); const vistos: string[] = []; for (let i = 0; i < nomes.length - 1; i++) { vistos.push((await p.textContent("#flNome"))!); await p.click('[data-fl="pula"]'); }
    expect(vistos).not.toContain(nomes[0]); expect(vistos.at(-1)).toBe(nomes[2]); expect(vistos).toContain(nomes[1]); await p.click('[data-fl="conclui"]'); // 10 dias de outra mensagem não segura; promoção de 16 dias volta, no fim da fila
    await p.click("[data-clpromo]"); await p.click('[data-clpgo="todos"]'); await p.locator('label.sw:has(#cpDesc), .sw:has(#cpDesc)').first().click(); await comecar(); expect(await p.textContent(".flcl small")).toContain(`Cliente 1 de ${nomes.length}`); await encerrar(); // desligou o Pular: manda para todos
    await p.click("[data-crmcfg]"); expect(await p.inputValue("#crmPd")).toBe("15"); await fechar(); expect(erros).toEqual([]);
  });
  it("aniversário aparece mesmo para quem recebeu promoção há pouco; parabéns já dado não repete (30/12)", async () => {
    await env.DB.prepare("UPDATE olist_contatos SET nascimento=? WHERE olist_id=103").bind("1990-" + hojeLocal().slice(5)).run();
    const m = (id: string, texto: string) => lemb({ id, tipo: "msg", texto, cliente: "103", fone: "80000103", quando: undefined, avisar: undefined, em: new Date(Date.now() - 864e5).toISOString() }), tem = async () => (await fila()).some((x: string) => x.startsWith("Sem Nada: ") && x.includes("Faz aniversário hoje"));
    try {
      await api("PUT", "/api/admin/crm", { itens: [m("msg-ani-a", "Promoção")] }); await abrir(); expect(await tem()).toBe(true);
      await api("PUT", "/api/admin/crm", { itens: [m("msg-ani-b", "Aniversário")] }); await abrir(); expect(await tem()).toBe(false);
    } finally { await env.DB.prepare("UPDATE olist_contatos SET nascimento=NULL WHERE olist_id=103").run(); }
  });
  it("contador do dia na promoção: conta o que já saiu hoje, avisa em 50 e não bloqueia (30/12)", async () => {
    const antiga = new Date(Date.now() - 3 * 864e5).toISOString();
    await api("PUT", "/api/admin/crm", { itens: [] }); await abrir(); await crm();
    const com = (n: number) => p.evaluate(([n, velha]: any) => { const S = (window as any).__painel.S; S.crm = [...Array.from({ length: n }, (_, i) => ({ id: "x" + i, tipo: "msg", txt: "Promoção", cliente: "z" + i, em: new Date().toISOString() })), { id: "v", tipo: "msg", txt: "Promoção", cliente: "zz", em: velha }, { id: "c", tipo: "conversa", txt: "Conversa", cliente: "zc", em: new Date().toISOString() }]; }, [n, antiga]);
    const comeca = async () => { await p.click("[data-clpromo]"); await p.click('[data-clpgo="todos"]'); const t = await p.innerText("#cpDia"); await comecar(); expect(await p.innerText("#cpDia")).toBe(t); return t; };
    await com(1); expect(await comeca()).toBe("1 enviada hoje"); await encerrar(); await com(49); expect(await comeca()).toBe("49 enviadas hoje");
    for (const k of ["abre", "enviei"]) { const [m] = await Promise.all([ctx.waitForEvent("page"), p.click(`[data-fl="${k}"]`)]); await m.close(); await p.waitForTimeout(800); }
    expect(await p.innerText("#cpDia")).toContain("50 enviadas hoje. Melhor continuar amanhã"); expect(await p.isVisible('[data-fl="enviei"]')).toBe(true); // avisa, mas o envio segue livre
    await encerrar(); await gravou(); await abrir(); await crm(); await p.click("[data-crmcfg]"); expect(await p.inputValue("#crmMx")).toBe("50"); await p.selectOption("#crmMx", "0"); await p.click("[data-crmcfgok]"); await com(80); expect(await comeca()).toBe("80 enviadas hoje"); await encerrar();
    await p.click("[data-crmcfg]"); await p.selectOption("#crmMx", "50"); await p.click("[data-crmcfgok]"); await gravou(); expect(erros).toEqual([]);
  });
  it("negociação: pessoa nova, muda de etapa, motivo, e some da fila quando fecha", async () => {
    await abrir(); await crm("neg"); await p.click("[data-negnova]"); await p.click("[data-negok]"); expect(await p.$("#ngQ.err")).toBeTruthy();
    await p.fill("#ngQ", "Pessoa Nova"); await p.fill("#ngF", "81 97777-1234"); await p.fill("#ngT", "Whey <b>isolado</b>"); await p.fill("#ngV", "189,90"); await p.click("[data-negok]"); await gravou();
    expect((await listarCrm(env)).itens).toMatchObject([{ tipo: "neg", nome: "Pessoa Nova", texto: "Whey <b>isolado</b>", valor: 18990, etapa: "perg", fone: "77771234" }]);
    await abrir(); await crm("neg"); expect(await p.textContent(".negc")).toContain("R$ 189,90"); expect(await p.getAttribute(".negc [data-crmat]", "href")).toContain("5581977771234");
    await p.click(".negf [data-neg]"); await p.click('[data-nget="nao"]'); await p.click("[data-negok]"); expect(await p.$("#ngT")).toBeTruthy(); await p.click('[data-ngmot="Preço"]'); await p.click("[data-negok]"); await gravou();
    expect((await listarCrm(env)).itens).toMatchObject([{ etapa: "nao", motivo: "Preço" }]); await crm("res"); expect(await p.textContent(".crmmt")).toContain("Preço");
  });
  it("nome de quem já é cliente: a negociação entra na ficha dele; na recompra ele espera", async () => {
    await abrir(); await crm("neg"); await p.click("[data-negnova]"); await p.fill("#ngQ", "acaba"); await p.click("[data-ngcl]"); await p.fill("#ngT", "Quer dois"); await p.click("[data-negok]"); await gravou();
    expect((await listarCrm(env)).itens).toMatchObject([{ cliente: "101", valor: null }]); expect((await fila()).join()).not.toContain("Acaba Logo"); await ficha("Acaba Logo"); expect(await p.textContent(".crmtl")).toContain("Quer dois");
  });
  it("comprou depois de perguntar: fecha sozinho com o valor da compra", async () => {
    await api("PUT", "/api/admin/crm", { itens: [neg({ cliente: "104", nome: "Comprou Ontem", fone: "80000104", em: ha(4), etapaEm: ha(4) })] }); await abrir(); expect((await fila()).join()).not.toContain("Comprou Ontem");
    await crm("neg"); await p.click('[data-negver="fechou"]').catch(() => {}); if (iso(1).slice(0, 7) === iso(0).slice(0, 7)) { const t = await p.textContent(".negc"); expect(t).toContain("R$ 90,00"); expect(t).toContain("Comprou depois de perguntar"); }
  });
  const abertas = () => p.$$eval(".negc", (l: any[]) => l.map((x) => x.textContent));
  const compra = { cliente: "104", nome: "Comprou Ontem", fone: "80000104", em: ha(4), etapaEm: ha(4) };
  it("duas negociações e uma compra: as duas fecham e o valor soma uma vez", async () => {
    await api("PUT", "/api/admin/crm", { itens: [neg(compra), neg({ ...compra, id: "negocio-2", texto: "Quer whey", em: ha(3), etapaEm: ha(3) })] }); await abrir(); await crm("res");
    const t = await p.textContent(".crmrg > div:last-child .crmtri"); expect(t).toContain("Fechou2"); expect(t).toContain("R$ 90,00");
    await api("PUT", "/api/admin/crm", { mudar: [{ id: "negocio-1", etapa: "fechou", etapaEm: ha(1), valor: 7000 }] }); await abrir(); await crm("res"); // fechada à mão: vale o valor que a pessoa escreveu
    expect(await p.textContent(".crmrg > div:last-child .crmtri")).toContain("R$ 70,00");
  });
  it("fechou sozinha e não era: volta para a etapa escolhida, fica lá, e guarda o valor dela", async () => {
    await api("PUT", "/api/admin/crm", { itens: [neg(compra)] }); await abrir(); await crm("neg"); await p.evaluate(() => { const P = (window as any).__painel; P.S.negEt = "fechou"; P.render(); });
    const mes = iso(1).slice(0, 7) === iso(0).slice(0, 7); if (!mes) return; // compra de ontem no mês passado não aparece na coluna
    await p.click(".negf [data-neg]"); await p.click('[data-nget="preco"]'); await p.click("[data-negok]"); await gravou();
    for (const recarrega of [false, true]) { if (recarrega) { await abrir(); await crm("neg"); } expect(await p.textContent('[data-negver="preco"]')).toContain("1"); const L = await abertas(); expect(L[0]).toContain("R$ 99,90"); expect(L[0]).not.toContain("Comprou depois"); }
    await p.click(".negf [data-neg]"); await p.fill("#ngT", "Quer creatina de 300 g"); await p.click("[data-negok]"); await gravou(); expect((await abertas())[0]).toContain("300 g"); expect(await p.textContent('[data-negver="preco"]')).toContain("1");
  });
  it("abertura lenta: mostra Carregando, nunca carrinho de exemplo nem 'ninguém para atender'", async () => {
    let solta: any; segura = { leu() {}, solta: new Promise<void>((r) => { solta = r; }) };
    await p.goto(BASE + "/painel/"); await p.waitForFunction(() => (window as any).__painel && !document.body.classList.contains("rl-abrindo")); await crm();
    for (let i = 0; i < 2; i++) { const t = await p.textContent("main"); expect(t).toContain("Carregando"); expect(t).not.toMatch(/Carrinhos abandonados|Ninguém para atender|Tudo em dia/); await p.waitForTimeout(700); }
    solta(); segura = null; await p.waitForFunction(() => (window as any).__avisosPode); expect(await p.textContent("main")).not.toContain("Carregando"); expect(await fila()).toHaveLength(2);
  });
  it("clientes não carregaram: avisa, sem exemplo, e o botão tenta de novo", async () => {
    let falha = true; await p.route("**/api/admin/clientes", (rt: any) => (falha ? rt.abort() : rt.fallback()));
    await p.goto(BASE + "/painel/"); await p.waitForFunction(() => (window as any).__avisosPode); await crm(); let t = await p.textContent("main"); expect(t).toContain("Não consegui carregar os clientes"); expect(t).not.toMatch(/Carregando|Carrinhos abandonados|Ninguém/);
    await p.evaluate(() => (window as any).__painel.go("clientes")); t = await p.textContent("main"); expect(t).toContain("Não consegui carregar os clientes"); expect(t).not.toContain("Carrinhos abandonados");
    falha = false; await p.click("[data-cltenta]"); await p.waitForSelector(".cjt"); expect(await fila()).toHaveLength(2); await p.unroute("**/api/admin/clientes");
  });
  const cols = () => p.$$eval("[data-negver]", (l: any[]) => l.map((x) => x.textContent.trim())), gravadas = async () => (await api("GET", "/api/admin/crm")).j.etapas?.map((e: any) => e.n);
  it("etapas: cria, renomeia, ordena, e ao apagar pergunta para onde vão os clientes", async () => {
    await api("PUT", "/api/admin/crm", { itens: [neg({ etapa: "preco", em: ha(5), etapaEm: ha(5) })] }); await abrir(); await crm("neg"); expect(await cols()).toEqual(["Perguntou 0", "Passei o preço 1", "Vai pagar 0", "Fechou 0", "Não fechou 0"]);
    await p.click("main [data-etps]"); await p.click('[data-etp=""]'); await p.click("[data-etok]"); expect(await p.$("#etN.err")).toBeTruthy(); await p.fill("#etN", "vai PAGAR"); await p.click("[data-etok]"); expect(await p.$("#etN.err")).toBeTruthy();
    await p.fill("#etN", "Mandei <b>foto</b>"); await p.fill("#etM", "Oi, {nome}! Gostou da foto?"); await p.click("[data-etok]"); await p.waitForSelector(".etl");
    const g = await (await p.$('.etl [data-i="3"] [data-grip]')).boundingBox(), h = await (await p.$('.etl [data-i="1"] [data-grip]')).boundingBox(); // arrasta de verdade: a 4ª sobe para a 2ª
    await p.mouse.move(g.x + 5, g.y + 5); await p.mouse.down(); await p.waitForTimeout(250); for (let y = g.y; y > h.y - 4; y -= 12) await p.mouse.move(g.x + 5, y); await p.mouse.up(); await p.waitForTimeout(500);
    await p.click('.etl [data-etp="fechou"]'); expect(await p.$("[data-etdel]")).toBeNull(); await p.fill("#etN", "Vendido"); await p.click("[data-etok]"); await gravou();
    await abrir(); await crm("neg"); expect(await cols()).toEqual(["Perguntou 0", "Mandei <b>foto</b> 0", "Passei o preço 1", "Vai pagar 0", "Vendido 0", "Não fechou 0"]);
    await p.click("main [data-etps]"); await p.click('.etl [data-etp="preco"]'); await p.click("[data-etdel]"); expect(await p.textContent("#layer")).toContain("Para onde ele vai?"); await p.click('#layer .am-i:has-text("foto")'); await gravou();
    expect(await gravadas()).toEqual(["Perguntou", "Mandei <b>foto</b>", "Vai pagar", "Vendido", "Não fechou"]); const r = (await listarCrm(env)).itens[0]; expect(r.etapa).toMatch(/^e/); expect(Date.now() - Date.parse(r.etapa_em)).toBeGreaterThan(4 * 864e5);
    await abrir(); expect((await fila())[0]).toContain("Mandei <b>foto</b>, parado há 5 dias"); expect(decodeURIComponent((await p.getAttribute('.crmh .rcr:has-text("Sem Nada") [data-crmat]', "href"))!)).toContain("Gostou da foto?");
    await crm("res"); expect(await p.textContent(".crmrg > div:last-child .crmtri")).toContain("Vendido0");
  });
  it("etapas mudadas no outro aparelho aparecem aqui; cliente em etapa apagada vai para a primeira", async () => {
    await api("PUT", "/api/admin/crm", { itens: [neg({ etapa: "sumiu1" })] }); await abrir(); await crm("neg"); expect((await cols())[0]).toBe("Perguntou 1");
    await api("PATCH", "/api/admin/estado/recompra", { itens: { etapas: [{ k: "nova1", n: "Primeiro contato" }, { k: "fechou", n: "Fechou" }, { k: "nao", n: "Não fechou" }] } });
    await p.evaluate(() => (window as any).__painelReal.relerCrm(true)); await crm("neg"); expect(await cols()).toEqual(["Primeiro contato 1", "Fechou 0", "Não fechou 0"]);
    await p.click("main [data-etps]"); await p.click('.etl [data-etp="nova1"]'); expect(await p.$("[data-etdel]")).toBeNull(); await p.click("[data-etcan]"); await gravou(); expect(await gravadas()).toEqual(["Primeiro contato", "Fechou", "Não fechou"]); // a única aberta não apaga
  });
  it("botão Produto acabando: filtra a mesma fila, mostra também quem tem lembrete, e a mensagem é a da recompra", async () => {
    await api("PUT", "/api/admin/crm", { itens: [lemb({ cliente: "101", nome: "Acaba Logo", fone: "80000101" }), neg({ cliente: "102", nome: "Outra Pessoa", fone: "80000102" })] }); await abrir();
    await p.evaluate(() => (window as any).__painel.go("crm")); expect(await p.textContent('[data-crmg="rec"]')).toContain("1"); await p.click('[data-crmg="rec"]'); await p.waitForSelector(".crmmt2");
    const nomes = () => p.$$eval(".crmh .rco b", (l: any[]) => l.map((x) => x.textContent)); expect(await nomes()).toEqual(["Acaba Logo"]); expect(await p.textContent(".crmrc + p")).toContain("Mais 1 em negociação"); expect(await p.textContent('[data-crmg="rec"]')).toContain("1");
    await p.click(".crmh [data-crmsel]"); expect(await p.textContent("#layer .crmpd")).toContain("Comprou em"); expect(decodeURIComponent((await p.getAttribute("#layer [data-crmat]", "href"))!)).toContain("acabando"); await fechar();
    const [n] = await Promise.all([ctx.waitForEvent("page"), p.click(".crmh [data-crmat]")]); await n.close(); await gravou(); expect((await listarCrm(env)).itens.filter((x: any) => x.tipo === "msg")).toMatchObject([{ texto: "Produto acabando", cliente: "101" }]);
    await p.click('[data-recaba="cham"]'); expect(await nomes()).toEqual(["Acaba Logo"]); await p.click('[data-crmg=""]'); expect((await fila())[0]).toBe("Acaba Logo: Ver se o whey chegou");
  });
  it("comprou uma vez só: entra no fim da fila, uma mensagem só, quem comprou de novo ou há pouco fica fora, e dá para desligar", async () => {
    await cliente(107, "Uma Antiga", [[200, "ATL17"]]); await cliente(108, "Uma Nova", [[150, "ATL17"]]); await cliente(109, "Duas Vezes", [[150, "ATL17"], [170, "ATL17"]]); await cliente(110, "Faz Tempo", [[400, "ATL17"]]); await abrir();
    const uma = async () => { await crm(); const b = p.locator('[data-crmg="uma"]'); if (!(await b.count())) return []; await b.click(); const n = await p.$$eval(".crmh .rco b", (l: any[]) => l.map((x) => x.textContent)); return n; };
    expect((await fila()).map((x: string) => x.split(":")[0])).toEqual(["Acaba Logo", "Outra Pessoa", "Duas Vezes", "Uma Nova", "Uma Antiga"]); expect(await uma()).toEqual(["Uma Nova", "Uma Antiga"]);
    const u = decodeURIComponent(await chamar("Uma Nova")); expect(u).toContain("o que você achou de "); expect(u).not.toMatch(/[{}]|undefined/); expect(u).toContain("responda SAIR"); await gravou();
    expect((await listarCrm(env)).itens).toMatchObject([{ tipo: "msg", texto: "Segunda compra", cliente: "108" }]); expect(await uma()).toEqual(["Uma Antiga"]);
    await env.DB.prepare("UPDATE crm_registros SET criado_em=?").bind(ha(90)).run(); await abrir(); expect(await uma()).toEqual(["Uma Antiga"]); // 90 dias depois não insiste
    await crm(); await p.click('[data-crmg="uma"]'); await p.click('[data-crmsel="107"]'); await p.click("[data-crmpula]"); await gravou(); expect(await uma()).toEqual([]);
    await env.DB.prepare("DELETE FROM crm_registros").run(); await abrir(); await crm(); await p.click("[data-crmcfg]"); await p.click("label.sw:has(#crmCu)"); await p.selectOption("#crmCd", "90"); await p.click("[data-crmcfgok]"); await gravou(); await abrir(); expect(await uma()).toEqual([]);
    await p.click("[data-crmcfg]"); expect([await p.isChecked("#crmCu"), await p.inputValue("#crmCd")]).toEqual([false, "90"]); await fechar();
    await env.DB.batch([env.DB.prepare("DELETE FROM olist_contatos WHERE olist_id>104"), env.DB.prepare("DELETE FROM olist_pedidos WHERE cliente_codigo IN ('c107','c108','c109','c110')")]); expect(erros).toEqual([]);
  });
  it("respostas prontas: um toque abre com o texto certo, fica no histórico sem tirar da fila; cria, muda, ordena e apaga", async () => {
    await abrir(); await crm(); await p.click('[data-crmsel="101"]'); const nomes = () => p.$$eval("#layer .rsp a", (l: any[]) => l.map((x) => x.textContent)); const pad = await nomes(); expect(pad).toHaveLength(4);
    const [n] = await Promise.all([ctx.waitForEvent("page"), p.click('#layer .rsp a:has-text("Horário")')]); const u = decodeURIComponent(n.url()); await n.close(); expect(u).toContain("Oi, Acaba!"); expect(u).toContain("Horário: "); expect(u).not.toMatch(/[{}]|undefined/); await gravou();
    expect((await listarCrm(env)).itens).toMatchObject([{ tipo: "conversa", texto: "Resposta: Horário e endereço", cliente: "101" }]); expect((await fila())[0]).toContain("Acaba Logo");
    await p.click('[data-crmsel="101"]'); await p.click("#layer [data-rsped]"); await p.click('[data-rspf=""]'); await p.click("[data-rspok]"); expect(await p.$("#rspT.err")).toBeTruthy(); await p.fill("#rspT", "pedir o cep"); await p.click("[data-rspok]"); expect(await p.$("#rspT.err")).toBeTruthy();
    await p.fill("#rspT", "Chave <b>Pix"); await p.fill("#rspM", "{nome}, a chave é 123 da {loja}"); await p.click("[data-rspok]"); await p.waitForSelector("#layer .etl"); await p.click('[data-rspf="1"]'); await p.click("[data-rspdel]"); await p.waitForSelector("#layer .etl");
    await p.focus('.etl [data-i="3"] [data-grip]'); await p.keyboard.press("ArrowUp"); await gravou(); const quer = [pad[0], pad[2], "Chave <b>Pix", pad[3]];
    await abrir(); await ficha("Sem Nada"); await p.click("#layer .cjb"); await p.click('[data-crmaba$="|resp"]'); expect(await nomes()).toEqual(quer); await p.evaluate(() => { (window as any).__cop = ""; Object.defineProperty(navigator, "clipboard", { configurable: true, value: { writeText: async (t: string) => { (window as any).__cop = t; } } }); });
    await p.click('#layer .rsp:has-text("Chave") [data-rspcop]'); expect(await p.evaluate(() => (window as any).__cop)).toMatch(/^Sem, a chave é 123 da \S/);
    expect(await p.evaluate(() => { const l = document.querySelector("#layer .sheet") as any; return [l.scrollWidth - l.clientWidth, document.documentElement.scrollWidth - innerWidth]; })).toEqual([0, 0]);
    await p.evaluate(() => { const P = (window as any).__painel; P.S.loja.end = ""; P.go("crm"); }); await crm(); await p.click('[data-crmsel="101"]'); expect(await nomes()).toEqual(quer.slice(1)); expect(erros).toEqual([]); // sem endereço no cadastro, a resposta que usa ele não aparece
  });
  it("resultado: conta a compra uma vez, para a última mensagem, até 7 dias depois", async () => {
    const m = (id: string, c: string, txt: string, d: number) => lemb({ id, tipo: "msg", cliente: c, fone: "", texto: txt, em: ha(d) });
    await api("PUT", "/api/admin/crm", { itens: [m("msg-antes1", "104", "Promoção", 6), m("msg-antes2", "104", "Aniversário", 3), m("msg-outro1", "101", "Promoção", 5)] });
    await abrir(); await crm("res"); const t = await p.textContent(".pxhero"); expect(t).toContain("R$ 90,00"); expect(t).toContain("1 cliente voltou"); expect(t).toContain("de 2 chamados"); expect(t).toContain("50%");
    const L = await p.$$eval(".crmrg > div:first-child .crmrs", (l: any[]) => l.map((x) => x.textContent)); expect(L).toEqual(["AniversárioChamados1Voltaram1Em vendasR$ 90,00", "PromoçãoChamados2Voltaram0Em vendasR$ 0,00"]);
  });
  it("no computador: abre no CRM, atende sem janela, busca, próximo da fila e arrasta a negociação", async () => {
    await api("PUT", "/api/admin/crm", { itens: [lemb(), neg()] }); await p.setViewportSize({ width: 1440, height: 900 });
    try {
      await abrir(); await p.waitForSelector(".crm3 .crmct .clhd"); expect(await p.textContent(".crmct .clhd b")).toBe("Acaba Logo"); expect(await p.textContent("#side .on")).toContain("CRM");
      await p.click(".crmbt [data-crmnota]"); await p.fill("#crmT", "Pelo computador"); await p.click("[data-crmnotaok]"); expect(await p.$("#layer .sheet")).toBeNull(); expect(await p.textContent(".crmct .crmtl")).toContain("Pelo computador");
      const [n] = await Promise.all([ctx.waitForEvent("page"), p.click(".crmct [data-crmat]")]); await n.close(); await p.waitForTimeout(400); expect(await p.textContent(".crmct .crmtl")).toContain("chamou no WhatsApp"); await p.click(".crmct [data-crmfeito]"); expect(await p.textContent(".crmct .crmmot")).toContain("Produto acabando"); // o mesmo cliente segue com o próximo motivo
      const [m] = await Promise.all([ctx.waitForEvent("page"), p.click(".crmct [data-crmat]")]); await m.close(); await p.waitForTimeout(400); expect(await p.textContent(".crmok")).toContain("Ficou no histórico"); await p.click("[data-crmprox]");
      await p.fill("#crmBq", "sem"); await p.click('#crmFila [data-crmsel="103"]'); expect(await p.textContent(".crmct .clhd b")).toBe("Sem Nada"); expect(await p.textContent(".crmct .crmtl")).toContain("Quer creatina");
      await p.click('[data-crmtab="neg"]'); await p.dragAndDrop(".negc", '[data-negcol="pagar"]'); await gravou(); expect((await listarCrm(env)).itens.find((x: any) => x.tipo === "neg").etapa).toBe("pagar");
      await p.dragAndDrop(".negc", '[data-negcol="nao"]'); await p.click('[data-negnao$="|Preço"]'); await gravou(); expect((await listarCrm(env)).itens.find((x: any) => x.tipo === "neg")).toMatchObject({ etapa: "nao", motivo: "Preço" });
      // menu lateral: recolhe, mostra o nome no mouse, lembra depois de recarregar e abre de novo; no celular não existe
      const larg = () => p.evaluate(() => (document.querySelector("#side") as any).offsetWidth); const aberto = await larg(); await p.click("[data-sdmin]"); expect(await larg()).toBeLessThan(80); await p.hover('#side [data-go="pedidos"]'); expect(await p.textContent("#sdDica")).toContain("Pedidos");
      await abrir(); expect(await larg()).toBeLessThan(80); expect(await p.isVisible("#side .on .sdn")).toBe(false); await p.setViewportSize({ width: 390, height: 844 }); expect(await p.isVisible("#side")).toBe(false); await p.setViewportSize({ width: 1440, height: 900 });
      await p.click("[data-sdmin]"); expect(await larg()).toBe(aberto); await p.waitForSelector(".crm3");
      await p.click("[data-crmcfg]"); await p.click("label.sw:has(#crmCp)"); await p.click("[data-crmcfgok]"); await abrir(); expect(await p.textContent("#side .on")).toContain("Início");
    } finally { await p.setViewportSize({ width: 390, height: 844 }); }
  });
  it("barra ao lado do WhatsApp: busca, ficha na tela, copia mensagem e número, só o Enviei registra, e nenhum link abre o WhatsApp", async () => {
    await p.setViewportSize({ width: 370, height: 860 });
    try {
      await p.goto(BASE + "/painel/?barra=1#crm"); await p.waitForSelector("#main [data-crmsel]", { timeout: 20_000 });
      await p.evaluate(() => { Object.defineProperty(navigator, "clipboard", { configurable: true, value: { writeText: async (t: string) => { (window as any).__cop = t; } } }); });
      const cop = () => p.evaluate(() => (window as any).__cop), zap = () => p.$$eval("a[href*='wa.me']", (L: any[]) => L.filter((a) => a.offsetParent).length), msgs = async () => (await listarCrm(env)).itens.filter((x: any) => x.tipo === "msg").length;
      for (const s of [".top", "nav.bot", "#rl-faixa"]) expect(await p.isVisible(s), s).toBe(false);
      await p.fill("#crmBq", "80000101"); await p.click('#main [data-crmsel="101"]'); expect(await p.$("#layer .sheet")).toBeNull(); expect(await p.textContent("#main .crmct")).toContain("Acaba Logo"); expect(await p.inputValue("#crmBq")).toBe("");
      await p.click("[data-barnum]"); expect(await cop()).toBe("+5581980000101"); expect(await zap()).toBe(0);
      await p.click("#main [data-crmcop]"); await p.waitForSelector(".crmcop"); expect(await cop()).toContain("Acaba"); expect(await msgs()).toBe(0);
      await p.click("[data-crmcopok]"); await gravou(); expect(await msgs()).toBe(1);
      await p.click('#main .rsp:has-text("Pedir o CEP")'); expect(await cop()).toMatch(/^Oi, Acaba! .*CEP/); expect(await msgs()).toBe(1); // resposta pronta: na barra só copia
      await p.click("[data-crmnota]"); await p.fill("#crmT", "Só chocolate"); await p.click("[data-crmnotaok]"); await gravou(); expect(await p.textContent("#main .brk")).toContain("Só chocolate"); expect(await p.$("#layer .sheet")).toBeNull();
      await p.click("#main [data-clv]"); expect(await zap()).toBe(0); await p.click("#layer [data-close]");
      await p.click("[data-barfila]"); expect(await p.isVisible("#main .crmmt2")).toBe(true);
      for (const a of ["neg", "res", ""]) { await p.click(`.crmtabs [data-crmtab="${a}"]`); expect(await p.evaluate(() => document.querySelector("#main")!.scrollWidth - document.querySelector("#main")!.clientWidth), a).toBeLessThanOrEqual(0); expect(await zap()).toBe(0); }
      expect(await p.$('[data-crmtab="auto"]')).toBeNull(); // a barra é só para atender
      await p.click("[data-barmenu]"); expect(await p.textContent("#layer")).toContain("não lê as conversas"); expect(erros).toEqual([]);
    } finally { await p.setViewportSize({ width: 390, height: 844 }); }
  });
  it("histórico comprido: Ver mais abre e Mostrar menos recolhe, na ficha do celular e na tela do computador", async () => {
    expect((await api("PUT", "/api/admin/crm", { itens: Array.from({ length: 20 }, (_, i) => lemb({ id: "anotacao-" + i, tipo: "nota", quando: "", avisar: "", texto: "Nota " + i, em: new Date(Date.now() - i * 60e3).toISOString() })) })).s).toBe(200);
    const n = (s: string) => p.$$eval(s + " .crmtl .crme", (l: any[]) => l.length), prova = async (s: string) => {
      const antes = await n(s); await p.click(s + " [data-crmmais]"); expect(await n(s)).toBeGreaterThan(antes + 5); expect(await p.textContent(s + " [data-crmmais]")).toBe("Mostrar menos"); await p.click(s + " [data-crmmais]"); expect(await n(s)).toBe(antes); expect(await p.textContent(s + " [data-crmmais]")).toContain("Ver mais"); };
    await abrir(); await ficha("Acaba Logo"); await prova("#layer"); await fechar(); await p.setViewportSize({ width: 1440, height: 900 });
    try { await crm(); await p.click('#crmFila [data-crmsel="101"]'); await prova(".crmct"); expect(await p.$("#layer .sheet")).toBeNull(); } finally { await p.setViewportSize({ width: 390, height: 844 }); }
    expect(erros).toEqual([]);
  });
  it("tocar no aviso do celular abre o lembrete", async () => {
    await api("PUT", "/api/admin/crm", { itens: [lemb()] }); await abrir("?lembrete=lembrete-1"); await p.waitForSelector("[data-crmfeito]"); expect(await p.textContent(".sheet")).toContain("Ver se o whey chegou");
  });
  it("automações: nenhuma liga nem manda nada; a conta usa clientes de verdade, o ajuste fica salvo e aparece na mensagem", async () => {
    await abrir(); await crm("auto"); expect(await p.$$eval(".auo b", (l: any[]) => l.map((x) => x.textContent))).toEqual(["Produto acabando", "Depois da primeira compra", "Boas-vindas", "Trazer de volta", "Aniversário"]);
    for (const k of ["rec", "uma", "boas", "volta", "aniv"]) { await p.click(`label.sw:has([data-autolig="${k}"])`); expect(await p.isChecked(`[data-autolig="${k}"]`)).toBe(false); }
    const quem = (f: string, d: number) => p.evaluate(([f, d]: any) => (window as any).__painel.AUTOM.quem(f, d).map((c: any) => c.nome).sort(), [f, d]);
    // comprou uma vez ontem: faz 15 dias daqui a 14. Quem não tem compra, aceite ou aniversário não entra em nada
    expect(await quem("uma", 15)).toEqual(["Comprou Ontem"]); expect(await quem("boas", 1)).toEqual([]); expect(await quem("aniv", 0)).toEqual([]);
    await p.evaluate(() => { const L = (window as any).__painel.S.cl, c = (n: string) => L.find((x: any) => x.nome === n), em = new Date().toISOString(), h = new Date(Date.now() + 5 * 864e5).toISOString().slice(5, 10);
      Object.assign(c("Sem Nada"), { nasc: "1990-" + h, janela: { em, aceite: em, email: "a@exemplo.com" } }); c("Comprou Ontem").optout = true; (window as any).__painel.render(); });
    expect(await quem("uma", 15)).toEqual([]); expect(await quem("boas", 1)).toEqual(["Sem Nada"]); expect(await quem("aniv", 0)).toEqual(["Sem Nada"]);
    expect(await p.textContent(".aug")).toMatch(/Aceitou e tem e-mail1Falta o e-mail ou o aceite2/); // quem pediu para parar não conta em nenhum
    await p.click('[data-autov="uma"]'); await p.fill("#auT", "Oi! {cupom}\n<b>Gostou</b> de {produto}?"); await p.selectOption("#auD", "30");
    await p.click("[data-autover]"); let t = await p.textContent(".aum"); expect(t).toContain("<b>Gostou</b> de"); expect(t).not.toContain("Oi!"); expect(t).not.toMatch(/[{}]/); // sem cupom a linha dele não vai; texto não vira código
    await p.click("[data-autovolta]"); expect(await p.inputValue("#auD")).toBe("30"); await p.fill("#auA", ""); await p.click("[data-autook]"); expect(await p.$("#auA.err")).toBeTruthy();
    await p.fill("#auA", "Gostou?"); await p.click("[data-autook]"); await p.selectOption("#autoLim", "50"); await gravou();
    await abrir(); await crm("auto"); expect(await p.textContent('[data-autov="uma"]')).toContain("30 dias depois"); expect(await p.inputValue("#autoLim")).toBe("50");
    await p.click("[data-crmcfg]"); await p.click("[data-crmcfgok]"); await crm("auto"); expect(await p.textContent('[data-autov="uma"]')).toContain("30 dias depois"); // salvar outro ajuste não apaga este
    await p.click('[data-autov="boas"]'); await p.fill("#auT", "Oi {produto}"); await p.click("[data-autook]"); expect(await p.$("#auT.err")).toBeTruthy(); await fechar();
    expect((await listarCrm(env)).itens).toHaveLength(0);
  });
  it("nada passa da largura do celular e nenhum erro na página", async () => {
    await api("PUT", "/api/admin/crm", { itens: [lemb({ texto: "palavraenorme".repeat(20) })] }); await abrir(); await crm();
    const passa = () => p.evaluate(() => Math.max(document.documentElement.scrollWidth, ...[...document.querySelectorAll("#main *, #layer *")].filter((e: any) => !e.closest("svg,.tabs,.chips,.crmmt2")).map((e) => e.getBoundingClientRect().right)));
    expect(await passa()).toBeLessThanOrEqual(391); await p.click("[data-crmsel]"); expect(await passa()).toBeLessThanOrEqual(391); await p.click("#layer [data-clv]"); expect(await passa()).toBeLessThanOrEqual(391);
    for (const a of ["neg", "auto", "res", "rec", "prox"]) { await crm(a); expect(await passa()).toBeLessThanOrEqual(391); }
    expect(erros).toEqual([]);
  });
});
