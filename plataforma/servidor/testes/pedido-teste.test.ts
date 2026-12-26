// Pedido de teste (22/12) e categorias fora do "Aplicar" do Olist.
import { Est } from "../src/estado-sync";
import { describe, it, expect, beforeAll, vi } from "vitest";
import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { ambiente } from "./ambiente";
import { importar } from "../src/catalogo";
import { criarPedidoTeste, marcarTeste, apagarPedidoTeste, testeAsaas } from "../src/pedido-teste";
import { clientesCompletos } from "../src/financeiro";
import { conferirOlistV2 } from "../src/olist-v2";

const dados = JSON.parse(readFileSync(resolve(__dirname, "./amostra/dados.json"), "utf8"));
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
  it("teste pago de verdade (26/12): só apaga depois de confirmar o estorno", async () => {
    const r = await criarPedidoTeste(env, "dono");
    await env.DB.prepare("UPDATE pedidos SET pagamento_status='pago' WHERE id=?").bind(r.id).run();
    await expect(apagarPedidoTeste(env, r.id, "dono")).rejects.toThrow(/estorno/);
    expect(await env.DB.prepare("SELECT COUNT(*) AS n FROM pedidos WHERE id=?").bind(r.id).first()).toEqual({ n: 1 });
    await apagarPedidoTeste(env, r.id, "dono", true);
    expect(await env.DB.prepare("SELECT COUNT(*) AS n FROM pedidos WHERE id=?").bind(r.id).first()).toEqual({ n: 0 });
  });
});

describe("Olist: categoria fora do Aplicar", () => {
  it("mudança de categoria separada vai para 'separados', não para 'mudancas'", async () => {
    const p = dados.produtos.find((x: any) => !x.v?.length && x.st != null);
    const t = new Date().toISOString();
    await env.DB.prepare("INSERT INTO olist_itens (olist_id, codigo, tipo, saldo, reservado, saldo_em, lido_em) VALUES (1, ?, 'N', ?, 0, ?, ?)").bind(p.sku, p.st + 5, t, t).run();
    let c = await conferirOlistV2(env);
    expect(c.mudancas.some((m: any) => m.id === p.id)).toBe(true);
    await Est.put(env, "olist2:fora", JSON.stringify([p.c]));
    c = await conferirOlistV2(env);
    expect(c.mudancas.some((m: any) => m.id === p.id)).toBe(false);
    expect(c.separados.some((m: any) => m.id === p.id)).toBe(true);
  });
});

describe("teste do Asaas pelo painel (sandbox)", () => {
  it("cria checkout no sandbox sem ligar o pagamento para clientes; o aviso de pago chega no pedido de teste", async () => {
    const { default: worker } = await import("../src/index");
    env.ASAAS_ENV = "sandbox"; env.ASAAS_API_KEY = "chave-falsa"; env.ASAAS_WEBHOOK_TOKEN = "senha-wh"; env.PAGAMENTO_ONLINE = "desligado";
    let corpo: any;
    vi.stubGlobal("fetch", async (url: any, init?: any) => {
      expect(String(url)).toBe("https://api-sandbox.asaas.com/v3/checkouts");
      corpo = JSON.parse(init.body);
      return new Response(JSON.stringify({ id: "chk_1", link: "https://sandbox.asaas.com/c/chk_1" }));
    });
    const r = await testeAsaas(env, "pix", "dono");
    expect(r.link).toContain("sandbox");
    expect(corpo.externalReference).toBe(r.id);
    expect(corpo.customerData).toBeUndefined(); // pela metade o Asaas recusa (400): o pagador preenche na página dele
    const wh = (ev: any) => worker.fetch(new Request("https://srv/api/asaas/webhook", { method: "POST", headers: { "Content-Type": "application/json", "asaas-access-token": "senha-wh" }, body: JSON.stringify(ev) }), env);
    expect((await wh({ id: "ev1", event: "CHECKOUT_PAID", checkout: { id: "chk_1" } })).status).toBe(200);
    expect(await env.DB.prepare("SELECT situacao, pagamento_status, teste FROM pedidos WHERE id=?").bind(r.id).first()).toMatchObject({ situacao: "pago", teste: 1 });
    // com a conta real ligada (25/12), o teste do painel continua na conta de testes (sandbox)
    env.ASAAS_ENV = "producao"; env.ASAAS_API_KEY_PRODUCAO = "chave-real-falsa";
    let urlUsada = "", chaveUsada = "";
    vi.stubGlobal("fetch", async (u: any, init: any) => { urlUsada = String(u); chaveUsada = init.headers.access_token; return new Response(JSON.stringify({ id: "chk_2", link: "https://sandbox.asaas.com/c/chk_2" })); });
    await testeAsaas(env, "pix", "dono");
    expect(urlUsada).toContain("api-sandbox.asaas.com"); expect(chaveUsada).toBe("chave-falsa");
    env.ASAAS_ENV = "sandbox"; delete env.ASAAS_API_KEY_PRODUCAO;
    vi.unstubAllGlobals();
  });
});
