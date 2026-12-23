// Leitura completa do estoque pela v3: rápida, e sem nunca zerar por engano. Olist simulado.
import { describe, it, expect, beforeAll, afterAll, beforeEach, vi } from "vitest";
import { ambiente } from "./ambiente";
import { cifrar } from "../src/olist";
import { minutoOlistV3, voltaOlistV3, voltasPorMinuto } from "../src/olist-v3-varredura";
import { releituraOlist } from "../src/olist-v2";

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
  it("modo sombra compara e não grava", async () => {
    saldo.set(9, 1); await por("olist3:leitura", "sombra"); await minutoOlistV3(env, async () => {});
    expect(JSON.parse(await est("olist3:volta"))).toMatchObject({ mudou: 1, gravou: false }); expect(await no(9)).toBe(5);
  });
  it("faz mais de uma volta por minuto quando cabe, e para quando o limite está sendo usado por outro sistema", async () => {
    await por("olist3:leitura", "ligado");
    const pausas: number[] = [];
    expect((await minutoOlistV3(env, async (ms) => { pausas.push(ms); })).voltas).toBe(voltasPorMinuto(30, 3)); expect(pausas.length).toBe(5);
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
  it("só faz GET na v3", () => { expect([...metodos].filter((m) => m.endsWith("v3"))).toEqual(["GET v3"]); });
});
