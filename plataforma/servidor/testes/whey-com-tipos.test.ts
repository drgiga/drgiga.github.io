// 24/12 (Fernando, "Sim, organizar assim"): Concentrado, Isolado, 3W e Salgado viram tipos de Whey Protein e Zero Lactose vira característica.
// A migração 0043 muda só a categoria dos produtos listados: preço, estoque, nome e objetivo de cada produto ficam iguais.
import { it, expect } from "vitest";
import { readFileSync, writeFileSync } from "node:fs";
import { resolve } from "node:path";
import { ambiente } from "./ambiente";
import { importar, exportar } from "../src/catalogo";
import { mesclar } from "../src/mesclar";

type Raw = Record<string, any>;
const ler = (n: string) => readFileSync(resolve(__dirname, n), "utf8");
const DE_FORA = process.env.DADOS_DO_AR; // conferir com o dados.json do ar: DADOS_DO_AR=/caminho (SAIDA_DADOS=/caminho guarda o resultado)
const migrar = async (env: any) => {
  for (const s of ler("../migrations/0043_whey_com_tipos.sql").replace(/^--.*$/gm, "").split(";").map((x) => x.trim()).filter(Boolean)) await env.DB.prepare(s).run();
};
/** Objetivos em que o produto entra: a mesma conta da loja (inGoal) e do painel (objsLoja). */
const objetivos = (d: Raw, p: Raw) => d.config.objetivos.filter((o: Raw) => {
  const c = d.config.curadoriaObjetivos;
  if (c.incluirManual[o.chave]?.includes(p.id)) return true;
  if (c.excluirManual[o.chave]?.includes(p.id)) return false;
  return o.categorias.includes(p.c) || (o.chave === "massa-muscular" && /beta alanina/.test(p.n.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().replace(/[^a-z0-9]+/g, " ")));
}).map((o: Raw) => o.chave).join();

it("migração 0043: tipos dentro do whey, zero lactose como marca, e nada mais muda", async () => {
  const { env, fim } = await ambiente();
  try {
    const site = JSON.parse(DE_FORA ? readFileSync(DE_FORA, "utf8") : ler("./amostra/dados.json"));
    await importar(env, site, "teste");
    await migrar(env);
    const { dados, conflitos } = mesclar(site, site, await exportar(env), { estoqueDoOutro: false }) as Raw;
    if (process.env.SAIDA_DADOS) writeFileSync(process.env.SAIDA_DADOS, JSON.stringify(dados));
    expect(conflitos).toEqual([]);
    // produtos: só a categoria mudou, e só dentro de Proteínas
    expect(dados.produtos.map((p: Raw) => ({ ...p, c: 0 }))).toEqual(site.produtos.map((p: Raw) => ({ ...p, c: 0 })));
    const antes = new Map<number, Raw>(site.produtos.map((p: Raw) => [p.id, p]));
    for (const p of dados.produtos) if (p.c !== antes.get(p.id)!.c) expect([p.c, antes.get(p.id)!.c].every((k: string) => k.startsWith("proteinas-"))).toBe(true);
    // objetivo de cada produto igual ao de antes
    expect(dados.produtos.map((p: Raw) => [p.sku, objetivos(dados, p)])).toEqual(site.produtos.map((p: Raw) => [p.sku, objetivos(site, p)]));
    // ninguém ficou sem tipo nem preso na marca
    const de = (k: string) => dados.produtos.filter((p: Raw) => p.c === k).map((p: Raw) => p.sku).sort();
    expect([de("proteinas-whey"), de("proteinas-zero-lactose")]).toEqual([[], []]);
    expect(de("proteinas-3w")).toEqual(["ADP008", "ATL002", "ATL019"]);
    expect(de("proteinas-carne")).toEqual(["BYO04", "BYO37", "NM0321"]);
    expect(de("proteinas-isolado-hidrolisado")).toEqual(["ATL009", "BYO01", "BYO02", "BYO10", "BYO20", "MD005", "VIT005"]);
    const zero = site.produtos.filter((p: Raw) => p.c === "proteinas-zero-lactose").map((p: Raw) => p.sku);
    expect(dados.config.subcategoriasExtrasPorSku).toEqual(Object.fromEntries([...zero, "ATL028"].map((s: string) => [s, ["proteinas-zero-lactose"]])));
    // categorias: nenhuma chave sumiu (os links continuam) e as outras categorias ficaram iguais
    const [prot, ...resto] = dados.config.categorias, [protA, ...restoA] = site.config.categorias, ch = (c: Raw) => c.subcategorias.map((s: Raw) => s.chave);
    expect(resto).toEqual(restoA);
    expect(ch(prot)).toEqual(expect.arrayContaining(ch(protA)));
    expect(prot.subcategorias.map((s: Raw) => [s.rotulo, s.grupo ?? "", !!s.marca])).toEqual([["Whey Protein", "", false], ["Concentrado", "proteinas-whey", false], ["Isolado/Hidrolisado", "proteinas-whey", false], ["3W", "proteinas-whey", false], ["Salgado", "proteinas-whey", false], ["Blends", "", false], ["Proteína da Carne", "", false], ["Hipercalórico", "", false], ["Zero Lactose", "", true]]);
    // o resto da configuração não mudou
    for (const k of Object.keys(site.config)) if (!["categorias", "objetivos", "curadoriaObjetivos", "subcategoriasExtrasPorSku", ...(DE_FORA ? ["cupons"] : [])].includes(k)) // no ar os cupons vêm selados
      expect(dados.config[k]).toEqual(site.config[k]);
    // rodar de novo não duplica nada nos objetivos
    await migrar(env);
    expect((await exportar(env)).config.objetivos).toEqual(dados.config.objetivos);
  } finally { await fim(); }
}, 60_000);

it("migração 0043 não mexe numa loja sem essas categorias", async () => {
  const { env, fim } = await ambiente();
  try {
    const loja = JSON.parse(ler("./amostra/dados.json"));
    loja.config.categorias = loja.config.categorias.filter((c: Raw) => c.chave !== "proteinas"); loja.produtos = loja.produtos.filter((p: Raw) => !String(p.c).startsWith("proteinas"));
    await importar(env, loja, "teste"); const antes = await exportar(env);
    await migrar(env);
    expect(await exportar(env)).toEqual(antes);
  } finally { await fim(); }
}, 60_000);
