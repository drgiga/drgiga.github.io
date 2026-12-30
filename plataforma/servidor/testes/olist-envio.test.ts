// Pedido do site -> Olist (DESLIGADO na loja). Olist simulado com quedas: nenhum pedido se perde e nenhum repete.
import { describe, it, expect, beforeAll, afterAll, vi } from "vitest";
import { ambiente } from "./ambiente";
import { cifrar } from "../src/olist";
import { enfileirarPedido, enviarPedidosOlist, seguradosPorItem, resolverEnvio, andarEnvio, cadastrosDoPedido, mudarPedidosOlist, cfgPedidosOlist } from "../src/olist-envio";
import { vendaAntesDeEnviar, vendasOlist } from "../src/index";

const TOTAL = Number(process.env.ENVIO_TOTAL ?? 40); // 23/12: rodado com 500; 28/12: com 60; na bateria de sempre, 40
let env: any, fim: any; const erp: any[] = []; let sorte: () => string = () => "ok", filtroIgnorado = false, leituraFalha: () => boolean = () => false, posts = 0, seq = 0;
const agenda = new Map<number, any>(); let postsContato = 0, sorteContato = "ok", semLigacao = false; // cadastros do Olist simulado
const CFG = { modo: "ligado", desde: "2026-12-01T00:00:00.000Z", provado: true, provadoAprovar: true, vendedor: 924908135, deposito: 77, formas: { pix: 33, cartao: 34, dinheiro: 35 } };
const config = (o: any = {}) => est("olist:pedidos", JSON.stringify({ ...CFG, ...o }));
const est = (k: string, v: string) => env.DB.prepare("INSERT INTO estado_sync (chave, valor, em) VALUES (?,?,'x') ON CONFLICT(chave) DO UPDATE SET valor=excluded.valor").bind(k, v).run();
const envio = (id: string) => env.DB.prepare("SELECT * FROM olist_envios WHERE pedido_id=?").bind(id).first();
const jaPode = () => env.DB.prepare("UPDATE olist_envios SET proxima_em='2026-01-01T00:00:00.000Z' WHERE estado NOT IN ('conferido','parado')").run(); // adianta o relógio
async function pedido(o: any = {}) {
  const n = 2000 + ++seq, id = `DG${n}`;
  await env.DB.batch([
    env.DB.prepare("INSERT INTO pedidos (id, numero, cliente_id, situacao, pagamento_forma, entrega, subtotal, desconto, desconto_pix, frete, total, teste, controla_estoque, reserva_ativa, criado_em, atualizado_em) VALUES (?,?,?,?,'pix','retirada',20000,0,1000,?,?,?,0,0,'2026-12-24T01:30:00.000Z','x')").bind(id, n, o.cliente ?? 1, o.situacao ?? "novo", o.frete ?? 500, o.total ?? 19000 + (o.frete ?? 500), o.teste ?? 0),
    env.DB.prepare("INSERT INTO pedido_itens (pedido_id, linha, produto_id, sku, nome, quantidade, unitario) VALUES (?,1,?,'AAA','Whey',2,10000)").bind(id, o.produto ?? 1),
  ]);
  if (!o.semFila) await enfileirarPedido(env, id); return id;
}
beforeAll(async () => {
  ({ env, fim } = await ambiente({ CHAVE_CRIPTO: "k".repeat(48), OLIST_CLIENT_ID: "x", OLIST_CLIENT_SECRET: "y", PEDIDOS_OLIST: "ligado" }));
  await env.KV.put("olist3:teste", await cifrar(env, JSON.stringify({ access: "a", refresh: "r", expira: Date.now() + 3_600_000 })));
  const cols = "id, sku, nome, marca, categoria, preco, estoque, ativo, ordem, atualizado_em";
  await env.DB.prepare("INSERT INTO categorias (chave, nome, ordem) VALUES ('c','C',1)").run().catch(() => {});
  for (const [id, sku] of [[1, "AAA"], [2, "SEMPAR"]]) await env.DB.prepare(`INSERT INTO produtos (${cols}) VALUES (?,?,'Whey','M','c',10000,9,1,1,'x')`).bind(id, sku).run();
  await env.DB.prepare("INSERT INTO olist_itens (olist_id, codigo, tipo, saldo, reservado, saldo_em, lido_em) VALUES (501,'AAA','N',9,0,'x','x')").run();
  for (const [id, tel] of [[1, "81999990001"], [2, "81999990002"]]) await env.DB.prepare("INSERT INTO clientes (id, telefone, nome, criado_em) VALUES (?,?,'Teste','x')").bind(id, tel).run();
  for (const [id, cel] of [[71, "(81) 9999-0001"], [72, "81 99999-0002"], [73, "81999990002"]]) await env.DB.prepare("INSERT INTO olist_contatos (olist_id, nome, celular, lido_em) VALUES (?,'Teste',?,'x')").bind(id, cel).run();
  for (const [id, cel] of [[71, "(81) 9999-0001"], [72, "81 99999-0002"], [73, "81999990002"]] as [number, string][]) agenda.set(id, { id, nome: "Teste", celular: cel, situacao: "B" });
  await config();
  vi.stubGlobal("fetch", async (url: any, init?: any) => {
    const u = new URL(String(url)), m = init?.method ?? "GET", id = u.pathname.match(/\/pedidos\/(\d+)$/)?.[1], idC = u.pathname.match(/\/contatos\/(\d+)$/)?.[1];
    if (m === "POST" && u.pathname.endsWith("/contatos")) {
      postsContato++; if (sorteContato === "recusa") return Response.json({ mensagem: "CPF inválido" }, { status: 400 });
      const novo = { id: 600 + agenda.size, ...JSON.parse(init.body) }; agenda.set(novo.id, novo);
      if (sorteContato === "caiu-depois") { sorteContato = "ok"; throw new TypeError("conexão caiu"); }
      return Response.json({ id: novo.id });
    }
    if (m === "POST") {
      posts++; const s = sorte();
      if (s === "limite") return new Response("{}", { status: 429 });
      if (JSON.parse(init.body).pagamento.parcelas) return Response.json({ mensagem: "Ocorreram erros de validação", detalhes: [{ campo: "pagamento.formaRecebimento.id", mensagem: "Forma de recebimento não permite o envio de parcelas" }] }, { status: 400 }); // visto no Olist de verdade em 29/12
      if (s === "fechado") return Response.json({ mensagem: "sem permissão" }, { status: 403 });
      if (s === "recusa-campo") return Response.json({ mensagem: "Ocorreram erros de validação", detalhes: [{ campo: "a", mensagem: "Forma \"X\" não aceita" }, { campo: "b", mensagem: "Falta o vendedor." }] }, { status: 400 });
      if (s === "recusa") return Response.json({ mensagem: "inválido" }, { status: 400 });
      if (s === "caiu-antes") throw new TypeError("conexão caiu");
      const b = JSON.parse(init.body), novo = { id: 9000 + erp.length, numeroPedido: String(7900 + erp.length), situacao: 0, ecommerce: semLigacao ? null : b.ecommerce, observacoes: b.observacoes, cliente: { id: b.idContato }, itens: b.itens, corpo: b, valorTotalPedido: b.itens.reduce((x: number, i: any) => x + i.quantidade * i.valorUnitario, 0) - b.valorDesconto + b.valorFrete };
      erp.push(novo);
      if (s === "caiu-depois") throw new TypeError("conexão caiu");
      if (s === "502-depois") return new Response("", { status: 502 });
      return Response.json({ id: novo.id, numeroPedido: novo.numeroPedido });
    }
    if (leituraFalha()) return new Response("{}", { status: 403 });
    if (idC) return agenda.has(Number(idC)) ? Response.json(agenda.get(Number(idC))) : new Response("{}", { status: 404 });
    if (u.pathname.endsWith("/contatos")) {
      const d = (v: any) => String(v ?? "").replace(/\D/g, ""), q = (k: string) => u.searchParams.get(k);
      return Response.json({ itens: [...agenda.values()].filter((c) => (!q("celular") || d(c.celular) === d(q("celular"))) && (!q("cpfCnpj") || d(c.cpfCnpj) === d(q("cpfCnpj"))) && (!q("email") || c.email === q("email"))) });
    }
    if (id) return Response.json(erp.find((p) => p.id === Number(id)));
    const ref = u.searchParams.get("numeroPedidoEcommerce");
    return Response.json({ itens: (filtroIgnorado || !ref ? erp : erp.filter((p) => p.ecommerce?.numeroPedidoEcommerce === ref)).map((p) => ({ ...p, valor: p.valorTotalPedido })) });
  });
}, 60_000);
afterAll(async () => { vi.unstubAllGlobals(); await fim?.(); });

describe("pedido do site -> Olist", () => {
  it("desligado no servidor ou no painel: não chama o Olist; OLIST_ESCRITA não libera", async () => {
    const id = await pedido(); expect(await enviarPedidosOlist({ ...env, PEDIDOS_OLIST: "desligado", OLIST_ESCRITA: "ligado" })).toEqual({ andou: 0 }); expect(posts).toBe(0);
    await config({ modo: "desligado" }); expect(await enviarPedidosOlist(env)).toEqual({ andou: 0 }); expect(posts).toBe(0); await config();
    expect((await envio(id)).estado).toBe("fila"); expect((await seguradosPorItem(env)).get("1|")).toBe(2); // a loja já desconta
  });
  it("caminho normal: envia uma vez, confere, e a loja solta quando o Olist já mostra a baixa", async () => {
    await enviarPedidosOlist(env); expect(erp.length).toBe(1);
    const e = await env.DB.prepare("SELECT * FROM olist_envios").first(); expect(e).toMatchObject({ estado: "conferido", olist_id: 9000 });
    expect(erp[0].corpo).toMatchObject({ idContato: 71, data: "2026-12-23", vendedor: { id: 924908135 }, valorDesconto: 10, valorFrete: 5, itens: [{ produto: { id: 501 }, quantidade: 2, valorUnitario: 100 }], deposito: { id: 77 } }); expect(erp[0].corpo.pagamento).toEqual({ formaRecebimento: { id: 33 } });
    expect((await seguradosPorItem(env)).get("1|")).toBe(2);
    await est("olist3:varrido", new Date(Date.now() + 1000).toISOString()); expect((await seguradosPorItem(env)).size).toBe(0);
    await enfileirarPedido(env, e.pedido_id); await jaPode(); await enviarPedidosOlist(env); expect(erp.length).toBe(1);
  });
  it("caiu depois de gravar: acha pelo número de ligação e não manda de novo", async () => {
    sorte = () => "caiu-depois"; const id = await pedido(); await enviarPedidosOlist(env); expect((await envio(id)).estado).toBe("incerto");
    sorte = () => "ok"; await jaPode(); await enviarPedidosOlist(env); expect((await envio(id)).estado).toBe("conferido");
    expect(erp.filter((p) => p.ecommerce?.numeroPedidoEcommerce === id).length).toBe(1);
  });
  it("recusado e na fila: 'Tentar agora' adianta a vez, manda uma vez só, e não mexe em pedido que segue normal ou sem resposta", async () => {
    sorte = () => "fechado"; const id = await pedido(); await enviarPedidosOlist(env); expect(await envio(id)).toMatchObject({ estado: "fila", tentou_em: null, erro: expect.stringMatching(/403/) });
    sorte = () => "ok"; const n = posts; await enviarPedidosOlist(env); expect(posts).toBe(n); // ainda esperando a vez
    expect(await resolverEnvio(env, id, "tentar")).toBe(true); expect(await resolverEnvio(env, id, "tentar")).toBe(false);
    await enviarPedidosOlist(env); await jaPode(); await enviarPedidosOlist(env); expect((await envio(id)).estado).toBe("conferido"); expect(posts).toBe(n + 1); expect(await resolverEnvio(env, id, "tentar")).toBe(false);
    for (const x of ["incerto", "enviando", "enviado"]) { await env.DB.prepare("UPDATE olist_envios SET estado=?, erro='x' WHERE pedido_id=?").bind(x, id).run(); expect(await resolverEnvio(env, id, "tentar")).toBe(false); }
    await env.DB.prepare("UPDATE olist_envios SET estado='conferido', erro=NULL WHERE pedido_id=?").bind(id).run();
  });
  it("recusa dos dados da venda: para na primeira, com o motivo em palavras, e só volta quando a loja manda", async () => {
    sorte = () => "recusa-campo"; const id = await pedido(), n = posts; await enviarPedidosOlist(env); await jaPode(); await enviarPedidosOlist(env); expect(posts).toBe(n + 1);
    expect(await envio(id)).toMatchObject({ estado: "parado", duvida: "outro", tentou_em: null, erro: 'O Olist não aceitou a venda. Forma "X" não aceita. Falta o vendedor.' });
    sorte = () => "ok"; expect(await resolverEnvio(env, id, "tentar")).toBe(true); await enviarPedidosOlist(env); expect((await envio(id)).estado).toBe("conferido"); expect(posts).toBe(n + 2);
  });
  it("sem resposta e depois recusado: Tentar de novo ainda procura a venda que pode ter ido antes, e não manda outra", async () => {
    semLigacao = true; sorte = () => "caiu-depois"; const id = await pedido({ frete: 733 }); await enviarPedidosOlist(env); expect((await envio(id)).estado).toBe("incerto"); const venda = erp.pop(); // o Olist ainda não mostra a venda
    sorte = () => "recusa"; for (let k = 0; k < 4; k++) { await jaPode(); await enviarPedidosOlist(env); } expect(await envio(id)).toMatchObject({ estado: "parado", tentou_em: expect.any(String) });
    erp.push(venda); sorte = () => "ok"; const n = posts; await resolverEnvio(env, id, "tentar"); await enviarPedidosOlist(env); expect((await envio(id)).estado).toBe("conferido"); expect(posts).toBe(n); semLigacao = false;
  });
  it("Pix, cartão em 3x e dinheiro: nenhum manda parcelas, e o cartão guarda o 3x na observação", async () => {
    for (const [forma, id33] of [["pix", 33], ["cartao", 34], ["dinheiro", 35]] as [string, number][]) {
      const id = await pedido(); await env.DB.prepare("UPDATE pedidos SET pagamento_forma=?, parcelas=3 WHERE id=?").bind(forma, id).run(); await enviarPedidosOlist(env);
      const e = await envio(id); expect(e.estado).toBe("conferido"); const c = erp.find((p) => p.id === e.olist_id).corpo; expect(c.pagamento).toEqual({ formaRecebimento: { id: id33 } });
      if (forma === "cartao") expect(c.observacoes).toMatch(/Cartão em 3x/);
    }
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
  it("Olist ignorando o filtro não engana a busca", async () => { filtroIgnorado = true; const id = await pedido(); await enviarPedidosOlist(env); expect((await envio(id)).estado).toBe("conferido"); filtroIgnorado = false; expect(erp.filter((p) => p.ecommerce?.numeroPedidoEcommerce === id).length).toBe(1); });
  it("dúvida para e pede decisão: cadastro repetido, sem par, conta que não fecha; teste não entra", async () => {
    const n = erp.length, a = await pedido({ cliente: 2 }), b = await pedido({ produto: 2 }), c = await pedido({ total: 1 }), t = await pedido({ teste: 1 });
    await enviarPedidosOlist(env); expect(erp.length).toBe(n);
    expect((await envio(a)).erro).toMatch(/2 cadastros/); expect((await envio(b)).erro).toMatch(/não tem par/); expect((await envio(c)).erro).toMatch(/não fecha/); expect(await envio(t)).toBeNull();
    for (const x of [a, b, c]) { expect((await envio(x)).estado).toBe("parado"); expect(await resolverEnvio(env, x, "ja_lancado")).toBe(true); }
  });

  // ---------- cliente (28/12, Fernando: "como eu vou resolver isso do cliente novo?") ----------
  let cli = 100;
  const cliente = async (nome: string, tel: string, o: any = {}) => { const id = ++cli; await env.DB.prepare("INSERT INTO clientes (id, telefone, nome, email, cpf, criado_em) VALUES (?,?,?,?,?,'x')").bind(id, tel, nome, o.email ?? null, o.cpf ?? null).run(); return id; };
  const mandar = async (id: string, vezes = 1) => { for (let k = 0; k < vezes; k++) { await jaPode(); await enviarPedidosOlist(env); } return envio(id); };
  const corpoDe = (e: any) => erp.find((p) => p.id === e.olist_id).corpo;
  it("cliente novo: cria o cadastro com os dados do pedido, uma vez, e o próximo pedido usa o mesmo", async () => {
    const c = await cliente("Ana Nova", "81988887777", { email: "ana@exemplo.com", cpf: "52998224725" }), a = await pedido({ cliente: c });
    await env.DB.prepare("UPDATE pedidos SET entrega='entrega', endereco=? WHERE id=?").bind(JSON.stringify({ street: "Rua Um", number: "10", neighborhood: "Candeias", city: "Jaboatão", state: "PE", cep: "54430-050" }), a).run();
    const e = await mandar(a); expect(e).toMatchObject({ estado: "conferido", contato_criado: 1 }); expect(postsContato).toBe(1);
    expect(agenda.get(e.contato_id)).toMatchObject({ nome: "Ana Nova", tipoPessoa: "F", situacao: "B", celular: "(81) 98888-7777", email: "ana@exemplo.com", cpfCnpj: "529.982.247-25", endereco: { endereco: "Rua Um", numero: "10", bairro: "Candeias", municipio: "Jaboatão", uf: "PE", cep: "54430050" } });
    expect(corpoDe(e).idContato).toBe(e.contato_id); expect((await env.DB.prepare("SELECT nota FROM pedido_eventos WHERE pedido_id=?").bind(a).first()).nota).toMatch(/cadastrado agora/);
    const b = await mandar(await pedido({ cliente: c })); expect(b).toMatchObject({ estado: "conferido", contato_id: e.contato_id, contato_criado: 0 }); expect(postsContato).toBe(1);
  });
  it("cliente que já existe: acha pelo CPF, pelo celular ou pelo e-mail e não cria outro", async () => {
    agenda.set(81, { id: 81, nome: "BARRETO", celular: "81977770001", situacao: "B" }); agenda.set(82, { id: 82, nome: "Rita Lima", email: "rita@exemplo.com", situacao: "B" }); agenda.set(83, { id: 83, nome: "LEONARDO D", cpfCnpj: "111.444.777-35", celular: "8133330000", situacao: "B" });
    const n = postsContato;
    for (const [c, id] of [[await cliente("Edson Barreto", "81977770001"), 81], [await cliente("Rita", "81977770002", { email: "rita@exemplo.com" }), 82], [await cliente("Leonardo Dias", "81977770003", { cpf: "11144477735" }), 83]]) expect(await mandar(await pedido({ cliente: c }))).toMatchObject({ estado: "conferido", contato_id: id });
    expect(postsContato).toBe(n);
  });
  it("na dúvida para, mostra os parecidos e segue com a escolha da loja", async () => {
    agenda.set(91, { id: 91, nome: "João Silva", celular: "81966660001", situacao: "B" }); agenda.set(92, { id: 92, nome: "Caio Reis", celular: "81966660002", cpfCnpj: "390.533.447-05", situacao: "B" });
    const n = postsContato, np = posts, a = await pedido({ cliente: await cliente("Maria Silva", "81966660001") }), b = await pedido({ cliente: await cliente("Caio Reis", "81966660002", { cpf: "11122233396" }) }), d = await pedido({ cliente: await cliente("João Silva", "11966660001") });
    await env.DB.prepare("INSERT INTO olist_contatos (olist_id, nome, celular, lido_em) VALUES (91,'João Silva','81966660001','x')").run();
    await enviarPedidosOlist(env); expect([postsContato, posts]).toEqual([n, np]);
    expect(await envio(a)).toMatchObject({ estado: "parado", duvida: "cliente", erro: expect.stringMatching(/outro nome/) }); expect((await envio(b)).erro).toMatch(/outro CPF/); expect((await envio(d)).erro).toMatch(/outro DDD/);
    expect((await cadastrosDoPedido(env, a)).itens).toMatchObject([{ id: 91, nome: "João Silva", motivos: ["mesmo celular"] }]);
    await expect(resolverEnvio(env, a, "cliente", "dono", 92)).rejects.toThrow(/lista/); expect(await resolverEnvio(env, a, "cliente", "dono", 91)).toBe(true); expect(await mandar(a)).toMatchObject({ estado: "conferido", contato_id: 91 });
    expect(await resolverEnvio(env, d, "cliente_novo", "dono")).toBe(true); expect(await mandar(d)).toMatchObject({ estado: "conferido", contato_criado: 1 }); expect(postsContato).toBe(n + 1);
    await resolverEnvio(env, b, "ja_lancado");
    // CPF de outra pessoa digitado no pedido: nem o nome nem o celular batem
    const o = await pedido({ cliente: await cliente("Nina Outra", "81966660009", { cpf: "39053344705" }) }); expect((await mandar(o)).erro).toMatch(/este CPF tem outro nome/); await resolverEnvio(env, o, "ja_lancado");
  });
  it("caiu ao criar o cadastro: procura antes e não cria outro, nem quando a loja mandou criar", async () => {
    const n = postsContato, a = await pedido({ cliente: await cliente("Bia Queda", "81955550001") }); sorteContato = "caiu-depois";
    expect((await mandar(a)).estado).toBe("incerto"); expect(await mandar(a, 4)).toMatchObject({ estado: "conferido" }); expect(postsContato).toBe(n + 1);
    agenda.set(95, { id: 95, nome: "Outra Pessoa", celular: "81955550002", situacao: "B" }); const b = await pedido({ cliente: await cliente("Gil Queda", "81955550002") }); expect((await mandar(b)).duvida).toBe("cliente");
    await resolverEnvio(env, b, "cliente_novo"); sorteContato = "caiu-depois"; expect((await mandar(b)).estado).toBe("incerto"); expect(await mandar(b, 4)).toMatchObject({ estado: "conferido" }); expect(postsContato).toBe(n + 2);
  });
  it("dois pedidos do mesmo cliente novo ao mesmo tempo criam um cadastro só", async () => {
    const n = postsContato, c = await cliente("Duda Dupla", "81955550003"), ids = [await pedido({ cliente: c }), await pedido({ cliente: c })], l = await Promise.all(ids.map(envio));
    await Promise.all(l.map((e) => andarEnvio(env, e))); await mandar(ids[0], 3); expect(postsContato).toBe(n + 1);
    const f = await Promise.all(ids.map(envio)); expect(f.map((e) => e.estado)).toEqual(["conferido", "conferido"]); expect(f[0].contato_id).toBe(f[1].contato_id);
  });
  it("cadastro criado há pouco por outro pedido, que a procura ainda não mostra: usa e anota, e a conferência compara o cliente", async () => {
    const n = postsContato; agenda.set(96, { id: 96, nome: "Lia Recente", celular: "", situacao: "B" }); // sem celular: a procura não acha
    await env.DB.prepare("INSERT INTO olist_contatos_novos (celular, pedido_id, olist_id, em) VALUES ('81955550096', 'DG0', 96, ?)").bind(new Date().toISOString()).run();
    const id = await pedido({ cliente: await cliente("Lia Recente", "81955550096") }); await andarEnvio(env, await envio(id)); expect(await envio(id)).toMatchObject({ estado: "enviado", contato_id: 96 }); expect(postsContato).toBe(n);
    erp.find((p) => p.ecommerce?.numeroPedidoEcommerce === id).cliente = { id: 1 }; expect(await mandar(id)).toMatchObject({ estado: "divergente", erro: expect.stringMatching(/não é o que foi enviado/) }); await resolverEnvio(env, id, "ja_lancado");
  });
  it("cadastro recusado para e explica; pedido que não pode ir não cria cadastro", async () => {
    const n = postsContato; sorteContato = "recusa"; const a = await pedido({ cliente: await cliente("Rui Recusa", "81955550004") }); expect(await mandar(a)).toMatchObject({ estado: "parado", duvida: "cliente", erro: expect.stringMatching(/CPF inválido/) }); sorteContato = "ok";
    expect(await resolverEnvio(env, a, "cliente_novo")).toBe(true); expect((await mandar(a)).estado).toBe("conferido"); expect(postsContato).toBe(n + 2);
    const b = await pedido({ cliente: await cliente("Sem Par", "81955550005"), produto: 2 }); expect((await mandar(b)).erro).toMatch(/não tem par/); expect(postsContato).toBe(n + 2); await resolverEnvio(env, b, "ja_lancado");
  });

  // ---------- quando vai e o que barra ----------
  it("em teste só anda cliente TESTE, nunca usa cadastro de verdade, e a prova libera o ligado", async () => {
    await config({ modo: "teste", provado: false }); await expect(mudarPedidosOlist(env, { modo: "ligado" }, "dono")).rejects.toThrow(/teste/);
    const nc = postsContato, real = await pedido({ situacao: "separando", semFila: true, cliente: await cliente("Zeca Real", "81944440001") }), t = await pedido({ situacao: "separando", semFila: true, cliente: await cliente("TESTE Envio", "81944440002") }), novo = await pedido({ semFila: true, cliente: await cliente("TESTE Espera", "81944440003") });
    agenda.set(97, { id: 97, nome: "Verdade", celular: "81944440004", situacao: "B", cpfCnpj: "123.456.789-09" }); const v = await pedido({ situacao: "separando", semFila: true, cliente: await cliente("TESTE Verdade", "81944440005", { cpf: "12345678909" }) });
    await enviarPedidosOlist(env); expect(await envio(real)).toBeNull(); expect(await envio(novo)).toBeNull(); expect(await envio(t)).toMatchObject({ estado: "conferido", contato_criado: 1 }); expect(postsContato).toBe(nc + 1);
    expect(await envio(v)).toMatchObject({ estado: "parado", erro: expect.stringMatching(/cadastro de verdade/) }); await resolverEnvio(env, v, "ja_lancado");
    expect((await cfgPedidosOlist(env)).provado).toBe(true); expect(await mudarPedidosOlist(env, { modo: "ligado" }, "dono")).toMatchObject({ modo: "ligado", provado: true });
    await enviarPedidosOlist(env); expect(await envio(real)).toBeNull(); // feito antes de ligar: a loja já lançou à mão
    await config(); await env.DB.prepare("UPDATE pedidos SET situacao='cancelado' WHERE id IN (?,?)").bind(real, novo).run();
  });
  it("pedido novo espera a loja confirmar; cancelado antes de ir não vai", async () => {
    const id = await pedido({ semFila: true }), np = posts; await enviarPedidosOlist(env); expect(await envio(id)).toBeNull();
    await env.DB.prepare("UPDATE pedidos SET situacao='separando' WHERE id=?").bind(id).run(); await enviarPedidosOlist(env); expect((await envio(id)).estado).toBe("conferido"); expect(posts).toBe(np + 1);
    const c = await pedido(); await env.DB.prepare("UPDATE pedidos SET situacao='cancelado' WHERE id=?").bind(c).run(); expect((await mandar(c)).estado).toBe("cancelado"); expect(posts).toBe(np + 1);
  });
  it("venda parecida já lançada à mão: para e pergunta", async () => {
    const id = await pedido(), v = async () => new Map([[id, { numero: "7999", situacao: "Aprovado" }]]), np = posts; await enviarPedidosOlist(env, 5, v);
    expect(await envio(id)).toMatchObject({ estado: "parado", duvida: "repetido", erro: expect.stringMatching(/7999/) }); expect(posts).toBe(np);
    expect(await resolverEnvio(env, id, "enviar")).toBe(true); await jaPode(); await enviarPedidosOlist(env, 5, v); expect((await envio(id)).estado).toBe("conferido");
  });
  it("digitada no balcão ou sem telefone: também para e pergunta; outro nome, outro valor ou cancelada não seguram (30/12)", async () => {
    const olha = () => vendaAntesDeEnviar(env), hoje = new Date().toISOString().slice(0, 10); let k = 88000;
    const lanca = async (o: any) => { const id = ++k; await env.DB.prepare("INSERT INTO olist_pedidos (olist_id, numero, data, nome, valor, situacao, cliente_fone, itens_ok, lido_em) VALUES (?,?,?,?,?,?,?,1,'x')").bind(id, String(id), hoje, o.nome, o.valor, o.sit ?? "Aprovado", o.fone ?? null).run(); await env.DB.prepare("INSERT INTO olist_pedido_origem (olist_id, origem, ecommerce, criado, em) VALUES (?,?,?,?,'x')").bind(id, o.origem ?? 0, o.ecommerce ?? null, null).run(); return id; };
    const total = async (id: string) => (await env.DB.prepare("SELECT total FROM pedidos WHERE id=?").bind(id).first()).total;
    const novo = async (nome: string, fone: string, frete: number) => { const id = await pedido({ situacao: "separando", frete, cliente: await cliente(nome, fone) }); await env.DB.prepare("UPDATE pedidos SET criado_em=? WHERE id=?").bind(new Date().toISOString(), id).run(); return { id, total: await total(id) }; };
    // sem telefone, mesmo nome completo; e no balcão (PDV), mesmo celular
    const a = await novo("Joana Prado Lima", "81927270001", 821), va = await lanca({ nome: "JOANA PRADO LIMA", valor: a.total });
    const b = await novo("Rita Nunes", "81927270002", 822), vb = await lanca({ nome: "Consumidor", fone: "(81) 92727-0002", valor: b.total, origem: 1 });
    // a primeira venda foi cancelada e a loja relançou no balcão, sem telefone
    const c = await novo("Bia Souza Melo", "81927270003", 823); await lanca({ nome: "Bia Souza Melo", fone: "(81) 92727-0003", valor: c.total, sit: "Cancelado" }); const vc = await lanca({ nome: "Bia Souza Melo", valor: c.total, origem: 1 });
    // estas não são o pedido
    const d = await novo("Caio Reis", "81927270004", 824); await lanca({ nome: "Caio Reis Filho", valor: d.total }); await lanca({ nome: "Caio Reis", valor: d.total + 1 }); await lanca({ nome: "Caio Reis", valor: d.total, sit: "Cancelado" });
    const np = posts; await enviarPedidosOlist(env, 10, olha);
    for (const [x, v] of [[a, va], [b, vb], [c, vc]] as any) expect(await envio(x.id)).toMatchObject({ estado: "parado", duvida: "repetido", erro: expect.stringContaining(String(v)) });
    expect((await envio(d.id)).estado).toBe("conferido"); expect(posts).toBe(np + 1);
    // "É outra compra" manda uma vez; "É o mesmo pedido" não manda
    await resolverEnvio(env, a.id, "enviar"); await resolverEnvio(env, b.id, "ja_lancado"); await jaPode(); await enviarPedidosOlist(env, 10, olha);
    expect((await envio(a.id)).estado).toBe("conferido"); expect((await envio(b.id)).estado).toBe("conferido"); expect(posts).toBe(np + 2);
    for (const t of ["olist_pedidos", "olist_pedido_origem"]) await env.DB.prepare(`DELETE FROM ${t} WHERE olist_id>88000`).run();
  });
  it("Olist sem guardar o número de ligação: acha pela observação e não repete", async () => {
    semLigacao = true; sorte = () => "caiu-depois"; const id = await pedido(), np = posts; expect((await mandar(id)).estado).toBe("incerto"); sorte = () => "ok";
    expect((await mandar(id, 3)).estado).toBe("conferido"); expect(posts).toBe(np + 1); semLigacao = false;
  });
  it("envio sem resposta que parou por muitas falhas: tentar de novo procura dos dois jeitos e não manda outra venda", async () => {
    for (const guarda of [false, true]) {
      semLigacao = !guarda; sorte = () => "caiu-depois"; const id = await pedido({ frete: guarda ? 811 : 812 }), np = posts; expect((await mandar(id)).estado).toBe("incerto"); sorte = () => "ok";
      leituraFalha = () => true; for (let k = 0; k < 40 && (await envio(id)).estado !== "parado"; k++) await mandar(id); expect(await envio(id)).toMatchObject({ estado: "parado", tentou_em: expect.any(String) });
      leituraFalha = () => false; expect(await resolverEnvio(env, id, "tentar")).toBe(true); expect((await mandar(id, 5)).estado).toBe("conferido"); expect(posts).toBe(np + 1); semLigacao = false;
    }
    sorte = () => "recusa"; const r = await pedido({ frete: 813 }); expect(await mandar(r)).toMatchObject({ estado: "parado", tentou_em: null, erro: "O Olist não aceitou a venda. inválido." }); sorte = () => "ok"; await resolverEnvio(env, r, "tentar"); expect((await mandar(r)).estado).toBe("conferido");
  }, 60_000);
  it("cancelado aqui com a venda viva no Olist: avisa, na conferência ou depois, até a loja dizer que viu", async () => {
    const cancela = (id: string) => env.DB.prepare("UPDATE pedidos SET situacao='cancelado' WHERE id=?").bind(id).run(), aviso = { estado: "divergente", duvida: "cancelado", erro: expect.stringMatching(/continua no Olist/) };
    const a = await pedido(); await andarEnvio(env, await envio(a)); expect((await envio(a)).estado).toBe("enviado"); await cancela(a); expect(await mandar(a)).toMatchObject(aviso);
    const b = await pedido(); expect((await mandar(b)).estado).toBe("conferido"); await cancela(b); await config({ modo: "desligado" }); await enviarPedidosOlist(env); expect(await envio(b)).toMatchObject(aviso); await config();
    for (const x of [a, b]) { expect(await resolverEnvio(env, x, "ja_lancado")).toBe(true); await enviarPedidosOlist(env); expect((await envio(x)).estado).toBe("conferido"); }
    const c = await pedido(); await andarEnvio(env, await envio(c)); const o = erp.find((p) => p.ecommerce?.numeroPedidoEcommerce === c); await cancela(c); o.situacao = 2; expect((await mandar(c)).estado).toBe("conferido"); // já cancelada lá
  });
  it("depois de Já conferi numa diferença de valor ou de cliente, o cancelamento de mais tarde ainda avisa", async () => {
    for (const erra of [(o: any) => { o.valorTotalPedido = 1; }, (o: any) => { o.cliente = { id: 1 }; }]) {
      const id = await pedido(); await andarEnvio(env, await envio(id)); erra(erp.find((p) => p.ecommerce?.numeroPedidoEcommerce === id)); expect(await mandar(id)).toMatchObject({ estado: "divergente", duvida: "outro" });
      expect(await resolverEnvio(env, id, "ja_lancado")).toBe(true); await enviarPedidosOlist(env); expect((await envio(id)).estado).toBe("conferido"); // a diferença vista não volta
      await env.DB.prepare("UPDATE pedidos SET situacao='cancelado' WHERE id=?").bind(id).run(); await enviarPedidosOlist(env); expect(await envio(id)).toMatchObject({ estado: "divergente", duvida: "cancelado" });
      expect(await resolverEnvio(env, id, "ja_lancado")).toBe(true); await enviarPedidosOlist(env); expect((await envio(id)).estado).toBe("conferido");
    }
  });
  it("frete a confirmar para e pergunta; a loja manda enviar sem ele; troco vai na observação", async () => {
    const id = await pedido(), np = posts; await env.DB.prepare("UPDATE pedidos SET frete_a_confirmar=1, pagamento_forma='dinheiro', troco_para=20000 WHERE id=?").bind(id).run();
    expect(await mandar(id)).toMatchObject({ estado: "parado", duvida: "frete" }); expect(posts).toBe(np);
    expect(await resolverEnvio(env, id, "sem_frete")).toBe(true); const e = await mandar(id); expect(e.estado).toBe("conferido"); expect(corpoDe(e).observacoes).toMatch(/Troco para R\$\s?200,00.*Frete a confirmar/);
  });
  it("cancelamento enxerga a venda que saiu daqui antes de ela chegar na cópia", async () => {
    const id = await pedido(); await mandar(id); const e = await envio(id), m = new Map<string, any>();
    await vendasOlist(env, [{ id, numero: Number(id.slice(2)), nome: "Teste", criado_em: new Date().toISOString(), total: 19500, frete: 500, telefone: "0", situacao: "separando", teste: 0 }], m);
    expect(m.get(id)).toMatchObject({ olist_id: e.olist_id, numero: e.olist_numero, nome: "Teste", valor: 19500 });
  });
  it("na tela Pedidos, cada pedido fica com a venda que saiu dele, mesmo com dois iguais no mesmo dia", async () => {
    const hoje = new Date().toISOString(), a = await pedido(), b = await pedido(); await mandar(a); const ea = await envio(a), eb = await envio(b);
    for (const e of [ea, eb]) await env.DB.prepare("INSERT INTO olist_pedidos (olist_id, numero, data, nome, valor, situacao, cliente_fone, itens_ok, lido_em) VALUES (?,?,?,'Teste',19500,'Aprovado','81999990001',0,'x')").bind(e.olist_id, e.olist_numero, hoje.slice(0, 10)).run();
    await env.DB.prepare("UPDATE olist_envios SET olist_id=NULL, estado='parado' WHERE pedido_id=?").bind(b).run(); await env.DB.prepare("DELETE FROM olist_pedidos WHERE olist_id=?").bind(eb.olist_id).run();
    const m = new Map<string, any>(), l = [b, a].map((id) => ({ id, numero: Number(id.slice(2)), criado_em: hoje, total: 19500, frete: 500, telefone: "81999990001", situacao: "novo", teste: 0 }));
    expect(await vendasOlist(env, l, m)).toEqual([]); expect(m.get(a)?.olist_id).toBe(ea.olist_id); expect(m.has(b)).toBe(false); await resolverEnvio(env, b, "ja_lancado");
  });
  it(`${TOTAL} pedidos com o Olist falhando em 60% das vezes: todos chegam, nenhum repete`, async () => {
    let s = 42; const r = () => (s = (s * 1103515245 + 12345) % 2147483648) / 2147483648; // sorteio fixo: repete igual
    leituraFalha = () => r() < 0.15;
    sorte = () => { const x = r(); return x < 0.4 ? "ok" : x < 0.55 ? "caiu-depois" : x < 0.7 ? "502-depois" : x < 0.85 ? "caiu-antes" : "recusa"; };
    const ids: string[] = []; for (let k = 0; k < TOTAL; k++) ids.push(await pedido({ frete: 600 + k })); // valores diferentes, como na loja
    let paradas = 0; const tentar = async () => { for (const p of (await env.DB.prepare("SELECT pedido_id, erro FROM olist_envios WHERE estado='parado' AND pedido_id IN (SELECT value FROM json_each(?))").bind(JSON.stringify(ids)).all()).results as any[]) { paradas++; expect(p.erro).toMatch(/não aceitou a venda|Muitas tentativas|já chegou/); await resolverEnvio(env, p.pedido_id, "tentar"); } }; // a loja toca em "Tentar de novo"
    for (let v = 0; v < 60; v++) { await tentar(); await jaPode(); await enviarPedidosOlist(env, 500); if (!(await env.DB.prepare("SELECT 1 FROM olist_envios WHERE estado<>'conferido' AND pedido_id IN (SELECT value FROM json_each(?)) LIMIT 1").bind(JSON.stringify(ids)).first())) break; }
    expect(paradas).toBeGreaterThan(0); leituraFalha = () => false;
    const cont = new Map<string, number>(); for (const p of erp) if (p.ecommerce) cont.set(p.ecommerce.numeroPedidoEcommerce, (cont.get(p.ecommerce.numeroPedidoEcommerce) ?? 0) + 1);
    expect(ids.filter((i) => cont.get(i) !== 1)).toEqual([]);
    const l = (await env.DB.prepare("SELECT estado, COUNT(*) n FROM olist_envios WHERE pedido_id IN (SELECT value FROM json_each(?)) GROUP BY estado").bind(JSON.stringify(ids)).all()).results; expect(l).toEqual([{ estado: "conferido", n: TOTAL }]);
  }, 170_000);
});
