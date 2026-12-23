// Conectar o Olist pelo painel: link com state, volta ao painel com ok ou com o motivo do erro; conexão grava tokens.
import { describe, it, expect, beforeAll, afterAll, vi } from "vitest";
import { ambiente } from "./ambiente";
import worker from "../src/index";

let env: any, fim: any, cookie = "";
const DATAS: string[] = [];
const req = (path: string, init: any = {}) => worker.fetch(new Request("https://srv" + path, { ...init, headers: { "Content-Type": "application/json", ...(cookie ? { Cookie: cookie } : {}), ...(init.headers ?? {}) } }), env);
beforeAll(async () => {
  ({ env, fim } = await ambiente({ SETUP_TOKEN: "x-setup-token-teste", OLIST_CLIENT_ID: "cid", OLIST_CLIENT_SECRET: "csec", CHAVE_CRIPTO: "k".repeat(48) }));
  await req("/api/admin/instalar", { method: "POST", body: JSON.stringify({ setup: "x-setup-token-teste", nome: "Dono", email: "d@exemplo.com", senha: "Senha-forte-123" }) });
  const e = await req("/api/admin/entrar", { method: "POST", body: JSON.stringify({ email: "d@exemplo.com", senha: "Senha-forte-123" }) });
  cookie = e.headers.get("Set-Cookie")!.split(";")[0];
  vi.stubGlobal("fetch", async (url: any, init?: any) => {
    if (String(url).endsWith("/token")) { expect(String(init.body)).toContain("code=codigo-ok"); return Response.json({ access_token: "a", refresh_token: "r", expires_in: 14400, refresh_expires_in: 86400 }); }
    const u = String(url);
    if (u.includes("/public-api/v3/estoque")) {
      expect(init?.headers?.Authorization).toBe("Bearer a");
      if (u.includes("limit=1&") || u.endsWith("limit=1")) return Response.json({ itens: [], paginacao: { total: 763 } });
      if (u.includes("dataAlteracao=")) { DATAS.push(decodeURIComponent(u.split("dataAlteracao=")[1].split("&")[0])); return Response.json({ itens: [{ idProduto: 11, saldo: 5, depositos: [{ id: 1, saldo: 5 }] }, { idProduto: 12, saldo: 2, depositos: [] }, { idProduto: 99, saldo: 1 }], paginacao: { total: 3 } }); }
    }
    throw new Error("rede inesperada: " + url);
  });
});
afterAll(async () => { vi.unstubAllGlobals(); await fim?.(); });

describe("conectar o Olist pelo painel", () => {
  it("painel vê que o aplicativo existe e ainda não conectou", async () => {
    const i: any = await (await req("/api/admin/integracoes")).json();
    expect(i.olist).toMatchObject({ app: true, conectado: false });
  });
  it("link vencido volta ao painel com o motivo", async () => {
    const r = await req("/api/olist/retorno?code=x&state=inventado");
    expect(r.status).toBe(302);
    expect(r.headers.get("Location")).toMatch(/\/painel\/\?olist=erro&m=Link/);
  });
  it("fluxo completo EM TESTE (23/12): autoriza, guarda o token à parte, faz a prova de leitura e não acorda o caminho antigo", async () => {
    await env.DB.prepare("INSERT INTO olist_itens (olist_id, codigo, tipo, saldo, lido_em) VALUES (11,'A','N',5,'x'),(12,'B','N',3,'x')").run();
    const { url } = (await (await req("/api/admin/olist/conectar")).json()) as any;
    const u = new URL(url);
    expect(u.searchParams.get("client_id")).toBe("cid");
    const r = await req(`/api/olist/retorno?code=codigo-ok&state=${u.searchParams.get("state")}`);
    expect(r.headers.get("Location")).toBe("https://srv/painel/?olist=teste");
    expect(await env.KV.get("olist:tokens")).toBeNull(); // nada do caminho antigo (preço/estoque/fila) liga
    expect(await env.KV.get("olist3:teste")).toBeTruthy();
    const i: any = await (await req("/api/admin/integracoes")).json();
    expect(i.olist).toMatchObject({ conectado: true, v3: "teste" });
    const p = JSON.parse((await env.DB.prepare("SELECT valor FROM estado_sync WHERE chave='olist3:prova'").first()).valor);
    expect(p).toMatchObject({ ok: true, totalSemFiltro: 763, mudados24h: 3, mudados2h: 3, comDepositos: 1, conferidos: 3, iguaisV2: 1, diferentesV2: 1, semParV2: 1 });
    for (const d of DATAS) expect(d).toMatch(/^\d{4}-\d\d-\d\d \d\d:\d\d:\d\d$/);
  });
  it("a cada minuto: o que mudou no Olist (v3) vai para a frente da releitura, com 2 min de folga", async () => {
    const { mudancasOlistV3, horaOlist } = await import("../src/olist-v3-prova");
    const desde = Date.now() - 60_000;
    await env.DB.prepare("INSERT INTO estado_sync (chave, valor, em) VALUES ('olist3:desde', ?, 'x') ON CONFLICT(chave) DO UPDATE SET valor=excluded.valor").bind(new Date(desde).toISOString()).run();
    DATAS.length = 0;
    expect(await mudancasOlistV3(env)).toBe(1);
    expect(DATAS).toEqual([horaOlist(desde - 120_000)]);
    const fila = JSON.parse((await env.DB.prepare("SELECT valor FROM estado_sync WHERE chave='olist2:reler'").first()).valor);
    expect(fila).toEqual(["#11", "#12", "#99"]);
    expect(Date.parse((await env.DB.prepare("SELECT valor FROM estado_sync WHERE chave='olist3:desde'").first()).valor)).toBeGreaterThan(desde);
  });
});
