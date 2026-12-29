// Tela Clube do painel no navegador, com o servidor de verdade no banco local. Rode antes: ./montar-painel.sh
import { describe, it, expect, beforeAll, afterAll } from "vitest";
import { createRequire } from "node:module";
import { readFileSync, existsSync } from "node:fs";
import { resolve, join } from "node:path";
import { ambiente } from "./ambiente";
import worker from "../src/index";
import { importar } from "../src/catalogo";
import { cadastrarClube, lerRegras } from "../src/clube";

const { chromium } = createRequire(import.meta.url)("playwright");
const PUB = resolve(__dirname, "../publico"), BASE = "https://painel.teste", FOTOS = process.env.FOTOS;
let env: any, fim: any, nav: any;
const J = { "Content-Type": "application/json" };
beforeAll(async () => {
  ({ env, fim } = await ambiente({ SETUP_TOKEN: "codigo-de-instalacao-teste" })); await importar(env, JSON.parse(readFileSync(resolve(__dirname, "./amostra/dados.json"), "utf8")), "teste"); nav = await chromium.launch();
  await worker.fetch(new Request(BASE + "/api/admin/instalar", { method: "POST", headers: J, body: JSON.stringify({ setup: "codigo-de-instalacao-teste", nome: "Dono", email: "d@exemplo.com", senha: "Senha-forte-123" }) }), env);
});
afterAll(async () => { await nav?.close(); await fim?.(); });
async function abrir(largura: number) {
  const r = await worker.fetch(new Request(BASE + "/api/admin/entrar", { method: "POST", headers: J, body: JSON.stringify({ email: "d@exemplo.com", senha: "Senha-forte-123" }) }), env), cookie = r.headers.get("Set-Cookie")!.split(";")[0];
  const p = await (await nav.newContext({ viewport: { width: largura, height: 844 }, deviceScaleFactor: FOTOS ? 2 : 1 })).newPage(), erros: string[] = [], zap: string[] = [];
  p.setDefaultTimeout(8000); p.on("pageerror", (e: any) => erros.push(String(e)));
  await p.route("**/*", async (rt: any) => {
    const q = rt.request(), u = new URL(q.url());
    if (u.hostname === "wa.me") { zap.push(decodeURIComponent(q.url())); return rt.fulfill({ body: "ok" }); }
    if (u.origin !== BASE) return FOTOS && /fonts\./.test(u.hostname) ? rt.continue().catch(() => rt.abort()) : rt.fulfill({ status: 404, body: "" });
    if (u.pathname.startsWith("/painel/")) { const f = resolve(PUB, "." + (u.pathname.endsWith("/") ? u.pathname + "index.html" : u.pathname)); return existsSync(f) ? rt.fulfill({ body: readFileSync(f), contentType: f.endsWith(".js") ? "application/javascript" : "text/html" }) : rt.fulfill({ status: 404, body: "" }); }
    const s = await worker.fetch(new Request(q.url(), { method: q.method(), headers: { ...q.headers(), Cookie: cookie }, body: q.postData() ?? undefined }), env);
    await rt.fulfill({ status: s.status, headers: Object.fromEntries(s.headers), body: Buffer.from(await s.arrayBuffer()) });
  });
  const foto = async (n: string) => { if (FOTOS) { await p.waitForTimeout(500); await p.screenshot({ path: join(FOTOS, n + ".png") }); } };
  await p.goto(BASE + "/painel/#clube"); await p.waitForSelector("[data-cbmodo]"); return { p, erros, zap, foto };
}
describe.skipIf(!existsSync(resolve(PUB, "painel/index.html")))("tela Clube", () => {
  it("nasce desligado; põe em teste, cadastra o teste, manda o link, ajusta pontos, muda regras e dobro; abrir ao público pede confirmação", async () => {
    const { p, erros, zap, foto } = await abrir(390);
    expect(await p.innerText("[data-cbmodo]")).toContain("Desligado"); await foto("p1-inicio");
    await p.click("[data-cbmodo]"); await p.click("[data-cbescolhe=ligado]"); await foto("p2-situacao"); await p.click("[data-cbmodook]"); await p.waitForSelector("text=Coloque o endereço da política"); await p.fill("#cbUrl", "https://loja.exemplo/privacidade"); await p.click("[data-cbmodook]"); await p.waitForSelector("text=Marque a confirmação"); expect((await lerRegras(env)).modo).toBe("desligado");
    await p.click("[data-cbescolhe=teste]"); await p.click("[data-cbmodook=teste]"); await expect.poll(async () => (await lerRegras(env)).modo).toBe("teste");
    await p.waitForSelector("text=Em teste"); await p.click("[data-cbnovo]"); await p.fill("#cbN", "Fulano de Teste"); await p.fill("#cbT", "(81) 90000-1111"); await p.fill("#cbC", "529.982.247-24"); await p.check("#cbX");
    await p.click("[data-cbnovook]"); await p.waitForSelector("text=CPF não confere"); await p.fill("#cbC", "529.982.247-25"); await foto("p3-cadastro"); await p.click("[data-cbnovook]");
    await p.waitForSelector("[data-cbaj]"); expect(await p.content()).not.toContain("52998224725");
    await p.click("[data-cbaj]"); await p.fill("#cbV", "450"); await p.click("[data-cbajok]"); await p.waitForSelector("text=Escreva o motivo"); await p.fill("#cbO", "Pontos para testar"); await p.click("[data-cbajok]");
    await p.waitForSelector("text=Pontos para testar"); expect(await p.innerText(".rl-pn")).toMatch(/450[\s\S]*R\$\s12,00/); await foto("p4-ficha");
    await p.click("[data-close]"); await p.waitForTimeout(400); await p.click("[data-cbregras]"); await foto("p5-regras"); await p.fill("#cbMeta", "100"); await p.fill("#cbValor", "50,00"); await p.click("[data-cbregok]"); await p.waitForSelector("text=/50% ao cliente/");
    await p.fill("#cbMeta", "250"); await p.fill("#cbValor", "7,50"); await p.click("[data-cbregok]"); await expect.poll(async () => (await lerRegras(env)).meta).toBe(250); expect((await lerRegras(env))).toMatchObject({ valor: 750, nome: "Clube Dr. Giga", modo: "teste", extras: { teto: 20000, indicacaoMin: 10000 } });
    await p.waitForTimeout(500); await p.click("[data-cbdobro]"); await p.fill("#cbP", "whey 2w concentrado e isolado 907g"); await p.locator("[data-cbsku]").first().check(); await p.locator(".cb-ds label").nth(3).click(); await foto("p6-dobro"); await p.click("[data-cbdobrook]");
    await expect.poll(async () => (await lerRegras(env)).dobro.dias).toEqual([3]); expect((await lerRegras(env)).dobro.skus).toEqual(["BYO10"]);
    await p.waitForTimeout(500); await p.click("[data-cbapurar]"); await p.waitForSelector("text=Pontos atualizados"); await foto("p7-lista");
    // banner, link de prévia e quem se cadastrou pela página
    await p.click("[data-cbbanner]"); await p.fill("#cbBT", "Junte pontos e ganhe crédito"); expect(await p.isChecked("#cbBN")).toBe(false); await p.check("#cbBN"); await p.uncheck("#cbBC"); await foto("p9-banner"); await p.click("[data-cbbanok]"); await expect.poll(async () => (await lerRegras(env)).banner.titulo).toBe("Junte pontos e ganhe crédito"); expect(await lerRegras(env)).toMatchObject({ carrinho: false, banner: { numeros: true } });
    await p.waitForTimeout(500); await p.click("[data-cbmodo]"); await p.waitForSelector("[data-cbprev]"); await foto("p10-previa"); await p.click("[data-close]"); await p.waitForTimeout(400);
    await cadastrarClube(env, { nome: "Rita Alves", telefone: "81966660001", cpf: "11144477735", nascimento: "05/08/1991", email: "rita@exemplo.com", regras: true, promo: true, previa: (await lerRegras(env)).previa }, "ip"); const rita = (await env.DB.prepare("SELECT id FROM clube_membros WHERE telefone='81966660001'").first()).id;
    await env.DB.batch([env.DB.prepare("INSERT INTO olist_pedidos (olist_id, data, valor, situacao, cliente_doc, cliente_fone, lido_em) VALUES (77,?,5000,'Entregue','11144477735','8133334444','x')").bind(new Date().toISOString().slice(0, 10)), env.DB.prepare("INSERT INTO olist_pedido_origem (olist_id, origem, em) VALUES (77,1,'x')")]);
    await p.click("[data-cbapurar]"); await p.waitForSelector(`[data-cbver="${rita}"]`); await p.click(`[data-cbver="${rita}"]`); await p.waitForSelector("text=Confira o CPF deste cliente"); expect(await p.innerText(".sbody")).toMatch(/Nasceu em 05\/08\/1991 · rita@exemplo\.com[\s\S]*Aceitou receber promoções/); await foto("p11-ficha-site");
    await p.click(`[data-cbac="${rita}/cpf"]`); await p.waitForSelector("text=Confira o CPF deste cliente", { state: "detached" });
    await p.click("[data-close]"); await p.waitForTimeout(400); await p.locator("[data-cbver]", { hasText: "Fulano" }).click(); await p.waitForSelector("[data-cbzap]"); await p.click("[data-cbzap]"); await expect.poll(() => zap.length).toBe(1); expect(zap[0]).toMatch(/wa\.me\/5581900001111\?text=Oi, Fulano! .*\?clube=[\w-]{43}/);
    expect(erros).toEqual([]);
  }, 90_000);
  it("no computador: aparece no menu ao lado, sem barra de rolagem de lado", async () => {
    const { p, erros, foto } = await abrir(1280); await p.click('#side [data-go="clube"]'); await p.waitForSelector("[data-cbmodo]"); await foto("p8-pc");
    expect(await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true); expect(erros).toEqual([]);
  }, 60_000);
  it("quem entrou no clube sem marcar promoções nasce em Não querem mensagem, e a loja pode religar", async () => {
    const cli = (n: number, nome: string) => env.DB.prepare("INSERT INTO clientes (telefone, nome, criado_em) VALUES (?,?,'2026-01-01T00:00:00.000Z')").bind("8194444000" + n, nome);
    const mem = (n: number, promo: string | null) => env.DB.prepare("INSERT INTO clube_membros (nome, telefone, cpf, token, codigo, origem, promo_em, aceite_em, criado_em) VALUES ('M',?,?,?,?,'site',?,'2026-12-10T12:00:00.000Z','x')").bind("8194444000" + n, "0000000000" + n, "tkn" + n, "CDX" + n, promo);
    const jan = (n: number, aceite: string | null) => env.DB.prepare("INSERT INTO janela_contatos (telefone, objetivo, cupom, aceite_em, criado_em, atualizado_em) VALUES (?,'energia','X',?,'2026-12-01T12:00:00.000Z','x')").bind("8194444000" + n, aceite);
    await env.DB.batch([cli(1, "Sem Clube"), cli(2, "Nao Marcou"), cli(3, "Marcou"), cli(4, "Janela Depois"), cli(5, "Janela Antes"), mem(2, null), mem(3, "2026-12-10T12:00:00.000Z"), mem(4, null), mem(5, null), mem(6, "2026-12-10T12:00:00.000Z"), jan(4, "2026-12-20T12:00:00.000Z"), jan(5, "2026-12-01T12:00:00.000Z"), jan(6, null)]);
    const fora = (p: any) => p.evaluate(() => Object.fromEntries((window as any).__painel.S.cl.filter((c: any) => /^\(81\) 94444/.test(c.cel)).map((c: any) => [c.nome, c.optout])));
    const { p, erros } = await abrir(390); await expect.poll(async () => Object.keys(await fora(p)).length).toBe(6);
    expect(await fora(p)).toEqual({ "Sem Clube": false, "Nao Marcou": true, Marcou: false, "Janela Depois": false, "Janela Antes": true, "Contato do site": false });
    // a loja religa na ficha: vale o que ela marcou, também depois de reabrir
    const id = (await env.DB.prepare("SELECT id FROM clientes WHERE nome='Nao Marcou'").first()).id;
    await p.evaluate(() => { const P = (window as any).__painel; P.S.clModo = "optout"; P.go("clientes"); }); await p.locator(`[data-clv="${id}"]`).first().click(); await p.click(`[data-crmaba="${id}|dados"]`); await p.waitForSelector(`[data-clopt="${id}"]`, { state: "attached" }); expect(await p.locator("#layer").innerText()).toContain("sem o aceite de ofertas");
    await p.locator(`[data-clopt="${id}"]`).dispatchEvent("click"); await expect.poll(async () => JSON.stringify((await env.DB.prepare("SELECT * FROM painel_estado WHERE chave='clExtra'").first().catch(() => null)) ?? {})).toContain("optout");
    const b = await abrir(390); await expect.poll(async () => (await fora(b.p))["Nao Marcou"]).toBe(false); expect([...erros, ...b.erros]).toEqual([]);
  }, 60_000);
});
