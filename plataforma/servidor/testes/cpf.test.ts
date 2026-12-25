// CPF opcional no checkout (23/12): guarda só no banco, nunca recusa a venda, não troca em silêncio, casa com o Olist.
import { describe, it, expect, beforeAll, afterAll } from "vitest";
import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { ambiente } from "./ambiente";
import worker from "../src/index";
import { importar, exportar } from "../src/catalogo";
import { clientesCompletos } from "../src/financeiro";
import { cpfValido } from "../src/cpf";

const dados = JSON.parse(readFileSync(resolve(__dirname, "./amostra/dados.json"), "utf8"));
const prod = dados.produtos.find((p: any) => p.at !== false && !p.v?.length);
let env: any, fim: any, ref = 100;
beforeAll(async () => { ({ env, fim } = await ambiente({ OLIST_TOKEN: "x" })); await importar(env, dados, "teste"); });
afterAll(async () => fim?.());
const pedir = async (phone: string, cpf?: any) => {
  const r = await worker.fetch(new Request("https://srv/api/pedido/site", { method: "POST", body: JSON.stringify({ ref: String(++ref), name: "Ana", phone, cpf, delivery: "retirada", paymentMethod: "pix",
    items: [{ productId: prod.id, qty: 1, unitCents: 1000, name: "x" }], subtotalCents: 1000, discountCents: 0, pixDiscountCents: 50, shippingFeeCents: 0, totalCents: 950 }) }), env);
  expect(r.status).toBe(200); return r.text();
};
const cli = (t: string) => env.DB.prepare("SELECT cpf, cpf_outro FROM clientes WHERE telefone=?").bind(t).first();

describe("CPF opcional", () => {
  it("confere os dígitos", () => {
    expect(cpfValido("529.982.247-25")).toBe("52998224725");
    for (const x of ["52998224724", "11111111111", "123", "", null, {}]) expect(cpfValido(x)).toBeNull();
  });
  it("válido guarda; ausente ou errado registra o pedido do mesmo jeito; o diferente não troca o que já havia", async () => {
    expect(await pedir("81911110001", "529.982.247-25")).not.toContain("529");
    expect(await cli("81911110001")).toEqual({ cpf: "52998224725", cpf_outro: null });
    await pedir("81911110001"); await pedir("81911110001", "00000000000");
    expect(await cli("81911110001")).toEqual({ cpf: "52998224725", cpf_outro: null });
    await pedir("81911110001", "11144477735");
    expect(await cli("81911110001")).toEqual({ cpf: "52998224725", cpf_outro: "11144477735" });
    await pedir("81911110002", "123"); expect(await cli("81911110002")).toEqual({ cpf: null, cpf_outro: null });
  });
  it("casa com o contato do Olist pelo CPF mesmo com outro celular, e não vai para o dados.json", async () => {
    await env.DB.prepare("INSERT INTO olist_contatos (olist_id, nome, cpf_cnpj, celular, lido_em) VALUES (900001,'Ana Olist','529.982.247-25','81977770000','2026-12-01')").run();
    const { itens } = await clientesCompletos(env), a = itens.filter((x: any) => /^Ana/.test(x.nome) && x.cpf === "52998224725");
    expect(a).toHaveLength(1); expect(a[0]).toMatchObject({ nome: "Ana Olist", site: true, cpfOutro: "11144477735" });
    expect(itens.some((x: any) => x.id === 900001)).toBe(false);
    expect(JSON.stringify(await exportar(env))).not.toMatch(/52998224725|11144477735/);
  });
});
