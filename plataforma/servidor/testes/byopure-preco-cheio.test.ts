// 22/12 (Fernando): linha Byopure com preço cheio e fora do "Leve mais". A migração deixa o banco igual ao site já
// publicado, publicar depois não traz a promoção de volta nem dá conflito, e nada fica na fila para o Olist.
import { describe, it, expect } from "vitest";
import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { ambiente } from "./ambiente";
import { importar, exportar } from "../src/catalogo";
import { mesclar } from "../src/mesclar";

const PROMO: Record<string, number> = { BYO20: 34999, BYO10: 24990, BYO18: 7999, BYO81: 11900 };
const CREATINAS = ["BYO025", "BYO48", "BYO024", "BYO17", "BYO556"];

describe("migração 0015: linha Byopure com preço cheio", () => {
  it("tira só as 4 promoções e as 5 creatinas, sem conflito ao publicar e sem nada para o Olist", async () => {
    const { env, fim } = await ambiente();
    try {
      const antes = JSON.parse(readFileSync(resolve(__dirname, "./amostra/dados.json"), "utf8"));
      for (const p of antes.produtos) if (PROMO[p.sku]) p.pp = PROMO[p.sku];
      const q = antes.config.descontoQuantidade;
      q.skus = [...CREATINAS, ...q.skus.filter((s: string) => !CREATINAS.includes(s))];
      const site = structuredClone(antes);
      for (const p of site.produtos) if (PROMO[p.sku]) p.pp = null;
      site.config.descontoQuantidade.skus = q.skus.filter((s: string) => !CREATINAS.includes(s));

      await importar(env, antes, "teste");
      const sql = readFileSync(resolve(__dirname, "../migrations/0015_byopure_preco_cheio.sql"), "utf8").replace(/--.*$/gm, "");
      for (const s of sql.split(";").map((x) => x.trim()).filter(Boolean)) await env.DB.prepare(s).run();

      const nosso = await exportar(env);
      expect(JSON.stringify(nosso)).toBe(JSON.stringify(site));
      for (const banco of [antes, nosso]) { // antes e depois da migração
        const r = mesclar(antes, site, banco, { estoqueDoOutro: false });
        expect(r.conflitos).toEqual([]);
        expect(JSON.stringify(r.dados)).toBe(JSON.stringify(site));
      }
      const linhas = (await env.DB.prepare("SELECT sku, promo_olist_status FROM produtos WHERE promo_local=1 ORDER BY sku").all()).results;
      expect(linhas).toEqual(["BYO10", "BYO18", "BYO20", "BYO81"].map((sku) => ({ sku, promo_olist_status: null })));
    } finally { await fim(); }
  }, 60_000);
});
