import { describe, it, expect } from "vitest";
import { mesclar } from "../src/mesclar";
const P = (id: number, x: any = {}) => ({ id, n: "P" + id, pr: 1000, st: 5, v: [{ l: "A", st: 2 }], ...x });
const D = (prods: any[], config: any = { frete: { a: 1 }, cupons: [] }) => ({ produtos: prods, config });

describe("mescla de 3 vias do dados.json", () => {
  it("só o painel mudou: vale o painel; estoque continua do outro projeto", () => {
    const base = D([P(1)]), atual = D([P(1, { st: 3, v: [{ l: "A", st: 1 }] })]), nosso = D([P(1, { pr: 900 })]);
    const r = mesclar(base, atual, nosso, { estoqueDoOutro: true });
    expect(r.conflitos).toEqual([]);
    expect(r.dados.produtos[0]).toMatchObject({ pr: 900, st: 3, v: [{ l: "A", st: 1 }] });
  });
  it("só fora mudou (ex.: frete pela página /ajustes): vale o de fora", () => {
    const base = D([P(1)]), atual = D([P(1)], { frete: { a: 2 }, cupons: [] }), nosso = D([P(1)]);
    expect(mesclar(base, atual, nosso, { estoqueDoOutro: true }).dados.config.frete).toEqual({ a: 2 });
  });
  it("os dois mudaram a mesma coisa diferente: conflito, não publica por cima", () => {
    const base = D([P(1)]), atual = D([P(1)], { frete: { a: 2 }, cupons: [] }), nosso = D([P(1)], { frete: { a: 3 }, cupons: [] });
    expect(mesclar(base, atual, nosso, { estoqueDoOutro: true }).conflitos).toEqual(["config.frete"]);
  });
  it("só o estoque mudou fora: não é conflito e não muda nada do painel", () => {
    const base = D([P(1)]), atual = D([P(1, { st: 0 })]), nosso = D([P(1)]);
    const r = mesclar(base, atual, nosso, { estoqueDoOutro: true });
    expect(r.conflitos).toEqual([]); expect(r.dados).toEqual(atual);
  });
  it("produto novo no painel entra no fim; produto novo fora é mantido", () => {
    const base = D([P(1)]), atual = D([P(1), P(2)]), nosso = D([P(1), P(3)]);
    const r = mesclar(base, atual, nosso, { estoqueDoOutro: true });
    expect(r.dados.produtos.map((p: any) => p.id)).toEqual([1, 2, 3]);
  });
  it("estoque do painel quando a plataforma for dona do estoque", () => {
    const base = D([P(1)]), atual = D([P(1, { st: 3 })]), nosso = D([P(1, { st: 9 })]);
    expect(mesclar(base, atual, nosso, { estoqueDoOutro: false }).dados.produtos[0].st).toBe(9);
  });
});
