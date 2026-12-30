// 25/12 (Fernando, cartão "Mudar os cinco"): a migração 0044 muda só a categoria destes 5 produtos e a publicação leva ao site sem conflito.
import { it, expect } from "vitest";
import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { ambiente } from "./ambiente";
import { importar, exportar } from "../src/catalogo";
import { mesclar } from "../src/mesclar";

type Raw = Record<string, any>;
const ler = (n: string) => readFileSync(resolve(__dirname, n), "utf8");
const DE_PARA: Record<string, [string, string]> = {
  ATL0061: ["saude-vitaminas", "peso-picolinato-cromo"], MD013: ["saude-vitaminas", "peso-picolinato-cromo"], ATL0103: ["saude-vitaminas", "saude-multivitaminico"],
  VIT019: ["saude-vitaminas", "saude-probioticos"], OR110: ["hormonal-outros", "hormonal-tribulus"],
};
const migrar = async (env: any) => { for (const s of ler("../migrations/0044_cinco_na_categoria_certa.sql").replace(/^--.*$/gm, "").split(";").map((x) => x.trim()).filter(Boolean)) await env.DB.prepare(s).run(); };

it("migração 0044: só a categoria dos 5 muda, e quem o dono já moveu fica onde está", async () => {
  const { env, fim } = await ambiente();
  try {
    const site: Raw = JSON.parse(readFileSync(process.env.DADOS_DO_AR || resolve(__dirname, "./amostra/dados.json"), "utf8")), acha = (d: Raw, s: string) => d.produtos.find((p: Raw) => p.sku === s);
    site.config.cupons = site.config.cupons?.filter((c: Raw) => !c.selo); // cupom cifrado do ar só abre no banco de verdade
    for (const [s, [de]] of Object.entries(DE_PARA)) acha(site, s).c = de;
    const esperado = structuredClone(site);
    for (const [s, [, para]] of Object.entries(DE_PARA)) acha(esperado, s).c = para;
    acha(site, "MD013").c = acha(esperado, "MD013").c = "peso-termogenico"; // este o dono já tinha trocado
    await importar(env, site, "teste"); await migrar(env);
    const { dados, conflitos } = mesclar(site, site, await exportar(env), { estoqueDoOutro: false }) as Raw;
    expect(conflitos).toEqual([]);
    expect(dados).toEqual(esperado);
    // as subcategorias de destino existem na loja
    const chaves = dados.config.categorias.flatMap((c: Raw) => (c.subcategorias ?? []).map((s: Raw) => s.chave));
    for (const [, para] of Object.values(DE_PARA)) expect(chaves).toContain(para);
  } finally { await fim(); }
}, 60_000);
