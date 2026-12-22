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
  // 22/12: um cupom tinha sido excluído direto no arquivo do site; salvar o parceiro no painel dava conflito e o cupom dele não ia para o site
  it("cupom excluído por fora e outro criado no painel: os dois valem, sem conflito", () => {
    const P10 = { codigo: "PRIMEIRA10", valor: 10 }, W = { codigo: "WHEY", valor: 5 }, S = { selo: "abc", dados: "x" };
    const m = (b: any[], a: any[], n: any[]) => mesclar(D([], { cupons: b }), D([], { cupons: a }), D([], { cupons: n }), { estoqueDoOutro: false });
    expect(m([P10, W], [P10], [P10, S])).toMatchObject({ conflitos: [], dados: { config: { cupons: [P10, S] } } });
    expect(m([P10, W], [P10], [P10, W, S]).dados.config.cupons).toEqual([P10, S]); // o banco ainda com o excluído: continua excluído
    expect(m([P10], [P10, W], [P10, S]).dados.config.cupons).toEqual([P10, W, S]); // criado por fora: fica
    expect(m([P10], [{ ...P10, valor: 12 }], [{ ...P10, valor: 15 }]).conflitos).toEqual(["cupom PRIMEIRA10"]); // o MESMO cupom mudou dos dois lados
    expect(m([P10], [{ valor: 10, codigo: "PRIMEIRA10" }], [P10]).conflitos).toEqual([]); // só a ordem das chaves
  });
});
