// Clube de pontos (23/12): regras aprovadas pelo Fernando. Nasce desligado e nunca atrapalha uma venda.
import { describe, it, expect, beforeAll, afterAll } from "vitest";
import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { ambiente } from "./ambiente";
import worker from "../src/index";
import { importar } from "../src/catalogo";
import { mudarSituacao, criarPedido } from "../src/pedidos";
import { PADRAO, apurarClube, cadastrarClube, contaClube, creditoPara, juntarPromoClube, mudarMembro, novoMembro, painelClube, pontosEmDobro, regrasPublicas, sairClube, saldoDe, salvarRegras, validarRegras, aniversarioClube, vistoClube } from "../src/clube";

const dados = JSON.parse(readFileSync(resolve(__dirname, "./amostra/dados.json"), "utf8"));
const prod = dados.produtos.find((p: any) => p.at !== false && !p.v?.length && p.st > 5 && p.pr > 5000 && !p.pp);
let env: any, fim: any, ref = 1000;
beforeAll(async () => { ({ env, fim } = await ambiente({ SETUP_TOKEN: "x-setup-token-teste" })); await importar(env, dados, "teste"); });
afterAll(async () => fim?.());
const DIA = 864e5, dias = (n: number) => new Date(Date.now() + n * DIA).toISOString();
const modo = (m: string, extra: any = {}) => salvarRegras(env, { ...PADRAO, ...extra, modo: m }, "teste");
const cpfs = (() => { // CPFs fictícios com dígito certo
  let n = 100200300; const d = (b: number[]) => { const s = b.reduce((a, x, i) => a + x * (b.length + 1 - i), 0); const r = (s * 10) % 11; return r === 10 ? 0 : r; };
  return () => { const b = String(n += 37).split("").map(Number); b.push(d(b)); b.push(d(b)); return b.join(""); };
})();
const pedir = async (phone: string, o: any = {}) => {
  const sub = o.sub ?? 30_000, cred = o.clube?.credito ?? 0, desc = o.desc ?? 0, pix = o.pix ?? 0;
  const r = await worker.fetch(new Request("https://srv/api/pedido/site", { method: "POST", headers: { "CF-Connecting-IP": "ip" + ref }, body: JSON.stringify({ ref: String(++ref), name: o.nome ?? "Bia Souza", phone, cpf: o.cpf, clube: o.clube, couponCode: o.cupom,
    delivery: "entrega", address: {}, paymentMethod: "pix", items: [{ productId: prod.id, qty: 1, unitCents: sub, name: "x" }], subtotalCents: sub, discountCents: desc, pixDiscountCents: pix, shippingFeeCents: 1000, totalCents: sub - desc - cred - pix + 1000 }) }), env);
  const t = await r.text(); expect(r.status, t).toBe(200); return JSON.parse(t).id as string;
};
const entregar = async (id: string) => { for (const s of ["separando", "saiu_entrega", "entregue"]) await mudarSituacao(env, id, s, "loja"); };
const membro = (tel: string) => env.DB.prepare("SELECT * FROM clube_membros WHERE telefone=?").bind(tel).first();
const tipos = async (id: number) => (await env.DB.prepare("SELECT tipo, pontos FROM clube_lancamentos WHERE membro_id=? ORDER BY id").bind(id).all()).results.map((x: any) => `${x.tipo}:${x.pontos}`);
const doPedido = (id: string) => env.DB.prepare("SELECT * FROM clube_pedidos WHERE pedido_id=?").bind(id).first();

describe("contas", () => {
  it("crédito em metas inteiras, até 20% dos produtos", () => {
    expect(creditoPara(PADRAO, 199, 100_000)).toEqual({ pontos: 0, centavos: 0 });
    expect(creditoPara(PADRAO, 650, 100_000)).toEqual({ pontos: 600, centavos: 1800 });
    expect(creditoPara(PADRAO, 5000, 7000)).toEqual({ pontos: 400, centavos: 1200 }); // 20% de R$ 70 = 14; cabem 2
  });
  it("dobro só na parte dos produtos escolhidos, ou no dia inteiro (dia de Recife)", () => {
    const r = { ...PADRAO, dobro: { skus: ["A"], dias: [] } }, itens = [{ skus: ["A"], total: 5000 }, { skus: ["B"], total: 15000 }];
    expect(pontosEmDobro(r, 190, itens, "2026-12-23T12:00:00Z")).toBe(47);
    expect(pontosEmDobro({ ...r, dobro: { skus: [], dias: [3] } }, 190, itens, "2026-12-24T02:00:00Z")).toBe(190); // ainda quarta em Recife
    expect(pontosEmDobro({ ...r, dobro: { skus: [], dias: [3] } }, 190, itens, "2026-12-24T04:00:00Z")).toBe(0);
  });
  it("recusa regra que devolve demais ou número quebrado", () => {
    expect(() => validarRegras({ ...PADRAO, valor: 6000 })).toThrow(/30% ao cliente/);
    expect(() => validarRegras({ ...PADRAO, meta: 20.5 })).toThrow(/Meta/);
    expect(validarRegras(PADRAO)).toEqual(PADRAO);
  });
});

describe("desligado e em teste", () => {
  it("nasce desligado: ninguém entra, nada é público, o pedido segue normal", async () => {
    expect(await regrasPublicas(env)).toEqual({ ativo: false });
    const id = await pedir("81900000001", { cpf: cpfs(), clube: { entrar: true } });
    expect(await membro("81900000001")).toBeNull(); expect(await doPedido(id)).toBeNull();
    expect(await apurarClube(env)).toEqual({ pulou: true });
  });
  it("em teste: só quem a loja cadastrou como teste participa; pontos liberam na hora; pedido sai marcado como teste", async () => {
    await modo("teste");
    await pedir("81900000002", { cpf: cpfs(), clube: { entrar: true } }); expect(await membro("81900000002")).toBeNull();
    const n = await novoMembro(env, { nome: "Teste", telefone: "(81) 90000-0003", cpf: cpfs(), teste: true }, "dono");
    const token = n.link!.split("clube=")[1];
    expect((await regrasPublicas(env)).ativo).toBe(false); expect((await regrasPublicas(env, token)).ativo).toBe(true);
    const id = await pedir("5581900000003", { sub: 45_000, pix: 2250 });
    expect((await env.DB.prepare("SELECT teste FROM pedidos WHERE id=?").bind(id).first()).teste).toBe(1);
    expect(await contaClube(env, token)).toMatchObject({ saldo: 0, aCaminho: 427 });
    await entregar(id); await apurarClube(env);
    const c = await contaClube(env, token);
    expect(c).toMatchObject({ nome: "Teste", final: "0003", saldo: 527, credito: 1200, aCaminho: 0, falta: 73, comemora: { centavos: 1200 } });
    await vistoClube(env, token, c.comemora!.ate); expect((await contaClube(env, token)).comemora).toBeNull();
    await modo("desligado"); await expect(contaClube(env, token)).rejects.toThrow(/link/); await modo("teste");
  });
});

describe("ligado", () => {
  const F = "81911112222", CPF = cpfs(); let token = "", id0 = "";
  it("CPF sozinho não entra; com o aceite entra pendente, e só vale quando a loja confirma o pedido", async () => {
    await modo("ligado");
    await pedir(F, { cpf: CPF }); expect(await membro(F)).toBeNull();
    await pedir(F, { cpf: "11111111111", clube: { entrar: true } }); expect(await membro(F)).toBeNull();
    id0 = await pedir(F, { cpf: CPF, sub: 30_000, pix: 1500, clube: { entrar: true } });
    const m = await membro(F); expect(m).toMatchObject({ estado: "pendente", teste: 0, entrada_extra: 1 }); token = m.token;
    await apurarClube(env); expect((await membro(F)).estado).toBe("pendente");
    await mudarSituacao(env, id0, "separando", "loja"); await apurarClube(env); expect((await membro(F)).estado).toBe("ativo");
  });
  it("frete e Pix não contam; pontos só liberam 7 dias depois da entrega; não conta duas vezes", async () => {
    for (const s of ["saiu_entrega", "entregue"]) await mudarSituacao(env, id0, s, "loja");
    await apurarClube(env); await apurarClube(env);
    const m = await membro(F);
    expect(await tipos(m.id)).toEqual(["compra:285", "entrada:100"]);
    expect(await saldoDe(env, m.id)).toBe(0); expect(await saldoDe(env, m.id, dias(8))).toBe(385);
    expect(await contaClube(env, token)).toMatchObject({ saldo: 0, aCaminho: 385, vence: null });
  });
  it("o mesmo CPF com outro celular não entra nem junta: fica o aviso para a loja", async () => {
    const id = await pedir("81911113333", { cpf: CPF, clube: { entrar: true } });
    expect(await membro("81911113333")).toBeNull(); expect((await doPedido(id)).aviso).toMatch(/outro cadastro/);
  });
  it("crédito: usa, não gasta duas vezes, cancela e devolve", async () => {
    await env.DB.prepare("UPDATE clube_lancamentos SET libera_em=?").bind(dias(-1)).run();
    const m = await membro(F), a = await pedir(F, { clube: { token, credito: 600 } });
    expect(await doPedido(a)).toMatchObject({ usou: 200, credito: 600, aviso: null }); expect(await saldoDe(env, m.id)).toBe(185);
    expect((await env.DB.prepare("SELECT credito_clube FROM pedidos WHERE id=?").bind(a).first()).credito_clube).toBe(600);
    const b = await pedir(F, { clube: { token, credito: 600 } });
    expect(await doPedido(b)).toMatchObject({ usou: 0, credito: 0 }); expect((await doPedido(b)).aviso).toMatch(/não foi confirmado/);
    await mudarSituacao(env, a, "cancelado", "loja"); await mudarSituacao(env, b, "cancelado", "loja"); await apurarClube(env); await apurarClube(env);
    expect(await saldoDe(env, m.id)).toBe(385);
  });
  it("dois pedidos ao mesmo tempo: só um leva o crédito", async () => {
    const ids = await Promise.all([0, 1, 2].map(() => pedir(F, { clube: { token, credito: 600 } })));
    const u = (await Promise.all(ids.map(doPedido))).map((x: any) => x.usou).sort(); expect(u).toEqual([0, 0, 200]);
    for (const i of ids) await mudarSituacao(env, i, "cancelado", "loja"); await apurarClube(env);
    expect(await saldoDe(env, (await membro(F)).id)).toBe(385);
  });
  it("recusa crédito com cupom, com leve mais, acima de 20%, com link de outro celular ou sem ser o próprio", async () => {
    for (const o of [{ cupom: "PRIMEIRA10", desc: 3000, clube: { token, credito: 600 } }, { clube: { token, credito: 600, leveMais: true } }, { sub: 2900, clube: { token, credito: 600 } }, { clube: { token, credito: 500 } }])
      expect(await doPedido(await pedir(F, o))).toMatchObject({ usou: 0, aviso: expect.stringMatching(/não foi confirmado/) });
    expect((await doPedido(await pedir("81977776666", { clube: { token, credito: 600 } }))).aviso).toMatch(/outro celular/);
    expect(await saldoDe(env, (await membro(F)).id)).toBe(385);
  });
  it("compra com cupom não dá pontos; devolução tira os pontos sem deixar o saldo negativo antes da hora", async () => {
    const m = await membro(F), n = (await tipos(m.id)).length;
    const a = await pedir(F, { cupom: "PRIMEIRA10", desc: 3000 }); await entregar(a); await apurarClube(env); expect(await tipos(m.id)).toHaveLength(n);
    const b = await pedir(F, { sub: 10_000 }); await entregar(b); await apurarClube(env);
    await env.DB.prepare("UPDATE pedidos SET pagamento_status='estornado' WHERE id=?").bind(b).run(); await apurarClube(env); await apurarClube(env);
    expect((await tipos(m.id)).slice(n)).toEqual(["compra:100", "estorno:-100"]);
    expect(await saldoDe(env, m.id)).toBe(385); expect(await saldoDe(env, m.id, dias(9))).toBe(385);
  });
  it("indicação: paga na 1ª compra do amigo a partir de R$ 100; não paga cliente antigo, a si mesmo nem com cupom de parceiro", async () => {
    const m = await membro(F), amigo = m.codigo, ganhos = async () => (await tipos(m.id)).filter((x: string) => x.startsWith("indicacao")).length;
    const faz = async (tel: string, o: any = {}) => { const id = await pedir(tel, { ...o, clube: { amigo } }); await entregar(id); await apurarClube(env); return id; };
    await faz("81922220001"); expect(await ganhos()).toBe(1);
    await faz("81922220001"); await faz("81922220002", { sub: 9000 }); await faz(F); expect(await ganhos()).toBe(1);
    await env.DB.prepare("INSERT INTO parceiros (nome, tipo, cupom, criado_em) VALUES ('P','academia','ACAD5',?)").bind(dias(0)).run();
    await faz("81922220003", { cupom: "ACAD5", desc: 1500 }); expect(await ganhos()).toBe(1);
    await env.DB.prepare("INSERT INTO olist_pedidos (olist_id, data, valor, situacao, cliente_fone, lido_em) VALUES (1,'2026-01-05',5000,'Entregue','81922220004','x')").run();
    await faz("81922220004"); expect(await ganhos()).toBe(1);
    await faz("81922220005"); await faz("81922220006"); await faz("81922220007"); expect(await ganhos()).toBe(3); // até 3 no mês
  });
  it("teto do mês: para de oferecer extras novos, mas paga o que já prometeu", async () => {
    await modo("ligado", { extras: { ...PADRAO.extras, teto: 100 } });
    expect((await regrasPublicas(env)).extras).toBeNull();
    await pedir("81933330001", { cpf: cpfs(), clube: { entrar: true } }); expect((await membro("81933330001")).entrada_extra).toBe(0);
    await modo("ligado");
  });
  it("loja física: venda do PDV com o CPF conta; pedido de venda do Olist e venda do site relançada não", async () => {
    const m = await membro(F), hoje = dias(0).slice(0, 10), v = async (id: number, valor: number, origem: number, sit = "Entregue") => {
      await env.DB.prepare("INSERT INTO olist_pedidos (olist_id, data, valor, situacao, cliente_doc, cliente_fone, lido_em) VALUES (?,?,?,?,?,?,'x')").bind(id, hoje, valor, sit, CPF, F).run();
      await env.DB.prepare("INSERT INTO olist_pedido_origem (olist_id, origem, em) VALUES (?,?,'x')").bind(id, origem).run(); };
    const n = (await tipos(m.id)).length;
    await v(11, 7050, 1); await v(12, 8000, 0); await v(13, 9000, 1, "Cancelado"); await v(14, 31_000, 1); // 14 = valor igual ao de um pedido do site
    await apurarClube(env); await apurarClube(env); expect((await tipos(m.id)).slice(n)).toEqual(["compra:70"]);
    await env.DB.prepare("UPDATE olist_pedidos SET situacao='Cancelado' WHERE olist_id=11").run(); await apurarClube(env); await apurarClube(env);
    expect((await tipos(m.id)).slice(n)).toEqual(["compra:70", "estorno:-70"]);
  });
  it("aniversário: uma vez por ano, informado 30 dias antes, para quem comprou", async () => {
    const m = await membro(F), md = new Date(Date.now() - 3 * 3600e3).toISOString().slice(5, 10).split("-");
    await expect(aniversarioClube(env, token, 31, 2)).rejects.toThrow(/dia e o mês/);
    await aniversarioClube(env, token, Number(md[1]), Number(md[0])); await expect(aniversarioClube(env, token, 1, 1)).rejects.toThrow(/já está/);
    const tem = async () => (await tipos(m.id)).filter((x: string) => x === "aniversario:100").length;
    await apurarClube(env); expect(await tem()).toBe(0);
    await env.DB.prepare("UPDATE clube_membros SET nascimento_em=? WHERE id=?").bind(dias(-40), m.id).run();
    await apurarClube(env); await apurarClube(env); expect(await tem()).toBe(1);
  });
  it("validade: 90 dias depois da última compra o saldo vence inteiro, uma vez; com pedido aberto espera", async () => {
    const m = await membro(F), ab = await pedir(F);
    await env.DB.prepare("UPDATE clube_pedidos SET resolvido=1 WHERE pedido_id<>?").bind(ab).run();
    await env.DB.prepare("UPDATE clube_lancamentos SET libera_em=? WHERE membro_id=?").bind(dias(-91), m.id).run();
    await apurarClube(env); expect(await saldoDe(env, m.id)).toBeGreaterThan(0);
    await mudarSituacao(env, ab, "cancelado", "loja"); await apurarClube(env); await apurarClube(env);
    expect(await saldoDe(env, m.id)).toBe(0); expect((await tipos(m.id)).filter((x: string) => x.startsWith("expira"))).toHaveLength(1);
  });
  it("ajuste da loja com motivo, sem deixar negativo; link novo derruba o antigo; bloqueado não usa", async () => {
    const m = await membro(F);
    await expect(mudarMembro(env, m.id, { acao: "ajuste", pontos: -1, nota: "x" }, "dono")).rejects.toThrow(/não tem/);
    await expect(mudarMembro(env, m.id, { acao: "ajuste", pontos: 400 }, "dono")).rejects.toThrow(/motivo/);
    await mudarMembro(env, m.id, { acao: "ajuste", pontos: 400, nota: "acerto" }, "dono"); expect(await saldoDe(env, m.id)).toBe(400);
    const r = await mudarMembro(env, m.id, { acao: "link" }, "dono"); await expect(contaClube(env, token)).rejects.toThrow(); token = r.link!.split("clube=")[1];
    expect((await contaClube(env, token)).saldo).toBe(400);
    await mudarMembro(env, m.id, { acao: "bloquear" }, "dono"); await expect(contaClube(env, token)).rejects.toThrow();
    expect((await doPedido(await pedir(F, { clube: { token, credito: 600 } }))).usou).toBe(0);
    await mudarMembro(env, m.id, { acao: "liberar" }, "dono");
  });
  it("pagamento online: crédito entra antes do Pix, sem mexer no frete grátis; crédito errado não cobra", async () => {
    const base = { items: [{ productId: prod.id, qty: 1 }], delivery: "retirada", paymentMethod: "pix", phone: F, name: "Bia", clube: { token, credito: 600 } } as any;
    const p = await criarPedido(env, base), s = p.calc.subtotalCents;
    expect(p.calc).toMatchObject({ creditoClubeCents: 600, pixDiscountCents: Math.round((s - 600) * 0.05), totalCents: s - 600 - Math.round((s - 600) * 0.05) });
    expect(await doPedido(p.id)).toMatchObject({ usou: 200, credito: 600 });
    await expect(criarPedido(env, { ...base, clube: { token, credito: 1200 } })).rejects.toThrow(/crédito do clube mudou/);
    await expect(criarPedido(env, { ...base, couponCode: "PRIMEIRA10" })).rejects.toThrow();
  });
  it("sair zera os pontos (também os a caminho), derruba o link e não repete os pontos de entrada na volta", async () => {
    const m = await membro(F); await sairClube(env, token);
    expect(await saldoDe(env, m.id, dias(60))).toBe(0); await expect(contaClube(env, token)).rejects.toThrow();
    await pedir(F, { cpf: CPF, clube: { entrar: true } }); expect(await membro(F)).toMatchObject({ id: m.id, estado: "pendente", entrada_extra: 0, nascimento: null });
  });
  it("rotas: painel só com login; o endereço público nunca devolve CPF, celular inteiro ou link", async () => {
    for (const [m, u] of [["GET", ""], ["PUT", "/regras"], ["POST", "/membros"], ["GET", "/membros/1"], ["POST", "/apurar"]]) expect((await worker.fetch(new Request("https://srv/api/admin/clube" + u, { method: m, body: m === "GET" ? undefined : "{}" }), env)).status).toBe(401);
    const n = await novoMembro(env, { nome: "Caio Lima", telefone: "81944445555", cpf: cpfs(), aceitou: true }, "dono"), k = n.link!.split("clube=")[1];
    const r = await worker.fetch(new Request("https://srv/api/clube/conta", { method: "POST", headers: { Origin: "https://drgiga.github.io" }, body: JSON.stringify({ token: k }) }), env), t = await r.text();
    expect(r.status).toBe(200); expect(r.headers.get("Access-Control-Allow-Origin")).toBe("https://drgiga.github.io");
    expect(t).not.toMatch(/81944445555|cpf|Lima/i); expect(t).not.toContain(k);
    expect((await worker.fetch(new Request("https://srv/api/clube/conta", { method: "POST", body: '{"token":"x"}' }), env)).status).toBe(404);
    const p = await painelClube(env); expect(p.itens.length).toBeGreaterThan(2); expect(JSON.stringify(p)).not.toContain('"cpf"');
  });
  it("cadastro pela página: mesma resposta para todos, fica pendente e as boas-vindas saem só com a compra", async () => {
    let ip = 0; const cad = async (o: any, i = "c" + ++ip) => { const r = await worker.fetch(new Request("https://srv/api/clube/cadastro", { method: "POST", headers: { "CF-Connecting-IP": i }, body: JSON.stringify({ nome: "Rita Alves", telefone: "(81) 96666-0001", cpf: c1, nascimento: "29/02/2000", regras: true, ...o }) }), env); return [r.status, await r.text()] as const; };
    const c1 = cpfs(), c2 = cpfs(), T = "81966660001";
    for (const [o, campo] of [[{ nome: "" }, "nome"], [{ telefone: "123" }, "telefone"], [{ cpf: "11111111111" }, "cpf"], [{ nascimento: "29/02/2001" }, "nascimento"], [{ nascimento: "01/01/2090" }, "nascimento"], [{ email: "x@" }, "email"], [{ regras: false }, "regras"]] as const) { const [st, t] = await cad(o); expect(st).toBe(400); expect(JSON.parse(t).campo).toBe(campo); }
    const nova = await cad({ email: "RITA@exemplo.com", promo: true }); expect(nova).toEqual([200, '{"ok":true}']);
    let m = await membro(T); expect(m).toMatchObject({ estado: "pendente", cpf: c1, nascimento: "02-29", nascimento_ano: 2000, email: "rita@exemplo.com", origem: "site", entrada_extra: 1, cpf_ok: 0 }); expect(m.promo_em).toBeTruthy();
    // quem já participa de verdade: resposta igual e nada muda
    const antes = await membro(F); expect(await cad({ telefone: F })).toEqual(nova); expect(await cad({ cpf: antes.cpf, telefone: "81966660009" })).toEqual(nova);
    expect(await membro(F)).toEqual(antes); expect(await membro("81966660009")).toBeNull();
    // cadastro que ninguém confirmou não prende o celular nem o CPF; repetir o próprio só atualiza
    await cad({ cpf: c2 }); expect((await membro(T)).cpf).toBe(c2); await cad({ cpf: c1 }); await cad({ nome: "Rita A. Lima" }); m = await membro(T); expect(m).toMatchObject({ cpf: c1, nome: "Rita A. Lima", promo_em: null });
    expect(await tipos(m.id)).toEqual([]);
    // compra sem falar do clube, só com o mesmo celular
    const id = await pedir(T, { cpf: c1 }); await entregar(id); await apurarClube(env); expect((await membro(T)).estado).toBe("ativo"); expect(await tipos(m.id)).toEqual(["compra:300", "entrada:100"]);
    await cad({ cpf: c2 }); expect((await membro(T)).cpf).toBe(c1); // agora é de verdade: ninguém troca
    const d = await pedir(T, { cpf: c2 }); expect((await doPedido(d)).aviso).toMatch(/CPF do pedido é diferente/);
    await sairClube(env, m.token); expect(await membro(T)).toMatchObject({ estado: "saiu", email: null, nascimento: null, promo_em: null }); await cad({}); expect(await membro(T)).toMatchObject({ estado: "pendente", entrada_extra: 0 });
    let st = 200; for (let i = 0; i < 11; i++) st = (await cad({}, "mesmo"))[0]; expect(st).toBe(429);
  });
  it("a resposta da caixinha de promoções vai para a ficha; quem não passou pela página fica como está", async () => {
    const it = (telefone: string | null, cpf: string | null = null) => ({ telefone, cpf }) as any, c1 = cpfs(), c2 = cpfs(), c3 = cpfs(), base = { nome: "Ana Sá", nascimento: "10/05/1990", regras: true };
    await cadastrarClube(env, { ...base, telefone: "81955550001", cpf: c1 }, "pr1"); await cadastrarClube(env, { ...base, telefone: "81955550002", cpf: c2, promo: true }, "pr2");
    await env.DB.prepare("INSERT INTO clube_membros (nome, telefone, cpf, token, codigo, aceite_em, criado_em) VALUES ('Zé','81955550003',?,'tkp','COD77','x','x')").bind(c3).run(); // entrou no fim do pedido: não viu a caixinha
    const l = [it("5581955550001"), it("81955550002"), it("81955550003"), it("11955550001"), it("55550001"), it(null, c1), it(null)];
    await juntarPromoClube(env, { itens: l }); expect(l.map((x) => x.clube?.promo)).toEqual([false, true, undefined, undefined, false, false, undefined]);
    await sairClube(env, (await membro("81955550002")).token); const s = it("81955550002"); await juntarPromoClube(env, { itens: [s] }); expect(s.clube.promo).toBe(false);
    // repetiu o cadastro antes de comprar: a data é a da última resposta, não a do aceite das regras; sair do clube não muda essa data
    const velho = "2026-01-10T12:00:00.000Z", ler = async () => { const x = it("81955550001"); await juntarPromoClube(env, { itens: [x] }); return x.clube; };
    await env.DB.prepare("UPDATE clube_membros SET aceite_em=?, promo_dito_em=? WHERE cpf=?").bind(velho, velho, c1).run(); expect(await ler()).toEqual({ promo: false, em: velho });
    await cadastrarClube(env, { ...base, telefone: "81955550001", cpf: c1 }, "pr3"); const nova = await ler(); expect(nova.promo).toBe(false); expect(nova.em > velho).toBe(true); expect((await membro("81955550001")).aceite_em).toBe(velho);
    await sairClube(env, (await membro("81955550001")).token); expect(await ler()).toEqual(nova);
  });
  it("CPF de outra pessoa: venda do balcão só conta se o celular bater ou a loja conferir", async () => {
    const c = cpfs(), T = "81966661111"; await cadastrarClube(env, { nome: "Leo", telefone: T, cpf: c, nascimento: "10/05/1990", regras: true }, "leo"); const m = await membro(T), hoje = dias(0).slice(0, 10);
    const v = async (id: number, fone: string | null) => { await env.DB.prepare("INSERT INTO olist_pedidos (olist_id, data, valor, situacao, cliente_doc, cliente_fone, lido_em) VALUES (?,?,5000,'Entregue',?,?,'x')").bind(id, hoje, c, fone).run(); await env.DB.prepare("INSERT INTO olist_pedido_origem (olist_id, origem, em) VALUES (?,1,'x')").bind(id).run(); await apurarClube(env); };
    await v(901, "8133334444"); await v(902, null); expect(await tipos(m.id)).toEqual([]);
    const linha = async () => (await painelClube(env)).itens.find((x) => x.id === m.id)!; expect(await linha()).toMatchObject({ conferir: true, site: true, nascimento: "10/05/1990" });
    await v(903, T); expect(await tipos(m.id)).toEqual(["compra:50", "entrada:100"]); expect((await membro(T)).estado).toBe("ativo");
    await mudarMembro(env, m.id, { acao: "cpf" }, "dono"); await apurarClube(env); expect((await tipos(m.id)).filter((x: string) => x === "compra:50").length).toBe(3); expect((await linha()).conferir).toBe(false);
  });
  it("link de prévia: com o clube em teste, mostra tudo como cliente novo; sem ele, nada", async () => {
    const ler = async (previa?: string) => (await worker.fetch(new Request("https://srv/api/clube/regras", { method: "POST", body: JSON.stringify({ previa }) }), env)).json() as any;
    await modo("teste"); const p = (await painelClube(env)).previa!.split("clube-teste=")[1]; expect(p.length).toBeGreaterThan(20);
    expect(await ler()).toEqual({ ativo: false }); expect(await ler("errado")).toEqual({ ativo: false }); const r = await ler(p); expect(r.ativo).toBe(true); expect(r.banner.titulo).toBe("Suas compras viram crédito"); expect(JSON.stringify(r)).not.toContain(p);
    const b = { nome: "Teste", telefone: "81966662222", cpf: cpfs(), nascimento: "01/01/1990", regras: true };
    await expect(cadastrarClube(env, b, "z")).rejects.toThrow(/não está aberto/); await cadastrarClube(env, { ...b, previa: p }, "z"); expect((await membro("81966662222")).teste).toBe(1);
    const id = await pedir("81966663333", { cpf: cpfs(), clube: { entrar: true, previa: p } }); expect((await membro("81966663333")).teste).toBe(1); expect((await env.DB.prepare("SELECT teste FROM pedidos WHERE id=?").bind(id).first()).teste).toBe(1);
    await modo("ligado"); expect((await painelClube(env)).previa).toBeNull(); expect((await regrasPublicas(env, null, p) as any).previa).toBeUndefined();
  });
  it("sem as tabelas do clube, o pedido entra do mesmo jeito", async () => {
    await env.DB.prepare("ALTER TABLE clube_regras RENAME TO zz").run();
    await pedir("81955556666", { cpf: cpfs(), clube: { entrar: true } });
    await env.DB.prepare("ALTER TABLE zz RENAME TO clube_regras").run();
  });
});
