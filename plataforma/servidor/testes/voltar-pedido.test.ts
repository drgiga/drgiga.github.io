// Voltar etapa, duplicar cancelado e histórico (30/12): o estoque não pode sumir nem dobrar.
import { describe, it, expect, beforeAll, afterAll } from "vitest";
import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { ambiente } from "./ambiente";
import { importar } from "../src/catalogo";
import { criarPedido, mudarSituacao, expirarReservas } from "../src/pedidos";
import { voltarEtapa, duplicarPedido, historicoDoPedido } from "../src/voltar-pedido";
import { marcarTeste, apagarPedidosTeste } from "../src/pedido-teste";

const dados = JSON.parse(readFileSync(resolve(__dirname, "./amostra/dados.json"), "utf8"));
const sab = dados.produtos.find((p: any) => p.at !== false && !p.pc && p.v?.some((v: any) => v.st > 0)), v = sab.v.find((x: any) => x.st > 0), un = dados.produtos.find((p: any) => p.at !== false && !p.pc && !p.v?.length);
let env: any, fim: any, fone = 81900000000;
beforeAll(async () => {
  ({ env, fim } = await ambiente()); await importar(env, dados, "teste");
  await env.DB.batch([env.DB.prepare("UPDATE variacoes SET estoque=10 WHERE produto_id=? AND rotulo=?").bind(sab.id, v.l), env.DB.prepare("UPDATE produtos SET estoque=10 WHERE id=?").bind(un.id)]);
}, 60_000);
afterAll(() => fim?.());
const est = async () => { const a: any = await env.DB.prepare("SELECT estoque e, reservado r FROM variacoes WHERE produto_id=? AND rotulo=?").bind(sab.id, v.l).first(), b: any = await env.DB.prepare("SELECT estoque e, reservado r FROM produtos WHERE id=?").bind(un.id).first(); return [a.e, a.r, b.e, b.r]; };
const ped = (id: string) => env.DB.prepare("SELECT * FROM pedidos WHERE id=?").bind(id).first() as Promise<any>;
const novo = async (delivery = "retirada") => (await criarPedido(env, { name: "Ana", phone: String(++fone), delivery, paymentMethod: "dinheiro", items: [{ productId: sab.id, flavor: v.l, qty: 2 }, { productId: un.id, flavor: null, qty: 1 }] } as any)).id;
const cancela = async (id: string) => mudarSituacao(env, id, "cancelado", "ana@x.com");

describe("voltar etapa", () => {
  it("Separando volta para Novo com os produtos guardados; separar de novo baixa uma vez só", async () => {
    const ini = await est(), id = await novo(), guardado = await est();
    expect(guardado).toEqual([ini[0], ini[1] + 2, ini[2], ini[3] + 1]);
    await mudarSituacao(env, id, "separando", "ana@x.com"); const baixado = await est(); expect(baixado).toEqual([ini[0] - 2, ini[1], ini[2] - 1, ini[3]]);
    await voltarEtapa(env, id, "separando", "ana@x.com"); expect(await est()).toEqual(guardado);
    const p = await ped(id); expect([p.situacao, p.reserva_ativa]).toEqual(["novo", 1]); expect(Date.parse(p.reserva_expira_em)).toBeGreaterThan(Date.now());
    await mudarSituacao(env, id, "separando", "ana@x.com"); expect(await est()).toEqual(baixado);
    await cancela(id); expect(await est()).toEqual(ini);
  });
  it("a reserva refeita também vence e solta o estoque", async () => {
    const ini = await est(), id = await novo(); await mudarSituacao(env, id, "separando", "a"); await voltarEtapa(env, id, "separando", "a");
    await env.DB.prepare("UPDATE pedidos SET reserva_expira_em='2020-01-01T00:00:00Z' WHERE id=?").bind(id).run(); await expirarReservas(env); expect(await est()).toEqual(ini);
    await mudarSituacao(env, id, "separando", "a"); await voltarEtapa(env, id, "separando", "a"); await cancela(id); expect(await est()).toEqual(ini);
  });
  it("dois toques, ou dois aparelhos, voltam uma etapa só e o estoque não dobra", async () => {
    const id = await novo("retirada"); await mudarSituacao(env, id, "separando", "a"); await mudarSituacao(env, id, "pronto_retirada", "a"); const e = await est();
    const r = await Promise.allSettled([voltarEtapa(env, id, "pronto_retirada", "a"), voltarEtapa(env, id, "pronto_retirada", "b")]);
    expect(r.filter((x) => x.status === "fulfilled").length).toBe(1); expect((await ped(id)).situacao).toBe("separando"); expect(await est()).toEqual(e);
    await Promise.allSettled([1, 2, 3].map(() => voltarEtapa(env, id, "separando", "a")));
    expect((await ped(id)).situacao).toBe("novo"); expect(await est()).toEqual([e[0] + 2, e[1] + 2, e[2] + 1, e[3] + 1]); await cancela(id);
  });
  it("pago no site volta para Pago e continua pago; a hora do pagamento não muda", async () => {
    const id = await novo(); await env.DB.batch([env.DB.prepare("UPDATE pedidos SET situacao='pago', pagamento_status='pago' WHERE id=?").bind(id)]);
    await mudarSituacao(env, id, "separando", "a"); await voltarEtapa(env, id, "separando", "a"); const p = await ped(id); expect([p.situacao, p.pagamento_status, p.reserva_expira_em]).toEqual(["pago", "pago", null]);
    await env.DB.prepare("UPDATE pedidos SET pagamento_status='estornado' WHERE id=?").bind(id).run(); await cancela(id);
  });
  it("pago à mão volta para Novo com a reserva sem prazo: o produto não volta para a venda", async () => {
    const id = await novo(), guardado = await est(); await env.DB.prepare("UPDATE pedidos SET pagamento_status='pago' WHERE id=?").bind(id).run();
    await mudarSituacao(env, id, "separando", "a"); await voltarEtapa(env, id, "separando", "a"); const p = await ped(id); expect([p.situacao, p.reserva_ativa, p.reserva_expira_em]).toEqual(["novo", 1, null]);
    await expirarReservas(env); expect(await est()).toEqual(guardado);
    await env.DB.prepare("UPDATE pedidos SET pagamento_status='estornado' WHERE id=?").bind(id).run(); await cancela(id);
  });
  it("Saiu para entrega volta para Separando e o entregador deixa de estar na rua; o que já terminou não volta", async () => {
    const id = await novo("retirada"); await env.DB.prepare("UPDATE pedidos SET entrega='entrega' WHERE id=?").bind(id).run();
    await mudarSituacao(env, id, "separando", "a"); await mudarSituacao(env, id, "saiu_entrega", "a"); const e = await est();
    await env.DB.prepare("INSERT INTO entregas (pedido_id, token, expira_em, criado_em, atualizado_em, saiu_em, pos_lat, pos_lng, pos_em) VALUES (?,?,?,?,?,?,1,1,?)").bind(id, "tok", "2099", "2026", "2026", "2026", "2026").run();
    await voltarEtapa(env, id, "saiu_entrega", "a"); expect((await ped(id)).situacao).toBe("separando"); expect(await est()).toEqual(e);
    expect(await env.DB.prepare("SELECT token, saiu_em, pos_lat FROM entregas WHERE pedido_id=?").bind(id).first()).toEqual({ token: "tok", saiu_em: null, pos_lat: null });
    await mudarSituacao(env, id, "saiu_entrega", "a"); await mudarSituacao(env, id, "entregue", "a");
    await expect(voltarEtapa(env, id, "entregue", "a")).rejects.toThrow(/não volta/); await expect(voltarEtapa(env, id, "separando", "a")).rejects.toThrow(/Atualize/);
  });
  it("pedido que chegou pelo WhatsApp não mexe no estoque; o de teste que voltou para Novos pode ser excluído", async () => {
    const id = await novo(), e0 = await est(); await env.DB.prepare("UPDATE pedidos SET controla_estoque=0 WHERE id=?").bind(id).run();
    await mudarSituacao(env, id, "separando", "a"); await voltarEtapa(env, id, "separando", "a"); expect(await est()).toEqual(e0);
    const t = await novo(), antes = await est(); await marcarTeste(env, t, true, "a"); await mudarSituacao(env, t, "separando", "a"); await voltarEtapa(env, t, "separando", "a");
    expect(await apagarPedidosTeste(env, [t], "a")).toEqual({ apagados: [t], ficaram: [] }); expect(await est()).toEqual([antes[0], antes[1] - 2, antes[2], antes[3] - 1]);
  });
});

describe("duplicar", () => {
  it("cria um pedido novo sem pagamento, igual, e guarda o estoque; o antigo continua cancelado", async () => {
    const ini = await est(), id = await novo(); await expect(duplicarPedido(env, id, "a")).rejects.toThrow(/cancelado/); await cancela(id);
    await env.DB.prepare("UPDATE pedidos SET credito_clube=500, total=total-500, pagamento_status='estornado' WHERE id=?").bind(id).run();
    const rs: any[] = await Promise.all([duplicarPedido(env, id, "ana@x.com"), duplicarPedido(env, id, "ana@x.com")]); expect(rs[0].id).toBe(rs[1].id);
    const a = await ped(id), b = await ped(rs[0].id); expect([a.situacao, b.situacao, b.pagamento_status, b.credito_clube, b.reserva_ativa, b.ref_site]).toEqual(["cancelado", "novo", "pendente", 0, 1, null]);
    expect([b.cliente_id, b.total, b.subtotal, b.nome_pedido]).toEqual([a.cliente_id, a.total + 500, a.subtotal, a.nome_pedido]);
    const it = (x: string) => env.DB.prepare("SELECT linha, produto_id, variacao, sku, nome, quantidade, unitario FROM pedido_itens WHERE pedido_id=? ORDER BY linha").bind(x).all().then((r: any) => r.results);
    expect(await it(b.id)).toEqual(await it(id)); expect(await est()).toEqual([ini[0], ini[1] + 2, ini[2], ini[3] + 1]);
    await cancela(b.id); expect(await est()).toEqual(ini);
    const c: any = await duplicarPedido(env, id, "a"); expect(c.id).not.toBe(b.id); await cancela(c.id); // a cópia cancelada libera outra
  });
  it("sem estoque livre, ou com a venda ainda sendo cancelada no Olist, não cria nada", async () => {
    const id = await novo(); await cancela(id); const n = async () => (await env.DB.prepare("SELECT COUNT(*) n FROM pedidos").first()).n, q = await n(), e = await est();
    await env.DB.prepare("UPDATE produtos SET estoque=reservado WHERE id=?").bind(un.id).run(); await expect(duplicarPedido(env, id, "a")).rejects.toThrow(/estoque livre/);
    await env.DB.prepare("UPDATE produtos SET estoque=? WHERE id=?").bind(e[2], un.id).run(); expect(await est()).toEqual(e);
    await env.DB.prepare("INSERT INTO olist_cancelamentos (pedido_id, olist_id, olist_numero, valor, teste, estado, proxima_em, por, criado_em) VALUES (?,1,'1',1,0,'espera','2026','a','2026')").bind(id).run();
    await expect(duplicarPedido(env, id, "a")).rejects.toThrow(/Olist/); expect(await n()).toBe(q);
  });
});

it("histórico: do mais novo para o mais antigo, com nome, pagamento e sem mostrar e-mail", async () => {
  await env.DB.prepare("INSERT INTO admins (email, nome, senha_hash, criado_em) VALUES ('ana@x.com','Ana','x','2026')").run().catch(async () => { throw new Error(JSON.stringify((await env.DB.prepare("PRAGMA table_info(admins)").all()).results.map((c: any) => c.name))); });
  const id = await novo(); await mudarSituacao(env, id, "separando", "ana@x.com");
  await env.DB.prepare("INSERT INTO recebimentos (pedido_id, valor, forma, recebido_em, por, criado_em) VALUES (?,1000,'Pix','2026','fora@x.com',?)").bind(id, new Date(Date.now() + 5).toISOString()).run();
  await new Promise((f) => setTimeout(f, 20)); await voltarEtapa(env, id, "separando", "ana@x.com");
  const L = (await historicoDoPedido(env, id)).itens; expect(L.map((x: any) => x.rec ?? x.para)).toEqual(["novo", 1000, "separando", "novo"]);
  expect(L[0]).toMatchObject({ de: "separando", quem: "Ana", nota: "Voltou uma etapa" }); expect(L[3].origem).toBe("cliente"); expect(JSON.stringify(L)).not.toContain("@");
});
