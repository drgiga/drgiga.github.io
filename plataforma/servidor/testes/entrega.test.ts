// Acompanhamento de entrega por motoboy (Fernando, 20/12), sem API oficial do WhatsApp.
import { describe, it, expect, beforeAll, afterAll } from "vitest";
import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { ambiente } from "./ambiente";
import { linkMapa } from "../src/mapa";
import worker from "../src/index";
import { importar } from "../src/catalogo";
import { criarPedido, mudarSituacao } from "../src/pedidos";
import { entregaDoPedido, prepararEntrega, acompanhar, verEntrega, marcarEntrega, salvarMensagensEntrega } from "../src/entrega";

const dados = JSON.parse(readFileSync(resolve(__dirname, "./amostra/dados.json"), "utf8"));
const [prod, sab] = dados.produtos.filter((p: any) => p.at !== false && !p.pc && p.v?.length).flatMap((p: any) => p.v.map((v: any) => [p, v])).sort((a: any, b: any) => (b[1].st ?? 0) - (a[1].st ?? 0))[0];
let env: any, fim: any;
const ENDERECO = { cep: "54430050", street: "Rua Antônio Ferreira Campos", addressNumber: "100", complement: "Apto 2", neighborhood: "Candeias", city: "Jaboatão", state: "PE", reference: "Perto da praça" };
async function pedidoEntrega(forma = "dinheiro") {
  const p = await criarPedido(env, { name: "Maria Souza", phone: "81988887777", items: [{ productId: prod.id, flavor: sab.l, qty: 1 }], delivery: "retirada", paymentMethod: forma } as any);
  await env.DB.prepare("UPDATE pedidos SET entrega='entrega', endereco=? WHERE id=?").bind(JSON.stringify(ENDERECO), p.id).run();
  return p.id as string;
}
const tok = (url: string) => new URL(url).searchParams.get("c")!;
const pub = async (m: string, path: string, body?: unknown) => { const r = await worker.fetch(new Request("https://srv" + path, { method: m, headers: { "Content-Type": "application/json", Origin: "https://drgiga.github.io" }, body: body === undefined ? undefined : JSON.stringify(body) }), env); return { status: r.status, corpo: await r.json() as any }; };

beforeAll(async () => { ({ env, fim } = await ambiente()); await importar(env, dados, "teste"); }, 60_000);
afterAll(async () => fim?.());

describe("acompanhamento de entrega", () => {
  it("painel: link do cliente e mensagem pronta no WhatsApp (wa.me com o número dele)", async () => {
    const id = await pedidoEntrega();
    const r = await entregaDoPedido(env, id);
    expect(r.linkCliente).toMatch(/^https:\/\/drgiga\.github\.io\/acompanhar\/\?c=[\w-]{20,}$/);
    expect(r.mensagemCliente).toContain("Maria");
    expect(r.whatsappCliente).toMatch(/^https:\/\/wa\.me\/5581988887777\?text=/);
    expect((await entregaDoPedido(env, id)).linkCliente).toBe(r.linkCliente); // o link não muda
  });
  it("página do cliente não mostra endereço, telefone nem valores", async () => {
    const id = await pedidoEntrega();
    const t = tok((await entregaDoPedido(env, id)).linkCliente);
    const { status, corpo } = await pub("GET", `/api/acompanhar/${t}`);
    expect(status).toBe(200);
    expect(corpo.nome).toBe("Maria");
    const txt = JSON.stringify(corpo);
    expect(txt).not.toMatch(/Ferreira|98888|Souza|total/i);
    expect(corpo.passos.map((p: any) => p.k)).toEqual(["recebido", "separando", "saiu_entrega", "entregue"]);
    expect((await pub("GET", "/api/acompanhar/xxxxxxxxxxxxxxxxxxxxxxxx")).status).toBe(404);
  });
  it("motoboy: vê endereço, mapa e o que cobrar; marca Saí e Entreguei (com foto e local); cliente vê tudo", async () => {
    const id = await pedidoEntrega("dinheiro");
    await mudarSituacao(env, id, "separando", "dono");
    const r = await prepararEntrega(env, id, { nome: "João Moto", telefone: "81977776666" }, "dono");
    expect(r.whatsappEntregador).toMatch(/^https:\/\/wa\.me\/5581977776666\?text=/);
    expect(decodeURIComponent(r.whatsappEntregador)).toContain("Candeias");
    const te = tok(r.linkEntregador);
    const v = await verEntrega(env, te);
    expect(v.endereco).toContain("Rua Antônio Ferreira Campos, 100");
    expect(v.mapa).toMatch(/^https:\/\/www\.google\.com\/maps\/search\//);
    expect(v.cobrar?.forma).toBe("Dinheiro");
    expect(v.pode).toEqual({ sair: true, entregar: true, naoEntregue: false });
    expect((await pub("POST", `/api/entregador/${te}`, { acao: "saiu" })).corpo.situacao).toBe("saiu_entrega");
    expect((await pub("POST", `/api/entregador/${te}`, { acao: "saiu" })).status).toBe(200); // tocou duas vezes
    const png = "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==";
    const fim2 = await pub("POST", `/api/entregador/${te}`, { acao: "entregue", foto: png, lat: -8.2, lng: -34.9, recebidoPor: "Maria" });
    expect(fim2.corpo.situacao).toBe("entregue");
    const tc = tok((await entregaDoPedido(env, id)).linkCliente);
    const a = await acompanhar(env, tc);
    expect(a.passos.every((p: any) => p.feito)).toBe(true);
    expect(a.fotoEntrega).toBe(true);
    const foto = await worker.fetch(new Request(`https://srv/api/acompanhar/${tc}/foto`), env);
    expect(foto.status).toBe(200); expect(foto.headers.get("Content-Type")).toBe("image/png");
    const ev = (await env.DB.prepare("SELECT por FROM pedido_eventos WHERE pedido_id=? AND para='entregue'").bind(id).first());
    expect(ev.por).toBe("entregador:João Moto");
  });
  it("saída do motoboy com pedido ainda Novo baixa o estoque (passa por Separando); aguardando pagamento é barrado", async () => {
    const id = await pedidoEntrega();
    const st0 = (await env.DB.prepare("SELECT estoque FROM variacoes WHERE produto_id=? AND rotulo=?").bind(prod.id, sab.l).first()).estoque;
    const te = tok((await prepararEntrega(env, id, { nome: "Ana" }, "dono")).linkEntregador);
    await marcarEntrega(env, te, { acao: "saiu" });
    const st1 = (await env.DB.prepare("SELECT estoque FROM variacoes WHERE produto_id=? AND rotulo=?").bind(prod.id, sab.l).first()).estoque;
    expect(st1).toBe(st0 - 1);
    const passos = (await env.DB.prepare("SELECT para FROM pedido_eventos WHERE pedido_id=? ORDER BY id").bind(id).all()).results.map((x: any) => x.para);
    expect(passos.slice(-2)).toEqual(["separando", "saiu_entrega"]);
    const id2 = await pedidoEntrega();
    await env.DB.prepare("UPDATE pedidos SET situacao='aguardando_pagamento' WHERE id=?").bind(id2).run();
    await expect(prepararEntrega(env, id2, {}, "dono")).rejects.toThrow(/não dá para mudar/);
  });
  it("não entregue exige motivo; link do app precisa ser https; trocar link invalida o antigo; link vence", async () => {
    const id = await pedidoEntrega();
    await mudarSituacao(env, id, "separando", "dono");
    await expect(prepararEntrega(env, id, { linkApp: "uber.com/x" }, "dono")).rejects.toThrow(/https/);
    const r1 = await prepararEntrega(env, id, { linkApp: "https://m.uber.com/looking/abc" }, "dono");
    const t1 = tok(r1.linkEntregador);
    expect((await acompanhar(env, tok(r1.linkCliente))).linkApp).toBe("https://m.uber.com/looking/abc");
    await marcarEntrega(env, t1, { acao: "saiu" });
    await expect(marcarEntrega(env, t1, { acao: "nao_entregue" })).rejects.toThrow(/aconteceu/);
    await marcarEntrega(env, t1, { acao: "nao_entregue", nota: "Ninguém em casa" });
    expect((await acompanhar(env, tok(r1.linkCliente))).tentativaFalhou).toBe(true);
    const r2 = await prepararEntrega(env, id, { nome: "Outro", novoLink: true }, "dono");
    expect(r2.linkEntregador).not.toBe(r1.linkEntregador);
    await expect(verEntrega(env, t1)).rejects.toThrow(/não encontrado/);
    await env.DB.prepare("UPDATE entregas SET expira_em=? WHERE pedido_id=?").bind(new Date(Date.now() - 1000).toISOString(), id).run();
    expect((await pub("GET", `/api/entregador/${tok(r2.linkEntregador)}`)).status).toBe(410);
  });
  it("criar pedido pelo site já devolve o link de acompanhamento (botão na tela final)", async () => {
    Object.assign(env, { PAGAMENTO_ONLINE: "ligado", ASAAS_API_KEY: "chave-falsa" });
    const r = await pub("POST", "/api/pedido", { name: "Ana Lima", phone: "81955554444", items: [{ productId: prod.id, flavor: sab.l, qty: 1 }], delivery: "retirada", paymentMethod: "pix" });
    expect(r.status).toBe(200);
    expect(r.corpo.acompanharUrl).toMatch(/^https:\/\/drgiga\.github\.io\/acompanhar\/\?c=[\w-]{20,}$/);
    const a = await pub("GET", `/api/acompanhar/${tok(r.corpo.acompanharUrl)}`);
    expect(a.corpo.numero).toBe(r.corpo.numero);
  });
  it("retirada não tem entregador; mensagens editáveis exigem {link}", async () => {
    const p = await criarPedido(env, { name: "Zé", phone: "81911112222", items: [{ productId: prod.id, flavor: sab.l, qty: 1 }], delivery: "retirada", paymentMethod: "pix" } as any);
    await expect(prepararEntrega(env, p.id, {}, "dono")).rejects.toThrow(/retirar/);
    await expect(salvarMensagensEntrega(env, { cliente: "Oi {nome}" }, "dono")).rejects.toThrow(/\{link\}/);
    await salvarMensagensEntrega(env, { cliente: "Fala {nome}! Pedido {numero}: {link}" }, "dono");
    const id = await pedidoEntrega();
    expect((await entregaDoPedido(env, id)).mensagemCliente).toMatch(/^Fala Maria! Pedido \d+: https:/);
  });
  it("mapa do pedido: rua de Candeias com o mesmo nome de uma da Várzea abre em Candeias", async () => {
    const base = (n: string) => readFileSync(resolve(__dirname, `../../../cep/${n}.json`), "utf8"); await env.KV.put("cep:54a", base("54a")); await env.KV.put("cep:50b", base("50b"));
    const cand = { street: "Rua Cassilândia", number: "120", neighborhood: "Candeias", city: "Jaboatão dos Guararapes", state: "PE", cep: "54430-190" };
    expect(await linkMapa(env, cand)).toBe("https://www.google.com/maps/search/?api=1&query=-8.1984,-34.9327");
    expect(await linkMapa(env, { ...cand, street: "R. Cassilandia" })).toContain("query=-8.1984,-34.9327"); // escrita de outro jeito, é a mesma
    expect(await linkMapa(env, { ...cand, neighborhood: "Várzea", city: "Recife", cep: "50740370" })).toContain("query=-8.0442,-34.9496");
    // CEP da rua de mesmo nome na outra cidade (engano do cliente): o texto manda, e o CEP errado nem vai junto
    const trocado = decodeURIComponent((await linkMapa(env, { ...cand, city: "Jaboatão", cep: "50740-370" }))!); expect(trocado).toBe("https://www.google.com/maps/search/?api=1&query=Rua Cassilândia, 120, Candeias, Jaboatão - PE");
    expect(await linkMapa(env, { ...cand, city: "Jaboatão" })).toContain("query=-8.1984,-34.9327"); expect(await linkMapa(env, { ...cand, city: "Recife" })).toContain("query=-8.1984,-34.9327"); // cidade abreviada, ou trocada com o bairro certo
    // CEP de outra rua, CEP fora da base e endereço sem CEP: procura pelo que está escrito, inteiro
    for (const a of [{ ...cand, street: "Rua Inventada" }, { ...cand, cep: "01001000" }, { ...cand, cep: "" }]) expect(decodeURIComponent((await linkMapa(env, a))!)).toContain(`?api=1&query=${a.street}, 120, Candeias, Jaboatão dos Guararapes - PE`);
    // a base só sabe o meio do bairro: procura o endereço escrito a partir dali, sem fingir que é o ponto da rua
    const d = JSON.parse(base("54a")), conta: Record<string, number> = {}; for (const r of Object.values(d.r) as any[]) conta[r[3] + "," + r[4]] = (conta[r[3] + "," + r[4]] ?? 0) + 1;
    const [c, r] = Object.entries(d.r).find(([, r]: any) => d.b[r[1]] === "Candeias" && r[0] && conta[r[3] + "," + r[4]] > 20) as any;
    const u = decodeURIComponent((await linkMapa(env, { ...cand, street: r[0], cep: "54" + c }))!); expect(u).toContain(`/search/${r[0]}, 120, Candeias`); expect(u).toContain(`/@${r[3] / 1e4},${r[4] / 1e4},16z`);
    const [cr, rr] = Object.entries(d.r).find(([, r]: any) => /^Rodovia/.test(r[0])) as any; expect(await linkMapa(env, { ...cand, street: rr[0], cep: "54" + cr })).toContain("/@");
    expect(await linkMapa(env, {})).toBeNull(); await env.KV.delete("cep:54a"); await env.KV.delete("cep:50b");
  });
  it("mapa ao vivo: posição do motoboy chega na página do cliente com previsão; conferência do GPS no Entreguei", async () => {
    await env.KV.put("cep:54a", JSON.stringify({ r: { "430050": ["", "", "", -81976, -349242] } }));
    const id = await pedidoEntrega("pix");
    await mudarSituacao(env, id, "separando", "dono");
    const r = await prepararEntrega(env, id, { nome: "Carlos", telefone: "81966665555" }, "dono");
    const te = tok(r.linkEntregador), tc = tok(r.linkCliente);
    expect((await pub("POST", `/api/entregador/${te}`, { acao: "posicao", lat: -8.17, lng: -34.914 })).corpo).toEqual({ ok: false, parado: true }); // ainda não saiu
    await pub("POST", `/api/entregador/${te}`, { acao: "saiu" });
    expect((await pub("POST", `/api/entregador/${te}`, { acao: "posicao", lat: "x", lng: 1 })).status).toBe(400);
    expect((await pub("POST", `/api/entregador/${te}`, { acao: "posicao", lat: -8.1705123, lng: -34.9164 })).corpo).toEqual({ ok: true });
    expect((await pub("POST", `/api/entregador/${te}`, { acao: "posicao", lat: -8.18, lng: -34.915 })).corpo.ignorado).toBe(true); // menos de 10 s
    const c = (await pub("GET", `/api/acompanhar/${tc}`)).corpo;
    expect(c.aoVivo).toMatchObject({ lat: -8.17051, lng: -34.9164 });
    expect(c.aoVivo.chegaMin).toBeGreaterThanOrEqual(5);
    expect(JSON.stringify(c)).not.toMatch(/-81976|-8\.1976/); // não entrega a posição do cliente
    expect((await entregaDoPedido(env, id)).aoVivo).toMatchObject({ lat: -8.17051 });
    // Entreguei a ~3 km do CEP → avisa a loja; posição ao vivo é apagada.
    await pub("POST", `/api/entregador/${te}`, { acao: "entregue", lat: -8.1705, lng: -34.9164 });
    const pn = await entregaDoPedido(env, id);
    expect(pn.entregueLonge).toBe(true);
    expect(pn.distanciaEntregaM).toBeGreaterThan(2500);
    expect(pn.aoVivo).toBeNull();
    const nota = (await env.DB.prepare("SELECT nota FROM pedido_eventos WHERE pedido_id=? AND para='entregue'").bind(id).first()).nota;
    expect(nota).toMatch(/ATENÇÃO: marcado a 3,\d km do endereço/);
    expect((await pub("GET", `/api/acompanhar/${tc}`)).corpo.aoVivo).toBeNull();
    // Perto do endereço: sem alerta.
    const id2 = await pedidoEntrega("pix");
    const r2 = await prepararEntrega(env, id2, { nome: "Carlos" }, "dono");
    await pub("POST", `/api/entregador/${tok(r2.linkEntregador)}`, { acao: "entregue", lat: -8.1978, lng: -34.9240 });
    expect((await entregaDoPedido(env, id2)).entregueLonge).toBe(false);
  });
});
