// Prova as contas de aniversarios.mjs com datas inventadas (roda antes da leitura, no próprio workflow).
import assert from "node:assert/strict";
import { comparar, contar } from "./aniversarios.mjs";
for (const [b, o, r] of [["1990-12-15", "15/12/1990", "igual, com data"], [null, "", "igual, sem data nos dois"], [null, "15/12/1990", "o Olist tem a data e o painel não"], ["1990-12-15", "", "o painel tem a data e o Olist não"],
  ["1990-05-03", "05/03/1990", "DIA E MÊS TROCADOS"], ["1990-12-15", "16/12/1990", "UM DIA DE DIFERENÇA"], [null, "1990-12-15", "o Olist devolveu em formato que não lemos: 9999-99-99"]]) assert.equal(comparar(b, o), r);
const r = contar([{ n: "1990-01-01", criado: "2024-01-01" }, { n: "0000-00-00" }, { n: "2025-05-20" }, { n: "1900-05-20" }], 2026);
assert.deepEqual([r.total, r.invalidas, r.primeiroDeJaneiro, r.igualAoCadastro, r.menorDe10, r.maisDe100, r.maiorRepeticao], [4, 1, 1, 1, 1, 1, 1]);
console.log("contas conferidas");
