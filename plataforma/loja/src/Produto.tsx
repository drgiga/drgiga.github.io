// Página do produto: galeria, sabores, preço, leve mais pague menos, "Turbine seu resultado", descrição, avaliações e compartilhar.
import { useEffect, useMemo, useRef, useState, type FormEvent } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Check, ChevronLeft, Bell, CreditCard, MessageCircle, Package, Plus, QrCode, Share2, ShoppingCart, Star, TicketPercent, Zap } from "lucide-react";
import { api } from "./api";
import { effectivePrice, installmentFor, lessPercent, pixDiscountFor, qtyPercentFor, qtyTiersFor, qtyUnitPrice, variantOf } from "./contas";
import { toggleWatch, removeWatch, onWatchesChange, takePreselect, ringBell } from "./shim/novidades";
import { avisoLigado, conferirAvisos, configAvise } from "./shim/aviseme";
import { AvisemeSheet } from "./Aviseme";
import {
  brl, FIELDS, flavorImage, flavorOptions, flavorStock, groupCategoryOf, helpUrl, inStorefront, inSubcategory, isOutOfStock, mainCategoryOf, PARTNER, partnerPctFor, type Product,
  PRODUCT_IMAGES, productImage, QuantityStepper, type Settings, subcategoryOf, TAXONOMY, visitPrice, whatsappLinkProps, whatsappUrl,
} from "./comum";
import {
  categoryLabelOf, CleanFormulaSeal, discountPercent, PATH_ROUTES, ProductBadges, productSlug, readViewedProducts, Stars, VIEWED_KEY,
} from "./cartao";

// "Leve junto" (18/12/2026): par certo pra cada tipo de produto, com o
// motivo em poucas palavras. Só produtos reais com estoque e foto.
const LEVE_JUNTO_PAIRS: { from: RegExp; pairs: { cats: string[]; why: string }[] }[] = [
  { from: /^peso-(termogenico|cafeina)/, pairs: [
    { cats: ["proteinas-zero-lactose", "proteinas-whey"], why: "Segura o músculo na dieta" },
    { cats: ["peso-picolinato-cromo"], why: "Ajuda a controlar a fome" },
    { cats: ["saude-multivitaminico", "saude-vitaminas"], why: "Vitaminas em dia" },
    { cats: ["peso-diuretico"], why: "Menos inchaço" } ] },
  { from: /^peso-/, pairs: [
    { cats: ["peso-termogenico"], why: "Acelera a queima" },
    { cats: ["proteinas-zero-lactose", "proteinas-whey"], why: "Segura o músculo na dieta" },
    { cats: ["saude-multivitaminico"], why: "Vitaminas em dia" } ] },
  { from: /^proteinas-/, pairs: [
    { cats: ["amino-creatina"], why: "Mais força e volume" },
    { cats: ["energia-pre-treino"], why: "Mais gás no treino" },
    { cats: ["saude-multivitaminico", "saude-vitaminas"], why: "Vitaminas em dia" } ] },
  { from: /^amino-creatina/, pairs: [
    { cats: ["proteinas-whey", "proteinas-zero-lactose"], why: "Proteína pro músculo" },
    { cats: ["energia-pre-treino"], why: "Mais gás no treino" },
    { cats: ["saude-multivitaminico", "saude-vitaminas"], why: "Vitaminas em dia" } ] },
  { from: /^amino-/, pairs: [
    { cats: ["amino-creatina"], why: "Mais força e volume" },
    { cats: ["proteinas-whey", "proteinas-zero-lactose"], why: "Proteína pro músculo" },
    { cats: ["energia-pre-treino"], why: "Mais gás no treino" } ] },
  { from: /^energia-/, pairs: [
    { cats: ["amino-creatina"], why: "Mais força e volume" },
    { cats: ["proteinas-whey"], why: "Recuperação pós-treino" },
    { cats: ["amino-aminoacidos"], why: "Menos fadiga" } ] },
  { from: /^saude-/, pairs: [
    { cats: ["saude-multivitaminico"], why: "Vitaminas em dia" },
    { cats: ["saude-omega-3"], why: "Coração e articulações" },
    { cats: ["saude-magnesio"], why: "Músculo e sono" } ] },
  { from: /^snacks-/, pairs: [
    { cats: ["proteinas-whey"], why: "Proteína do dia a dia" },
    { cats: ["snacks-barrinhas"], why: "Lanche prático" } ] },
  { from: /^hormonal-/, pairs: [
    { cats: ["amino-creatina"], why: "Mais força e volume" },
    { cats: ["proteinas-whey"], why: "Proteína pro músculo" },
    { cats: ["hormonal-zma", "saude-magnesio"], why: "Sono e recuperação" } ] },
];
function leveJunto(
  products: Product[],
  product: Product,
  settings: Settings,
): { product: Product; flavor: string; why: string }[] {
  const rule = LEVE_JUNTO_PAIRS.find((r) => r.from.test(String(product.category)));
  if (!rule) return [];
  const used = new Set<number>([product.id]);
  const out: { product: Product; flavor: string; why: string }[] = [];
  for (const pair of rule.pairs) {
    if (out.length >= 3) break;
    const catIndex = (p: Product) => pair.cats.findIndex((key) => inSubcategory(p, key));
    const pick = products
      .filter(
        (p) =>
          !used.has(p.id) &&
          groupCategoryOf(p.category) !== groupCategoryOf(product.category) &&
          catIndex(p) !== -1 &&
          !/sach|dose|salgad/i.test(p.name) &&
          inStorefront(p, settings) &&
          !isOutOfStock(p),
      )
      .map((p) => {
        const fl = flavorOptions(p).filter((f) => {
          const st = flavorStock(p, f);
          return st === null || st > 0;
        });
        return flavorOptions(p).length > 0 && fl.length === 0 ? null : { p, flavor: fl[0] ?? "" };
      })
      .filter((x): x is { p: Product; flavor: string } => x !== null)
      .sort(
        (a, b) =>
          catIndex(a.p) - catIndex(b.p) ||
          Number(b.p.bestSeller) - Number(a.p.bestSeller) ||
          effectivePrice(a.p, a.flavor) - effectivePrice(b.p, b.flavor),
      )[0];
    if (pick) {
      used.add(pick.p.id);
      out.push({ product: pick.p, flavor: pick.flavor, why: pair.why });
    }
  }
  return out;
}

// Descrição em menus (18/12/2026): descricoes.json traz tópicos em
// <section data-secao="Título">…</section>; sem isso, vira um menu só.
function descriptionSections(htmlText: string): { title: string; html: string }[] {
  const out: { title: string; html: string }[] = [];
  const re = /<section data-secao="([^"]+)">([\s\S]*?)<\/section>/g;
  let m: RegExpExecArray | null;
  while ((m = re.exec(htmlText))) if (m[2].trim()) out.push({ title: m[1], html: m[2] });
  return out.length ? out : [{ title: "Descrição", html: htmlText }];
}

function rememberViewedProduct(id: number) {
  try {
    const next = [id, ...readViewedProducts().filter((x) => x !== id)].slice(0, 12);
    window.localStorage.setItem(VIEWED_KEY, JSON.stringify(next));
  } catch {
    // ignore
  }
}

function productGallery(p: Product): string[] {
  const bundled = PRODUCT_IMAGES[p.sku];
  const urls = [...p.galleryUrls];
  if (bundled && !urls.includes(bundled)) urls.unshift(bundled);
  return urls;
}

// Compartilhar produto ou categoria: com o endereço público
// configurado no Gerenciar > Loja, manda o link direto; sem ele
// (site ainda não público), copia o texto com o caminho do endereço,
// já pronto pra quando o link sair. Nunca usa o endereço interno do
// Muse, que não abre pra quem recebe. No celular usa o
// compartilhamento nativo quando existe. Devolve o recado pra tela
// ("" quando o compartilhamento nativo abriu ou a pessoa cancelou).
const PUBLIC_STORE_LINK = "https://claude.ai/artifact/MFMYFEs2aDuiCM1Rj21XwD";

async function shareStoreLink(
  settings: Settings,
  path: string,
  title: string,
  text: string,
): Promise<string> {
  // Site no Claude: o endereço público é o link do artifact e a
  // página vai no #nome (#produto-<slug>, #categoria-<chave>).
  const publicBase = (settings.publicStoreUrl.trim() || (PATH_ROUTES ? window.location.origin : PUBLIC_STORE_LINK)).replace(/\/+$/, "");
  const shareUrl = /claude\.ai/.test(publicBase)
    ? `${publicBase}#${path.replace(/^\//, "").replace("/", "-")}`
    : `${publicBase}${path.replace(/\/?$/, "/")}`;
  if (navigator.share) {
    try {
      await navigator.share({
        title,
        text,
        ...(shareUrl ? { url: shareUrl } : {}),
      });
      return "";
    } catch (err) {
      if ((err as { name?: string } | null)?.name === "AbortError") return "";
      // Compartilhamento nativo falhou: cai pra cópia abaixo.
    }
  }
  try {
    await navigator.clipboard.writeText(`${text}\n${shareUrl ?? path}`);
    return "Copiado pra compartilhar!";
  } catch {
    return `Endereço: ${shareUrl ?? path}`;
  }
}

// Avaliações na página do produto (15/12/2026): nasce vazia, sem
// nenhuma avaliação inventada — "seja o primeiro a avaliar". O
// cliente envia nome + estrelas + comentário sem login; a avaliação
// fica pendente e só aparece depois que o Fernando aprova no
// Gerenciar > Avaliações. Média/contagem contam só as aprovadas.
function ProductReviews({ product }: { product: Product }) {
  const queryClient = useQueryClient();
  const reviews = useQuery({
    queryKey: ["reviews", product.id],
    queryFn: () => api.listProductReviews({ productId: product.id }),
  });
  const [name, setName] = useState("");
  const [rating, setRating] = useState(0);
  const [comment, setComment] = useState("");
  const [error, setError] = useState("");
  const [sent, setSent] = useState(false);
  const submit = useMutation({
    mutationFn: async () =>
      await api.submitReview({
        productId: product.id,
        customerName: name.trim(),
        rating,
        comment: comment.trim(),
      }),
    onSuccess: () => {
      setSent(true);
      setError("");
      queryClient.invalidateQueries({ queryKey: ["reviews", product.id] });
    },
    onError: (err) =>
      setError(
        err instanceof Error && err.message
          ? err.message
          : "Não deu pra enviar agora. Tente de novo.",
      ),
  });
  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    if (!name.trim()) {
      setError("Me diz seu nome pra assinar a avaliação.");
      return;
    }
    if (rating < 1) {
      setError("Toque nas estrelas pra dar sua nota.");
      return;
    }
    setError("");
    submit.mutate();
  };
  const data = reviews.data;
  const inputCls =
    "mt-1.5 min-h-[52px] w-full rounded-2xl border-2 border-[var(--border)] px-4 py-3 text-base outline-none focus:border-black";

  return (
    <section aria-label="Avaliações de clientes" className="mt-12 max-w-3xl">
      <h2 className="font-display text-lg font-extrabold uppercase">
        Avaliações de clientes
      </h2>
      {reviews.isPending && (
        <p className="mt-2 text-sm text-[var(--dim)]">Carregando avaliações…</p>
      )}
      {data && data.count > 0 && data.average !== null ? (
        <>
          <p className="mt-2 flex flex-wrap items-center gap-2">
            <Stars rating={data.average} size={18} />
            <strong className="font-display text-lg font-black">
              {data.average.toLocaleString("pt-BR", { minimumFractionDigits: 1 })}
            </strong>
            <span className="text-sm text-[var(--dim)]">
              ({data.count} {data.count === 1 ? "avaliação" : "avaliações"})
            </span>
          </p>
          <ul className="mt-4 flex flex-col divide-y divide-[var(--border)] border-y border-[var(--border)]">
            {data.reviews.map((review) => (
              <li key={review.id} className="py-3.5">
                <p className="flex flex-wrap items-center gap-2">
                  <Stars rating={review.rating} />
                  <strong className="text-sm">{review.customerName}</strong>
                  <span className="text-xs text-[var(--dim)]">
                    {new Date(review.createdAt).toLocaleDateString("pt-BR")}
                  </span>
                </p>
                {review.comment && (
                  <p className="mt-1.5 text-[15px] leading-relaxed">{review.comment}</p>
                )}
              </li>
            ))}
          </ul>
        </>
      ) : data ? (
        <p className="mt-2 rounded-2xl bg-[var(--space-surface-alt)] px-4 py-3.5 text-sm font-medium">
          Ainda sem avaliações por aqui — seja o primeiro a avaliar este produto.
        </p>
      ) : null}

      {sent ? (
        <p
          role="status"
          className="mt-5 flex items-center gap-2 rounded-2xl bg-[#e3f4ea] px-4 py-3.5 text-sm font-bold text-[#0b7a3e]"
        >
          <Check size={17} strokeWidth={3} aria-hidden />
          Avaliação pronta, obrigado! Toque no botão abaixo pra mandar pra loja no WhatsApp. Ela aparece aqui depois que a loja conferir.
        </p>
      ) : null}
      {sent ? (submit.data?.url ? (
        <a
          href={submit.data.url}
          {...whatsappLinkProps()}
          className="mt-3 inline-flex min-h-12 items-center gap-2 rounded-full bg-[#1fa855] px-6 font-display text-sm font-extrabold uppercase text-white"
        >
          <MessageCircle size={18} aria-hidden /> Enviar avaliação no WhatsApp
        </a>
      ) : null) : (
        <form onSubmit={handleSubmit} className="mt-6 rounded-3xl border border-[var(--border)] p-4 sm:p-5">
          <h3 className="font-display text-base font-extrabold uppercase">
            Avaliar este produto
          </h3>
          <div className="mt-3">
            <span className="text-sm font-semibold" id={`review-stars-${product.id}`}>
              Sua nota
            </span>
            <div
              className="mt-1 flex items-center gap-1"
              role="radiogroup"
              aria-labelledby={`review-stars-${product.id}`}
            >
              {[1, 2, 3, 4, 5].map((star) => (
                <button
                  key={star}
                  type="button"
                  role="radio"
                  aria-checked={rating === star}
                  aria-label={`${star} ${star === 1 ? "estrela" : "estrelas"}`}
                  onClick={() => setRating(star)}
                  className="flex h-11 w-11 items-center justify-center rounded-full active:scale-90"
                >
                  <Star
                    size={28}
                    aria-hidden
                    className={
                      star <= rating ? "fill-[#f5a623] text-[#f5a623]" : "text-[#d8d2c9]"
                    }
                  />
                </button>
              ))}
              {rating > 0 && (
                <span className="ml-1 text-sm font-bold">{rating} de 5</span>
              )}
            </div>
          </div>
          <div className="mt-3">
            <label htmlFor={`review-name-${product.id}`} className="text-sm font-semibold">
              Seu nome
            </label>
            <input
              {...FIELDS.submitReview.customerName}
              id={`review-name-${product.id}`}
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Ex.: Maria S."
              autoComplete="name"
              className={inputCls}
            />
          </div>
          <div className="mt-3">
            <label htmlFor={`review-comment-${product.id}`} className="text-sm font-semibold">
              Comentário <span className="font-medium text-[var(--dim)]">(opcional)</span>
            </label>
            <textarea
              {...FIELDS.submitReview.comment}
              id={`review-comment-${product.id}`}
              value={comment}
              onChange={(e) => setComment(e.target.value)}
              placeholder="Conta como foi sua experiência com o produto…"
              rows={3}
              className={`${inputCls} min-h-[88px] resize-y`}
            />
          </div>
          {error && (
            <p role="alert" className="mt-3 text-sm font-bold text-[var(--accent)]">
              {error}
            </p>
          )}
          <button
            type="submit"
            disabled={submit.isPending}
            className="mt-4 flex min-h-[52px] w-full items-center justify-center gap-2 rounded-full bg-black font-display text-sm font-extrabold uppercase text-white active:scale-[0.99] disabled:opacity-60"
          >
            {submit.isPending ? "Enviando…" : "Enviar avaliação"}
          </button>
          <p className="mt-2 text-center text-xs text-[var(--dim)]">
            A avaliação aparece depois que a loja conferir.
          </p>
        </form>
      )}
    </section>
  );
}

// Página própria do produto (padrão Max Titanium/Growth, pedido do
// Fernando): tela cheia no lugar da vitrine, com voltar, endereço
// próprio pra compartilhar e uma decisão de cada vez — carrossel de
// fotos deslizável com pontinhos (galeria completa + fotos das
// variações; tocar num sabor desliza até a foto dele), preço do Pix
// em destaque, "Sabor: X"
// acima dos botões, quantidade visível, botão verde COMPRAR com
// total ao vivo e descrição completa. Sabor esgotado aparece
// esmaecido como indisponível (sem X nem riscado) e impossível de
// selecionar; produto todo esgotado ganha o destaque "Produto
// esgotado!". Adicionar ao pedido
// não sai da página: confirma no botão e a barra do pedido fixa
// aparece/atualiza embaixo, como nos sites grandes.
export function ProductPage({
  product,
  settings,
  onBack,
  onAdd,
  onOpenCart,
  products = [],
  onAddProduct,
}: {
  product: Product;
  settings: Settings;
  onBack: () => void;
  onAdd: (flavor: string, qty: number) => void;
  onOpenCart: () => void;
  products?: Product[];
  onAddProduct?: (product: Product, flavor: string, qty: number) => void;
}) {
  const options = flavorOptions(product);
  const [arrivedFlavor] = useState(() => takePreselect(product.id));
  const [selectedFlavor, setSelectedFlavor] = useState(
    arrivedFlavor && options.includes(arrivedFlavor)
      ? arrivedFlavor
      : options.length === 1 ? (options[0] ?? "") : "",
  );
  // "Chegou!" (prévia 19/12/2026): aviso de sabor esgotado salvo no aparelho.
  const [, setWatchTick] = useState(0);
  useEffect(() => onWatchesChange(() => setWatchTick((t) => t + 1)), []);
  const [watchNote, setWatchNote] = useState("");
  // Avise-me (27/12): com o painel respondendo, abre a janela que pede e-mail ou WhatsApp; desligado lá, o botão some.
  const [avisar, setAvisar] = useState<string | null>(null);
  const avise = configAvise(), semAvise = avise?.ativo === false;
  useEffect(() => {
    // só o que está esgotado agora: o que voltou continua guardado para o "Chegou!"
    void conferirAvisos(product.id, [...(isOutOfStock(product) ? [""] : []), ...product.variants.filter((v) => v.stock !== null && v.stock <= 0).map((v) => v.label)]);
  }, [product, !!avise]);
  const [qty, setQty] = useState(1);
  const [showPayInfo, setShowPayInfo] = useState(false);
  const [hint, setHint] = useState("");
  const [added, setAdded] = useState(false);
  const [shareFeedback, setShareFeedback] = useState("");
  // Carrossel de fotos deslizável (pedido do Fernando, 15/12/2026, no
  // lugar das miniaturas): galeria completa do produto + fotos das
  // variações, sem repetir. Foto grande ocupando a largura, arrastar
  // pro lado no celular e pontinhos indicadores embaixo (tocáveis).
  // Tocar num sabor desliza até a foto daquela variação; sabor sem
  // foto própria volta pra foto do pai (a primeira). Produto com uma
  // foto só mostra a foto única, sem pontinhos.
  const photos = (() => {
    const urls = [...productGallery(product)];
    const main = productImage(product);
    if (main && !urls.includes(main)) urls.unshift(main);
    for (const variant of product.variants) {
      if (variant.imageUrl && !urls.includes(variant.imageUrl)) {
        urls.push(variant.imageUrl);
      }
    }
    return urls;
  })();
  const initialPhotoIndex = (() => {
    if (options.length !== 1) return 0;
    const url = variantOf(product, options[0] ?? "")?.imageUrl;
    const index = url ? photos.indexOf(url) : -1;
    return index >= 0 ? index : 0;
  })();
  const [photoIndex, setPhotoIndex] = useState(initialPhotoIndex);
  const carouselRef = useRef<HTMLDivElement | null>(null);
  const scrollToPhoto = (index: number, smooth = true) => {
    const el = carouselRef.current;
    if (!el) return;
    const reduceMotion = window.matchMedia(
      "(prefers-reduced-motion: reduce)",
    ).matches;
    el.scrollTo({
      left: index * el.clientWidth,
      behavior: smooth && !reduceMotion ? "smooth" : "auto",
    });
  };
  const goToPhoto = (index: number) => {
    setPhotoIndex(index);
    scrollToPhoto(index);
  };
  // Abre já na foto inicial (sabor único com foto própria), sem deslize.
  useEffect(() => {
    if (initialPhotoIndex > 0) scrollToPhoto(initialPhotoIndex, false);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [product.id]);

  // Página nova abre no topo, como nos sites normais — mesmo vindo
  // de uma vitrine bem rolada (a posição dela fica guardada no App
  // pra volta).
  useEffect(() => {
    const scroller =
      document.querySelector<HTMLElement>("[data-generated-space-root]") ??
      document.scrollingElement;
    if (scroller) scroller.scrollTop = 0;
  }, [product.id]);

  // Pré-carrega as fotos do carrossel pra deslizar sem piscar.
  useEffect(() => {
    for (const url of photos) {
      const preload = new Image();
      preload.src = url;
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [product.id]);
  const plainPrice = effectivePrice(product, selectedFlavor);
  const price = visitPrice(product, selectedFlavor);
  const partnerPct = partnerPctFor(product);
  const variant = selectedFlavor ? variantOf(product, selectedFlavor) : undefined;
  const basePrice = variant?.priceCents ?? product.priceCents;
  const hasPromo = price < basePrice;
  const outOfStock = isOutOfStock(product);
  const selectedStock = selectedFlavor
    ? flavorStock(product, selectedFlavor)
    : options.length === 0
      ? product.stock
      : null;
  const maxQty = selectedStock !== null && selectedStock > 0 ? Math.min(99, selectedStock) : 99;
  const canAdd = !outOfStock && selectedStock !== 0;
  // Hierarquia de preço da página (clareza estilo Max Titanium,
  // aprovada pelo Fernando): Pix é o preço principal em destaque,
  // preço cheio parcelado menor embaixo e o percentual do Pix
  // explícito. Esgotado mantém só o preço, como antes.
  const pixDiscount = outOfStock ? 0 : pixDiscountFor(price, settings);
  const installment = outOfStock ? null : installmentFor(price, settings);
  const lojaHelpUrl = helpUrl(settings.whatsappNumber);
  const mainCategory = TAXONOMY.find((m) => m.key === mainCategoryOf(product.category));
  const subcategoryLabel =
    mainCategory && mainCategory.subcategories.length > 1
      ? (subcategoryOf(groupCategoryOf(product.category))?.label ?? null)
      : null;

  // Descrição completa vem sob demanda (não pesa na lista do catálogo).
  const details = useQuery({
    queryKey: ["product-details", product.id],
    queryFn: () => api.getProductDetails({ id: product.id }),
    enabled: product.hasDescription,
  });

  const addedTimerRef = useRef<number | null>(null);
  useEffect(
    () => () => {
      if (addedTimerRef.current !== null) window.clearTimeout(addedTimerRef.current);
    },
    [],
  );

  const handleAdd = () => {
    if (added || !canAdd) return;
    if (options.length > 0 && !selectedFlavor) {
      setHint("Escolha um sabor pra continuar.");
      // Mostra os sabores (teste geral 18/12: no PC a lista ficava
      // fora da tela e só aparecia o aviso).
      flavorBoxRef.current?.scrollIntoView({ behavior: "smooth", block: "center" });
      return;
    }
    setHint("");
    onAdd(selectedFlavor, Math.min(qty, maxQty));
    setAdded(true);
    addedTimerRef.current = window.setTimeout(() => setAdded(false), 2600);
    // Igual Growth (pedido do Fernando 17/12): depois de adicionar, o
    // carrinho abre na aba lateral pro cliente ver o que entrou —
    // antes cada toque somava mais 1 sem ele perceber.
    window.setTimeout(onOpenCart, 450);
    // A barra do pedido aparece embaixo: se ela for cobrir o botão
    // recém-tocado (e o "Adicionado"), a página sobe um pouco.
    window.setTimeout(() => {
      const btn = buyButtonRef.current;
      if (!btn) return;
      const limit = window.innerHeight - 172;
      const bottom = btn.getBoundingClientRect().bottom;
      if (bottom > limit) window.scrollBy({ top: bottom - limit + 12, behavior: "smooth" });
    }, 150);
  };
  const buyButtonRef = useRef<HTMLButtonElement>(null);

  // Vistos recentemente (ideia 5, 17/12/2026): guarda no aparelho.
  useEffect(() => {
    rememberViewedProduct(product.id);
  }, [product.id]);

  // Barra de compra fixa no celular (ideia 1): aparece quando o botão
  // COMPRAR sai da tela pra cima (lendo a descrição), grudada em cima
  // do menu de baixo.
  const flavorBoxRef = useRef<HTMLFieldSetElement>(null);
  const [stickyBuy, setStickyBuy] = useState(false);
  const [navOffset, setNavOffset] = useState(0);
  useEffect(() => {
    // Rolagem (não IntersectionObserver): o botão pode ser recriado
    // ao trocar de sabor e o observador ficava preso no antigo.
    const check = () => {
      const btn = buyButtonRef.current;
      setStickyBuy(!!btn && btn.getBoundingClientRect().bottom < 0);
    };
    check();
    window.addEventListener("scroll", check, { passive: true });
    window.addEventListener("resize", check);
    return () => {
      window.removeEventListener("scroll", check);
      window.removeEventListener("resize", check);
    };
  }, [product.id]);
  useEffect(() => {
    if (!stickyBuy) return;
    const measure = () => {
      const nav = document.querySelector('nav[aria-label="Navegação principal"]');
      setNavOffset(nav ? Math.round(nav.getBoundingClientRect().height) : 0);
    };
    measure();
    const t = window.setInterval(measure, 500);
    return () => window.clearInterval(t);
  }, [stickyBuy]);
  const stickyBuyTap = () => {
    if (options.length > 0 && !selectedFlavor) {
      setHint("Escolha um sabor pra continuar.");
      flavorBoxRef.current?.scrollIntoView({ behavior: "smooth", block: "center" });
      return;
    }
    handleAdd();
  };

  // Avise-me (ideia 3): RETIRADO da tela em 17/12/2026 a pedido do
  // Fernando (não quer o cliente saindo da página); helpers mantidos.
  // Antes: sabor ou produto esgotado vira um pedido de
  // aviso pelo WhatsApp, na mesma aba (regra do Fernando).
  const notifyUrl = (flavor: string) =>
    whatsappUrl(
      settings.whatsappNumber,
      `Oi! Quero ser avisado(a) quando chegar: ${product.name}${flavor ? ` (sabor ${flavor})` : ""}.`,
    );
  const outFlavors = options.filter((f) => {
    const st = flavorStock(product, f);
    return st !== null && st <= 0;
  });

  // Compre junto (ideia 2): 2 produtos que combinam, já com sabor
  // disponível, pra levar tudo num toque.
  const buyTogether = useMemo(
    () =>
      outOfStock || !onAddProduct || products.length === 0
        ? []
        : leveJunto(products, product, settings),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [product.id, products.length],
  );
  const [togetherFlavor, setTogetherFlavor] = useState<Record<number, string>>({});
  const [togetherDone, setTogetherDone] = useState<Record<number, boolean>>({});
  const togetherFlavorOf = (x: (typeof buyTogether)[number]) =>
    togetherFlavor[x.product.id] ?? x.flavor;

  // Compartilhar o produto pelo endereço próprio dele
  // (/produto/<slug>) — mesmo caminho do Gerenciar > Estoque.
  const handleShare = async () => {
    const text = `${product.name} na Dr. Giga Suplementos — ${
      // quem recebe não tem o cupom desta visita: vai o preço normal
      pixDiscount > 0
        ? `${brl(plainPrice - pixDiscountFor(plainPrice, settings))} à vista no Pix`
        : brl(plainPrice)
    }${selectedFlavor ? ` (sabor ${selectedFlavor})` : ""}`;
    setShareFeedback(
      await shareStoreLink(
        settings,
        `/produto/${productSlug(product)}`,
        product.name,
        text,
      ),
    );
  };

  return (
    <main className="mx-auto max-w-5xl px-4 pb-44 pt-4">
      <div className="flex items-center justify-between gap-3">
        <button
          type="button"
          onClick={onBack}
          aria-label="Voltar"
          className="flex min-h-11 items-center gap-1 rounded-full border-2 border-black bg-white py-1 pl-2 pr-4 font-display text-sm font-extrabold active:scale-95"
        >
          <ChevronLeft size={19} aria-hidden /> Voltar
        </button>
        <button
          type="button"
          onClick={() => void handleShare()}
          aria-label={`Compartilhar ${product.name}`}
          className="flex min-h-11 items-center gap-1.5 rounded-full border-2 border-black bg-white px-4 font-display text-sm font-extrabold active:scale-95"
        >
          <Share2 size={17} aria-hidden /> Compartilhar
        </button>
      </div>
      {shareFeedback && (
        <p role="status" className="mt-2 text-right text-sm font-bold text-[#128c4b]">
          {shareFeedback}
        </p>
      )}

      <div className="mt-4 grid gap-6 lg:grid-cols-2 lg:gap-10">
        <div>
          <div className="relative overflow-hidden rounded-3xl border border-[var(--border)] bg-white">
            {photos.length > 0 ? (
              <div
                ref={carouselRef}
                role="group"
                aria-label={`Fotos de ${product.name}`}
                onScroll={(event) => {
                  const el = event.currentTarget;
                  if (el.clientWidth === 0) return;
                  const index = Math.round(el.scrollLeft / el.clientWidth);
                  const clamped = Math.max(
                    0,
                    Math.min(photos.length - 1, index),
                  );
                  if (clamped !== photoIndex) setPhotoIndex(clamped);
                }}
                className={`no-scrollbar flex snap-x snap-mandatory ${
                  photos.length > 1 ? "overflow-x-auto" : "overflow-hidden"
                }`}
              >
                {photos.map((url, index) => {
                  const flavorOfPhoto = product.variants.find(
                    (v) => v.imageUrl === url,
                  )?.label;
                  return (
                    <div
                      key={`${url}-${index}`}
                      className="h-[320px] w-full shrink-0 snap-center sm:h-[400px] lg:h-[500px]"
                    >
                      <img
                        src={url}
                        alt={
                          flavorOfPhoto
                            ? `${product.name}, sabor ${flavorOfPhoto}`
                            : product.name
                        }
                        draggable={false}
                        className={`h-full w-full select-none object-contain p-5 ${outOfStock ? "opacity-50 grayscale" : ""}`}
                      />
                    </div>
                  );
                })}
              </div>
            ) : (
              <div className="flex h-[320px] w-full items-center justify-center bg-[var(--space-surface-alt)] sm:h-[400px] lg:h-[500px]">
                <Package size={64} className="text-[var(--dim)]" aria-hidden />
              </div>
            )}
            <ProductBadges product={product} flavor={selectedFlavor} settings={settings} />
            <CleanFormulaSeal product={product} big />
            {photos.length > 1 && (
              <div
                className="absolute inset-x-0 bottom-2 flex items-center justify-center gap-1"
                role="group"
                aria-label="Escolher foto do produto"
              >
                {photos.map((url, index) => (
                  <button
                    key={`${url}-${index}`}
                    type="button"
                    onClick={() => goToPhoto(index)}
                    aria-current={photoIndex === index ? "true" : undefined}
                    aria-label={`Foto ${index + 1} de ${photos.length} de ${product.name}`}
                    className="flex h-8 min-w-8 items-center justify-center"
                  >
                    <span
                      aria-hidden
                      className={`h-2 rounded-full transition-all ${
                        photoIndex === index
                          ? "w-6 bg-black"
                          : "w-2 bg-black/25"
                      }`}
                    />
                  </button>
                ))}
              </div>
            )}
          </div>
        </div>

        <div>
          <p className="text-[13px] font-semibold text-[var(--dim)]">
            Início
            {mainCategory ? ` › ${mainCategory.label}` : ""}
            {subcategoryLabel ? ` › ${subcategoryLabel}` : ""}
          </p>
          <h1 className="mt-1.5 text-2xl font-extrabold leading-snug sm:text-[28px]">
            {product.name}
          </h1>
          <p className="mt-1 text-sm font-medium text-[var(--dim)]">
            {product.brand ? `${product.brand} · ` : ""}
            {categoryLabelOf(product.category)}
          </p>

          <div className="mt-3">
            {pixDiscount > 0 ? (
              <>
                {/* Igual Growth (Fernando, 18/12): riscado + selo, "A partir
                    de:" com o Pix, parcelas e link Formas de pagamento. */}
                {hasPromo && (
                  <div className="flex items-center gap-2">
                    <span className="text-[15px] font-medium text-[var(--dim)] line-through">{brl(basePrice)}</span>
                    {basePrice > price && (
                      <span className="rounded-full bg-[#128c4b] px-2.5 py-0.5 text-[13px] font-extrabold text-white">
                        -{partnerPct > 0 ? String(partnerPct).replace(".", ",") : (discountPercent(basePrice, price - pixDiscount) ?? 0)}%
                      </span>
                    )}
                  </div>
                )}
                <p className="mt-1.5 text-[15px] font-bold text-[#4a4a4a]">A partir de:</p>
                <p className="font-display text-[40px] font-black leading-none text-[#128c4b]">
                  {brl(price - pixDiscount)}
                </p>
                {partnerPct > 0 && (
                  <p className="mt-1.5 flex items-center gap-1.5 text-[14px] font-bold text-[#128c4b]">
                    <TicketPercent size={16} aria-hidden /> no Pix com o cupom {PARTNER?.code}
                  </p>
                )}
                <p className="mt-2 text-[14.5px] leading-snug text-[#4a4a4a]">
                  {installment ? (
                    <>
                      Ou a partir de <strong>{brl(price)}</strong> em até <strong>{installment.count}x</strong> de{" "}
                      <strong>{brl(installment.valueCents)}</strong> sem juros.
                    </>
                  ) : (
                    <>
                      Ou <strong>{brl(price)}</strong> no cartão.
                    </>
                  )}
                </p>
                <button
                  type="button"
                  onClick={() => setShowPayInfo((v) => !v)}
                  aria-expanded={showPayInfo}
                  className="mt-1 text-[14.5px] font-medium text-[#2a6fb0] underline underline-offset-2"
                >
                  Formas de pagamento
                </button>
                {showPayInfo && (
                  <ul className="mt-2 flex flex-col gap-1.5 rounded-xl border border-[var(--border)] bg-white p-3 text-[13.5px]">
                    <li className="flex items-center justify-between gap-3">
                      <span className="flex items-center gap-1.5">
                        <QrCode size={15} className="shrink-0 text-[#128c4b]" aria-hidden /> Pix ou dinheiro (-{settings.paymentConditions.pixDiscountPercent}%)
                      </span>
                      <strong className="text-[#128c4b]">{brl(price - pixDiscount)}</strong>
                    </li>
                    {installment &&
                      Array.from({ length: installment.count }, (_, i) => i + 1).map((n) => (
                        <li key={n} className="flex items-center justify-between gap-3">
                          <span>Cartão {n}x sem juros</span>
                          <span>
                            {n}x de <strong>{brl(Math.round(price / n))}</strong>
                          </span>
                        </li>
                      ))}
                    {!installment && (
                      <li className="flex items-center justify-between gap-3">
                        <span>Cartão</span>
                        <strong>{brl(price)}</strong>
                      </li>
                    )}
                  </ul>
                )}
              </>
            ) : (
              <>
                <p
                  className={`font-display text-[34px] font-black leading-none ${
                    hasPromo ? "text-[var(--accent)]" : ""
                  }`}
                >
                  {brl(price)}
                </p>
                {installment && (
                  <p className="mt-1.5 flex items-center gap-1.5 text-sm text-[var(--dim)]">
                    <CreditCard size={15} className="shrink-0" aria-hidden />
                    ou em até {installment.count}x de {brl(installment.valueCents)} sem
                    juros no cartão
                  </p>
                )}
              </>
            )}
          </div>

          {(() => {
            // Leve mais, pague menos (prévia 18/12): tabela de preço por
            // quantidade, estilo Mercado Livre/Drogasil. Tocar numa
            // linha já põe a quantidade no seletor.
            const tiers = outOfStock ? [] : qtyTiersFor(product, selectedFlavor);
            if (tiers.length === 0) return null;
            const rows = [{ min: 1, pct: 0 }, ...tiers];
            const activePct = qtyPercentFor(product, qty, selectedFlavor);
            const pixPct = settings.paymentConditions.visible ? settings.paymentConditions.pixDiscountPercent : 0;
            return (
              <section aria-label="Desconto por quantidade" className="mt-4 overflow-hidden rounded-2xl border-2 border-[#d90429]/15 bg-white">
                <header className="flex items-center gap-2 bg-[#d90429] px-3.5 py-1.5 text-white">
                  <TicketPercent size={18} className="shrink-0" aria-hidden />
                  <span className="font-display text-[15px] font-black uppercase tracking-wide">Leve mais, pague menos</span>
                </header>
                <ul>
                  {rows.map((r, i) => {
                    const next = rows[i + 1];
                    const label = next && next.min > r.min + 1 ? `${r.min} a ${next.min - 1} un.` : !next && i > 0 ? `${r.min} ou mais` : `${r.min} ${r.min === 1 ? "unidade" : "unidades"}`;
                    const unit = qtyUnitPrice(price, r.pct);
                    const unitPix = lessPercent(unit, pixPct);
                    const isActive = r.pct === activePct && (r.pct > 0 || qty < (tiers[0]?.min ?? 2));
                    const pixOne = lessPercent(price, pixPct);
                    const save = (pixOne - unitPix) * r.min;
                    return (
                      <li key={r.min} className="border-t border-[var(--border)] first:border-t-0">
                        <button
                          type="button"
                          onClick={() => setQty(Math.min(r.min, maxQty))}
                          aria-pressed={isActive}
                          className={`flex w-full items-center gap-2.5 px-3.5 py-2 text-left transition-colors ${isActive ? "bg-[#fff6d6]" : "active:bg-[var(--space-surface-alt)]"}`}
                        >
                          <span className={`flex h-5 w-5 shrink-0 items-center justify-center rounded-full border-2 ${isActive ? "border-[#d90429]" : "border-[#c9c9c9]"}`}>
                            {isActive && <span className="h-2.5 w-2.5 rounded-full bg-[#d90429]" />}
                          </span>
                          <span className="min-w-0 flex-1 leading-tight">
                            <span className="flex items-center gap-1.5 whitespace-nowrap text-[15px] font-extrabold">
                              {label}
                              {r.pct > 0 && (
                                <span className="rounded-full bg-[#128c4b] px-1.5 py-0.5 text-[11.5px] font-extrabold leading-none text-white">-{r.pct}%</span>
                              )}
                            </span>
                            {save > 0 ? (
                              <span className="block whitespace-nowrap text-[12px] font-semibold text-[#128c4b]">Economize {brl(save)}</span>
                            ) : (
                              <span className="block text-[12px] text-[var(--dim)]">Preço normal</span>
                            )}
                          </span>
                          <span className="shrink-0 text-right leading-tight">
                            <span className="block whitespace-nowrap">
                              <span className="font-display text-[17px] font-black text-[#128c4b]">{brl(unitPix)}</span>
                              <span className="ml-1 text-[11px] font-bold text-[#128c4b]">Pix</span>
                            </span>
                            <span className="block whitespace-nowrap text-[11px] text-[var(--dim)]">ou {brl(unit)} no cartão</span>
                          </span>
                        </button>
                      </li>
                    );
                  })}
                </ul>
                <p className="border-t border-[var(--border)] bg-[#fafafa] px-3.5 py-1.5 text-[11.5px] leading-snug text-[var(--dim)]">
                  Preço por unidade. {pixPct > 0 ? `No Pix já com os ${pixPct}% à vista. ` : ""}Sabores do mesmo produto somam.
                </p>
              </section>
            );
          })()}

          {outOfStock ? (
            <>
              <p
                role="status"
                className="mt-4 rounded-2xl bg-[var(--accent)] px-4 py-3 text-center font-display text-lg font-black uppercase tracking-wide text-white"
              >
                Produto esgotado!
              </p>
              {!semAvise && (() => {
                const on = avisoLigado(product.id, "");
                return (
                  <>
                    <button
                      type="button"
                      onClick={(e) => {
                        if (avise) return setAvisar("");
                        const nowOn = toggleWatch(product.id, "");
                        ringBell(e.currentTarget.querySelector(".nx-bell"));
                        setWatchNote(nowOn ? "Pronto! Quando voltar, o site te mostra aqui mesmo." : "");
                      }}
                      className="mt-3 flex min-h-12 w-full items-center justify-center rounded-2xl border-2 border-[var(--border)] bg-white"
                    >
                      <span className="nx-bell" data-on={on ? "" : undefined} style={{ fontSize: 13, padding: "6px 12px" }}>
                        {on ? <Check aria-hidden /> : <Bell aria-hidden />}
                        {on ? (avise ? "Aviso ligado" : "Aviso ligado · te mostro quando chegar") : "Avise-me quando chegar"}
                      </span>
                    </button>
                    {watchNote && <p className="nx-note" role="status">{watchNote}</p>}
                  </>
                );
              })()}
            </>
          ) : selectedStock !== null && selectedStock > 0 && selectedStock <= 5 ? (
            <p className={`mt-2 text-sm font-bold text-[var(--accent)] ${selectedStock <= 3 ? "nx-lowline" : ""}`}>
              {selectedStock <= 3 && <span className="nx-dot" aria-hidden />}
              {selectedStock === 1 ? "Última unidade" : `Últimas ${selectedStock} unidades`}
              {selectedFlavor ? ` do sabor ${selectedFlavor}` : ""}.
            </p>
          ) : null}

          {options.length > 0 && (
            <fieldset ref={flavorBoxRef} className="mt-5 scroll-mt-40">
              {/* Rótulo do sabor escolhido acima dos botões (clareza
                  estilo Max Titanium): "Sabor: Morango", nome em
                  negrito atualizando ao tocar em outro sabor — a foto
                  troca junto, como já fazia. */}
              <legend className="text-base" aria-live="polite">
                {selectedFlavor ? (
                  <>
                    <span className="font-semibold">Sabor:</span>{" "}
                    <strong className="font-black">{selectedFlavor}</strong>
                  </>
                ) : (
                  <span className="font-extrabold">Escolha o sabor</span>
                )}
              </legend>
              <div className="mt-2.5 grid grid-cols-2 gap-2">
                {options.map((flavor) => {
                  const isSelected = selectedFlavor === flavor;
                  const stock = flavorStock(product, flavor);
                  const flavorOut = stock !== null && stock <= 0;
                  const watching = avisoLigado(product.id, flavor);
                  const arrived = !flavorOut && (watching || arrivedFlavor === flavor);
                  const low = !flavorOut && stock !== null && stock > 0 && stock <= 3;
                  return (
                    <button
                      key={flavor}
                      type="button"
                      onClick={(e) => {
                        if (flavorOut) {
                          if (semAvise) return;
                          if (avise) return setAvisar(flavor);
                          const nowOn = toggleWatch(product.id, flavor);
                          ringBell(e.currentTarget.querySelector(".nx-bell"));
                          setWatchNote(
                            nowOn
                              ? `Pronto! Quando ${flavor} voltar, o site te mostra aqui mesmo.`
                              : "",
                          );
                          return;
                        }
                        if (watching) removeWatch(product.id, flavor);
                        // Tocar de novo no sabor escolhido desmarca
                        // (pedido do Fernando, 17/12/2026); sabor único fica.
                        if (isSelected && options.length > 1) {
                          setSelectedFlavor("");
                          setQty(1);
                          return;
                        }
                        setSelectedFlavor(flavor);
                        setQty(1);
                        setHint("");
                        // O carrossel desliza até a foto do sabor;
                        // sem foto própria, volta pra foto do pai.
                        const flavorPhoto =
                          variantOf(product, flavor)?.imageUrl ?? null;
                        const target = flavorPhoto
                          ? photos.indexOf(flavorPhoto)
                          : 0;
                        goToPhoto(target >= 0 ? target : 0);
                      }}
                      aria-pressed={isSelected}
                      aria-label={
                        flavorOut
                          ? `Sabor ${flavor} de ${product.name}, esgotado${semAvise ? "" : watching ? ". Aviso ligado" : ". Toque pra ser avisado quando chegar"}`
                          : `Sabor ${flavor} de ${product.name}${low ? `, últimas ${stock}` : ""}${arrived ? ", chegou" : ""}`
                      }
                      className={`relative flex min-h-[52px] items-center justify-between gap-2 overflow-hidden rounded-2xl border-2 px-3.5 py-2 text-left text-[15px] font-bold leading-tight ${
                        flavorOut
                          ? "nx-out border-[var(--border)] bg-[var(--space-surface-alt)] text-[var(--dim)]"
                          : arrived && !isSelected
                            ? "nx-arrived border-[#00a651] bg-white"
                          : isSelected
                            ? "border-black bg-black text-white"
                            : "border-[var(--border)] bg-white"
                      }`}
                    >
                      <span>
                        <span className={flavorOut ? "nx-name" : undefined}>{flavor}</span>
                        {flavorOut && !semAvise && (
                          <span className="nx-bell" data-on={watching ? "" : undefined} style={{ display: "flex", width: "fit-content" }}>
                            {watching ? <Check aria-hidden /> : <Bell aria-hidden />}
                            {watching ? "Aviso ligado" : "Avise-me"}
                          </span>
                        )}
                        {low && (
                          <span className="nx-low" style={{ display: "flex" }}>
                            <span className="nx-dot" aria-hidden />
                            {stock === 1 ? "Última!" : `Só ${stock}!`}
                          </span>
                        )}
                      </span>
                      {isSelected && !flavorOut && (
                        <Check size={17} className="shrink-0" aria-hidden />
                      )}
                    </button>
                  );
                })}
              </div>
              {hint && (
                <p role="alert" className="mt-2 text-sm font-bold text-[var(--accent)]">
                  {hint}
                </p>
              )}
              {watchNote && (
                <p className="nx-note" role="status">
                  {watchNote} Fica salvo neste aparelho.
                </p>
              )}
            </fieldset>
          )}

          {avisar !== null && <AvisemeSheet key={avisar} product={product} flavor={avisar} onClose={() => setAvisar(null)} />}

          <div className="mt-6 flex items-stretch gap-2.5">
            {!outOfStock && (
              <QuantityStepper
                tall
                qty={Math.min(qty, maxQty)}
                onChange={(next) => setQty(Math.max(1, Math.min(maxQty, next)))}
                labelSuffix={product.name}
                minusDisabled={qty <= 1}
                plusDisabled={qty >= maxQty}
              />
            )}
            <button
              ref={buyButtonRef}
              type="button"
              onClick={handleAdd}
              disabled={!canAdd}
              aria-label={
                canAdd
                  ? `Comprar ${Math.min(qty, maxQty)} ${product.name} por ${brl(price * Math.min(qty, maxQty))}`
                  : `${product.name} esgotado`
              }
              className={`flex min-h-[56px] min-w-0 flex-1 items-center justify-center gap-2 rounded-lg px-3 text-center font-display text-[15px] font-extrabold uppercase leading-tight tracking-wide text-white active:brightness-90 ${
                !canAdd ? "bg-[#6b6660]" : added ? "bg-[#0b7a3e]" : "bg-[var(--button)]"
              }`}
            >
              {!canAdd ? (
                "Produto esgotado!"
              ) : added ? (
                <>
                  <Check size={20} strokeWidth={3} aria-hidden /> Adicionado ao pedido
                </>
              ) : (
                <span className="text-[18px]">Comprar</span>
              )}
            </button>
          </div>
          <div className="mt-2 flex flex-wrap items-center justify-center gap-x-5 gap-y-1">
            <button
              type="button"
              onClick={onOpenCart}
              className="min-h-11 py-2 text-sm font-bold text-[#128c4b]"
            >
              Ver meu pedido
            </button>
            {lojaHelpUrl && (
              <a
                href={lojaHelpUrl}
                {...whatsappLinkProps()}
                aria-label="Falar com a loja pelo WhatsApp"
                className="inline-flex min-h-11 items-center gap-1.5 py-2 text-sm font-bold text-[#128c4b]"
              >
                <MessageCircle size={16} aria-hidden /> Falar com a loja
              </a>
            )}
          </div>
        </div>
      </div>

      {buyTogether.length > 0 && (
        <section aria-label="Combina com este" className="mt-8 max-w-3xl rounded-[20px] bg-[#fff4f5] px-3.5 pb-4 pt-3.5 sm:px-5">
          <div className="flex items-center gap-2">
            <span className="flex h-7 w-7 items-center justify-center rounded-full bg-[#d90429] text-white">
              <Zap size={15} strokeWidth={2.6} aria-hidden />
            </span>
            <h2 className="font-display text-[17px] font-black uppercase leading-none">Turbine seu resultado</h2>
          </div>
          <p className="mt-1.5 text-[13px] font-semibold text-[#5b5b5b]">
            Quem leva este costuma levar junto:
          </p>
          <ul className="-mx-3.5 mt-3 flex snap-x gap-2.5 overflow-x-auto px-3.5 pb-1 sm:mx-0 sm:overflow-visible sm:px-0">
            {buyTogether.map((x) => {
              const flavors = flavorOptions(x.product).filter((f) => {
                const st = flavorStock(x.product, f);
                return st === null || st > 0;
              });
              const fl = togetherFlavorOf(x);
              const v = visitPrice(x.product, fl);
              const img = flavorImage(x.product, fl) || productImage(x.product);
              const done = !!togetherDone[x.product.id];
              return (
                <li
                  key={x.product.id}
                  className="flex w-[156px] shrink-0 snap-start flex-col rounded-2xl bg-white p-2.5 shadow-[0_1px_4px_rgba(0,0,0,0.08)] sm:w-auto"
                >
                  <span className="self-start rounded-full bg-[#fff1b8] px-2 py-0.5 text-[10.5px] font-extrabold leading-tight text-[#6b4e00]">
                    {x.why}
                  </span>
                  <span className="mt-1.5 flex h-[104px] items-center justify-center">
                    {img && <img src={img} alt="" className="h-full w-full object-contain" />}
                  </span>
                  <span className="mt-1.5 line-clamp-2 min-h-[2.4em] text-[12.5px] font-bold leading-tight">
                    {x.product.name}
                  </span>
                  {flavors.length > 1 ? (
                    <select
                      value={fl}
                      onChange={(e) =>
                        setTogetherFlavor((prev) => ({ ...prev, [x.product.id]: e.target.value }))
                      }
                      aria-label={`Sabor de ${x.product.name}`}
                      className="mt-1 h-[26px] w-full rounded-lg border border-[var(--border)] bg-white px-1.5 text-[11.5px] font-bold"
                    >
                      {flavors.map((f) => (
                        <option key={f} value={f}>
                          {f}
                        </option>
                      ))}
                    </select>
                  ) : (
                    <span className="mt-1 block h-[26px] truncate text-[11.5px] leading-[26px] text-[var(--dim)]">
                      {flavors[0] ? `Sabor ${flavors[0]}` : ""}
                    </span>
                  )}
                  <span className="mt-auto block pt-2 font-display text-[16px] font-black leading-none text-[#128c4b]">
                    {brl(v - pixDiscountFor(v, settings))}
                    <span className="ml-1 font-sans text-[10.5px] font-bold">no Pix</span>
                  </span>
                  <button
                    type="button"
                    disabled={done}
                    onClick={() => {
                      onAddProduct?.(x.product, fl, 1);
                      setTogetherDone((prev) => ({ ...prev, [x.product.id]: true }));
                    }}
                    aria-label={`Adicionar ${x.product.name} ao pedido`}
                    className={`mt-2 flex min-h-10 w-full items-center justify-center gap-1 rounded-full text-[13px] font-extrabold text-white ${
                      done ? "bg-[#0b7a3e]" : "bg-[var(--button)]"
                    }`}
                  >
                    {done ? (
                      <>
                        <Check size={15} strokeWidth={3} aria-hidden /> No pedido
                      </>
                    ) : (
                      <>
                        <Plus size={15} strokeWidth={3} aria-hidden /> Adicionar
                      </>
                    )}
                  </button>
                </li>
              );
            })}
          </ul>
        </section>
      )}

      {!outOfStock && (
        // Barra de compra SEMPRE no rodapé do celular (igual Growth):
        // o menu de baixo some na página do produto.
        <div className="fixed inset-x-0 bottom-0 z-[41] border-t border-[var(--border)] bg-white/95 px-3 pt-2 pb-[max(0.5rem,env(safe-area-inset-bottom))] shadow-[0_-6px_18px_rgba(0,0,0,0.10)] backdrop-blur sm:hidden">
          <div className="mx-auto flex max-w-xl items-center gap-3">
            <p className="min-w-0 flex-1 leading-tight">
              <span className="line-clamp-1 text-[12px] font-medium text-[var(--dim)]">
                {selectedFlavor ? `${selectedFlavor} · ` : ""}
                {product.name}
              </span>
              <span className="font-display text-[18px] font-black">
                {brl(price - pixDiscountFor(price, settings))}
                <span className="ml-1 font-sans text-[12px] font-bold text-[var(--dim)]">no Pix</span>
              </span>
            </p>
            <button
              type="button"
              onClick={stickyBuyTap}
              className={`flex min-h-[46px] shrink-0 items-center gap-1.5 rounded-xl px-5 font-display text-[15px] font-extrabold uppercase text-white ${
                added ? "bg-[#0b7a3e]" : "bg-[var(--button)]"
              }`}
            >
              {added ? (
                <>
                  <Check size={18} strokeWidth={3} aria-hidden /> Adicionado
                </>
              ) : options.length > 0 && !selectedFlavor ? (
                "Escolher sabor"
              ) : (
                <>
                  <ShoppingCart size={17} strokeWidth={2.5} aria-hidden /> Comprar
                </>
              )}
            </button>
          </div>
        </div>
      )}

      {product.hasDescription && (
        <section aria-label="Informações do produto" className="mt-10 max-w-3xl">
          {details.isPending && (
            <p className="mt-2 text-sm text-[var(--dim)]">Carregando as informações…</p>
          )}
          {details.data?.description && (
            <div className="border-t border-[var(--border)]">
              {descriptionSections(details.data.description).map((sec) => (
                // Menus que abrem e fecham (igual Growth, pedido do
                // Fernando 18/12): a descrição vem dividida em tópicos.
                <details key={sec.title} className="desc-acc border-b border-[var(--border)]">
                  <summary className="flex min-h-[56px] cursor-pointer list-none items-center justify-between gap-3 py-3 font-display text-[15px] font-extrabold uppercase">
                    {sec.title}
                    <Plus size={22} strokeWidth={2.4} className="desc-acc-plus shrink-0 text-[#d90429]" aria-hidden />
                  </summary>
                  <div
                    className="product-description pb-4 text-[15px] leading-relaxed text-[var(--text)]"
                    // HTML do descricoes.json (só formatação).
                    dangerouslySetInnerHTML={{ __html: sec.html }}
                  />
                </details>
              ))}
            </div>
          )}
        </section>
      )}

      <ProductReviews product={product} />
    </main>
  );
}
