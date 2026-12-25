// 24/12: marcas do carrossel. Enquanto config.marcas não existe, a loja e o painel usam a mesma lista, com logos que existem.
import { it, expect } from "vitest";
import { existsSync, readFileSync } from "node:fs";
import { resolve } from "node:path";
import { validarMarcas } from "../src/validar";

const ler = (f: string) => readFileSync(resolve(__dirname, f), "utf8");
const lista = (t: string) => { const i = t.indexOf("const MARCAS_PADRAO"); return [...t.slice(i, t.indexOf(".webp", i)).matchAll(/\["([^"]+)", "([a-z-]+)", "(#[0-9a-f]{6})"\]/g)].map((m) => m.slice(1, 4)); };
const loja = lista(ler("../../loja/src/shim/local-api.ts")), painel = lista(ler("../publico/painel/real.js"));
const itens = loja.map(([marca, arq, fundo]) => ({ marca, visivel: true, logo: `banners/marca-${arq}.webp`, fundo }));

it("a lista padrão da loja é a mesma do painel e os logos existem", () => {
  expect(loja.length).toBe(10);
  expect(painel).toEqual(loja);
  for (const x of itens) expect(existsSync(resolve(__dirname, "../../..", x.logo)), x.logo).toBe(true);
});
it("validação das marcas", () => {
  const ok = { carrossel: true, menu: true, velocidadePxPorSegundo: 45, titulo: "Compre por marca", esconder: ["Genérica"], itens };
  expect(validarMarcas(ok)).toEqual(ok);
  const com = (x: object) => () => validarMarcas({ ...ok, itens: [{ ...itens[0], ...x }] });
  expect(com({ logo: "https://fora/x.png" })).toThrow("logo inválido");
  expect(com({ fundo: "red" })).toThrow("cor de fundo");
  expect(com({ marca: " " })).toThrow("texto inválido");
  expect(() => validarMarcas({ ...ok, velocidadePxPorSegundo: 500 })).toThrow("velocidade");
  expect(com({ logo: "" })).not.toThrow();
  expect(() => validarMarcas({ ...ok, itens: [itens[0], itens[0]] })).toThrow("repetida");
  expect(() => validarMarcas({ ...ok, itens: Array(31).fill(itens[0]) })).toThrow("no máximo 30");
  expect(() => validarMarcas({ ...ok, esconder: [""] })).toThrow("lista inválida");
});
