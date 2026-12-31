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

describe("pedido do site sem pagamento não esconde venda ativa (30/12)", () => {
  it("expirado ou com o Pix aberto: por celular e valor nem junta; pelo nº junta para o cancelamento, mas a venda aparece", async () => {
    const ins = env.DB.prepare("INSERT INTO olist_pedidos (olist_id, numero, data, nome, valor, situacao, cliente_fone, obs_nums, itens_ok, lido_em) VALUES (801,'8801',?,'Davi',24980,?,'81977771010',?,1,'x')");
    const p = (id: string, situacao: string, extra = {}) => ({ id, numero: 4000 + Number(id), telefone: "81977771010", nome: "Davi", total: 24980, criado_em: new Date().toISOString(), situacao, pagamento_status: "pendente", ...extra });
    const ver = async (site: any[]) => { const m = new Map<string, any>(); return { aparece: (await vendasOlist(env, site, m)).some((o) => o.olist_id === 801), liga: [...m.keys()] }; };
    await ins.bind(hoje, "Aprovado", null).run();
    for (const s of ["expirado", "aguardando_pagamento"]) expect(await ver([p("1", s)])).toEqual({ aparece: true, liga: [] });
    expect(await ver([p("1", "novo")])).toEqual({ aparece: false, liga: ["1"] });
    expect(await ver([p("1", "expirado", { pagamento_status: "pago" })])).toEqual({ aparece: false, liga: ["1"] }); // pagou depois do prazo
    expect(await ver([p("1", "expirado"), p("2", "pago", { pagamento_status: "pago" })])).toEqual({ aparece: false, liga: ["2"] }); // tentou de novo e pagou: a venda é a do segundo
    await env.DB.prepare("UPDATE olist_pedidos SET obs_nums=' 4001 ' WHERE olist_id=801").run(); expect(await ver([p("1", "expirado")])).toEqual({ aparece: true, liga: ["1"] });
    await env.DB.prepare("UPDATE olist_pedidos SET situacao='Cancelado' WHERE olist_id=801").run(); expect(await ver([p("1", "expirado")])).toEqual({ aparece: false, liga: ["1"] });
    await env.DB.prepare("DELETE FROM olist_pedidos WHERE olist_id=801").run();
  });
});

describe("vendas de marketplace (28/12)", () => {
  it("vêm marcadas pelo canal ou, sem canal, pelo formato do número; nunca escondem um pedido do site nem viram PDV", async () => {
    const ins = env.DB.prepare("INSERT INTO olist_pedidos (olist_id, numero, data, nome, valor, situacao, cliente_fone, canal, itens_ok, lido_em) VALUES (?,?,?,?,?,?,?,?,?,'x')");
    const org = env.DB.prepare("INSERT INTO olist_pedido_origem (olist_id, numero, origem, ecommerce, em) VALUES (?,?,?,?,'x')");
    await env.DB.batch([
      ins.bind(701, "9001", hoje, "A", 11500, "Aprovado", "81955552222", "Mercado Livre - Conta 1", 1), org.bind(701, "9001", 0, "2000001234567890"),
      ins.bind(702, "9002", hoje, "A", 11500, "Aprovado", "81955552222", null, 1), org.bind(702, "9002", 0, null),
      ins.bind(703, "9003", hoje, "B", 5000, "Cancelado", null, null, 2), org.bind(703, "9003", 0, "2000009876543210"),
      ins.bind(704, "9004", hoje, "C", 5000, "Entregue", null, "Nuvemshop", 1), org.bind(704, "9004", 0, "1550"),
      ins.bind(705, "9005", hoje, "D", 5000, "Entregue", null, null, 1), org.bind(705, "9005", 1, null),
    ]);
    const m = async (site: any[]) => Object.fromEntries((await vendasOlist(env, site)).filter((o) => /^900/.test(o.numero)).map((o) => [o.numero, o.mkt]));
    expect(await m([])).toEqual({ 9001: "Mercado Livre", 9002: "", 9003: "Mercado Livre", 9004: "", 9005: "" });
    // mesmo celular e valor: quem some é a venda direta, a do Mercado Livre não é o pedido do site
    expect(Object.keys(await m([{ numero: 2003, telefone: "81955552222", total: 11500, criado_em: new Date().toISOString(), situacao: "novo" }]))).toEqual(["9001", "9003", "9004", "9005"]);
    await env.DB.prepare("DELETE FROM olist_pedidos WHERE olist_id BETWEEN 701 AND 705").run();
  });
  it.each([["", "2000001234567890", "Mercado Livre"], [null, "701-1234567-1234567", "Amazon"], [null, "251224ABCD12EF", "Shopee"], [null, "1550", ""], [null, "25122412345678", ""], ["Nuvemshop", "2000001234567890", ""], ["Shopee", null, "Shopee"]])("canal %s, nº %s", async (c, n, r) => {
    const { marketplaceDaVenda } = await import("../src/olist-v2-clientes");
    expect(marketplaceDaVenda(c, n)).toBe(r);
  });
});

describe("números das observações do Olist", () => {
  it("guarda só os números", async () => {
    const { numerosObs } = await import("../src/olist-v2-clientes");
    expect(numerosObs({ obs: "Pedido do site #555001, desconto de 30 no frete", obs_interna: "nº 1004" })).toBe(" 555001 1004 ");
    expect(numerosObs({ obs: "" })).toBeNull();
  });
});

describe("junção um para um e limite (24/12, verificação)", () => {
  it("um pedido do site esconde só a melhor venda do Olist; PDV só pelo número", async () => {
    const ins = env.DB.prepare("INSERT INTO olist_pedidos (olist_id, numero, data, nome, valor, situacao, cliente_fone, itens_ok, lido_em) VALUES (?,?,?,?,?,?,?,1,'x')");
    const org = env.DB.prepare("INSERT INTO olist_pedido_origem (olist_id, numero, origem, em) VALUES (?,?,?,'x') ON CONFLICT(olist_id) DO UPDATE SET origem=excluded.origem");
    await env.DB.batch([
      ins.bind(601, "8001", hoje, "A", 11500, "Aprovado", "81955550000"), org.bind(601, "8001", 0),
      ins.bind(602, "8002", hoje, "A", 10000, "Entregue", "81955550000"), org.bind(602, "8002", 1),
      ins.bind(603, "8003", hoje, "A", 11400, "Entregue", "81955550000"), org.bind(603, "8003", 1),
      ins.bind(604, "8004", hoje, "A", 11450, "Aprovado", "81955550000"), org.bind(604, "8004", 0),
    ]);
    const site = [{ numero: 2001, telefone: "81955550000", total: 11500, frete: 1500, criado_em: new Date().toISOString(), situacao: "novo" }];
    const v = (await vendasOlist(env, site)).map((o) => o.numero);
    expect(v.filter((n) => n.startsWith("80")).sort()).toEqual(["8002", "8003", "8004"]); // só a 8001 (valor igual) some
    await env.DB.prepare("DELETE FROM olist_pedidos WHERE olist_id BETWEEN 601 AND 604").run();
  });
  it("pedido do site lançado no balcão ou sem telefone no Olist aparece uma vez só, sem ligar a venda (29/12)", async () => {
    const ins = env.DB.prepare("INSERT INTO olist_pedidos (olist_id, numero, data, nome, valor, situacao, cliente_fone, itens_ok, lido_em) VALUES (?,?,?,?,?,?,?,1,'x')");
    const org = env.DB.prepare("INSERT INTO olist_pedido_origem (olist_id, numero, origem, em) VALUES (?,?,?,'x') ON CONFLICT(olist_id) DO UPDATE SET origem=excluded.origem");
    await env.DB.batch([
      ins.bind(621, "8021", hoje, "ANA CLÁUDIA LIMA", 17010, "Aprovado", null), org.bind(621, "8021", 1), // balcão, sem telefone, mesmo nome
      ins.bind(622, "8022", hoje, "ANA CLAUDIA LIMA", 17010, "Aprovado", null), org.bind(622, "8022", 1), // outra venda igual: continua
      ins.bind(623, "8023", hoje, "Ana Cláudia Lima", 17000, "Aprovado", null), org.bind(623, "8023", 1), // valor diferente
      ins.bind(624, "8024", hoje, "Bia Reis", 9000, "Aprovado", "81955553333"), org.bind(624, "8024", 1), // balcão, mesmo celular
      ins.bind(625, "8025", hoje, "Caio Melo", 8000, "Aprovado", "81955554444"), org.bind(625, "8025", 1), // mesmo nome, outro celular
      ins.bind(626, "8026", hoje, "Davi", 7000, "Aprovado", null), org.bind(626, "8026", 1), // só o primeiro nome não basta
      ins.bind(627, "8027", hoje, "Eva Dias", 6000, "Cancelado", null), org.bind(627, "8027", 0),
      ins.bind(628, "8028", hoje, "Gil Nunes", 5000, "Aprovado", null), org.bind(628, "8028", 1), // o pedido do site venceu sem pagar: a compra no balcão é outra
      ins.bind(629, "8029", hoje, "Hugo Paz", 4000, "Aprovado", null), org.bind(629, "8029", 1), // ainda espera o pagamento: idem
    ]);
    const em = new Date().toISOString(), ped = (n: number, nome: string, total: number, telefone: string) => ({ id: "DG" + n, numero: n, nome, total, telefone, criado_em: em, situacao: "entregue" });
    const ligadas = new Map<string, any>();
    const site = [ped(3001, "Ana Cláudia Lima", 17010, "81955552222"), ped(3002, "Bia R.", 9000, "81955553333"), ped(3003, "Caio Melo", 8000, "81955556666"), ped(3004, "Davi", 7000, "81955557777"), ped(3005, "Eva Dias", 6000, "81955558888"),
      { ...ped(3006, "Gil Nunes", 5000, "81955559999"), situacao: "expirado" }, { ...ped(3007, "Hugo Paz", 4000, "81955550000"), situacao: "aguardando_pagamento" }];
    const v = (await vendasOlist(env, site, ligadas)).map((o) => o.numero).filter((n) => n.startsWith("802")).sort();
    expect(v.filter((n) => n === "8021" || n === "8022")).toHaveLength(1);
    expect(v.filter((n) => n > "8022")).toEqual(["8023", "8025", "8026", "8027", "8028", "8029"]);
    expect(ligadas.size).toBe(0); // palpite não autoriza cancelar nem enviar
    await env.DB.prepare("DELETE FROM olist_pedidos WHERE olist_id BETWEEN 621 AND 629").run();
  });
  it("venda cancelada no Olist e relançada com desconto no frete: some a relançada, sobra a cancelada", async () => {
    const ins = env.DB.prepare("INSERT INTO olist_pedidos (olist_id, numero, data, nome, valor, situacao, cliente_fone, itens_ok, lido_em) VALUES (?,?,?,?,?,?,?,1,'x')");
    await env.DB.batch([ins.bind(611, "8011", hoje, "A", 11500, "Cancelado", "81955551111"), ins.bind(612, "8012", hoje, "A", 10000, "Aprovado", "81955551111")]);
    const site = [{ numero: 2002, telefone: "81955551111", total: 11500, frete: 1500, criado_em: new Date().toISOString(), situacao: "novo" }];
    const v = (await vendasOlist(env, site)).map((o) => o.numero).filter((n) => n.startsWith("801"));
    expect(v).toEqual(["8011"]);
    await env.DB.prepare("DELETE FROM olist_pedidos WHERE olist_id IN (611,612)").run();
  });
  it("traz todas as vendas dos 60 dias, mesmo com mais de 400", async () => {
    const ins = env.DB.prepare("INSERT INTO olist_pedidos (olist_id, numero, data, nome, valor, situacao, itens_ok, lido_em) VALUES (?,?,?,?,?,?,1,'x')");
    const st = [];
    for (let i = 0; i < 520; i++) st.push(ins.bind(10_000 + i, String(10_000 + i), new Date(Date.now() - (i % 55) * 86_400_000).toISOString().slice(0, 10), "B", 100, "Entregue"));
    await env.DB.batch(st);
    const v = await vendasOlist(env, []);
    expect(v.filter((o) => Number(o.olist_id) >= 10_000).length).toBe(520);
    await env.DB.prepare("DELETE FROM olist_pedidos WHERE olist_id >= 10000").run();
  });
  it("venda sem número mostra o WhatsApp do cadastro ligado, sem usar esse número para juntar com o pedido do site", async () => {
    const ins = env.DB.prepare("INSERT INTO olist_pedidos (olist_id, numero, data, nome, valor, situacao, cliente_fone, canal, itens_ok, lido_em) VALUES (?,?,?,?,5000,'Aprovado',?,?,1,'x')");
    const org = env.DB.prepare("INSERT INTO olist_pedido_origem (olist_id, numero, origem, contato_id, em) VALUES (?,?,?,?,'x')");
    const cad = env.DB.prepare("INSERT INTO olist_contatos (olist_id, nome, celular, fone, situacao, lido_em) VALUES (?,?,?,?,?,'x')");
    await env.DB.batch([
      cad.bind(9701, "Duda", "(81) 90000-0001", null, "A"), cad.bind(9702, "Edu", "", "(81) 3000-0002", "A"), cad.bind(9703, "Consumidor Final", "(81) 90000-0003", null, "A"),
      cad.bind(9704, "Fabi", "(81) 90000-0004", null, "E"), cad.bind(9705, "Gil", null, null, "A"),
      ins.bind(780101, "9001", hoje, "Duda", null, null), org.bind(780101, "9001", 1, 9701), // só celular no cadastro: o caso do Fernando
      ins.bind(780102, "9002", hoje, "Edu", null, null), org.bind(780102, "9002", 1, 9702), // só telefone
      ins.bind(780103, "9003", hoje, "Consumidor Final", null, null), org.bind(780103, "9003", 1, 9703),
      ins.bind(780104, "9004", hoje, "Fabi", null, null), org.bind(780104, "9004", 1, 9704), // cadastro excluído
      ins.bind(780105, "9005", hoje, "Gil", null, null), org.bind(780105, "9005", 1, 9705), // cadastro sem número
      ins.bind(780106, "9006", hoje, "Duda", "81900000099", null), org.bind(780106, "9006", 1, 9701), // o número da venda vale primeiro
      ins.bind(780107, "9007", hoje, "Duda", null, null), org.bind(780107, "9007", 1, null), // sem ligação: nunca pelo nome
      ins.bind(780108, "9008", hoje, "Duda", null, "Mercado Livre"), org.bind(780108, "9008", 0, 9701), // marketplace não mostra contato
    ]);
    const fones = (l: any[]) => Object.fromEntries(l.filter((o) => /^900/.test(o.numero)).map((o) => [o.numero, o.telefone]));
    expect(fones(await vendasOlist(env, []))).toEqual({ 9001: "81900000001", 9002: "8130000002", 9003: null, 9004: null, 9005: null, 9006: "81900000099", 9007: null, 9008: null });
    const ligadas = new Map<string, any>();
    await vendasOlist(env, [{ id: "p1", numero: 3001, nome: "Outra Pessoa", telefone: "81900000001", total: 5000, frete: 0, criado_em: new Date().toISOString(), situacao: "novo" }], ligadas);
    expect(ligadas.size).toBe(0);
    await env.DB.batch(["olist_pedidos WHERE olist_id BETWEEN 780101 AND 780108", "olist_pedido_origem WHERE olist_id BETWEEN 780101 AND 780108", "olist_contatos WHERE olist_id BETWEEN 9701 AND 9705"].map((x) => env.DB.prepare("DELETE FROM " + x)));
  });
});
