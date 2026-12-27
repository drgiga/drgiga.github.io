// 27/12: Compre junto. O que o painel pode publicar em config.compreJunto.
import { it, expect } from "vitest";
import { validarCompreJunto } from "../src/validar";

it("validação do Compre junto", () => {
  const t = { treino: "", definicao: "", saude: "" };
  expect(validarCompreJunto({})).toEqual({ ativo: true, vendas: false, titulos: t, kits: [] });
  expect(validarCompreJunto({ vendas: true }).vendas).toBe(true);
  expect(validarCompreJunto({ ativo: false, titulos: { treino: " Oi ", x: "fora" }, kits: [{ skus: ["A", "B"], preco: 1 }] })).toEqual({ ativo: false, vendas: false, titulos: { ...t, treino: "Oi" }, kits: [{ skus: ["A", "B"], ativo: true }] });
  for (const skus of [["A"], ["A", "A"], ["A", "B", "C", "D", "E"], ["A", 1], ["A", ""], "AB", null]) expect(() => validarCompreJunto({ kits: [{ skus }] })).toThrow("2 a 4");
  expect(() => validarCompreJunto({ titulos: { saude: "a".repeat(41) } })).toThrow();
  expect(() => validarCompreJunto({ kits: Array(61).fill({ skus: ["A", "B"] }) })).toThrow("60");
  expect(() => validarCompreJunto(null)).toThrow("inválido");
});
