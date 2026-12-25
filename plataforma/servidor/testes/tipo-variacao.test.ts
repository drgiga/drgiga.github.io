import { describe, it, expect } from "vitest";
import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { nomeDaGrade, tipoVariacao } from "../src/tipo-variacao";

describe("nome da variação", () => {
  it("lê o nome da grade do Olist", () => {
    const g = (o: any) => nomeDaGrade([{ variacao: { id: 1, grade: o } }]);
    expect(g({ SABORES: "Morango" })).toBe("Sabor"); expect(g({ tamanho: "G" })).toBe("Tamanho"); expect(g({ Cor: "Azul", Tamanho: "G" })).toBe("Cor / Tamanho"); expect(g({ aroma: "Menta" })).toBe("Aroma");
    for (const x of [{ "Variação": "x" }, {}, null, [], { "0": "x" }]) expect(g(x)).toBeNull(); expect(nomeDaGrade(undefined)).toBeNull();
  });
  it("sem Olist, sai dos valores", () => {
    expect(tipoVariacao(["P", "M", "Xgg"])).toBe("Tamanho"); expect(tipoVariacao(["500ml", "600 ML", "1 L"])).toBe("Volume"); expect(tipoVariacao(["900g", "1,8 kg"])).toBe("Peso");
    expect(tipoVariacao(["Azul Claro", "Preta"])).toBe("Cor"); expect(tipoVariacao(["Chocolate", "Morango"])).toBe("Sabor"); expect(tipoVariacao(["Laranja"])).toBe("Sabor"); expect(tipoVariacao(["Liso", "Texturizado"], null, true)).toBe("Opção");
  });
  it("valor sem dúvida ganha do Olist cadastrado como sabor; no resto vale o Olist", () => {
    expect(tipoVariacao(["G", "M"], "Sabor", true)).toBe("Tamanho"); expect(tipoVariacao(["Menta", "Uva"], "Aroma")).toBe("Aroma"); expect(tipoVariacao(["Liso"], "Sabor", true)).toBe("Opção");
  });
  it("no catálogo da loja só os acessórios deixam de ser sabor", () => {
    const d = JSON.parse(readFileSync(resolve(__dirname, "amostra/dados.json"), "utf8")), r: Record<string, string> = {};
    for (const p of d.produtos) if (p.v?.length) { const t = tipoVariacao(p.v.map((v: any) => v.l), null, p.c?.startsWith("acess")); if (t !== "Sabor") r[p.sku] = t; }
    expect(r).toEqual({ TSH01: "Tamanho", BLC0104: "Cor", TSH02: "Cor", BLC0106: "Cor", BLC0107: "Cor", BLC0114: "Cor" });
  });
});
