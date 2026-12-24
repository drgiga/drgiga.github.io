// Extras dos sabores: esconder só no site, ordem, foto própria (Fernando, 20/12).
import { describe, it, expect, beforeAll, afterAll } from "vitest";
import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { ambiente } from "./ambiente";
import { importar, exportar } from "../src/catalogo";
import { salvarVariacoes, fotoVariacao, arquivosPendentes } from "../src/variacoes";

const dados = JSON.parse(readFileSync(resolve(__dirname, "./amostra/dados.json"), "utf8"));
const p = dados.produtos.find((x: any) => x.v?.length >= 3);
const rot = p.v.map((v: any) => v.l);
let env: any, fim: any;
const noSite = async () => (await exportar(env)).produtos.find((x: any) => x.id === p.id);

beforeAll(async () => { ({ env, fim } = await ambiente()); await importar(env, dados, "teste"); }, 60_000);
afterAll(async () => fim?.());

describe("sabores no site", () => {
  it("esconder tira do site sem apagar; estoque continua no banco; mostrar de novo volta igual", async () => {
    await salvarVariacoes(env, p.id, { ocultos: [rot[0]] }, "dono");
    expect((await noSite()).v.map((v: any) => v.l)).toEqual(rot.slice(1));
    const r = await env.DB.prepare("SELECT estoque, ativo FROM variacoes WHERE produto_id=? AND rotulo=?").bind(p.id, rot[0]).first();
    expect(r).toEqual({ estoque: p.v[0].st, ativo: 0 });
    await salvarVariacoes(env, p.id, { ocultos: [] }, "dono");
    expect(JSON.stringify(await noSite())).toBe(JSON.stringify(p)); // volta byte a byte
  });
  it("não deixa esconder todos", async () => {
    await expect(salvarVariacoes(env, p.id, { ocultos: rot }, "dono")).rejects.toThrow(/pelo menos um/);
  });
  it("ordem nova vale no site; ordem incompleta ou repetida é recusada", async () => {
    const nova = [rot[1], rot[0], ...rot.slice(2)];
    await salvarVariacoes(env, p.id, { ordem: nova }, "dono");
    expect((await noSite()).v.map((v: any) => v.l)).toEqual(nova);
    await expect(salvarVariacoes(env, p.id, { ordem: [rot[0], rot[0], ...rot.slice(2)] }, "dono")).rejects.toThrow(/todos os sabores/);
    await expect(salvarVariacoes(env, p.id, { ordem: rot.slice(1) }, "dono")).rejects.toThrow(/todos os sabores/);
  });
  it("foto própria: guarda para subir na publicação; aparece no img do sabor; tirar volta a null", async () => {
    const png = "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==";
    const r = await fotoVariacao(env, p.id, rot[2], "data:image/png;base64," + png, "dono");
    expect(r.img).toMatch(new RegExp(`^v/${p.id}-[0-9a-f]{12}\\.png$`));
    expect(await arquivosPendentes(env)).toContain(r.img);
    expect((await noSite()).v.find((v: any) => v.l === rot[2]).img).toBe(r.img);
    await expect(fotoVariacao(env, p.id, rot[2], "data:text/html;base64,PGI+", "dono")).rejects.toThrow(/WebP, JPG ou PNG/);
    await fotoVariacao(env, p.id, rot[2], null, "dono");
    expect((await noSite()).v.find((v: any) => v.l === rot[2]).img).toBeNull();
  });
});
