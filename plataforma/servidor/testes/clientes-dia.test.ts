// Um dia de trabalho na tela de Clientes (28/12, Fernando: "testa tudo, se põe no nosso lugar"). Clientes inventados.
import { describe, it, expect, beforeAll, afterAll } from "vitest";
import { createRequire } from "node:module";
import { readFileSync, existsSync } from "node:fs";
import { resolve } from "node:path";
import { ambiente } from "./ambiente";
import worker from "../src/index";
import { importar } from "../src/catalogo";
import { lerEstado } from "../src/financeiro";

const { chromium } = createRequire(import.meta.url)("playwright");
const PUB = resolve(__dirname, "../publico"), BASE = "https://painel.teste", site = JSON.parse(readFileSync(resolve(__dirname, "./amostra/dados.json"), "utf8"));
const pronto = existsSync(resolve(PUB, "painel/index.html"));
const iso = (d: number) => new Date(Date.now() - d * 86400e3).toISOString().slice(0, 10);
const hoje = new Date(), mes = String(hoje.getMonth() + 1).padStart(2, "0"), diaHj = String(hoje.getDate()).padStart(2, "0");
let env: any, fim: any, nav: any, p: any, cookie = "", nped = 0;
const erros: string[] = [];
const ev = (f: any, a?: any) => p.evaluate(f, a);

async function cliente(id: number, nome: string, compras: [number, number][], x: Record<string, unknown> = {}) {
  const c: Record<string, unknown> = { olist_id: id, codigo: "c" + id, nome, celular: "819" + String(80000000 + id), situacao: "A", detalhe_ok: 1, lido_em: iso(0), ...x }, k = Object.keys(c);
  await env.DB.prepare(`INSERT INTO olist_contatos (${k.join(",")}) VALUES (${k.map(() => "?").join(",")})`).bind(...k.map((y) => c[y])).run();
  for (const [dias, valor] of compras) await env.DB.prepare("INSERT INTO olist_pedidos (olist_id, numero, data, nome, valor, situacao, cliente_codigo, itens, itens_ok, lido_em) VALUES (?,?,?,?,?,'Entregue',?,?,1,?)")
    .bind(++nped + 5000, String(nped), iso(dias), nome, valor, "c" + id, JSON.stringify([{ sku: "XX", nome: "Produto", q: 1, v: valor }]), iso(0)).run();
}
const casa = () => ev(() => { const P = (window as any).__painel; P.closeSheet(true); Object.assign(P.S, { clModo: "", clQ: "", clF: {}, clFx: false, clSel: null }); P.go("clientes"); });
const nomes = () => ev(() => [...document.querySelectorAll(".rclist .t>b")].map((x: any) => x.firstChild.textContent.trim()));

beforeAll(async () => {
  ({ env, fim } = await ambiente({ SETUP_TOKEN: "codigo-de-instalacao-teste", OLIST_TOKEN: "x" }));
  await importar(env, site, "teste");
  await cliente(101, "NATÁLIA DA SILVA", [[10, 20000], [40, 20000]], { bairro: "CANDEIAS", cidade: "RECIFE", cpf_cnpj: "123.456.789-09" });
  await cliente(102, "Bruno Souza", [[400, 5000]], { bairro: "Candeias", cidade: "Recife" });
  await cliente(103, "Carla Lima", [[1200, 90000]], { bairro: "Piedade", cidade: "Recife" });
  await cliente(104, "ACADEMIA XPTO LTDA", [[70, 50000]], { tipo: "J", nascimento: `1990-${mes}-${diaHj}` });
  await cliente(105, "Duda Reis", [], { nascimento: `1991-${mes}-${diaHj}` });
  await worker.fetch(new Request(BASE + "/api/admin/instalar", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ setup: "codigo-de-instalacao-teste", nome: "Dono", email: "dono@exemplo.com", senha: "Senha-forte-123" }) }), env);
  const e = await worker.fetch(new Request(BASE + "/api/admin/entrar", { method: "POST", headers: { "Content-Type": "application/json", Origin: BASE }, body: JSON.stringify({ email: "dono@exemplo.com", senha: "Senha-forte-123" }) }), env);
  cookie = e.headers.get("set-cookie")!.split(";")[0];
  if (!pronto) return;
  nav = await chromium.launch();
  const ctx = await nav.newContext({ viewport: { width: 390, height: 844 }, hasTouch: true }); p = await ctx.newPage(); p.setDefaultTimeout(8000);
  await ctx.addCookies([{ name: cookie.split("=")[0], value: cookie.slice(cookie.indexOf("=") + 1), url: BASE }]);
  p.on("pageerror", (x: any) => erros.push(String(x)));
  await ctx.route("**/*", async (rt: any) => {
    const q = rt.request(), u = new URL(q.url());
    if (u.origin !== BASE) return rt.fulfill({ status: 404, body: "" });
    if (u.pathname.startsWith("/painel/")) { const f = resolve(PUB, "." + (u.pathname.endsWith("/") ? u.pathname + "index.html" : u.pathname)); return existsSync(f) ? rt.fulfill({ status: 200, body: readFileSync(f), contentType: f.endsWith(".js") ? "application/javascript" : "text/html" }) : rt.fulfill({ status: 404, body: "" }); }
    const r = await worker.fetch(new Request(q.url(), { method: q.method(), headers: { ...q.headers(), Cookie: cookie }, body: q.postData() ?? undefined }), env);
    await rt.fulfill({ status: r.status, headers: Object.fromEntries(r.headers), body: Buffer.from(await r.arrayBuffer()) });
  });
  await p.goto(BASE + "/painel/"); await p.waitForFunction(() => (window as any).__painel?.S.cl?.length >= 5 && (window as any).__painel.S.produtos.some((x: any) => x.real));
}, 90_000);
afterAll(async () => { await nav?.close(); await fim?.(); expect(erros).toEqual([]); });

describe.skipIf(!pronto)("Clientes no dia a dia", () => {
  it.each(["81980000101", "+55 81 98000-0101", "980000101", "98000-0101", "8180000101", "(81) 98000-0101", "123.456.789-09", "12345678909", "natalia silva"])("a busca acha por %s", async (q) => {
    await casa(); await p.fill("#clQ", q); expect(await nomes()).toEqual(["Natália da Silva"]);
  });
  it("busca vazia dentro de um grupo oferece procurar em todos", async () => {
    await casa(); await p.click('.clgt[data-clmodo="nunca"]'); await p.fill("#clQ", "Carla"); expect(await nomes()).toEqual([]);
    await p.click("[data-cltodosq]"); expect(await nomes()).toEqual(["Carla Lima"]);
  });
  it("a lupa do topo acha qualquer cliente e abre a ficha", async () => {
    await ev(() => (window as any).__painel.go("pedidos")); await p.click("#sBtn"); await p.fill("#gq", "81980000103"); await p.click("#gres [data-clv]");
    expect(await p.locator(".sheet .clhd").innerText()).toContain("Carla Lima"); expect(await p.locator(".sheet .clhd").innerText()).toContain("há 3 anos");
  });
  it("cadastro em maiúsculas não grita na mensagem; empresa fica como está; o Olist e o banco não mudam", async () => {
    await casa(); await p.fill("#clQ", "natalia"); expect(new URL(await p.locator(".rclist a").getAttribute("href")).searchParams.get("text")).toBe("Oi, Natália!");
    await p.fill("#clQ", "xpto"); expect(await nomes()).toEqual(["ACADEMIA XPTO LTDA"]);
    expect((await env.DB.prepare("SELECT nome FROM olist_contatos WHERE olist_id=101").first()).nome).toBe("NATÁLIA DA SILVA");
    await ev(() => (window as any).__painelReal.conferirMudancas()); expect((await lerEstado(env)).clExtra ?? {}).toEqual({});
  });
  it("filtro: conta enquanto digita, mantém o campo e abre no primeiro toque", async () => {
    await casa(); await p.click("[data-clfx]"); await p.click('[data-clf="min"]'); await p.keyboard.type("300");
    expect(await p.locator(".clfxn").innerText()).toBe("3 clientes"); expect(await ev(() => (document.activeElement as any).dataset.clf)).toBe("min");
    await p.keyboard.press("Tab"); await p.keyboard.type("600"); expect(await p.locator(".clfxn").innerText()).toBe("2 clientes"); expect(await p.inputValue('[data-clf="min"]')).toBe("300");
    const b = await (async () => { await p.locator(".clfxv").scrollIntoViewIfNeeded(); return p.locator(".clfxv").boundingBox(); })();
    await p.mouse.move(b.x + 9, b.y + 9); await p.mouse.down(); await p.waitForTimeout(80); await p.mouse.up();
    expect(await p.locator(".clfx").count()).toBe(0); expect((await nomes()).sort()).toEqual(["ACADEMIA XPTO LTDA", "Natália da Silva"]);
  });
  it("o mesmo bairro escrito de dois jeitos é um só; lista salva com o jeito antigo continua valendo", async () => {
    await casa(); await p.click("[data-clfx]"); expect(await p.locator('[data-clf="bairro"] option').allInnerTexts()).toEqual(["Todos", "Candeias", "Piedade"]);
    await ev(() => { const P = (window as any).__painel; P.S.clF = { bairro: "CANDEIAS" }; P.S.clFx = false; P.render(); }); expect((await nomes()).length).toBe(2);
  });
  it("colar telefones marca só o número inteiro; número de fora com o mesmo final não marca ninguém", async () => {
    await casa(); await p.click('.clgt[data-clmodo="optout"]'); await p.click('[data-clpkopen="nomsg"]'); await p.click(".clcol summary");
    await p.fill("#clpkT", "11 97777-0101"); await p.click("[data-clpkcol]"); expect(await p.locator("#clpkN").innerText()).toBe("0 marcados");
    await p.fill("#clpkT", "81 98000-0102\n0103"); await p.click("[data-clpkcol]"); expect(await p.locator("#clpkN").innerText()).toBe("2 marcados");
  });
  it("colar telefones: mesmo final com outro DDD não marca; telefone no meio do texto marca", async () => {
    const marca = async (t: string) => {
      await casa(); await p.click('.clgt[data-clmodo="optout"]'); await p.click('[data-clpkopen="nomsg"]'); await p.click(".clcol summary");
      await p.fill("#clpkT", t); await p.click("[data-clpkcol]"); return p.locator("#clpkN").innerText();
    };
    for (const t of ["11 98000-0102", "+55 21 98000-0102", "Bruno 11 98000-0102", "5511980000102", "(021) 98000-0102"]) expect(await marca(t), t).toBe("0 marcados");
    for (const t of ["81 98000-0102", "+55 (81) 98000-0102", "5581980000102", "081 98000 0102", "81 8000-0102", "98000-0102", "Bruno 81 98000-0102", "Tel: 81980000102", "[28/12/2026 10:30] Bruno: +55 81 98000\u20110102", "Bruno Souza"]) expect(await marca(t), t).toBe("1 marcado");
    expect(await marca("Bruno 81 98000-0102 / 81 98000-0103")).toBe("0 marcados"); // duas pessoas na mesma linha: avisa em vez de escolher
  });
  it("aniversariantes mostram o dia; quem sumiu há menos tempo vem primeiro", async () => {
    await casa(); await p.click('.clgt[data-clmodo="aniv"]'); expect(await p.locator(".rclist").innerText()).toContain("Faz aniversário hoje");
    await ev(() => { const P = (window as any).__painel; P.S.clModo = "sumidos"; P.render(); }); expect(await nomes()).toEqual(["ACADEMIA XPTO LTDA", "Bruno Souza", "Carla Lima"]);
  });
  it("ficha sem endereço não mostra vírgula nem barra soltas", async () => {
    await casa(); await p.fill("#clQ", "Duda"); await p.click(".rclist [data-clv]"); expect(await p.locator(".sheet").innerText()).not.toMatch(/\n\s*[,/]\s*\n/);
  });
  it("voltar de um grupo devolve a tela no mesmo ponto; tocar em Clientes de novo volta ao começo", async () => {
    await casa(); const y = () => ev(() => document.querySelector("#rol")!.scrollTop || scrollY);
    await p.locator('.clgt[data-clmodo="nunca"]').scrollIntoViewIfNeeded(); const antes = await y(); expect(antes).toBeGreaterThan(100);
    await p.click('.clgt[data-clmodo="nunca"]'); await p.click(".clmh .back"); expect(Math.abs((await y()) - antes)).toBeLessThan(3);
    await p.click('.clgt[data-clmodo="top"]'); await p.click('#bot [data-go="clientes"]'); expect(await p.locator(".pxhero").count()).toBe(1);
  });
});
