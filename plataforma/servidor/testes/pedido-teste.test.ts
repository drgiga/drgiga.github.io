// Pedido de teste (22/12) e categorias fora do "Aplicar" do Olist.
import { describe, it, expect, beforeAll } from "vitest";
import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { ambiente } from "./ambiente";
import { importar } from "../src/catalogo";
import { criarPedidoTeste, marcarTeste, apagarPedidoTeste } from "../src/pedido-teste";
import { clientesCompletos } from "../src/financeiro";
import { conferirOlistV2 } from "../src/olist-v2";

const dados = JSON.parse(readFileSync(resolve(__dirname, "../../../dados.json"), "utf8"));
let env: any;
beforeAll(async () => { ({ env } = await ambiente()); await importar(env, dados, "teste"); });

describe("pedido de teste", () => {
  it("cria marcado como teste, sem estoque, fora dos clientes; só apaga se for teste", async () => {
    const antes = await env.DB.prepare("SELECT SUM(COALESCE(estoque,0)) AS e, SUM(reservado) AS r FROM produtos").first();
    const r = await criarPedidoTeste(env, "dono");
    const p = await env.DB.prepare("SELECT teste, controla_estoque FROM pedidos WHERE id=?").bind(r.id).first();
    expect(p).toEqual({ teste: 1, controla_estoque: 0 });
    expect(await env.DB.prepare("SELECT SUM(COALESCE(estoque,0)) AS e, SUM(reservado) AS r FROM produtos").first()).toEqual(antes);
    expect((await clientesCompletos(env)).itens.some((c: any) => c.nome === "Pedido de teste")).toBe(false);
    await marcarTeste(env, r.id, false, "dono");
    await expect(apagarPedidoTeste(env, r.id, "dono")).rejects.toThrow(/Só pedido de teste/);
    expect((await clientesCompletos(env)).itens.some((c: any) => c.nome === "Pedido de teste")).toBe(true);
    await marcarTeste(env, r.id, true, "dono");
    await apagarPedidoTeste(env, r.id, "dono");
    expect(await env.DB.prepare("SELECT COUNT(*) AS n FROM pedidos WHERE id=?").bind(r.id).first()).toEqual({ n: 0 });
    expect(await env.DB.prepare("SELECT COUNT(*) AS n FROM pedido_itens WHERE pedido_id=?").bind(r.id).first()).toEqual({ n: 0 });
  });
});

describe("Olist: categoria fora do Aplicar", () => {
  it("mudança de categoria separada vai para 'separados', não para 'mudancas'", async () => {
    const p = dados.produtos.find((x: any) => !x.v?.length && x.st != null);
    const t = new Date().toISOString();
    await env.DB.prepare("INSERT INTO olist_itens (olist_id, codigo, tipo, saldo, reservado, saldo_em, lido_em) VALUES (1, ?, 'N', ?, 0, ?, ?)").bind(p.sku, p.st + 5, t, t).run();
    let c = await conferirOlistV2(env);
    expect(c.mudancas.some((m: any) => m.id === p.id)).toBe(true);
    await env.KV.put("olist2:fora", JSON.stringify([p.c]));
    c = await conferirOlistV2(env);
    expect(c.mudancas.some((m: any) => m.id === p.id)).toBe(false);
    expect(c.separados.some((m: any) => m.id === p.id)).toBe(true);
  });
});
