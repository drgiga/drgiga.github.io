// 25/12 (Fernando): a migração 0045 põe marca nas creatinas e no Jack3d e guarda a Vitamina Ioi e o whey Level Up na categoria certa, escondidos.
import { it, expect } from "vitest";
import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { ambiente } from "./ambiente";
import { importar, exportar } from "../src/catalogo";
import { mesclar } from "../src/mesclar";

type Raw = Record<string, any>;
const ler = (n: string) => readFileSync(resolve(__dirname, n), "utf8");
const MUDA: Record<string, Raw> = {
  BTD001: { b: "Under Labz" }, UND521: { b: "Under Labz" }, JK01: { b: "USP Labs" },
  DRG004: { b: "Empire Labz", c: "peso-termogenico", at: false, pc: false }, LEV01: { c: "proteinas-concentrado", at: false, pc: false },
};
const migrar = async (env: any) => { for (const s of ler("../migrations/0045_suplementos_sem_marca.sql").replace(/^--.*$/gm, "").split(";").map((x) => x.trim()).filter(Boolean)) await env.DB.prepare(s).run(); };

it("migração 0045: só esses campos dos 5 mudam, e quem o dono já arrumou fica como está", async () => {
  const { env, fim } = await ambiente();
  try {
    const site: Raw = JSON.parse(readFileSync(process.env.DADOS_DO_AR || resolve(__dirname, "./amostra/dados.json"), "utf8")), acha = (d: Raw, s: string) => d.produtos.find((p: Raw) => p.sku === s);
    site.config.cupons = site.config.cupons?.filter((c: Raw) => !c.selo); // cupom cifrado do ar só abre no banco de verdade
    for (const s of Object.keys(MUDA)) acha(site, s).b = "";
    for (const s of ["DRG004", "LEV01"]) Object.assign(acha(site, s), { c: "outros", at: true, pc: true });
    acha(site, "JK01").b = "Marca do dono"; // já arrumado à mão
    const esperado = structuredClone(site);
    for (const [s, x] of Object.entries(MUDA)) if (s !== "JK01") Object.assign(acha(esperado, s), x);
    await importar(env, site, "teste"); await migrar(env); await migrar(env); // rodar de novo não muda nada
    const { dados, conflitos } = mesclar(site, site, await exportar(env), { estoqueDoOutro: false }) as Raw;
    expect(conflitos).toEqual([]);
    expect(dados).toEqual(esperado);
    const chaves = dados.config.categorias.flatMap((c: Raw) => (c.subcategorias ?? []).map((s: Raw) => s.chave));
    for (const x of Object.values(MUDA)) if (x.c) expect(chaves).toContain(x.c);
    for (const s of ["BTD001", "UND521"]) expect(acha(dados, s).v).toEqual([]); // produto simples, sem variação
  } finally { await fim(); }
}, 60_000);
