// Testes de integração do servidor: chamam o Worker de verdade (fetch) com banco D1 local.
import { describe, it, expect, beforeAll, afterAll, vi } from "vitest";
import { readFileSync, existsSync } from "node:fs";
import { resolve } from "node:path";
import { ambiente } from "./ambiente";
import worker from "../src/index";
import { importar } from "../src/catalogo";
import { expirarReservas, mudarSituacao } from "../src/pedidos";

const RAIZ = resolve(__dirname, "../../..");
const dados = JSON.parse(readFileSync(resolve(__dirname, "./amostra/dados.json"), "utf8"));
let env: any, fim: () => Promise<void>, cookie = "";
const ORIG = "https://drgiga.github.io";
const chamar = async (metodo: string, caminho: string, corpo?: unknown, extra: Record<string, string> = {}) => {
  const r = await worker.fetch(new Request("https://srv" + caminho, { method: metodo, headers: { "Content-Type": "application/json", Origin: ORIG, Cookie: cookie, ...extra }, body: corpo === undefined ? undefined : JSON.stringify(corpo) }), env);
  return { status: r.status, corpo: await r.json() as any, headers: r.headers };
};
const asaasChamadas: any[] = [];

beforeAll(async () => {
  ({ env, fim } = await ambiente({ SETUP_TOKEN: "codigo-de-instalacao-teste", ASAAS_API_KEY: "chave-sandbox-falsa", ASAAS_WEBHOOK_TOKEN: "senha-webhook-teste", PAGAMENTO_ONLINE: "ligado", ASAAS_ENV: "producao", ASAAS_API_KEY_PRODUCAO: "chave-real-falsa", ASAAS_WEBHOOK_TOKEN_PRODUCAO: "senha-webhook-real" })); // pedido de cliente pelo Asaas só na conta real (26/12)
  await importar(env, dados, "teste");
  await env.KV.put("ajuste:empresasPagamento", JSON.stringify({ pix: "infinitepay", cartao: "asaas" })); // estes testes são do cartão pelo Asaas
  const real = globalThis.fetch;
  vi.stubGlobal("fetch", async (url: any, init?: any) => {
    const u = String(url);
    const m = u.match(/\/cep\/(\w+)\.json$/);
    if (m) { const f = resolve(RAIZ, "cep", m[1] + ".json"); return existsSync(f) ? new Response(readFileSync(f)) : new Response("", { status: 404 }); }
    if (u.startsWith("https://api.asaas.com/v3/checkouts")) { asaasChamadas.push(JSON.parse(init.body)); return new Response(JSON.stringify({ id: "chk_" + asaasChamadas.length, link: "https://sandbox.asaas.com/c/teste" + asaasChamadas.length })); }
    return real(url, init);
  });
}, 60_000);
afterAll(async () => { await fim?.(); });

// produto com sabor em estoque, e um com só 1 unidade
// o sabor com mais estoque do catálogo (os testes fazem vários pedidos de 2 un.)
const [comSabor, saborOk] = dados.produtos.filter((p: any) => p.at !== false && !p.pc && p.v?.length).flatMap((p: any) => p.v.map((v: any) => [p, v])).sort((a: any, b: any) => (b[1].st ?? 0) - (a[1].st ?? 0))[0];
const ultimo = dados.produtos.find((p: any) => p.at !== false && !p.pc && p.v?.some((v: any) => v.st === 1));
const saborUltimo = ultimo.v.find((v: any) => v.st === 1);
const pedidoBase = (extra: any = {}) => ({ name: "Cliente Teste", phone: "81988887777", items: [{ productId: comSabor.id, flavor: saborOk.l, qty: 2 }], delivery: "retirada", paymentMethod: "pix", ...extra });
const reservado = async (pid: number, rot: string) => (await env.DB.prepare("SELECT estoque, reservado FROM variacoes WHERE produto_id=? AND rotulo=?").bind(pid, rot).first());

describe("login do painel", () => {
  it("instalação exige o código e senha forte; só uma vez", async () => {
    expect((await chamar("POST", "/api/admin/instalar", { setup: "errado", email: "dono@teste.com", nome: "Dono", senha: "SenhaMuitoBoa#2026" })).status).toBe(403);
    expect((await chamar("POST", "/api/admin/instalar", { setup: "codigo-de-instalacao-teste", email: "dono@teste.com", nome: "Dono", senha: "123" })).status).toBe(400);
    expect((await chamar("POST", "/api/admin/instalar", { setup: "codigo-de-instalacao-teste", email: "dono@teste.com", nome: "Dono", senha: "SenhaMuitoBoa#2026" })).status).toBe(200);
    expect((await chamar("POST", "/api/admin/instalar", { setup: "codigo-de-instalacao-teste", email: "outro@teste.com", nome: "X", senha: "SenhaMuitoBoa#2026" })).status).toBe(409);
  });
  it("sem login: 401; senha errada 5x: bloqueia", async () => {
    expect((await chamar("GET", "/api/admin/eu")).status).toBe(401);
    for (let i = 0; i < 5; i++) expect((await chamar("POST", "/api/admin/entrar", { email: "dono@teste.com", senha: "errada" }, { "CF-Connecting-IP": "9.9.9.9" })).status).toBe(401);
    expect((await chamar("POST", "/api/admin/entrar", { email: "dono@teste.com", senha: "SenhaMuitoBoa#2026" }, { "CF-Connecting-IP": "9.9.9.9" })).status).toBe(429);
    await env.DB.prepare("DELETE FROM tentativas_login").run();
  });
  it("login certo dá cookie HttpOnly e acesso; origem estranha é barrada", async () => {
    const r = await chamar("POST", "/api/admin/entrar", { email: "Dono@Teste.com", senha: "SenhaMuitoBoa#2026" });
    expect(r.status).toBe(200);
    const sc = r.headers.get("Set-Cookie")!;
    expect(sc).toMatch(/HttpOnly/); expect(sc).toMatch(/SameSite=Strict/);
    cookie = sc.split(";")[0];
    expect((await chamar("GET", "/api/admin/eu")).corpo.email).toBe("dono@teste.com");
    expect((await chamar("PUT", "/api/admin/cupons", { itens: [] }, { Origin: "https://site-malicioso.com" })).status).toBe(403);
  });
});

describe("pedido", () => {
  it("registra, reserva o estoque e o total é calculado no servidor", async () => {
    const antes = await reservado(comSabor.id, saborOk.l);
    const r = await chamar("POST", "/api/pedido", pedidoBase({ totalCents: 1 /* o servidor ignora valores do navegador */ }));
    expect(r.status).toBe(200);
    expect(r.corpo.situacao).toBe("novo");
    const unit = saborOk.pp ?? saborOk.pr ?? comSabor.pp ?? comSabor.pr;
    expect(r.corpo.totalCents).toBeGreaterThan(unit); // nunca o "1" enviado
    expect((await reservado(comSabor.id, saborOk.l)).reservado).toBe(antes.reservado + 2);
  });
  it("último pote: o segundo pedido é barrado", async () => {
    const um = { name: "A", phone: "81911112222", items: [{ productId: ultimo.id, flavor: saborUltimo.l, qty: 1 }], delivery: "retirada", paymentMethod: "pix" };
    expect((await chamar("POST", "/api/pedido", um)).status).toBe(200);
    const dois = await chamar("POST", "/api/pedido", { ...um, phone: "81933334444" });
    expect([400, 409]).toContain(dois.status);
    expect(dois.corpo.erro).toMatch(/esgotou|último/);
  });
  it("dados inválidos são recusados com mensagem clara", async () => {
    expect((await chamar("POST", "/api/pedido", pedidoBase({ phone: "123" }))).corpo.erro).toMatch(/WhatsApp/);
    expect((await chamar("POST", "/api/pedido", pedidoBase({ items: [{ productId: comSabor.id, flavor: saborOk.l, qty: -1 }] }))).corpo.erro).toMatch(/Quantidade/);
    expect((await chamar("POST", "/api/pedido", pedidoBase({ items: [{ productId: 999999, qty: 1 }] }))).corpo.erro).toMatch(/não está mais disponível/);
  });
});

describe("situação do pedido", () => {
  it("só transições permitidas; separar baixa o estoque; postado exige rastreio; cancelar devolve reserva", async () => {
    const r = await chamar("POST", "/api/pedido", pedidoBase({ phone: "81955556666" }));
    const id = r.corpo.id;
    const a = await reservado(comSabor.id, saborOk.l);
    expect((await chamar("POST", `/api/admin/pedidos/${id}/situacao`, { para: "entregue" })).status).toBe(409);
    expect((await chamar("POST", `/api/admin/pedidos/${id}/situacao`, { para: "separando" })).status).toBe(200);
    const b = await reservado(comSabor.id, saborOk.l);
    expect(b.estoque).toBe(a.estoque - 2); expect(b.reservado).toBe(a.reservado - 2);
    expect((await chamar("POST", `/api/admin/pedidos/${id}/situacao`, { para: "postado" })).corpo.erro).toMatch(/rastreio/);
    const pp = await chamar("POST", `/api/admin/pedidos/${id}/situacao`, { para: "postado", rastreio: "AA123BR" });
    expect(pp.status, JSON.stringify(pp.corpo)).toBe(200);
    const r2 = await chamar("POST", "/api/pedido", pedidoBase({ phone: "81955557777" }));
    const c = await reservado(comSabor.id, saborOk.l);
    expect((await chamar("POST", `/api/admin/pedidos/${r2.corpo.id}/situacao`, { para: "cancelado" })).status).toBe(200);
    expect((await reservado(comSabor.id, saborOk.l)).reservado).toBe(c.reservado - 2);
    const det = await chamar("GET", `/api/admin/pedidos/${id}`);
    expect(det.corpo.eventos.map((e: any) => e.para)).toEqual(["novo", "separando", "postado"]);
  });
  it("cancelar depois de separado devolve o estoque uma vez só, mesmo com dois toques; com o cliente, espera", async () => {
    const sit = (id: string, para: string) => chamar("POST", `/api/admin/pedidos/${id}/situacao`, { para });
    const antes = await reservado(comSabor.id, saborOk.l);
    const a = (await chamar("POST", "/api/pedido", pedidoBase({ phone: "81955558811" }))).corpo.id;
    expect((await sit(a, "separando")).status).toBe(200); expect((await reservado(comSabor.id, saborOk.l)).estoque).toBe(antes.estoque - 2);
    await Promise.all([sit(a, "cancelado"), sit(a, "cancelado")]); await sit(a, "cancelado");
    expect(await reservado(comSabor.id, saborOk.l)).toEqual(antes);
    await env.DB.prepare("UPDATE pedidos SET teste=1 WHERE id=?").bind(a).run(); // já devolveu: sai na exclusão em lote
    expect((await chamar("POST", "/api/admin/pedidos/apagar-testes", { ids: [a] })).corpo).toEqual({ apagados: [a], ficaram: [] });
    const b = (await chamar("POST", "/api/pedido", pedidoBase({ phone: "81955558812" }))).corpo.id; await sit(b, "separando"); await sit(b, "saiu_entrega");
    await mudarSituacao(env, b, "cancelado", "loja", { devolucao: true, foraDaLoja: true });
    expect((await reservado(comSabor.id, saborOk.l)).estoque).toBe(antes.estoque - 2);
  });
});

describe("pagamento online (Asaas sandbox simulado)", () => {
  it("abre checkout no sandbox, webhook confere a senha, paga uma vez só", async () => {
    const r = await chamar("POST", "/api/pedido", pedidoBase({ phone: "81977778888", online: true, paymentMethod: "cartao", couponCode: "PRIMEIRA10" }));
    expect(r.status, JSON.stringify(r.corpo)).toBe(200);
    expect(r.corpo.situacao).toBe("aguardando_pagamento");
    expect(r.corpo.checkoutUrl).toMatch(/sandbox/);
    const enviado = asaasChamadas.at(-1);
    expect(enviado.items[0].value).toBe(r.corpo.totalCents / 100);
    const chk = "chk_" + asaasChamadas.length;
    const ev = { id: "evt_1", event: "CHECKOUT_PAID", checkout: { id: chk } };
    expect((await chamar("POST", "/api/asaas/webhook", ev, { "asaas-access-token": "errada" })).status).toBe(401);
    expect((await chamar("POST", "/api/asaas/webhook", ev, { "asaas-access-token": "senha-webhook-real" })).corpo.resultado).toBe("pago");
    expect((await chamar("POST", "/api/asaas/webhook", ev, { "asaas-access-token": "senha-webhook-real" })).corpo.repetido).toBe(true);
    expect((await chamar("GET", `/api/pedido/${r.corpo.id}`)).status).toBe(404); // sem o código do link: não mostra
    expect((await chamar("GET", `/api/pedido/${r.corpo.id}?c=${new URL(r.corpo.acompanharUrl).searchParams.get("c")}`)).corpo.pagamento).toBe("pago");
    // cupom de primeira compra não vale mais para esse telefone
    const de_novo = await chamar("POST", "/api/pedido", pedidoBase({ phone: "81977778888", couponCode: "PRIMEIRA10" }));
    expect(de_novo.corpo.erro).toMatch(/primeira compra/);
    // o mesmo WhatsApp escrito com 55 na frente também não pega o cupom de novo (últimos 8 números, 29/12)
    const com55 = await chamar("POST", "/api/pedido", pedidoBase({ phone: "5581977778888", couponCode: "PRIMEIRA10" }));
    expect(com55.corpo.erro).toMatch(/primeira compra/);
  });
  it("pagamento não feito no prazo expira e devolve o estoque", async () => {
    const r = await chamar("POST", "/api/pedido", pedidoBase({ phone: "81966665555", online: true, paymentMethod: "cartao" }));
    const a = await reservado(comSabor.id, saborOk.l);
    await env.DB.prepare("UPDATE pedidos SET reserva_expira_em='2000-01-01T00:00:00Z' WHERE id=?").bind(r.corpo.id).run();
    expect(await expirarReservas(env)).toBeGreaterThanOrEqual(1);
    expect((await reservado(comSabor.id, saborOk.l)).reservado).toBe(a.reservado - 2);
    expect((await chamar("GET", `/api/pedido/${r.corpo.id}?c=${new URL(r.corpo.acompanharUrl).searchParams.get("c")}`)).corpo.situacao).toBe("expirado");
  });
});

describe("empresa do pagamento online (26/12)", () => {
  it("o painel lê e muda; empresa fora da lista é barrada; fica no histórico", async () => {
    const g = (await chamar("GET", "/api/admin/ajustes/empresas-pagamento")).corpo;
    expect(g).toMatchObject({ pix: "infinitepay", aviso: true, zap: true, opcoes: ["infinitepay", "asaas", "mercadopago"], padrao: { pix: "infinitepay", cartao: "infinitepay" } }); // 28/12: tudo pela InfinitePay
    expect((await chamar("PUT", "/api/admin/ajustes/empresas-pagamento", { cartao: "mercadopago" })).status).toBe(400);
    expect((await chamar("PUT", "/api/admin/ajustes/empresas-pagamento", { pix: "asaas", cartao: "asaas" })).corpo).toMatchObject({ ok: true, pix: "asaas", cartao: "asaas", aviso: true });
    // aviso antes do botão (28/12): o painel desliga; a loja lê sem login
    expect((await chamar("PUT", "/api/admin/ajustes/empresas-pagamento", { aviso: false })).corpo).toMatchObject({ ok: true, pix: "asaas", cartao: "asaas", aviso: false });
    const pub = await worker.fetch(new Request("https://srv/api/pagamento/empresas"), env);
    expect(await pub.json()).toEqual({ pix: "asaas", cartao: "asaas", aviso: false, zap: true });
    // 28/12: "Prefiro finalizar pelo WhatsApp" embaixo do Pagar, ligado sem a chave; o painel desliga
    expect((await chamar("PUT", "/api/admin/ajustes/empresas-pagamento", { zap: false })).corpo).toMatchObject({ ok: true, aviso: false, zap: false });
    await chamar("PUT", "/api/admin/ajustes/empresas-pagamento", { zap: true });
    await chamar("PUT", "/api/admin/ajustes/empresas-pagamento", { aviso: true });
    // sem a chave da InfinitePay neste teste: não deixa escolher (todo pedido daria erro)
    expect(g.prontas).toEqual({ infinitepay: false, asaas: true, mercadopago: false });
    const r = await chamar("PUT", "/api/admin/ajustes/empresas-pagamento", { pix: "infinitepay" });
    expect(r.status).toBe(400); expect(r.corpo.erro).toMatch(/InfinitePay ainda não está configurad/);
    await env.KV.put("ajuste:empresasPagamento", JSON.stringify({ pix: "infinitepay", cartao: "asaas" }));
    expect((await chamar("GET", "/api/admin/auditoria")).corpo.itens.some((x: any) => x.chave === "empresasPagamento")).toBe(true);
  });
});

describe("funil do pagamento online (28/12)", () => {
  it("conta quem chegou ao pagamento (só etapa conhecida), quem abriu e quem pagou; teste fica fora", async () => {
    const antes = (await chamar("GET", "/api/admin/funil-pagamento")).corpo;
    const enviar = (etapa: string) => worker.fetch(new Request("https://srv/api/funil", { method: "POST", headers: { "Content-Type": "application/json", Origin: "https://drgiga.github.io" }, body: JSON.stringify({ etapa }) }), env);
    await enviar("pagamento"); await enviar("pagamento"); await enviar("outra"); await enviar("whatsapp");
    const o = await chamar("POST", "/api/pedido", pedidoBase({ phone: "81933339999", online: true, paymentMethod: "cartao" }));
    expect(o.status, JSON.stringify(o.corpo)).toBe(200);
    await env.DB.prepare("UPDATE pedidos SET pagamento_status='pago' WHERE id=?").bind(o.corpo.id).run();
    const f = (await chamar("GET", "/api/admin/funil-pagamento")).corpo;
    for (const k of ["semana", "mes"]) {
      expect(f[k].chegaram - antes[k].chegaram).toBe(2);
      expect(f[k].abriram - antes[k].abriram).toBe(1);
      expect(f[k].pagaram - antes[k].pagaram).toBe(1);
      expect(f[k].whatsapp - antes[k].whatsapp).toBe(1); // "Prefiro finalizar pelo WhatsApp" conta à parte
    }
    expect((await worker.fetch(new Request("https://srv/api/admin/funil-pagamento"), env)).status).toBe(401);
    // no máximo 20 por hora por rede (as duas contagens juntas)
    for (let i = 0; i < 25; i++) await enviar("pagamento");
    const g = (await chamar("GET", "/api/admin/funil-pagamento")).corpo;
    expect(g.semana.chegaram - antes.semana.chegaram + g.semana.whatsapp - antes.semana.whatsapp).toBe(20);
    await env.DB.prepare("UPDATE pedidos SET pagamento_status='pendente' WHERE id=?").bind(o.corpo.id).run();
  });
});

describe("limites do pedido online (25/12)", () => {
  it("padrão 30/6/3; o painel muda; fora da faixa é barrado; o limite novo vale no próximo pedido", async () => {
    expect((await chamar("GET", "/api/admin/ajustes/limites-pedido")).corpo).toMatchObject({ ipHora: 30, telefoneHora: 6, telefoneAbertos: 3 });
    expect((await chamar("PUT", "/api/admin/ajustes/limites-pedido", { telefoneAbertos: 0 })).status).toBe(400);
    expect((await chamar("PUT", "/api/admin/ajustes/limites-pedido", { ipHora: 2.5 })).status).toBe(400);
    expect((await chamar("PUT", "/api/admin/ajustes/limites-pedido", { telefoneAbertos: 1 })).corpo).toMatchObject({ ok: true, ipHora: 30, telefoneHora: 6, telefoneAbertos: 1 });
    const um = await chamar("POST", "/api/pedido", pedidoBase({ phone: "81933332222", online: true, paymentMethod: "cartao" }));
    expect(um.status, JSON.stringify(um.corpo)).toBe(200);
    const dois = await chamar("POST", "/api/pedido", pedidoBase({ phone: "81933332222", online: true, paymentMethod: "cartao" }));
    expect(dois.status).toBe(429);
    expect((await chamar("PUT", "/api/admin/ajustes/limites-pedido", { ipHora: 30, telefoneHora: 6, telefoneAbertos: 3 })).status).toBe(200);
    expect((await chamar("GET", "/api/admin/auditoria")).corpo.itens.some((x: any) => x.chave === "limitesPedido")).toBe(true);
  });
});

describe("configurações do painel", () => {
  it("cupom inválido é recusado; válido grava e fica no histórico", async () => {
    expect((await chamar("PUT", "/api/admin/cupons", { itens: [{ codigo: "com espaco", tipo: "percent", valor: 10 }] })).status).toBe(400);
    expect((await chamar("PUT", "/api/admin/cupons", { itens: [{ codigo: "A1B", tipo: "fixed", valor: 5000, min: 3000 }] })).corpo.erro).toMatch(/menor que o pedido mínimo/);
    const ok = [{ codigo: "primeira10", tipo: "percent", valor: 10, primeira: true }, { codigo: "VOLTA15", tipo: "percent", valor: 15, limite: 100 }];
    expect((await chamar("PUT", "/api/admin/cupons", { itens: ok })).status).toBe(200);
    expect((await chamar("GET", "/api/admin/cupons")).corpo.itens.map((c: any) => c.codigo)).toEqual(["PRIMEIRA10", "VOLTA15"]);
    expect((await chamar("GET", "/api/admin/auditoria")).corpo.itens.some((x: any) => x.entidade === "config" && x.chave === "cupons")).toBe(true);
  });
  it("cupom: somaComPix só fica gravado quando é não; campos extras (parceiro) são preservados", async () => {
    const it0 = { tipo: "percent", valor: 10 };
    expect((await chamar("PUT", "/api/admin/cupons", { itens: [{ codigo: "AAA", ...it0, somaComPix: "nao" }] })).status).toBe(400);
    const itens = [{ codigo: "AAA", ...it0, somaComPix: false, parceiro: "samuel-nutri" }, { codigo: "BBB", ...it0, somaComPix: true }, { codigo: "CCC", ...it0 }];
    expect((await chamar("PUT", "/api/admin/cupons", { itens })).status).toBe(200);
    const g = (await chamar("GET", "/api/admin/cupons")).corpo.itens;
    expect(g[0]).toMatchObject({ somaComPix: false, parceiro: "samuel-nutri" });
    expect("somaComPix" in g[1] || "somaComPix" in g[2]).toBe(false);
  });
  it("produto: promoção acima do preço é barrada; ocultar grava", async () => {
    expect((await chamar("PATCH", `/api/admin/produtos/${comSabor.id}`, { preco_promo: comSabor.pr + 1 })).status).toBe(400);
    expect((await chamar("PATCH", `/api/admin/produtos/${comSabor.id}`, { regras: { min: 3, max: 1 } })).corpo.erro).toMatch(/mínimo/);
    expect((await chamar("PATCH", `/api/admin/produtos/${comSabor.id}`, { ativo: false })).status).toBe(200);
    expect((await chamar("POST", "/api/pedido", pedidoBase({ phone: "81944443333" }))).corpo.erro).toMatch(/não está mais disponível/);
  });
  it("frete: faixas fora de ordem são barradas", async () => {
    const f = { ...dados.config.frete, faixasKm: [{ ateKm: 10, taxaCentavos: 500 }, { ateKm: 5, taxaCentavos: 1000 }] };
    expect((await chamar("PUT", "/api/admin/config/frete", f)).status).toBe(400);
  });
});

describe("prazo da reserva do pedido pelo WhatsApp", () => {
  it("padrão 24 h; o painel muda; valor inválido é barrado; vale para o próximo pedido", async () => {
    expect((await chamar("GET", "/api/admin/ajustes/reserva")).corpo.horas).toBe(24);
    expect((await chamar("PUT", "/api/admin/ajustes/reserva", { horas: 0 })).status).toBe(400);
    expect((await chamar("PUT", "/api/admin/ajustes/reserva", { horas: 2.5 })).status).toBe(400);
    expect((await chamar("PUT", "/api/admin/ajustes/reserva", { horas: 48 })).corpo.horas).toBe(48);
    await env.DB.prepare("UPDATE produtos SET ativo=1").run();
    const r = await chamar("POST", "/api/pedido", pedidoBase({ phone: "81922221111" }));
    const p = await env.DB.prepare("SELECT criado_em, reserva_expira_em FROM pedidos WHERE id=?").bind(r.corpo.id).first<any>();
    const horas = (Date.parse(p.reserva_expira_em) - Date.parse(p.criado_em)) / 3600_000;
    expect(Math.round(horas)).toBe(48);
    await chamar("PUT", "/api/admin/ajustes/reserva", { horas: 24 });
  });
});
