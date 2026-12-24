// A conta que o cliente vê no carrinho (plataforma/loja/src/contas.ts) = a do servidor (src/preco.ts), com regras sorteadas:
// leve mais, cupom geral, por lista, por produto, fixo, com mínimo, que não soma com o Pix, Pix de 0 a 30%, frete e bairro grátis.
// preco.test.ts confere o fechamento do pedido; aqui é o que aparece na tela antes de enviar.
import { describe, it, expect, beforeAll, vi } from "vitest";
import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { calcularPedido, type Contexto } from "../src/preco";
import { avistaDiscountFor, cartMath, haversineKm, hasCashDiscount, quoteShipping, setQtyDiscountConfig, splitCouponOff, stripBaseCents, type CupomConta } from "../../loja/src/contas";

const dados = JSON.parse(readFileSync(resolve(__dirname, "./amostra/dados.json"), "utf8"));
for (const p of dados.produtos) { p.st = null; for (const v of p.v ?? []) v.st = null; } // aqui só interessam as contas
const base = JSON.stringify(dados.config);
let loja: any;
beforeAll(async () => {
  vi.stubGlobal("localStorage", { getItem: () => null, setItem: () => {}, removeItem: () => {} });
  vi.stubGlobal("fetch", async (u: string) => { if (String(u).endsWith("dados.json")) return { ok: true, status: 200, json: async () => dados }; throw new Error("rede bloqueada no teste: " + u); });
  loja = (await import("../../loja/src/shim/local-api")).api;
});
function sorteio(s: number) { return () => { s = (s + 0x6d2b79f5) | 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }

describe("conta da tela = conta do servidor", () => {
  it("3.000 carrinhos com regras sorteadas", async () => {
    const r = sorteio(24122026), pick = <T,>(a: T[]) => a[Math.floor(r() * a.length)], chance = (p: number) => r() < p;
    const vivos = dados.produtos.filter((p: any) => p.at !== false && !p.pc);
    const vistos: Record<string, number> = { cupomVence: 0, leveVence: 0, semPix: 0, pixDesligado: 0, fretePago: 0, freteGratis: 0, minimo: 0 };
    for (let n = 0; n < 3000; n++) {
      const pag = pick(["pix", "cartao", "dinheiro"] as const);
      const cfg = (dados.config = JSON.parse(base));
      const itens = Array.from({ length: 1 + Math.floor(r() * 4) }, () => { const p = pick(vivos) as any, v = p.v?.length ? (pick(p.v) as any) : null; return { p, productId: p.id, flavor: v ? v.l : null, qty: pick([1, 1, 2, 3, 5]) }; })
        .filter((x, i, l) => l.findIndex((y) => y.productId === x.productId && y.flavor === x.flavor) === i);
      cfg.descontoQuantidade = { ativo: chance(0.9), acumulaComPromocao: chance(0.6), skus: itens.filter(() => chance(0.6)).map((i) => i.p.sku), faixas: pick([[{ min: 2, pct: 5 }, { min: 3, pct: 8 }], [{ min: 3, pct: 12 }, { min: 2, pct: 7.5 }]]) };
      cfg.pagamento.condicoes.descontoPixPercentual = pick([5, 5, 0, 3, 7, 30]);
      cfg.pagamento.metodosAceitos.pix = pag !== "pix" && chance(0.3) ? false : true; // Pix desligado: o dinheiro segue com o desconto
      cfg.frete.bairrosFreteGratis = chance(0.2) ? ["Boa Viagem"] : [];
      const fixo = chance(0.3), lista = chance(0.5) ? [...itens.filter(() => chance(0.6)).map((i) => i.p.sku), "OUTRO"] : null;
      const c: any = { codigo: "TESTE", ativo: true, tipo: fixo ? "fixed" : "percent", valor: fixo ? pick([500, 4202, 30000]) : pick([5, 8, 10, 12.5]), min: chance(0.15) ? 8000 : null };
      if (chance(0.35)) c.somaComPix = false;
      if (lista) { c.skus = lista; if (!fixo && chance(0.5)) c.pcts = { [lista[0]]: 18 }; }
      cfg.cupons = [c];
      const comCupom = chance(0.7), entrega = chance(0.6), ponto = { lat: -8.194 + r() * 0.3, lng: -34.9222 }, bairro = pick(["Boa Viagem", "boa viagem  ", "Centro"]);
      const args: any = { items: itens.map(({ productId, flavor, qty }) => ({ productId, flavor, qty })), couponCode: comCupom ? "TESTE" : "", paymentMethod: pag, installments: 1, delivery: entrega ? "entrega" : "retirada", cep: "54430050", neighborhood: bairro, phone: "81999999999" };
      const ctx: Contexto = { jaComprou: async () => false, usosCupom: async () => 0, hoje: "2026-12-24", coordsCep: async () => ponto };

      const { products, settings } = await loja.listCatalog();
      setQtyDiscountConfig(cfg.descontoQuantidade);
      const linhas = itens.map((i) => ({ key: `${i.productId}|${i.flavor ?? ""}`, product: products.find((p: any) => p.id === i.productId), flavor: i.flavor ?? "", qty: i.qty }));
      const cupom: CupomConta | null = comCupom ? { discountType: c.tipo, discountValue: c.valor, minSubtotalCents: c.min, stacksWithPix: c.somaComPix !== false, skus: c.skus ?? null, pcts: c.pcts ?? null } : null;
      const m = cartMath(linhas, cupom, (v) => avistaDiscountFor(v, settings));
      const avista = hasCashDiscount(pag), vence = avista ? m.couponWinsCash : m.couponWinsCard, produtos = avista ? m.cashPayableCents : m.cardPayableCents;
      const pix = avista && !m.couponBlocksPix ? avistaDiscountFor(produtos, settings) : 0;
      const q = entrega ? quoteShipping(settings, bairro, haversineKm(settings.shipping.originLat, settings.shipping.originLng, ponto.lat, ponto.lng), produtos) : null;
      const frete = q?.status === "fee" ? q.feeCents! : 0, onde = JSON.stringify({ args, c, d: cfg.descontoQuantidade });

      if (m.couponMinMissing > 0) { vistos.minimo++; await expect(calcularPedido(dados, args, ctx), onde).rejects.toThrow(/a partir de/); continue; }
      const s = await calcularPedido(dados, args, ctx);
      expect({ desconto: vence ? m.couponOnPlainCents : 0, pix, frete, situacao: q?.status ?? "pickup", total: produtos - pix + frete }, onde)
        .toEqual({ desconto: s.discountCents, pix: s.pixDiscountCents, frete: s.shippingFeeCents, situacao: s.shippingStatus, total: s.totalCents });
      if (vence && c.skus && c.tipo === "percent") // o desconto mostrado em cada item soma exatamente o do pedido
        expect([...splitCouponOff(linhas.filter((l) => m.covers(l.product)), cupom!, m.couponOnPlainCents).values()].reduce((a, x) => a + x.cents, 0), onde).toBe(m.couponOnPlainCents);
      if (vence) vistos.cupomVence++; else if (m.couponOnPlainCents > 0) vistos.leveVence++;
      // a faixa do frete no topo conta os mesmos produtos do pedido no cartão (cupom e leve mais não somam)
      if (pag === "cartao") expect(stripBaseCents(linhas, cupom), onde).toBe(s.subtotalCents - s.discountCents);
      if (pag === "dinheiro" && !settings.paymentMethods.pix && pix > 0) vistos.pixDesligado++;
      if (avista && m.couponBlocksPix) vistos.semPix++;
      if (q?.status === "fee") vistos.fretePago++; if (q?.status === "free") vistos.freteGratis++;
    }
    for (const [k, v] of Object.entries(vistos)) expect(v, `caso pouco testado: ${k}`).toBeGreaterThan(30);
  }, 60_000);
});
