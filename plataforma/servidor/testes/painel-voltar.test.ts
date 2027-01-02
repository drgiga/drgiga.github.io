// Dois aparelhos no mesmo pedido, e o "voltar" do aparelho com a ficha aberta (Fernando, 30/12). Pedidos inventados.
import { describe, it, expect, beforeAll, afterAll } from "vitest";
import { createRequire } from "node:module";
import { readFileSync, existsSync } from "node:fs";
import { resolve } from "node:path";
import { ambiente } from "./ambiente";
import worker from "../src/index";
import { importar } from "../src/catalogo";

const { chromium } = createRequire(import.meta.url)("playwright");
const PUB = resolve(__dirname, "../publico"), BASE = "https://painel.teste", J = { "Content-Type": "application/json", Origin: BASE };
const dados = JSON.parse(readFileSync(resolve(__dirname, "./amostra/dados.json"), "utf8")), prod = dados.produtos.find((p: any) => p.at !== false && !p.v?.length);
let env: any, fim: any, nav: any, dono = "", ana = ""; const erros: string[] = [];
const entrar = async (email: string) => (await worker.fetch(new Request(BASE + "/api/admin/entrar", { method: "POST", headers: J, body: JSON.stringify({ email, senha: "Senha-forte-123" }) }), env)).headers.get("Set-Cookie")!.split(";")[0];
const enviar = async (x: any) => { const r = await worker.fetch(new Request(BASE + "/api/pedido/site", { method: "POST", headers: { "Content-Type": "text/plain", Origin: "https://drgiga.github.io", "CF-Connecting-IP": "1.1.1.1" }, body: JSON.stringify({ name: "Maria Exemplo", phone: "(81) 98888-1234", discountCents: 0, pixDiscountCents: 0, shippingFeeCents: 0, ...x }) }), env); expect(r.status).toBe(200); return (await r.json()) as any; };
const novo = (ref: string, phone: string) => enviar({ ref, phone, delivery: "retirada", paymentMethod: "dinheiro", subtotalCents: 5000, totalCents: 5000, items: [{ productId: Number(prod.id), flavor: null, qty: 1, unitCents: 5000, name: "y", sku: "SKU" }] });
const mudar = async (cookie: string, id: string, para: string) => (await worker.fetch(new Request(BASE + `/api/admin/pedidos/${id}/situacao`, { method: "POST", headers: { ...J, Cookie: cookie }, body: JSON.stringify({ para }) }), env)).json() as any;
async function abrir(cookie: string, tela = "pedidos", viewport = { width: 390, height: 844 }) {
  const p = await (await nav.newContext({ viewport })).newPage(); p.setDefaultTimeout(8000); p.on("pageerror", (e: any) => erros.push(String(e)));
  await p.route("**/*", async (rt: any) => {
    const q = rt.request(), u = new URL(q.url()); if (u.origin !== BASE) return rt.fulfill({ status: 404, body: "" });
    if (u.pathname.startsWith("/painel/")) { const f = resolve(PUB, "." + (u.pathname.endsWith("/") ? u.pathname + "index.html" : u.pathname)); return existsSync(f) ? rt.fulfill({ body: readFileSync(f), contentType: f.endsWith(".js") ? "application/javascript" : f.endsWith(".html") ? "text/html; charset=utf-8" : "application/octet-stream" }) : rt.fulfill({ status: 404, body: "" }); }
    const s = await worker.fetch(new Request(q.url(), { method: q.method(), headers: { ...q.headers(), Cookie: cookie }, body: q.postData() ?? undefined }), env);
    await rt.fulfill({ status: s.status, headers: Object.fromEntries(s.headers), body: Buffer.from(await s.arrayBuffer()) });
  });
  await p.goto(BASE + "/painel/#" + tela); await p.waitForFunction(() => (window as any).__painel?.S.pedidos.length && (window as any).__painel.S.pedidos.every((x: any) => x.real) && !document.body.classList.contains("rl-abrindo")); return p;
}
beforeAll(async () => {
  ({ env, fim } = await ambiente({ SETUP_TOKEN: "codigo-de-instalacao-teste" })); await importar(env, dados, "teste"); nav = await chromium.launch();
  await worker.fetch(new Request(BASE + "/api/admin/instalar", { method: "POST", headers: J, body: JSON.stringify({ setup: "codigo-de-instalacao-teste", nome: "Dono Exemplo", email: "d@exemplo.com", senha: "Senha-forte-123" }) }), env);
  await env.DB.prepare("INSERT INTO admins (email, nome, senha_hash, papel, ativo, criado_em) SELECT 'ana@exemplo.com', 'Ana Exemplo', senha_hash, 'completo', 1, criado_em FROM admins").run();
  dono = await entrar("d@exemplo.com"); ana = await entrar("ana@exemplo.com");
}, 60_000);
afterAll(async () => { await nav?.close(); await fim?.(); expect(erros).toEqual([]); });

describe.skipIf(!existsSync(resolve(PUB, "painel/index.html")))("dois aparelhos e o voltar", () => {
  it("o segundo que manda separar fica sabendo quem já está separando; o estoque baixa uma vez só", async () => {
    const a = await novo("7801", "(81) 98888-0001"), est = async () => (await env.DB.prepare("SELECT estoque FROM produtos WHERE id=?").bind(Number(prod.id)).first()).estoque;
    await env.DB.batch([env.DB.prepare("UPDATE pedidos SET controla_estoque=1 WHERE id=?").bind(a.id), env.DB.prepare("UPDATE produtos SET estoque=5 WHERE id=?").bind(Number(prod.id))]);
    const p = await abrir(dono), antes = await est(); // a tela do dono foi aberta antes de a Ana separar
    expect((await mudar(ana, a.id, "separando")).ok).toBe(true); const depois = await est();
    await p.click(`.pcard[data-ped="${a.numero}"]`, { position: { x: 60, y: 20 } }); await p.click(`#layer .jc-r [data-setst="${a.numero}|1"]`); await p.click(`[data-dost="${a.numero}|1"]`);
    await p.waitForSelector("[data-jasep]"); const t = await p.innerText("#layer"); expect(t).toContain("Este pedido já está sendo separado"); expect(t).toMatch(/Ana Exemplo já está separando, desde hoje às \d\d:\d\d/); expect(t).not.toContain("exemplo.com");
    expect(await est()).toBe(depois); expect([antes, depois]).toEqual([5, 4]);
    await p.click(`#layer [data-ped="${a.numero}"]`); expect(await p.innerText("#layer .st-h")).toContain("Separando com Ana");
    // mesmo toque repetido, da mesma pessoa, passa sem aviso; de outro aparelho dela, mais tarde, avisa
    expect(await mudar(ana, a.id, "separando")).toMatchObject({ igual: true, eu: true, quem: "Ana Exemplo" }); expect(await mudar(dono, a.id, "separando")).toMatchObject({ igual: true, eu: false });
    await p.context().close();
  });
  for (const [nome, vp] of [["celular", { width: 390, height: 844 }], ["computador", { width: 1366, height: 768 }]] as [string, any][]) it("voltar com a ficha aberta fecha a ficha; o seguinte muda de tela: " + nome, async () => {
    const a = await novo(nome === "celular" ? "7802" : "7803", nome === "celular" ? "(81) 98888-0002" : "(81) 98888-0003"), p = await abrir(dono, "inicio", vp);
    const aqui = () => p.evaluate(() => [location.hash, !!document.querySelector("#layer .sheet")]), volta = async () => { await p.evaluate(() => history.back()); await p.waitForTimeout(250); return aqui(); };
    const ir = (t: string) => p.evaluate((x: string) => { const P = (window as any).__painel; P.closeSheet(true); P.go(x); }, t), ficha = async () => { await p.click(`.pcard[data-ped="${a.numero}"]`, { position: { x: 60, y: 20 } }); await p.waitForSelector("#layer .st-h"); };
    await ir("pedidos"); await ficha(); expect(await volta()).toEqual(["#pedidos", false]); expect(await p.locator(`.pcard[data-ped="${a.numero}"]`).count()).toBe(1); expect(await volta()).toEqual(["#inicio", false]);
    // fechada pelo X: o voltar seguinte já muda de tela, sem toque perdido; abrir e fechar várias vezes não acumula passos
    await ir("pedidos"); for (let i = 0; i < 3; i++) { await ficha(); await p.click("#layer .sfoot [data-close]"); } expect(await volta()).toEqual(["#inicio", false]);
    // ficha aberta, fechada, outra tela, e de volta
    await ir("pedidos"); await ficha(); await p.click("#layer .sfoot [data-close]"); await ir("clientes"); expect(await volta()).toEqual(["#pedidos", false]); expect(await volta()).toEqual(["#inicio", false]);
    // endereço novo com a ficha aberta (link ou aviso) não é voltar: a tela muda
    await ir("pedidos"); await ficha(); await p.evaluate(() => { location.hash = "#mais"; }); await p.waitForTimeout(250); expect((await aqui())[0]).toBe("#mais");
    // dentro da ficha: volta para a ficha, depois fecha
    await ir("pedidos"); await ficha(); await p.click(`#layer .jc-r [data-setst="${a.numero}|1"]`); await p.waitForSelector(`[data-dost="${a.numero}|1"]`); await volta(); let n = 0; while ((await aqui())[1] && n++ < 3) await volta(); expect(await aqui()).toEqual(["#pedidos", false]); expect(n).toBeLessThan(3);
    // a lista fica onde estava, mesmo quando outra ficha já tinha sido aberta em outro ponto; e cada tela volta no seu ponto
    await ir("clientes"); await ir("pedidos"); await p.evaluate(() => { const P = (window as any).__painel; P.S.pedidos = [...P.S.pedidos, ...Array.from({ length: 40 }, (_, i) => ({ ...P.S.pedidos[0], n: 90000 + i }))]; P.render(); const f = document.createElement("div"); f.style.height = "3000px"; document.querySelector("#main")!.after(f); });
    const rola = (y: number) => p.evaluate((v: number) => { const r = document.querySelector("#rol")!; if (getComputedStyle(r).overflowY !== "visible") r.scrollTop = v; else scrollTo(0, v); }, y), onde = () => p.evaluate(() => { const r = document.querySelector("#rol")!; return Math.round(getComputedStyle(r).overflowY !== "visible" ? r.scrollTop : scrollY); });
    const abre = async () => { await p.evaluate((x: number) => { const b = document.createElement("button"); b.dataset.ped = String(x); document.querySelector("#main")!.append(b); b.click(); b.remove(); }, a.numero); await p.waitForSelector("#layer .st-h"); };
    await rola(100); await abre(); await p.click("#layer .sfoot [data-close]"); await p.waitForTimeout(100); await rola(600); await p.waitForTimeout(100); await abre(); expect(await volta()).toEqual(["#pedidos", false]); expect(await onde()).toBe(600);
    await ir("produtos"); expect(await onde()).toBe(0); await volta(); expect(await aqui()).toEqual(["#pedidos", false]); expect(await onde()).toBe(600);
    // mexeu e não salvou: pergunta antes de perder
    await p.evaluate(() => (window as any).__painel.go("produtos")); await p.waitForTimeout(100);
    await p.evaluate(() => { const P = (window as any).__painel; P.sheet("Editar teste", '<div class="sbody"><input id="xq" value="a"></div>'); (document.querySelector("#layer [role=dialog]") as any).dataset.guard = "1"; P.S._g0 = "a"; });
    await p.fill("#xq", "b"); await volta(); expect(await p.innerText("#layer")).toContain("Sair sem salvar?"); await volta(); expect(await p.locator("#layer .gask").count()).toBe(0); expect(await p.inputValue("#xq")).toBe("b");
    await p.context().close();
  });
  it("planilhas iguais à tela, total do Financeiro sem canceladas, compra do cliente abre o pedido (30/12)", async () => {
    const a = await novo("7811", "(81) 98888-0011"), b = await novo("7812", "(81) 98888-0012"), c = await novo("7813", "(81) 98888-0013");
    await mudar(dono, b.id, "cancelado"); for (const s of ["separando", "pronto_retirada", "retirado"]) await mudar(dono, c.id, s);
    const p = await abrir(dono, "pedidos", { width: 1366, height: 768 }), baixa = async (sel: string) => { const [f] = await Promise.all([p.waitForEvent("download"), p.click(sel)]); return { nome: f.suggestedFilename(), l: readFileSync(await f.path(), "utf8").replace("\ufeff", "").split("\r\n") }; };
    const naTela = await p.evaluate(() => [...document.querySelectorAll(".nv-col h2>span")].reduce((s, x: any) => s + +x.textContent, 0)); expect(await p.locator(".nv-col").count()).toBe(4);
    await p.click("[data-pdmenu]"); const ped = await baixa('[data-act="pedCsv"]'); expect(ped.l.length - 1).toBe(naTela); expect(ped.l.join()).toContain('"Retirado"'); expect(ped.l.join()).not.toContain('"Cancelado"');
    // Financeiro: em Todas, a cancelada aparece mas não soma
    await p.evaluate(() => { const P = (window as any).__painel; P.S.fnModo = 1; P.S.fnSit = "tudo"; P.go("receber"); }); const ft = await p.innerText(".fnft"); expect(ft).toContain("sem a cancelada");
    const fin = await baixa('[data-plan="receber"]'); expect(fin.nome).toMatch(/^financeiro-/); const val = (l: string) => +l.split('";"')[8].replace(",", "."), soma = fin.l.slice(1).filter((l) => !l.includes('"Cancelada"')).reduce((x, l) => x + val(l), 0); expect(fin.l.some((l) => l.includes('"Cancelada"'))).toBe(true); expect(ft.replace(/\u00a0/g, " ")).toContain("R$ " + soma.toFixed(2).replace(".", ","));
    // Relatórios e Clientes
    await p.evaluate(() => (window as any).__painel.go("relatorios")); const rel = await baixa('[data-plan="rel"]'); expect(rel.l.join("\n")).toContain('"Visão geral"'); expect(rel.l.join("\n")).toContain('"Formas de pagamento"');
    await p.evaluate(() => (window as any).__painel.go("clientes")); await p.waitForFunction(() => (window as any).__painel.S.cl?.length && !(window as any).__painel.S.clEst); const n = await p.evaluate(() => (window as any).__painel.S.cl.filter((c: any) => c.ped).length), cl = await baixa('[data-plan="clientes"]'); expect(cl.l.length - 1).toBe(n); expect(cl.l[0]).not.toMatch(/CPF|Documento/);
    // compra na ficha
    const id = await p.evaluate((num: number) => { const S = (window as any).__painel.S, o = S.pedidos.find((x: any) => x.n === num); return S.cl.find((x: any) => x.peds.some((y: any) => y.id === o.id))?.id; }, a.numero); expect(id).toBeTruthy();
    const ficha = async () => { await p.evaluate((x: any) => { const b = document.createElement("button"); b.dataset.clv = String(x); document.querySelector("#main")!.append(b); b.click(); b.remove(); }, id); await p.click("#layer [data-clped]"); };
    await ficha(); expect(await p.innerText("#layer .st-h")).toBeTruthy(); expect(await p.innerText("#layer")).toContain("#" + a.numero); await p.evaluate(() => (window as any).__painel.closeSheet(true));
    await p.evaluate((x: any) => { const S = (window as any).__painel.S; S.cl.find((c: any) => c.id === x).peds.forEach((y: any) => { y.id = "antigo"; y.num = "77"; y.site = false; }); }, id); await ficha(); expect(await p.innerText("#layer")).toMatch(/Compra de[\s\S]*R\$\s50,00[\s\S]*nº 77/);
    await p.context().close();
  });
});
