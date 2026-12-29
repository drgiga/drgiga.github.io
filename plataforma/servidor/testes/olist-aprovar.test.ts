// Dinheiro entrou -> venda aprovada e conta recebida no Olist (29/12). Olist simulado, desligado na loja.
import { describe, it, expect, beforeAll, afterAll, beforeEach, vi } from "vitest";
import { ambiente } from "./ambiente";
import { cifrar } from "../src/olist";
import { mudarPedidosOlist, cfgPedidosOlist, enviosDosPedidos, situacaoPedidosOlist } from "../src/olist-envio";
import { aprovarVendasOlist, resolverAprovacao } from "../src/olist-aprovar";
import { registrarRecebimento, desfazerRecebimento, marcarDevolvido } from "../src/financeiro";

let env: any, fim: any, n = 0; const vendas = new Map<number, any>(), contas = new Map<number, any>(); let gravou: string[] = [];
let criaConta: (v: any) => any[] = () => [], baixa = "ok", put = "ok", ignoraFiltro = false, atraso = 0, chamadas = 0;
const CFG = { modo: "ligado", desde: "2026-12-01T00:00:00.000Z", provado: true, provadoAprovar: true, vendedor: 1, deposito: 3, formas: { pix: 6, cartao: 7, dinheiro: 5 } };
const config = (o: any = {}) => env.DB.prepare("INSERT INTO estado_sync (chave, valor, em) VALUES ('olist:pedidos',?,'x') ON CONFLICT(chave) DO UPDATE SET valor=excluded.valor").bind(JSON.stringify({ ...CFG, ...o })).run();
const linha = (id: string) => env.DB.prepare("SELECT * FROM olist_aprovacoes WHERE pedido_id=?").bind(id).first();
const minuto = async (vezes = 1) => { for (let k = 0; k < vezes; k++) { await env.DB.prepare("UPDATE olist_aprovacoes SET proxima_em='2000-01-01' WHERE estado IN ('fila','contas')").run(); await aprovarVendasOlist(env); } };
const pagar = (id: string) => env.DB.prepare("UPDATE pedidos SET pagamento_status='pago' WHERE id=?").bind(id).run();
async function venda(o: any = {}) {
  const k = 3000 + ++n, id = `DG${k}`, olistId = 9000 + n, total = 10000 + n;
  await env.DB.prepare("INSERT INTO pedidos (id, numero, cliente_id, nome_pedido, situacao, pagamento_forma, pagamento_status, entrega, subtotal, desconto, desconto_pix, frete, total, teste, controla_estoque, reserva_ativa, criado_em, atualizado_em) VALUES (?,?,1,?,'separando',?,?,'retirada',?,0,0,0,?,?,0,0,'2026-12-24T01:30:00.000Z','x')").bind(id, k, o.nome ?? "Maria", o.forma ?? "pix", o.pago === false ? "pendente" : "pago", total, total, o.teste ?? 0).run();
  await env.DB.prepare("INSERT INTO olist_envios (pedido_id, ref, estado, olist_id, olist_numero, enviado_em, proxima_em, criado_em) VALUES (?,?,?,?,?,?,'x','x')").bind(id, id, o.envio ?? "conferido", olistId, String(7000 + n), o.enviadoEm ?? "2026-12-29T00:00:00.000Z").run();
  vendas.set(olistId, { id: olistId, situacao: o.sit ?? 0, valorTotalPedido: o.valor ?? total / 100, cliente: { id: 55 } });
  return { id, olistId, total };
}
const umaConta = (v: any) => [{ id: v.id + 50000, idVenda: v.id, situacao: "aberto", valor: v.valorTotalPedido, saldo: v.valorTotalPedido, cliente: { id: v.cliente.id } }];
beforeAll(async () => {
  ({ env, fim } = await ambiente({ CHAVE_CRIPTO: "k".repeat(48), OLIST_CLIENT_ID: "x", OLIST_CLIENT_SECRET: "y", PEDIDOS_OLIST: "ligado" }));
  await env.KV.put("olist3:teste", await cifrar(env, JSON.stringify({ access: "a", refresh: "r", expira: Date.now() + 3_600_000 })));
  await env.DB.prepare("INSERT INTO clientes (id, telefone, nome, criado_em) VALUES (1,'81999990001','Maria','x')").run();
  vi.stubGlobal("fetch", async (url: any, init?: any) => {
    const u = new URL(String(url)), m = init?.method ?? "GET", c = u.pathname.replace("/public-api/v3", ""), id = Number(c.match(/\/(\d+)/)?.[1]);
    chamadas++; if (m !== "GET") gravou.push(`${m} ${c}`);
    if (m === "PUT" && /\/situacao$/.test(c)) {
      if (put === "recusa") return Response.json({ mensagem: "x", detalhes: [{ campo: "situacao", mensagem: "Não pode aprovar" }] }, { status: 400 });
      const v = vendas.get(id); if (put !== "ignora") { v.situacao = JSON.parse(init.body).situacao; for (const x of criaConta(v)) contas.set(x.id, x); } return new Response(null, { status: 204 });
    }
    if (m === "POST" && /\/baixar$/.test(c)) {
      const x = contas.get(id), b = JSON.parse(init.body); expect(b).toEqual({ data: expect.stringMatching(/^\d\d\/\d\d\/\d{4}$/), valorPago: x.valor, historico: expect.stringMatching(/^Pedido do site DG/) });
      if (baixa === "recusa") return Response.json({ mensagem: "x", detalhes: [{ campo: "contaDestino", mensagem: "Informe a conta" }] }, { status: 400 });
      if (baixa !== "502-sem-gravar") { x.situacao = "pago"; x.saldo = 0; }
      return baixa === "ok" ? new Response(null, { status: 204 }) : new Response("", { status: 502 });
    }
    if (m !== "GET") throw new Error("gravação inesperada: " + c);
    if (/^\/pedidos\/\d+$/.test(c)) return Response.json(vendas.get(id));
    if (c === "/contas-receber") { if (atraso-- > 0) return Response.json({ itens: [] }); return Response.json({ itens: [...contas.values()].filter((x) => ignoraFiltro || x.idVenda === Number(u.searchParams.get("idVenda"))).map(({ idVenda, ...x }) => x) }); }
    return Response.json({ itens: [] });
  });
}, 60_000);
afterAll(async () => { vi.unstubAllGlobals(); await fim?.(); });
beforeEach(async () => { gravou = []; criaConta = umaConta; baixa = put = "ok"; ignoraFiltro = false; atraso = 0; contas.clear(); vendas.clear(); for (const t of ["olist_aprovacoes", "olist_envios", "olist_cancelamentos", "recebimentos"]) await env.DB.prepare(`DELETE FROM ${t}`).run(); await config(); });

describe("aprovar quando o dinheiro entrar", () => {
  for (const forma of ["pix", "cartao"]) it(`${forma} pago no site: aprova e recebe a conta na mesma volta, uma vez só`, async () => {
    const v = await venda({ forma }); await aprovarVendasOlist(env);
    expect(vendas.get(v.olistId).situacao).toBe(3); expect([...contas.values()][0].situacao).toBe("pago"); expect(await linha(v.id)).toMatchObject({ estado: "feito", erro: null });
    await minuto(3); expect(gravou).toEqual([`PUT /pedidos/${v.olistId}/situacao`, `POST /contas-receber/${v.olistId + 50000}/baixar`]);
    expect((await env.DB.prepare("SELECT nota FROM pedido_eventos WHERE pedido_id=?").bind(v.id).first()).nota).toMatch(/aprovada no Olist, com a conta recebida/);
  });
  it("dinheiro: espera em aberto; metade registrada não aprova; o pagamento inteiro aprova", async () => {
    const v = await venda({ forma: "dinheiro", pago: false }); await minuto(2); expect(gravou).toEqual([]); expect(await linha(v.id)).toBeNull();
    await registrarRecebimento(env, { pedidoId: v.id, valor: 5000, forma: "Dinheiro" }, "loja"); await minuto(); expect(gravou).toEqual([]);
    await registrarRecebimento(env, { pedidoId: v.id, valor: v.total - 5000, forma: "Pix" }, "loja"); await minuto(); expect((await linha(v.id)).estado).toBe("feito"); expect(gravou.length).toBe(2);
  });
  it("não mexe: desligado, aprovação manual, sem prova, em teste com cliente de verdade, cancelado, teste do painel, envio não conferido, venda de antes da escolha", async () => {
    const v = await venda(); for (const c of [{ modo: "desligado" }, { aprovar: "manual" }, { provadoAprovar: false }, { modo: "teste" }, { aprovarDesde: "2026-12-30T00:00:00.000Z" }]) { await config(c); await minuto(2); }
    expect(await aprovarVendasOlist({ ...env, PEDIDOS_OLIST: "desligado" })).toEqual({ andou: 0 }); await config(); await env.DB.prepare("UPDATE pedidos SET situacao='cancelado' WHERE id=?").bind(v.id).run();
    await venda({ teste: 1 }); await venda({ envio: "divergente" }); await minuto(2); expect(gravou).toEqual([]);
  });
  it("desligar ou desfazer o pagamento com a venda já na fila para antes de gravar", async () => {
    const v = await venda(); await env.DB.prepare("INSERT INTO olist_aprovacoes (pedido_id, estado, proxima_em, criado_em) VALUES (?,'fila','2000-01-01','x')").bind(v.id).run();
    await env.DB.prepare("UPDATE pedidos SET pagamento_status='pendente' WHERE id=?").bind(v.id).run(); await minuto(); expect(await linha(v.id)).toMatchObject({ estado: "parado", erro: expect.stringMatching(/mudou aqui/) }); expect(gravou).toEqual([]);
  });
  it("duas execuções ao mesmo tempo: uma aprovação e uma baixa", async () => { await venda(); await Promise.all([1, 2, 3].map(() => aprovarVendasOlist(env))); await minuto(2); expect(gravou.length).toBe(2); });
  it("a loja já aprovou lá: só recebe a conta; já recebeu lá: não grava nada", async () => {
    const a = await venda({ sit: 3 }); for (const x of umaConta(vendas.get(a.olistId))) contas.set(x.id, x); await minuto(); expect(gravou).toEqual([`POST /contas-receber/${a.olistId + 50000}/baixar`]);
    gravou = []; const b = await venda({ sit: 6 }); for (const x of umaConta(vendas.get(b.olistId))) contas.set(x.id, { ...x, situacao: "pago", saldo: 0 }); await minuto(); expect(gravou).toEqual([]); expect((await linha(b.id)).estado).toBe("feito");
  });
  it("a conta demora a aparecer: procura de novo; nunca aparece: termina sem baixa", async () => {
    atraso = 1; const a = await venda(); await minuto(2); expect((await linha(a.id)).estado).toBe("feito"); expect(gravou.length).toBe(2);
    gravou = []; criaConta = () => []; const b = await venda(); await minuto(4); expect((await linha(b.id)).estado).toBe("feito"); expect(gravou.length).toBe(1);
  });
  it("na dúvida de qual conta é, não dá baixa: filtro ignorado, valor, cliente, duas contas ou recebimento parcial", async () => {
    ignoraFiltro = true; contas.set(1, { id: 1, idVenda: 1, situacao: "aberto", valor: 9, cliente: { id: 8 } }); const a = await venda(); await minuto(2); expect(await linha(a.id)).toMatchObject({ estado: "parado", erro: expect.stringMatching(/Não tenho certeza/) }); ignoraFiltro = false;
    const jeitos: ((v: any) => any[])[] = [(v) => [{ ...umaConta(v)[0], valor: 1 }], (v) => [{ ...umaConta(v)[0], cliente: { id: 99 } }], (v) => [...umaConta(v), { ...umaConta(v)[0], id: 7 }], (v) => [{ ...umaConta(v)[0], situacao: "parcial" }], (v) => [{ ...umaConta(v)[0], saldo: 1 }]];
    for (const j of jeitos) { criaConta = j; const v = await venda(); await minuto(2); expect((await linha(v.id)).estado).toBe("parado"); }
    expect(gravou.filter((x) => /baixar/.test(x))).toEqual([]);
  });
  it("baixa sem resposta: só confere, nunca pede outra vez, nem com Tentar de novo", async () => {
    baixa = "502-gravou"; const a = await venda(); await minuto(3); expect((await linha(a.id)).estado).toBe("feito"); expect(gravou.length).toBe(2);
    gravou = []; baixa = "502-sem-gravar"; const b = await venda(); await minuto(5); expect(await linha(b.id)).toMatchObject({ estado: "parado", erro: expect.stringMatching(/segue em aberto/) });
    await resolverAprovacao(env, b.id, "tentar", "loja"); await minuto(5); expect(gravou.filter((x) => /baixar/.test(x)).length).toBe(1); await resolverAprovacao(env, b.id, "resolvido", "loja"); expect((await linha(b.id)).estado).toBe("feito");
  });
  it("recusa do Olist para com o motivo em palavras, e Tentar de novo refaz", async () => {
    put = "recusa"; const a = await venda(); await minuto(); expect(await linha(a.id)).toMatchObject({ estado: "parado", erro: "O Olist não aceitou aprovar a venda. Não pode aprovar." });
    put = "ok"; baixa = "recusa"; await resolverAprovacao(env, a.id, "tentar", "loja"); await minuto(2); expect(await linha(a.id)).toMatchObject({ estado: "parado", baixou_em: null, erro: expect.stringMatching(/não aceitou a baixa da conta. Informe a conta/) });
    baixa = "ok"; await resolverAprovacao(env, a.id, "tentar", "loja"); await minuto(2); expect((await linha(a.id)).estado).toBe("feito");
    put = "ignora"; const b = await venda(); await minuto(2); expect((await linha(b.id)).erro).toMatch(/não aprovou/); await expect(resolverAprovacao(env, a.id, "tentar", "loja")).rejects.toThrow(/já mudou/); await expect(resolverAprovacao(env, a.id, "x", "loja")).rejects.toThrow(/desconhecida/);
  });
  it("venda cancelada, incompleta ou com outro valor no Olist: para sem gravar", async () => { for (const o of [{ sit: 2 }, { sit: 8 }, { valor: 1 }]) { const v = await venda(o); await minuto(); expect((await linha(v.id)).estado).toBe("parado"); } expect(gravou).toEqual([]); });
  it("dinheiro devolvido ou recebimento desfeito depois: avisa a loja, não mexe lá; pagou de novo, confere outra vez", async () => {
    const a = await venda(); await minuto(2); await marcarDevolvido(env, a.id, "loja"); gravou = []; await config({ modo: "desligado" }); await aprovarVendasOlist(env); expect(await linha(a.id)).toMatchObject({ estado: "desfeito", erro: expect.stringMatching(/Acerte a venda e a conta/) }); await config();
    await resolverAprovacao(env, a.id, "resolvido", "loja"); expect(await linha(a.id)).toBeNull(); await minuto(2); expect(await linha(a.id)).toBeNull();
    const b = await venda({ pago: false }), r = await registrarRecebimento(env, { pedidoId: b.id, valor: b.total, forma: "Pix" }, "loja"); await minuto(2); await desfazerRecebimento(env, r.id, "loja"); gravou = []; await minuto(); expect((await linha(b.id)).estado).toBe("desfeito"); expect(gravou).toEqual([]);
    await resolverAprovacao(env, b.id, "resolvido", "loja"); await pagar(b.id); await minuto(2); expect((await linha(b.id)).estado).toBe("feito"); expect(gravou).toEqual([]); // a conta já estava recebida
  });
  it("passa do 50º pedido: 60 pagos aprovam todos, e um novo entra depois", async () => {
    for (let k = 0; k < 60; k++) await venda(); await minuto(70); expect((await env.DB.prepare("SELECT COUNT(*) q FROM olist_aprovacoes WHERE estado='feito'").first()).q).toBe(60);
    const v = await venda(); await minuto(2); expect((await linha(v.id)).estado).toBe("feito"); expect(gravou.length).toBe(122);
  }, 60_000);
  it("venda enviada há mais de 60 dias não é relida", async () => { const v = await venda({ enviadoEm: new Date(Date.now() - 61 * 864e5).toISOString() }); await minuto(); expect(await linha(v.id)).toBeNull(); });
  it("diz como terminou, e devolvido com a venda parada pede uma vez só", async () => {
    const a = await venda(); await minuto(2); expect((await linha(a.id)).fim).toBe("recebida"); criaConta = () => []; const b = await venda(); await minuto(4); expect((await linha(b.id)).fim).toBe("sem_conta"); criaConta = umaConta;
    baixa = "recusa"; const c = await venda(), d = await venda(); await minuto(4); await resolverAprovacao(env, c.id, "resolvido", "loja"); expect(await linha(c.id)).toMatchObject({ estado: "feito", fim: "loja" });
    await marcarDevolvido(env, d.id, "loja"); await minuto(); expect((await linha(d.id)).estado).toBe("parado"); await resolverAprovacao(env, d.id, "resolvido", "loja"); await minuto(3); expect(await linha(d.id)).toBeNull();
  });
  it("cada venda cabe em poucas chamadas ao Olist", async () => { chamadas = 0; await venda(); await aprovarVendasOlist(env); expect(chamadas).toBeLessThanOrEqual(8); chamadas = 0; for (let k = 0; k < 6; k++) await venda(); await aprovarVendasOlist(env); expect(chamadas).toBeLessThanOrEqual(9); });
  it("sem a tabela da 0082: a tela Pedidos e a configuração abrem do mesmo jeito", async () => {
    const v = await venda(); await env.DB.prepare("ALTER TABLE olist_aprovacoes RENAME TO guardada").run();
    try { expect((await enviosDosPedidos(env)).get(v.id)).toMatchObject({ estado: "conferido", ap: null }); expect(((await situacaoPedidosOlist(env)) as any).itens[0]).toMatchObject({ pedido_id: v.id, ap_estado: null }); }
    finally { await env.DB.prepare("ALTER TABLE guardada RENAME TO olist_aprovacoes").run(); }
  });
  it("a prova só vale com uma baixa nossa no Pix ou no cartão", async () => {
    await config({ modo: "teste", provadoAprovar: false }); const provou = async () => (await cfgPedidosOlist(env)).provadoAprovar;
    criaConta = () => []; await venda({ nome: "TESTE A" }); await minuto(4); expect(await provou()).toBe(false); criaConta = umaConta;
    await venda({ nome: "TESTE B", forma: "dinheiro" }); await minuto(2); expect(await provou()).toBe(false);
    criaConta = (v) => [{ ...umaConta(v)[0], situacao: "pago", saldo: 0 }]; await venda({ nome: "TESTE C" }); await minuto(2); expect(await provou()).toBe(false); criaConta = umaConta;
    await venda({ nome: "TESTE D", forma: "cartao" }); await minuto(2); expect(await provou()).toBe(true);
  });
  it("Ligado só depois de um TESTE pago de ponta a ponta; mudar para manual e voltar não pega venda antiga", async () => {
    await config({ modo: "teste", provadoAprovar: false }); await expect(mudarPedidosOlist(env, { modo: "ligado" }, "dono")).rejects.toThrow(/venda paga/);
    const real = await venda(), t = await venda({ nome: "TESTE Site" }); await minuto(2); expect(await linha(real.id)).toBeNull(); expect((await linha(t.id)).estado).toBe("feito"); expect(gravou.length).toBe(2);
    expect((await cfgPedidosOlist(env)).provadoAprovar).toBe(true); expect(await mudarPedidosOlist(env, { modo: "ligado", aprovar: "manual" }, "dono")).toMatchObject({ modo: "ligado", aprovar: "manual" }); gravou = [];
    await mudarPedidosOlist(env, { aprovar: "pago" }, "dono"); await minuto(2); expect(await linha(real.id)).toBeNull(); expect(gravou).toEqual([]); await expect(mudarPedidosOlist(env, { aprovar: "x" }, "dono")).rejects.toThrow(/quando aprovar/);
  });
});
