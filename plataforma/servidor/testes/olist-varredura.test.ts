// Leitura completa do estoque pela v3: rápida, e sem nunca zerar por engano. Olist simulado.
import { describe, it, expect, beforeAll, afterAll, beforeEach, vi } from "vitest";
import { ambiente } from "./ambiente";
import { cifrar } from "../src/olist";
import { minutoOlistV3, voltaOlistV3, vigiarVendas, voltasPorMinuto } from "../src/olist-v3-varredura";
import { completarOrigens } from "../src/olist-v3-prova";
import { conferirOlistV2, releituraOlist, situacaoOlistV2 } from "../src/olist-v2";

const vendas: any[] = []; let lista: any[] | null = null;
let env: any, fim: any, N = 250, modo = "normal", chamadas = 0, sobra = 30; const saldo = new Map<number, number>(); const metodos = new Set<string>();
const no = async (id: number) => (await env.DB.prepare("SELECT saldo FROM olist_itens WHERE olist_id=?").bind(id).first()).saldo;
const por = (k: string, v: string) => env.DB.prepare("INSERT INTO estado_sync (chave, valor, em) VALUES (?,?,'x') ON CONFLICT(chave) DO UPDATE SET valor=excluded.valor").bind(k, v).run();
const est = async (k: string) => (await env.DB.prepare("SELECT valor FROM estado_sync WHERE chave=?").bind(k).first())?.valor ?? null;
let noMeio: (() => Promise<void>) | null = null;
beforeAll(async () => {
  ({ env, fim } = await ambiente({ CHAVE_CRIPTO: "k".repeat(48), OLIST_CLIENT_ID: "x", OLIST_CLIENT_SECRET: "y", OLIST_TOKEN: "t" }));
  await env.KV.put("olist3:teste", await cifrar(env, JSON.stringify({ access: "a", refresh: "r", expira: Date.now() + 3_600_000 })));
  await env.DB.batch(Array.from({ length: N }, (_, k) => env.DB.prepare("INSERT INTO olist_itens (olist_id, codigo, tipo, saldo, reservado, saldo_em, lido_em) VALUES (?,?,'N',5,0,'2026-12-23T10:00:00.000Z','x')").bind(k + 1, "S" + (k + 1))));
  vi.stubGlobal("fetch", async (url: any, init?: any) => {
    const u = new URL(String(url)); metodos.add((init?.method ?? "GET") + (u.pathname.includes("/api2/") ? " v2" : " v3"));
    if (u.pathname.includes("/api2/")) { const id = Number(new URLSearchParams(init.body).get("id")); return Response.json({ retorno: { status: "OK", produto: { saldo: saldo.get(id) ?? 5, saldoReservado: 0 } } }); }
    chamadas++; sobra--;
    if (u.pathname.endsWith("/pedidos") && u.searchParams.has("dataInicial") && lista) { const o = Number(u.searchParams.get("offset") ?? 0); return Response.json({ itens: modo === "vazio" ? [] : lista.slice(o, o + 100), paginacao: { total: lista.length } }); }
    if (u.pathname.endsWith("/pedidos")) return Response.json({ itens: vendas.map(({ id, situacao, valor, origemPedido }) => ({ id, situacao, valor, origemPedido })) }, { headers: { "X-RateLimit-Remaining": String(sobra) } });
    const mp = u.pathname.match(/\/pedidos\/(\d+)$/), me = u.pathname.match(/\/estoque\/(\d+)$/);
    if (mp) return Response.json({ itens: vendas.find((v) => v.id === Number(mp[1]))!.itens.map((id: number) => ({ produto: { id }, quantidade: 1 })) }, { headers: { "X-RateLimit-Remaining": String(sobra) } });
    if (me) return Response.json({ saldo: modo === "semnumero" ? null : saldo.get(Number(me[1])) ?? 5, reservado: 0 }, { headers: { "X-RateLimit-Remaining": String(sobra) } });
    const off = Number(u.searchParams.get("offset") ?? 0), lim = Number(u.searchParams.get("limit"));
    const h = { "X-RateLimit-Limit": "30", "X-RateLimit-Remaining": String(sobra) };
    if (modo === "vazio") return Response.json({ itens: [], paginacao: { total: 0 } }, { headers: h });
    if (modo === "cortado" && off >= 100) return Response.json({ itens: [], paginacao: { total: N } }, { headers: h });
    const itens = []; for (let i = off + 1; i <= Math.min(N, off + lim); i++) itens.push({ idProduto: i, saldo: modo === "zerado" ? 0 : modo === "semnumero" ? null : saldo.get(i) ?? 5, reservado: 0 });
    if (noMeio) { const f = noMeio; noMeio = null; await f(); }
    return Response.json({ itens, paginacao: { limit: lim, offset: off, total: N } }, { headers: h });
  });
}, 60_000);
afterAll(async () => { vi.unstubAllGlobals(); await fim?.(); });
beforeEach(() => { modo = "normal"; chamadas = 0; sobra = 30; });

describe("leitura completa do estoque (v3)", () => {
  it("3 chamadas para 250 itens; grava só o que mudou", async () => {
    saldo.set(7, 2); saldo.set(201, 0);
    expect(await voltaOlistV3(env, true, 100)).toMatchObject({ chamadas: 3, mudou: 2, gravou: true });
    expect([await no(7), await no(201), await no(8)]).toEqual([2, 0, 5]);
    expect((await voltaOlistV3(env, true, 100)).mudou).toBe(0);
  });
  it("vazio, cortado, sem número ou tudo zerado: nada muda", async () => {
    for (const [m, e] of [["vazio", /vazio/], ["cortado", /faltaram/], ["zerado", /zerados de uma vez/]] as const) { modo = m; expect((await voltaOlistV3(env, true, 100)).erro).toMatch(e); }
    modo = "semnumero"; expect((await voltaOlistV3(env, true, 100)).mudou).toBe(0);
    expect((await env.DB.prepare("SELECT COUNT(*) n FROM olist_itens WHERE saldo=0").first()).n).toBe(1);
  });
  it("item que some da leitura: conta só voltas completas seguidas, avisa na 10ª e nunca zera", async () => {
    await env.DB.prepare("INSERT INTO produtos (id, sku, nome, preco, estoque, ativo, atualizado_em) VALUES (9001,'S249','Item sumido',1000,5,1,'x'),(9002,'S250','Escondido',1000,5,0,'x')").run();
    await por("olist3:leitura", "ligado"); await por("olist3:varrido", new Date().toISOString());
    const total = N, avisa = async () => (await situacaoOlistV2(env)).sumidos.map((x: any) => [x.nome, x.estoque]), voltas = async (q: number) => { for (let i = 0; i < q; i++) await voltaOlistV3(env, true, 100); };
    await voltas(1); N = 248; await voltas(9); expect(await avisa()).toEqual([]);
    modo = "cortado"; await voltas(2); modo = "normal"; expect(await avisa()).toEqual([]); // leitura incompleta não conta
    N = total; await voltas(1); N = 248; await voltas(9); expect(await avisa()).toEqual([]); // voltou uma vez: recomeça
    await voltas(1); expect(await avisa()).toEqual([["Item sumido", 5]]); // o escondido do site não entra
    expect([await no(249), await no(250)]).toEqual([5, 5]);
    await por("olist3:leitura", "desligado"); expect(await avisa()).toEqual([]);
    await por("olist3:leitura", "ligado"); // recriado lá com o mesmo código: vale o cadastro novo e o aviso some
    await env.DB.prepare("INSERT INTO olist_itens (olist_id, codigo, tipo, saldo, reservado, saldo_em, lido_em) VALUES (9999,'S249','N',2,0,'2026-12-24T10:00:00.000Z','x')").run();
    expect((await conferirOlistV2(env)).mudancas.find((x: any) => x.id === 9001)).toMatchObject({ olistId: 9999, antes: 5, depois: 2 }); expect(await avisa()).toEqual([]);
    await env.DB.prepare("DELETE FROM olist_itens WHERE olist_id=9999").run();
    await por("olist3:leitura", "ligado"); N = total; await voltas(1); expect(await avisa()).toEqual([]);
    await env.DB.prepare("DELETE FROM produtos WHERE id IN (9001,9002)").run();
  });
  it("modo sombra compara e não grava", async () => {
    saldo.set(9, 1); await por("olist3:leitura", "sombra"); await minutoOlistV3(env, async () => {});
    expect(JSON.parse(await est("olist3:volta"))).toMatchObject({ mudou: 1, gravou: false }); expect(await no(9)).toBe(5);
  });
  it("faz mais de uma volta por minuto quando cabe, e para quando o limite está sendo usado por outro sistema", async () => {
    await por("olist3:leitura", "ligado");
    sobra = 200; expect((await minutoOlistV3(env, async () => {})).voltas).toBe(voltasPorMinuto(30, 3));
    sobra = 9; expect((await minutoOlistV3(env, async () => {})).voltas).toBe(1);
    expect(await no(9)).toBe(1);
    expect(voltasPorMinuto(30, 14)).toBe(1);
  });
  it("não roda duas ao mesmo tempo; se uma cair no meio, a trava vence sozinha", async () => {
    let dentro: any; await minutoOlistV3(env, async () => { dentro ??= await minutoOlistV3(env, async () => {}); });
    expect(dentro).toMatchObject({ ocupado: true });
    await env.DB.prepare("UPDATE estado_sync SET valor='1', em=? WHERE chave='olist3:trava'").bind(new Date(Date.now() - 130_000).toISOString()).run();
    expect((await minutoOlistV3(env, async () => {})).voltas).toBeGreaterThan(0);
  });
  it("leitura antiga da v2 não desfaz o número novo da v3", async () => {
    const t = new Date(Date.now() - 5_000).toISOString(); // a v2 começou antes
    await env.DB.prepare("UPDATE olist_itens SET saldo_em='2026-12-01T00:00:00.000Z' WHERE olist_id=30").run();
    saldo.set(30, 1); await voltaOlistV3(env, true, 100); expect(await no(30)).toBe(1);
    saldo.set(30, 4); await por("olist2:reler", JSON.stringify(["S30"])); await releituraOlist(env, 1, t); // resposta atrasada
    expect(await no(30)).toBe(1);
  });
  it("venda nova: lê só os itens dela na hora; a mesma venda não é lida de novo; sem número não zera", async () => {
    sobra = 30; await vigiarVendas(env, true, 30); // anota o que já existia
    saldo.set(40, 3); saldo.set(41, 0); vendas.push({ id: 900, situacao: 0, valor: "10", itens: [40, 41] }); chamadas = 0;
    expect(await vigiarVendas(env, true, 30)).toMatchObject({ chamadas: 4, vendas: 1, itens: 2, mudou: 2 }); expect([await no(40), await no(41)]).toEqual([3, 0]);
    expect(await vigiarVendas(env, true, 30)).toMatchObject({ chamadas: 1, vendas: 0 });
    vendas[0].situacao = 2; saldo.set(40, 4); expect((await vigiarVendas(env, true, 30)).mudou).toBe(1); // cancelou: volta o estoque
    vendas.push({ id: 901, situacao: 0, valor: "5", itens: [42] }); modo = "semnumero"; await vigiarVendas(env, true, 30); expect(await no(42)).toBe(5);
  });
  it("venda sem folga no limite fica para a próxima pergunta, não se perde", async () => {
    vendas.push({ id: 902, situacao: 0, valor: "7", itens: [43] }); saldo.set(43, 1);
    sobra = 3; await vigiarVendas(env, true, 3); expect(await no(43)).toBe(5); sobra = 30; await vigiarVendas(env, true, 30); expect(await no(43)).toBe(1);
  });
  it("com 14 chamadas por volta: 1 volta + perguntas a cada 10 s, dentro do limite", async () => {
    const f = N; N = 1355; sobra = 30; chamadas = 0; const r = await minutoOlistV3(env, async () => {}); N = f;
    expect(r.voltas).toBe(1); expect(r.perguntas).toBeGreaterThanOrEqual(4); expect(chamadas).toBeLessThanOrEqual(20);
  });
  it("venda nova já entra com a origem (PDV); a que ficou sem etiqueta é completada, e sem falta não gasta chamada", async () => {
    const origem = async (id: number) => (await env.DB.prepare("SELECT origem FROM olist_pedido_origem WHERE olist_id=?").bind(id).first())?.origem ?? null;
    vendas.length = 0; await por("olist3:vendas", "{}");
    vendas.push({ id: 950, situacao: 1, valor: 100, itens: [12], origemPedido: 1 });
    expect(await vigiarVendas(env, true, 30)).toMatchObject({ vendas: 1, chamadas: 3 }); expect(await origem(950)).toBe(1);
    await env.DB.prepare("INSERT INTO olist_pedidos (olist_id, numero, data, lido_em) VALUES (951, '951', ?, 'x')").bind(new Date(Date.now() - 86_400_000).toISOString().slice(0, 10)).run();
    vendas.push({ id: 951, situacao: 1, valor: 100, itens: [12], origemPedido: 1 });
    expect(await completarOrigens(env)).toBe(1); expect(await origem(951)).toBe(1);
    expect(await completarOrigens(env)).toBe(0);
  });
  it.each(["crescente", "decrescente"])("mais de 100 vendas sem origem e uma apagada no Olist: completa todas e não trava (lista %s)", async (ordem) => {
    const base = ordem === "crescente" ? 10_000 : 20_000, ontem = new Date(Date.now() - 86_400_000).toISOString().slice(0, 10), org = async (id: number) => (await env.DB.prepare("SELECT origem FROM olist_pedido_origem WHERE olist_id=?").bind(id).first())?.origem ?? null;
    const ids = Array.from({ length: 130 }, (_, k) => base + k), apagada = base + 500;
    for (const id of [...ids, apagada]) await env.DB.prepare("INSERT INTO olist_pedidos (olist_id, data, lido_em) VALUES (?,?,'2026-01-01T00:00:00.000Z')").bind(id, ontem).run();
    await env.DB.prepare("INSERT INTO olist_pedido_origem (olist_id, origem, em) VALUES (?,NULL,'x')").bind(base).run(); // linha com origem vazia também é refeita
    lista = ids.map((id) => ({ id, origemPedido: 1 })); if (ordem === "decrescente") lista.reverse();
    modo = "vazio"; expect(await completarOrigens(env)).toBe(1); expect(await org(apagada)).toBe(null); modo = "normal"; // vazio não marca nada
    let paginas = 0; for (let i = 0; i < 12; i++) paginas += await completarOrigens(env);
    expect(paginas).toBe(2); for (const id of ids) expect(await org(id)).toBe(1);
    expect(await org(apagada)).toBe(-1);
    lista = [{ id: apagada, origemPedido: 0 }]; vendas.length = 0; vendas.push({ id: apagada, situacao: 9, valor: 1, itens: [], origemPedido: 0 }); await vigiarVendas(env, true, 30);
    expect(await org(apagada)).toBe(0); lista = null; // reapareceu: vale a origem certa
  });
  it("só faz GET na v3", () => { expect([...metodos].filter((m) => m.endsWith("v3"))).toEqual(["GET v3"]); });
});
