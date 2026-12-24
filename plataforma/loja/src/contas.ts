// Todas as contas de dinheiro da loja num lugar só: preço, leve mais pague menos, cupom, Pix, parcelas e frete.
// Usam este arquivo: a vitrine, a página do produto, o carrinho e o fechamento do pedido (shim/local-api.ts).
// O servidor tem a conta dele (plataforma/servidor/src/preco.ts), de propósito: ele confere o pedido sem confiar na loja.
// Mudou uma regra aqui? Mude lá também; servidor/testes/preco.test.ts e contas-loja.test.ts comparam as duas.
// Só conta: nada de tela, de rede nem de memória do aparelho. Valores sempre em centavos.

export type VariacaoConta = { label: string; sku?: string | null; priceCents: number | null; promoPriceCents: number | null };
export type ProdutoConta = { id: number; sku?: string | null; priceCents: number; promoPriceCents: number | null; variants: VariacaoConta[] };
export type FaixaFrete = { id: string; maxKm: number; feeCents: number | null; freeAboveCents: number | null; visible: boolean; etaText?: string; regionText?: string };
export type CondicoesPagamento = { visible: boolean; pixDiscountPercent: number; maxInstallments: number };
type ConfigPagamento = { paymentConditions: CondicoesPagamento; paymentMethods: { pix: boolean; cartao: boolean; dinheiro: boolean } };
export type CupomConta = {
  discountType: "percent" | "fixed";
  discountValue: number;
  minSubtotalCents: number | null;
  // false = não soma com o desconto do Pix/dinheiro (painel, Fernando 22/12). Sem o campo = soma.
  stacksWithPix?: boolean;
  // Lista de produtos onde o cupom desconta. Sem a lista = loja toda.
  skus?: string[] | null;
  // porcentagem própria de alguns produtos; os outros usam discountValue
  pcts?: Record<string, number> | null;
};
export type LinhaConta = { product: ProdutoConta; flavor: string; qty: number };

/* ------------------------------- preço ------------------------------- */

export function variantOf<P extends ProdutoConta>(p: P, flavor: string): P["variants"][number] | undefined {
  return p.variants.find((v) => v.label === flavor);
}

// Preço que vale: o da variação escolhida (quando ela tem preço próprio na
// Olist), senão o do produto; promoção sempre ganha do preço normal.
export function effectivePrice(p: ProdutoConta, flavor = ""): number {
  const variant = flavor ? variantOf(p, flavor) : undefined;
  return (
    variant?.promoPriceCents ?? variant?.priceCents ?? p.promoPriceCents ?? p.priceCents
  );
}

// Preço com uma porcentagem de desconto (cupom do parceiro na vitrine).
export function lessPercent(cents: number, pct: number): number {
  return pct > 0 ? cents - Math.round((cents * pct) / 100) : cents;
}

/* ---------------------- leve mais, pague menos ----------------------- */

// Desconto progressivo por quantidade (prévia 18/12/2026, ideia de
// cliente do Fernando, formato "por quantidade do produto"). Config em
// dados.json config.descontoQuantidade {ativo, faixas:[{min,pct}],
// skus (SÓ produtos selecionados, pedido do Fernando), acumulaComPromocao}.
// Regras do Fernando (18/12): soma com os 5% do Pix/dinheiro, NÃO soma
// com cupom (no carrinho vale o que der mais desconto pro cliente). Conta as unidades do MESMO
// produto no carrinho, somando sabores (2 wheys de sabores diferentes
// = 2 un). Desliga sozinho se a config não existir.
export type QtyTier = { min: number; pct: number };
let QTY_DISCOUNT: { tiers: QtyTier[]; onPromo: boolean; skus: Set<string> } | null = null;

export function setQtyDiscountConfig(raw: unknown) {
  const c = raw as { ativo?: boolean; faixas?: QtyTier[]; acumulaComPromocao?: boolean; skus?: string[] } | null;
  if (!c || !c.ativo || !Array.isArray(c.faixas) || c.faixas.length === 0) {
    QTY_DISCOUNT = null;
    return;
  }
  QTY_DISCOUNT = {
    tiers: c.faixas.filter((t) => t.min >= 2 && t.pct > 0).sort((a, b) => a.min - b.min),
    onPromo: !!c.acumulaComPromocao,
    skus: new Set(c.skus ?? []),
  };
}
export function qtyTiersFor(p: ProdutoConta, flavor = ""): QtyTier[] {
  if (!QTY_DISCOUNT) return [];
  const picked = QTY_DISCOUNT.skus;
  if (!(p.sku && picked.has(p.sku)) && !p.variants.some((v) => v.sku && picked.has(v.sku))) return [];
  if (!QTY_DISCOUNT.onPromo) {
    const v = flavor ? variantOf(p, flavor) : undefined;
    const promo = v ? v.promoPriceCents ?? p.promoPriceCents : p.promoPriceCents;
    if (promo != null && promo < (v?.priceCents ?? p.priceCents)) return [];
  }
  return QTY_DISCOUNT.tiers;
}
// Vale a maior porcentagem entre os degraus alcançados (igual ao servidor).
export function qtyPercentFor(p: ProdutoConta, units: number, flavor = ""): number {
  let pct = 0;
  for (const t of qtyTiersFor(p, flavor)) if (units >= t.min && t.pct > pct) pct = t.pct;
  return pct;
}
export function productUnitsInCart(cart: { productId: number; qty: number }[], productId: number): number {
  return cart.reduce((n, l) => (l.productId === productId ? n + l.qty : n), 0);
}
// Preço de uma unidade com a porcentagem do degrau.
export function qtyUnitPrice(baseCents: number, pct: number): number {
  return pct > 0 ? Math.round(baseCents * (1 - pct / 100)) : baseCents;
}
// Preço unitário da linha do carrinho já com o desconto por quantidade.
export function cartUnitPrice(p: ProdutoConta, flavor: string, cart: { productId: number; qty: number }[]): number {
  return qtyUnitPrice(effectivePrice(p, flavor), qtyPercentFor(p, productUnitsInCart(cart, p.id), flavor));
}

/* ------------------------------- cupom ------------------------------- */

export function skuCovered(p: ProdutoConta, skus: string[] | null | undefined): boolean {
  if (!skus) return true;
  return (!!p.sku && skus.includes(p.sku)) || p.variants.some((v) => !!v.sku && skus.includes(v.sku));
}
// Desconto próprio do produto dentro do cupom (Fernando 22/12); sem ele vale a porcentagem geral.
export function couponPctOf(p: ProdutoConta, general: number, pcts: Record<string, number> | null | undefined): number {
  if (!pcts) return general;
  for (const sku of [p.sku, ...p.variants.map((v) => v.sku)]) if (sku && pcts[sku] != null) return pcts[sku]!;
  return general;
}
// Desconto de um cupom sobre os itens que ele cobre. Porcentagens diferentes somam por grupo, uma conta para cada.
export function couponOffFor(
  c: Pick<CupomConta, "discountType" | "discountValue" | "pcts">,
  covered: { product: ProdutoConta; cents: number }[],
): number {
  const total = covered.reduce((n, i) => n + i.cents, 0);
  if (c.discountType !== "percent") return Math.max(0, Math.min(c.discountValue, total));
  const groups = new Map<number, number>();
  for (const i of covered) {
    const pct = couponPctOf(i.product, c.discountValue, c.pcts);
    groups.set(pct, (groups.get(pct) ?? 0) + i.cents);
  }
  let off = 0;
  for (const [pct, cents] of groups) off += Math.round((cents * pct) / 100);
  return Math.max(0, Math.min(off, total));
}

/* ------------------------- Pix e parcelamento ------------------------ */

// Condições de pagamento (regra da loja, configurável no painel):
// desconto no Pix e parcelamento sem juros no cartão, calculados
// sobre o preço que vale (promoção é a base).
// Pix e dinheiro têm o mesmo desconto à vista (regra do Fernando, 2026-12-17).
export const hasCashDiscount = (method: string) => method === "pix" || method === "dinheiro";

// Desconto à vista sobre um valor (0% = desligado).
export function cashDiscountOf(cents: number, conditions: CondicoesPagamento): number {
  if (!conditions.visible) return 0;
  return Math.max(0, Math.min(Math.round((cents * conditions.pixDiscountPercent) / 100), cents));
}
// O preço "no Pix" da vitrine: some quando a loja não aceita Pix.
export function pixDiscountFor(cents: number, settings: ConfigPagamento): number {
  return settings.paymentMethods.pix ? cashDiscountOf(cents, settings.paymentConditions) : 0;
}
// O desconto à vista do carrinho e da finalização: vale também com o Pix desligado, se a loja aceita dinheiro
// (o fechamento e o servidor já davam; a tela não mostrava. Corrigido com ok do Fernando, 24/12).
export function avistaDiscountFor(cents: number, settings: ConfigPagamento): number {
  return settings.paymentMethods.pix || settings.paymentMethods.dinheiro ? cashDiscountOf(cents, settings.paymentConditions) : 0;
}

export function installmentFor(cents: number, settings: ConfigPagamento): { count: number; valueCents: number } | null {
  const conditions = settings.paymentConditions;
  if (
    !conditions.visible ||
    !settings.paymentMethods.cartao ||
    conditions.maxInstallments <= 1
  ) {
    return null;
  }
  return {
    count: conditions.maxInstallments,
    valueCents: Math.round(cents / conditions.maxInstallments),
  };
}

/* ------------------------- conta do carrinho ------------------------- */

// O cupom desconta do subtotal, o desconto do Pix incide sobre o valor já
// com cupom, e o frete grátis conta os produtos depois do cupom (o Pix não conta).
// Leve mais, pague menos x cupom (Fernando 18/12: não somam): vale o
// que der mais desconto pro cliente; o outro fica de fora e avisa.
// Cupom com lista de produtos (Fernando 22/12): desconta só neles e a comparação com o "leve mais" é só entre eles;
// o resto do carrinho segue como se não houvesse cupom.
// avista(valor) = desconto do Pix/dinheiro sobre o valor.
export function cartMath<L extends LinhaConta>(lines: L[], coupon: CupomConta | null, avista: (cents: number) => number) {
  const units = lines.map((l) => ({ productId: l.product.id, qty: l.qty }));
  const plain = (l: L) => effectivePrice(l.product, l.flavor) * l.qty;
  const withQty = (l: L) => cartUnitPrice(l.product, l.flavor, units) * l.qty;
  const covers = (p: ProdutoConta) => skuCovered(p, coupon?.skus);
  const covered = lines.filter((l) => covers(l.product));
  const sum = (list: L[], f: (l: L) => number) => list.reduce((n, l) => n + f(l), 0);

  const totalCents = sum(lines, withQty); // com o leve mais, sem cupom
  const plainTotalCents = sum(lines, plain); // sem nenhum desconto
  const coveredPlainCents = sum(covered, plain);
  const coveredCents = sum(covered, withQty);
  const outsideCents = totalCents - coveredCents;
  const couponHasItems = !coupon?.skus || coveredPlainCents > 0;
  const couponMinMissing =
    couponHasItems && coupon?.minSubtotalCents != null && coveredPlainCents < coupon.minSubtotalCents
      ? coupon.minSubtotalCents - coveredPlainCents
      : 0;
  // Quanto o cupom dá sobre os preços cheios dos produtos dele.
  const couponOnPlainCents =
    coupon && couponMinMissing === 0
      ? couponOffFor(coupon, covered.map((l) => ({ product: l.product, cents: plain(l) })))
      : 0;
  const withCouponCents = Math.max(0, coveredPlainCents - couponOnPlainCents) + outsideCents;
  // Cupom que não soma com o Pix/dinheiro (painel, Fernando 22/12): à vista vale o que deixar os produtos mais
  // baratos, o cupom sozinho ou o resto sem ele (empate = cupom). No cartão nada muda.
  const couponFits = !!coupon && couponHasItems && couponMinMissing === 0 && couponOnPlainCents >= coveredPlainCents - coveredCents;
  const couponNoStack = coupon?.stacksWithPix === false && avista(totalCents) > 0;
  const couponFitsCash = couponFits && (!couponNoStack || withCouponCents <= totalCents - avista(totalCents));
  const couponWinsCard = couponFits && couponOnPlainCents > 0;
  const couponWinsCash = couponFitsCash && couponOnPlainCents > 0;
  return {
    covers,
    plainTotalCents,
    totalCents,
    coveredPlainCents,
    outsideCents,
    qtySavingCents: Math.max(0, plainTotalCents - totalCents),
    couponHasItems,
    couponMinMissing,
    couponOnPlainCents,
    couponWinsCard,
    couponWinsCash,
    couponFitsCash, // entra no pedido, mesmo quando o desconto dele dá zero
    couponBlocksPix: couponWinsCash && couponNoStack,
    cardPayableCents: couponWinsCard ? withCouponCents : totalCents,
    cashPayableCents: couponWinsCash ? withCouponCents : totalCents,
  };
}

// Desconto do cupom em cada item do resumo (Fernando 22/12). Os centavos que sobram do arredondamento entram nas
// linhas com maior fração, para a soma dos itens dar exatamente o desconto do pedido.
export function splitCouponOff<L extends LinhaConta & { key: string }>(covered: L[], coupon: CupomConta, discountCents: number) {
  const parts = covered.map((l) => {
    const pct = couponPctOf(l.product, coupon.discountValue, coupon.pcts);
    const exact = (effectivePrice(l.product, l.flavor) * l.qty * pct) / 100;
    return { key: l.key, pct, cents: Math.floor(exact), rest: exact - Math.floor(exact) };
  });
  let left = discountCents - parts.reduce((n, x) => n + x.cents, 0);
  for (const x of [...parts].sort((m, n) => n.rest - m.rest)) if (left > 0) { x.cents++; left--; }
  return new Map(parts.map((x) => [x.key, { pct: x.pct, cents: x.cents }]));
}

// Valor dos produtos para a barra do pedido e a faixa de frete do topo, com o cupom guardado no aparelho. É a conta do
// pedido: cupom e leve mais não somam, vale o maior (corrigido com ok do Fernando, 24/12; antes a faixa somava os dois).
// A forma de pagamento ainda não foi escolhida: usa o valor do cartão, igual ao carrinho.
export function stripBaseCents(lines: LinhaConta[], c: CupomConta | null): number {
  return cartMath(lines, c, () => 0).cardPayableCents;
}

/* ------------------------------- frete ------------------------------- */

// Frete por faixas de distância. Bairro nomeado vale a primeira faixa
// mesmo sem distância; senão a distância estimada em linha reta escolhe a
// faixa; fora das faixas ou sem como calcular, "a confirmar no WhatsApp":
// a compra nunca trava. Frete grátis sobre os produtos depois do cupom.
export function visibleShippingBands<B extends FaixaFrete>(settings: { shipping: { bands: B[] } }): B[] {
  return settings.shipping.bands
    .filter((band) => band.visible)
    .sort((a, b) => a.maxKm - b.maxKm);
}

export function formatKm(km: number): string {
  return `${String(Math.round(km * 10) / 10).replace(".", ",")} km`;
}

// "De 5 a 10 km da loja" / "Até 5 km da loja": faixa pela anterior.
export function bandRangeLabel(settings: { shipping: { bands: FaixaFrete[] } }, band: FaixaFrete): string {
  const bands = visibleShippingBands(settings);
  const prev = bands[bands.findIndex((b) => b.id === band.id) - 1];
  return prev
    ? `De ${formatKm(prev.maxKm).replace(" km", "")} a ${formatKm(band.maxKm)} da loja`
    : `Até ${formatKm(band.maxKm)} da loja`;
}

function normalizeAreaName(value: string): string {
  return value
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, " ")
    .trim();
}

export function haversineKm(lat1: number, lng1: number, lat2: number, lng2: number): number {
  const rad = (deg: number) => (deg * Math.PI) / 180;
  const dLat = rad(lat2 - lat1);
  const dLng = rad(lng2 - lng1);
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(rad(lat1)) * Math.cos(rad(lat2)) * Math.sin(dLng / 2) ** 2;
  return 6371 * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
}

export type ShippingQuote<B extends FaixaFrete = FaixaFrete> = {
  status: "free" | "fee" | "to-confirm";
  band: B | null;
  feeCents: number | null;
  missingCents: number;
  distanceKm: number | null;
  matchedArea: string | null;
  label: string;
};

export function quoteShipping<B extends FaixaFrete>(
  settings: { shipping: { bands: B[]; freeAreas: string[] } },
  neighborhood: string,
  distanceKm: number | null,
  amountCents: number,
): ShippingQuote<B> {
  const bands = visibleShippingBands(settings);
  const normalized = normalizeAreaName(neighborhood);
  const matchedArea =
    normalized.length > 0
      ? (settings.shipping.freeAreas.find((area) => {
          const areaNormalized = normalizeAreaName(area);
          return normalized === areaNormalized || normalized.startsWith(`${areaNormalized} `);
        }) ?? null)
      : null;
  const distance =
    distanceKm !== null && Number.isFinite(distanceKm) && distanceKm >= 0
      ? Math.round(distanceKm * 10) / 10
      : null;
  const band = matchedArea
    ? (bands[0] ?? null)
    : distance !== null
      ? (bands.find((candidate) => distance <= candidate.maxKm) ?? null)
      : null;
  if (!band) {
    return {
      status: "to-confirm",
      band: null,
      feeCents: null,
      missingCents: 0,
      distanceKm: distance,
      matchedArea,
      label:
        distance !== null
          ? `Fora das faixas de entrega (distância estimada de ${formatKm(distance)} da loja)`
          : "Fora da área de frete calculado",
    };
  }
  const missingCents =
    band.freeAboveCents !== null ? Math.max(0, band.freeAboveCents - amountCents) : 0;
  const label = matchedArea
    ? `${matchedArea} (bairro do frete grátis)`
    : `${bandRangeLabel(settings, band)}${
        distance !== null ? ` · distância estimada ${formatKm(distance)}` : ""
      }`;
  if (band.freeAboveCents !== null && missingCents === 0) {
    return { status: "free", band, feeCents: 0, missingCents: 0, distanceKm: distance, matchedArea, label };
  }
  if (band.feeCents !== null) {
    return { status: "fee", band, feeCents: band.feeCents, missingCents, distanceKm: distance, matchedArea, label };
  }
  return { status: "to-confirm", band, feeCents: null, missingCents, distanceKm: distance, matchedArea, label };
}
