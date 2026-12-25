// 24/12 (Fernando): marcas Vindix e Alphagenin separadas. A migração 0040 muda só a marca do Long Jack Tadapower (ALP09)
// a 0041 tira "/ Vindix" do nome de 4 Alphagenin e a 0042 corrige "Vindx" no nome do VDX12. A publicação leva as três mudanças ao site sem conflito.
import { it, expect } from "vitest";
import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { ambiente } from "./ambiente";
import { importar, exportar } from "../src/catalogo";
import { mesclar } from "../src/mesclar";

const ler = (n: string) => readFileSync(resolve(__dirname, n), "utf8");
const NOMES: Record<string, string> = { ALP01: "Man Intense Force 30ml", ALP02: "Man Intense Prime 30ml", ALP03: "Man Intense Virility 30ml", ALP04: "L Jack 100tbs" };
it("migrações 0040 a 0042: só a marca do Tadapower e os 5 nomes mudam, e chegam ao site", async () => {
  const { env, fim } = await ambiente();
  try {
    const site = JSON.parse(ler("./amostra/dados.json")), acha = (d: any) => d.produtos.find((x: any) => x.sku === "ALP09");
    acha(site).b = "Vindix";
    const nomear = (d: any, fim: string) => d.produtos.forEach((p: any) => { if (NOMES[p.sku]) p.n = `${NOMES[p.sku]} / Alphagenin${fim}`; });
    nomear(site, " / Vindix");
    const vdx12 = (d: any) => d.produtos.find((x: any) => x.sku === "VDX12");
    vdx12(site).n = "Moro Slim Lipo Day 60caps / Vindx";
    const esperado = structuredClone(site); acha(esperado).b = "Alphagenin"; nomear(esperado, ""); vdx12(esperado).n = "Moro Slim Lipo Day 60caps / Vindix";
    await importar(env, site, "teste");
    for (const m of ["0040_tadapower_alphagenin", "0041_alphagenin_nomes", "0042_vdx12_nome"]) await env.DB.prepare(ler(`../migrations/${m}.sql`).replace(/--.*$/gm, "").replace(";", "").trim()).run();
    const { dados, conflitos } = mesclar(site, site, await exportar(env), { estoqueDoOutro: false });
    expect(conflitos).toEqual([]);
    expect(dados.produtos).toEqual(esperado.produtos);
    const marcaDe = (inicio: string) => [...new Set(dados.produtos.filter((p: any) => String(p.sku).startsWith(inicio)).map((p: any) => p.b))];
    expect(marcaDe("ALP")).toEqual(["Alphagenin"]);
    expect(marcaDe("VDX")).toEqual(["Vindix"]);
    expect(dados.produtos.filter((p: any) => p.b === "Alphagenin" && /vindix/i.test(p.n))).toEqual([]);
  } finally { await fim(); }
}, 60_000);
