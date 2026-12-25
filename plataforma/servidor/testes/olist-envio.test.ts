// Pedido do site -> Olist (DESLIGADO na loja). Olist simulado com quedas: nenhum pedido se perde e nenhum repete.
import { describe, it, expect, beforeAll, afterAll, vi } from "vitest";
import { ambiente } from "./ambiente";
import { cifrar } from "../src/olist";
import { enfileirarPedido, enviarPedidosOlist, seguradosPorItem, resolverEnvio, andarEnvio } from "../src/olist-envio";

const TOTAL = Number(process.env.ENVIO_TOTAL ?? 60); // 23/12: rodado com 500 (2 min); na bateria de sempre, 60
let env: any, fim: any; const erp: any[] = []; let sorte: () => string = () => "ok", filtroIgnorado = false, leituraFalha: () => boolean = () => false, posts = 0, seq = 0;
const est = (k: string, v: string) => env.DB.prepare("INSERT INTO estado_sync (chave, valor, em) VALUES (?,?,'x') ON CONFLICT(chave) DO UPDATE SET valor=excluded.valor").bind(k, v).run();
const envio = (id: string) => env.DB.prepare("SELECT * FROM olist_envios WHERE pedido_id=?").bind(id).first();
const jaPode = () => env.DB.prepare("UPDATE olist_envios SET proxima_em='2026-01-01T00:00:00.000Z' WHERE estado NOT IN ('conferido','parado')").run(); // adianta o relógio
async function pedido(o: any = {}) {
  const n = 2000 + ++seq, id = `DG${n}`;
  await env.DB.batch([
    env.DB.prepare("INSERT INTO pedidos (id, numero, cliente_id, situacao, pagamento_forma, entrega, subtotal, desconto, desconto_pix, frete, total, teste, controla_estoque, reserva_ativa, criado_em, atualizado_em) VALUES (?,?,?,'novo','pix','retirada',20000,0,1000,500,?,?,0,0,'2026-12-24T01:30:00.000Z','x')").bind(id, n, o.cliente ?? 1, o.total ?? 19500, o.teste ?? 0),
    env.DB.prepare("INSERT INTO pedido_itens (pedido_id, linha, produto_id, sku, nome, quantidade, unitario) VALUES (?,1,?,'AAA','Whey',2,10000)").bind(id, o.produto ?? 1),
  ]);
  await enfileirarPedido(env, id); return id;
}
beforeAll(async () => {
  ({ env, fim } = await ambiente({ CHAVE_CRIPTO: "k".repeat(48), OLIST_CLIENT_ID: "x", OLIST_CLIENT_SECRET: "y", OLIST_ESCRITA: "ligado" }));
  await env.KV.put("olist3:teste", await cifrar(env, JSON.stringify({ access: "a", refresh: "r", expira: Date.now() + 3_600_000 })));
  const cols = "id, sku, nome, marca, categoria, preco, estoque, ativo, ordem, atualizado_em";
  await env.DB.prepare("INSERT INTO categorias (chave, nome, ordem) VALUES ('c','C',1)").run().catch(() => {});
  for (const [id, sku] of [[1, "AAA"], [2, "SEMPAR"]]) await env.DB.prepare(`INSERT INTO produtos (${cols}) VALUES (?,?,'Whey','M','c',10000,9,1,1,'x')`).bind(id, sku).run();
  await env.DB.prepare("INSERT INTO olist_itens (olist_id, codigo, tipo, saldo, reservado, saldo_em, lido_em) VALUES (501,'AAA','N',9,0,'x','x')").run();
  for (const [id, tel] of [[1, "81999990001"], [2, "81999990002"]]) await env.DB.prepare("INSERT INTO clientes (id, telefone, nome, criado_em) VALUES (?,?,'Teste','x')").bind(id, tel).run();
  for (const [id, cel] of [[71, "(81) 9999-0001"], [72, "81 99999-0002"], [73, "81999990002"]]) await env.DB.prepare("INSERT INTO olist_contatos (olist_id, nome, celular, lido_em) VALUES (?,'Teste',?,'x')").bind(id, cel).run();
  await est("olist3:envioConfig", JSON.stringify({ vendedor: 924908135, formas: { pix: 33 } }));
  vi.stubGlobal("fetch", async (url: any, init?: any) => {
    const u = new URL(String(url)), m = init?.method ?? "GET", id = u.pathname.match(/\/pedidos\/(\d+)$/)?.[1];
    if (m === "POST") {
      posts++; const s = sorte();
      if (s === "limite") return new Response("{}", { status: 429 });
      if (s === "recusa") return Response.json({ mensagem: "inválido" }, { status: 400 });
      if (s === "caiu-antes") throw new TypeError("conexão caiu");
      const b = JSON.parse(init.body), novo = { id: 9000 + erp.length, numeroPedido: String(7900 + erp.length), situacao: 0, ecommerce: b.ecommerce, itens: b.itens, corpo: b, valorTotalPedido: b.itens.reduce((x: number, i: any) => x + i.quantidade * i.valorUnitario, 0) - b.valorDesconto + b.valorFrete };
      erp.push(novo);
      if (s === "caiu-depois") throw new TypeError("conexão caiu");
      if (s === "502-depois") return new Response("", { status: 502 });
      return Response.json({ id: novo.id, numeroPedido: novo.numeroPedido });
    }
    if (leituraFalha()) return new Response("{}", { status: 403 });
    if (id) return Response.json(erp.find((p) => p.id === Number(id)));
    const ref = u.searchParams.get("numeroPedidoEcommerce");
    return Response.json({ itens: filtroIgnorado ? erp : erp.filter((p) => p.ecommerce.numeroPedidoEcommerce === ref) });
  });
}, 60_000);
afterAll(async () => { vi.unstubAllGlobals(); await fim?.(); });

describe("pedido do site -> Olist", () => {
  it("desligado: não chama o Olist", async () => {
    const id = await pedido(); expect(await enviarPedidosOlist({ ...env, OLIST_ESCRITA: "desligado" })).toEqual({ andou: 0 }); expect(posts).toBe(0);
    expect((await envio(id)).estado).toBe("fila"); expect((await seguradosPorItem(env)).get("1|")).toBe(2); // a loja já desconta
  });
  it("caminho normal: envia uma vez, confere, e a loja solta quando o Olist já mostra a baixa", async () => {
    await enviarPedidosOlist(env); expect(erp.length).toBe(1);
    const e = await env.DB.prepare("SELECT * FROM olist_envios").first(); expect(e).toMatchObject({ estado: "conferido", olist_id: 9000 });
    expect(erp[0].corpo).toMatchObject({ idContato: 71, data: "2026-12-23", vendedor: { id: 924908135 }, valorDesconto: 10, valorFrete: 5, itens: [{ produto: { id: 501 }, quantidade: 2, valorUnitario: 100 }], pagamento: { formaRecebimento: { id: 33 } } });
    expect((await seguradosPorItem(env)).get("1|")).toBe(2);
    await est("olist3:varrido", new Date(Date.now() + 1000).toISOString()); expect((await seguradosPorItem(env)).size).toBe(0);
    await enfileirarPedido(env, e.pedido_id); await jaPode(); await enviarPedidosOlist(env); expect(erp.length).toBe(1);
  });
  it("caiu depois de gravar: acha pelo número de ligação e não manda de novo", async () => {
    sorte = () => "caiu-depois"; const id = await pedido(); await enviarPedidosOlist(env); expect((await envio(id)).estado).toBe("incerto");
    sorte = () => "ok"; await jaPode(); await enviarPedidosOlist(env); expect((await envio(id)).estado).toBe("conferido");
    expect(erp.filter((p) => p.ecommerce.numeroPedidoEcommerce === id).length).toBe(1);
  });
  it("duas execuções ao mesmo tempo mandam uma vez só", async () => {
    const id = await pedido(), e = await envio(id), antes = posts;
    await Promise.all([andarEnvio(env, e), andarEnvio(env, e), andarEnvio(env, e)]); expect(posts - antes).toBe(1); await jaPode(); await enviarPedidosOlist(env);
  });
  it("o servidor cai no meio do envio: na volta trata como incerto e procura antes", async () => {
    const id = await pedido(); await env.DB.prepare("UPDATE olist_envios SET estado='enviando' WHERE pedido_id=?").bind(id).run(); const antes = posts;
    await jaPode(); await enviarPedidosOlist(env, 1); expect(posts).toBe(antes); expect((await envio(id)).estado).toBe("incerto");
    for (let k = 0; k < 4; k++) { await jaPode(); await enviarPedidosOlist(env); } expect((await envio(id)).estado).toBe("conferido");
  });
  it("Olist ignorando o filtro não engana a busca", async () => { filtroIgnorado = true; const id = await pedido(); await enviarPedidosOlist(env); expect((await envio(id)).estado).toBe("conferido"); filtroIgnorado = false; expect(erp.filter((p) => p.ecommerce.numeroPedidoEcommerce === id).length).toBe(1); });
  it("dúvida para e pede decisão: cadastro repetido, sem par, conta que não fecha; teste não entra", async () => {
    const n = erp.length, a = await pedido({ cliente: 2 }), b = await pedido({ produto: 2 }), c = await pedido({ total: 1 }), t = await pedido({ teste: 1 });
    await enviarPedidosOlist(env); expect(erp.length).toBe(n);
    expect((await envio(a)).erro).toMatch(/2 cadastros/); expect((await envio(b)).erro).toMatch(/não tem par/); expect((await envio(c)).erro).toMatch(/não fecha/); expect(await envio(t)).toBeNull();
    for (const x of [a, b, c]) { expect((await envio(x)).estado).toBe("parado"); expect(await resolverEnvio(env, x, "ja_lancado")).toBe(true); }
  });
  it(`${TOTAL} pedidos com o Olist falhando em 60% das vezes: todos chegam, nenhum repete`, async () => {
    let s = 42; const r = () => (s = (s * 1103515245 + 12345) % 2147483648) / 2147483648; // sorteio fixo: repete igual
    leituraFalha = () => r() < 0.15;
    sorte = () => { const x = r(); return x < 0.4 ? "ok" : x < 0.55 ? "caiu-depois" : x < 0.7 ? "502-depois" : x < 0.85 ? "caiu-antes" : "recusa"; };
    const ids: string[] = []; for (let k = 0; k < TOTAL; k++) ids.push(await pedido());
    for (let v = 0; v < 60; v++) { await jaPode(); await enviarPedidosOlist(env, 500); if (!(await env.DB.prepare("SELECT 1 FROM olist_envios WHERE estado NOT IN ('conferido','parado') LIMIT 1").first())) break; }
    leituraFalha = () => false;
    const cont = new Map<string, number>(); for (const p of erp) cont.set(p.ecommerce.numeroPedidoEcommerce, (cont.get(p.ecommerce.numeroPedidoEcommerce) ?? 0) + 1);
    expect(ids.filter((i) => cont.get(i) !== 1)).toEqual([]);
    const l = (await env.DB.prepare("SELECT estado, COUNT(*) n FROM olist_envios GROUP BY estado").all()).results; expect(l).toEqual([{ estado: "conferido", n: seq - 1 }]);
  }, 170_000);
});
