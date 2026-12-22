// Conectar o Olist pelo painel: link com state, volta ao painel com ok ou com o motivo do erro; conexão grava tokens.
import { describe, it, expect, beforeAll, afterAll, vi } from "vitest";
import { ambiente } from "./ambiente";
import worker from "../src/index";

let env: any, fim: any, cookie = "";
const req = (path: string, init: any = {}) => worker.fetch(new Request("https://srv" + path, { ...init, headers: { "Content-Type": "application/json", ...(cookie ? { Cookie: cookie } : {}), ...(init.headers ?? {}) } }), env);
beforeAll(async () => {
  ({ env, fim } = await ambiente({ SETUP_TOKEN: "x-setup-token-teste", OLIST_CLIENT_ID: "cid", OLIST_CLIENT_SECRET: "csec", CHAVE_CRIPTO: "k".repeat(48) }));
  await req("/api/admin/instalar", { method: "POST", body: JSON.stringify({ setup: "x-setup-token-teste", nome: "Dono", email: "d@exemplo.com", senha: "Senha-forte-123" }) });
  const e = await req("/api/admin/entrar", { method: "POST", body: JSON.stringify({ email: "d@exemplo.com", senha: "Senha-forte-123" }) });
  cookie = e.headers.get("Set-Cookie")!.split(";")[0];
  vi.stubGlobal("fetch", async (url: any, init?: any) => {
    if (String(url).endsWith("/token")) { expect(String(init.body)).toContain("code=codigo-ok"); return Response.json({ access_token: "a", refresh_token: "r", expires_in: 14400, refresh_expires_in: 86400 }); }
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
  it("fluxo completo: link do Olist, autoriza, volta ao painel conectado", async () => {
    const { url } = (await (await req("/api/admin/olist/conectar")).json()) as any;
    const u = new URL(url);
    expect(u.searchParams.get("client_id")).toBe("cid");
    const r = await req(`/api/olist/retorno?code=codigo-ok&state=${u.searchParams.get("state")}`);
    expect(r.headers.get("Location")).toBe("https://srv/painel/?olist=ok");
    const i: any = await (await req("/api/admin/integracoes")).json();
    expect(i.olist.conectado).toBe(true);
  });
});
