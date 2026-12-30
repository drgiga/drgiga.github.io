// Claude -> Olist (27/12), com o Olist simulado: nada sai desligado, nada repete, e o que foi mostrado é o que vai.
import { describe, it, expect, beforeAll, afterAll, beforeEach, vi } from "vitest";
import { ambiente } from "./ambiente";
import { cifrar } from "../src/olist";
import { criarChaveAssistente, mudarAssistente } from "../src/assistente";
import { limparRegistrosAntigos } from "../src/retencao";
import worker from "../src/index";

let env: any, fim: any, chave = "", modo = "ok", escritas: string[] = [], vendedoresFechado = false, semLigacao = false, erraTotal = false;
const contatos = new Map<number, any>(), pedidos = new Map<number, any>();
const BASE = "https://srv.teste";
async function api(m: string, c: string, corpo?: any, k = chave) {
  const r = await worker.fetch(new Request(BASE + "/api/assistente" + c, { method: m, headers: { Authorization: "Bearer " + k }, body: corpo ? JSON.stringify(corpo) : undefined }), env);
  return { s: r.status, ...(await r.json() as any) };
}
const ligar = (contatos: string, pedidos: string) => mudarAssistente(env, { contatos, pedidos }, "dono");
const ok = (p: any, extra = {}) => api("POST", `/propostas/${p.proposta}/confirmar`, { confirmo: true, ...extra });
const passaTempo = (id: string, seg: number) => env.DB.prepare("UPDATE assistente_propostas SET iniciado_em=? WHERE id=?").bind(new Date(Date.now() - seg * 1000).toISOString(), id).run();
const venda = (o: any = {}) => ({ contatoId: 11, vendedorId: 5, formaId: 33, itens: [{ sku: "AAA", quantidade: 2, valorUnitario: 100 }], desconto: 10, frete: 5, total: 195, ...o });

beforeAll(async () => {
  ({ env, fim } = await ambiente({ CHAVE_CRIPTO: "k".repeat(48), OLIST_CLIENT_ID: "x", OLIST_CLIENT_SECRET: "y" }));
  await env.KV.put("olist3:teste", await cifrar(env, JSON.stringify({ access: "a", refresh: "r", expira: Date.now() + 3_600_000 })));
  const it = "INSERT INTO olist_itens (olist_id, codigo, nome, tipo, pai_id, grade, saldo, reservado, preco, lido_em) VALUES (?,?,?,?,?,?,?,0,?,'x')";
  for (const x of [[501, "AAA", "Whey", "N", null, null, 9, 10000], [502, "PAI", "Creatina", "P", null, null, 0, 5000], [503, "PAI-1", "Creatina", "V", 502, "Uva", 1, 5000], [504, "DUP", "Um", "N", null, null, 1, 100], [505, "DUP", "Dois", "N", null, null, 1, 100]]) await env.DB.prepare(it).bind(...x).run();
  await env.DB.prepare("INSERT INTO olist_contatos (olist_id, nome, celular, lido_em) VALUES (13,'Velho','(81) 97777-0003','x'), (12,'Maria','(81) 98888-0002','x')").run();
  vi.stubGlobal("fetch", async (url: any, init?: any) => {
    const u = new URL(String(url)), m = init?.method ?? "GET", c = u.pathname.replace("/public-api/v3", ""), b = init?.body ? JSON.parse(init.body) : null, q = u.searchParams, id = Number(c.match(/\/(\d+)/)?.[1]);
    if (m !== "GET") {
      escritas.push(`${m} ${c}`);
      if (modo === "recusa") return Response.json({ mensagem: "inválido" }, { status: 400 });
      if (modo === "caiu-antes") throw new TypeError("caiu");
      let r: any = null;
      if (c === "/contatos") { const n = 100 + contatos.size; contatos.set(n, { id: n, codigo: String(n), ...b }); r = { id: n }; }
      else if (m === "PUT" && c.startsWith("/contatos/")) contatos.set(id, { id, tipos: contatos.get(id).tipos, vendedor: b.vendedor, contatos: contatos.get(id).contatos, ...Object.fromEntries(Object.entries(b).filter(([k]) => k !== "tipos" && k !== "vendedor")) }); // o que não veio some
      else if (c === "/pedidos") {
        const n = 9000 + pedidos.size, soma = b.itens.reduce((s: number, i: any) => s + i.quantidade * i.valorUnitario, 0);
        pedidos.set(n, { id: n, numeroPedido: n - 1000, situacao: 0, cliente: { id: b.idContato, nome: contatos.get(b.idContato).nome }, vendedor: { ...b.vendedor, nome: "LILA" }, itens: b.itens, valorTotalPedido: soma - b.valorDesconto + b.valorFrete + (erraTotal ? 1 : 0), ecommerce: semLigacao ? {} : b.ecommerce, observacoes: b.observacoes, corpo: b }); r = { id: n, numeroPedido: String(n - 1000) };
      } else if (c.endsWith("/situacao")) pedidos.get(id).situacao = b.situacao;
      if (modo === "caiu-depois") throw new TypeError("caiu");
      if (modo === "502-depois") return new Response("", { status: 502 });
      return r ? Response.json(r) : new Response(null, { status: 204 });
    }
    if (c === "/vendedores") return vendedoresFechado ? new Response("{}", { status: 403 }) : Response.json({ itens: [{ id: 5, situacao: "A", contato: { nome: "LILA" } }, { id: 6, situacao: "I", contato: { nome: "ANTIGO" } }] });
    if (c === "/formas-recebimento") return Response.json({ itens: [{ id: 33, nome: "Pix" }] });
    if (c === "/meios-recebimento" || c === "/depositos") return Response.json({ itens: [] });
    if (c === "/contatos") return Response.json({ itens: [...contatos.values()].filter((x) => !q.get("celular") || x.celular === q.get("celular")) });
    if (c.startsWith("/contatos/")) return contatos.has(id) ? Response.json(contatos.get(id)) : Response.json({ mensagem: "não achei" }, { status: 404 });
    if (c === "/pedidos") return Response.json({ itens: [...pedidos.values()].filter((p) => !q.get("numeroPedidoEcommerce") || p.ecommerce.numeroPedidoEcommerce === q.get("numeroPedidoEcommerce")).map((p) => ({ ...p, observacoes: undefined, valor: String(p.valorTotalPedido) })) });
    if (c.startsWith("/pedidos/")) return Response.json(pedidos.get(id));
    return new Response("{}", { status: 404 });
  });
}, 60_000);
afterAll(async () => { vi.unstubAllGlobals(); await fim?.(); });
beforeEach(async () => {
  modo = "ok"; escritas = []; vendedoresFechado = semLigacao = erraTotal = false; contatos.clear(); pedidos.clear();
  await env.DB.prepare("DELETE FROM assistente_propostas").run();
  contatos.set(11, { id: 11, nome: "TESTE CLAUDE", codigo: "900", tipoPessoa: "F", celular: "(81) 98888-0001", email: "a@b.c", situacao: "B", observacoes: "cliente antigo", endereco: { endereco: "Rua A", numero: "1", cep: "54430-050", municipio: "Jaboatão", uf: "PE" }, vendedor: { id: 5, nome: "LILA" }, tipos: [{ id: 3, descricao: "Cliente" }], contatos: [{ id: 1, nome: "Mãe", telefone: "81 3333-0000" }] });
  contatos.set(12, { id: 12, nome: "Maria", celular: "(81) 98888-0002", situacao: "B", endereco: {} });
  chave = (await criarChaveAssistente(env, "dono")).nova; await ligar("ligado", "ligado");
});

describe("porta", () => {
  it("sem chave, com chave errada ou trocada não entra; a chave não abre o painel nem é guardada", async () => {
    expect((await api("GET", "/estado", undefined, "")).s).toBe(401); expect((await api("GET", "/estado", undefined, "dgc_errada")).s).toBe(401);
    const velha = chave; chave = (await criarChaveAssistente(env, "dono")).nova;
    expect((await api("GET", "/estado", undefined, velha)).s).toBe(401); expect((await api("GET", "/estado")).s).toBe(200);
    expect((await worker.fetch(new Request(BASE + "/api/admin/pedidos", { headers: { Authorization: "Bearer " + chave } }), env)).status).toBe(401);
    expect((await worker.fetch(new Request(BASE + "/api/admin/assistente", { method: "PUT", headers: { Authorization: "Bearer " + chave }, body: '{"pedidos":"ligado"}' }), env)).status).toBe(401);
    expect(JSON.stringify((await env.DB.prepare("SELECT * FROM estado_sync").all()).results)).not.toContain(chave);
  });
  it("nasce desligado: não lê cliente, não propõe, não grava, nem o que já estava proposto", async () => {
    const ps = [await api("POST", "/contatos/propor", { id: 11, email: "x@y.z" }), await api("POST", "/pedidos/propor", venda())];
    await env.DB.prepare("DELETE FROM estado_sync WHERE chave='assistente:modos'").run();
    expect(await api("GET", "/estado")).toMatchObject({ contatos: "desligado", pedidos: "desligado" });
    for (const p of ps) { expect(await ok(p)).toMatchObject({ s: 403, erro: /desligado/ }); expect((await api("GET", `/propostas/${p.proposta}`)).resumo).toBeNull(); }
    for (const [m, c, b] of [["GET", "/contatos?celular=81988880002"], ["GET", "/opcoes"], ["GET", "/produtos?q=whey"], ["GET", "/estoque?ids=501"], ["POST", "/contatos/propor", { id: 11, email: "z@z.z" }], ["POST", "/pedidos/propor", venda()], ["POST", "/situacao/propor", {}]] as any) expect(await api(m, c, b)).toMatchObject({ s: 403, erro: /Desligado/ });
    expect(JSON.stringify(await api("GET", "/estado"))).not.toMatch(/TESTE|8888/);
    expect(escritas).toEqual([]);
  });
  it("em teste: só cadastro TESTE", async () => {
    await ligar("teste", "teste");
    for (const p of [await api("POST", "/contatos/propor", { id: 12, email: "x@y.z" }), await api("POST", "/contatos/propor", { id: 12, nome: "TESTE Maria" }), await api("POST", "/pedidos/propor", venda({ contatoId: 12 }))]) expect((await ok(p)).s).toBe(403);
    expect(escritas).toEqual([]);
    expect((await ok(await api("POST", "/contatos/propor", { id: 11, email: "x@y.z" }))).estado).toBe("feita"); expect((await ok(await api("POST", "/pedidos/propor", venda()))).estado).toBe("feita");
  });
  it("separado de estoque e promoção: OLIST_ESCRITA segue desligado e não libera nem impede; quem manda é o botão do dono", async () => {
    expect(env.OLIST_ESCRITA).toBe("desligado"); const p = await api("POST", "/pedidos/propor", venda()); expect((await ok(p)).estado).toBe("feita");
    env.OLIST_ESCRITA = "ligado"; try { const q = await api("POST", "/pedidos/propor", venda({ frete: 6, total: 196 })); await ligar("desligado", "desligado"); escritas = []; expect((await ok(q)).s).toBe(403); expect(escritas).toEqual([]); } finally { env.OLIST_ESCRITA = "desligado"; }
  });
  it("sem confirmo não grava", async () => { const p = await api("POST", "/pedidos/propor", venda()); expect((await api("POST", `/propostas/${p.proposta}/confirmar`, {})).s).toBe(400); expect(escritas).toEqual([]); });
});

describe("contato", () => {
  it("muda só o pedido e mantém o resto do cadastro", async () => {
    const p = await api("POST", "/contatos/propor", { id: 11, celular: "81 98888-0009", endereco: { numero: "20" } });
    expect(p.resumo.muda).toEqual([{ campo: "celular", de: "81988880001", para: "81988880009" }, { campo: "endereco.numero", de: "1", para: "20" }]);
    expect(await ok(p)).toMatchObject({ estado: "feita", erro: null });
    expect(contatos.get(11)).toMatchObject({ nome: "TESTE CLAUDE", celular: "(81) 98888-0009", email: "a@b.c", observacoes: "cliente antigo", endereco: { endereco: "Rua A", numero: "20", cep: "54430-050" }, vendedor: { id: 5 } });
    await ok(p); expect(escritas.length).toBe(1);
  });
  it("não cria cadastro com celular que já existe, nem pela cópia do banco; outro DDD só avisa", async () => {
    expect(await api("POST", "/contatos/propor", { nome: "Novo", celular: "(81) 98888-0002" })).toMatchObject({ s: 409, erro: /Maria/ });
    contatos.set(13, { id: 13, nome: "Velho", celular: "81 97777 0003", situacao: "B" });
    expect((await api("POST", "/contatos/propor", { nome: "Novo", celular: "81977770003" })).s).toBe(409);
    expect((await api("POST", "/contatos/propor", { nome: "Novo", celular: "11988880002" })).resumo.avisos[0]).toMatch(/outro DDD: Maria/);
  });
  it("trocar para o celular de outro cadastro pede confirmação a mais", async () => {
    const p = await api("POST", "/contatos/propor", { id: 11, celular: "81988880002" }); expect((await ok(p)).s).toBe(409); expect(escritas).toEqual([]);
    expect((await ok(p, { repetidoOk: true })).estado).toBe("feita");
  });
  it("campo que a API não recebe: avisa no resumo e acusa se sumir", async () => {
    contatos.get(11).listaPreco = { id: 7 }; const p = await api("POST", "/contatos/propor", { id: 11, email: "n@n.n" });
    expect(p.resumo.avisos[0]).toMatch(/podem se perder: contatos, listaPreco/); expect(await ok(p)).toMatchObject({ estado: "divergente", erro: /listaPreco/ });
  });
  it("cadastro mudou depois do resumo: não passa por cima", async () => { const p = await api("POST", "/contatos/propor", { id: 11, email: "n@n.n" }); contatos.get(11).nome = "TESTE Outro"; expect((await ok(p)).s).toBe(409); expect(escritas).toEqual([]); });
  it("novo que caiu depois de gravar: acha e não cria outro", async () => {
    const p = await api("POST", "/contatos/propor", { nome: "TESTE Novo", celular: "81966660001" }); modo = "caiu-depois"; expect((await ok(p)).estado).toBe("incerto");
    modo = "ok"; expect((await ok(p)).estado).toBe("feita"); expect(escritas.length).toBe(1);
  });
});

describe("pedido", () => {
  it("resumo, envio, conferência, aprovar, entregar e cancelar", async () => {
    const p = await api("POST", "/pedidos/propor", venda({ numeroSite: "#463323", situacao: "entregue" }));
    expect(p.resumo).toMatchObject({ cliente: "TESTE CLAUDE", vendedor: "LILA", numeroSite: "463323", situacaoFinal: "entregue", repetidos: [] }); expect(p.resumo.total.replace(/\s/g, " ")).toBe("R$ 195,00");
    expect(await ok(p)).toMatchObject({ estado: "feita", olistNumero: "8000", resultado: { situacao: "Entregue", ligacaoGuardada: true } });
    expect(escritas).toEqual(["POST /pedidos", "PUT /pedidos/9000/situacao", "PUT /pedidos/9000/situacao"]);
    expect(pedidos.get(9000).corpo).toMatchObject({ idContato: 11, vendedor: { id: 5 }, valorDesconto: 10, valorFrete: 5, itens: [{ produto: { id: 501 }, quantidade: 2, valorUnitario: 100 }], }); expect(pedidos.get(9000).corpo.pagamento).toEqual({ formaRecebimento: { id: 33 } });
    expect(await api("POST", "/pedidos/propor", venda({ numeroSite: "463323" }))).toMatchObject({ s: 409, erro: /já foi lançado.*8000/ });
    expect((await ok(await api("POST", "/situacao/propor", { numero: "8000", para: "cancelado" }))).estado).toBe("feita"); expect(pedidos.get(9000).situacao).toBe(2);
    expect((await api("POST", "/pedidos/propor", venda({ numeroSite: "463323" }))).s).toBe(200); // cancelado libera um novo
  });
  it("recusa o que está errado ou faltando", async () => {
    for (const [o, e] of [[{ vendedorId: undefined }, /vendedor/], [{ vendedorId: 6 }, /Vendedor/], [{ formaId: 99 }, /pagamento/i], [{ total: 200 }, /não fecha/], [{ contatoId: 77 }, /não encontrado/], [{ itens: [{ sku: "ZZZ", quantidade: 1, valorUnitario: 1 }] }, /não encontrado/], [{ itens: [{ sku: "PAI", quantidade: 1, valorUnitario: 1 }] }, /sabor/], [{ itens: [{ sku: "DUP", quantidade: 1, valorUnitario: 1 }] }, /repetido/], [{ itens: [{ sku: "AAA", quantidade: 0, valorUnitario: 1 }] }, /Quantidade/], [{ parcelas: [{ dias: 0, valor: 1 }] }, /somam/]] as any) {
      const r = await api("POST", "/pedidos/propor", venda(o)); expect(r.s).toBeGreaterThanOrEqual(400); expect(r.s).toBeLessThan(500); expect(r.erro).toMatch(e);
    }
  });
  it("avisa preço diferente e falta de estoque", async () => { const r = await api("POST", "/pedidos/propor", venda({ itens: [{ sku: "PAI-1", quantidade: 2, valorUnitario: 40 }], desconto: 0, frete: 0, total: 80 })); expect(r.resumo.avisos.join()).toMatch(/estoque 1, pedido 2.*no Olist custa/); });
  it("mesmo cliente e valor: pede confirmação a mais", async () => {
    await ok(await api("POST", "/pedidos/propor", venda())); const p = await api("POST", "/pedidos/propor", venda()); expect(p.resumo.repetidos[0]).toMatch(/8000/);
    expect((await ok(p)).s).toBe(409); expect(pedidos.size).toBe(1); expect((await ok(p, { repetidoOk: true })).estado).toBe("feita");
  });
  it("dois resumos do mesmo pedido confirmados juntos: sai um só", async () => {
    const a = await api("POST", "/pedidos/propor", venda({ numeroSite: "777777" })), b = await api("POST", "/pedidos/propor", venda({ numeroSite: "777777" }));
    await Promise.all([ok(a), ok(b), ok(a)]); expect(pedidos.size).toBe(1);
  });
  it("igual a um que ficou incerto: aparece no resumo e pede confirmação a mais", async () => {
    const a = await api("POST", "/pedidos/propor", venda()); modo = "caiu-antes"; expect((await ok(a)).estado).toBe("incerto"); modo = "ok";
    const b = await api("POST", "/pedidos/propor", venda()); expect(b.resumo.repetidos[0]).toMatch(/sem resposta/); expect((await ok(b)).s).toBe(409); expect(pedidos.size).toBe(0);
  });
  it("dois resumos iguais sem número do site, confirmados juntos: sai um só", async () => {
    const l = [await api("POST", "/pedidos/propor", venda()), await api("POST", "/pedidos/propor", venda()), await api("POST", "/pedidos/propor", venda())];
    await Promise.all(l.map((x) => ok(x))); expect(pedidos.size).toBe(1);
  });
  it("desligado no meio: o incerto só procura, sem mudar a situação", async () => {
    const p = await api("POST", "/pedidos/propor", venda({ situacao: "entregue" })); modo = "caiu-depois"; await ok(p); modo = "ok"; escritas = [];
    await ligar("desligado", "desligado"); expect(await ok(p)).toMatchObject({ s: 200, estado: "divergente", resumo: null }); expect(escritas).toEqual([]); expect(pedidos.get(9000).situacao).toBe(0);
  });
  it("mudança de situação incerta: desligado não grava; duas conferências juntas não gravam em dobro", async () => {
    await ok(await api("POST", "/pedidos/propor", venda())); const c = await api("POST", "/situacao/propor", { numero: "8000", para: "aprovado" });
    await env.DB.prepare("UPDATE assistente_propostas SET estado='incerto', iniciado_em=criado_em WHERE id=?").bind(c.proposta).run(); escritas = [];
    await ligar("ligado", "desligado"); expect((await ok(c)).s).toBe(403); expect(escritas).toEqual([]);
    await ligar("ligado", "ligado"); await Promise.all([ok(c), ok(c), ok(c)]); expect(escritas).toEqual(["PUT /pedidos/9000/situacao"]); expect((await api("GET", `/propostas/${c.proposta}`)).estado).toBe("feita");
  });
  it("30 dias depois: sai o dado do cliente, ficam número, estado e data", async () => {
    await ok(await api("POST", "/pedidos/propor", venda())); await ok(await api("POST", "/contatos/propor", { id: 11, email: "n@n.n" }));
    await limparRegistrosAntigos(env, Date.now() + 29 * 864e5); expect(JSON.stringify((await env.DB.prepare("SELECT * FROM assistente_propostas").all()).results)).toMatch(/TESTE CLAUDE/);
    await limparRegistrosAntigos(env, Date.now() + 31 * 864e5); const l = (await env.DB.prepare("SELECT * FROM assistente_propostas ORDER BY tipo").all()).results;
    expect(JSON.stringify(l)).not.toMatch(/TESTE|8888|a@b|n@n|Rua A/); expect(l[1]).toMatchObject({ olist_numero: "8000", estado: "feita", antes: null }); expect(l[1].terminado_em).toBeTruthy();
    expect((await ok({ proposta: l[1].id })).estado).toBe("feita");
  });
  for (const [m, sem] of [["caiu-depois", false], ["502-depois", true]] as const) it(`${m}${sem ? ", e o Olist sem guardar a ligação" : ""}: acha o pedido e não manda outro`, async () => {
    const p = await api("POST", "/pedidos/propor", venda()); modo = m; semLigacao = sem; expect((await ok(p)).estado).toBe("incerto");
    modo = "ok"; expect((await ok(p)).estado).toBe("feita"); expect(escritas.filter((x) => x === "POST /pedidos").length).toBe(1);
  });
  it("caiu antes de gravar: espera 1 minuto, diz que não chegou e não reenvia", async () => {
    const p = await api("POST", "/pedidos/propor", venda()); modo = "caiu-antes"; await ok(p); modo = "ok"; expect((await ok(p)).s).toBe(409);
    await passaTempo(p.proposta, 90); expect(await ok(p)).toMatchObject({ estado: "recusada", erro: /não chegou/ }); expect(pedidos.size).toBe(0);
  });
  it("servidor caiu no meio do envio: procura antes", async () => { const p = await api("POST", "/pedidos/propor", venda()); await env.DB.prepare("UPDATE assistente_propostas SET estado='enviando' WHERE id=?").bind(p.proposta).run(); await passaTempo(p.proposta, 30); expect((await ok(p)).s).toBe(409); await passaTempo(p.proposta, 200); expect((await ok(p)).estado).toBe("recusada"); expect(escritas).toEqual([]); });
  it("Olist recusou: mostra o motivo; divergente não é aprovado", async () => {
    modo = "recusa"; expect(await ok(await api("POST", "/pedidos/propor", venda()))).toMatchObject({ estado: "recusada", erro: /inválido/ });
    modo = "ok"; erraTotal = true; expect(await ok(await api("POST", "/pedidos/propor", venda({ situacao: "aprovado" })))).toMatchObject({ estado: "divergente", erro: /total no Olist/ }); expect(pedidos.get(9000).situacao).toBe(0);
  });
  it("só mexe em pedido lançado por aqui", async () => { pedidos.set(1, { id: 1, numeroPedido: 7000, situacao: 0 }); expect((await api("POST", "/situacao/propor", { numero: "7000", para: "cancelado" })).s).toBe(404); });
  it("lista de vendedores fechada para o aplicativo: usa as vendas recentes", async () => { await ok(await api("POST", "/pedidos/propor", venda())); vendedoresFechado = true; expect((await api("GET", "/opcoes")).vendedores).toEqual([{ id: 5, nome: "LILA" }]); });
});
