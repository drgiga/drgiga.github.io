// Dinheiro (Fernando, 26/12): só na retirada quando há pagamento pelo site, com escolha no painel, e pedido direto para o painel sem WhatsApp.
// Servidor de verdade no banco local, loja (app.js da raiz) e painel no navegador. Rode antes: ./montar-painel.sh
import { describe, it, expect, beforeAll, afterAll, vi } from "vitest";
import { createRequire } from "node:module";
import { readFileSync, existsSync, statSync } from "node:fs";
import { resolve, join } from "node:path";
import { ambiente } from "./ambiente";
import worker from "../src/index";
import { importar } from "../src/catalogo";
import { dinheiroOnde } from "../src/preco";
import { expirarReservas, mudarSituacao } from "../src/pedidos";
import { validarPagamento } from "../src/validar";
import { apurarClube, PADRAO, saldoDe, salvarRegras } from "../src/clube";

let pw: any = null; try { pw = createRequire(import.meta.url)("playwright"); } catch { /* sem navegador nesta máquina */ }
const SITE = resolve(__dirname, "../../.."), PUB = resolve(__dirname, "../publico"), LOJA = "https://drgigasuplementos.com.br", FOTO = process.env.FOTO;
const TIPOS: Record<string, string> = { html: "text/html", js: "text/javascript", css: "text/css", json: "application/json", webp: "image/webp", png: "image/png", svg: "image/svg+xml", jpg: "image/jpeg" };
const DADOS = JSON.parse(readFileSync(resolve(__dirname, "./amostra/dados.json"), "utf8")), copia = () => JSON.parse(JSON.stringify(DADOS));
const prod = DADOS.produtos.find((p: any) => p.sku === "BYO025");
let env: any, fim: any, nav: any, ref = 700000;
beforeAll(async () => { ({ env, fim } = await ambiente()); await importar(env, DADOS, "teste"); if (pw) nav = await pw.chromium.launch(); }, 60_000);
afterAll(async () => { vi.unstubAllGlobals(); await nav?.close(); await fim?.(); });

const online = (on: boolean) => { env.PAGAMENTO_ONLINE = on ? "ligado" : "desligado"; env.INFINITEPAY_API_KEY = on ? "chave-de-teste" : undefined; env.INFINITEPAY_HANDLE = on ? "loja" : undefined; };
const escolha = async (x: any) => env.DB.prepare("UPDATE config SET valor=? WHERE chave='pagamento'").bind(JSON.stringify({ ...DADOS.config.pagamento, ...x })).run();
const mandar = async (x: any = {}) => {
  const r = await worker.fetch(new Request("https://srv/api/pedido/site", { method: "POST", headers: { "CF-Connecting-IP": "ip" + ref }, body: JSON.stringify({ ref: String(++ref), name: "Ana Dinheiro", phone: "8197" + String(ref).padStart(7, "0"), delivery: "retirada", paymentMethod: "dinheiro",
    items: [{ productId: prod.id, qty: 1, unitCents: 1000, name: "x" }], subtotalCents: 1000, discountCents: 0, pixDiscountCents: 50, shippingFeeCents: 0, totalCents: 950, ...x }) }), env);
  return { status: r.status, j: (await r.json()) as any };
};
const linha = (id: string) => env.DB.prepare("SELECT * FROM pedidos WHERE id=?").bind(id).first();
const quantos = async () => (await env.DB.prepare("SELECT COUNT(*) n FROM pedidos").first()).n;

describe("dinheiro: regra e servidor", () => {
  it("sem escolha gravada, na entrega só enquanto não há pagamento pelo site; a escolha do painel vale mais", () => {
    const m = { pix: true, cartao: true, dinheiro: true };
    expect(dinheiroOnde({ metodosAceitos: m }, false)).toEqual({ entrega: true, retirada: true });
    expect(dinheiroOnde({ metodosAceitos: m }, true)).toEqual({ entrega: false, retirada: true });
    expect(dinheiroOnde({ metodosAceitos: m, dinheiroEntrega: true, dinheiroRetirada: false }, true)).toEqual({ entrega: true, retirada: false });
    expect(dinheiroOnde({ metodosAceitos: { dinheiro: true } }, true)).toEqual({ entrega: true, retirada: true }); // loja que só aceita dinheiro não fica sem entrega
    expect(dinheiroOnde({ metodosAceitos: { ...m, dinheiro: false }, dinheiroEntrega: true }, false)).toEqual({ entrega: false, retirada: false });
    const c = DADOS.config.pagamento.condicoes;
    expect(() => validarPagamento({ metodosAceitos: { dinheiro: true }, condicoes: c, dinheiroEntrega: false })).toThrow(/entrega e na retirada/);
    expect(() => validarPagamento({ metodosAceitos: m, condicoes: c, dinheiroEntrega: "sim" })).toThrow();
  });
  it("pedido direto fica marcado, com troco e aviso para chamar o cliente; repetir não duplica; pelo WhatsApp segue igual", async () => {
    const a = await mandar({ direct: true, changeForCents: 5000, notes: "Passo às 18h" }); expect(a.status).toBe(200);
    const p = await linha(a.j.id); expect(p).toMatchObject({ direto: 1, situacao: "novo", observacao: "Passo às 18h", troco_para: 5000 }); expect(p.aviso).toMatch(/^Chame o cliente: /);
    expect((await env.DB.prepare("SELECT nota FROM pedido_eventos WHERE pedido_id=?").bind(a.j.id).first()).nota).toMatch(/direto para o painel/);
    const mesmo = { ref: p.ref_site, phone: "8197" + String(ref).padStart(7, "0") };
    expect((await mandar(mesmo)).j).toMatchObject({ id: a.j.id, repetido: true });
    const w = await linha((await mandar({ changeForCents: 0 })).j.id); expect(w).toMatchObject({ direto: 0, observacao: null, troco_para: 0 }); expect(w.aviso ?? "").not.toMatch(/Chame o cliente/);
    expect((await linha((await mandar({ direct: true, unconfirmed: true, delivery: "entrega", freightToConfirm: true })).j.id)).aviso).toMatch(/^Confirme com o cliente: .*\nCombine o frete: /);
    expect((await linha((await mandar({ direct: true, paymentMethod: "pix" })).j.id)).direto).toBe(0); // só dinheiro vai direto
  });
  it("a migração 0047 ficou para a subida seguinte: o direto é recusado (a loja oferece o WhatsApp) e o resto entra, também refeito e repetido", async () => {
    const a = await ambiente(), antes = env; try {
      env = a.env; await importar(env, DADOS, "teste"); await env.DB.prepare("DROP INDEX idx_pedidos_substitui").run(); for (const c of ["direto", "substitui"]) await env.DB.prepare(`ALTER TABLE pedidos DROP COLUMN ${c}`).run();
      const tel = "81955550099"; expect((await mandar({ direct: true, phone: tel })).status).toBe(503); expect(await quantos()).toBe(0);
      const troca = { paymentMethod: "pix", phone: tel, substitui: [{ ref: String(ref), phone: tel }] }, r = await mandar({ ...troca, ref: "555001" }); expect(r.status, JSON.stringify(r.j)).toBe(200);
      expect((await mandar({ ...troca, ref: "555001" })).j).toMatchObject({ id: r.j.id, repetido: true }); expect((await mandar({ ref: "555001", phone: tel, direct: true, unconfirmed: true })).j).toMatchObject({ id: r.j.id, repetido: true }); expect(await quantos()).toBe(1);
    } finally { env = antes; await a.fim(); }
  }, 30_000);
  it("onde a loja não recebe em dinheiro, o direto é recusado; o que já foi pelo WhatsApp entra com aviso", async () => {
    try {
      online(true); expect((await mandar({ direct: true, delivery: "entrega" })).status).toBe(400); expect((await mandar({ direct: true })).status).toBe(200);
      const z = await mandar({ delivery: "entrega" }); expect(z.status).toBe(200); expect((await linha(z.j.id)).aviso).toMatch(/não recebe em dinheiro na entrega/);
      await escolha({ dinheiroEntrega: true }); expect((await mandar({ direct: true, delivery: "entrega" })).status).toBe(200);
      online(false); await escolha({ dinheiroRetirada: false }); expect((await mandar({ direct: true })).status).toBe(400);
    } finally { online(false); await escolha({}); }
  });
  it("a compra refeita de outro jeito substitui o pedido em dinheiro: cancela o que chegou e não deixa entrar o atrasado", async () => {
    const tel = "81955550001", a = await mandar({ direct: true, phone: tel }), refA = String(ref), x = [{ ref: refA, phone: tel }];
    const b = await mandar({ paymentMethod: "pix", phone: tel, substitui: x }); expect(b.j.id).not.toBe(a.j.id);
    expect((await linha(a.j.id)).situacao).toBe("cancelado"); expect(await linha(b.j.id)).toMatchObject({ situacao: "novo", direto: 0, pagamento_forma: "pix" });
    const n = await quantos(), c = await mandar({ phone: tel, substitui: [{ ref: "123456", phone: tel }] }); expect((await mandar({ direct: true, ref: "123456", phone: tel })).j).toMatchObject({ id: c.j.id, repetido: true }); expect(await quantos()).toBe(n + 1);
    // a loja já começou a separar: não cancela, avisa
    const d = await mandar({ direct: true, phone: tel }), refD = String(ref); await env.DB.prepare("UPDATE pedidos SET situacao='separando' WHERE id=?").bind(d.j.id).run();
    const e = await mandar({ phone: tel, substitui: [{ ref: refD, phone: tel }] }); expect((await linha(d.j.id)).situacao).toBe("separando"); expect((await linha(e.j.id)).aviso).toMatch(new RegExp(`Confira se é a mesma compra: o pedido nº ${d.j.numero}`));
    // telefone errado ou pedido que foi pelo WhatsApp: não mexe
    const f = await mandar({ phone: tel }), refF = String(ref); await mandar({ substitui: [{ ref: refF, phone: tel }] }); expect((await linha(f.j.id)).situacao).toBe("novo");
    const g = await mandar({ direct: true, phone: "81955550002" }), refG = String(ref); await mandar({ substitui: [{ ref: refG, phone: tel }] }); expect((await linha(g.j.id)).situacao).toBe("novo");
    // gravou, mas a tela desistiu de esperar: o recado muda
    await mandar({ direct: true, unconfirmed: true, ref: refG, phone: "81955550002" }); expect((await linha(g.j.id)).aviso).toMatch(/^Confirme com o cliente: /);
  });
  describe("trocou o dinheiro pelo pagamento no site: o antigo só sai quando o novo está garantido", () => {
    let abre = true, est: any; const real = globalThis.fetch;
    beforeAll(async () => {
      est = (await env.DB.prepare("SELECT estoque FROM produtos WHERE id=?").bind(prod.id).first()).estoque; await env.DB.prepare("UPDATE produtos SET estoque=50 WHERE id=?").bind(prod.id).run(); online(true);
      vi.stubGlobal("fetch", async (u: any, i: any) => (String(u).includes("api.checkout.infinitepay.io/links") ? (abre ? new Response(JSON.stringify({ url: "https://checkout.infinitepay.io/loja/p" })) : new Response("{}", { status: 500 })) : real(u, i)));
    });
    afterAll(async () => { vi.unstubAllGlobals(); online(false); await env.DB.prepare("UPDATE produtos SET estoque=?, reservado=0 WHERE id=?").bind(est, prod.id).run(); });
    const pagar = async (tel: string, refAntigo: string, x: any = {}) => {
      const r = await worker.fetch(new Request("https://srv/api/pedido", { method: "POST", headers: { "Content-Type": "application/json", "CF-Connecting-IP": "pg" + ++ref, "Idempotency-Key": "troca-" + ref }, body: JSON.stringify({ online: true, name: "Ana Dinheiro", phone: tel, delivery: "retirada", paymentMethod: "pix",
        items: [{ productId: prod.id, qty: 1 }], substitui: [{ ref: refAntigo, phone: tel }], ...x }) }), env);
      return { status: r.status, j: (await r.json()) as any };
    };
    const abertos = async (tel: string) => (await env.DB.prepare("SELECT p.id FROM pedidos p JOIN clientes c ON c.id=p.cliente_id WHERE c.telefone=? AND p.situacao NOT IN ('cancelado','expirado') ORDER BY p.numero").bind(tel).all()).results.map((x: any) => x.id);

    it("o dinheiro tinha chegado e o pagamento não abre: continua valendo, com aviso; na segunda tentativa, sai", async () => {
      const tel = "81944440001", a = await mandar({ direct: true, phone: tel }), refA = String(ref);
      abre = false; expect((await pagar(tel, refA)).status).toBe(502); expect((await pagar(tel, refA)).status).toBe(502); expect(await abertos(tel)).toEqual([a.j.id]);
      const l = await linha(a.j.id); expect(l.situacao).toBe("novo"); expect(l.aviso.match(/tentou pagar pelo site e não conseguiu/g)).toHaveLength(1);
      abre = true; const b = await pagar(tel, refA); expect(b.status).toBe(200); expect(await abertos(tel)).toEqual([b.j.id]);
    });
    it("o dinheiro ainda não tinha chegado e o pagamento não abre: quando o aparelho reenvia, ele entra", async () => {
      const tel = "81944440002"; abre = false; expect((await pagar(tel, "654321")).status).toBe(502); expect(await abertos(tel)).toEqual([]);
      const a = await mandar({ direct: true, unconfirmed: true, ref: "654321", phone: tel }); expect(a.j.repetido).toBeUndefined(); expect(await abertos(tel)).toEqual([a.j.id]);
      // já quando o pagamento abre, o atrasado não entra
      abre = true; const b = await pagar("81944440003", "654322"); expect((await mandar({ direct: true, ref: "654322", phone: "81944440003" })).j).toMatchObject({ id: b.j.id, repetido: true });
    });
    it("o servidor recusa o pedido novo: o dinheiro continua valendo", async () => {
      const tel = "81944440004", a = await mandar({ direct: true, phone: tel }); abre = true;
      expect((await pagar(tel, String(ref), { name: "" })).status).toBe(400); expect(await abertos(tel)).toEqual([a.j.id]); expect((await linha(a.j.id)).aviso).toMatch(/tentou pagar pelo site/);
    });
    it("com crédito do clube: o mesmo crédito vale no pedido novo, volta ao antigo se o pagamento não abre e nunca é gasto nem devolvido duas vezes", async () => {
      const tel = "81944440005", t = new Date(Date.now() - 1000).toISOString(), token = "t".repeat(43); await salvarRegras(env, { ...PADRAO, modo: "ligado" }, "teste");
      try {
        const m = (await env.DB.prepare("INSERT INTO clube_membros (nome, telefone, cpf, token, codigo, estado, aceite_em, criado_em) VALUES ('Ana',?,'52998224725',?,'ABCDEF7','ativo',?,?) RETURNING id").bind(tel, token, t, t).first()).id;
        await env.DB.prepare("INSERT INTO clube_lancamentos (membro_id, tipo, pontos, ref, em, libera_em, por) VALUES (?,'ajuste',250,'a',?,?,'teste')").bind(m, t, t).run();
        const clube = { token, credito: PADRAO.valor }, saldo = () => saldoDe(env, m), usou = async (id: string) => (await env.DB.prepare("SELECT usou FROM clube_pedidos WHERE pedido_id=?").bind(id).first()).usou;
        const itens = { items: [{ productId: prod.id, qty: 1, unitCents: 30_000, name: "x" }], subtotalCents: 30_000, pixDiscountCents: 0, totalCents: 30_000 - PADRAO.valor };
        const a = await mandar({ direct: true, phone: tel, clube, ...itens }), refA = String(ref); expect(await usou(a.j.id)).toBe(PADRAO.meta); expect(await saldo()).toBe(250 - PADRAO.meta);
        abre = false; expect((await pagar(tel, refA, { clube })).status).toBe(502); expect(await abertos(tel)).toEqual([a.j.id]); expect(await usou(a.j.id)).toBe(PADRAO.meta); expect(await saldo()).toBe(250 - PADRAO.meta);
        expect((await pagar(tel, refA, { clube, items: [{ productId: 99999999, qty: 1 }] })).status).toBeGreaterThanOrEqual(400); expect(await saldo()).toBe(250 - PADRAO.meta);
        await apurarClube(env); expect(await saldo()).toBe(250 - PADRAO.meta);
        abre = true; const b = await pagar(tel, refA, { clube }); expect(b.status, JSON.stringify(b.j)).toBe(200); expect(b.j.creditoClubeCents).toBe(PADRAO.valor); expect(await abertos(tel)).toEqual([b.j.id]);
        expect(await saldo()).toBe(250 - PADRAO.meta); await apurarClube(env); await apurarClube(env); expect(await saldo()).toBe(250 - PADRAO.meta);
        // pelo WhatsApp, a mesma coisa
        const c = await mandar({ direct: true, phone: tel, ...itens }), refC = String(ref), d = await mandar({ phone: tel, paymentMethod: "pix", ...itens, substitui: [{ ref: refC, phone: tel }] }); expect(await abertos(tel)).toEqual([b.j.id, d.j.id]); expect((await linha(c.j.id)).situacao).toBe("cancelado");
      } finally { await salvarRegras(env, { ...PADRAO, modo: "desligado" }, "teste"); }
    });
    it("WhatsApp com o mesmo crédito: passa para o pedido novo, sem aviso de crédito não confirmado", async () => {
      const tel = "81944440006", t = new Date(Date.now() - 1000).toISOString(), token = "w".repeat(43); await salvarRegras(env, { ...PADRAO, modo: "ligado" }, "teste");
      try {
        const m = (await env.DB.prepare("INSERT INTO clube_membros (nome, telefone, cpf, token, codigo, estado, aceite_em, criado_em) VALUES ('Bia',?,'11144477735',?,'ABCDEF8','ativo',?,?) RETURNING id").bind(tel, token, t, t).first()).id;
        await env.DB.prepare("INSERT INTO clube_lancamentos (membro_id, tipo, pontos, ref, em, libera_em, por) VALUES (?,'ajuste',?,'a',?,?,'teste')").bind(m, PADRAO.meta, t, t).run();
        const x = { phone: tel, clube: { token, credito: PADRAO.valor }, items: [{ productId: prod.id, qty: 1, unitCents: 30_000, name: "x" }], subtotalCents: 30_000, pixDiscountCents: 0, totalCents: 30_000 - PADRAO.valor };
        await mandar({ direct: true, ...x }); const refA = String(ref), b = await mandar({ paymentMethod: "pix", ...x, substitui: [{ ref: refA, phone: tel }] });
        expect(await env.DB.prepare("SELECT usou, aviso FROM clube_pedidos WHERE pedido_id=?").bind(b.j.id).first()).toEqual({ usou: PADRAO.meta, aviso: null }); await apurarClube(env); expect(await saldoDe(env, m)).toBe(0); expect(await abertos(tel)).toEqual([b.j.id]);
      } finally { await salvarRegras(env, { ...PADRAO, modo: "desligado" }, "teste"); }
    });
    describe("Pix ou cartão da InfinitePay pago depois de a compra ser refeita (não dá para conferir antes de encerrar)", () => {
      let antes: any; beforeAll(() => { antes = globalThis.fetch; vi.stubGlobal("fetch", async (u: any, i: any) => (String(u).endsWith("/payment_check") ? new Response(JSON.stringify({ success: true, paid: true, paid_amount: 10_000_000, capture_method: "pix" })) : antes(u, i))); }); // o abrir continua valendo
      afterAll(() => { abre = true; vi.stubGlobal("fetch", antes); });
      const ant = (j: any) => ({ id: j.id, c: new URL(j.acompanharUrl).searchParams.get("c")! });
      const caiu = async (id: string) => { const r = await worker.fetch(new Request("https://srv/api/infinitepay/conferir", { method: "POST", body: JSON.stringify({ order_nsu: id, transaction_nsu: "tx-" + id, slug: "s" }) }), env); expect((await r.json() as any).pago).toBe(true); };
      const NAO = (n: number) => new RegExp(`NÃO COBRE sem conferir: o cliente já pagou .* no pedido nº ${n}, da mesma compra`);
      const notas = async (id: string) => (await env.DB.prepare("SELECT nota FROM pedido_eventos WHERE pedido_id=?").bind(id).all()).results.map((x: any) => x.nota).join("\n");

      it("refez em dinheiro, pelo WhatsApp ou de novo pelo site: os dois pedidos avisam a loja, uma vez só", async () => {
        for (const [i, refaz] of [(p: string, a: any) => mandar({ direct: true, phone: p, anterior: a }), (p: string, a: any) => mandar({ paymentMethod: "pix", phone: p, anterior: a }), (p: string, a: any) => pagar(p, "", { substitui: undefined, anterior: a })].entries()) for (const forma of ["pix", "cartao"]) {
          const tel = (forma === "pix" ? "8194555000" : "8194555010") + i, a = await pagar(tel, "", { substitui: undefined, paymentMethod: forma }), b = await refaz(tel, ant(a.j)); expect(b.status, JSON.stringify(b.j)).toBe(200);
          expect(await linha(b.j.id)).toMatchObject({ substitui: a.j.id }); expect((await linha(b.j.id)).aviso ?? "").not.toMatch(/NÃO COBRE/); expect(await notas(b.j.id)).toMatch(new RegExp(`Refaz a compra do pedido nº ${a.j.numero} \\(${forma === "pix" ? "Pix" : "cartão"}`));
          await caiu(a.j.id); await caiu(a.j.id); const nb = (await linha(b.j.id)), na = await linha(a.j.id);
          expect(nb.aviso).toMatch(NAO(a.j.numero)); expect(nb.aviso.match(/NÃO COBRE/g).length).toBe(1); expect(na).toMatchObject({ situacao: "expirado", pagamento_status: "pago" }); expect(na.aviso).toMatch(new RegExp(`refez esta compra no pedido nº ${nb.numero}`));
          expect(await notas(a.j.id)).toMatch(/ATENÇÃO/);
        }
      });
      it("abriu o pagamento, voltou e finalizou pelo WhatsApp ou em dinheiro: o pedido novo já nasce com o aviso, e o cupom de primeira compra não dá alarme falso", async () => {
        for (const [i, x] of [{ paymentMethod: "pix" }, { paymentMethod: "cartao" }, { direct: true }].entries()) {
          const tel = "8194555004" + i, cupom = { couponCode: "PRIMEIRA10", discountCents: 100 }, a = await pagar(tel, "", { substitui: undefined });
          // sem o código do pedido (outro aparelho), o pagamento aberto segue aberto e também não conta como compra
          expect((await linha((await mandar({ ...x, ...cupom, phone: tel })).j.id)).aviso ?? "").not.toMatch(/primeira compra|abriu o pagamento/); await env.DB.prepare("UPDATE pedidos SET situacao='cancelado' WHERE ref_site=?").bind(String(ref)).run();
          const b = await linha((await mandar({ ...x, ...cupom, phone: tel, anterior: ant(a.j) })).j.id);
          expect(b.aviso).toMatch(new RegExp(`Confira antes de cobrar: o cliente abriu o pagamento do pedido nº ${a.j.numero} \\(R\\$ [\\d.,]+\\) no site`)); expect(b.aviso).not.toMatch(/primeira compra/); expect(await abertos(tel)).toEqual([b.id]);
          expect((await linha((await mandar({ ...x, ...cupom, phone: tel })).j.id)).aviso).toMatch(/primeira compra pelo site, e este WhatsApp já comprou/); // outra compra de verdade: avisa
        }
        const tel = "81945550049"; await mandar({ direct: true, phone: tel }); // dinheiro sem resposta, refeito pelo WhatsApp: a mesma compra
        expect((await linha((await mandar({ paymentMethod: "pix", couponCode: "PRIMEIRA10", discountCents: 100, phone: tel, substitui: [{ ref: String(ref), phone: tel }] })).j.id)).aviso ?? "").not.toMatch(/primeira compra/);
      });
      it("o pagamento novo não abre e o cliente faz em dinheiro: o aviso chega ao pedido em dinheiro", async () => {
        const tel = "81945550011", a = await pagar(tel, "", { substitui: undefined }); abre = false; expect((await pagar(tel, "", { substitui: undefined, anterior: ant(a.j) })).status).toBe(502); abre = true;
        const d = await mandar({ direct: true, phone: tel, anterior: ant(a.j) }); expect(await abertos(tel)).toEqual([d.j.id]); await caiu(a.j.id); expect((await linha(d.j.id)).aviso).toMatch(NAO(a.j.numero));
      });
      it("três tentativas: avisa na última, mesmo se o pagamento da primeira caiu antes dela", async () => {
        for (const cedo of [false, true]) {
          const tel = cedo ? "81945550022" : "81945550021", a = await pagar(tel, "", { substitui: undefined }), b = await pagar(tel, "", { substitui: undefined, anterior: ant(a.j) });
          if (cedo) await caiu(a.j.id); const d = await mandar({ direct: true, phone: tel, anterior: ant(b.j) }); if (!cedo) await caiu(a.j.id);
          expect((await linha(d.j.id)).aviso).toMatch(NAO(a.j.numero)); expect((await linha(a.j.id)).aviso).toMatch(new RegExp(`pedido nº ${d.j.numero}\\. Entregue só um`));
        }
      });
      it("o pedido novo foi cancelado: ninguém vai cobrar de novo, então não avisa; código errado não liga", async () => {
        const tel = "81945550031", a = await pagar(tel, "", { substitui: undefined }), d = await mandar({ direct: true, phone: tel, anterior: ant(a.j) }); await mudarSituacao(env, d.j.id, "cancelado", "loja"); await caiu(a.j.id);
        expect((await linha(d.j.id)).aviso).not.toMatch(/NÃO COBRE/); expect((await linha(a.j.id)).aviso ?? "").not.toMatch(/refez/); expect(await notas(a.j.id)).toMatch(/ATENÇÃO/);
        const x = await mandar({ direct: true, phone: tel, anterior: { id: a.j.id, c: "z".repeat(24) } }); expect((await linha(x.j.id)).substitui).toBe(null);
      });
    });
    describe("cartão pelo Asaas aberto e a compra refeita em dinheiro ou pelo WhatsApp", () => {
      let antes: any, st = "", trava = false, cancelados: string[] = [];
      beforeAll(async () => {
        antes = globalThis.fetch; env.ASAAS_ENV = "producao"; env.ASAAS_API_KEY_PRODUCAO = "chave-real"; await env.KV.put("ajuste:empresasPagamento", JSON.stringify({ pix: "infinitepay", cartao: "asaas" }));
        vi.stubGlobal("fetch", async (u: any, i: any) => {
          const t = String(u); if (!t.includes("asaas.com")) return antes(u, i);
          const c = t.match(/checkouts\/(\w+)\/cancel$/); if (c) { cancelados.push(c[1]); return trava ? new Promise<Response>((_, nao) => i.signal?.addEventListener("abort", () => nao(i.signal.reason))) : new Response("{}"); }
          if (t.includes("/payments?")) return new Response(JSON.stringify({ data: st ? [{ id: "pay_1", status: st }] : [] }));
          return new Response(JSON.stringify({ id: "chk" + ++ref, link: "https://asaas.com/c/x" }));
        });
      });
      afterAll(async () => { vi.stubGlobal("fetch", antes); delete env.ASAAS_ENV; delete env.ASAAS_API_KEY_PRODUCAO; await env.KV.delete("ajuste:empresasPagamento"); });
      const abrir = async (tel: string) => { const b = await pagar(tel, "", { paymentMethod: "cartao", substitui: undefined }); expect(b.j.checkoutUrl, JSON.stringify(b.j)).toMatch(/asaas/); return { b, ant: { id: b.j.id, c: new URL(b.j.acompanharUrl).searchParams.get("c")! }, chk: (await linha(b.j.id)).asaas_checkout_id }; };

      it("sem pagamento: encerra o antigo e fecha a página do cartão", async () => {
        for (const [i, x] of [{ direct: true }, { paymentMethod: "pix" }].entries()) {
          const tel = "8194666000" + i, { b, ant, chk } = await abrir(tel); st = ""; const d = await mandar({ ...x, phone: tel, anterior: ant });
          expect((await linha(b.j.id)).situacao).toBe("expirado"); expect(cancelados).toContain(chk); expect(await abertos(tel)).toEqual([d.j.id]); expect((await linha(d.j.id)).aviso ?? "").not.toMatch(/abriu o pagamento/); // a página fechou: não há o que conferir
        }
      });
      it("o Asaas demora para fechar a página: o cliente recebe a confirmação em poucos segundos", async () => {
        const tel = "81946660031", { b, ant } = await abrir(tel), t = Date.now(); st = ""; trava = true;
        try { const d = await mandar({ direct: true, phone: tel, anterior: ant }); expect(d.status).toBe(200); expect(Date.now() - t).toBeLessThan(9000); expect(await abertos(tel)).toEqual([d.j.id]); expect((await linha(b.j.id)).situacao).toBe("expirado"); } finally { trava = false; }
      }, 15_000);
      it("em análise: não encerra nem fecha a página, avisa no pedido novo; aprovado depois, avisa nos dois", async () => {
        for (const [i, x] of [{ direct: true }, { paymentMethod: "pix" }].entries()) {
          const tel = "8194666001" + i, { b, ant, chk } = await abrir(tel); st = "AWAITING_RISK_ANALYSIS"; const d = await mandar({ ...x, phone: tel, anterior: ant });
          expect((await linha(b.j.id)).situacao).toBe("aguardando_pagamento"); expect(cancelados).not.toContain(chk); expect((await linha(d.j.id)).aviso).toMatch(new RegExp(`Confira antes de cobrar: o pedido nº ${b.j.numero}, .*em análise`));
          await mudarSituacao(env, b.j.id, "pago", "asaas", { sistema: true }); expect((await linha(d.j.id)).aviso).toMatch(/^NÃO COBRE sem conferir/); expect((await linha(b.j.id)).aviso).toMatch(/refez esta compra/);
        }
      });
      it("já estava pago no Asaas: não cria o pedido em dinheiro", async () => {
        const tel = "81946660021", { b, ant, chk } = await abrir(tel); st = "CONFIRMED"; expect((await mandar({ direct: true, phone: tel, anterior: ant })).j).toMatchObject({ id: b.j.id, jaPago: true }); expect(await abertos(tel)).toEqual([b.j.id]); expect(cancelados).not.toContain(chk);
      });
    });
    describe("Mercado Pago, sem sair da loja", () => {
      let cartao = "approved", valor = 0; const mpFetch = async (u: any, i: any) => {
        const t = String(u); if (!t.includes("api.mercadopago.com")) return real(u, i);
        if (t.includes("/search")) return new Response(JSON.stringify({ results: [] }));
        const b = JSON.parse(i.body); valor = b.transaction_amount;
        return new Response(JSON.stringify(b.payment_method_id === "pix" ? { id: ++ref, status: "pending", point_of_interaction: { transaction_data: { qr_code: "00020" } } } : { id: ++ref, status: cartao, status_detail: "cc_rejected_insufficient_amount", external_reference: b.external_reference, transaction_amount: valor, currency_id: "BRL", payment_type_id: "credit_card", installments: 1 }));
      };
      beforeAll(async () => { vi.stubGlobal("fetch", mpFetch); env.MERCADOPAGO_ACCESS_TOKEN = "a"; env.MERCADOPAGO_PUBLIC_KEY = "b"; await env.KV.put("ajuste:empresasPagamento", JSON.stringify({ pix: "mercadopago", cartao: "mercadopago" })); });
      afterAll(async () => { delete env.MERCADOPAGO_ACCESS_TOKEN; delete env.MERCADOPAGO_PUBLIC_KEY; await env.KV.delete("ajuste:empresasPagamento"); });
      const codigo = (j: any) => new URL(j.acompanharUrl).searchParams.get("c")!;
      const passar = async (j: any) => { const r = await worker.fetch(new Request("https://srv/api/mercadopago/cartao", { method: "POST", headers: { "CF-Connecting-IP": "x" }, body: JSON.stringify({ id: j.id, c: codigo(j), cartao: { token: "tok-12345678", payment_method_id: "visa", installments: 1 } }) }), env); return (await r.json()) as any; };

      it("Pix: com o QR criado, o pedido em dinheiro sai", async () => {
        const tel = "81943330001"; await mandar({ direct: true, phone: tel }); const b = await pagar(tel, String(ref)); expect(b.j.mp?.forma, JSON.stringify(b.j)).toBe("pix"); expect(await abertos(tel)).toEqual([b.j.id]);
      });
      it("cartão: recusado não tira o pedido em dinheiro; aprovado tira", async () => {
        const tel = "81943330002", a = await mandar({ direct: true, phone: tel }), b = await pagar(tel, String(ref), { paymentMethod: "cartao" }); expect(b.j.mp?.forma, JSON.stringify(b.j)).toBe("cartao"); expect(await abertos(tel)).toEqual([a.j.id, b.j.id]);
        cartao = "rejected"; expect((await passar(b.j)).status).toBe("recusado"); expect(await abertos(tel)).toEqual([a.j.id, b.j.id]);
        cartao = "approved"; expect((await passar(b.j)).status).toBe("aprovado"); expect(await abertos(tel)).toEqual([b.j.id]); expect((await linha(b.j.id)).situacao).toBe("pago");
      });
      it("cartão: o dinheiro que chega atrasado, com os campos abertos, sai quando o cartão é aprovado; depois disso nem entra", async () => {
        const tel = "81943330003", b = await pagar(tel, "765432", { paymentMethod: "cartao" }), a = await mandar({ direct: true, unconfirmed: true, ref: "765432", phone: tel }); expect(await abertos(tel)).toEqual([b.j.id, a.j.id]);
        cartao = "approved"; await passar(b.j); expect(await abertos(tel)).toEqual([b.j.id]);
        const c = await pagar("81943330004", "765433", { paymentMethod: "cartao" }); await passar(c.j); expect((await mandar({ direct: true, ref: "765433", phone: "81943330004" })).j).toMatchObject({ id: c.j.id, repetido: true });
      });
      it("cartão: cliente desiste e o prazo acaba, o pedido em dinheiro continua valendo, com aviso e com o crédito do clube", async () => {
        const tel = "81943330005", t = new Date(Date.now() - 1000).toISOString(), token = "c".repeat(43); await salvarRegras(env, { ...PADRAO, modo: "ligado" }, "teste");
        try {
          const m = (await env.DB.prepare("INSERT INTO clube_membros (nome, telefone, cpf, token, codigo, estado, aceite_em, criado_em) VALUES ('Caio',?,'39053344705',?,'ABCDEF9','ativo',?,?) RETURNING id").bind(tel, token, t, t).first()).id;
          await env.DB.prepare("INSERT INTO clube_lancamentos (membro_id, tipo, pontos, ref, em, libera_em, por) VALUES (?,'ajuste',?,'a',?,?,'teste')").bind(m, PADRAO.meta, t, t).run();
          const clube = { token, credito: PADRAO.valor }, usou = async (id: string) => (await env.DB.prepare("SELECT usou FROM clube_pedidos WHERE pedido_id=?").bind(id).first()).usou;
          const a = await mandar({ direct: true, phone: tel, clube, items: [{ productId: prod.id, qty: 1, unitCents: 30_000, name: "x" }], subtotalCents: 30_000, pixDiscountCents: 0, totalCents: 30_000 - PADRAO.valor }), refA = String(ref);
          const b = await pagar(tel, refA, { paymentMethod: "cartao", clube }); expect(b.status, JSON.stringify(b.j)).toBe(200); expect(await usou(b.j.id)).toBe(PADRAO.meta);
          // volta e tenta outra vez, com o mesmo crédito: vale na hora
          const d = await pagar(tel, refA, { paymentMethod: "cartao", clube, anterior: { id: b.j.id, c: codigo(b.j) } }); expect(d.status, JSON.stringify(d.j)).toBe(200); expect((await linha(b.j.id)).situacao).toBe("expirado"); expect(await usou(d.j.id)).toBe(PADRAO.meta);
          await env.DB.prepare("UPDATE pedidos SET reserva_expira_em=? WHERE id=?").bind(t, d.j.id).run(); await expirarReservas(env);
          expect(await abertos(tel)).toEqual([a.j.id]); expect((await linha(a.j.id)).aviso).toMatch(/tentou pagar pelo site e não conseguiu/); expect(await usou(a.j.id)).toBe(PADRAO.meta);
          await apurarClube(env); expect(await saldoDe(env, m)).toBe(0); await mudarSituacao(env, a.j.id, "cancelado", "loja"); await apurarClube(env); await apurarClube(env); expect(await saldoDe(env, m)).toBe(PADRAO.meta);
        } finally { await salvarRegras(env, { ...PADRAO, modo: "desligado" }, "teste"); }
      });
      it("abriu o Pix ou o cartão, fechou e fez em dinheiro ou pelo WhatsApp: o pedido online é encerrado e devolve o estoque", async () => {
        const reservado = async () => (await env.DB.prepare("SELECT reservado FROM produtos WHERE id=?").bind(prod.id).first()).reservado;
        for (const [i, x] of [{ direct: true }, { paymentMethod: "pix" }].entries()) {
          const tel = "8194333001" + i, r0 = await reservado(), b = await pagar(tel, "", { paymentMethod: i ? "pix" : "cartao", substitui: undefined }); expect(await reservado()).toBe(r0 + 1);
          // código errado: não mexe no pedido dos outros
          await mandar({ ...x, phone: "8194333002" + i, anterior: { id: b.j.id, c: "z".repeat(24) } }); expect((await linha(b.j.id)).situacao).toBe("aguardando_pagamento");
          const d = await mandar({ ...x, phone: tel, anterior: { id: b.j.id, c: codigo(b.j) } }); expect(await abertos(tel)).toEqual([d.j.id]); expect((await linha(b.j.id)).situacao).toBe("expirado"); expect(await reservado()).toBe(r0);
        }
      });
      it("o Pix ou cartão já estava pago: não cria o pedido em dinheiro; pelo WhatsApp, a loja é avisada", async () => {
        const tel = "81943330031", b = await pagar(tel, "", { paymentMethod: "cartao", substitui: undefined }), anterior = { id: b.j.id, c: codigo(b.j) }; cartao = "approved"; await passar(b.j); const n = await quantos();
        expect((await mandar({ direct: true, phone: tel, anterior })).j).toMatchObject({ id: b.j.id, jaPago: true, totalCents: b.j.totalCents }); expect(await quantos()).toBe(n);
        const w = await mandar({ paymentMethod: "pix", phone: tel, anterior }); expect((await linha(w.j.id)).aviso).toMatch(new RegExp(`já pagou o pedido nº ${b.j.numero} pelo site`)); expect((await linha(b.j.id)).situacao).toBe("pago");
      });
      it("não deu para conferir no Mercado Pago: o dinheiro entra, o online fica como está e a loja é avisada", async () => {
        const tel = "81943330032", b = await pagar(tel, "", { paymentMethod: "cartao", substitui: undefined });
        vi.stubGlobal("fetch", async (u: any, i: any) => (String(u).includes("/search") ? new Response("{}", { status: 500 }) : mpFetch(u, i)));
        try { const d = await mandar({ direct: true, phone: tel, anterior: { id: b.j.id, c: codigo(b.j) } }); expect(await abertos(tel)).toEqual([b.j.id, d.j.id]); expect((await linha(d.j.id)).aviso).toMatch(/não deu para saber se foi pago/); } finally { vi.stubGlobal("fetch", mpFetch); }
      });
      it("o pagamento anterior já estava pago: o pedido em dinheiro feito no meio do caminho sai", async () => {
        const tel = "81943330006", b = await pagar(tel, "", { paymentMethod: "cartao", substitui: undefined }); cartao = "approved"; await passar(b.j);
        await mandar({ direct: true, phone: tel }); const d = await pagar(tel, String(ref), { anterior: { id: b.j.id, c: codigo(b.j) } }); expect(d.j).toMatchObject({ id: b.j.id, jaPago: true }); expect(await abertos(tel)).toEqual([b.j.id]);
      });
    });
  });
  it("muitos pedidos diretos do mesmo WhatsApp param no limite do painel", async () => {
    const st: number[] = []; for (let i = 0; i < 8; i++) st.push((await mandar({ direct: true, phone: "81966660000" })).status);
    expect(st).toEqual([200, 200, 200, 200, 200, 200, 429, 429]);
  });
});

/** Loja aberta com um produto no carrinho e os dados preenchidos, na etapa da entrega. */
async function comprar(o: { pagamento?: any; online?: boolean; painel?: () => "ok" | "fora" | "grava-e-cai"; pagar?: () => "ok" | "grava-e-cai" } = {}) {
  const dados = copia(); Object.assign(dados.config.pagamento, o.pagamento); dados.produtos.find((p: any) => p.sku === "BYO025").st = null;
  const ctx = await nav.newContext({ ...pw.devices["iPhone 13"], ...(FOTO ? {} : { deviceScaleFactor: 1 }) }), p = await ctx.newPage(), v = { zap: [] as string[], erros: [] as string[] };
  p.setDefaultTimeout(10_000); p.on("pageerror", (e: any) => v.erros.push(String(e)));
  await ctx.route("**/*", async (rt: any) => {
    const q = rt.request(), u = new URL(q.url());
    if (u.hostname.endsWith("workers.dev")) {
      const modo = u.pathname === "/api/pedido/site" ? o.painel?.() : u.pathname === "/api/pedido" ? o.pagar?.() : "ok"; if (modo === "fora") return rt.abort();
      const r = await worker.fetch(new Request(q.url(), { method: q.method(), headers: { Origin: LOJA, "Content-Type": "text/plain", "CF-Connecting-IP": "loja" + ref++, "Idempotency-Key": q.headers()["idempotency-key"] ?? "" }, body: q.postData() ?? undefined }), env);
      if (modo === "grava-e-cai") return rt.abort();
      return rt.fulfill({ status: r.status, headers: Object.fromEntries(r.headers), body: Buffer.from(await r.arrayBuffer()) });
    }
    if (/wa\.me|whatsapp/.test(u.hostname)) { v.zap.push(u.searchParams.get("text") ?? ""); return rt.fulfill({ body: "ok" }); }
    if (u.hostname === "checkout.infinitepay.io") return rt.fulfill({ body: "pagamento" });
    if (u.origin !== LOJA) return rt.abort();
    if (u.pathname === "/dados.json") return rt.fulfill({ json: dados });
    let f = join(SITE, decodeURIComponent(u.pathname)); if (existsSync(f) && statSync(f).isDirectory()) f = join(f, "index.html");
    if (!existsSync(f)) return rt.fulfill({ status: 404, body: "" });
    let corpo: any = readFileSync(f); // cada caso diz se o pagamento online está ligado, não importa como está o index.html da loja
    if (f.endsWith(".html")) corpo = String(corpo).replace(/<meta name="pagamento-servidor"[^>]*>\n?/, "");
    if (o.online && f.endsWith(".html")) corpo = String(corpo).replace("<head>", '<head><meta name="pagamento-servidor" content="https://drgiga-plataforma.drgiga.workers.dev">');
    return rt.fulfill({ body: corpo, contentType: TIPOS[f.split(".").pop()!] ?? "application/octet-stream" });
  });
  const D = p.locator("[role=dialog]"), seguir = async () => { await D.locator("button:visible", { hasText: /^\s*(continuar|finalizar compra|ir para)/i }).last().click(); await p.waitForTimeout(500); };
  await p.goto(LOJA + "/#produto-creatina-100-210g-byopure-byo025"); await p.waitForTimeout(1200);
  await p.locator("button:visible").filter({ hasText: /^\s*comprar(\s*[•·].*)?\s*$/i }).last().click(); await p.waitForTimeout(800);
  await seguir(); await D.locator("#co-name").fill("Ana Souza"); await D.locator("#co-phone").fill("8195" + String(++ref).padStart(7, "0")); await seguir();
  const receber = async (como: "Retirada" | "Entrega") => {
    await D.locator("button:visible", { hasText: new RegExp("^\\s*" + como) }).first().click(); await p.waitForTimeout(300);
    if (como === "Entrega") for (const [n, x] of [["cep", "54430050"], ["street", "Rua Teste"], ["neighborhood", "Candeias"], ["city", "Jaboatão"], ["state", "PE"], ["addressNumber", "100"]]) { const i = D.locator(`input[name=${n}]:visible`); if ((await i.count()) && !(await i.inputValue())) { await i.fill(x); if (n === "cep") await p.waitForTimeout(1200); } }
    await seguir();
  };
  const formas = () => D.locator("fieldset button:visible strong, fieldset button:visible").allInnerTexts().then((l: string[]) => ["Pix", "Cartão", "Dinheiro"].filter((f) => l.some((t) => t.trim().startsWith(f))));
  const foto = async (n: string, espera = 500) => { if (FOTO) { await p.waitForTimeout(espera); await p.screenshot({ path: `${FOTO}/${n}.png` }); } };
  return { p, D, v, receber, formas, foto, dinheiro: () => D.locator("fieldset button:visible", { hasText: /^\s*Dinheiro/ }).first().click(), fim: () => ctx.close() };
}
const finalizar = (D: any) => D.locator("button:visible", { hasText: /finalizar pedido/i }).last();

describe.skipIf(!pw)("dinheiro: loja", () => {
  it("retirada em dinheiro: finaliza sem abrir o WhatsApp, chega ao painel com o troco e o carrinho esvazia", async () => {
    const n = await quantos(), c = await comprar(); await c.receber("Retirada"); await c.dinheiro();
    await c.D.locator("input:visible[inputmode]").last().fill("200"); await c.foto("1-pagamento"); await finalizar(c.D).scrollIntoViewIfNeeded(); await c.foto("2-finalizar");
    await finalizar(c.D).click(); await c.p.waitForSelector("#co-recebido"); await c.foto("3-recebido", 5000);
    expect(await c.D.locator("#co-recebido").innerText()).toMatch(/troco para R\$\s?200,00/); expect(c.v.zap).toEqual([]); expect(await quantos()).toBe(n + 1);
    expect(await env.DB.prepare("SELECT direto, troco_para FROM pedidos ORDER BY numero DESC LIMIT 1").first()).toEqual({ direto: 1, troco_para: 20000 });
    await c.p.goto(LOJA + "/"); await c.p.waitForTimeout(1000);
    expect(await c.p.evaluate(() => JSON.parse(localStorage.getItem("drgiga-carrinho") ?? "[]").length)).toBe(0); expect(await quantos()).toBe(n + 1); expect(c.v.erros).toEqual([]); await c.fim();
  }, 60_000);
  it("quem já pagou em dinheiro volta a comprar: antes de escolher a entrega nada muda; na retirada o dinheiro segue marcado, na entrega sai", async () => {
    try {
      online(true); const c = await comprar({ online: true }); await c.receber("Retirada"); await c.dinheiro(); await finalizar(c.D).click(); await c.p.waitForSelector("#co-recebido");
      const seguir = async () => { await c.D.locator("button:visible", { hasText: /^\s*(continuar|finalizar compra|ir para)/i }).last().click(); await c.p.waitForTimeout(500); };
      await c.p.goto("about:blank"); await c.p.goto(LOJA + "/#produto-creatina-100-210g-byopure-byo025"); await c.p.waitForTimeout(1200);
      await c.p.locator("button:visible").filter({ hasText: /^\s*comprar(\s*[•·].*)?\s*$/i }).last().click(); await c.p.waitForTimeout(800); await seguir(); await seguir();
      await c.receber("Retirada"); expect(await c.formas()).toEqual(["Pix", "Cartão", "Dinheiro"]); expect(await finalizar(c.D).isVisible()).toBe(true);
      await c.D.locator("button:visible", { hasText: /^\s*Voltar/ }).last().click(); await c.p.waitForTimeout(500);
      await c.receber("Entrega"); expect(await c.formas()).toEqual(["Pix", "Cartão"]); expect(await finalizar(c.D).count()).toBe(0); expect(c.v.erros).toEqual([]); await c.fim();
    } finally { online(false); }
  }, 60_000);
  it("painel fora do ar: avisa, oferece o WhatsApp e o pedido entra uma vez só, com o recado certo", async () => {
    let painel: "ok" | "fora" = "fora"; const n = await quantos(), c = await comprar({ painel: () => painel }); await c.receber("Retirada"); await c.dinheiro(); await finalizar(c.D).click();
    await c.p.waitForSelector("text=Não conseguimos confirmar seu pedido agora"); await c.foto("4-sem-conexao"); expect(await finalizar(c.D).count()).toBe(0); expect(await quantos()).toBe(n);
    const guardado = await c.p.evaluate(() => JSON.parse(localStorage.getItem("drgiga:pedidos-a-enviar") ?? "[]")); expect(guardado).toHaveLength(1); expect(guardado[0].dados.unconfirmed).toBe(true);
    painel = "ok"; await c.D.locator("a:visible", { hasText: /enviar pedido/i }).last().click(); await expect.poll(() => c.v.zap.length).toBe(1); await expect.poll(quantos).toBe(n + 1);
    await c.p.goto(LOJA + "/"); await c.p.waitForTimeout(1200); expect(await quantos()).toBe(n + 1); await c.fim();
  }, 60_000);
  it("com pagamento pelo site: dinheiro some da entrega e fica na retirada; trocar para entrega desmarca o dinheiro", async () => {
    const c = await comprar({ online: true }); await c.receber("Retirada"); expect(await c.formas()).toEqual(["Pix", "Cartão", "Dinheiro"]); await c.dinheiro(); expect(await finalizar(c.D).count()).toBe(1);
    await c.D.locator("button:visible", { hasText: /^\s*Voltar/ }).last().click(); await c.p.waitForTimeout(400); await c.receber("Entrega");
    expect(await c.formas()).toEqual(["Pix", "Cartão"]); expect(await finalizar(c.D).count()).toBe(0); expect(await c.D.locator("button:visible", { hasText: /pagar com pix/i }).count()).toBeGreaterThan(0); await c.foto("5-entrega-sem-dinheiro"); expect(c.v.erros).toEqual([]); await c.fim();
  }, 60_000);
  it("dinheiro falhou e o cliente abre o cartão do Mercado Pago: o pedido em dinheiro segue guardado até o cartão passar", async () => {
    const est = await env.DB.prepare("SELECT estoque FROM produtos WHERE id=?").bind(prod.id).first(); await env.DB.prepare("UPDATE produtos SET estoque=50 WHERE id=?").bind(prod.id).run();
    env.MERCADOPAGO_ACCESS_TOKEN = "a"; env.MERCADOPAGO_PUBLIC_KEY = "b"; await env.KV.put("ajuste:empresasPagamento", JSON.stringify({ pix: "mercadopago", cartao: "mercadopago" }));
    try {
      online(true); let painel: any = "fora"; const ultimo = (await env.DB.prepare("SELECT COALESCE(MAX(numero),0) n FROM pedidos").first()).n, novos = async () => (await env.DB.prepare("SELECT situacao, pagamento_forma f FROM pedidos WHERE numero>? ORDER BY numero").bind(ultimo).all()).results;
      const c = await comprar({ online: true, painel: () => painel }); await c.receber("Retirada"); await c.dinheiro(); await finalizar(c.D).click(); await c.p.waitForSelector("text=Não conseguimos confirmar seu pedido agora");
      await c.D.locator("fieldset button:visible", { hasText: /^\s*Cartão/ }).first().click(); await c.D.locator("#co-email-pag").fill("ana@exemplo.com"); await c.D.locator("button:visible", { hasText: /pagar no cartão/i }).last().click();
      await c.p.waitForSelector("text=Pague no cartão"); expect(await novos()).toEqual([{ situacao: "aguardando_pagamento", f: "cartao" }]);
      expect(await c.p.evaluate(() => JSON.parse(localStorage.getItem("drgiga:pedidos-a-enviar") ?? "[]").length)).toBe(1);
      painel = "ok"; await c.p.goto("about:blank"); await c.p.goto(LOJA + "/"); await expect.poll(novos).toEqual([{ situacao: "aguardando_pagamento", f: "cartao" }, { situacao: "novo", f: "dinheiro" }]);
      await mudarSituacao(env, (await env.DB.prepare("SELECT id FROM pedidos WHERE numero>? AND pagamento_forma='cartao'").bind(ultimo).first()).id, "pago", "mercadopago", { sistema: true });
      expect((await novos()).map((x: any) => x.situacao)).toEqual(["pago", "cancelado"]); await c.fim();
    } finally { online(false); delete env.MERCADOPAGO_ACCESS_TOKEN; delete env.MERCADOPAGO_PUBLIC_KEY; await env.KV.delete("ajuste:empresasPagamento"); await env.DB.prepare("UPDATE produtos SET estoque=?, reservado=0 WHERE id=?").bind(est.estoque, prod.id).run(); }
  }, 60_000);
  for (const caso of ["dinheiro", "WhatsApp", "WhatsApp depois de recarregar", "botão menor do WhatsApp", "dinheiro com o Pix já pago"] as const) it(`abriu o ${caso.startsWith("WhatsApp") ? "cartão na loja, os campos não carregaram" : "Pix na loja, desistiu"} e foi de ${caso}: um pedido só, e a tela não volta`, async () => {
    const real = globalThis.fetch; let pago = false, total = 0, ped = "", cancelados = 0;
    vi.stubGlobal("fetch", async (u: any, i: any) => {
      const t = String(u); if (!t.includes("api.mercadopago.com")) return real(u, i); const pg = () => ({ id: 777, status: "approved", external_reference: ped, transaction_amount: total, currency_id: "BRL", payment_type_id: "bank_transfer" });
      if (t.includes("/search")) return new Response(JSON.stringify({ results: pago ? [pg()] : [] })); if (i.method === "GET") return new Response(JSON.stringify({ id: 777, status: "pending", external_reference: ped }));
      if (i.method === "PUT") { cancelados++; return new Response(JSON.stringify({ id: 777, status: "cancelled" })); }
      const b = JSON.parse(i.body); total = b.transaction_amount; ped = b.external_reference; return new Response(JSON.stringify({ id: 777, status: "pending", point_of_interaction: { transaction_data: { qr_code: "00020101" } } }));
    });
    const est = await env.DB.prepare("SELECT estoque FROM produtos WHERE id=?").bind(prod.id).first(); await env.DB.prepare("UPDATE produtos SET estoque=50 WHERE id=?").bind(prod.id).run();
    env.MERCADOPAGO_ACCESS_TOKEN = "a"; env.MERCADOPAGO_PUBLIC_KEY = "b"; await env.KV.put("ajuste:empresasPagamento", JSON.stringify({ pix: "mercadopago", cartao: "mercadopago" }));
    try {
      online(true); const ultimo = (await env.DB.prepare("SELECT COALESCE(MAX(numero),0) n FROM pedidos").first()).n, novos = async () => (await env.DB.prepare("SELECT situacao s, pagamento_forma f FROM pedidos WHERE numero>? ORDER BY numero").bind(ultimo).all()).results;
      const c = await comprar({ online: true }), M = c.p.locator('[role=dialog][aria-label="Pagamento"]'); await c.receber("Retirada");
      // no pagamento pelo site, o WhatsApp só aparece quando dá erro (Fernando, 28/12): o programa do Mercado Pago não abre aqui
      const zap = caso.startsWith("WhatsApp"), tela = M.locator(zap ? "[role=alert]" : "#drgiga-pix-codigo"); await c.D.locator("fieldset button:visible", { hasText: zap ? /^\s*Cartão/ : /^\s*Pix/ }).first().click();
      await c.D.locator("#co-email-pag").fill("ana@exemplo.com"); await c.D.locator("button:visible", { hasText: zap ? /pagar no cartão/i : /pagar com pix/i }).last().click(); await tela.waitFor();
      const guardado = () => c.p.evaluate(() => [localStorage.getItem("drgiga-pagamento"), JSON.parse(localStorage.getItem("drgiga-carrinho") ?? "[]").length]);
      if (caso.startsWith("dinheiro")) {
        await M.getByRole("button", { name: "Fechar" }).click(); await c.dinheiro(); pago = caso !== "dinheiro"; await finalizar(c.D).click();
        if (pago) { await c.p.waitForSelector("text=Pagamento confirmado!"); expect(await novos()).toEqual([{ s: "pago", f: "pix" }]); }
        else { await c.p.waitForSelector("#co-recebido"); expect(await novos()).toEqual([{ s: "expirado", f: "pix" }, { s: "novo", f: "dinheiro" }]); expect(cancelados).toBe(1); }
      } else if (caso === "botão menor do WhatsApp") {
        // fechou e tocou em pagar de novo sem mudar nada: volta o MESMO Pix; no aparelho fica só o resumo do pedido, sem CPF nem endereço
        await M.getByRole("button", { name: "Fechar" }).click(); expect(JSON.parse((await guardado())[0] as string).ass).toMatch(/^[0-9a-f]{64}$/);
        await c.D.locator("button:visible", { hasText: /pagar com pix/i }).last().click(); await tela.waitFor(); expect(await novos()).toHaveLength(1); expect(cancelados).toBe(0);
        await M.getByRole("button", { name: "Fechar" }).click(); await c.D.locator("[data-finalizar-whatsapp]:visible").last().click(); await expect.poll(() => c.v.zap.length).toBe(1);
        await expect.poll(novos).toEqual([{ s: "expirado", f: "pix" }, { s: "novo", f: "pix" }]); await expect.poll(() => cancelados).toBe(1); // o Pix já copiado não pode mais ser pago
      } else {
        if (caso !== "WhatsApp") { await c.p.reload(); await tela.waitFor(); }
        await M.locator("a", { hasText: /enviar o pedido pelo WhatsApp/i }).click(); await expect.poll(() => c.v.zap.length).toBe(1); await expect.poll(novos).toEqual([{ s: "expirado", f: "cartao" }, { s: "novo", f: "cartao" }]);
      }
      await c.p.goto("about:blank"); await c.p.goto(LOJA + "/"); await c.p.waitForTimeout(2500); expect(await M.count()).toBe(0); expect(await guardado()).toEqual([null, 0]); expect(c.v.erros).toEqual([]); expect(await novos()).toHaveLength(pago ? 1 : 2); await c.fim();
    } finally { vi.unstubAllGlobals(); online(false); delete env.MERCADOPAGO_ACCESS_TOKEN; delete env.MERCADOPAGO_PUBLIC_KEY; await env.KV.delete("ajuste:empresasPagamento"); await env.DB.prepare("UPDATE produtos SET estoque=?, reservado=0 WHERE id=?").bind(est.estoque, prod.id).run(); }
  }, 60_000);
  for (const modo of ["fora", "grava-e-cai"] as const) for (const destino of ["site", "WhatsApp"] as const) it(`dinheiro falhou (${modo}) e o cliente troca para Pix pelo ${destino === "site" ? "site" : "site, que também falha, e vai de WhatsApp"}: fica um pedido só valendo`, async () => {
    const real = globalThis.fetch; vi.stubGlobal("fetch", async (u: any, i: any) => (String(u).includes("api.checkout.infinitepay.io/links") ? destino === "site" ? new Response(JSON.stringify({ url: "https://checkout.infinitepay.io/loja/p" })) : new Response("{}", { status: 500 }) : real(u, i)));
    const est = await env.DB.prepare("SELECT estoque FROM produtos WHERE id=?").bind(prod.id).first(); await env.DB.prepare("UPDATE produtos SET estoque=50 WHERE id=?").bind(prod.id).run();
    try {
      online(true); let painel: any = modo; const ultimo = (await env.DB.prepare("SELECT COALESCE(MAX(numero),0) n FROM pedidos").first()).n;
      const c = await comprar({ online: true, painel: () => painel }); await c.receber("Retirada"); await c.dinheiro(); await finalizar(c.D).click(); await c.p.waitForSelector("text=Não conseguimos confirmar seu pedido agora");
      await c.D.locator("fieldset button:visible", { hasText: /^\s*Pix/ }).first().click(); await c.p.waitForTimeout(300);
      expect(await c.D.locator("[data-whatsapp-falha]").count()).toBe(0); await c.D.locator("#co-email-pag").fill("ana@exemplo.com"); await c.D.locator("button:visible", { hasText: /pagar com pix/i }).last().click();
      if (destino === "site") await c.p.waitForURL(/checkout\.infinitepay/);
      else { await c.D.locator("[data-whatsapp-falha]:visible").last().click(); await expect.poll(() => c.v.zap.length).toBe(1); }
      painel = "ok"; await c.p.goto(LOJA + "/"); await c.p.waitForTimeout(1500);
      const l = (await env.DB.prepare("SELECT pagamento_forma f, situacao s, direto d FROM pedidos WHERE numero>? ORDER BY numero").bind(ultimo).all()).results;
      expect(l.filter((x: any) => !["cancelado", "expirado"].includes(x.s))).toEqual([{ f: "pix", s: destino === "site" ? "aguardando_pagamento" : "novo", d: 0 }]); expect(l).toHaveLength((modo === "fora" ? 1 : 2) + (destino === "site" ? 0 : 1));
      expect(await c.p.evaluate(() => [localStorage.getItem("drgiga:pedidos-a-enviar"), localStorage.getItem("drgiga:sem-resposta")])).toEqual([null, null]); expect(c.v.erros).toEqual([]); await c.fim();
    } finally { online(false); vi.unstubAllGlobals(); await env.DB.prepare("UPDATE produtos SET estoque=? WHERE id=?").bind(est.estoque, prod.id).run(); }
  }, 60_000);
  it("Pix sem resposta, dinheiro sem resposta e Pix de novo: a segunda chamada do Pix não traz o pedido antigo, e o dinheiro sai", async () => {
    const real = globalThis.fetch; vi.stubGlobal("fetch", async (u: any, i: any) => (String(u).includes("api.checkout.infinitepay.io/links") ? new Response(JSON.stringify({ url: "https://checkout.infinitepay.io/loja/p" })) : real(u, i)));
    const est = await env.DB.prepare("SELECT estoque FROM produtos WHERE id=?").bind(prod.id).first(); await env.DB.prepare("UPDATE produtos SET estoque=50 WHERE id=?").bind(prod.id).run();
    try {
      online(true); let pagar: any = "grava-e-cai"; const ultimo = (await env.DB.prepare("SELECT COALESCE(MAX(numero),0) n FROM pedidos").first()).n;
      const novos = async () => (await env.DB.prepare("SELECT situacao s, pagamento_forma f FROM pedidos WHERE numero>? ORDER BY numero").bind(ultimo).all()).results;
      const c = await comprar({ online: true, painel: () => "grava-e-cai", pagar: () => pagar }), forma = (f: RegExp) => c.D.locator("fieldset button:visible", { hasText: f }).first().click(), pix = () => c.D.locator("button:visible", { hasText: /pagar com pix/i }).last().click();
      await c.receber("Retirada"); await forma(/^\s*Pix/); await c.D.locator("#co-email-pag").fill("ana@exemplo.com"); await pix(); await c.p.waitForSelector("text=Sem conexão com o pagamento agora");
      await c.dinheiro(); await finalizar(c.D).click(); await c.p.waitForSelector("text=Não conseguimos confirmar seu pedido agora");
      expect(await novos()).toEqual([{ s: "aguardando_pagamento", f: "pix" }, { s: "novo", f: "dinheiro" }]);
      pagar = "ok"; await forma(/^\s*Pix/); await pix(); await c.p.waitForURL(/checkout\.infinitepay/);
      // o 1º Pix nunca apareceu para o cliente: vence sozinho no prazo da reserva
      expect(await novos()).toEqual([{ s: "aguardando_pagamento", f: "pix" }, { s: "cancelado", f: "dinheiro" }, { s: "aguardando_pagamento", f: "pix" }]); expect(c.v.erros).toEqual([]); await c.fim();
    } finally { online(false); vi.unstubAllGlobals(); await env.DB.prepare("UPDATE produtos SET estoque=?, reservado=0 WHERE id=?").bind(est.estoque, prod.id).run(); }
  }, 60_000);
  it("as escolhas do painel mandam: entrega ligada, retirada desligada, e sem o direto volta o WhatsApp", async () => {
    const a = await comprar({ online: true, pagamento: { dinheiroEntrega: true, dinheiroRetirada: false } }); await a.receber("Retirada"); expect(await a.formas()).toEqual(["Pix", "Cartão"]);
    await a.D.locator("button:visible", { hasText: /^\s*Voltar/ }).last().click(); await a.p.waitForTimeout(400); await a.receber("Entrega"); expect(await a.formas()).toEqual(["Pix", "Cartão", "Dinheiro"]); await a.fim();
    const b = await comprar({ pagamento: { dinheiroDireto: false } }); await b.receber("Retirada"); await b.dinheiro(); expect(await finalizar(b.D).count()).toBe(0);
    await b.D.locator("a:visible", { hasText: /enviar pedido/i }).last().click(); await expect.poll(() => b.v.zap.length).toBe(1); await b.fim();
  }, 90_000);
});

describe.skipIf(!pw || !existsSync(resolve(PUB, "painel/index.html")))("dinheiro: painel", () => {
  async function abrir(ligado: boolean, pagamento: any = {}) {
    const BASE = "https://drgiga-plataforma.teste", config = copia().config; Object.assign(config.pagamento, pagamento); let publicado: any = null;
    const ctx = await nav.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: FOTO ? 2 : 1 }), p = await ctx.newPage(); p.setDefaultTimeout(10_000);
    await ctx.route("**/*", (r: any) => {
      const u = new URL(r.request().url()), j = (x: any) => r.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify(x) }), c = u.pathname;
      if (u.origin !== BASE) return r.abort();
      if (c === "/api/admin/config/publicar") { publicado = r.request().postDataJSON(); return j({ publicado: true, muda: true }); }
      if (c === "/api/admin/eu") return j({ nome: "Fernando", email: "dono@exemplo.com", papel: "dono" });
      if (c === "/api/admin/config") return j({ config, publicar: true });
      if (c === "/api/admin/integracoes") return j({ asaas: { ligado } });
      if (c === "/api/admin/produtos") return j({ itens: [], categorias: [] });
      if (c === "/api/admin/pedidos") return j({ itens: [], situacoes: {}, agora: new Date().toISOString() });
      if (c === "/api/admin/funil-pagamento") return j({ semana: { chegaram: 0, abriram: 0, pagaram: 0 }, mes: { chegaram: 0, abriram: 0, pagaram: 0 } });
      if (c.startsWith("/api/")) return j({ itens: [] });
      const f = resolve(PUB, "." + (c.endsWith("/") ? c + "index.html" : c)); return existsSync(f) ? r.fulfill({ path: f }) : r.fulfill({ status: 404, body: "" });
    });
    await p.goto(BASE + "/painel/"); await p.waitForSelector("#rl-faixa"); await p.waitForFunction(() => (window as any).__painel?.S.temOl !== undefined);
    await p.evaluate(() => (window as any).__painel.go("pagamento")); await p.waitForSelector("[data-sw=pgdinEnt]", { state: "attached" });
    const chave = (k: string) => p.locator(`[data-sw=${k}]`), pag = () => p.evaluate(() => { const { S } = (window as any).__painel; return { ...S.pag, dir: S.ped.dinDir }; });
    return { p, chave, pag, publicado: () => publicado, fim: () => ctx.close() };
  }
  it("mostra o que vale hoje e o que muda sozinho com o pagamento online; publica só a escolha feita", async () => {
    const a = await abrir(false); expect(await a.pag()).toEqual({ pix: true, cartao: true, dinheiro: true, dinEnt: true, dir: true });
    expect(await a.p.locator("#main").innerText()).toMatch(/Desliga sozinho quando o pagamento online for ligado/); if (FOTO) await a.p.waitForTimeout(900).then(() => a.p.screenshot({ path: FOTO + "/painel-pagamento.png" })); await a.fim();
    const b = await abrir(true); expect(await b.pag()).toMatchObject({ dinheiro: true, dinEnt: false });
    await b.chave("pgdinEnt").check({ force: true }); await b.chave("ck_dinDir").uncheck({ force: true });
    await b.p.locator("#pub button", { hasText: /Publicar/ }).last().click(); await b.p.waitForTimeout(500);
    const ok = b.p.locator("#layer button:visible", { hasText: /Publicar/ }).last(); if (await ok.count()) { if (FOTO) await b.p.screenshot({ path: FOTO + "/painel-publicar.png" }); await ok.click(); }
    await expect.poll(b.publicado).not.toBeNull(); const g = b.publicado().config.pagamento;
    expect(g).toMatchObject({ dinheiroEntrega: true, dinheiroDireto: false, metodosAceitos: { dinheiro: true } }); expect("dinheiroRetirada" in g).toBe(false); await b.fim();
  }, 60_000);
  it("não deixa a entrega nem a retirada sem forma de pagamento", async () => {
    const a = await abrir(true); await a.chave("pgpix").uncheck({ force: true }); await a.chave("pgcartao").click({ force: true }); await a.p.waitForTimeout(200);
    expect(await a.pag()).toMatchObject({ pix: false, cartao: true }); await a.fim();
  }, 60_000);
});
