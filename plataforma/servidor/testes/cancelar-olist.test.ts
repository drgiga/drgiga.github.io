// Cancelar no painel cancela no Olist e devolve o estoque (28/12), com o Olist simulado. Rode antes: ./montar-painel.sh (para a parte da tela)
import { describe, it, expect, beforeAll, afterAll, beforeEach, vi } from "vitest";
import { createRequire } from "node:module";
import { readFileSync, existsSync } from "node:fs";
import { resolve, join } from "node:path";
import { ambiente } from "./ambiente";
import { cifrar } from "../src/olist";
import { importar } from "../src/catalogo";
import { criarPedidoTeste } from "../src/pedido-teste";
import { andarCancelamentos, mudarCancelar, cfgCancelar } from "../src/cancelar-olist";
import { Est } from "../src/estado-sync";
import worker from "../src/index";

const PUB = resolve(__dirname, "../publico"), BASE = "https://painel.teste", FOTOS = process.env.FOTOS, J = { "Content-Type": "application/json" };
let env: any, fim: any, cookie = "", escritas: string[] = [], olistDevolve = false, estornoDevolve = true, cai = "", n = 0;
let contas: any[] = [], contaSai = true;
const vendas = new Map<number, any>(), saldo: Record<string, number> = {};
const chamar = async (m: string, c: string, b?: any) => { const r = await worker.fetch(new Request(BASE + "/api/admin/" + c, { method: m, headers: { ...J, Cookie: cookie }, body: b ? JSON.stringify(b) : undefined }), env); return { s: r.status, ...(await r.json() as any) }; };
const linha = (id: string) => env.DB.prepare("SELECT * FROM olist_cancelamentos WHERE pedido_id=?").bind(id).first();
const minuto = async (k = 1) => { for (let i = 0; i < k; i++) { await env.DB.prepare("UPDATE olist_cancelamentos SET proxima_em='2000-01-01'").run(); await andarCancelamentos(env, 1); } };
/** Pedido do site já lançado no Olist (nº do pedido nas observações, mesmo celular). */
async function lancado(nome: string, situacao = "novo") {
  const p = await criarPedidoTeste(env, "dono"), oid = 9000 + ++n, fone = "8198" + String(1000000 + n);
  const cli = await env.DB.prepare("INSERT INTO clientes (nome, telefone, criado_em) VALUES (?,?,'x') RETURNING id").bind(nome, fone).first();
  await env.DB.prepare("UPDATE pedidos SET teste=0, situacao=?, nome_pedido=?, cliente_id=? WHERE id=?").bind(situacao, nome, cli.id, p.id).run();
  const total = (await env.DB.prepare("SELECT total FROM pedidos WHERE id=?").bind(p.id).first()).total;
  await env.DB.prepare("INSERT INTO olist_pedidos (olist_id, numero, data, nome, valor, situacao, cliente_fone, obs_nums, itens_ok, lido_em) VALUES (?,?,?,?,?,'Aprovado',?,?,0,'x')").bind(oid, String(oid - 1000), new Date().toISOString().slice(0, 10), nome, total, fone, ` ${p.numero} `).run();
  vendas.set(oid, { id: oid, numeroPedido: oid - 1000, situacao: 3, valorTotalPedido: total / 100, itens: [{ produto: { id: 501 }, quantidade: 2 }] });
  return { ...p, oid };
}
const cancelar = (p: any, extra = {}) => chamar("POST", `pedidos/${p.id}/cancelar-olist`, { olistId: p.oid, ...extra });

beforeAll(async () => {
  ({ env, fim } = await ambiente({ SETUP_TOKEN: "codigo-de-instalacao-teste", CHAVE_CRIPTO: "k".repeat(48), OLIST_CLIENT_ID: "x", OLIST_CLIENT_SECRET: "y", CANCELAR_OLIST: "ligado" }));
  await importar(env, JSON.parse(readFileSync(resolve(__dirname, "./amostra/dados.json"), "utf8")), "teste");
  await env.KV.put("olist3:teste", await cifrar(env, JSON.stringify({ access: "a", refresh: "r", expira: Date.now() + 3_600_000 })));
  await worker.fetch(new Request(BASE + "/api/admin/instalar", { method: "POST", headers: J, body: JSON.stringify({ setup: "codigo-de-instalacao-teste", nome: "Dono", email: "d@exemplo.com", senha: "Senha-forte-123" }) }), env);
  cookie = (await worker.fetch(new Request(BASE + "/api/admin/entrar", { method: "POST", headers: J, body: JSON.stringify({ email: "d@exemplo.com", senha: "Senha-forte-123" }) }), env)).headers.get("Set-Cookie")!.split(";")[0];
  vi.stubGlobal("fetch", async (url: any, init?: any) => {
    const u = new URL(String(url)), m = init?.method ?? "GET", c = u.pathname.replace("/public-api/v3", ""), id = Number(c.match(/\/(\d+)/)?.[1]);
    if (u.hostname !== "api.tiny.com.br") return new Response("{}", { status: 404 });
    if (m !== "GET") {
      escritas.push(`${m} ${c}`); const v = vendas.get(id), devolve = () => { for (const i of v.itens) if (!v.voltou) saldo[i.produto.id] += i.quantidade; v.voltou = true; };
      if (cai === "recusa") return Response.json({ mensagem: "não" }, { status: 400 });
      if (c.endsWith("/situacao")) { v.situacao = JSON.parse(init.body).situacao; if (olistDevolve) devolve(); if (cai === "put") { cai = "tudo"; throw new TypeError("caiu"); } }
      if (c.endsWith("/estornar-estoque")) { if (estornoDevolve) devolve(); if (cai === "estorno") { cai = ""; throw new TypeError("caiu"); } }
      if (c.endsWith("/estornar-contas")) { if (contaSai) contas = contas.filter((x) => x.venda !== id); if (cai === "contas") { cai = ""; throw new TypeError("caiu"); } }
      return new Response(null, { status: 204 });
    }
    if (cai === "tudo") throw new TypeError("caiu");
    if (c === "/contas-receber") return Response.json({ itens: contas.filter((x) => x.venda === Number(u.searchParams.get("idVenda"))) });
    if (c.startsWith("/pedidos/")) return Response.json(vendas.get(id));
    if (c.startsWith("/estoque/")) return Response.json({ saldo: saldo[id] });
    return new Response("{}", { status: 404 });
  });
}, 60_000);
afterAll(async () => { vi.unstubAllGlobals(); await fim?.(); });
beforeEach(async () => {
  escritas = []; olistDevolve = false; estornoDevolve = true; cai = ""; contas = []; contaSai = true; saldo["501"] = 5; env.CANCELAR_OLIST = "ligado";
  for (const t of ["olist_cancelamentos", "olist_pedidos", "tentativas_login"]) await env.DB.prepare("DELETE FROM " + t).run();
  await env.DB.prepare("UPDATE pedidos SET situacao='cancelado'").run(); // não competem pela venda dos próximos
  await Est.put(env, "olist:cancelar", JSON.stringify({ modo: "ligado", volta: "pedir", contas: true }));
});

describe("cancelar também no Olist", () => {
  it("sem a liberação do servidor, nada existe e nada é gravado", async () => {
    env.CANCELAR_OLIST = "desligado"; const p = await lancado("TESTE Ana");
    expect(await chamar("GET", "cancelar-olist")).toEqual({ s: 200, existe: false });
    expect((await cancelar(p)).s).toBe(409); expect((await chamar("PUT", "cancelar-olist", { modo: "ligado" })).s).toBe(409);
    const st = (await chamar("GET", "pedidos?completo=1")).situacoes; expect(st.entregue.vai).toEqual(["cancelado"]);
    await minuto(); expect(escritas).toEqual([]);
  });
  it("o teste descobre se é preciso pedir o estorno, e só então deixa ligar", async () => {
    await Est.put(env, "olist:cancelar", "{}"); await expect(mudarCancelar(env, "ligado", "dono")).rejects.toThrow(/teste/); await mudarCancelar(env, "teste", "dono");
    const real = await lancado("Maria"), p = await lancado("TESTE Ana");
    expect((await cancelar(real)).s).toBe(409); expect((await env.DB.prepare("SELECT situacao FROM pedidos WHERE id=?").bind(real.id).first()).situacao).toBe("novo");
    expect((await cancelar(p)).estado).toBe("fila");
    await minuto(8); expect(escritas).toEqual([`PUT /pedidos/${p.oid}/situacao`, `POST /pedidos/${p.oid}/estornar-estoque`]);
    expect(saldo["501"]).toBe(7); expect((await linha(p.id)).estado).toBe("feito"); expect((await cfgCancelar(env)).volta).toBe("pedir");
    await expect(mudarCancelar(env, "ligado", "dono")).rejects.toThrow(/APROVADA/); // falta provar que a conta a receber sai
    const q = await lancado("TESTE Bia"); contas = [{ id: 1, venda: q.oid, situacao: "aberto", valor: 10 }]; await cancelar(q); await minuto(8);
    expect(escritas.at(-1)).toBe(`POST /pedidos/${q.oid}/estornar-contas`); expect(contas).toEqual([]); expect((await linha(q.id)).estado).toBe("feito"); expect((await cfgCancelar(env)).contas).toBe(true);
    expect((await mudarCancelar(env, "ligado", "dono")).modo).toBe("ligado");
  });
  it("se o Olist devolve sozinho, o estorno não é pedido", async () => {
    await Est.put(env, "olist:cancelar", JSON.stringify({ modo: "teste" })); olistDevolve = true;
    const p = await lancado("TESTE Ana"); await cancelar(p); await minuto(3);
    expect(escritas).toEqual([`PUT /pedidos/${p.oid}/situacao`]); expect(saldo["501"]).toBe(7); expect((await cfgCancelar(env)).volta).toBe("sozinho");
  });
  it("entregue: pergunta se voltou; enquanto não volta, a venda fica no Olist", async () => {
    const p = await lancado("Maria", "entregue");
    expect((await cancelar(p)).campo ?? "voltou").toBe("voltou"); expect(await linha(p.id)).toBeNull();
    expect((await cancelar(p, { voltou: false })).estado).toBe("espera"); await minuto(3); expect(escritas).toEqual([]);
    expect((await chamar("GET", "pedidos?completo=1")).itens.find((x: any) => x.id === p.id)).toMatchObject({ situacao: "cancelado", canc: { estado: "espera" } });
    await chamar("POST", `pedidos/${p.id}/cancelar-olist/resolver`, { acao: "voltou" }); await minuto(4);
    expect(saldo["501"]).toBe(7); expect((await linha(p.id)).estado).toBe("feito");
  });
  it("não repete: dois toques, queda no meio do cancelamento e queda no meio do estorno", async () => {
    const p = await lancado("Maria"); cai = "put"; const r = await Promise.all([cancelar(p), cancelar(p)]); expect(r.map((x) => x.s).sort()).toEqual([200, 409]);
    await minuto(); expect((await linha(p.id)).estado).toBe("fila"); expect(vendas.get(p.oid).situacao).toBe(2);
    cai = ""; await minuto(); expect((await linha(p.id)).estado).toBe("estornar"); cai = "estorno"; await minuto(3);
    expect(escritas.filter((x) => x.includes("estornar")).length).toBe(1); expect(saldo["501"]).toBe(7); expect((await linha(p.id)).estado).toBe("feito");
  }, 40_000);
  it("para e avisa: nota fiscal, valor mudado, recusa, estoque que não subiu; já cancelada lá não mexe em nada", async () => {
    const casos: [string, (v: any) => void, RegExp][] = [["nota", (v) => { v.idNotaFiscal = 7; }, /nota fiscal/], ["valor", (v) => { v.valorTotalPedido += 10; }, /valor/]];
    for (const [, muda, msg] of casos) { const p = await lancado("Maria"); muda(vendas.get(p.oid)); await cancelar(p); await minuto(); expect(await linha(p.id)).toMatchObject({ estado: "parado", mexeu: 0, erro: expect.stringMatching(msg) }); }
    expect(escritas).toEqual([]);
    const j = await lancado("Maria"); vendas.get(j.oid).situacao = 2; await cancelar(j); await minuto(2); expect((await linha(j.id)).estado).toBe("feito"); expect(escritas).toEqual([]); expect(saldo["501"]).toBe(5);
    estornoDevolve = false; const e = await lancado("Maria"); await cancelar(e); await minuto(8); expect(await linha(e.id)).toMatchObject({ estado: "parado", mexeu: 1, erro: expect.stringMatching(/não ficou como esperado/) });
    expect((await chamar("POST", `pedidos/${e.id}/cancelar-olist/resolver`, { acao: "tentar" })).s).toBe(409);
  }, 40_000);
  it("no teste, venda ou entrada na mesma hora não vira prova nem devolve duas vezes; falha de rede não gasta conferência", async () => {
    for (const [sozinho, mexe] of [[true, -1], [false, 2], [false, 3], [true, 1]] as [boolean, number][]) {
      await Est.put(env, "olist:cancelar", JSON.stringify({ modo: "teste" })); olistDevolve = sozinho; saldo["501"] = 5; escritas = [];
      const p = await lancado("TESTE Ana"); await cancelar(p); await minuto(); saldo["501"] += mexe; await minuto(5);
      if (!sozinho && mexe === 2) continue; // entrada igual à quantidade: não dá para distinguir pelo saldo (por isso o teste é com a loja fechada)
      expect(escritas).toEqual([`PUT /pedidos/${p.oid}/situacao`]); expect(await linha(p.id)).toMatchObject({ estado: "parado", mexeu: 1 }); expect((await cfgCancelar(env)).volta).toBeNull();
    }
    await Est.put(env, "olist:cancelar", JSON.stringify({ modo: "teste" })); olistDevolve = false; saldo["501"] = 5; escritas = [];
    const p = await lancado("TESTE Ana"); await cancelar(p); await minuto(); cai = "tudo"; await minuto(4);
    expect(await linha(p.id)).toMatchObject({ estado: "conferindo", tentativas: 0, erros: 4 });
    cai = ""; await minuto(); expect(await linha(p.id)).toMatchObject({ estado: "conferindo", tentativas: 1, erros: 0 });
    await minuto(5); expect(saldo["501"]).toBe(7); expect((await cfgCancelar(env)).volta).toBe("pedir");
  }, 60_000);
  it("tela velha: a rota comum recusa cancelar só aqui um pedido que tem venda no Olist", async () => {
    const p = await lancado("Maria"), comum = (id: string, para = "cancelado") => chamar("POST", `pedidos/${id}/situacao`, { para });
    expect(await comum(p.id)).toMatchObject({ s: 409, erro: expect.stringMatching(/Atualize a tela/) }); expect(await linha(p.id)).toBeNull();
    expect((await comum(p.id, "separando")).s).toBe(200);
    await env.DB.prepare("DELETE FROM olist_pedidos").run(); expect((await comum(p.id)).s).toBe(200); // sem venda lá, segue como sempre
    await Est.put(env, "olist:cancelar", JSON.stringify({ modo: "teste" })); const m = await lancado("Maria"), t = await lancado("TESTE Ana");
    expect((await comum(m.id)).s).toBe(200); expect((await comum(t.id)).s).toBe(409);
    env.CANCELAR_OLIST = "desligado"; expect((await comum(t.id)).s).toBe(200);
  }, 40_000);
  it("com recebimento registrado, só cancela depois de desfazer", async () => {
    const p = await lancado("Maria", "entregue"), r = await chamar("POST", "recebimentos", { pedidoId: p.id, valor: 1000, forma: "dinheiro" }); expect(r.s).toBe(200);
    expect((await chamar("GET", "cancelar-olist/prever?ids=" + p.id)).itens[0].recebido).toBe(1000);
    expect(await cancelar(p, { voltou: true })).toMatchObject({ s: 409, erro: expect.stringMatching(/recebimento/) }); expect(await linha(p.id)).toBeNull();
    await chamar("POST", `recebimentos/${r.id}/desfazer`); expect((await cancelar(p, { voltou: true })).s).toBe(200);
  });
  it("conta a receber: já recebida não mexe em nada; queda no estorno só confere; conta que não sai avisa", async () => {
    const p = await lancado("Maria"); contas = [{ id: 1, venda: p.oid, situacao: "parcial", valor: 10 }];
    expect((await chamar("GET", "cancelar-olist/prever?ids=" + p.id)).itens[0].agora).toMatchObject({ itens: [{ q: 2, saldo: 5 }], contas: [{ valor: 1000, recebida: true }], impede: expect.stringMatching(/recebido/) });
    await cancelar(p); await minuto(3); expect(await linha(p.id)).toMatchObject({ estado: "parado", mexeu: 0, erro: expect.stringMatching(/Estorne o recebimento/) }); expect(escritas).toEqual([]);
    contas[0].situacao = "aberto"; await chamar("POST", `pedidos/${p.id}/cancelar-olist/resolver`, { acao: "tentar" }); cai = "contas"; await minuto(8); // estornou o recebimento lá e tentou de novo
    expect(escritas.filter((x) => x.endsWith("estornar-contas"))).toHaveLength(1); expect((await linha(p.id)).estado).toBe("feito"); expect(saldo["501"]).toBe(7);
    contaSai = false; const q = await lancado("Bia"); contas = [{ id: 2, venda: q.oid, situacao: "aberto", valor: 10 }]; await cancelar(q); await minuto(10);
    expect(await linha(q.id)).toMatchObject({ estado: "parado", mexeu: 1, erro: expect.stringMatching(/continua no Olist/) }); expect(escritas.filter((x) => x === `POST /pedidos/${q.oid}/estornar-contas`)).toHaveLength(1);
  }, 60_000);
  it("venda feita direto no Olist: pergunta se o produto voltou, cancela uma vez só, com estoque e conta; marketplace e venda do site ficam fora", async () => {
    const nova = async (nome: string, canal: string | null = null) => { const oid = 9500 + ++n; await env.DB.prepare("INSERT INTO olist_pedidos (olist_id, numero, data, nome, valor, situacao, canal, itens_ok, lido_em) VALUES (?,?,?,?,5000,'Entregue',?,0,'x')").bind(oid, String(oid), new Date().toISOString().slice(0, 10), nome, canal).run(); vendas.set(oid, { id: oid, situacao: 6, valorTotalPedido: 50, itens: [{ produto: { id: 501, descricao: "Creatina" }, quantidade: 1 }] }); contas.push({ id: oid, venda: oid, situacao: "aberto", valor: 50 }); return oid; };
    const v = await nova("Paulo"), id = "OL" + v, canc = (b: any, i = id) => chamar("POST", `pedidos/${i}/cancelar-olist`, b);
    expect((await chamar("GET", "cancelar-olist/prever?ids=" + id)).itens[0]).toMatchObject({ direta: true, fora: true, auto: true, agora: { itens: [{ nome: "Creatina", q: 1, saldo: 5 }], contas: [{ valor: 5000, recebida: false }], impede: null } });
    expect((await canc({})).s).toBe(400); expect((await Promise.all([canc({ voltou: false }), canc({ voltou: false })])).map((x) => x.s).sort()).toEqual([200, 409]);
    await minuto(3); expect(escritas).toEqual([]); expect((await chamar("GET", "pedidos?completo=1")).olist.find((x: any) => x.olist_id === v).canc.estado).toBe("espera");
    await chamar("POST", `pedidos/${id}/cancelar-olist/resolver`, { acao: "voltou" }); await minuto(8);
    expect(escritas).toEqual([`PUT /pedidos/${v}/situacao`, `POST /pedidos/${v}/estornar-estoque`, `POST /pedidos/${v}/estornar-contas`]); expect(saldo["501"]).toBe(6); expect((await linha(id)).estado).toBe("feito");
    expect((await env.DB.prepare("SELECT situacao FROM olist_pedidos WHERE olist_id=?").bind(v).first()).situacao).toBe("Cancelado"); expect((await canc({ voltou: true })).s).toBe(409);
    const m = await nova("Rui", "Mercado Livre"), s = await lancado("Maria"); for (const i of [m, s.oid, 123456]) expect((await canc({ voltou: true }, "OL" + i)).s).toBe(409);
    await Est.put(env, "olist:cancelar", JSON.stringify({ modo: "teste" })); expect((await canc({ voltou: true }, "OL" + (await nova("Caio")))).s).toBe(409); // em teste, só cliente TESTE
    await Est.put(env, "olist:cancelar", "{}"); expect((await canc({ voltou: true }, "OL" + (await nova("TESTE Caio")))).s).toBe(409); // desligado
  }, 60_000);
  it("desligado: pedido entregue cancela só aqui, depois de dizer se o produto voltou; a data prevista grava e sai", async () => {
    await Est.put(env, "olist:cancelar", "{}"); const p = await lancado("Maria", "entregue"), comum = (b: any) => chamar("POST", `pedidos/${p.id}/situacao`, { para: "cancelado", ...b });
    for (const [data, s] of [["2026-12-31", 200], ["2026-02-31", 400], ["2026-13-01", 400], ["amanhã", 400]] as [string, number][]) expect((await chamar("PUT", `pedidos/${p.id}/prevista`, { data })).s).toBe(s);
    const ler = async () => (await chamar("GET", "pedidos?completo=1")).itens.find((x: any) => x.id === p.id); expect((await ler()).prevista_em).toBe("2026-12-31"); await chamar("PUT", `pedidos/${p.id}/prevista`, { data: null }); expect((await ler()).prevista_em).toBeNull();
    await env.DB.prepare("UPDATE pedidos SET controla_estoque=1").run(); const it = await env.DB.prepare("SELECT produto_id, variacao, quantidade FROM pedido_itens WHERE pedido_id=?").bind(p.id).first(), est = async () => (it.variacao ? await env.DB.prepare("SELECT estoque FROM variacoes WHERE produto_id=? AND rotulo=?").bind(it.produto_id, it.variacao).first() : await env.DB.prepare("SELECT estoque FROM produtos WHERE id=?").bind(it.produto_id).first()).estoque;
    const antes = await est(); expect((await comum({})).s).toBe(400); expect((await comum({ voltou: true })).s).toBe(200); expect(await est()).toBe(antes + it.quantidade);
    const q = await lancado("Bia", "retirado"); await env.DB.prepare("UPDATE pedidos SET controla_estoque=1").run(); const a2 = await est(); expect((await chamar("POST", `pedidos/${q.id}/situacao`, { para: "cancelado", voltou: false })).s).toBe(200); expect(await est()).toBe(a2); expect(escritas).toEqual([]);
  }, 60_000);
  it("pedido de teste com cancelamento em aberto não é apagado, nem sozinho", async () => {
    const p = await lancado("TESTE Ana"); await cancelar(p); await env.DB.prepare("UPDATE pedidos SET teste=1 WHERE id=?").bind(p.id).run();
    expect((await chamar("DELETE", "pedidos/" + p.id)).s).toBe(409); await minuto(5); expect((await linha(p.id)).estado).toBe("feito");
    expect((await chamar("DELETE", "pedidos/" + p.id)).s).toBe(200);
  });
  it("pedido pago não cancela antes do estorno, e nada fica na fila", async () => {
    const p = await lancado("Maria"); await env.DB.prepare("UPDATE pedidos SET pagamento_status='pago' WHERE id=?").bind(p.id).run();
    expect((await cancelar(p)).s).toBe(409); expect(await linha(p.id)).toBeNull();
  });
});

describe.skipIf(!existsSync(resolve(PUB, "painel/index.html")))("na tela", () => {
  it("mostra a venda do Olist antes, pergunta se voltou e resolve depois", async () => {
    const { chromium } = createRequire(import.meta.url)("playwright"), nav = await chromium.launch();
    try {
      const a = await lancado("Maria Exemplo", "entregue"), b = await lancado("João Exemplo", "separando"), k = await lancado("Rui Exemplo", "entregue");
      await env.DB.prepare("UPDATE olist_pedidos SET nome='Carla Outra' WHERE olist_id=?").bind(b.oid).run(); await chamar("POST", "recebimentos", { pedidoId: k.id, valor: 1000, forma: "dinheiro" });
      const p = await (await nav.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: FOTOS ? 2 : 1 })).newPage(), erros: string[] = [];
      p.setDefaultTimeout(10000); p.on("pageerror", (e: any) => erros.push(String(e))); p.on("dialog", (d: any) => d.accept());
      await p.route("**/*", async (rt: any) => {
        const q = rt.request(), u = new URL(q.url()); if (u.origin !== BASE) return rt.fulfill({ status: 404, body: "" });
        if (u.pathname.startsWith("/painel/")) { const f = resolve(PUB, "." + (u.pathname.endsWith("/") ? u.pathname + "index.html" : u.pathname)); return existsSync(f) ? rt.fulfill({ body: readFileSync(f), contentType: f.endsWith(".js") ? "application/javascript" : f.endsWith(".html") ? "text/html; charset=utf-8" : "application/octet-stream" }) : rt.fulfill({ status: 404, body: "" }); }
        const s = await worker.fetch(new Request(q.url(), { method: q.method(), headers: { ...q.headers(), Cookie: cookie }, body: q.postData() ?? undefined }), env);
        await rt.fulfill({ status: s.status, headers: Object.fromEntries(s.headers), body: Buffer.from(await s.arrayBuffer()) });
      });
      const foto = async (k: string) => { if (FOTOS) { await p.waitForTimeout(700); await p.screenshot({ path: join(FOTOS, k + ".png") }); } };
      await p.goto(BASE + "/painel/#pedidos"); await p.evaluate(() => { (window as any).__painel.S.ofil = "todos"; }); await p.click("[data-pselon]"); for (const x of [a, b, k]) await p.click(`.pcards [data-psel="${x.numero}"]`);
      await p.waitForTimeout(500); await p.click('[data-pb="st"]'); await p.click('[data-pbst="5"]'); expect(await p.innerText("#layer")).toContain("No próximo passo"); expect(await p.innerText("#layer")).not.toContain("cancele lá também"); await p.click("[data-pbgo]");
      await p.waitForSelector("[data-cogo]"); const t = await p.innerText("#layer .sbody"); expect(t).toContain(`venda ${a.oid - 1000}`); expect(t).toContain("Será cancelada"); expect(t.match(/O nome é diferente/g)?.length).toBe(1); expect(t).toContain("Fica de fora"); expect(await p.innerText("[data-cogo]")).toBe("Cancelar 2");
      expect(await p.isDisabled("[data-cogo]")).toBe(true); expect((await env.DB.prepare("SELECT COUNT(*) n FROM olist_cancelamentos").first()).n).toBe(0);
      await p.click(`[data-cov="${a.id}|0"]`); expect(await p.isDisabled("[data-cogo]")).toBe(false); await foto("c1-conferir"); await p.click("[data-cogo]");
      await expect.poll(async () => (await linha(a.id))?.estado).toBe("espera"); expect((await linha(b.id)).estado).toBe("fila"); expect(await linha(k.id)).toBeNull();
      await p.waitForSelector("[data-cogo]", { state: "detached" }); await p.click(`.pcards [data-ped="${a.numero}"] .pc-c`); await p.waitForSelector(`[data-cor="${a.id}|voltou"]`); await foto("c2-pedido");
      await p.click(`[data-cor="${a.id}|voltou"]`); await expect.poll(async () => (await linha(a.id)).estado).toBe("fila");
      await p.evaluate(() => { location.hash = "#mais"; }); await p.click("div[data-coabrir]"); await p.waitForSelector("[data-como]"); await foto("c3-configurar");
      expect(erros).toEqual([]);
    } finally { await nav.close(); }
  }, 60_000);
});
