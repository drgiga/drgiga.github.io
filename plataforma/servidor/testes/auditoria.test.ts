// Testes de regressão das falhas da auditoria de 21/12 (docs/auditoria/FALHAS.md).
// Cada bloco reproduz o problema original; antes da correção eles falhavam.
import { describe, it, expect, beforeAll, afterAll, vi } from "vitest";
import { readFileSync, existsSync } from "node:fs";
import { resolve } from "node:path";
import { ambiente } from "./ambiente";
import worker from "../src/index";
import { importar } from "../src/catalogo";
import { mudarSituacao, expirarReservas } from "../src/pedidos";

const RAIZ = resolve(__dirname, "../../..");
const dados = JSON.parse(readFileSync(resolve(__dirname, "./amostra/dados.json"), "utf8"));
const ORIG = "https://drgiga.github.io";
let env: any, fim: () => Promise<void>;
let cepFora = false; // simula o site (base de CEP) fora do ar
let checkoutN = 0;

const chamar = async (metodo: string, caminho: string, corpo?: unknown, extra: Record<string, string> = {}) => {
  const r = await worker.fetch(new Request("https://srv" + caminho, { method: metodo, headers: { "Content-Type": "application/json", Origin: ORIG, ...extra }, body: corpo === undefined ? undefined : JSON.stringify(corpo) }), env);
  return { status: r.status, corpo: (await r.json()) as any };
};

beforeAll(async () => {
  ({ env, fim } = await ambiente({ ASAAS_API_KEY_PRODUCAO: "chave-real-falsa", ASAAS_WEBHOOK_TOKEN_PRODUCAO: "senha-webhook-teste", ASAAS_ENV: "producao", PAGAMENTO_ONLINE: "ligado" }));
  await env.KV.put("ajuste:empresasPagamento", JSON.stringify({ pix: "infinitepay", cartao: "asaas" })); // estes testes são do cartão pelo Asaas
  await importar(env, dados, "teste");
  vi.stubGlobal("fetch", async (url: any, init?: any) => {
    const u = String(url);
    const m = u.match(/\/cep\/(\w+)\.json$/);
    if (m) {
      if (cepFora) throw new TypeError("fetch failed (rede fora)");
      const f = resolve(RAIZ, "cep", m[1] + ".json");
      return existsSync(f) ? new Response(readFileSync(f)) : new Response("", { status: 404 });
    }
    if (u.startsWith("https://api.asaas.com/v3/checkouts")) { checkoutN++; return new Response(JSON.stringify({ id: "chk_a" + checkoutN, link: "https://sandbox.asaas.com/c/a" + checkoutN })); }
    throw new Error("rede externa chamada no teste: " + u); // testes não dependem de internet
  });
}, 60_000);
afterAll(async () => { await fim?.(); });

// sabor com bastante estoque
const [prod, sabor] = dados.produtos.filter((p: any) => p.at !== false && !p.pc && p.v?.length).flatMap((p: any) => p.v.map((v: any) => [p, v])).sort((a: any, b: any) => (b[1].st ?? 0) - (a[1].st ?? 0))[0];
const pedido = (tel: string, extra: any = {}) => ({ name: "Cliente Auditoria", phone: tel, items: [{ productId: prod.id, flavor: sabor.l, qty: 1 }], delivery: "retirada", paymentMethod: "pix", ...extra });
const variacao = async () => await env.DB.prepare("SELECT estoque, reservado FROM variacoes WHERE produto_id=? AND rotulo=?").bind(prod.id, sabor.l).first();
const tokenDe = (r: any) => new URL(r.corpo.acompanharUrl).searchParams.get("c");

describe("F-006 base de CEP fora do ar", () => {
  it("pedido com entrega não cai: segue com frete a combinar", async () => {
    cepFora = true;
    try {
      const r = await chamar("POST", "/api/pedido", pedido("81900000001", { delivery: "entrega", cep: "54430050", address: { cep: "54430050" } }));
      expect(r.status, JSON.stringify(r.corpo)).toBe(200);
      expect(r.corpo.shippingStatus).toBe("to-confirm");
    } finally { cepFora = false; }
  });
});

describe("número do pedido com compras ao mesmo tempo", () => {
  it("8 pedidos simultâneos: todos registrados, números diferentes", async () => {
    const rs = await Promise.all(Array.from({ length: 8 }, (_, i) => chamar("POST", "/api/pedido", pedido(`8191111000${i}`))));
    for (const r of rs) expect(r.status, JSON.stringify(r.corpo)).toBe(200);
    expect(new Set(rs.map((r) => r.corpo.numero)).size).toBe(8);
  });
});

describe("pedido repetido (clique duplo / reenvio)", () => {
  it("mesma Idempotency-Key devolve o mesmo pedido e reserva uma vez só", async () => {
    const antes = await variacao();
    const h = { "Idempotency-Key": "compra-teste-0001-abc" };
    const a = await chamar("POST", "/api/pedido", pedido("81922220000"), h);
    const b = await chamar("POST", "/api/pedido", pedido("81922220000"), h);
    expect(a.status).toBe(200); expect(b.status).toBe(200);
    expect(b.corpo.id).toBe(a.corpo.id);
    expect(b.corpo.repetido).toBe(true);
    expect((await variacao()).reservado).toBe(antes.reservado + 1);
  });
  it("mesma chave ao mesmo tempo: só um pedido é criado", async () => {
    const antes = (await env.DB.prepare("SELECT COUNT(*) n FROM pedidos").first()).n;
    const h = { "Idempotency-Key": "compra-teste-0002-simultanea" };
    const rs = await Promise.all([1, 2, 3].map(() => chamar("POST", "/api/pedido", pedido("81922220001"), h)));
    expect(rs.filter((r) => r.status === 200).length).toBeGreaterThanOrEqual(1);
    for (const r of rs) expect([200, 409]).toContain(r.status);
    expect((await env.DB.prepare("SELECT COUNT(*) n FROM pedidos").first()).n).toBe(antes + 1);
  });
  it("chave em formato estranho é recusada", async () => {
    expect((await chamar("POST", "/api/pedido", pedido("81922220002"), { "Idempotency-Key": "x" })).status).toBe(400);
  });
  it("sem chave continua funcionando como antes", async () => {
    expect((await chamar("POST", "/api/pedido", pedido("81922220003"))).status).toBe(200);
  });
});

describe("mudança de situação ao mesmo tempo", () => {
  it("duas confirmações simultâneas baixam o estoque uma vez só", async () => {
    const r = await chamar("POST", "/api/pedido", pedido("81933330000", { items: [{ productId: prod.id, flavor: sabor.l, qty: 2 }] }));
    const antes = await variacao();
    const rs = await Promise.allSettled([mudarSituacao(env, r.corpo.id, "separando", "a@teste"), mudarSituacao(env, r.corpo.id, "separando", "b@teste")]);
    const depois = await variacao();
    expect(depois.estoque).toBe(antes.estoque - 2);
    expect(depois.reservado).toBe(antes.reservado - 2);
    expect(rs.filter((x) => x.status === "fulfilled").length).toBeGreaterThanOrEqual(1);
    const ev = (await env.DB.prepare("SELECT COUNT(*) n FROM pedido_eventos WHERE pedido_id=? AND para='separando'").bind(r.corpo.id).first()).n;
    expect(ev).toBe(1);
  });
  it("cancelar duas vezes ao mesmo tempo devolve a reserva uma vez só", async () => {
    const r = await chamar("POST", "/api/pedido", pedido("81933330001", { items: [{ productId: prod.id, flavor: sabor.l, qty: 3 }] }));
    const antes = await variacao();
    await Promise.allSettled([mudarSituacao(env, r.corpo.id, "cancelado", "a@teste"), mudarSituacao(env, r.corpo.id, "cancelado", "b@teste")]);
    expect((await variacao()).reservado).toBe(antes.reservado - 3);
  });
  it("prazo da reserva vence enquanto a loja confirma: estoque não é descontado duas vezes", async () => {
    const r = await chamar("POST", "/api/pedido", pedido("81933330002", { items: [{ productId: prod.id, flavor: sabor.l, qty: 2 }] }));
    await env.DB.prepare("UPDATE pedidos SET reserva_expira_em='2000-01-01T00:00:00Z' WHERE id=?").bind(r.corpo.id).run();
    const antes = await variacao();
    await Promise.allSettled([expirarReservas(env), mudarSituacao(env, r.corpo.id, "separando", "a@teste")]);
    const d = await variacao();
    expect(d.estoque).toBe(antes.estoque - 2);          // baixou uma vez
    expect(d.reservado).toBe(antes.reservado - 2);      // reserva saiu uma vez (não tirou reserva de outro pedido)
  });
});

describe("webhook do Asaas", () => {
  const H = { "asaas-access-token": "senha-webhook-teste" };
  it("dois avisos iguais ao mesmo tempo: processa um", async () => {
    const r = await chamar("POST", "/api/pedido", pedido("81944440000", { online: true, paymentMethod: "cartao" }));
    const ev = { id: "evt_dup_1", event: "CHECKOUT_PAID", checkout: { id: "chk_a" + checkoutN } };
    const rs = await Promise.all([chamar("POST", "/api/asaas/webhook", ev, H), chamar("POST", "/api/asaas/webhook", ev, H)]);
    expect(rs.filter((x) => x.corpo.resultado === "pago").length).toBe(1);
    const n = (await env.DB.prepare("SELECT COUNT(*) n FROM pedido_eventos WHERE pedido_id=? AND para='pago'").bind(r.corpo.id).first()).n;
    expect(n).toBe(1);
  });
  it("pagamento que chega com o pedido já expirado fica registrado com alerta", async () => {
    const r = await chamar("POST", "/api/pedido", pedido("81944440001", { online: true, paymentMethod: "cartao" }));
    await env.DB.prepare("UPDATE pedidos SET reserva_expira_em='2000-01-01T00:00:00Z' WHERE id=?").bind(r.corpo.id).run();
    await expirarReservas(env);
    const w = await chamar("POST", "/api/asaas/webhook", { id: "evt_tarde_1", event: "CHECKOUT_PAID", checkout: { id: "chk_a" + checkoutN } }, H);
    expect(w.corpo.resultado).toBe("pago_fora_do_prazo");
    const p = await env.DB.prepare("SELECT situacao, pagamento_status FROM pedidos WHERE id=?").bind(r.corpo.id).first();
    expect(p).toEqual({ situacao: "expirado", pagamento_status: "pago" });
    const nota = (await env.DB.prepare("SELECT nota FROM pedido_eventos WHERE pedido_id=? ORDER BY id DESC").bind(r.corpo.id).first()).nota;
    expect(nota).toMatch(/ATENÇÃO/);
  });
});

describe("consulta pública de pedido", () => {
  it("sem o código do link não mostra nada; com o código mostra", async () => {
    const r = await chamar("POST", "/api/pedido", pedido("81955550000"));
    expect((await chamar("GET", `/api/pedido/${r.corpo.id}`)).status).toBe(404);
    expect((await chamar("GET", `/api/pedido/${r.corpo.id}?c=codigo-errado-que-nao-existe-123`)).status).toBe(404);
    const ok = await chamar("GET", `/api/pedido/${r.corpo.id}?c=${tokenDe(r)}`);
    expect(ok.status).toBe(200); expect(ok.corpo.situacao).toBe("novo");
  });
});

describe("F-017 cupom de frete grátis (regra ainda não definida)", () => {
  it("é recusado com mensagem clara, sem total NaN", async () => {
    const { calcularPedido, CUPOM_SEM_REGRA } = await import("../src/preco");
    const d2 = structuredClone(dados);
    d2.config.cupons = [...(d2.config.cupons ?? []), { codigo: "FRETEZERO", tipo: "frete", ativo: true }];
    const ctx = { hoje: "2026-12-21", jaComprou: async () => false, usosCupom: async () => 0, coordsCep: async () => null };
    const base = { items: [{ productId: prod.id, flavor: sabor.l, qty: 1 }], delivery: "retirada" as const, paymentMethod: "pix" as const, phone: "81999990000" };
    await expect(calcularPedido(d2, { ...base, couponCode: "FRETEZERO" }, ctx)).rejects.toThrow(CUPOM_SEM_REGRA);
    const ok = await calcularPedido(d2, { ...base, couponCode: "PRIMEIRA10" }, ctx);
    expect(Number.isFinite(ok.totalCents)).toBe(true);
  });
});
