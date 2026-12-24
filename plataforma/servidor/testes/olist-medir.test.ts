// Medição do Olist: só lê, só dentro da janela, e nunca muda saldo nem loja.
import { describe, it, expect, beforeAll, afterAll, vi } from "vitest";
import { ambiente } from "./ambiente";
import { cifrar } from "../src/olist";
import { medirOlist } from "../src/olist-v3-medir";

let env: any, fim: any; const metodos: string[] = []; let v3 = 0;
const est = async (k: string) => (await env.DB.prepare("SELECT valor FROM estado_sync WHERE chave=?").bind(k).first())?.valor ?? null;
const por = (k: string, v: string) => env.DB.prepare("INSERT INTO estado_sync (chave, valor, em) VALUES (?,?,'x') ON CONFLICT(chave) DO UPDATE SET valor=excluded.valor").bind(k, v).run();
beforeAll(async () => {
  ({ env, fim } = await ambiente({ CHAVE_CRIPTO: "k".repeat(48), OLIST_CLIENT_ID: "x", OLIST_CLIENT_SECRET: "y", OLIST_TOKEN: "t" }));
  await env.KV.put("olist3:teste", await cifrar(env, JSON.stringify({ access: "a", refresh: "r", expira: Date.now() + 3_600_000 })));
  for (let i = 1; i <= 250; i++) await env.DB.prepare("INSERT INTO olist_itens (olist_id, codigo, tipo, saldo, reservado, saldo_em, lido_em) VALUES (?,?,'N',?,0,'2026-12-23T10:00:00Z','x')").bind(i, "S" + i, i % 7).run();
  vi.stubGlobal("fetch", async (url: any, init?: any) => {
    const u = new URL(String(url)); metodos.push(u.host.includes("tiny") && u.pathname.includes("/api2/") ? "V2" : init?.method ?? "GET");
    if (u.pathname.includes("/api2/")) return Response.json({ retorno: { status: "OK", produto: { saldo: 1 } } });
    v3++;
    const h = { "X-RateLimit-Limit": "30", "X-RateLimit-Remaining": String(30 - v3), "X-RateLimit-Reset": "20" };
    if (u.pathname.endsWith("/pedidos")) return Response.json({ itens: [], paginacao: { total: 0 } }, { headers: h });
    if (u.pathname.endsWith("/estoque")) {
      const lim = Math.min(100, Number(u.searchParams.get("limit"))), off = Number(u.searchParams.get("offset") ?? 0);
      const itens = []; for (let i = off + 1; i <= Math.min(250, off + lim); i++) itens.push({ idProduto: i, saldo: i === 9 ? 99 : i % 7, reservado: 0 });
      return Response.json({ itens, paginacao: { limit: lim, offset: off, total: 250 } }, { headers: h });
    }
    return Response.json({ saldo: 1 }, { headers: h });
  });
}, 60_000);
afterAll(async () => { vi.unstubAllGlobals(); await fim?.(); });

describe("medição do Olist", () => {
  it("fora da janela não chama o Olist", async () => { expect(await medirOlist(env)).toBe(false); expect(metodos.length).toBe(0); });
  it("1º minuto: perguntas; depois: varredura completa, comparada e sem gravar saldo", async () => {
    const antes = await env.DB.prepare("SELECT SUM(saldo) s FROM olist_itens").first();
    await por("olist3:medir", new Date(Date.now() + 60_000).toISOString());
    await medirOlist(env);
    const m = JSON.parse(await est("olist3:medidaUma"));
    expect(m.pagina1500.n).toBe(100); expect(m.limiteV2V3.antes - m.limiteV2V3.depois).toBe(1); expect(m.pedidoInexistente.total).toBe(0);
    await medirOlist(env);
    const [v] = JSON.parse(await est("olist3:medidas"));
    expect(v).toMatchObject({ chamadas: 3, lidos: 250, iguais: 249, nDifs: 1, faltam: 0 }); expect(v.difs[0]).toMatchObject({ id: 9, v3: 99 });
    expect(await env.DB.prepare("SELECT SUM(saldo) s FROM olist_itens").first()).toEqual(antes);
    expect(new Set(metodos)).toEqual(new Set(["GET", "V2"])); // nenhuma gravação na v3
  });
});
