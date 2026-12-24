// Prazo de guarda dos registros de avisos automáticos (Olist 30 dias, Asaas 1 ano).
import { describe, it, expect, beforeAll, afterAll } from "vitest";
import { ambiente } from "./ambiente";
import { limparRegistrosAntigos } from "../src/retencao";

let env: any, fim: any;
beforeAll(async () => { ({ env, fim } = await ambiente({})); });
afterAll(async () => fim?.());

describe("retenção dos registros de avisos", () => {
  it("apaga Olist com mais de 30 dias e Asaas com mais de 1 ano; mantém o resto", async () => {
    const agora = Date.parse("2027-06-01T12:00:00Z"), dia = 86400_000;
    const add = (o: string, id: string, dias: number) =>
      env.DB.prepare("INSERT INTO eventos_externos (origem, id, recebido_em, resultado) VALUES (?,?,?,?)").bind(o, id, new Date(agora - dias * dia).toISOString(), "x").run();
    await add("olist", "o-velho", 31); await add("olist", "o-novo", 29);
    await add("asaas", "a-velho", 366); await add("asaas", "a-novo", 200);
    expect(await limparRegistrosAntigos(env, agora)).toEqual({ olist: 1, asaas: 1 });
    const ids = (await env.DB.prepare("SELECT id FROM eventos_externos ORDER BY id").all()).results.map((r: any) => r.id);
    expect(ids).toEqual(["a-novo", "o-novo"]);
  });
});
