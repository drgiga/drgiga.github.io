// 22/12 (Fernando): reajuste de 9 produtos da linha Byopure. O banco fica igual ao site publicado, sem conflito ao
// publicar, com o preço travado contra a leitura do Olist (o bloqueio em si é testado em byopure-precos-da-marca).
import { it, expect } from "vitest";
import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { ambiente } from "./ambiente";
import { importar, exportar } from "../src/catalogo";
import { mesclar } from "../src/mesclar";

it("migração 0021: muda só os 9 preços e trava contra o Olist", async () => {
  const sql = readFileSync(resolve(__dirname, "../migrations/0021_byopure_reajuste.sql"), "utf8");
  const linhas = [...sql.matchAll(/SET preco=(\d+), preco_local=1 WHERE sku='([^']+)'; -- antes (\d+)/g)].map((m) => ({ sku: m[2], novo: +m[1], antes: +m[3] }));
  expect(linhas.length).toBe(9);
  const { env, fim } = await ambiente();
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
    const travados = (await env.DB.prepare("SELECT sku FROM produtos WHERE preco_local=1").all()).results.map((x: any) => x.sku).sort();
    expect(travados).toEqual(linhas.map((l) => l.sku).sort());
  } finally { await fim(); }
}, 60_000);
