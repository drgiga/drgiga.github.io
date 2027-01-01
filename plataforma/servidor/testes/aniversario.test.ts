// Aniversariantes (30/12, Fernando): lista de 7 dias, data na ficha sem o ano, data do clube e o presente (cupom de um cliente só), que nasce desligado. Clientes inventados.
import { describe, it, expect, beforeAll, afterAll, vi } from "vitest";
import { createRequire } from "node:module";
import { readFileSync, existsSync } from "node:fs";
import { resolve } from "node:path";
import { ambiente } from "./ambiente";
import worker from "../src/index";
import { importar } from "../src/catalogo";
import { juntarPromoClube } from "../src/clube";
import { conferirPessoal, criarPresente, lerPresente } from "../src/presente-aniversario";
import { selarCupons } from "../src/selo";
import { validarCupons } from "../src/validar";
import { calcularPedido } from "../src/preco";
import { contexto } from "../src/pedidos";

const { chromium } = createRequire(import.meta.url)("playwright");
const PUB = resolve(__dirname, "../publico"), BASE = "https://painel.teste", site = JSON.parse(readFileSync(resolve(__dirname, "./amostra/dados.json"), "utf8"));
const pronto = existsSync(resolve(PUB, "painel/index.html"));
const local = (n: number) => { const d = new Date(); return new Date(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate() + n)).toISOString().slice(0, 10); };
let env: any, fim: any, nav: any, ctx: any, p: any, cookie = "", equipe = "", nped = 0;
let publicados: any[] = []; const erros: string[] = [], acha = (sku: string) => site.produtos.find((q: any) => q.sku === sku);
async function cliente(id: number, nome: string, dias: number[], nasc: string | null = null) {
  await env.DB.prepare("INSERT INTO olist_contatos (olist_id, codigo, nome, celular, nascimento, situacao, detalhe_ok, lido_em) VALUES (?,?,?,?,?,'A',1,?)").bind(id, "c" + id, nome, "819" + (80000000 + id), nasc, local(0)).run();
  for (const d of dias) await env.DB.prepare("INSERT INTO olist_pedidos (olist_id, numero, data, nome, valor, situacao, cliente_codigo, itens, itens_ok, lido_em) VALUES (?,?,?,?,9000,'Entregue',?,?,1,?)")
    .bind(++nped + 5000, String(nped), local(-d), nome, "c" + id, JSON.stringify([{ sku: "ATL17", nome: acha("ATL17").n, q: 1, v: 9000 }]), local(0)).run();
}
const api = async (m: string, c: string, b?: any, ck = cookie) => { const r = await worker.fetch(new Request(BASE + c, { method: m, headers: { Cookie: ck, Origin: BASE }, ...(b ? { body: JSON.stringify(b) } : {}) }), env); return { s: r.status, j: (await r.json()) as any }; };
const cupons = async () => JSON.parse((await env.DB.prepare("SELECT valor FROM config WHERE chave='cupons'").first()).valor);
const trocar = async (l: any[]) => { publicados = l; await env.DB.prepare("UPDATE config SET valor=? WHERE chave='cupons'").bind(JSON.stringify(validarCupons(l))).run(); };
const criar = (b: any) => criarPresente(env, { cliente: "1", nome: "Márcia Teste", telefone: "(81) 98888-0001", ...b }, "teste", cupons, trocar);

beforeAll(async () => {
  ({ env, fim } = await ambiente({ SETUP_TOKEN: "codigo-de-instalacao-teste", OLIST_TOKEN: "x", CHAVE_CRIPTO: "c".repeat(40) }));
  const antes = globalThis.fetch;
  vi.stubGlobal("fetch", async (u: any, i?: any) => (String(u).endsWith("/descricoes.json") ? new Response("{}") : antes(u, i)));
  acha("ATL17").at = true; acha("ATL17").st = 5; await importar(env, site, "teste");
  await cliente(201, "Faz Hoje", [20, 60], "1990-" + local(0).slice(5)); await cliente(202, "Faz Amanha", [30, 90], "1988-" + local(1).slice(5));
  await cliente(203, "Sem Data", [3]); await cliente(204, "Sem Data Antigo", [400]); await cliente(205, "Do Clube", [10]); await cliente(206, "Passou da Semana", [5], "1980-" + local(7).slice(5));
  await env.DB.prepare("INSERT INTO clube_membros (nome, telefone, cpf, token, codigo, aceite_em, criado_em, nascimento, estado) VALUES ('Do Clube','81980000205','11144477735','tk1','COD01','x','x',?,'ativo')").bind(local(2).slice(5)).run();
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
    if (u.pathname.startsWith("/painel/")) { const f = resolve(PUB, "." + (u.pathname.endsWith("/") ? u.pathname + "index.html" : u.pathname)); return existsSync(f) ? rt.fulfill({ status: 200, body: readFileSync(f), contentType: f.endsWith(".js") ? "application/javascript" : "text/html" }) : rt.fulfill({ status: 404, body: "" }); }
    // publicar vai ao GitHub: aqui só o cupom é criado de verdade no banco
    if (u.pathname === "/api/admin/aniversario/cupom") { try { const r = await criarPresente(env, JSON.parse(q.postData()), "teste", cupons, trocar); return rt.fulfill({ status: 200, body: JSON.stringify(r), contentType: "application/json" }); } catch (x: any) { return rt.fulfill({ status: x.status ?? 500, body: JSON.stringify({ erro: x.message }), contentType: "application/json" }); } }
    const r = await worker.fetch(new Request(q.url(), { method: q.method(), headers: { ...q.headers(), Cookie: cookie }, body: q.postData() ?? undefined }), env);
    await rt.fulfill({ status: r.status, headers: Object.fromEntries(r.headers), body: Buffer.from(await r.arrayBuffer()) });
  });
}, 90_000);
afterAll(async () => { await nav?.close(); await fim?.(); vi.unstubAllGlobals(); });

describe("data do clube", () => {
  it("chega à lista de clientes, com e sem o ano; quem saiu do clube não leva a data", async () => {
    const it = (telefone: string) => ({ telefone, cpf: null }) as any, l = [it("5581980000205"), it("81980000999")];
    await juntarPromoClube(env, { itens: l }); expect(l.map((x) => x.nascClube)).toEqual(["0000-" + local(2).slice(5), undefined]); expect(l[0].clube).toBeUndefined(); // não respondeu a caixinha: a regra das promoções não muda
    await env.DB.prepare("UPDATE clube_membros SET nascimento_ano=1991").run(); const a = it("81980000205"); await juntarPromoClube(env, { itens: [a] }); expect(a.nascClube).toBe("1991-" + local(2).slice(5));
    await env.DB.prepare("UPDATE clube_membros SET estado='saiu'").run(); const b = it("81980000205"); await juntarPromoClube(env, { itens: [b] }); expect(b.nascClube).toBeUndefined();
    await env.DB.prepare("UPDATE clube_membros SET estado='ativo', nascimento_ano=NULL").run();
  });
});

describe("presente", () => {
  it("nasce desligado, não cria cupom e só liga com desconto e prazo", async () => {
    expect(await lerPresente(env)).toEqual({ ativo: false, pct: null, dias: null }); await expect(criar({})).rejects.toThrow(/desligado/);
    expect((await api("POST", "/api/admin/aniversario/cupom", { nome: "A", telefone: "81988880001" })).s).toBe(409);
    for (const b of [{ ativo: true }, { ativo: true, pct: 10 }, { ativo: true, pct: 31, dias: 7 }, { ativo: true, pct: 10, dias: 0 }, { ativo: true, pct: "10", dias: 7 }]) expect((await api("PUT", "/api/admin/aniversario/presente", b)).s, JSON.stringify(b)).toBe(400);
    expect((await api("GET", "/api/admin/aniversario/presente", undefined, "")).s).toBe(401); expect((await lerPresente(env)).ativo).toBe(false);
  });
  it("só o dono muda; quem atende cria até o limite que ele definiu", async () => {
    await env.DB.prepare("INSERT INTO admins (email, nome, senha_hash, papel, ativo, criado_em) SELECT 'ana@exemplo.com','Ana',senha_hash,'completo',1,criado_em FROM admins WHERE email='dono@exemplo.com'").run();
    const e = await worker.fetch(new Request(BASE + "/api/admin/entrar", { method: "POST", headers: { "Content-Type": "application/json", Origin: BASE }, body: JSON.stringify({ email: "ana@exemplo.com", senha: "Senha-forte-123" }) }), env); equipe = e.headers.get("set-cookie")!.split(";")[0];
    expect((await api("PUT", "/api/admin/aniversario/presente", { ativo: true, pct: 10, dias: 7 }, equipe)).s).toBe(403); expect((await api("GET", "/api/admin/aniversario/presente", undefined, equipe)).j).toMatchObject({ ativo: false, dono: false });
    expect((await api("PUT", "/api/admin/aniversario/presente", { ativo: true, pct: 10, dias: 7 })).j).toEqual({ ativo: true, pct: 10, dias: 7, dono: true });
    await expect(criar({ pct: 15 })).rejects.toThrow(/até 10%/); await expect(criar({ dias: 15 })).rejects.toThrow(/até 7 dias/); await expect(criar({ telefone: "" })).rejects.toThrow(/WhatsApp/);
  });
  it("um cupom por cliente, cifrado no site, sem dado do cliente; repetir devolve o mesmo", async () => {
    const antes = await cupons(), c = await criar({}); expect(c).toMatchObject({ pct: 10, repetido: false }); expect(c.codigo).toMatch(/^MARCIA[A-Z2-9]{5}$/);
    expect(publicados.slice(0, -1)).toEqual(antes); expect(publicados.at(-1)).toEqual({ codigo: c.codigo, tipo: "percent", valor: 10, primeira: false, ativo: true, validade: c.validade, limite: 1, pessoal: true });
    const txt = JSON.stringify(await selarCupons(await cupons())); expect(txt).not.toContain(c.codigo); expect(txt).not.toContain("8888"); expect(txt).toContain('"selo"');
    expect(await criar({ telefone: "5581988880001" })).toMatchObject({ codigo: c.codigo, repetido: true }); expect(await cupons()).toHaveLength(antes.length + 1);
  });
  it("no site só vale para o WhatsApp do cliente e uma vez; no pedido pelo WhatsApp a loja é avisada", async () => {
    const c = (await cupons()).at(-1), id = acha("ATL17").id, l = acha("ATL17").v?.find((v: any) => v.st !== 0)?.l;
    const ped = (phone: string) => calcularPedido({ ...site, config: { ...site.config, cupons: [c] } }, { items: [{ productId: id, flavor: l, qty: 1 }], couponCode: c.codigo, delivery: "retirada", paymentMethod: "pix", phone }, contexto(env));
    expect((await ped("81988880001")).discountCents).toBeGreaterThan(0); await expect(ped("81977770001")).rejects.toThrow(/presente de outro cliente/);
    expect(await conferirPessoal(env, c, "81988880001")).toBeNull(); expect(await conferirPessoal(env, c, "81977770001")).toMatch(/outro cliente/); expect(await conferirPessoal(env, { codigo: "PRIMEIRA10" }, "1")).toBeNull();
    const cl = await env.DB.prepare("INSERT INTO clientes (telefone, nome, criado_em) VALUES ('81988880001','Marcia','x') RETURNING id").first();
    await env.DB.prepare("INSERT INTO pedidos (id, numero, cliente_id, situacao, pagamento_forma, entrega, subtotal, desconto, cupom, desconto_pix, frete, total, criado_em, atualizado_em) VALUES ('DG9001',9001,?,'separando','pix','retirada',1000,100,?,0,0,900,'x','x')").bind(cl.id, c.codigo).run();
    expect(await conferirPessoal(env, c, "81988880001")).toMatch(/já foi usado no pedido nº 9001/);
    await env.DB.prepare("INSERT INTO cupom_usos (cupom, pedido_id, telefone, em) VALUES (?,'DG9001','81988880001','x')").bind(c.codigo).run();
    await expect(ped("81988880001")).rejects.toThrow(/limite de usos/); await expect(criar({})).rejects.toThrow(/já usou/);
  });
  it("dois clientes ao mesmo tempo, com publicação lenta: os dois cupons valem; o mesmo cliente duas vezes ganha um só", async () => {
    const lento = async (l: any[]) => { await new Promise((ok) => setTimeout(ok, 400)); await trocar(l); }, faz = (telefone: string) => criarPresente(env, { nome: "Bia", telefone }, "teste", cupons, lento);
    const [a, b, c] = await Promise.all([faz("81988880011"), faz("81988880012"), faz("81988880011")]), n = (await cupons()).map((x: any) => x.codigo);
    expect(a.codigo).not.toBe(b.codigo); expect(n).toEqual(expect.arrayContaining([a.codigo, b.codigo])); expect(c.codigo).toBe(a.codigo); expect([a, c].filter((x) => x.repetido)).toHaveLength(1);
    // outra tela regravou a lista por cima: avisa em vez de devolver um código que não vale
    await expect(criarPresente(env, { nome: "Lia", telefone: "81988880013" }, "teste", cupons, async () => {})).rejects.toThrow(/não entrou/); expect(await env.DB.prepare("SELECT 1 FROM cupons_pessoais WHERE fone8='88880013'").first()).toBeNull();
  });
  it("a conta é de 300 dias, não de ano do calendário", async () => {
    const x = await criar({ nome: "Eva", telefone: "81988880014" }), ha = (d: number) => env.DB.prepare("UPDATE cupons_pessoais SET criado_em=?, validade='2026-01-08' WHERE codigo=?").bind(new Date(Date.now() - d * 864e5).toISOString(), x.codigo).run();
    await ha(299); await expect(criar({ nome: "Eva", telefone: "81988880014" })).rejects.toThrow(/venceu/); await ha(301); expect((await criar({ nome: "Eva", telefone: "81988880014" })).repetido).toBe(false);
  });
  it("não publicou: nada fica pela metade; vencido sai da lista no próximo", async () => {
    const n = (await cupons()).length, falha = criarPresente(env, { nome: "Zé", telefone: "81988880002" }, "teste", cupons, async () => { throw new Error("site fora"); }); await expect(falha).rejects.toThrow("site fora");
    expect(await env.DB.prepare("SELECT 1 FROM cupons_pessoais WHERE fone8='88880002'").first()).toBeNull();
    const l = await cupons(); l.find((x: any) => x.pessoal).validade = "2026-01-01"; await trocar(l); const c = await criar({ nome: "Zé", telefone: "81988880002" }); expect((await cupons()).length).toBe(n); expect(c.codigo).toMatch(/^ZE/);
    await env.DB.prepare("DELETE FROM pedidos WHERE id='DG9001'").run(); await env.DB.prepare("DELETE FROM clientes WHERE telefone='81988880001'").run();
  });
});

describe.skipIf(!pronto)("painel", () => {
  const abrir = async () => { await p.goto("about:blank"); await p.goto(BASE + "/painel/#clientes"); await p.waitForFunction(() => (window as any).__painel?.S?.cl?.some((c: any) => c.nome === "Faz Hoje") && !document.body.classList.contains("rl-abrindo"), null, { timeout: 20_000 }); };
  const txt = () => p.locator("#main").innerText(), folha = () => p.locator("#layer .sheet").innerText();
  it("7 dias, este mês e sem data", async () => {
    await env.DB.prepare("DELETE FROM estado_sync WHERE chave='aniversario:presente'").run();
    await abrir(); await p.click('[data-clitab="grupos"]'); expect(await p.locator('[data-clmodo="aniv"] em').innerText()).toBe("3"); await p.click('[data-clmodo="aniv"]'); let t = await txt();
    expect(t).toContain("7 dias · 3"); expect(t).toMatch(/Comprou 2 vezes, a última há (19|20) dias/); expect(t).toContain("Amanhã · comprou 2 vezes"); expect(t).toContain("Do Clube"); expect(t).not.toContain("Passou da Semana");
    expect(t).toContain("1 cliente comprou há pouco e está sem a data"); expect(await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
    await p.click('.anf'); t = await txt(); expect(t).toContain("Sem Data"); expect(t).not.toContain("Sem Data Antigo"); expect(decodeURIComponent(await p.locator('#main .anr a').getAttribute("href"))).toContain("Que dia é o seu aniversário?");
    await p.click('[data-nivseg="mes"]'); expect(await txt()).toContain("Faz Hoje"); expect(await p.locator("#clQ").count()).toBe(1);
  }, 60_000);
  it("anota sem o ano, confere o dia e continua lá depois de recarregar; a ficha não inventa ano", async () => {
    await p.click('[data-nivseg="sem"]'); await p.click("[data-nivnota]"); await p.selectOption("#nivD", "31"); await p.selectOption("#nivM", "04"); await p.click("[data-nivsalva]"); expect(await p.locator("#nivD.err").count()).toBe(1);
    await p.selectOption("#nivD", "29"); await p.selectOption("#nivM", "02"); await p.click("[data-nivsalva]"); await p.waitForFunction(() => !document.querySelector("#layer .sheet"));
    expect(await txt()).toContain("Todo mundo que comprou há pouco");
    await p.waitForTimeout(1500); await abrir(); expect(await p.evaluate(() => (window as any).__painel.S.cl.find((c: any) => c.nome === "Sem Data").nasc)).toBe("0000-02-29");
    const id = await p.evaluate(() => (window as any).__painel.S.cl.find((c: any) => c.nome === "Sem Data").id); await p.click('[data-clitab=""]'); await p.click(`[data-clv="${id}"]`); await p.click('#layer [data-crmaba$="|dados"]');
    expect(await p.locator("#nivD").inputValue()).toBe("29"); expect(await folha()).not.toContain("0000"); await p.selectOption("#nivD", ""); await p.selectOption("#nivM", ""); await p.click("[data-nivsalva]"); expect(await p.locator("#nivD").inputValue()).toBe("");
    await p.evaluate(() => (window as any).__painel.closeSheet(true)); await p.waitForTimeout(1200);
  }, 60_000);
  it("parabéns com o presente desligado: mensagem simples, vira registro e some do botão", async () => {
    await abrir(); await p.click('[data-clitab="grupos"]'); await p.click('[data-clmodo="aniv"]'); await p.click("[data-nivpar]"); await p.waitForSelector("#layer [data-nivcfg]"); let t = await folha(); expect(t).toContain("que faz aniversário hoje"); expect(t).toContain("Desligado"); expect(t).not.toContain("cupom *"); expect(t).not.toContain("% de desconto");
    expect(decodeURIComponent(await p.locator("[data-nivabre]").getAttribute("href"))).toContain("feliz aniversário");
    await p.evaluate(() => document.querySelector("[data-nivabre]")!.addEventListener("click", (e) => e.preventDefault())); await p.click("[data-nivabre]"); await p.waitForFunction(() => !document.querySelector("#layer .sheet")); expect(await txt()).toContain("Parabéns enviado");
    await expect.poll(async () => (await env.DB.prepare("SELECT COUNT(*) AS n FROM crm_registros WHERE texto='Aniversário' AND tipo='msg'").first()).n).toBe(1);
  }, 60_000);
  it("o dono liga em Ajustar o CRM; com presente, cria o cupom antes de mandar", async () => {
    await env.DB.prepare("DELETE FROM crm_registros").run(); await env.DB.prepare("DELETE FROM cupons_pessoais").run(); await abrir(); await p.click('[data-clitab="grupos"]'); await p.click('[data-clmodo="aniv"]'); await p.click("[data-nivpar]"); await p.click("#layer [data-nivcfg]");
    await p.locator("#nivA").check({ force: true }); await p.click("[data-nivcfgok]"); expect(await p.locator("#nivP.err").count()).toBe(1); await p.selectOption("#nivP", "10"); await p.selectOption("#nivV", "7"); await p.click("[data-nivcfgok]");
    await p.waitForSelector("[data-nivcria]"); expect(await p.locator("[data-nivabre]").count()).toBe(0); expect(await p.locator("[data-nivpct] option").allInnerTexts()).toEqual(["5%", "10%"]);
    await p.selectOption("[data-nivpct]", "5"); await p.click("[data-nivcria]"); await p.waitForSelector("[data-nivabre]"); const h = decodeURIComponent(await p.locator("[data-nivabre]").getAttribute("href")), c = (await cupons()).at(-1);
    expect(c).toMatchObject({ valor: 5, pessoal: true, limite: 1 }); expect(h).toContain(`5% de desconto com o cupom *${c.codigo}*`); expect(await folha()).toContain(c.codigo);
    await p.click("#layer [data-close]"); await abrir(); expect(await p.evaluate((k: string) => (window as any).__painel.S.cupons.some((x: any) => x.c === k), c.codigo)).toBe(false); // não polui a tela de Cupons
    expect(erros).toEqual([]);
  }, 60_000);
});
