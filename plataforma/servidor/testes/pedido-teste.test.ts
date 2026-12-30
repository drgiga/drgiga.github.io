// Pedido de teste (22/12) e categorias fora do "Aplicar" do Olist.
import { Est } from "../src/estado-sync";
import { describe, it, expect, beforeAll, vi } from "vitest";
import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { ambiente } from "./ambiente";
import { importar } from "../src/catalogo";
import { criarPedidoTeste, marcarTeste, apagarPedidoTeste, apagarPedidosTeste, testeAsaas } from "../src/pedido-teste";
import { clientesCompletos } from "../src/financeiro";
import { andarEnvio, enfileirarPedido } from "../src/olist-envio";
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

describe("excluir vários de uma vez (28/12)", () => {
  const existe = async (id: string) => !!(await env.DB.prepare("SELECT 1 FROM pedidos WHERE id=?").bind(id).first());
  it("tira só os de teste não pagos; cliente, pago, no Olist e com baixa ficam, com o motivo", async () => {
    const r: any[] = []; for (let i = 0; i < 6; i++) r.push(await criarPedidoTeste(env, "dono"));
    const [a, b, cliente, pago, olist, baixou] = r.map((x) => x.id);
    await marcarTeste(env, cliente, false, "dono");
    await env.DB.prepare("UPDATE pedidos SET pagamento_status='pago' WHERE id=?").bind(pago).run();
    await env.DB.prepare("UPDATE pedidos SET olist_pedido_id=99 WHERE id=?").bind(olist).run();
    await env.DB.prepare("UPDATE pedidos SET controla_estoque=1, situacao='separando' WHERE id=?").bind(baixou).run();
    await env.DB.prepare("INSERT INTO pedido_eventos (pedido_id, de, para, por, em) VALUES (?,'novo','separando','dono','2026-12-28')").bind(baixou).run();
    const x = await apagarPedidosTeste(env, [a, b, b, cliente, pago, olist, baixou, "DG999999"], "dono");
    expect(x.apagados).toEqual([a, b]);
    expect(x.ficaram.map((f) => f.id)).toEqual([cliente, pago, olist, baixou, "DG999999"]);
    expect(x.ficaram.every((f) => f.motivo)).toBe(true);
    expect(await existe(a)).toBe(false);
    for (const id of [cliente, pago, olist, baixou]) expect(await existe(id)).toBe(true);
    expect((await env.DB.prepare("SELECT COUNT(*) AS n FROM auditoria WHERE chave=? AND acao='apagar pedido de teste'").bind(a).first()).n).toBe(1);
    await expect(apagarPedidosTeste(env, [], "dono")).rejects.toThrow(/Escolha/);
    await expect(apagarPedidosTeste(env, ["x' OR 1"], "dono")).rejects.toThrow(/Escolha/);
    await expect(apagarPedidosTeste(env, Array.from({ length: 41 }, (_, i) => "DG" + i), "dono")).rejects.toThrow(/40/);
  });
  it("com recebimento registrado ou esperando pagamento, fica (o dinheiro não some junto); resolvido, sai", async () => {
    const rec = await criarPedidoTeste(env, "dono"), esp = await criarPedidoTeste(env, "dono");
    await env.DB.prepare("INSERT INTO recebimentos (pedido_id, valor, forma, recebido_em, por, criado_em) VALUES (?,100,'Pix','2026-12-28','dono','2026-12-28')").bind(rec.id).run();
    await env.DB.prepare("UPDATE pedidos SET situacao='aguardando_pagamento' WHERE id=?").bind(esp.id).run();
    const x = await apagarPedidosTeste(env, [rec.id, esp.id], "dono");
    expect(x.apagados).toEqual([]); expect(x.ficaram[0].motivo).toMatch(/recebimento registrado/); expect(x.ficaram[1].motivo).toMatch(/espera o pagamento/);
    expect((await env.DB.prepare("SELECT COUNT(*) AS n FROM recebimentos WHERE pedido_id=?").bind(rec.id).first()).n).toBe(1);
    await env.DB.prepare("UPDATE recebimentos SET desfeito_em='2026-12-28' WHERE pedido_id=?").bind(rec.id).run();
    await env.DB.prepare("UPDATE pedidos SET situacao='expirado' WHERE id=?").bind(esp.id).run();
    expect((await apagarPedidosTeste(env, [rec.id, esp.id], "dono")).apagados).toEqual([rec.id, esp.id]);
  });
  it("pedido de teste que segura estoque: a reserva é solta uma vez só, sem mexer no estoque", async () => {
    const r = await criarPedidoTeste(env, "dono");
    const it = await env.DB.prepare("SELECT produto_id FROM pedido_itens WHERE pedido_id=?").bind(r.id).first();
    const ler = () => env.DB.prepare("SELECT estoque, reservado FROM produtos WHERE id=?").bind(it.produto_id).first();
    await env.DB.prepare("UPDATE produtos SET estoque=10, reservado=3 WHERE id=?").bind(it.produto_id).run();
    await env.DB.prepare("UPDATE pedidos SET controla_estoque=1, reserva_ativa=1 WHERE id=?").bind(r.id).run();
    expect((await apagarPedidosTeste(env, [r.id], "dono")).apagados).toEqual([r.id]);
    expect(await ler()).toEqual({ estoque: 10, reservado: 2 });
    expect((await apagarPedidosTeste(env, [r.id], "dono")).apagados).toEqual([]);
    expect(await ler()).toEqual({ estoque: 10, reservado: 2 });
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

describe("marcar como teste não deixa venda órfã no Olist (28/12)", () => {
  const T = "2026-12-28T10:00:00.000Z";
  const novo = async () => { await env.DB.prepare("DELETE FROM tentativas_login").run(); const { id } = await criarPedidoTeste(env, "dono"); await marcarTeste(env, id, false, "dono"); return id; };
  const envio = (id: string, estado: string, olistId: number | null = null, tentou: string | null = null) =>
    env.DB.prepare("INSERT INTO olist_envios (pedido_id, ref, estado, olist_id, tentou_em, proxima_em, criado_em) VALUES (?,?,?,?,?,?,?)").bind(id, id, estado, olistId, tentou, T, T).run();
  const cancelamento = (id: string, olistId: number, estado: string) =>
    env.DB.prepare("INSERT INTO olist_cancelamentos (pedido_id, olist_id, valor, estado, proxima_em, por, criado_em) VALUES (?,?,1,?,?,'dono',?)").bind(id, olistId, estado, T, T).run();
  const teste = async (id: string) => (await env.DB.prepare("SELECT teste FROM pedidos WHERE id=?").bind(id).first()).teste;
  const linha = async (id: string) => (await env.DB.prepare("SELECT estado FROM olist_envios WHERE pedido_id=?").bind(id).first())?.estado ?? null;

  it("recusa, com o motivo, o que já foi, está indo ou pode ter ido; nada muda", async () => {
    const casos: [string, number | null, string | null, RegExp][] = [
      ["enviado", 9001, null, /cancele lá antes/], ["conferido", 9002, null, /cancele lá antes/], ["divergente", 9003, null, /cancele lá antes/],
      ["conferido", null, null, /cancele lá antes/], // "já lancei à mão": sem o número da venda
      ["enviando", null, null, /em andamento/], ["incerto", null, T, /em andamento/], ["parado", null, T, /em andamento/], ["fila", null, T, /em andamento/],
    ];
    for (const [estado, olistId, tentou, motivo] of casos) {
      const id = await novo(); await envio(id, estado, olistId, tentou);
      await expect(marcarTeste(env, id, true, "dono")).rejects.toThrow(motivo);
      expect([await teste(id), await linha(id)]).toEqual([0, estado]);
    }
    const ligado = await novo(); await env.DB.prepare("UPDATE pedidos SET olist_pedido_id=9010 WHERE id=?").bind(ligado).run();
    await expect(marcarTeste(env, ligado, true, "dono")).rejects.toThrow(/cancele lá antes/);
    await expect(marcarTeste(env, "DG999999", true, "dono")).rejects.toThrow(/não encontrado/);
  });
  it("na fila ou parado sem tentativa: marca e sai da fila; 'Não é teste' deixa entrar de novo", async () => {
    for (const estado of ["fila", "parado"]) {
      const id = await novo(); await envio(id, estado);
      await marcarTeste(env, id, true, "dono");
      expect([await teste(id), await linha(id)]).toEqual([1, null]);
      expect(await enfileirarPedido(env, id)).toBe(false);
      await marcarTeste(env, id, false, "dono"); expect(await enfileirarPedido(env, id)).toBe(true);
    }
  });
  it("corrida com o envio: quem marca antes faz o envio parar, sem falar com o Olist", async () => {
    const id = await novo(); await envio(id, "fila");
    const e = await env.DB.prepare("SELECT * FROM olist_envios WHERE pedido_id=?").bind(id).first(); // o envio leu a linha...
    await marcarTeste(env, id, true, "dono"); // ...e a loja marcou antes de ele pegar a vez
    const rede = vi.spyOn(globalThis, "fetch");
    expect(await andarEnvio(env, e)).toBe("ocupado"); expect(rede).not.toHaveBeenCalled(); rede.mockRestore();
    expect(await teste(id)).toBe(1);
  });
  it("cancelamento no Olist: enquanto não termina recusa; terminado, marca", async () => {
    const id = await novo(); await envio(id, "conferido", 9020); await cancelamento(id, 9020, "conferindo");
    await expect(marcarTeste(env, id, true, "dono")).rejects.toThrow(/não terminou/); expect(await teste(id)).toBe(0);
    await env.DB.prepare("UPDATE olist_cancelamentos SET estado='feito' WHERE pedido_id=?").bind(id).run();
    await marcarTeste(env, id, true, "dono"); expect(await teste(id)).toBe(1);
  });
  it("crédito do clube em aberto e venda lançada pelo Claude também recusam", async () => {
    const id = await novo();
    await env.DB.prepare("INSERT INTO clube_pedidos (pedido_id, usou, em) VALUES (?,100,?)").bind(id, T).run();
    await expect(marcarTeste(env, id, true, "dono")).rejects.toThrow(/crédito do clube/);
    await env.DB.prepare("UPDATE clube_pedidos SET resolvido=1 WHERE pedido_id=?").bind(id).run(); await marcarTeste(env, id, true, "dono");
    const c = await novo(), prop = (estado: string) => env.DB.prepare("INSERT OR REPLACE INTO assistente_propostas (id, tipo, estado, ref, corpo, resumo, criado_em) VALUES ('p1','pedido',?,?,'{}','{}',?)").bind(estado, c, T).run();
    await prop("enviando"); await expect(marcarTeste(env, c, true, "dono")).rejects.toThrow(/em andamento/);
    await prop("feita"); await expect(marcarTeste(env, c, true, "dono")).rejects.toThrow(/cancele lá antes/);
    await prop("cancelada"); await marcarTeste(env, c, true, "dono"); expect(await teste(c)).toBe(1);
  });
});
