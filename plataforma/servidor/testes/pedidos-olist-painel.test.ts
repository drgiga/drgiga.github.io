// Configurar > Pedidos do site no Olist, no navegador, com o servidor de verdade no banco local e o Olist simulado. Rode antes: ./montar-painel.sh
import { describe, it, expect, beforeAll, afterAll, vi } from "vitest";
import { createRequire } from "node:module";
import { readFileSync, existsSync } from "node:fs";
import { resolve, join } from "node:path";
import { ambiente } from "./ambiente";
import { cifrar } from "../src/olist";
import { importar } from "../src/catalogo";
import { criarPedidoTeste } from "../src/pedido-teste";
import { enviarPedidosOlist } from "../src/olist-envio";
import { aprovarVendasOlist } from "../src/olist-aprovar";
import worker from "../src/index";

const PUB = resolve(__dirname, "../publico"), BASE = "https://painel.teste", FOTOS = process.env.FOTOS, J = { "Content-Type": "application/json" };
let env: any, fim: any, cookie = "", escritas: string[] = [], n = 0;
const chamar = async (m: string, c: string, b?: any, ck = cookie) => { const r = await worker.fetch(new Request(BASE + "/api/admin/" + c, { method: m, headers: { ...J, Cookie: ck }, body: b ? JSON.stringify(b) : undefined }), env); return { s: r.status, ...(await r.json() as any) }; };
const envio = (id: string) => env.DB.prepare("SELECT * FROM olist_envios WHERE pedido_id=?").bind(id).first();
const minuto = async () => { await env.DB.prepare("UPDATE olist_envios SET proxima_em='2000-01-01' WHERE estado<>'conferido'").run(); return enviarPedidosOlist(env); };
const contatos: any[] = [{ id: 11, nome: "Carlos Antigo", celular: "(81) 98000-0001", situacao: "B" }], vendas: any[] = [];
async function pedido(nome: string, fone: string) {
  const p = await criarPedidoTeste(env, "dono"), c = await env.DB.prepare("INSERT INTO clientes (nome, telefone, criado_em) VALUES (?,?,'x') RETURNING id").bind(nome, fone).first();
  await env.DB.prepare("UPDATE pedidos SET teste=0, situacao='separando', nome_pedido=?, cliente_id=? WHERE id=?").bind(nome, c.id, p.id).run();
  for (const i of (await env.DB.prepare("SELECT produto_id FROM pedido_itens WHERE pedido_id=?").bind(p.id).all()).results as any[]) {
    const sku = (await env.DB.prepare("SELECT sku FROM produtos WHERE id=?").bind(i.produto_id).first()).sku;
    await env.DB.prepare("INSERT INTO olist_itens (olist_id, codigo, tipo, saldo, reservado, saldo_em, lido_em) SELECT ?,?,'N',9,0,'x','x' WHERE NOT EXISTS (SELECT 1 FROM olist_itens WHERE codigo=?)").bind(5000 + ++n, sku, sku).run();
    await env.DB.prepare("UPDATE pedido_itens SET variacao=NULL WHERE pedido_id=?").bind(p.id).run();
  }
  return p;
}
let aprovarFechado = false; const aprovou: number[] = [];
const pagar = async (id: string) => chamar("POST", "recebimentos", { pedidoId: id, valor: (await env.DB.prepare("SELECT total FROM pedidos WHERE id=?").bind(id).first()).total, forma: "Pix" })
let depositosFechado = "", estoqueFechado = false, olistFora = false;
beforeAll(async () => {
  ({ env, fim } = await ambiente({ SETUP_TOKEN: "codigo-de-instalacao-teste", CHAVE_CRIPTO: "k".repeat(48), OLIST_CLIENT_ID: "x", OLIST_CLIENT_SECRET: "y" }));
  await importar(env, JSON.parse(readFileSync(resolve(__dirname, "./amostra/dados.json"), "utf8")), "teste");
  await env.KV.put("olist3:teste", await cifrar(env, JSON.stringify({ access: "a", refresh: "r", expira: Date.now() + 3_600_000 })));
  await worker.fetch(new Request(BASE + "/api/admin/instalar", { method: "POST", headers: J, body: JSON.stringify({ setup: "codigo-de-instalacao-teste", nome: "Dono", email: "d@exemplo.com", senha: "Senha-forte-123" }) }), env);
  cookie = (await worker.fetch(new Request(BASE + "/api/admin/entrar", { method: "POST", headers: J, body: JSON.stringify({ email: "d@exemplo.com", senha: "Senha-forte-123" }) }), env)).headers.get("Set-Cookie")!.split(";")[0];
  const d = (v: any) => String(v ?? "").replace(/\D/g, "");
  vi.stubGlobal("fetch", async (url: any, init?: any) => {
    const u = new URL(String(url)), m = init?.method ?? "GET", c = u.pathname.replace("/public-api/v3", ""), id = Number(c.match(/\/(\d+)$/)?.[1]);
    if (u.hostname !== "api.tiny.com.br") return new Response("{}", { status: 404 });
    if (olistFora) return new Response("{}", { status: 403 });
    if (m === "POST" && /^\/contas-receber\/\d+\/baixar$/.test(c)) { vendas.find((x) => x.id === Number(c.split("/")[2])).recebida = true; return new Response(null, { status: 204 }); }
    if (m === "POST") {
      const b = JSON.parse(init.body); escritas.push(c);
      if (c === "/contatos") { const x = { id: 100 + contatos.length, ...b }; contatos.push(x); return Response.json({ id: x.id }); }
      const v = { id: 9000 + vendas.length, numeroPedido: String(8000 + vendas.length), situacao: 0, ecommerce: b.ecommerce, itens: b.itens, vendedor: b.vendedor, cliente: { id: b.idContato }, valorTotalPedido: b.itens.reduce((s: number, i: any) => s + i.quantidade * i.valorUnitario, 0) - b.valorDesconto + b.valorFrete };
      vendas.push(v); return Response.json({ id: v.id, numeroPedido: v.numeroPedido });
    }
    if (m === "PUT" && /^\/pedidos\/\d+\/situacao$/.test(c)) { const v = vendas.find((x) => x.id === Number(c.split("/")[2])); aprovou.push(v.id); if (aprovarFechado) return Response.json({ mensagem: "x", detalhes: [{ campo: "situacao", mensagem: "Venda sem permissão de aprovação" }] }, { status: 400 }); v.situacao = 3; return new Response(null, { status: 204 }); }
    if (c === "/contas-receber") { const v = vendas.find((x) => x.id === Number(u.searchParams.get("idVenda"))); return Response.json({ itens: v?.situacao === 3 ? [{ id: v.id, situacao: v.recebida ? "pago" : "aberto", valor: v.valorTotalPedido, cliente: v.cliente }] : [] }); }
    if (m !== "GET") { escritas.push(c); return new Response("{}", { status: 400 }); }
    if (c === "/vendedores") return Response.json({ itens: [{ id: 1, situacao: "A", contato: { nome: "FERNANDO" } }, { id: 2, situacao: "B", contato: { nome: "SITE DR GIGA" } }] });
    if (c === "/depositos" && depositosFechado) return depositosFechado === "recusa" ? Response.json({ mensagem: "sem permissão" }, { status: 403 }) : Response.json({ itens: depositosFechado === "sem-nome" ? [{ id: 3 }] : [] });
    if (/^\/estoque\/\d+$/.test(c)) return estoqueFechado || id === 90001 ? Response.json({ mensagem: "não achei" }, { status: 404 }) : Response.json({ id, saldo: 9, depositos: id === 90002 ? [{ id: 3, nome: "Geral (LOJA)", saldo: 9 }] : [{ id: 3, nome: "Geral (LOJA)", saldo: 4 }, { id: 4, nome: "Depósito (Estoque)", saldo: 5 }] });
    if (c === "/depositos") return Response.json({ itens: [{ id: 3, nome: "Geral (LOJA)" }, { id: 4, nome: "Depósito (Estoque)" }] });
    if (c === "/formas-recebimento") return Response.json({ itens: [{ id: 5, nome: "Dinheiro" }, { id: 6, nome: "Pix" }, { id: 7, nome: "Cartão de crédito" }] });
    if (/^\/contatos\/\d+$/.test(c)) { const x = contatos.find((y) => y.id === id); return x ? Response.json(x) : new Response("{}", { status: 404 }); }
    if (c === "/contatos") return Response.json({ itens: contatos.filter((x) => (!u.searchParams.get("celular") || d(x.celular) === d(u.searchParams.get("celular"))) && !u.searchParams.get("email") && !u.searchParams.get("cpfCnpj")) });
    if (/^\/pedidos\/\d+$/.test(c)) return Response.json(vendas.find((v) => v.id === id));
    if (c === "/pedidos") return Response.json({ itens: vendas.filter((v) => v.ecommerce.numeroPedidoEcommerce === u.searchParams.get("numeroPedidoEcommerce")) });
    return Response.json({ itens: [] });
  });
}, 60_000);
afterAll(async () => { vi.unstubAllGlobals(); await fim?.(); });

describe("rotas", () => {
  it("sem a liberação do servidor, nada existe; ligado, só o dono muda", async () => {
    expect(await chamar("GET", "pedidos-olist")).toEqual({ s: 200, existe: false }); expect((await chamar("PUT", "pedidos-olist", { modo: "teste" })).s).toBe(409); expect((await chamar("POST", "pedidos/DG1/envio-olist", { acao: "tentar" })).s).toBe(409);
    env.PEDIDOS_OLIST = "ligado"; expect(await chamar("GET", "pedidos-olist")).toMatchObject({ existe: true, modo: "desligado", vendedor: null });
    expect(await chamar("PUT", "pedidos-olist", { modo: "teste" })).toMatchObject({ s: 409, erro: expect.stringMatching(/vendedor/) }); expect((await chamar("GET", "pedidos-olist", undefined, "x=1")).s).toBe(401);
    expect(escritas).toEqual([]);
  });
});
// 29/12: na loja a lista de depósitos veio vazia, e sem depósito não dava para pôr em teste
describe("depósitos quando a lista do Olist não vem", () => {
  const DOIS = [{ id: 3, nome: "Geral (LOJA)" }, { id: 4, nome: "Depósito (Estoque)" }];
  beforeAll(async () => { for (const [id, tipo, saldo] of [[90000, "P", 999], [90001, "N", 900], [90002, "V", 800], [90003, "N", 700]]) await env.DB.prepare("INSERT INTO olist_itens (olist_id, codigo, tipo, saldo, reservado, saldo_em, lido_em) VALUES (?,?,?,?,0,'x','x')").bind(id, "D" + id, tipo, saldo).run(); });
  afterAll(async () => { depositosFechado = ""; estoqueFechado = false; await env.DB.prepare("DELETE FROM olist_itens WHERE olist_id>=90000").run(); });
  for (const jeito of ["recusa", "vazia", "sem-nome"]) it(`${jeito}: usa os depósitos que o estoque dos produtos cita`, async () => {
    depositosFechado = jeito; const o = await chamar("GET", "pedidos-olist/opcoes");
    expect(o.depositos).toEqual(DOIS); expect(o.palpite.deposito).toBe(3); expect(o.falhaDepositos).toBe(null);
  });
  it("nem assim: a tela recebe o motivo, e nada foi gravado no Olist", async () => {
    estoqueFechado = true; depositosFechado = "recusa"; expect((await chamar("GET", "pedidos-olist/opcoes"))).toMatchObject({ depositos: [], falhaDepositos: expect.stringMatching(/403/) });
    depositosFechado = "sem-nome"; expect((await chamar("GET", "pedidos-olist/opcoes"))).toMatchObject({ depositos: [], falhaDepositos: "a lista veio vazia" }); depositosFechado = "vazia"; expect((await chamar("GET", "pedidos-olist/opcoes"))).toMatchObject({ depositos: [], falhaDepositos: "a lista veio vazia" }); expect(escritas).toEqual([]);
  });
});
// 29/12, Fernando: "tem que ir quase instantâneo pro Olist"
describe("logo no Separar", () => {
  const separar = async (id: string, situacao = "separando") => { const espera: Promise<unknown>[] = []; const r = await worker.fetch(new Request(`${BASE}/api/admin/pedidos/${id}/situacao`, { method: "POST", headers: { ...J, Cookie: cookie }, body: JSON.stringify({ para: situacao }) }), env, { waitUntil: (p: Promise<unknown>) => { espera.push(p); } } as any); return { r, espera }; };
  const modo = (m: string) => env.DB.prepare("INSERT INTO estado_sync (chave, valor, em) VALUES ('olist:pedidos',?,'x') ON CONFLICT(chave) DO UPDATE SET valor=excluded.valor").bind(JSON.stringify({ modo: m, desde: "2026-01-01T00:00:00.000Z", vendedor: 2, deposito: 3, formas: { pix: 6, cartao: 7, dinheiro: 5 } })).run();
  const novo = async (nome: string, fone: string) => { const p = await pedido(nome, fone); await env.DB.prepare("UPDATE pedidos SET situacao='novo' WHERE id=?").bind(p.id).run(); return p; };
  afterAll(async () => { olistFora = false; await env.DB.prepare("DELETE FROM estado_sync WHERE chave='olist:pedidos'").run(); await env.DB.prepare("DELETE FROM olist_envios").run(); await env.DB.prepare("DELETE FROM olist_aprovacoes").run(); aprovou.splice(0); escritas = []; contatos.splice(1); vendas.splice(0); });
  it("a venda sai sem esperar o minuto, uma vez só mesmo com a fila rodando junto", async () => {
    await modo("teste"); const p = await novo("TESTE Logo", "81970000001"), n = vendas.length, { r, espera } = await separar(p.id);
    expect(r.status).toBe(200); await Promise.all([...espera, enviarPedidosOlist(env), enviarPedidosOlist(env)]); await minuto();
    expect(vendas.length).toBe(n + 1); expect(await envio(p.id)).toMatchObject({ estado: "conferido" });
  });
  it("registrar o pagamento no painel aprova a venda sem esperar o minuto", async () => {
    const v = JSON.parse((await env.DB.prepare("SELECT valor FROM estado_sync WHERE chave='olist:pedidos'").first()).valor); expect(v.modo).toBe("teste"); const e = await env.DB.prepare("SELECT pedido_id FROM olist_envios WHERE estado='conferido'").first(), total = (await env.DB.prepare("SELECT total FROM pedidos WHERE id=?").bind(e.pedido_id).first()).total, espera: Promise<unknown>[] = [];
    const r = await worker.fetch(new Request(`${BASE}/api/admin/recebimentos`, { method: "POST", headers: { ...J, Cookie: cookie }, body: JSON.stringify({ pedidoId: e.pedido_id, valor: total, forma: "Dinheiro" }) }), env, { waitUntil: (p: Promise<unknown>) => { espera.push(p); } } as any); expect(r.status).toBe(200); await Promise.all(espera);
    expect(aprovou.length).toBe(1); expect((await env.DB.prepare("SELECT estado FROM olist_aprovacoes WHERE pedido_id=?").bind(e.pedido_id).first()).estado).toBe("feito"); expect((await chamar("POST", `pedidos/${e.pedido_id}/aprovacao-olist`, { acao: "tentar" })).s).toBe(409);
  });
  it("Olist fora do ar: o Separar dá certo do mesmo jeito, e a fila manda depois", async () => {
    olistFora = true; const p = await novo("TESTE Fora", "81970000002"), n = vendas.length, { r, espera } = await separar(p.id); expect(r.status).toBe(200); await Promise.all(espera);
    expect((await env.DB.prepare("SELECT situacao FROM pedidos WHERE id=?").bind(p.id).first()).situacao).toBe("separando"); expect(vendas.length).toBe(n);
    olistFora = false; await minuto(); expect(vendas.length).toBe(n + 1);
  });
  it("em teste, cliente de verdade não vai; desligado, ninguém vai", async () => {
    const n = vendas.length, a = await novo("Maria Real", "81970000003"); await Promise.all((await separar(a.id)).espera); expect(await envio(a.id)).toBeNull();
    await modo("desligado"); const b = await novo("TESTE Desligado", "81970000004"); await Promise.all((await separar(b.id)).espera); expect(await envio(b.id)).toBeNull(); expect(vendas.length).toBe(n);
  });
});
describe.skipIf(!existsSync(resolve(PUB, "painel/index.html")))("na tela", () => {
  it("abre na hora, com as listas do Olist chegando depois, e o motivo comprido cabe na linha (iPhone, 29/12)", async () => {
    const a = await pedido("TESTE Comprido", "81960000001"); await env.DB.prepare("INSERT INTO olist_envios (pedido_id, ref, estado, erro, proxima_em, criado_em) VALUES (?,?,'fila',?,'2099-01-01','2099-01-01')").bind(a.id, a.id, 'Olist POST /pedidos → 400: Ocorreram erros de validação [{"campo":"pagamento.formaRecebimento.identificador.comprido","mensagem":"Não permite"}]').run();
    const { chromium } = createRequire(import.meta.url)("playwright"), nav = await chromium.launch();
    try {
      const p = await (await nav.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: FOTOS ? 2 : 1 })).newPage(); p.setDefaultTimeout(10000); let soltar = () => {}; const presa = new Promise<void>((ok) => { soltar = ok; }); let leituras = 0;
      await p.route("**/*", async (rt: any) => {
        const q = rt.request(), u = new URL(q.url()); if (u.origin !== BASE) return rt.fulfill({ status: 404, body: "" });
        if (u.pathname.startsWith("/painel/")) { const f = resolve(PUB, "." + (u.pathname.endsWith("/") ? u.pathname + "index.html" : u.pathname)); return existsSync(f) ? rt.fulfill({ body: readFileSync(f), contentType: f.endsWith(".js") ? "application/javascript" : f.endsWith(".html") ? "text/html; charset=utf-8" : "application/octet-stream" }) : rt.fulfill({ status: 404, body: "" }); }
        if (u.pathname.endsWith("/pedidos-olist/opcoes")) { leituras++; await presa; }
        const s = await worker.fetch(new Request(q.url(), { method: q.method(), headers: { ...q.headers(), Cookie: cookie }, body: q.postData() ?? undefined }), env); return rt.fulfill({ status: s.status, body: Buffer.from(await s.arrayBuffer()), contentType: s.headers.get("Content-Type") ?? "application/json" });
      });
      await p.goto(BASE + "/painel/#mais"); await p.click("div[data-enabrir]"); await p.waitForSelector("text=Buscando as opções no Olist"); await p.waitForSelector("text=TESTE Comprido"); expect(await p.$$("[data-encampo]")).toEqual([]);
      const dentro = await p.evaluate(() => { const r = [...document.querySelectorAll(".sbody .r")].find((x) => x.textContent!.includes("TESTE Comprido"))!, s = r.querySelector("small")!, b = r.querySelector(".bd")!.getBoundingClientRect(), g = document.createRange(); g.selectNodeContents(s); const t = [...g.getClientRects()]; return { largura: Math.max(...t.map((x) => x.right)) <= innerWidth, coberto: t.some((x) => x.right > b.left + 1 && x.left < b.right && x.bottom > b.top && x.top < b.bottom) }; });
      expect(dentro).toEqual({ largura: true, coberto: false }); if (FOTOS) await p.screenshot({ path: join(FOTOS, "e0-na-hora.png") });
      soltar(); await p.waitForSelector("[data-encampo]"); await p.click("[data-close]"); await p.click("div[data-enabrir]"); await p.waitForSelector("[data-encampo]"); expect(leituras).toBe(1);
    } finally { await nav.close(); await env.DB.prepare("DELETE FROM olist_envios WHERE pedido_id=?").bind(a.id).run(); await env.DB.prepare("UPDATE pedidos SET situacao='cancelado' WHERE id=?").bind(a.id).run(); }
  }, 60_000);
  it("configura, põe em teste, escolhe o cliente em dúvida e libera o ligado", async () => {
    const { chromium } = createRequire(import.meta.url)("playwright"), nav = await chromium.launch();
    try {
      const p = await (await nav.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: FOTOS ? 2 : 1 })).newPage(), erros: string[] = [], perg: string[] = [];
      p.setDefaultTimeout(10000); p.on("pageerror", (e: any) => erros.push(String(e))); p.on("dialog", (d: any) => { perg.push(d.message()); d.accept(); });
      await p.route("**/*", async (rt: any) => {
        const q = rt.request(), u = new URL(q.url()); if (u.origin !== BASE) return rt.fulfill({ status: 404, body: "" });
        if (u.pathname.startsWith("/painel/")) { const f = resolve(PUB, "." + (u.pathname.endsWith("/") ? u.pathname + "index.html" : u.pathname)); return existsSync(f) ? rt.fulfill({ body: readFileSync(f), contentType: f.endsWith(".js") ? "application/javascript" : f.endsWith(".html") ? "text/html; charset=utf-8" : "application/octet-stream" }) : rt.fulfill({ status: 404, body: "" }); }
        const s = await worker.fetch(new Request(q.url(), { method: q.method(), headers: { ...q.headers(), Cookie: cookie }, body: q.postData() ?? undefined }), env);
        await rt.fulfill({ status: s.status, headers: Object.fromEntries(s.headers), body: Buffer.from(await s.arrayBuffer()) });
      });
      const foto = async (k: string) => { if (FOTOS) { await p.waitForTimeout(700); await p.screenshot({ path: join(FOTOS, k + ".png") }); } };
      await p.goto(BASE + "/painel/#mais"); await p.click("div[data-enabrir]"); await p.waitForSelector("[data-encampo]");
      expect(await p.$$eval("[data-encampo]", (l: any[]) => l.map((x) => x.selectedOptions[0].textContent))).toEqual(["SITE DR GIGA", "Geral (LOJA)", "Pix", "Cartão de crédito", "Dinheiro"]); await foto("e1-configurar");
      await p.click('[data-enmodo="teste"]'); await p.waitForSelector('[data-enmodo="teste"][aria-pressed="true"]');
      const a = await pedido("TESTE Novo", "81980000009"); await minuto(); expect(await envio(a.id)).toMatchObject({ estado: "conferido", contato_criado: 1 }); expect(escritas).toEqual(["/contatos", "/pedidos"]);
      await p.click("[data-close]"); await p.click("div[data-enabrir]"); await p.waitForSelector("text=Falta um teste de venda paga"); await p.click('[data-enmodo="ligado"]'); await p.waitForSelector("text=Faça primeiro um teste de venda paga"); expect(aprovou).toEqual([]);
      expect((await pagar(a.id)).s).toBe(200); await aprovarVendasOlist(env); expect(aprovou.length).toBe(1); await p.click("[data-close]"); await p.click("div[data-enabrir]"); await p.waitForSelector("text=No Olist: aprovada e recebida"); await p.waitForSelector("text=O teste já foi feito"); await p.click('[data-enmodo="ligado"]'); await p.waitForSelector('[data-enmodo="ligado"][aria-pressed="true"]'); expect(perg[1]).toMatch(/venda de verdade/); await p.evaluate(() => { document.querySelector("[data-enaprovar]")!.scrollIntoView({ block: "center" }); }); await foto("e5-aprovar"); expect(await p.$eval("[data-enaprovar]", (x: any) => x.value)).toBe("pago");
      const b = await pedido("Beatriz Nova", "81980000001"); await minuto(); expect(await envio(b.id)).toMatchObject({ estado: "parado", duvida: "cliente" }); expect(escritas.length).toBe(2);
      await p.goto(BASE + "/painel/?r=1#pedidos"); await p.click('.nv-et [data-ofil="1"]:has(em)'); await p.waitForSelector(`.pcards [data-ped="${b.numero}"]`); expect(await p.innerText(".pcards")).toContain("Escolha o cliente no Olist"); await p.click(`.pcards [data-ped="${b.numero}"] .pc-c`);
      await p.waitForSelector(`[data-encli="${b.id}"]`); await foto("e2-pedido"); await p.click(`[data-encli="${b.id}"]`); await p.waitForSelector("text=Carlos Antigo"); await foto("e3-cliente");
      expect(await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
      await p.click("[data-ennovo]"); await expect.poll(async () => (await envio(b.id)).estado).toBe("fila"); await minuto(); expect(await envio(b.id)).toMatchObject({ estado: "conferido", contato_criado: 1 });
      await p.evaluate(() => { location.hash = "#mais"; }); await p.click("div[data-enabrir]"); await p.waitForSelector("text=Beatriz Nova"); await p.evaluate(() => { document.querySelector(".sbody")!.scrollTop = 1e5; }); await foto("e4-lista");
      // o Olist não aceita aprovar: o pedido avisa, e a loja tenta de novo
      aprovarFechado = true; await pagar(b.id); await aprovarVendasOlist(env); await p.goto(BASE + "/painel/?r=2#pedidos"); await p.click('.nv-et [data-ofil="1"]:has(em)'); await p.waitForSelector(`.pcards [data-ped="${b.numero}"]`); expect(await p.innerText(".pcards")).toContain("Confira o pagamento no Olist");
      await p.click(`.pcards [data-ped="${b.numero}"] .pc-c`); await p.waitForSelector("text=Venda sem permissão de aprovação"); await p.evaluate(() => { document.querySelector("[data-enap]")!.scrollIntoView({ block: "center" }); }); await foto("e6-parada"); aprovarFechado = false; await p.click(`[data-enap="${b.id}|tentar"]`); await expect.poll(async () => (await env.DB.prepare("SELECT estado FROM olist_aprovacoes WHERE pedido_id=?").bind(b.id).first()).estado).toBe("fila");
      await aprovarVendasOlist(env); expect((await chamar("GET", "pedidos?completo=1")).itens.find((x: any) => x.id === b.id).envio).toMatchObject({ ap: "feito" });
      expect(erros).toEqual([]);
    } finally { await nav.close(); }
  }, 60_000);
});
