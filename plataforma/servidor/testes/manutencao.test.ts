// Site em manutenção (aprovado pelo Fernando, 22/12): só o dono liga, com confirmação; a loja só sai do ar com "sim";
// pedidos do site são recusados enquanto estiver ligada; a chave "ver" deixa o dono ver o site normal.
import { describe, it, expect, beforeAll } from "vitest";
import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { ambiente } from "./ambiente";
import { importar } from "../src/catalogo";
import { mudarManutencao, situacaoManutencao, estadoLoja } from "../src/manutencao";

const dados = JSON.parse(readFileSync(resolve(__dirname, "./amostra/dados.json"), "utf8"));
let env: any, worker: any;
beforeAll(async () => { ({ env } = await ambiente({})); await importar(env, dados, "teste"); ({ default: worker } = await import("../src/index")); });
const estado = async (ver = "") => (await (await worker.fetch(new Request("https://srv/api/loja/estado" + (ver ? "?ver=" + ver : ""), { headers: { Origin: "https://drgiga.github.io" } }), env)).json()) as any;

describe("site em manutenção", () => {
  it("começa no ar; ligar exige MANUTENÇÃO; recusa pedidos; dono vê com a chave; desligar volta", async () => {
    expect(await estado()).toEqual({ manutencao: false });
    await expect(mudarManutencao(env, true, "manutencao errada", "dono")).rejects.toThrow(/MANUTENÇÃO/);
    expect((await situacaoManutencao(env)).ligada).toBe(false);
    const s = await mudarManutencao(env, true, "manutenção", "dono");
    expect(s.ligada).toBe(true);
    expect(await estado()).toEqual({ manutencao: true });
    expect(await estado(s.ver)).toEqual({ manutencao: false });
    expect(await estado("chave-errada")).toEqual({ manutencao: true });
    const p = dados.produtos.find((x: any) => !x.v?.length && x.st > 0);
    const corpo = JSON.stringify({ name: "X", phone: "81999990000", delivery: "retirada", paymentMethod: "pix", items: [{ productId: p.id, qty: 1 }] });
    for (const r of ["/api/pedido", "/api/pedido/site"]) {
      const res = await worker.fetch(new Request("https://srv" + r, { method: "POST", headers: { "Content-Type": "application/json", Origin: "https://drgiga.github.io" }, body: corpo }), env);
      expect(res.status).toBe(503);
    }
    await mudarManutencao(env, false, "", "dono");
    expect(await estado()).toEqual({ manutencao: false });
    expect(await estadoLoja(env, null)).toEqual({ manutencao: false });
  }, 20_000);
});
