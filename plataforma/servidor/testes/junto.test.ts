// 27/12: Leve junto pelo que os clientes compram juntos. Conta os pares, escolhe a fonte (Olist ou este sistema) e não deixa sair dado de cliente.
import { it, expect, beforeAll, afterAll } from "vitest";
import { ambiente } from "./ambiente";
import { apurarJuntos, contarJuntos, juntosDaLoja, juntosDoPainel } from "../src/junto";
import worker from "../src/index";

let env: any, fim: any;
beforeAll(async () => { ({ env, fim } = await ambiente()); });
afterAll(async () => { await fim?.(); });
const dia = (n: number) => new Date(Date.now() - n * 86_400_000).toISOString();

it("conta clientes diferentes, não compras repetidas, e ordena pelo que mais sai junto", () => {
  const v = (quem: string, ...ids: number[]) => ({ quem, ids });
  const r = contarJuntos([v("a", 1, 2), v("b", 2, 1, 1), v("c", 1, 2, 3), v("d", 1, 3), v("e", 3, 1), v("f", 1, 2), // 1+2: 4 clientes; 1+3: 3
    v("g", 1, 4), v("g", 1, 4), v("g", 1, 4), // o mesmo cliente três vezes: não vira par
    v("h", 5), v("x", ...Array.from({ length: 11 }, (_, i) => 50 + i)), v("y", ...Array.from({ length: 11 }, (_, i) => 50 + i)), v("z", ...Array.from({ length: 11 }, (_, i) => 50 + i))]);
  expect(r.pares).toEqual([[1, 2, 4], [1, 3, 3]]);
  expect(r.p).toEqual({ 1: [2, 3], 2: [1], 3: [1] });
  expect(r.vendas).toBe(9);
  // empate em 3 clientes: na frente o que quase só sai com este (7), não o que todo mundo leva (8)
  const e = contarJuntos([v("a", 6, 7, 8), v("b", 6, 7, 8), v("c", 6, 7, 8), v("d", 8), v("e", 8)]);
  expect(e.p[6]).toEqual([7, 8]);
});

it("sem Olist usa os pedidos deste sistema; com Olist usa só as vendas de lá, pelo SKU do produto ou do sabor", async () => {
  const produto = env.DB.prepare("INSERT INTO produtos (id, sku, nome, categoria, preco, atualizado_em) VALUES (?,?,?,?,?,'x')");
  await env.DB.batch([produto.bind(1, "WH", "Whey", "proteinas-whey", 100), produto.bind(2, "CR", "Creatina", "amino-creatina", 100), produto.bind(3, "PT", "Pré", "energia-pre-treino", 100),
    env.DB.prepare("INSERT INTO variacoes (produto_id, rotulo, sku) VALUES (1,'Coco','WH-1')")]);
  expect(await juntosDaLoja(env)).toEqual({}); // nada calculado ainda: a loja fica com a regra por categoria
  const cli = (id: number) => env.DB.prepare("INSERT INTO clientes (id, nome, telefone, criado_em) VALUES (?,?,?,'x')").bind(id, "Pessoa " + id, "8190000000" + id);
  const ped = (n: number, c: number, sit: string, quando: string, ids: number[], teste = 0) => [
    env.DB.prepare("INSERT INTO pedidos (id, numero, cliente_id, situacao, pagamento_forma, entrega, subtotal, desconto, desconto_pix, frete, total, criado_em, atualizado_em, teste) VALUES (?,?,?,?,'pix','retirada',1,0,0,0,1,?,'x',?)").bind("P" + n, n, c, sit, quando, teste),
    ...ids.map((id, i) => env.DB.prepare("INSERT INTO pedido_itens (pedido_id, linha, produto_id, nome, quantidade, unitario) VALUES (?,?,?,'x',1,1)").bind("P" + n, i, id))];
  await env.DB.batch([cli(1), cli(2), cli(3), ...ped(1, 1, "novo", dia(1), [1, 3]), ...ped(2, 2, "entregue", dia(30), [1, 3]), ...ped(3, 3, "cancelado", dia(2), [1, 3]), ...ped(4, 3, "novo", dia(100), [1, 3]), ...ped(5, 3, "novo", dia(3), [1, 3], 1), ...ped(6, 3, "aguardando_pagamento", dia(3), [1, 3])]);
  expect((await apurarJuntos(env)).p).toEqual({}); // cancelado, antigo, de teste e não pago não contam: só 2 clientes
  await env.DB.batch(ped(7, 3, "pago", dia(5), [3, 1]));
  expect((await apurarJuntos(env)).p).toEqual({ 1: [3], 3: [1] });

  const ol = (id: number, doc: string | null, itens: string[], quando = dia(10), sit = "Entregue") => env.DB.prepare("INSERT INTO olist_pedidos (olist_id, data, nome, valor, situacao, cliente_doc, itens, itens_ok, lido_em) VALUES (?,?,'Fulano de Tal',1,?,?,?,1,'x')")
    .bind(id, quando.slice(0, 10), sit, doc, JSON.stringify(itens.map((sku) => ({ sku, nome: "x", q: 1, v: 1 }))));
  await env.DB.batch([ol(1, "11122233344", ["wh-1 ", "CR"]), ol(2, "00000000000", ["WH", "CR", "NAO-EXISTE"]), ol(3, "00000000000", ["WH-1", "CR"]), ol(4, null, ["WH", "PT"], dia(10), "Cancelado"), ol(5, null, ["WH", "PT"], dia(120)), ol(6, null, ["WH", "PT"])]);
  const r = await apurarJuntos(env); // consumidor final (documento zerado) conta por venda
  expect(r.p).toEqual({ 1: [2], 2: [1] }); expect(r.pares).toEqual([[1, 2, 3]]); expect(r.vendas).toBe(4);
});

it("a loja recebe só os números dos produtos; o painel vê a contagem e exige login; a tarefa de 3 em 3 horas refaz", async () => {
  const loja: any = await (await worker.fetch(new Request("https://srv/api/estoque"), env, {} as any)).json();
  expect(loja.juntos).toEqual({ 1: [2], 2: [1] });
  expect(JSON.stringify(loja)).not.toMatch(/Fulano|11122233344|vendas|pares/);
  expect((await worker.fetch(new Request("https://srv/api/admin/juntos"), env, {} as any)).status).toBe(401);
  expect(await juntosDoPainel(env)).toMatchObject({ dias: 90, clientes: 3, vendas: 4, produtos: 2, pares: [[1, 2, 3]] });
  await env.DB.prepare("DELETE FROM estado_sync WHERE chave='junto:vendas'").run();
  expect((await juntosDoPainel(env)).pares).toEqual([[1, 2, 3]]); // primeira vez que o painel abre: calcula na hora
});
