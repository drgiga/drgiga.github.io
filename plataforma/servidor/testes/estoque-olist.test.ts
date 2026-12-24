// Regra final do Fernando (20/12): estoque sincroniza nos dois sentidos (loja ⇄ Olist),
// com a opção "só no site" por ajuste, que fica por cima do número do Olist e nunca vai para lá.
import { describe, it, expect, beforeAll, afterAll, vi } from "vitest";
import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { ambiente } from "./ambiente";
import { importar } from "../src/catalogo";
import { ajustarEstoque, enviarPendentes, zerarAjusteLocal, mudarPromocao, enviarPromosPendentes, desfazerPromoSoSite } from "../src/estoque";
import { sincronizarDoOlist, cifrar } from "../src/olist";

const dados = JSON.parse(readFileSync(resolve(__dirname, "./amostra/dados.json"), "utf8"));
let env: any, fim: any;
const chamadas: { metodo: string; url: string; corpo?: any }[] = [];
const simples = dados.produtos.find((p: any) => !p.v?.length && p.st != null && p.at !== false);
const comSabor = dados.produtos.find((p: any) => p.v?.length >= 2);
let olistDisp = 7; // estoque "do Olist" no simulador
const olistProdutos = [{ id: 501, sku: simples.sku, tipoVariacao: "N", precos: { preco: (simples.pr + 1000) / 100, precoPromocional: null as number | null, precoCusto: 50 } }];
const est = async (id: number) => (await env.DB.prepare("SELECT estoque, ajuste_local, olist_estoque FROM produtos WHERE id=?").bind(id).first());

beforeAll(async () => {
  ({ env, fim } = await ambiente({ CHAVE_CRIPTO: "chave-de-teste-com-mais-de-32-caracteres!!", OLIST_CLIENT_ID: "x", OLIST_CLIENT_SECRET: "y", OLIST_V3: "ligado" }));
  await importar(env, dados, "teste");
  // antes de conectar o Olist (antes do balanço): ajuste vale só na loja e nunca entra na fila
  const r0 = await ajustarEstoque(env, { produtoId: simples.id, modo: "E", quantidade: 1, motivo: "antes do Olist" }, "dono");
  if (!/Olist não conectado/.test(r0.olist)) throw new Error("ajuste antes de conectar deveria ficar só na loja: " + r0.olist);
  await env.KV.put("olist:tokens", await cifrar(env, JSON.stringify({ access: "tok", refresh: "r", expira: Date.now() + 3600_000 })));
  vi.stubGlobal("fetch", async (url: any, init?: any) => {
    const u = String(url), metodo = init?.method ?? "GET";
    const corpo = init?.body ? JSON.parse(init.body) : undefined;
    chamadas.push({ metodo, url: u, corpo });
    if (metodo === "POST" && u.endsWith("/estoque/501")) { olistDisp += corpo.tipo === "E" ? corpo.quantidade : -corpo.quantidade; return new Response(JSON.stringify({ idLancamento: 1 })); }
    if (metodo === "PUT" && u.endsWith("/produtos/501/preco")) { olistProdutos[0].precos.precoPromocional = corpo.precoPromocional || null; return new Response("{}"); }
    if (metodo !== "GET") throw new Error("Chamada inesperada ao Olist: " + metodo + " " + u);
    if (u.includes("/produtos?")) return new Response(JSON.stringify({ itens: olistProdutos, paginacao: { total: 1 } }));
    if (u.includes("/estoque/501")) return new Response(JSON.stringify({ disponivel: olistDisp, saldo: olistDisp }));
    return new Response("{}", { status: 404 });
  });
}, 60_000);
afterAll(async () => fim?.());

describe("estoque nos dois sentidos com o Olist", () => {
  it("primeira leitura: loja passa a mostrar o número do Olist e guarda o par (olist_id, custo)", async () => {
    await sincronizarDoOlist(env, "aplicar", { estoque: true, precos: false }, "dono");
    expect(await est(simples.id)).toEqual({ estoque: 7, ajuste_local: 0, olist_estoque: 7 });
    const m = await env.DB.prepare("SELECT olist_status FROM movimentos_estoque WHERE produto_id=? ORDER BY id LIMIT 1").bind(simples.id).first();
    expect(m.olist_status).toBe("sem_olist"); // o ajuste de antes não vai ao Olist depois
  });

  it("ajuste no painel com envio desligado fica na fila e não se perde quando o Olist é relido", async () => {
    const r = await ajustarEstoque(env, { produtoId: simples.id, modo: "E", quantidade: 3, motivo: "Chegou mercadoria", antes: 7 }, "dono");
    expect(r).toMatchObject({ antes: 7, depois: 10 });
    expect(r.olist).toMatch(/na fila/);
    expect(chamadas.some((c) => c.metodo === "POST")).toBe(false);
    await sincronizarDoOlist(env, "aplicar", { estoque: true, precos: false }, "dono");
    expect((await est(simples.id)).estoque).toBe(10); // 7 do Olist + 3 ainda na fila
  });

  it("com envio ligado, o ajuste vai ao Olist como ENTRADA (soma, não sobrescreve)", async () => {
    env.OLIST_ESCRITA = "ligado";
    expect(await enviarPendentes(env)).toEqual({ enviados: 1, motivo: undefined });
    const post = chamadas.find((c) => c.metodo === "POST")!;
    expect(post.corpo).toMatchObject({ tipo: "E", quantidade: 3, precoUnitario: 50 });
    expect(olistDisp).toBe(10);
    // venda no balcão do Olist enquanto isso: tira 2 lá
    olistDisp -= 2;
    await sincronizarDoOlist(env, "aplicar", { estoque: true, precos: false }, "dono");
    expect(await est(simples.id)).toEqual({ estoque: 8, ajuste_local: 0, olist_estoque: 8 });
  });

  it("saída no painel vai como SAÍDA", async () => {
    const r = await ajustarEstoque(env, { produtoId: simples.id, modo: "B", quantidade: 6, motivo: "Balanço" }, "dono");
    expect(r).toMatchObject({ antes: 8, depois: 6, olist: "enviado" });
    expect(chamadas.filter((c) => c.metodo === "POST").at(-1)!.corpo).toMatchObject({ tipo: "S", quantidade: 2 });
    expect(olistDisp).toBe(6);
  });

  it("\"só no site\" nunca chama o Olist e se mantém por cima do número do Olist", async () => {
    const posts = chamadas.filter((c) => c.metodo === "POST").length;
    const r = await ajustarEstoque(env, { produtoId: simples.id, modo: "S", quantidade: 2, motivo: "Separado p/ vitrine", soSite: true }, "dono");
    expect(r).toMatchObject({ antes: 6, depois: 4, olist: "só no site" });
    await enviarPendentes(env);
    expect(chamadas.filter((c) => c.metodo === "POST").length).toBe(posts);
    olistDisp += 5; // chegou mercadoria lançada no Olist
    await sincronizarDoOlist(env, "aplicar", { estoque: true, precos: false }, "dono");
    expect(await est(simples.id)).toEqual({ estoque: 9, ajuste_local: -2, olist_estoque: 11 });
    const sim = await sincronizarDoOlist(env, "simular", { estoque: true, precos: false }, "dono");
    expect(sim.diferencas.find((d: any) => d.sku === simples.sku)).toBeUndefined();
  });

  it("desfazer \"só no site\" volta ao número do Olist", async () => {
    expect(await zerarAjusteLocal(env, simples.id, null, "dono")).toEqual({ estoque: 11 });
    expect(await est(simples.id)).toMatchObject({ estoque: 11, ajuste_local: 0 });
  });

  it("protege contra tela velha, saída maior que o estoque e produto com sabores", async () => {
    await expect(ajustarEstoque(env, { produtoId: simples.id, modo: "S", quantidade: 1, antes: 99 }, "dono")).rejects.toThrow(/mudou enquanto/);
    await expect(ajustarEstoque(env, { produtoId: simples.id, modo: "S", quantidade: 9999 }, "dono")).rejects.toThrow(/Só há/);
    await expect(ajustarEstoque(env, { produtoId: comSabor.id, modo: "B", quantidade: 5 }, "dono")).rejects.toThrow(/sabores/);
  });

  it("sabor sem par no Olist: ajuste fica com erro claro, sem chamar o Olist", async () => {
    const v = comSabor.v[0];
    const r = await ajustarEstoque(env, { produtoId: comSabor.id, rotulo: v.l, modo: "B", quantidade: 5 }, "dono");
    expect(r.depois).toBe(5);
    const m = await env.DB.prepare("SELECT olist_status, olist_erro FROM movimentos_estoque WHERE produto_id=? ORDER BY id DESC LIMIT 1").bind(comSabor.id).first();
    expect(m.olist_status).toBe("erro");
    expect(m.olist_erro).toMatch(/sem par no Olist/);
  });

  it("histórico registra a leitura do Olist", async () => {
    const h = await env.DB.prepare("SELECT tipo, olist_status FROM movimentos_estoque WHERE produto_id=? AND tipo='O' ORDER BY id DESC LIMIT 1").bind(simples.id).first();
    expect(h).toEqual({ tipo: "O", olist_status: "do_olist" });
  });
});

describe("promoção igual ao estoque (dois sentidos + só no site)", () => {
  const promo = async () => (await env.DB.prepare("SELECT preco, preco_promo, promo_local, promo_olist_status FROM produtos WHERE id=?").bind(simples.id).first());
  const precoOlist = simples.pr + 1000;

  it("promoção do Olist entra na loja; preço normal também", async () => {
    olistProdutos[0].precos.precoPromocional = (precoOlist - 500) / 100;
    await sincronizarDoOlist(env, "aplicar", {}, "dono");
    expect(await promo()).toEqual({ preco: precoOlist, preco_promo: precoOlist - 500, promo_local: 0, promo_olist_status: null });
  });

  it("mudou no painel: vai ao Olist (PUT preço) e não é desfeita na leitura seguinte", async () => {
    env.OLIST_ESCRITA = "ligado";
    expect(await mudarPromocao(env, simples.id, precoOlist - 900, false, "dono")).toEqual({ olist: "enviado" });
    const put = chamadas.filter((c) => c.metodo === "PUT").at(-1)!;
    expect(put.corpo).toEqual({ preco: precoOlist / 100, precoPromocional: (precoOlist - 900) / 100 });
    await sincronizarDoOlist(env, "aplicar", {}, "dono");
    expect((await promo()).preco_promo).toBe(precoOlist - 900);
  });

  it("com envio desligado fica na fila e a leitura do Olist não apaga a mudança", async () => {
    env.OLIST_ESCRITA = "desligado";
    expect((await mudarPromocao(env, simples.id, null, false, "dono")).olist).toMatch(/na fila/);
    await sincronizarDoOlist(env, "aplicar", {}, "dono");
    expect(await promo()).toMatchObject({ preco_promo: null, promo_olist_status: "pendente" });
    env.OLIST_ESCRITA = "ligado";
    expect((await enviarPromosPendentes(env)).enviados).toBe(1);
    expect(chamadas.filter((c) => c.metodo === "PUT").at(-1)!.corpo.precoPromocional).toBe(null); // F-020: doc oficial do Olist aceita null p/ tirar a promoção
  });

  it("\"só no site\" não chama o Olist e se mantém; desfazer volta a seguir o Olist", async () => {
    const puts = chamadas.filter((c) => c.metodo === "PUT").length;
    expect(await mudarPromocao(env, simples.id, precoOlist - 300, true, "dono")).toEqual({ olist: "só no site" });
    olistProdutos[0].precos.precoPromocional = (precoOlist - 700) / 100; // mudaram no Olist
    await sincronizarDoOlist(env, "aplicar", {}, "dono");
    expect(await promo()).toMatchObject({ preco_promo: precoOlist - 300, promo_local: 1 });
    expect(chamadas.filter((c) => c.metodo === "PUT").length).toBe(puts);
    await desfazerPromoSoSite(env, simples.id, "dono");
    await sincronizarDoOlist(env, "aplicar", {}, "dono");
    expect(await promo()).toMatchObject({ preco_promo: precoOlist - 700, promo_local: 0 });
  });

  it("recusa promoção maior ou igual ao preço normal", async () => {
    await expect(mudarPromocao(env, simples.id, precoOlist, false, "dono")).rejects.toThrow(/menor que o preço normal/);
  });
});
