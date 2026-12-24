// Tela Pedidos com as vendas do Olist e do PDV (23/12, imagem aprovada por Fernando): origem pela v3, só leitura,
// e a venda do site já lançada no Olist conta uma vez só.
import { describe, it, expect, beforeAll, afterAll, vi } from "vitest";
import { ambiente } from "./ambiente";
import { cifrar } from "../src/olist";
import { origensPedidosV3, horaOlist } from "../src/olist-v3-prova";
import { vendasOlist } from "../src/index";

let env: any, fim: any;
const URLS: string[] = [];
const hoje = new Date().toISOString().slice(0, 10);
beforeAll(async () => {
  ({ env, fim } = await ambiente({ CHAVE_CRIPTO: "k".repeat(48) }));
  await env.KV.put("olist3:teste", await cifrar(env, JSON.stringify({ access: "a", refresh: "r", expira: Date.now() + 3_600_000 })));
  vi.stubGlobal("fetch", async (url: any, init?: any) => {
    const u = String(url);
    if (init?.method && init.method !== "GET") throw new Error("escrita no Olist em teste: " + u);
    if (u.includes("/public-api/v3/pedidos")) {
      URLS.push(u);
      return Response.json({ itens: [
        { id: 501, numeroPedido: 7831, origemPedido: 1, dataCriacao: `${hoje} 12:10:00` },
        { id: 502, numeroPedido: 7832, origemPedido: 0, dataCriacao: `${hoje} 13:00:00`, ecommerce: { numeroPedidoEcommerce: "1001" } },
        { id: 506, numeroPedido: 7835, origemPedido: 0, dataCriacao: `${hoje} 15:00:00`, ecommerce: { numeroPedidoEcommerce: "1002" } },
        { id: 503, numeroPedido: 7833, origemPedido: 0, dataCriacao: `${hoje} 14:00:00` },
      ] });
    }
    throw new Error("rede inesperada: " + u);
  });
});
afterAll(async () => { vi.unstubAllGlobals(); await fim?.(); });

describe("vendas do Olist na tela Pedidos", () => {
  it("a cada minuto guarda a origem (PDV ou pedido de venda) só lendo, e a volta de 90 dias termina", async () => {
    expect(await origensPedidosV3(env)).toBe(2);
    expect(URLS[0]).toContain(`dataAtualizacao=${horaOlist(Date.now()).slice(0, 10)}`); // dia de Recife (à noite já é outro dia em UTC)
    expect(URLS[1]).toContain("dataInicial=");
    const r = (await env.DB.prepare("SELECT olist_id, origem, ecommerce FROM olist_pedido_origem ORDER BY olist_id").all()).results;
    expect(r).toEqual([{ olist_id: 501, origem: 1, ecommerce: null }, { olist_id: 502, origem: 0, ecommerce: "1001" }, { olist_id: 503, origem: 0, ecommerce: null }, { olist_id: 506, origem: 0, ecommerce: "1002" }]);
    expect((await env.DB.prepare("SELECT valor FROM estado_sync WHERE chave='olist3:pedOrigemVolta'").first()).valor).toBe("fim");
    URLS.length = 0;
    expect(await origensPedidosV3(env)).toBe(1); // volta terminada: só os mudados hoje
  });
  it("lista com etiqueta e tira a venda do site que já está no Olist (pelo nº do e-commerce ou celular+data+valor)", async () => {
    const ins = env.DB.prepare("INSERT INTO olist_pedidos (olist_id, numero, data, nome, valor, situacao, cliente_fone, forma, itens, itens_ok, lido_em) VALUES (?,?,?,?,?,?,?,?,?,?, 'x')");
    await env.DB.batch([
      ins.bind(501, "7831", hoje, "Consumidor final", 8990, "Entregue", null, "Dinheiro", JSON.stringify([{ sku: "NUT013", nome: "Zig Fit", q: 2, v: 4495 }]), 1),
      ins.bind(502, "7832", hoje, "Ana", 15000, "Aprovado", "81999990000", "Pix", null, 0),
      ins.bind(506, "7835", hoje, "Outro canal", 99000, "Aprovado", null, "Pix", null, 0),
      ins.bind(503, "7833", hoje, "Bia", 20000, "Em aberto", "(81) 98888-7777", "Pix", null, 0),
      ins.bind(504, "7834", hoje, "Caio", 30000, "Em aberto", "81977776666", "Cartão", null, 0),
      ins.bind(505, "7700", "2026-01-01", "Antigo", 100, "Entregue", null, null, null, 0),
    ]);
    const site = [
      { numero: 1001, ref_site: null, telefone: "81911112222", total: 15000, criado_em: new Date().toISOString(), situacao: "novo" },
      { numero: 1002, ref_site: null, telefone: "81988887777", total: 20300, criado_em: new Date().toISOString(), situacao: "novo" },
      { numero: 1003, ref_site: null, telefone: "81977776666", total: 30000, criado_em: new Date().toISOString(), situacao: "novo", teste: 1 },
    ];
    const v = await vendasOlist(env, site);
    // venda do site lançada à mão com desconto no frete (total menor) e o nº do site nas observações
    const ins2 = env.DB.prepare("INSERT INTO olist_pedidos (olist_id, numero, data, nome, valor, situacao, cliente_fone, obs_nums, itens_ok, lido_em) VALUES (?,?,?,?,?,?,?,?,1,'x')");
    await env.DB.batch([
      ins2.bind(507, "7901", hoje, "Cliente", 27990, "Aprovado", "81966665555", " 1004 30 "),
      ins2.bind(508, "7902", hoje, "Cliente", 10000, "Aprovado", "81966665555", null), // outra compra do mesmo cliente
    ]);
    const site2 = [...site, { numero: 1004, ref_site: "555001", telefone: "81966665555", total: 30990, frete: 3000, criado_em: new Date().toISOString(), situacao: "novo" }];
    const v2 = (await vendasOlist(env, site2)).map((o) => o.numero);
    expect(v2).not.toContain("7901");
    expect(v2).toContain("7902");
    await env.DB.prepare("UPDATE olist_pedidos SET obs_nums=NULL WHERE olist_id=507").run(); // sem observação: o frete explica a diferença
    expect((await vendasOlist(env, site2)).map((o) => o.numero)).not.toContain("7901");
    await env.DB.prepare("DELETE FROM olist_pedidos WHERE olist_id IN (507,508)").run();
    expect(v.map((o) => [o.numero, o.origem])).toEqual([["7835", "Olist"], ["7834", "Olist"], ["7831", "PDV"]]); // 7835: mesmo nº do site 1002, outro valor = outra venda
    expect(v[2].itens).toEqual([{ sku: "NUT013", nome: "Zig Fit", q: 2, v: 4495 }]);
  });
});

describe("números das observações do Olist", () => {
  it("guarda só os números", async () => {
    const { numerosObs } = await import("../src/olist-v2-clientes");
    expect(numerosObs({ obs: "Pedido do site #555001, desconto de 30 no frete", obs_interna: "nº 1004" })).toBe(" 555001 1004 ");
    expect(numerosObs({ obs: "" })).toBeNull();
  });
});
