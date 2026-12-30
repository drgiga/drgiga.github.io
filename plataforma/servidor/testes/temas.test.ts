// 24/12: temas de datas. A escolha do tema do dia (loja) e a validação do que o painel publica.
import { it, expect } from "vitest";
import { existsSync, readFileSync } from "node:fs";
import { resolve } from "node:path";
import { validarTemas } from "../src/validar";
import { temaDeHoje } from "../../loja/src/temas";

const x = { id: "carnaval", modo: "datas", de: "2027-01-23", ate: "2027-02-09", frase: "Oi", efeitos: { sombrinha: true, mascara: true, fitas: true, confete: false } };
const em = (t: string) => Date.parse(t);

it("tema do dia: desligado, ligado agora e por data, no horário de Pernambuco", () => {
  for (const c of [undefined, null, {}, { itens: "x" }, { itens: [] }, { itens: [{ ...x, modo: "desligado" }] }, { itens: [{ ...x, id: "../fora", modo: "agora" }] }, { itens: [{ ...x, de: undefined }] }]) expect(temaDeHoje(c as any, null, em("2027-02-01T12:00:00Z"))).toBeNull();
  const c = { itens: [x] };
  expect(temaDeHoje(c, null, em("2027-01-23T02:59:00Z"))).toBeNull();
  expect(temaDeHoje(c, null, em("2027-01-23T03:00:00Z"))).toEqual({ id: "carnaval", frase: "Oi", efeitos: x.efeitos });
  expect(temaDeHoje(c, null, em("2027-02-10T02:59:00Z"))?.id).toBe("carnaval");
  expect(temaDeHoje(c, null, em("2027-02-10T03:00:00Z"))).toBeNull();
  expect(temaDeHoje({ itens: [{ ...x, modo: "agora" }] }, null, em("2026-06-01T12:00:00Z"))?.id).toBe("carnaval");
  expect(temaDeHoje({ itens: [{ ...x, modo: "desligado" }] }, "carnaval")?.frase).toBe("Oi"); // link "Ver na loja"
  expect(temaDeHoje(null, "carnaval")?.id).toBe("carnaval");
  expect(temaDeHoje(c, "natal", em("2026-12-25T12:00:00Z"))).toBeNull();
});
it("validação dos temas", () => {
  expect(validarTemas({ itens: [x] })).toEqual({ itens: [x] });
  const com = (y: object) => () => validarTemas({ itens: [{ ...x, ...y }] });
  expect(com({ id: "natal" })).toThrow("desconhecido");
  expect(com({ modo: "sempre" })).toThrow("escolha");
  expect(com({ de: "" })).toThrow("preencha");
  expect(com({ de: "2027-02-30" })).toThrow("preencha");
  expect(com({ de: "2027-02-10" })).toThrow("depois do começo");
  expect(com({ modo: "desligado", de: "", ate: "" })).not.toThrow();
  expect(com({ frase: "a".repeat(81) })).toThrow();
  expect(com({ frase: "" })).not.toThrow();
  expect(() => validarTemas({ itens: [x, x] })).toThrow("repetido");
  expect(() => validarTemas(null)).toThrow("lista inválida");
});
it("todo tema aceito tem a arte na loja e a imagem no painel", () => {
  const painel = readFileSync(resolve(__dirname, "../../painel-previa/fonte/painel.tpl.html"), "utf8");
  for (const [id, efeitos] of [["carnaval", ["sombrinha", "mascara", "fitas", "confete"]], ["saojoao", ["foguete", "chapeu", "bandeirinhas", "faiscas"]]] as const) {
    const y = { ...x, id, efeitos: Object.fromEntries(efeitos.map((k) => [k, true])) };
    expect(validarTemas({ itens: [y] })).toEqual({ itens: [y] });
    expect(temaDeHoje({ itens: [{ ...y, modo: "agora" }] }, null)?.id).toBe(id);
    const arte = readFileSync(resolve(__dirname, `../../../temas/${id}.js`), "utf8"), nomes = painel.slice(painel.indexOf("const TEMAS="));
    for (const k of efeitos) { expect(arte, k).toContain(`quer("${k}")`); expect(nomes, k).toContain(`['${k}','`); }
    expect(existsSync(resolve(__dirname, `../publico/painel/tema-${id}.webp`)), id).toBe(true);
  }
  expect(readFileSync(resolve(__dirname, "../src/index.ts"), "utf8")).toContain("'temas'");
});
