// 22/12 (Fernando): linha Byopure com os preços do site da marca. O banco fica igual ao site publicado e a leitura
// do Olist não traz o preço antigo de volta (preco_local=1); os outros produtos seguem o Olist.
import { describe, it, expect, vi, afterEach } from "vitest";
import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { ambiente } from "./ambiente";
import { importar, exportar } from "../src/catalogo";
import { mesclar } from "../src/mesclar";
import { cifrar, sincronizarDoOlist } from "../src/olist";

const sql = readFileSync(resolve(__dirname, "../migrations/0017_byopure_precos_da_marca.sql"), "utf8");
const linhas = [...sql.matchAll(/SET preco=(\d+), preco_local=1 WHERE sku='([^']+)'; -- antes (\d+)/g)].map((m) => ({ sku: m[2], novo: +m[1], antes: +m[3] }));
afterEach(() => vi.unstubAllGlobals());

describe("migração 0017: preços da marca Byopure", () => {
  it("deixa o banco igual ao site, sem conflito ao publicar, e o Olist não traz o preço antigo", async () => {
    expect(linhas.length).toBe(32);
    const { env, fim } = await ambiente({ CHAVE_CRIPTO: "chave-de-teste-com-mais-de-32-caracteres!!", OLIST_CLIENT_ID: "x", OLIST_CLIENT_SECRET: "y", OLIST_V3: "ligado" });
    try {
      const antes = JSON.parse(readFileSync(resolve(__dirname, "./amostra/dados.json"), "utf8"));
      for (const l of linhas) { const p = antes.produtos.find((x: any) => x.sku === l.sku); p.pr = l.antes; p.pp = null; }
      const site = structuredClone(antes);
      for (const l of linhas) site.produtos.find((x: any) => x.sku === l.sku).pr = l.novo;
      await importar(env, antes, "teste");
      for (const l of sql.split("\n").filter((x) => x.startsWith("UPDATE"))) await env.DB.prepare(l.replace(/; --.*$/, "")).run();
      const nosso = await exportar(env);
      expect(JSON.stringify(nosso)).toBe(JSON.stringify(site));
      expect(mesclar(antes, site, nosso, { estoqueDoOutro: false }).conflitos).toEqual([]);

      const outro = antes.produtos.find((p: any) => !p.v?.length && p.pp == null && !linhas.some((l) => l.sku === p.sku));
      await env.KV.put("olist:tokens", await cifrar(env, JSON.stringify({ access: "tok", refresh: "r", expira: Date.now() + 3600_000 })));
      const itens = [{ id: 1, sku: "BYO04", tipoVariacao: "N", precos: { preco: 199.87 } }, { id: 2, sku: outro.sku, tipoVariacao: "N", precos: { preco: outro.pr / 100 + 10 } }];
      vi.stubGlobal("fetch", async (_u: any, init?: any) => {
        expect(init?.method ?? "GET").toBe("GET"); // nada é gravado no Olist
        return new Response(JSON.stringify({ itens, paginacao: { total: 2 } }));
      });
      await sincronizarDoOlist(env, "aplicar", { estoque: false, precos: true }, "teste");
      const preco = async (sku: string) => (await env.DB.prepare("SELECT preco FROM produtos WHERE sku=?").bind(sku).first()).preco;
      expect(await preco("BYO04")).toBe(29990);
      expect(await preco(outro.sku)).toBe(outro.pr + 1000);
    } finally { await fim(); }
  }, 60_000);
});
