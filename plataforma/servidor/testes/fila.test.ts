// Fila de envio do CRM (01/01/2027, Fernando): recado ou promoção, com arte, um cliente por vez. Clientes inventados; nada sai do teste.
import { describe, it, expect, beforeAll, beforeEach, afterAll, vi } from "vitest";
import { createRequire } from "node:module";
import { readFileSync, existsSync, mkdirSync } from "node:fs";
import { resolve } from "node:path";
import { ambiente } from "./ambiente";
import worker from "../src/index";
import { importar } from "../src/catalogo";
import { listarCrm } from "../src/crm";

const { chromium } = createRequire(import.meta.url)("playwright");
const PUB = resolve(__dirname, "../publico"), BASE = "https://painel.teste", site = JSON.parse(readFileSync(resolve(__dirname, "./amostra/dados.json"), "utf8")), FOTO = process.env.FOTO_FILA;
const PNG1 = Buffer.from("iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==", "base64");
let env: any, fim: any, nav: any, pc: any, cel: any, cookie = ""; const erros: string[] = [];
const api = async (m: string, c: string, b?: any, ck = cookie) => { const r = await worker.fetch(new Request(BASE + c, { method: m, headers: { Cookie: ck, Origin: BASE }, ...(b ? { body: JSON.stringify(b) } : {}) }), env); return { s: r.status, j: (await r.json()) as any }; };
const NOMES: [number, string, string][] = [[1, "CAIO EXEMPLO", "81980000001"], [2, "Beto Modelo (Lia)", "81980000002"], [3, "Academia Exemplo", "81980000003"], [4, "Nina Exemplo", "81980000004"], [5, "Ivo Exemplo", "81980000005"], [6, "Sem Celular", "8133330006"]];
async function abre(o: any) {
  const ctx = await nav.newContext({ deviceScaleFactor: FOTO ? 2 : 1, permissions: ["clipboard-read", "clipboard-write"], ...o }), p = await ctx.newPage();
  await ctx.addCookies([{ name: cookie.split("=")[0], value: cookie.slice(cookie.indexOf("=") + 1), url: BASE }]); p.on("pageerror", (x: any) => erros.push(String(x)));
  await ctx.route("**/*", async (rt: any) => {
    const q = rt.request(), u = new URL(q.url()); if (u.origin !== BASE) return rt.fulfill({ status: 200, body: "fora", contentType: "text/html" });
    if (u.pathname.startsWith("/painel/")) { const f = resolve(PUB, "." + (u.pathname.endsWith("/") ? u.pathname + "index.html" : u.pathname)); return existsSync(f) ? rt.fulfill({ status: 200, body: readFileSync(f), contentType: f.endsWith(".js") ? "application/javascript" : "text/html" }) : rt.fulfill({ status: 404, body: "" }); }
    const r = await worker.fetch(new Request(q.url(), { method: q.method(), headers: { ...q.headers(), Cookie: cookie }, body: q.postData() ?? undefined }), env);
    await rt.fulfill({ status: r.status, headers: Object.fromEntries(r.headers), body: Buffer.from(await r.arrayBuffer()) });
  });
  return p;
}
const entra = async (p: any) => { await p.goto(BASE + "/painel/#crm"); await p.reload(); await p.waitForFunction(() => (window as any).__painel?.S.cl?.length >= 6 && !(window as any).__painel.S.crmLendo); await p.waitForSelector(".crmtabs"); };
const todos = async (p: any) => { await p.locator("[data-clpromo]:visible").first().click(); await p.click('[data-clpgo="todos"]'); await p.waitForSelector(".fltp"); };
const gravou = async (p: any) => { await p.waitForTimeout(600); await p.evaluate(() => (window as any).__painelReal.espera?.()); await p.evaluate(() => (window as any).__painelReal.conferirMudancas()); };
const foto = async (p: any, n: string) => { if (FOTO) { mkdirSync(FOTO, { recursive: true }); await p.waitForTimeout(3600); if (n.endsWith("1")) await p.locator(".fltp").evaluate((e: any) => e.scrollIntoView({ block: "center" })); await p.waitForTimeout(200); await p.screenshot({ path: `${FOTO}/${n}.png` }); } };
const toca = async (p: any, k: string) => { const [m] = await Promise.all([p.context().waitForEvent("page"), p.click(`[data-fl="${k}"]`)]); await m.waitForLoadState(); const u = m.url(); await m.close(); await p.waitForTimeout(750); return new URL(u); };
const CAIO = "Caio Exemplo"; // o painel já mostra o nome sem as maiúsculas do cadastro
const regs = async () => (await listarCrm(env)).itens as any[];

beforeAll(async () => {
  ({ env, fim } = await ambiente({ SETUP_TOKEN: "codigo-de-instalacao-teste", OLIST_TOKEN: "x", CHAVE_CRIPTO: "c".repeat(40) }));
  const antes = globalThis.fetch; vi.stubGlobal("fetch", async (u: any, i?: any) => (String(u).endsWith("/descricoes.json") ? new Response("{}") : antes(u, i)));
  await importar(env, site, "teste");
  for (const [id, n, f] of NOMES) await env.DB.prepare("INSERT INTO olist_contatos (olist_id, codigo, nome, celular, situacao, detalhe_ok, lido_em) VALUES (?,?,?,?,'A',1,'2026-12-30')").bind(id, "c" + id, n, f).run();
  for (const [id, n] of NOMES) await env.DB.prepare("INSERT INTO olist_pedidos (olist_id, numero, data, nome, valor, situacao, cliente_codigo, itens, itens_ok, lido_em) VALUES (?,?,'2026-11-20',?,9000,'Entregue',?,'[]',1,'2026-12-30')").bind(7000 + id, String(700 + id), n, "c" + id).run(); // quem nunca comprou não entra em "todos" (01/01/2027)
  await api("POST", "/api/admin/instalar", { setup: "codigo-de-instalacao-teste", nome: "Dono", email: "dono@exemplo.com", senha: "Senha-forte-123" }, "");
  const e = await worker.fetch(new Request(BASE + "/api/admin/entrar", { method: "POST", headers: { "Content-Type": "application/json", Origin: BASE }, body: JSON.stringify({ email: "dono@exemplo.com", senha: "Senha-forte-123" }) }), env); cookie = e.headers.get("set-cookie")!.split(";")[0];
  nav = await chromium.launch(); pc = await abre({ viewport: { width: 1366, height: 768 } }); cel = await abre({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true });
}, 90_000);
afterAll(async () => { await nav?.close(); await fim?.(); vi.unstubAllGlobals(); });
beforeEach(async () => { await env.DB.prepare("DELETE FROM crm_registros").run(); await env.DB.prepare("DELETE FROM painel_estado WHERE chave='recompra'").run(); });

describe("arte no servidor", () => {
  it("só com login, só imagem, e volta igual", async () => {
    const foto = "data:image/png;base64," + PNG1.toString("base64"); expect((await api("POST", "/api/admin/envio/arte", { foto }, "")).s).toBe(401);
    for (const x of ["", "texto", "data:text/html;base64,AAAA", "data:image/svg+xml;base64,AAAA", "data:image/jpeg;base64," + "A".repeat(2_050_000)]) expect((await api("POST", "/api/admin/envio/arte", { foto: x })).s).toBe(400);
    const r = await api("POST", "/api/admin/envio/arte", { foto }); expect(r.j.arte).toMatch(/^[0-9a-f]{16}$/); expect((await api("GET", "/api/admin/envio/arte/" + r.j.arte)).j.foto).toBe(foto);
    expect((await api("GET", "/api/admin/envio/arte/" + r.j.arte, undefined, "")).s).toBe(401); expect((await api("GET", "/api/admin/envio/arte/" + "0".repeat(16))).s).toBe(404);
  });
});
describe("nome na mensagem", () => {
  it("arruma maiúsculas, casal, empresa e título; sobrenome com e não vira casal", async () => {
    await entra(pc); const r = await pc.evaluate((L: string[]) => L.map((nome) => (window as any).__painel.FILA.nome({ nome })), ["CAIO EXEMPLO", "nina", "Ivo Exemplo", "Beto Lima (Lia)", "BETO / LIA", "Pedro Lima (Nutri)", "Beto & Lia", "Beto e Lia", "Beto Lima e Lia Souza", "João Costa e Silva", "Academia Exemplo LTDA", "Dra. ANA Lima", "M. Silva", "123", "Contato do site", ""]);
    expect(r).toEqual([["Caio", "Maiúsculas"], ["Nina", "Minúsculas"], ["Ivo", ""], ["Beto", "Casal?", "Beto e Lia"], ["Beto", "Casal?", "Beto e Lia"], ["Pedro", "Casal?", "Pedro e Nutri"], ["Beto e Lia", "Casal"], ["Beto e Lia", "Casal"], ["Beto e Lia", "Casal"], ["João", ""], ["pessoal", "Empresa"], ["Dra. Ana", "Título"], ["", "Conferir"], ["", "Conferir"], ["", "Sem nome"], ["", "Sem nome"]]);
  });
});
describe("no computador", () => {
  it("recado com arte: sem SAIR, não conta no descanso, copia o PNG, continua depois de recarregar, pula, desfaz e termina", async () => {
    const p = pc; await entra(p); await todos(p); expect(await p.textContent("#flPv")).toContain("responda SAIR"); await p.click('[data-k="recado"]');
    await p.fill("#flN", "Feliz Ano Novo"); await p.fill("#flTx", "Oi, {nome}! Feliz Ano Novo 🎉 {cupom}"); expect(await p.textContent("#flPv")).not.toContain("SAIR");
    const arte = FOTO ? readFileSync(FOTO + "/arte.png") : PNG1; await p.setInputFiles("#flArq", { name: "a.png", mimeType: "image/png", buffer: arte }); await p.waitForSelector(".flar img"); expect(await p.inputValue("#flTx")).toContain("{cupom}");
    await p.locator('[data-fl="comeca"]:visible').click(); expect(await p.isVisible(".fltp")).toBe(true); await p.fill("#flTx", "Oi, {nome}! Passando para te desejar um Feliz Ano Novo 🎉 Um abraço de toda a equipe!");
    const nm = await p.innerText(".flg"); for (const x of ["Como Caio recebe", "Vai sair: Beto", "Casal?", "Vai sair: pessoal"]) expect(nm).toContain(x); expect(nm).not.toContain("Sem Celular");
    await p.click('[data-fl="nome"][data-id="2"]'); await p.click('[data-fl="casal"]'); await p.click('[data-fl="nomeok"]'); expect(await p.innerText(".flg")).not.toContain("Casal?");
    await p.click('[data-fl="nome"][data-id="3"]'); await p.fill("#flNm", "turma"); await p.click('[data-fl="nomeok"]'); await p.click('[data-fl="todos"]'); await p.fill("#flQ", "ivo"); await p.click('#flL [data-fl="tira"]'); expect(await p.textContent("#flL")).toContain("Não vai receber"); await p.click(".sheet .btn.p[data-close]");
    await foto(p, "pc-1"); expect(await p.locator('[data-fl="comeca"]:visible').textContent()).toContain("4 clientes"); await p.locator('[data-fl="comeca"]:visible').click(); await p.waitForSelector('a[data-fl="abre"]'); await foto(p, "pc-2"); expect(await p.textContent("#flNome")).toBe(CAIO);
    const u = await toca(p, "abre"); expect(u.host).toBe("api.whatsapp.com"); expect(u.searchParams.get("phone")).toBe("5581980000001"); expect(u.searchParams.get("text")).toBe("Oi, Caio! Passando para te desejar um Feliz Ano Novo 🎉 Um abraço de toda a equipe!");
    expect(await p.evaluate(async () => (await navigator.clipboard.read())[0].types)).toContain("image/png"); await gravou(p); expect(await regs()).toHaveLength(0); await foto(p, "pc-3");
    const u2 = await toca(p, "enviei"); expect(u2.searchParams.get("phone")).toBe("5581980000002"); expect(u2.searchParams.get("text")).toContain("Oi, Beto e Lia!"); await gravou(p);
    expect(await regs()).toMatchObject([{ tipo: "conversa", texto: "Recado: Feliz Ano Novo", cliente: "1" }]);
    await entra(p); expect(await p.textContent(".flfx")).toContain("1 de 4 enviados"); await p.click('[data-fl="segue"]'); await p.waitForSelector('a[data-fl="enviei"]'); expect(await p.textContent("#flNome")).toBe("Enviou para Beto e Lia?"); await p.click('[data-fl="nao"]'); expect(await p.locator(".flwa img").count()).toBe(1);
    await p.click('[data-fl="anterior"]'); expect(await p.innerText(".flsit")).toContain("Enviado hoje"); await p.click('[data-fl="volta1"]'); await p.waitForTimeout(450); await gravou(p); expect(await regs()).toHaveLength(0); expect(await p.textContent("#flNome")).toBe(CAIO);
    await toca(p, "abre"); await toca(p, "enviei"); await p.click('[data-fl="pula"]'); expect(await p.textContent("#flNome")).toBe("Academia Exemplo"); expect(await p.textContent("#flPv")).toContain("Oi, turma!");
    await toca(p, "abre"); await toca(p, "enviei"); expect(await p.textContent('[data-fl="enviei"]')).toContain("terminar"); await p.click('[data-fl="enviei"]'); await p.waitForSelector('[data-fl="conclui"]'); await gravou(p); expect((await regs()).map((x) => x.cliente).sort()).toEqual(["1", "3", "4"]);
    await p.click('[data-fl="pulados"]'); expect(await p.textContent("#flNome")).toBe("Beto Modelo (Lia)"); await p.waitForTimeout(700); await p.click('[data-fl="pula"]'); await p.click('[data-fl="conclui"]'); await gravou(p); expect((await api("GET", "/api/admin/estado")).j.recompra).toEqual({ nomes: { 2: "Beto e Lia", 3: "turma" } });
    await todos(p); expect(await p.textContent("#cpJa")).toBe("0"); expect(erros).toEqual([]); // recado não conta no descanso da promoção
  }, 90_000);
  it("dois aparelhos: quem já recebeu no outro não volta; quem pediu para parar sai da fila", async () => {
    const p = pc; await entra(p); await todos(p); await p.fill("#flN", "Novidade"); await p.fill("#flTx", "Oi, {nome}! Chegou novidade na loja."); await p.locator('[data-fl="comeca"]:visible').click(); await p.waitForSelector('a[data-fl="abre"]'); await gravou(p);
    await entra(cel); await cel.click('[data-fl="segue"]'); await toca(cel, "abre"); await toca(cel, "enviei"); await gravou(cel); expect(await regs()).toMatchObject([{ tipo: "msg", texto: "Promoção: Novidade", cliente: "1" }]);
    await p.evaluate(() => { const S = (window as any).__painel.S; S.cl.find((c: any) => c.id == 2).optout = true; return (window as any).__painelReal.relerCrm(true); }); await p.waitForFunction(() => document.querySelector("#flNome")?.textContent === "Academia Exemplo");
    await p.click('.flh .ic'); await p.locator("[data-clpromo]:visible").first().click(); await p.click('[data-clpgo="todos"]'); expect(await p.textContent(".sheet")).toContain("Você tem um envio parado"); await p.click('[data-fl="novo"]'); expect(await p.textContent("#cpJa")).toBe("1"); expect(erros).toEqual([]);
  }, 90_000);
});
describe("painel fechado no meio e aba velha", () => {
  const comeca = async (p: any, tx = "Oi, {nome}! Chegou novidade na loja.") => { await p.fill("#flN", "Novidade"); await p.fill("#flTx", tx); await p.locator('[data-fl="comeca"]:visible').click(); await p.waitForSelector("#flNome"); await p.waitForTimeout(400); };
  const nome = (p: any) => p.textContent("#flNome"), fila = async () => (await api("GET", "/api/admin/estado")).j.recompra?.fila ?? null;
  it("fechou com a conversa aberta: ao voltar pergunta se enviou, neste aparelho e no outro, e não oferece abrir de novo", async () => {
    await entra(cel); await todos(cel); await comeca(cel); await toca(cel, "abre"); await entra(cel); await cel.click('[data-fl="segue"]'); expect(await nome(cel)).toBe("Enviou para Caio?"); expect(await cel.locator('[data-fl="abre"]').count()).toBe(0);
    await entra(pc); await pc.click('[data-fl="segue"]'); expect(await nome(pc)).toBe("Enviou para Caio?");
    await toca(cel, "enviei"); await gravou(cel); await entra(cel); await cel.click('[data-fl="segue"]'); expect(await nome(cel)).toBe("Enviou para Academia Exemplo?"); expect(await regs()).toHaveLength(1);
    await cel.click('[data-fl="nao"]'); await cel.click('[data-fl="soTx"]'); await cel.waitForFunction(() => document.querySelector("#flNome")?.textContent?.startsWith("Enviou")); await cel.waitForTimeout(300); await entra(cel); await cel.click('[data-fl="segue"]'); expect(await nome(cel)).toBe("Enviou para Academia Exemplo?");
    // fechado antes de a gravação chegar: o aparelho lembra sozinho
    await cel.click('[data-fl="nao"]'); await cel.waitForTimeout(400); await cel.route("**/api/admin/envio/fila", (r: any) => r.abort()); await toca(cel, "abre"); expect((await fila()).ab).toBe(""); await cel.unroute("**/api/admin/envio/fila"); await entra(cel); await cel.click('[data-fl="segue"]'); expect(await nome(cel)).toBe("Enviou para Academia Exemplo?"); expect(erros).toEqual([]);
  }, 60_000);
  it("sem internet no \"Enviei, abrir o próximo\": ao reabrir, pergunta do próximo em vez de oferecer abrir de novo", async () => {
    await entra(cel); await todos(cel); await comeca(cel); await toca(cel, "abre"); await cel.waitForTimeout(300); const ab = (await fila()).ab; expect(ab).toBe("1");
    for (const u of ["**/api/admin/envio/fila", "**/api/admin/crm"]) await cel.route(u, (r: any) => r.request().method() === "PUT" ? r.abort() : r.fallback()); await toca(cel, "enviei"); expect((await fila()).ab).toBe(ab); expect(await regs()).toHaveLength(0);
    await cel.unroute("**/api/admin/envio/fila"); await cel.unroute("**/api/admin/crm"); await entra(cel); await cel.click('[data-fl="segue"]'); expect(await nome(cel)).toBe("Enviou para Academia Exemplo?"); expect(await cel.locator('[data-fl="abre"]').count()).toBe(0); expect(erros).toEqual([]);
  }, 60_000);
  it("aba velha não apaga o envio novo nem ressuscita o encerrado; a releitura troca o que está na tela", async () => {
    await entra(pc); await todos(pc); await comeca(pc); const um = (await fila()).id; await entra(cel); await cel.click('[data-fl="encerra"]'); await cel.click('[data-fl="encerrasim"]'); await cel.waitForTimeout(400); expect(await fila()).toBeNull();
    await pc.click('[data-fl="pula"]'); await pc.waitForSelector(".crmtabs"); expect(await fila()).toBeNull(); // encerrado continua encerrado
    await todos(pc); await comeca(pc); await entra(cel); await cel.locator("[data-clpromo]:visible").first().click(); await cel.click('[data-clpgo="todos"]'); await cel.click('[data-fl="novo"]'); await cel.waitForSelector(".fltp"); await comeca(cel, "Oi, {nome}! Envio dois."); const dois = (await fila()).id; expect(dois).not.toBe(um);
    await pc.click('[data-fl="pula"]'); await pc.waitForFunction(() => document.querySelector("#flPv")?.textContent?.includes("Envio dois")); expect(await fila()).toMatchObject({ id: dois, pul: [] });
    await cel.click('[data-fl="pula"]'); await cel.waitForTimeout(400); await pc.evaluate(() => (window as any).__painelReal.relerCrm(true)); await pc.waitForFunction(() => document.querySelector("#flNome")?.textContent?.startsWith("Academia")); expect(erros).toEqual([]);
  }, 60_000);
  it("sem internet na hora: guarda e grava quando ela volta", async () => {
    await entra(pc); await todos(pc); await comeca(pc); await pc.route("**/api/admin/envio/fila", (r: any) => r.abort()); await pc.click('[data-fl="pula"]'); await pc.waitForTimeout(300); expect((await fila()).pul).toEqual([]); await pc.unroute("**/api/admin/envio/fila"); await pc.waitForTimeout(5600); expect((await fila()).pul).toHaveLength(1);
  }, 60_000);
  it("sair pelo menu no meio do texto não perde o que foi escrito", async () => {
    await entra(pc); await todos(pc); await pc.click('[data-k="recado"]'); await pc.fill("#flTx", "Oi, {nome}! Texto pela metade"); await pc.evaluate(() => { const P = (window as any).__painel; P.go("pedidos"); P.go("crm"); }); await pc.click('[data-fl="escreve"]'); expect(await pc.inputValue("#flTx")).toBe("Oi, {nome}! Texto pela metade");
    await pc.click(".flh .ic"); await todos(pc); expect(await pc.inputValue("#flTx")).toBe("Oi, {nome}! Texto pela metade"); await pc.click(".flh .ic"); await pc.click('[data-fl="descarta"]'); expect(await pc.locator(".flfx").count()).toBe(0); expect(erros).toEqual([]);
  }, 60_000);
  it("o servidor recusa envio com formato errado e pede login", async () => {
    for (const b of [{ de: "x", fila: null }, { de: null, fila: { id: "abc" } }, { de: null, fila: { id: "abcdef12", tipo: "outro", ids: [], pul: [] } }]) expect((await api("PUT", "/api/admin/envio/fila", b)).s).toBe(400);
    expect((await api("PUT", "/api/admin/envio/fila", { de: null, fila: null }, "")).s).toBe(401);
  });
});
describe("voltar e não repetir a mesma mensagem (Fernando, 01/01)", () => { // o cliente 2 pediu para parar num teste acima: aqui são 4
  const nome = (p: any) => p.textContent("#flNome"), põe = (id: string, cl: string, txt: string, em = new Date().toISOString(), tipo = "conversa") => env.DB.prepare("INSERT INTO crm_registros (id,tipo,cliente,fone,nome,texto,por,criado_em,atualizado_em) VALUES (?,?,?,'','',?,'dono@exemplo.com',?,?)").bind(id, tipo, cl, txt, em, em).run();
  const recado = async (p: any, n = "Feliz Ano Novo") => { await p.click('[data-k="recado"]'); await p.fill("#flTx", "Oi, {nome}! Passando para te desejar um Feliz Ano Novo!"); await p.fill("#flN", n); };
  const vai = async (p: any) => { await p.locator('[data-fl="comeca"]:visible').click(); await p.waitForSelector("#flNome"); await p.waitForTimeout(300); };
  it("cliente anterior: volta em quem pulou e em quem marcou por engano; só olhar não muda nada; a lista corrige qualquer um", async () => {
    const p = cel; await entra(p); await todos(p); await recado(p); await vai(p); expect(await p.isDisabled('[data-fl="anterior"]')).toBe(true);
    await p.click('[data-fl="pula"]'); await p.waitForTimeout(750); await toca(p, "abre"); await toca(p, "enviei"); await p.click('[data-fl="nao"]'); const agora = await nome(p); await gravou(p); expect(await regs()).toHaveLength(1); await foto(p, "volta-a");
    await p.click('[data-fl="anterior"]'); expect(await p.innerText(".flsit")).toMatch(/Enviado hoje, \d+h\d\d/); await foto(p, "volta-b"); await p.click('[data-fl="anterior"]'); expect(await nome(p)).toBe(CAIO); expect(await p.innerText(".flsit")).toContain("Pulado"); expect(await p.isDisabled('[data-fl="anterior"]')).toBe(true);
    await p.click('[data-fl="continua"]'); expect(await nome(p)).toBe(agora); await gravou(p); expect(await regs()).toHaveLength(1);
    await p.click('[data-fl="lista"]'); await foto(p, "volta-c"); await p.click('[data-fl="lfil"][data-k="pu"]'); expect(await p.locator("#flEn .flja").count()).toBe(1); await p.click('#flEn [data-fl="volta1"]'); await p.waitForTimeout(450); expect(await p.innerText("#flEn")).toContain("Ninguém aqui"); await p.click('[data-fl="lfil"][data-k="ok"]'); await p.click('#flEn [data-fl="volta1"]'); await p.waitForTimeout(450); await p.click(".sheet .btn.p[data-close]");
    expect(await nome(p)).toBe(CAIO); expect(await p.innerText(".flpr")).toContain("faltam 4"); await gravou(p); expect(await regs()).toHaveLength(0); expect((await api("GET", "/api/admin/estado")).j.recompra.fila.pul).toEqual([]); expect(erros).toEqual([]);
  }, 60_000);
  it("voltou alguém com outra conversa aberta: a aberta continua sendo a da vez e a pergunta não some (botão e lista)", async () => {
    const p = cel; await entra(p); await todos(p); await recado(p); await vai(p); await toca(p, "abre"); await toca(p, "enviei"); const perg = "Enviou para Academia Exemplo?"; expect(await nome(p)).toBe(perg);
    await p.click('[data-fl="anterior"]'); await p.click('[data-fl="volta1"]'); await p.waitForTimeout(450); expect(await nome(p)).toBe(perg); expect(await p.locator('[data-fl="abre"]').count()).toBe(0); await gravou(p); await entra(p); await p.click('[data-fl="segue"]'); expect(await nome(p)).toBe(perg);
    await toca(p, "enviei"); expect(await nome(p)).toBe("Enviou para Caio?"); await gravou(p); expect((await regs()).map((x) => x.cliente)).toEqual(["3"]); // quem voltou vem logo depois
    await toca(p, "enviei"); expect(await nome(p)).toBe("Enviou para Nina?"); await p.click('[data-fl="lista"]'); await p.locator('#flEn [data-fl="volta1"]').first().click(); await p.waitForTimeout(450); await p.click(".sheet .btn.p[data-close]"); expect(await nome(p)).toBe("Enviou para Nina?");
    await p.waitForTimeout(700); await p.click('[data-fl="pula"]'); expect(await nome(p)).toBe(CAIO); await p.waitForTimeout(700); await p.click('[data-fl="pula"]'); expect(await nome(p)).toBe("Ivo Exemplo"); await gravou(p); expect((await regs()).map((x) => x.cliente)).toEqual(["3"]); expect(erros).toEqual([]);
  }, 60_000);
  it("outra lista: quem já recebeu a mesma mensagem fica de fora, pela fila ou pela ficha, e dá para mandar de novo", async () => {
    const velho = new Date(Date.now() - 100 * 864e5).toISOString(), ontem = new Date(Date.now() - 864e5).toISOString();
    await põe("aaaaaaaa-1", "3", "Resposta: Feliz Ano Novo", ontem); await põe("aaaaaaaa-2", "4", "Resposta: Ano Novo Beto e Lia", ontem); await põe("aaaaaaaa-3", "5", "Recado: Feliz Ano Novo", velho); await põe("aaaaaaaa-4", "1", "Resposta: Chave Pix", ontem);
    const p = cel; await entra(p); await todos(p); await recado(p, "Outra coisa"); expect(await p.locator("#cpJa").count()).toBe(0); for (const n of ["Ano Novo 2027", "FELIZ ANO NOVO!", "feliz ano novo 2027"]) { await p.fill("#flN", "x"); expect(await p.locator("#cpJa").count()).toBe(0); await p.fill("#flN", n); expect(await p.innerText("#cpJa")).toBe("2"); } expect(await p.innerText("#cpFal")).toBe("2"); expect(await p.locator('[data-fl="comeca"]:visible').innerText()).toContain("2 clientes");
    await p.fill("#flN", ""); await p.locator('[data-fl="comeca"]:visible').click(); expect(await p.isVisible(".fltp")).toBe(true); await p.fill("#flN", "Feliz Ano Novo"); await vai(p);
    await toca(p, "abre"); await toca(p, "enviei"); await p.click('[data-fl="enviei"]'); await p.waitForSelector('[data-fl="outra"]'); await foto(p, "outra-a"); await gravou(p); expect(await regs()).toHaveLength(6);
    await p.click('[data-fl="outra"]'); await p.waitForSelector('[data-clpgo="todos"]'); expect(await p.innerText(".sheet")).toContain("Feliz Ano Novo para quem?"); expect(await p.innerText('[data-clpgo="todos"]')).toContain("todos já receberam"); await foto(p, "outra-b"); await p.click('[data-clpgo="todos"]'); await p.waitForSelector("#flQm");
    expect(await p.inputValue("#flTx")).toContain("Feliz Ano Novo!"); expect(await p.innerText("#flQm")).toContain("Todos desta lista já receberam"); expect(await p.locator('[data-fl="comeca"]:visible').isDisabled()).toBe(true);
    await p.click("#cpJaL summary"); await p.locator('#cpJaL [data-fl="denovo"][data-id="3"]').click(); expect(await p.innerText("#cpJa")).toBe("3"); await foto(p, "outra-c"); await vai(p); expect(await nome(p)).toBe("Academia Exemplo"); expect(await p.innerText(".flcl small")).toContain("Cliente 1 de 1"); expect(erros).toEqual([]);
  }, 60_000);
  it("promoção com o mesmo nome: soma quem está no descanso com quem já recebeu esta, sem contar duas vezes", async () => {
    const d = (n: number) => new Date(Date.now() - n * 864e5).toISOString(); await põe("aaaaaaaa-1", "1", "Promoção: Whey", d(1), "msg"); await põe("aaaaaaaa-2", "4", "Promoção: Creatina", d(1), "msg"); await põe("aaaaaaaa-3", "3", "Promoção: Whey", d(60), "msg");
    const p = pc; await entra(p); await todos(p); expect(await p.innerText("#cpJa")).toBe("2"); await p.fill("#flN", "Whey"); expect(await p.innerText("#cpJa")).toBe("3"); await p.locator(".sw:has(#cpDesc)").click(); expect(await p.locator('[data-fl="comeca"]:visible').innerText()).toContain("4 clientes"); await vai(p); await p.click('[data-fl="pula"]'); await p.click('[data-fl="anterior"]'); await foto(p, "volta-pc"); expect(erros).toEqual([]);
  }, 60_000);
});
describe("no celular", () => {
  it("o toque abre o aplicativo direto, com a arte copiada, e nada passa da largura da tela", async () => {
    const p = cel; await entra(p); await p.evaluate(() => { const P = (window as any).__painel; P.S.clModo = "todos"; P.S.clF = { pmin: 1 }; P.go("clientes"); }); await p.click("[data-clcamp]"); await p.click('[data-k="recado"]'); await p.fill("#flN", "Feliz Ano Novo"); await p.fill("#flTx", "Oi, {nome}! Passando para te desejar um Feliz Ano Novo! Um abraço de toda a equipe!");
    await p.setInputFiles("#flArq", { name: "a.png", mimeType: "image/png", buffer: FOTO ? readFileSync(FOTO + "/arte.png") : PNG1 }); await p.waitForSelector(".flar img"); const cabe = () => p.evaluate(() => document.documentElement.scrollWidth <= innerWidth && [...document.querySelectorAll(".fl *")].every((e) => e.getBoundingClientRect().right <= innerWidth + 1)); expect(await cabe()).toBe(true); await foto(p, "cel-1");
    await p.locator('[data-fl="comeca"]:visible').click(); await p.waitForSelector('a[data-fl="abre"]'); expect(await cabe()).toBe(true); await foto(p, "cel-2"); const u = await toca(p, "abre"); expect(u.href).toContain("https://wa.me/5581980000001?text="); expect(await p.evaluate(async () => (await navigator.clipboard.read())[0].types)).toContain("image/png");
    expect(await cabe()).toBe(true); await foto(p, "cel-3"); await p.evaluate(() => (window as any).__painel.go("crm")); expect(await p.isVisible(".flfx")).toBe(true); expect(erros).toEqual([]);
  }, 60_000);
});
