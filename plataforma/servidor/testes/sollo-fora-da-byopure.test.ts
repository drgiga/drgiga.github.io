// 22/12 (Fernando): a Maca Peruana Negra (SOL013) é da marca Sollo, não Byopure. A migração 0023 deixa o banco igual ao site
// já publicado, sem conflito, e tira o produto do padrão dos parceiros e dos cupons de parceiro já salvos.
import { it, expect } from "vitest";
import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { ambiente } from "./ambiente";
import { importar, exportar } from "../src/catalogo";
import { mesclar } from "../src/mesclar";

const sql = (n: string) => readFileSync(resolve(__dirname, "../migrations/" + n), "utf8").replace(/--.*$/gm, "").split(/;\s*$/m).map((x) => x.trim()).filter(Boolean);
it("migração 0023: marca e nome Sollo, fora dos descontos de parceiro, sem conflito com o site", async () => {
  const { env, fim } = await ambiente();
  try {
    const antes = JSON.parse(readFileSync(resolve(__dirname, "./amostra/dados.json"), "utf8")), acha = (d: any) => d.produtos.find((x: any) => x.sku === "SOL013");
    Object.assign(acha(antes), { n: "Maca Peruana Negra 120 Capsulas / Byopure", b: "Byopure" });
    const comum = { codigo: "PRIMEIRA10", tipo: "percent", valor: 10, min: null, primeira: true, ativo: true };
    const cupom = (skus: string[], pcts?: any) => ({ codigo: "SAMUELNUTRI", tipo: "percent", valor: 20, min: null, primeira: false, ativo: true, skus, ...(pcts ? { pcts } : {}), pagina: { nome: "Samuel", titulo: "Indicação", marca: "Byopure" } });
    antes.config.cupons = [comum, cupom(["BYO10", "SOL013", "BYO74"], { SOL013: 12, BYO74: 15 })];
    const site = structuredClone(antes); Object.assign(acha(site), { n: "Maca Peruana Negra 120 Capsulas / Sollo", b: "Sollo" });
    await importar(env, antes, "teste");
    await env.DB.prepare("DELETE FROM parceiro_padrao").run(); for (const q of sql("0022_parceiro_padrao.sql").slice(1)) await env.DB.prepare(q).run();
    const padrao = async () => JSON.parse((await env.DB.prepare("SELECT valor FROM parceiro_padrao WHERE tipo='nutri'").first<any>())!.valor), p0 = await padrao();
    expect(p0.skus).toContain("SOL013");
    for (const q of sql("0023_sollo_fora_da_byopure.sql")) await env.DB.prepare(q).run();
    expect(await padrao()).toEqual({ ...p0, skus: p0.skus.filter((x: string) => x !== "SOL013") });
    const nosso = await exportar(env);
    expect(nosso.config.cupons).toEqual([comum, cupom(["BYO10", "BYO74"], { BYO74: 15 })]);
    expect(JSON.stringify(nosso.produtos)).toBe(JSON.stringify(site.produtos));
    expect(mesclar(antes, site, nosso, { estoqueDoOutro: false }).conflitos).toEqual([]);
  } finally { await fim(); }
}, 60_000);
