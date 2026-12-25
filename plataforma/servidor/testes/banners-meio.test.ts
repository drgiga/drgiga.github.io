// 23/12: a migração 0029 deixa o banco igual ao site já publicado (Whey 2W e, logo abaixo, ByoBeef) e não repete.
import { it, expect } from "vitest";
import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { ambiente } from "./ambiente";
import { importar, exportar } from "../src/catalogo";
import { mesclar } from "../src/mesclar";
import { validarBanners, validarBannersMeio } from "../src/validar";

const SQL = readFileSync(resolve(__dirname, "../migrations/0029_banners_meio.sql"), "utf8").replace(/--.*$/gm, "").trim();
const NOVO = JSON.parse(/'(\[\{.*\}\])'/.exec(SQL)![1]);
it("migração 0029: banners do meio iguais aos do site, sem conflito e sem repetir", async () => {
  const { env, fim } = await ambiente();
  try {
    const antes = JSON.parse(readFileSync(resolve(__dirname, "./amostra/dados.json"), "utf8")); delete antes.config.bannersMeio;
    const site = structuredClone(antes); site.config.bannersMeio = NOVO;
    await importar(env, antes, "teste");
    for (let i = 0; i < 2; i++) await env.DB.prepare(SQL).run();
    const nosso = await exportar(env);
    expect(nosso.config).toEqual(site.config);
    expect(mesclar(antes, site, nosso, { estoqueDoOutro: false }).conflitos).toEqual([]);
    expect(validarBannersMeio(NOVO)).toEqual(NOVO);
    for (const b of NOVO) { const p = antes.produtos.find((x: any) => String(x.id) === b.destinationValue); expect(p).toBeTruthy(); if (b.destinationFlavor) expect(p.v.map((v: any) => v.l)).toContain(b.destinationFlavor); }
    expect(() => validarBannersMeio([{ ...NOVO[0], arteDesktop: "https://fora/x.png" }])).toThrow("imagem inválida");
    expect(() => validarBannersMeio([NOVO[0], NOVO[0]])).toThrow("mesmo código");
    expect(() => validarBannersMeio(Array(5).fill(NOVO[0]))).toThrow("no máximo 4");
    expect(() => validarBanners(antes.config.bannersCampanha)).not.toThrow();
  } finally { await fim(); }
}, 60_000);
