// Auditoria 21/12 (F-019, F-020): escrita no Olist sem duplicar lançamento e sem promoção de R$ 0.
// Olist simulado; nada sai da máquina.
import { describe, it, expect, beforeAll, afterAll, vi } from "vitest";
import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { ambiente } from "./ambiente";
import { importar } from "../src/catalogo";
import { ajustarEstoque, enviarPendentes, mudarPromocao, enviarPromosPendentes, listarIncertos, resolverIncerto } from "../src/estoque";
import { sincronizarDoOlist, cifrar, olist } from "../src/olist";

const dados = JSON.parse(readFileSync(resolve(__dirname, "./amostra/dados.json"), "utf8"));
let env: any, fim: any;
const simples = dados.produtos.find((p: any) => !p.v?.length && p.st != null && p.at !== false && p.pp == null);
let posts = 0, respostaPost = 502, getsFalhos = 0;
const puts: any[] = [];

beforeAll(async () => {
  ({ env, fim } = await ambiente({ CHAVE_CRIPTO: "chave-de-teste-com-mais-de-32-caracteres!!", OLIST_CLIENT_ID: "x", OLIST_CLIENT_SECRET: "y", OLIST_V3: "ligado", OLIST_ESCRITA: "ligado" }));
  await importar(env, dados, "teste");
  await env.KV.put("olist:tokens", await cifrar(env, JSON.stringify({ access: "tok", refresh: "r", expira: Date.now() + 3600_000 })));
  vi.stubGlobal("fetch", async (url: any, init?: any) => {
    const u = String(url), metodo = init?.method ?? "GET";
    if (metodo === "POST" && u.includes("/estoque/")) { posts++; return new Response("{}", { status: respostaPost }); }
    if (metodo === "PUT" && u.includes("/preco")) { puts.push(JSON.parse(init.body)); return new Response("{}"); }
    if (u.includes("/produtos?")) return new Response(JSON.stringify({ itens: [{ id: 777, sku: simples.sku, tipoVariacao: "N", precos: { preco: simples.pr / 100, precoPromocional: null, precoCusto: 10 } }], paginacao: { total: 1 } }));
    if (u.includes("/estoque/777")) { if (getsFalhos-- > 0) return new Response("{}", { status: 503 }); return new Response(JSON.stringify({ disponivel: 5, saldo: 5 })); }
    return new Response("{}", { status: 404 });
  });
  await sincronizarDoOlist(env, "aplicar", { estoque: true, precos: false }, "dono");
}, 60_000);
afterAll(async () => fim?.());

describe("F-019 lançamento de estoque no Olist não duplica", () => {
  it("POST com 502: uma chamada só, fica 'incerto' e não reenvia sozinho", async () => {
    await ajustarEstoque(env, { produtoId: simples.id, modo: "E", quantidade: 2, motivo: "teste" }, "dono");
    const r = await enviarPendentes(env);
    expect(posts).toBe(1);
    expect(r.enviados).toBe(0);
    const inc = await listarIncertos(env);
    expect(inc.length).toBe(1);
    await enviarPendentes(env); // cron seguinte
    expect(posts).toBe(1);      // não mandou de novo
  });
  it("a loja decide: 'já gravado' fecha sem reenviar; 'reenviar' manda uma vez", async () => {
    const [m] = await listarIncertos(env) as any[];
    respostaPost = 200;
    await resolverIncerto(env, m.id, "reenviar", "dono");
    await enviarPendentes(env);
    expect(posts).toBe(2);
    expect((await listarIncertos(env)).length).toBe(0);
    respostaPost = 502;
    await ajustarEstoque(env, { produtoId: simples.id, modo: "S", quantidade: 1, motivo: "teste 2" }, "dono");
    await enviarPendentes(env);
    const [m2] = await listarIncertos(env) as any[];
    await resolverIncerto(env, m2.id, "ja_gravado", "dono");
    await enviarPendentes(env);
    expect(posts).toBe(3);
    await expect(resolverIncerto(env, m2.id, "reenviar", "dono")).rejects.toThrow();
  });
  it("leitura (GET) com 503 continua tentando de novo", async () => {
    getsFalhos = 1; // espera real de 1,6 s antes da nova tentativa
    const r = await olist(env, "GET", "/estoque/777");
    expect(r.disponivel).toBe(5);
  });
});

describe("F-020 tirar promoção manda null, não 0", () => {
  it("promoção removida vai como precoPromocional null", async () => {
    await mudarPromocao(env, simples.id, Math.round(simples.pr * 0.9), false, "dono");
    await enviarPromosPendentes(env);
    await mudarPromocao(env, simples.id, null, false, "dono");
    await enviarPromosPendentes(env);
    expect(puts.at(-2).precoPromocional).toBeGreaterThan(0);
    expect(puts.at(-1).precoPromocional).toBeNull();
  });
});
