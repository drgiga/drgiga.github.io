import { describe, it, expect } from "vitest";
import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { ambiente } from "./ambiente";
import { importar, exportar } from "../src/catalogo";

describe("banco <-> dados.json", () => {
  it("ida e volta exata (mesmo conteúdo e mesma ordem de chaves)", async () => {
    const { env, fim } = await ambiente();
    try {
      const txt = readFileSync(process.env.DADOS_JSON ?? resolve(__dirname, "./amostra/dados.json"), "utf8");
      const dados = JSON.parse(txt);
      const r = await importar(env, dados, "teste");
      expect(r.produtos).toBe(dados.produtos.length);
      const volta = await exportar(env);
      expect(volta).toEqual(dados);
      expect(JSON.stringify(volta)).toBe(JSON.stringify(dados));
    } finally { await fim(); }
  }, 60_000);
});
