// 24/12 (Fernando): marcas Vindix e Alphagenin separadas. A migração 0040 muda só a marca do Long Jack Tadapower (ALP09)
// e a publicação leva essa mudança ao site sem conflito.
import { it, expect } from "vitest";
import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { ambiente } from "./ambiente";
import { importar, exportar } from "../src/catalogo";
import { mesclar } from "../src/mesclar";

const ler = (n: string) => readFileSync(resolve(__dirname, n), "utf8");
it("migração 0040: só a marca do Tadapower muda, e chega ao site", async () => {
  const { env, fim } = await ambiente();
  try {
    const site = JSON.parse(ler("./amostra/dados.json")), acha = (d: any) => d.produtos.find((x: any) => x.sku === "ALP09");
    acha(site).b = "Vindix";
    const esperado = structuredClone(site); acha(esperado).b = "Alphagenin";
    await importar(env, site, "teste");
    await env.DB.prepare(ler("../migrations/0040_tadapower_alphagenin.sql").replace(/--.*$/gm, "").replace(";", "").trim()).run();
    const { dados, conflitos } = mesclar(site, site, await exportar(env), { estoqueDoOutro: false });
    expect(conflitos).toEqual([]);
    expect(dados.produtos).toEqual(esperado.produtos);
    const marcaDe = (inicio: string) => [...new Set(dados.produtos.filter((p: any) => String(p.sku).startsWith(inicio)).map((p: any) => p.b))];
    expect(marcaDe("ALP")).toEqual(["Alphagenin"]);
    expect(marcaDe("VDX")).toEqual(["Vindix"]);
  } finally { await fim(); }
}, 60_000);
