// Um dia de trabalho na tela de Clientes (28/12, Fernando: "testa tudo, se põe no nosso lugar"). Clientes inventados.
import { describe, it, expect, beforeAll, afterAll } from "vitest";
import { createRequire } from "node:module";
import { readFileSync, existsSync } from "node:fs";
import { resolve } from "node:path";
import { ambiente } from "./ambiente";
import worker from "../src/index";
import { importar } from "../src/catalogo";
import { lerEstado } from "../src/financeiro";
import { diasNoCalendario } from "./calendario-escolha";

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
const casa = () => ev(() => { const P = (window as any).__painel; P.closeSheet(true); Object.assign(P.S, { clModo: "", clQ: "", clF: {}, clFx: false, clSel: null, clTab: "", clOrd: "" }); P.go("clientes"); });
const grupos = async () => { await casa(); await p.click('[data-clitab="grupos"]'); };
// janela do filtro: abre, escolhe e só vale depois de "Ver N clientes"
const filtro = async (w = "") => { await p.click("[data-clifab]"); if (w) await p.click(`[data-clifw="${w}"]`); };
const verN = () => p.locator("[data-clifok]").innerText();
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
    await grupos(); await p.click('.cng [data-clmodo="s:fieis"]'); await p.fill("#clQ", "Carla"); expect(await nomes()).toEqual([]);
    await p.click("[data-cltodosq]"); expect(await nomes()).toEqual(["Carla Lima"]);
  });
  it("a lupa do topo acha qualquer cliente e abre a ficha", async () => {
    await ev(() => (window as any).__painel.go("pedidos")); await p.click("#sBtn"); await p.fill("#gq", "81980000103"); await p.click("#gres [data-clv]");
    const t = await p.locator(".sheet .sh").innerText(); expect(t).toContain("Carla Lima"); expect(t).toContain("há 3 anos");
  });
  it("cadastro em maiúsculas não grita na mensagem; empresa fica como está; o Olist e o banco não mudam", async () => {
    await casa(); await p.fill("#clQ", "natalia"); expect(new URL(await p.locator(".rclist a").getAttribute("href")).searchParams.get("text")).toBe("Oi, Natália!");
    await p.fill("#clQ", "xpto"); expect(await nomes()).toEqual(["ACADEMIA XPTO LTDA"]);
    expect((await env.DB.prepare("SELECT nome FROM olist_contatos WHERE olist_id=101").first()).nome).toBe("NATÁLIA DA SILVA");
    await ev(() => (window as any).__painelReal.conferirMudancas()); expect((await lerEstado(env)).clExtra ?? {}).toEqual({});
  });
  it("filtro: conta enquanto digita, só vale em Ver N clientes, e Voltar não muda a tela (01/01/2027)", async () => {
    await casa(); const antes = await nomes(); await filtro("mais"); await p.click('[data-clif="min"]'); await p.keyboard.type("300"); expect(await verN()).toBe("Ver 3 clientes");
    await p.keyboard.press("Tab"); await p.keyboard.type("600"); expect(await verN()).toBe("Ver 2 clientes"); expect(await p.inputValue('[data-clif="min"]')).toBe("300");
    await p.click(".cjo[data-clifv]"); expect(await p.locator('[data-clifw="mais"] small').innerText()).toBe("2 ligados"); await p.click(".cjo[data-close]"); expect(await nomes()).toEqual(antes); expect(await p.locator(".cjf em").count()).toBe(0);
    await filtro("mais"); await p.fill('[data-clif="min"]', "300"); await p.fill('[data-clif="max"]', "600"); await p.click("[data-clifok]");
    expect((await nomes()).sort()).toEqual(["ACADEMIA XPTO LTDA", "Natália da Silva"]); expect(await p.locator(".cjf em").innerText()).toBe("2"); expect(await p.locator("[data-clcamp]").count()).toBe(1); expect(await p.locator("[data-clsalvarf]").count()).toBe(1);
    await p.click('[data-clfx1="max"]'); expect((await nomes()).length).toBe(3); await p.click("[data-clfclr]"); expect(await nomes()).toEqual(antes);
  });
  it("filtro por tempo: Hoje primeiro, Sem filtro por último e já marcado; datas escolhidas valem pelo dia (01/01/2027)", async () => {
    await casa(); await filtro(); expect(await p.locator(".cjq button").allInnerTexts()).toEqual(["Hoje", "7 dias", "30 dias", "+60 dias", "Escolher datas ›", "Sem filtro"]); expect(await p.locator(".cjq .on").allInnerTexts()).toEqual(["Sem filtro"]);
    for (const [k, n] of [["hoje", 0], ["30", 1], ["60", 3]] as [string, number][]) { await p.click(`[data-clifp="${k}"]`); expect(await verN(), k).toBe(`Ver ${n} cliente${n === 1 ? "" : "s"}`); expect(await p.locator(".cjq .on").count()).toBe(1); }
    const dia = (d: number) => ev((n: number) => { const x = new Date(Date.now() - n * 864e5), z = (v: number) => String(v).padStart(2, "0"); return `${x.getFullYear()}-${z(x.getMonth() + 1)}-${z(x.getDate())}`; }, d);
    await diasNoCalendario(p, '[data-clifw="datas"]', await dia(71), await dia(69)); expect(await p.innerText("[data-cok]")).toBe("Ver 1 cliente"); if (process.env.FOTOS) await p.screenshot({ path: process.env.FOTOS + "/cal-clientes.png" }); await p.click("[data-cok]"); expect(await nomes()).toEqual(["ACADEMIA XPTO LTDA"]); expect(await p.locator(".cjf em").innerText()).toBe("1");
    await filtro(); expect(await p.locator(".cjq .on").innerText()).toMatch(/^\d\d\/\d\d(\/\d\d)? a \d\d\/\d\d(\/\d\d)? ›$/);
    // quantidade de dias passou para "Mais filtros", e uma tira a outra
    await p.click('[data-clifw="mais"]'); await p.fill('[data-clif="dmin"]', "60"); await p.fill('[data-clif="dmax"]', "90"); expect(await verN()).toBe("Ver 1 cliente"); await p.click("#layer .cjo[data-clifv]");
    expect(await p.locator(".cjq .on").count()).toBe(0); expect(await p.innerText('[data-clifw="mais"]')).toContain("1 ligado"); await p.click('[data-clifw="datas"]'); expect(await p.locator(".calg .i, .calg .e").count()).toBe(0); await p.click(".calx .cjo[data-cv]"); await p.click('[data-clifp=""]'); await p.click("[data-clifok]"); expect((await nomes()).length).toBe(4);
  });
  it("ordem: última compra, quem mais gastou, nome e cadastro novo; a tela diz qual é (01/01/2027)", async () => {
    await casa(); const por = async (k: string) => { await filtro(); await p.click(`[data-clifo="${k}"]`); await p.click("[data-clifok]"); return nomes(); };
    expect((await por("gasto"))[0]).toBe("Carla Lima"); expect(await p.locator(".cjl").innerText()).toContain("Mais gastou"); expect(await por("nome")).toEqual(["ACADEMIA XPTO LTDA", "Bruno Souza", "Carla Lima", "Natália da Silva"]); expect((await por("novo")).length).toBe(4); await p.click('[data-clior=""]'); await p.click('#layer [data-clior="ult"]'); expect((await nomes())[0]).toBe("Natália da Silva"); expect(await p.locator("#layer .sheet").count()).toBe(0);
  });
  it("A conquistar: quem nunca comprou sai de Clientes, acha pela busca e fica no CRM; fornecedor e fora da lista não entram; dá para tirar e pôr de volta (01/01/2027)", async () => {
    await cliente(106, "Forn Exemplo", []); await cliente(107, "Duvida Exemplo", []); await env.DB.prepare("INSERT OR REPLACE INTO painel_estado (chave, valor, atualizado_em, por) VALUES ('clExtra', ?, ?, 'teste')").bind(JSON.stringify({ 106: { cad: "forn" }, 107: { cad: "duv" } }), iso(0)).run();
    await p.reload(); await p.waitForFunction(() => (window as any).__painel?.S.cl?.length >= 5 && (window as any).__painel.S.clFora?.length === 2);
    await casa(); expect(await nomes()).not.toContain("Duda Reis"); await p.fill("#clQ", "duda"); expect(await p.locator("#main").innerText()).toMatch(/0\s+clientes e 1 a conquistar[\s\S]*Ainda não compraram[\s\S]*Duda Reis[\s\S]*A conquistar/);
    await ev(() => (window as any).__painel.go("crm")); expect(await p.locator('[data-crmg="conq"] b').innerText()).toBe("1"); await p.click('[data-crmg="conq"]'); expect(await nomes()).toEqual(["Duda Reis"]); expect(await p.locator(".cjc").innerText()).toContain("Só cadastro");
    expect(await ev(() => { const M = document.querySelector("#main")!, a = M.querySelector("[data-clpromo]")!, b = M.querySelector(".crmmt2")!; return !!(a.compareDocumentPosition(b) & 4); })).toBe(true); // Mandar mensagem no alto
    await p.click(".cjc [data-clv]"); expect(await p.locator("#layer").innerText()).toMatch(/A conquistar · cadastro/); await p.click("[data-clitira]"); await p.click("[data-clitirok]"); expect(await nomes()).toEqual([]); await ev(() => (window as any).__painelReal.conferirMudancas());
    expect(Object.keys((await lerEstado(env)).recompra)).toContain("q:105"); await p.click("[data-clifora]"); await p.click("[data-clivolta]"); await ev(() => (window as any).__painelReal.conferirMudancas()); expect(Object.keys((await lerEstado(env)).recompra)).not.toContain("q:105");
    await env.DB.prepare("DELETE FROM olist_contatos WHERE olist_id IN (106,107)").run(); await env.DB.prepare("DELETE FROM painel_estado WHERE chave='clExtra'").run(); await p.reload(); await p.waitForFunction(() => (window as any).__painel?.S.cl?.length === 5 && (window as any).__painel.S.clFora?.length === 0);
  });
  it("cliente no celular: linhas largas, cada parte volta para o cliente, e Selecionar marca na lista; no computador a ficha segue inteira (01/01/2027)", async () => {
    await casa(); await p.click('.rclist [data-clv="101"]'); const L = p.locator(".cjm>*"); expect((await L.allInnerTexts()).map((x: string) => x.trim())).toEqual(["Enviar WhatsApp", "Pedidos e produtos", "Histórico", "Cadastro", "Anotar ou lembrar", "Respostas prontas", "Abrir negociação", "Selecionar cliente"]);
    for (const b of await L.all()) expect((await b.boundingBox())!.height).toBeGreaterThan(51.9);
    for (const k of ["prod", "hist", "dados", "anot", "resp"]) { await p.click(`[data-crmaba="101|${k}"]`); expect(await p.locator(".cjh small").innerText()).toBe("Natália da Silva"); await p.click(".cjo"); expect(await L.count()).toBe(8); }
    await p.click('[data-negnova]'); await p.click("#layer .shbk"); expect(await L.count()).toBe(8);
    await p.click("[data-clisel]"); expect(await p.locator(".clselt b").innerText()).toBe("1 selecionado"); await p.click('.cjx[data-clck="102"]'); expect(await p.locator(".clselt b").innerText()).toBe("2 selecionados"); await p.click('.cjx[data-clck="101"]'); await p.click('.cjx[data-clck="102"]'); expect(await p.locator(".clselb").count()).toBe(0);
    await p.click("[data-clitds]"); expect(await p.locator(".clselt b").innerText()).toBe("4 selecionados"); expect(await p.locator("[data-clitds]").innerText()).toBe("Desmarcar todos"); expect(await p.locator(".cnl a.btn").count()).toBe(4); await p.click("[data-clitds]"); expect(await p.locator(".clselb").count()).toBe(0);
    await p.setViewportSize({ width: 1366, height: 844 }); await p.click('.rclist [data-clv="101"]'); expect(await p.locator("#layer .crmtb button").count()).toBe(3); await ev(() => (window as any).__painel.closeSheet(true)); await p.setViewportSize({ width: 390, height: 844 });
  });
  it("Comprou por: aparece Olist, e a lista automática já salva com Balcão continua com os mesmos clientes (30/12)", async () => {
    await casa(); await ev(() => { const P = (window as any).__painel; P.S._listasAntes = P.S.clListas; P.S.clListas = [{ id: "lorig", nome: "Da loja", cor: "az", tipo: "auto", ids: [], F: { orig: "Balcão" } }]; P.S.clModo = "l:lorig"; P.render(); });
    expect(await nomes()).toHaveLength(5); const t = await p.locator(".cllauto").innerText(); expect(t).toContain("Origem: Olist"); expect(t).not.toContain("Balcão");
    await p.click("[data-cleditf]"); await p.click('[data-clifw="mais"]'); expect(await p.locator('[data-clif="orig"] option').allInnerTexts()).toEqual(["Todos", "Site", "Olist", "WhatsApp"]); expect(await p.inputValue('[data-clif="orig"]')).toBe("Balcão");
    await ev(() => { const S = (window as any).__painel.S; S.clListas = S._listasAntes; delete S._listasAntes; S._editL = null; }); await casa(); await p.waitForTimeout(50); await ev(() => { (window as any).__painel.S._clFxM = false; });
  });
  it("o mesmo bairro escrito de dois jeitos é um só; lista salva com o jeito antigo continua valendo", async () => {
    await casa(); await filtro("bairro"); expect(await p.locator('[data-clif="bairro"] option').allInnerTexts()).toEqual(["Todos", "Candeias", "Piedade"]);
    await ev(() => { const P = (window as any).__painel; P.closeSheet(true); P.S.clF = { bairro: "CANDEIAS" }; P.render(); }); expect((await nomes()).length).toBe(2);
  });
  it("colar telefones marca só o número inteiro; número de fora com o mesmo final não marca ninguém", async () => {
    await grupos(); await p.click('.cng [data-clmodo="optout"]'); await p.click('[data-clpkopen="nomsg"]'); await p.click(".clcol summary");
    await p.fill("#clpkT", "11 97777-0101"); await p.click("[data-clpkcol]"); expect(await p.locator("#clpkN").innerText()).toBe("0 marcados");
    await p.fill("#clpkT", "81 98000-0102\n0103"); await p.click("[data-clpkcol]"); expect(await p.locator("#clpkN").innerText()).toBe("2 marcados");
  });
  it("colar telefones: mesmo final com outro DDD não marca; telefone no meio do texto marca", async () => {
    const marca = async (t: string) => {
      await grupos(); await p.click('.cng [data-clmodo="optout"]'); await p.click('[data-clpkopen="nomsg"]'); await p.click(".clcol summary");
      await p.fill("#clpkT", t); await p.click("[data-clpkcol]"); return p.locator("#clpkN").innerText();
    };
    for (const t of ["11 98000-0102", "+55 21 98000-0102", "Bruno 11 98000-0102", "5511980000102", "(021) 98000-0102"]) expect(await marca(t), t).toBe("0 marcados");
    for (const t of ["81 98000-0102", "+55 (81) 98000-0102", "5581980000102", "081 98000 0102", "81 8000-0102", "98000-0102", "Bruno 81 98000-0102", "Tel: 81980000102", "[28/12/2026 10:30] Bruno: +55 81 98000\u20110102", "Bruno Souza"]) expect(await marca(t), t).toBe("1 marcado");
    expect(await marca("Bruno 81 98000-0102 / 81 98000-0103")).toBe("0 marcados"); // duas pessoas na mesma linha: avisa em vez de escolher
  });
  it("aniversariantes mostram o dia; quem sumiu há menos tempo vem primeiro", async () => {
    await grupos(); await p.click('.cng [data-clmodo="aniv"]'); expect(await p.locator(".anl").first().innerText()).toContain("Dar parabéns"); await p.click('[data-nivseg="mes"]'); expect(await p.locator(".rclist").innerText()).toContain("Faz aniversário hoje");
    await ev(() => { const P = (window as any).__painel; P.S.clModo = "sumidos"; P.render(); }); expect(await nomes()).toEqual(["ACADEMIA XPTO LTDA", "Bruno Souza", "Carla Lima"]);
  });
  it("ficha sem endereço não mostra vírgula nem barra soltas", async () => {
    await casa(); await p.fill("#clQ", "Duda"); await p.click(".rclist [data-clv]"); expect(await p.locator(".sheet").innerText()).not.toMatch(/\n\s*[,/]\s*\n/);
  });
  it("voltar de um grupo devolve a tela no mesmo ponto; tocar em Clientes de novo volta ao começo", async () => {
    await grupos(); const y = () => ev(() => document.querySelector("#rol")!.scrollTop || scrollY);
    await p.locator('.cng [data-clmodo="optout"]').scrollIntoViewIfNeeded(); const antes = await y(); expect(antes).toBeGreaterThan(100);
    await p.click('.cng [data-clmodo="optout"]'); await p.click(".clmh .back:visible"); expect(Math.abs((await y()) - antes)).toBeLessThan(3);
    await p.click('.cng [data-clmodo="top"]'); await p.click('.ptiles [data-go="clientes"]'); expect(await p.locator('[data-clitab=""].on').count()).toBe(1); expect(await p.locator(".clmh").count()).toBe(0);
  });
  it("Lista abre direto em todos os clientes; Grupos tem o resumo, os grupos e as listas com a contagem certa", async () => {
    await casa(); expect(await nomes()).toEqual(["Natália da Silva", "ACADEMIA XPTO LTDA", "Bruno Souza", "Carla Lima"]); expect(await p.getAttribute("#clQ", "placeholder")).toBe("Buscar em 4 clientes"); expect(await p.locator(".cjl").innerText()).toMatch(/Selecionar todos\s+Ordem:\s*Última compra/);
    await grupos(); expect(await p.locator(".cnres").innerText()).toMatch(/4\s+clientes[\s\S]*2\s+compraram em 90 dias/); expect(await p.locator('[data-clmodo="nunca"]').count()).toBe(0);
    expect(await p.locator(".cng [data-clmodo^='s:']").count()).toBe(7);
    const soma = await ev(() => [...document.querySelectorAll(".cng [data-clmodo^='s:'] em")].reduce((a, x: any) => a + +x.textContent, 0)); expect(soma).toBe(4); // todos que já compraram, uma vez só
    for (const k of ["s:fieis", "s:inativos", "top"]) { await grupos(); const b = p.locator(`.cng [data-clmodo="${k}"]`), n = +(await b.locator("em").innerText()); await b.click(); expect((await nomes()).length, k).toBe(n); }
    await grupos(); expect(await p.locator("#main").innerText()).not.toMatch(/undefined|NaN|null/);
  });
  it("entrada: tudo que se toca tem tamanho de dedo e nada passa da largura da tela", async () => {
    for (const w of [320, 390, 1366]) {
      for (const abre of [casa, grupos]) { await p.setViewportSize({ width: w, height: 844 }); await abre();
      const r = await ev(() => ({ baixo: [...document.querySelectorAll(".cjtb button,.cjf,.cjl button,.cjx,.cng button,.cnl .rco,.cnl a.btn")].filter((x) => x.getBoundingClientRect().height < 44).length, sobra: Math.max(0, document.documentElement.scrollWidth - innerWidth), fora: [...document.querySelectorAll("#main button,#main a")].filter((x) => x.getBoundingClientRect().right > innerWidth + 1).length }));
      expect(r, String(w)).toEqual({ baixo: 0, sobra: 0, fora: 0 }); }
    }
    await p.setViewportSize({ width: 390, height: 844 });
  });
  it("sem atalho repetido do CRM; base sem compras diz que não há cliente; aba Carrinhos só quando existem", async () => {
    await casa(); expect(await p.locator("#main").innerText()).not.toMatch(/Produto acabando|Mandar mensagem/); expect(await p.locator("[data-clitab]").allInnerTexts()).toEqual(["Lista", "Grupos"]);
    await ev(() => { const P = (window as any).__painel; (window as any).__cl = P.S.cl; P.S.cl = P.S.cl.filter((c: any) => !c.ped); P.render(); }); expect(await p.locator(".rclist").count()).toBe(0); expect(await p.locator("#main").innerText()).toContain("Nenhum cliente aqui.");
    await ev(() => { const P = (window as any).__painel; P.S.cl = (window as any).__cl; P.S.carr = [{ id: "c1", nome: "Lia Exemplo", cel: "(81) 98888-7777", email: "", it: [{ sku: "x", sab: "", q: 1, v: 5000 }], min: 30, st: "ab", recEm: "", optout: false, env: [] }]; P.render(); });
    await p.click('[data-clitab="carr"]'); expect(await p.locator(".rclist").innerText()).toContain("Lia Exemplo"); await p.fill("#clQ", "zzz"); expect(await p.locator("#main").innerText()).toContain("Nenhum carrinho aqui"); await ev(() => { (window as any).__painel.S.carr = []; }); await casa();
  });
  it("Mais filtros: escolhe, conta certo e guarda ao voltar; a lista salva leva só quem já comprou", async () => {
    await casa(); await filtro("mais"); await p.selectOption('[data-clif="tipo"]', "Jurídica"); expect(await verN()).toBe("Ver 1 cliente"); await p.click(".cjo[data-clifv]"); await p.click('[data-clifw="mais"]'); expect(await p.inputValue('[data-clif="tipo"]')).toBe("Jurídica");
    await p.click("[data-clifok]"); expect(await nomes()).toEqual(["ACADEMIA XPTO LTDA"]);
    await casa(); await filtro("mais"); await p.selectOption('[data-clif="tipo"]', "Física"); await p.click("[data-clifok]"); const n = (await nomes()).length; await p.click("[data-clsalvarf]"); await p.click('[data-clsalv2="auto"]'); await p.fill("#clnN", "Pessoas"); await p.click("[data-clnovaok]"); expect((await nomes()).length).toBe(n); expect(await p.locator(".cllauto").innerText()).toContain("Já comprou");
    await p.click("[data-cleditf]"); await p.click('[data-clifw="mais"]'); await p.fill('[data-clif="min"]', "300"); expect(await verN()).toBe("Salvar na lista"); await p.click("[data-clifok]"); expect((await nomes()).length).toBe(2); await ev(() => { const S = (window as any).__painel.S; S.clListas = S.clListas.filter((l: any) => l.nome !== "Pessoas"); }); await casa();
  });
  it("Selecionar todos soma com quem já estava marcado e só tira quem está na tela", async () => {
    await casa(); const n = () => p.locator(".clselt b").innerText();
    await p.click('.cjx[data-clck="101"]'); await p.click('.cjx[data-clck="102"]'); const tds = p.locator("[data-clitds]");
    await p.fill("#clQ", "Natália"); await expect.poll(async () => (await nomes()).length).toBe(1);
    const jaTinha = (await p.locator(".cjx").getAttribute("aria-pressed")) == "true", base = 2; expect(await tds.innerText()).toBe(jaTinha ? "Desmarcar todos" : "Selecionar todos");
    if (jaTinha) { await tds.click(); expect(await n()).toBe("1 selecionado"); await tds.click(); expect(await n()).toBe("2 selecionados"); }
    else { await tds.click(); expect(await n()).toBe(base + 1 + " selecionados"); expect(await p.locator('[data-clsa="all"]').innerText()).toBe("Desmarcar todos"); await p.click('[data-clsa="all"]'); expect(await n()).toBe("2 selecionados"); }
    await p.fill("#clQ", ""); await expect.poll(async () => (await nomes()).length).toBe(4); expect(await p.locator('.cjx[aria-pressed="true"]').count()).toBe(2); await p.click('[data-clsa="sair"]');
  });
  it("lista automática feita com 'Comprou por' não leva quem nunca comprou", async () => {
    await casa(); await filtro("mais"); await p.selectOption('[data-clif="orig"]', "Balcão"); await p.click("[data-clifok]"); const n = (await nomes()).length; expect(n).toBeGreaterThan(0);
    expect(await ev(() => (window as any).__painel.S.cl.some((c: any) => !c.ped && c.orig == "Balcão"))).toBe(true);
    await p.click("[data-clsalvarf]"); await p.click('[data-clsalv2="auto"]'); await p.fill("#clnN", "Do Olist"); await p.click("[data-clnovaok]"); expect((await nomes()).length).toBe(n); expect(await p.locator(".cllauto").innerText()).toContain("Já comprou");
  });
  it("tipo de cadastro: fornecedor sai das listas, dos totais e das mensagens, com etiqueta, e volta quando a pessoa quiser (30/12)", async () => {
    const tipo = async (id: number, v: string) => { await ev((i: number) => { const b = document.createElement("button"); b.dataset.clv = String(i); document.querySelector("#main")!.append(b); b.click(); }, id); await p.click('#layer [data-crmaba$="|dados"]'); await p.selectOption("#layer [data-clcadm]", v); await ev(() => (window as any).__painelReal.conferirMudancas()); };
    const extra = async () => (await lerEstado(env)).clExtra?.["104"], promo = async () => { await ev(() => (window as any).__painel.go("crm")); await p.click("[data-clpromo]"); const t = await p.innerText("#layer"); await ev(() => (window as any).__painel.closeSheet(true)); await casa(); return t; };
    await casa(); expect(await p.getAttribute("#clQ", "placeholder")).toBe("Buscar em 4 clientes"); expect(await p.innerText("#main")).not.toContain("Fora da lista de clientes"); expect(await promo()).toMatch(/Todos que aceitam mensagem\s+4/);
    await tipo(104, "forn"); expect(await extra()).toEqual({ cad: "forn" }); await p.click(".cjb"); expect(await p.locator(".sheet .sh").innerText()).toContain("Fornecedor");
    await casa(); expect(await p.getAttribute("#clQ", "placeholder")).toBe("Buscar em 3 clientes"); expect(await promo()).toMatch(/Todos que aceitam mensagem\s+3/);
    // continua fora depois de reler do servidor; acha pela busca, com a etiqueta
    await grupos(); await ev(() => { document.querySelector<HTMLElement>("[data-clsync]")!.click(); }); await p.waitForTimeout(600); await casa(); expect(await p.getAttribute("#clQ", "placeholder")).toBe("Buscar em 3 clientes");
    await p.fill("#clQ", "xpto"); expect(await p.innerText("#main")).toMatch(/Fora da lista de clientes[\s\S]*ACADEMIA XPTO LTDA[\s\S]*Fornecedor/);
    await grupos(); await p.click('[data-clmodo="fora"]'); expect(await nomes()).toEqual(["ACADEMIA XPTO LTDA"]); expect(await p.locator(".clqk").innerText()).toMatch(/Todos 1\s+Fornecedor 1/); expect(await p.locator(".rclist a").count()).toBe(0);
    // cliente empresa que compra na loja segue na lista, com etiqueta
    await tipo(104, "emp"); await casa(); expect(await p.getAttribute("#clQ", "placeholder")).toBe("Buscar em 4 clientes"); await p.fill("#clQ", "xpto"); expect(await p.innerText(".rclist")).toContain("Cliente empresa");
    await tipo(104, ""); expect(await extra()).toBeUndefined(); await casa(); expect(await p.getAttribute("#clQ", "placeholder")).toBe("Buscar em 4 clientes");
  });
  it("fora da lista: sem sugestão de venda, sem valor na lista; empresa que só comprou em marketplace também sai (30/12)", async () => {
    const r = await ev(() => { const P = (window as any).__painel, S = P.S, T = [...S.cl, ...(S.clFora || []), ...S.clMkt], a = T.find((c: any) => c.id == 101), b = T.find((c: any) => c.id == 104); a.cad = "forn"; b.cad = "emp"; b.soMkt = "Shopee"; S.clReparte(T); P.closeSheet(true); S.clModo = "fora"; S.clQ = ""; P.go("clientes");
      return { fora: S.clFora.map((c: any) => c.id).sort(), lista: S.cl.length, mkt: S.clMkt.length }; });
    expect(r).toEqual({ fora: [101, 104], lista: 3, mkt: 0 }); expect(await p.innerText(".rclist")).not.toContain("R$");
    await p.click('.rclist [data-clv="101"]'); await p.click('#layer [data-crmaba$="|hist"]'); const t = await p.innerText("#layer"); expect(t).toContain("não entra em mensagem de venda"); expect(t).not.toMatch(/Agradeça|Ofereça|Chame de volta/);
    await ev(() => { const P = (window as any).__painel, S = P.S, T = [...S.cl, ...S.clFora, ...S.clMkt]; for (const c of T) { c.cad = ""; if (c.id == 104) c.soMkt = ""; } S.clReparte(T); P.closeSheet(true); });
  });
  it("inativo é quem passou de 6 meses sem comprar, comprou uma ou dez vezes; o prazo muda nos ajustes (30/12)", async () => {
    const grupo = (ped: number, dias: number) => ev(([f, d]: number[]) => { const P = (window as any).__painel, S = P.S, velho = S.cl; S.cl = [{ ...velho[0], ped: f, dias: d, cad: "", soMkt: "" }]; S.clModo = ""; S.clQ = ""; P.go("clientes"); S.clTab = "grupos"; P.render(); const g = [...document.querySelectorAll(".cng [data-clmodo^='s:']")].filter((x: any) => x.querySelector("em")?.textContent === "1").map((x: any) => x.dataset.clmodo); S.cl = velho; return g.join(); }, [ped, dias]);
    for (const [f, d, g] of [[1, 119, "atencao"], [1, 121, "risco"], [1, 183, "risco"], [1, 184, "inativos"], [5, 121, "risco"], [5, 183, "risco"], [5, 184, "inativos"], [5, 230, "inativos"], [5, 20, "campeoes"], [1, 20, "novos"]] as [number, number, string][]) expect(await grupo(f, d), f + "x " + d).toBe("s:" + g);
    await ev(() => (window as any).__painel.go("mais")); await p.click("[data-crmcfg]"); expect(await p.inputValue("#crmIn")).toBe("6"); await p.selectOption("#crmIn", "8"); await p.click("[data-crmcfgok]"); await ev(() => (window as any).__painelReal.conferirMudancas());
    expect((await lerEstado(env)).recompra?.cfg?.crm?.inaM).toBe(8); expect(await grupo(5, 230)).toBe("s:risco"); expect(await p.innerText("#main")).toContain("De 4 a 8 meses sem comprar");
    await ev(() => (window as any).__painel.go("mais")); await p.click("[data-crmcfg]"); await p.selectOption("#crmIn", "6"); await p.click("[data-crmcfgok]"); await ev(() => (window as any).__painelReal.conferirMudancas());
  });
  it("selo de grupo e aniversário juntos: a última compra continua à vista", async () => {
    await p.setViewportSize({ width: 390, height: 844 }); await casa();
    await ev(() => { const P = (window as any).__painel, c = P.S.cl.find((x: any) => x.id == 104 || x.nome.startsWith("ACADEMIA")); c.nome = "ACADEMIA XPTO LTDA"; P.render(); });
    const r = await ev(() => { const b = [...document.querySelectorAll(".cnl small.q")][0] as any; return { t: b.innerText, corta: b.scrollWidth > b.clientWidth }; });
    expect(r.t).toMatch(/anivers.rio/); expect(r.t).toMatch(/há 2 meses/); expect(r.corta).toBe(false);
  });
  it("lista grande abre de 200 em 200", async () => {
    await casa(); await ev(() => { const P = (window as any).__painel, c = P.S.cl[0]; (window as any).__cl = P.S.cl; P.S.cl = Array.from({ length: 500 }, (_, i) => ({ ...c, id: 9000 + i })); P.S.clModo = "todos"; P.render(); });
    const n = () => p.locator(".rclist .rcr").count(); expect(await n()).toBe(25);
    for (const x of [225, 425, 500]) { await p.click("[data-clmais]"); expect(await n()).toBe(x); } expect(await p.locator("[data-clmais]").allInnerTexts()).toEqual(["Mostrar menos"]); await p.click("[data-clmais]"); expect(await n()).toBe(25);
    await ev(() => { const P = (window as any).__painel; P.S.cl = (window as any).__cl; P.S.clMais = 0; P.render(); });
  });
  it("internet lenta ou caída: diz que está carregando, avisa a falha e tenta de novo; nunca mostra 0 clientes", async () => {
    const q = await p.context().newPage(); let modo = "espera", solta: any; const seg = new Promise((r) => (solta = r));
    await q.route("**/api/admin/clientes", async (rt: any) => { if (modo === "espera") { await seg; return rt.fulfill({ status: 500, contentType: "application/json", body: '{"erro":"fora"}' }); } return rt.fallback(); });
    await q.goto(BASE + "/painel/"); await q.waitForFunction(() => (window as any).__painel?.S.clEst === "abrindo" && !document.body.classList.contains("rl-abrindo"));
    const t = () => q.locator("#main").innerText(); await q.evaluate(() => (window as any).__painel.go("clientes"));
    expect(await t()).toContain("Carregando clientes..."); expect(await t()).not.toMatch(/\b0\b/);
    await q.evaluate(() => { const P = (window as any).__painel; P.go("crm"); }); expect(await t()).toContain("Carregando clientes...");
    modo = "ok"; solta(); await q.click("[data-cltenta]"); await expect.poll(() => q.evaluate(() => (window as any).__painel.S.clEst)).toBe("");
    await q.evaluate(() => { const P = (window as any).__painel; P.S.clModo = ""; P.go("clientes"); }); expect(await q.getAttribute("#clQ", "placeholder")).toBe("Buscar em 4 clientes"); await q.close();
  });
  it("o total já comprado fica só no Top 20 e dentro do contato (Fernando, 30/12)", async () => {
    await casa(); const din = () => p.locator(".rclist").innerText(); expect(await din()).toContain("Natália da Silva"); expect(await din()).not.toContain("R$");
    for (const m of ["todos", "s:fieis", "fieis", "sumidos", "nunca", "aniv"]) { await ev((k: string) => { const P = (window as any).__painel; P.S.clModo = k; P.render(); }, m); expect(await p.locator("#main").innerText(), m).not.toContain("R$"); }
    await casa(); await p.fill("#clQ", "natalia"); expect(await din()).not.toContain("R$");
    await grupos(); await p.click('.cng [data-clmodo="top"]'); const v = await p.locator(".rclist .num").allInnerTexts(); expect(v.length).toBe(4); expect(v[0]).toContain("900,00"); expect(v.every((x: string) => x.includes("R$"))).toBe(true);
    await p.locator(".rclist [data-clv]").first().click(); const k = await p.locator(".sheet .cjk").innerText(); expect(k).toContain("Total comprado"); expect(k).toContain("900,00");
    await ev(() => (window as any).__painel.closeSheet(true)); await p.click("#sBtn"); await p.fill("#gq", "carla"); expect(await p.locator("#gres [data-clv]").innerText()).not.toContain("R$");
  });
});
