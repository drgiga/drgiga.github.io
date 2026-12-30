// O cartão do produto e o que o acompanha (selos, estrelas, foto, porcentagem de desconto), mais o endereço do produto
// e os vistos recentemente. Usado pela vitrine, pela página do produto, pelos favoritos e pela página do parceiro.
import { Heart, Leaf, Package, ShoppingCart, Star, TicketPercent } from "lucide-react";
import { effectivePrice, installmentFor, pixDiscountFor, qtyTiersFor, variantOf } from "./contas";
import { AvisemeNoCartao } from "./Aviseme";
import { configAvise } from "./shim/aviseme";
import {
  brl, type Category, flavorOptions, groupCategoryOf, inSubcategory, isOutOfStock, PARTNER_ON, partnerPctFor, type Product, productImage, type Settings, subcategoryOf, TAXONOMY, visitPrice,
} from "./comum";

// Vistos recentemente (ideia 5, 17/12/2026): ids no aparelho.
export const VIEWED_KEY = "drgiga-vistos";
export function readViewedProducts(): number[] {
  try {
    const raw = JSON.parse(window.localStorage.getItem(VIEWED_KEY) || "[]");
    return Array.isArray(raw) ? raw.filter((x) => typeof x === "number") : [];
  } catch {
    return [];
  }
}

// Rótulo completo da categoria do produto (Gerenciar, busca): a
// subcategoria carrega a categoria principal junto.
const CATEGORY_LABELS: Record<Category, string> = Object.fromEntries(
  TAXONOMY.flatMap((main) =>
    main.subcategories.map((sub) => [
      sub.key,
      main.subcategories.length > 1
        ? `${main.label} · ${(subcategoryOf(groupCategoryOf(sub.key)) ?? sub).label}`
        : main.label,
    ]),
  ),
) as Record<Category, string>;

// Rótulo de reserva: os dados podem chegar com uma categoria que esta
// versão da loja ainda não conhece (celular com a página guardada). O
// produto aparece em Outros e a loja continua abrindo.
export function categoryLabelOf(category: Category): string {
  return CATEGORY_LABELS[category] ?? CATEGORY_LABELS["outros" as Category];
}

// Percentual de desconto do selinho no topo da foto (pedido do
// Fernando, estilo Atacadão Maromba): calculado do preço normal pro
// promocional, arredondado pra baixo pra nunca anunciar desconto
// maior que o real. Sem promoção de verdade — ou desconto menor que
// 1% — retorna null: nenhum percentual inventado.
export function discountPercent(baseCents: number, nowCents: number): number | null {
  if (baseCents <= 0 || nowCents >= baseCents) return null;
  const percent = Math.floor(((baseCents - nowCents) / baseCents) * 100);
  return percent >= 1 ? percent : null;
}

// Endereço próprio de cada produto: slug do nome + SKU (ou id, quando
// não há SKU) — legível pra compartilhar e estável: mesmo se o nome
// mudar depois, o sufixo continua resolvendo pro mesmo produto.
export function slugify(text: string): string {
  return text
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 80)
    .replace(/-+$/g, "");
}

export function productSlug(p: Product): string {
  const base = slugify(p.name) || "produto";
  const suffix = slugify(p.sku) || String(p.id);
  return `${base}-${suffix}`;
}

// Endereços sem # (Fernando aprovou 20/12/2026, para o Google achar os produtos):
// no site público (index.html com <base href="/">) a rota mora no caminho:
// /produto/<slug>/, /categoria/<chave>/, /ofertas/, /mais-vendidos/, /favoritos/.
// Dentro do Claude (sem <base>) continua no # como antes. Links antigos com #
// continuam abrindo: o index.html troca para o caminho antes do app começar.
export const PATH_ROUTES =
  typeof document !== "undefined" && document.querySelector('base[href="/"]') !== null;

// Selo "Fórmula limpa" (pedido do Fernando, 17/12/2026): wheys de
// pote da Byopure (A2W e Byohydro). Por SKU, em dados.json
// config.seloFormulaLimpa = { skus: [...], texto }. No card fica no
// canto de baixo da foto; na página do produto, no canto de cima à
// direita. Não cobre os selos de desconto (canto de cima à esquerda).

export function CleanFormulaSeal({ product, big = false }: { product: Product; big?: boolean }) {
  const text = (product as Product & { cleanFormula?: string }).cleanFormula;
  if (!text) return null;
  return (
    <div className={`pointer-events-none absolute ${big ? "right-3 top-3" : "bottom-2"}`}>
      <span
        className={`inline-flex items-center rounded-full bg-white/95 font-display font-extrabold uppercase leading-none tracking-wide text-[#0b7a3e] shadow-[0_2px_8px_rgba(0,0,0,0.12)] ring-1 ring-[#0b7a3e]/25 ${
          big ? "gap-1.5 py-1 pl-1 pr-4 text-[12px]" : "gap-1 py-[3px] pl-[3px] pr-2.5 text-[9.5px]"
        }`}
      >
        <span
          className={`flex items-center justify-center rounded-full bg-[#00a651] text-white ${big ? "h-6 w-6" : "h-[18px] w-[18px]"}`}
          aria-hidden
        >
          <Leaf size={big ? 14 : 11} strokeWidth={2.6} />
        </span>
        {text}
      </span>
    </div>
  );
}

// Selinhos no topo da foto. O de desconto (vermelho, pra contrastar
// com o botão verde) mostra o percentual real do preço normal pro
// promocional — "-18%" em vez de só "Oferta" (pedido do Fernando,
// estilo Atacadão Maromba). Na página do produto ele acompanha o
// sabor escolhido, porque variação pode ter preço/promoção próprios;
// no card vale o preço do produto, que é o preço exibido ali.
// Nos cards (discountOnly, pedido do Fernando em 15/12/2026) só fica
// o selo de desconto percentual real: fora as tarjinhas informativas
// (zero lactose, mais vendido, isolado, esgotado, oferta genérica) e
// produto sem desconto fica sem selo nenhum. A página do produto
// mantém os selos informativos.
export function ProductBadges({
  product,
  flavor = "",
  discountOnly = false,
  showLaunchTag = true,
  settings,
}: {
  product: Product;
  flavor?: string;
  discountOnly?: boolean;
  showLaunchTag?: boolean;
  settings?: Settings;
}) {
  const variant = flavor ? variantOf(product, flavor) : undefined;
  const basePrice = variant?.priceCents ?? product.priceCents;
  const nowPrice = effectivePrice(product, flavor);
  // Fernando (19/12): o selo compara o preço riscado com o preço do Pix
  // (o que aparece primeiro, em destaque), arredondado pra baixo. Só
  // aparece com promoção de verdade: sem promoção, nada de "-5%".
  const percent =
    discountPercent(basePrice, nowPrice) === null
      ? null
      : discountPercent(basePrice, nowPrice - (settings ? pixDiscountFor(nowPrice, settings) : 0));
  if (discountOnly) {
    // Card da vitrine: no máximo um selo, pequeno no canto. Desconto
    // real primeiro; sem desconto, "Lançamento" (fora do carrossel
    // de Lançamentos, onde seria repetido). "Mais vendido" não vira
    // selo: já tem a seção própria na home.
    if (percent === null) {
      if (!product.newLaunch || !showLaunchTag) return null;
      return (
        <div className="absolute left-2.5 top-2.5">
          <span className="rounded-md bg-black px-2 py-[3px] font-display text-[10.5px] font-extrabold uppercase leading-tight tracking-wider text-white">
            Lançamento
          </span>
        </div>
      );
    }
    return (
      <div className="absolute left-2.5 top-2.5 flex flex-col items-start gap-1">
        <span className="dl-shine rounded-md bg-[var(--accent)] px-2 py-0.5 font-display text-[13px] font-black leading-tight tracking-wide text-white">
          <span aria-hidden="true">-{percent}%</span>
          <span className="sr-only">{percent}% de desconto</span>
        </span>
      </div>
    );
  }
  return (
    <div className="absolute left-2.5 top-2.5 flex flex-col items-start gap-1">
      {isOutOfStock(product) && (
        <span className="rounded-md bg-[#6b6660] px-2 py-0.5 text-[11px] font-bold uppercase tracking-wide text-white">
          Esgotado
        </span>
      )}
      {inSubcategory(product, "proteinas-zero-lactose") && product.sku !== "ATL009" && (
        <span className="rounded-md bg-[#128c4b] px-2 py-0.5 text-[11px] font-bold uppercase tracking-wide text-white">
          Zero lactose
        </span>
      )}
      {product.sku === "ATL009" && (
        <span className="rounded-md bg-black px-2 py-0.5 text-[11px] font-bold uppercase tracking-wide text-white">
          Isolado
        </span>
      )}
      {product.bestSeller && (
        <span className="rounded-md bg-black px-2 py-0.5 text-[11px] font-bold uppercase tracking-wide text-white">
          Mais vendido
        </span>
      )}
      {product.newLaunch && (
        <span className="rounded-md bg-[var(--accent)] px-2 py-0.5 text-[11px] font-bold uppercase tracking-wide text-white">
          Lançamento
        </span>
      )}
      {percent !== null && (
        <span className="dl-shine rounded-md bg-[var(--accent)] px-2 py-0.5 font-display text-[13px] font-black leading-tight tracking-wide text-white">
          <span aria-hidden="true">-{percent}%</span>
          <span className="sr-only">{percent}% de desconto</span>
        </span>
      )}
    </div>
  );
}

// Estrelas de avaliação: preenchidas até a nota (arredondada),
// vazias no resto. Só aparece com avaliação aprovada de verdade.
export function Stars({ rating, size = 15 }: { rating: number; size?: number }) {
  return (
    <span
      className="inline-flex items-center gap-0.5"
      role="img"
      aria-label={`${rating.toLocaleString("pt-BR", { minimumFractionDigits: 1 })} de 5 estrelas`}
    >
      {[1, 2, 3, 4, 5].map((star) => (
        <Star
          key={star}
          size={size}
          aria-hidden
          className={
            star <= Math.round(rating)
              ? "fill-[#f5a623] text-[#f5a623]"
              : "text-[#d8d2c9]"
          }
        />
      ))}
    </span>
  );
}

export function ProductCard({
  product,
  settings,
  inCartQty,
  favorite,
  onToggleFavorite,
  onOpen,
  partnerNote = false,
  showLaunchTag = true,
}: {
  product: Product;
  settings: Settings;
  inCartQty: number;
  showLaunchTag?: boolean;
  // Coração de favorito (só nos cards de Lançamentos, como na
  // referência): sem onToggleFavorite, o card fica como sempre foi.
  favorite?: boolean;
  onToggleFavorite?: () => void;
  onOpen: () => void;
  // Página do parceiro: avisa no cartão quando o produto da linha não entra no cupom.
  partnerNote?: boolean;
}) {
  const price = visitPrice(product);
  const partnerPct = partnerPctFor(product);
  const hasPromo = product.promoPriceCents !== null && product.promoPriceCents < product.priceCents;
  const image = productImage(product);
  const flavors = flavorOptions(product);
  const outOfStock = isOutOfStock(product);

  return (
    <article className="flex flex-col overflow-hidden rounded-3xl border border-[var(--border)] bg-white shadow-[0_1px_2px_rgba(0,0,0,0.04)]">
      <div className="relative aspect-square w-full bg-white">
        <button
          type="button"
          onClick={onOpen}
          aria-label={`Ver ${product.name}`}
          className="block h-full w-full text-left"
        >
          {image ? (
            <img
              src={image}
              alt={product.name}
              loading="lazy"
              decoding="async"
              className={`h-full w-full object-contain p-3 ${outOfStock ? "opacity-50 grayscale" : ""}`}
            />
          ) : (
            <span className="flex h-full w-full items-center justify-center bg-[var(--space-surface-alt)]">
              <Package size={44} className="text-[var(--dim)]" aria-hidden />
            </span>
          )}
        </button>
        {partnerPct > 0 ? (
          <span className="absolute left-2.5 top-2.5 rounded-md bg-[var(--accent)] px-2 py-0.5 font-display text-[13px] font-black leading-tight text-white">
            -{String(partnerPct).replace(".", ",")}%
          </span>
        ) : (
          <ProductBadges product={product} discountOnly showLaunchTag={showLaunchTag} settings={settings} />
        )}
        <CleanFormulaSeal product={product} />
        {onToggleFavorite && (
          <button
            type="button"
            onClick={onToggleFavorite}
            aria-pressed={!!favorite}
            aria-label={
              favorite
                ? `Desfavoritar ${product.name}`
                : `Favoritar ${product.name}`
            }
            className="absolute right-1.5 top-1.5 flex h-11 w-11 items-center justify-center rounded-full bg-white/90 shadow-[0_2px_8px_rgba(0,0,0,0.14)] active:scale-90"
          >
            <Heart
              size={20}
              aria-hidden
              className={favorite ? "fill-[var(--accent)] text-[var(--accent)]" : "text-[#6b6660]"}
            />
          </button>
        )}
        {inCartQty > 0 && (
          <span
            className={`absolute right-2.5 flex h-7 min-w-7 items-center justify-center rounded-full bg-[#128c4b] px-1.5 text-[13px] font-black text-white ${
              onToggleFavorite ? "top-[52px]" : "top-2.5"
            }`}
          >
            {inCartQty}
          </span>
        )}
      </div>

      <div className="flex flex-1 flex-col px-3.5 pb-3.5 pt-1">
        <button type="button" onClick={onOpen} className="text-left" aria-label={`Ver ${product.name}`}>
          <h2 className="line-clamp-4 min-h-[70px] text-sm font-bold leading-[1.25]">
            {product.name}
          </h2>
        </button>
        {product.brand && (
          <p className="mt-0.5 text-[12px] font-bold uppercase tracking-wide text-[var(--dim)]">
            {product.brand}
          </p>
        )}
        {product.reviewCount > 0 && product.reviewAverage !== null && (
          <p className="mt-1 flex items-center gap-1.5">
            <Stars rating={product.reviewAverage} size={13} />
            <span className="text-[12px] font-bold">
              {product.reviewAverage.toLocaleString("pt-BR", { minimumFractionDigits: 1 })}
            </span>
            <span className="text-[12px] font-medium text-[var(--dim)]">
              ({product.reviewCount})
            </span>
          </p>
        )}
        {flavors.length > 1 && (
          <p className="mt-0.5 text-[12px] font-medium text-[var(--dim)]">
            {flavors.length} sabores pra escolher
          </p>
        )}
        {flavors.length === 1 && (
          <p className="mt-0.5 text-[12px] font-medium text-[var(--dim)]">Sabor {flavors[0]}</p>
        )}
        <div className="mt-auto pt-2">
          {(hasPromo || partnerPct > 0) && (
            <span className="block text-[13px] text-[var(--dim)] line-through">
              {brl(product.priceCents)}
            </span>
          )}
          {/* Mesma hierarquia da página do produto: Pix em destaque, preço
              cheio parcelado menor embaixo, selo de desconto no topo
              da foto. */}
          {(() => {
            const pixDiscount = outOfStock ? 0 : pixDiscountFor(price, settings);
            const installment = outOfStock ? null : installmentFor(price, settings);
            if (pixDiscount > 0) {
              return (
                <>
                  <span className="flex flex-wrap items-baseline gap-x-1.5">
                    <span className="font-display text-[21px] font-black leading-none text-[#128c4b]">
                      {brl(price - pixDiscount)}
                    </span>
                    <span className="text-[12px] font-bold text-[#128c4b]">
                      {partnerPct > 0 ? "no Pix com o cupom" : `no Pix (-${settings.paymentConditions.pixDiscountPercent}%)`}
                    </span>
                  </span>
                  <span className="mt-1 block text-[12px] font-medium leading-snug text-[var(--dim)]">
                    ou{" "}
                    <span className="text-[13.5px] font-bold text-[#3d3833]">
                      {brl(price)}
                    </span>{" "}
                    {installment
                      ? `em até ${installment.count}x de ${brl(installment.valueCents)} sem juros`
                      : "sem o desconto à vista"}
                  </span>
                </>
              );
            }
            return (
              <>
                <span
                  className={`block font-display text-[21px] font-black leading-none ${
                    hasPromo ? "text-[var(--accent)]" : ""
                  }`}
                >
                  {brl(price)}
                </span>
                {installment && (
                  <span className="mt-1 block text-[12px] font-medium leading-snug text-[var(--dim)]">
                    ou {installment.count}x de {brl(installment.valueCents)} sem juros
                  </span>
                )}
              </>
            );
          })()}
          {partnerNote && !partnerPct && PARTNER_ON && (
            <p className="mt-1 text-[12px] font-medium text-[var(--dim)]">Não entra no cupom</p>
          )}
          {!outOfStock && product.stock !== null && product.stock > 0 && product.stock <= 5 && (
            <p className="mt-1 text-[12px] font-bold text-[var(--accent)]">
              {product.stock === 1 ? "Última unidade" : `Últimas ${product.stock} unidades`}
            </p>
          )}
          {(() => {
            // Selinho do "Leve mais, pague menos" (Fernando 18/12, no
            // lugar de banner na home): só nos produtos selecionados.
            const tiers = outOfStock ? [] : qtyTiersFor(product);
            if (tiers.length === 0) return null;
            const top = tiers[tiers.length - 1]!;
            return (
              <span className="mt-1.5 inline-flex items-center gap-1 whitespace-nowrap rounded-full bg-[#fff6d6] px-2 py-0.5 text-[11.5px] font-extrabold leading-tight text-[#5c4300]">
                <TicketPercent size={13} className="shrink-0 text-[#d90429]" aria-hidden />
                Leve {tiers[0]!.min}+ · até -{top.pct}%
              </span>
            );
          })()}
          {outOfStock && configAvise()?.ativo && configAvise()?.lista ? <AvisemeNoCartao product={product} sabores={flavors.length} onOpen={onOpen} /> : <button
            type="button"
            onClick={onOpen}
            data-comprar
            aria-label={
              outOfStock
                ? `Ver ${product.name} (esgotado)`
                : `Comprar ${product.name}`
            }
            className={`mt-2.5 flex min-h-12 w-full items-center justify-center gap-1.5 rounded-xl font-display text-[15px] font-extrabold uppercase tracking-wide text-white active:brightness-90 ${
              outOfStock ? "bg-[#6b6660]" : "bg-[var(--button)]"
            }`}
          >
            {outOfStock ? (
              "Esgotado"
            ) : (
              <>
                <ShoppingCart size={18} strokeWidth={2.5} aria-hidden />
                Comprar
              </>
            )}
          </button>}
        </div>
      </div>
    </article>
  );
}
