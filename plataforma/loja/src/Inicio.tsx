// Seções da página inicial: banners, bolinhas das categorias, lançamentos, mais vendidos, banners de categoria e "para você".
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  ArrowRight, Bike, Check, ChevronLeft, ChevronRight, CreditCard, Package, Plus, QrCode, Sparkles, Star, Trophy, Truck, type LucideIcon,
} from "lucide-react";
import { effectivePrice, pixDiscountFor } from "./contas";
import {
  brl, type CartLine, type Category, type DeviceOrder, flavorStock, isOutOfStock, type LineIcon, type MainCategoryKey, type Product, productImage,
  readDeviceOrders, type Settings,
} from "./comum";
import { ProductCard, readViewedProducts } from "./cartao";
import {
  type Tab,
} from "./navegacao";

// Artes dos banners de campanha da página inicial: as da Byopure
// (Whey 2W e Whey Salgado) foram aprovadas pelo Fernando no chat
// (15/12/2026) e recompostas no formato do card — celular e
// desktop — mantendo os mesmos produtos e textos dos banners
// panorâmicos originais, preenchendo o card inteiro sem faixa
// vazia e sem título por cima; as outras são artes próprias
// geradas pra loja, cena escura preto/vermelho com espaço livre à
// esquerda pro título, sem imagem copiada de outra loja — a do
// banner institucional é o motoqueiro entregador (capacete e
// mochila vermelhos, linhas de velocidade), celular e desktop,
// personagem inteiro à direita e título à esquerda.
const imgBannerWheyByopure = "c/361.webp";
const imgBannerWheyByopureMobile = "c/362.webp";
const imgBannerWheySalgado = "c/363.webp";
const imgBannerWheySalgadoMobile = "c/364.webp";
const imgBannerEntregaMoto = "c/365.webp";
const imgBannerEntregaMotoMobile = "c/366.webp";
// Artes que o Fernando fez no GPT e mandou no chat (15/12/2026),
// adaptadas ao card sem cortar texto nem produto. Nome de arquivo
// novo (-gpt) de propósito: a substituição anterior não apareceu
// no celular dele, então nada de reaproveitar o nome da arte velha.
const imgBannerProteinCrush = "c/367.webp";
const imgBannerProteinCrushMobile = "c/368.webp";
const imgBannerCampanha = "";
const imgBannerZeroLactose = "";
const imgBannerObjetivo = "";

export type CampaignBanner = Settings["campaignBanners"][number];

/* ------------------- Faixa de confiança (home) ------------------- */

// Abaixo dos banners: quatro garantias curtas, ícone + duas linhas,
// numa linha só no celular (padrão Netshoes/Growth).
export function TrustStrip({ settings }: { settings: Settings }) {
  const cond = settings.paymentConditions;
  const items: { icon: LucideIcon; title: string; text: string }[] = [
    { icon: Truck, title: "Frete grátis", text: "por região" },
    ...(cond.visible && cond.pixDiscountPercent > 0
      ? [{ icon: QrCode, title: `${cond.pixDiscountPercent}% no Pix`, text: "de desconto" }]
      : []),
    ...(cond.visible && cond.maxInstallments > 1
      ? [{ icon: CreditCard, title: `${cond.maxInstallments}x sem juros`, text: "no cartão" }]
      : []),
    { icon: Bike, title: "Entrega", text: "rápida na região" },
  ];
  return (
    <ul
      aria-label="Vantagens da loja"
      className="grid gap-1.5"
      style={{ gridTemplateColumns: `repeat(${items.length}, minmax(0, 1fr))` }}
    >
      {items.map(({ icon: Icon, title, text }) => (
        <li
          key={title}
          className="flex flex-col items-center gap-1 rounded-2xl bg-[var(--space-surface-alt,#f5f3f0)] px-1 py-2 text-center sm:flex-row sm:justify-center sm:gap-2.5 sm:px-3 sm:text-left"
        >
          <Icon size={22} strokeWidth={2} className="shrink-0 text-[var(--accent)]" aria-hidden />
          <span className="min-w-0">
            <span className="block whitespace-nowrap text-[12px] font-extrabold leading-tight sm:text-[14px]">{title}</span>
            <span className="block whitespace-nowrap text-[11px] font-medium leading-tight text-[var(--dim)] sm:text-[12.5px]">
              {text}
            </span>
          </span>
        </li>
      ))}
    </ul>
  );
}

/* ------------------------- Banners de campanha ------------------------- */

// Arte de fundo de cada banner (chave guardada nas settings),
// sempre preenchendo o card inteiro (largura e altura, sem faixa
// vazia). As da Byopure já trazem o texto da campanha e foram
// recompostas no formato do card: versão celular (mais alta) e
// versão desktop, mesmos produtos e textos dos banners originais.
// As artes próprias são cenas escuras com espaço à esquerda pro
// título sobreposto.
const CAMPAIGN_ARTS: Record<
  CampaignBanner["imageArt"],
  { desktop: string; mobile?: string } | null
> = {
  "byopure-whey": {
    desktop: imgBannerWheyByopure,
    mobile: imgBannerWheyByopureMobile,
  },
  "byopure-salgado": {
    desktop: imgBannerWheySalgado,
    mobile: imgBannerWheySalgadoMobile,
  },
  "protein-crush": {
    desktop: imgBannerProteinCrush,
    mobile: imgBannerProteinCrushMobile,
  },
  "entrega-moto": {
    desktop: imgBannerEntregaMoto,
    mobile: imgBannerEntregaMotoMobile,
  },
  campanha: { desktop: imgBannerCampanha },
  "zero-lactose": { desktop: imgBannerZeroLactose },
  objetivo: { desktop: imgBannerObjetivo },
  nenhuma: null,
};

// Artes que já trazem título, texto e botão desenhados (as da
// Byopure e a da Protein Crush feita pelo Fernando no GPT): nunca
// recebem título sobreposto, mesmo se o showText guardado nas
// settings estiver ligado — foi isso que fez a arte nova da
// Protein Crush não aparecer limpa no celular dele.
// "arte-pronta" = imagem enviada pelo painel que já traz o texto.
const EMBEDDED_TEXT_ARTS: CampaignBanner["imageArt"][] = [
  "arte-pronta",
  "byopure-whey",
  "byopure-salgado",
  "protein-crush",
];

// Carrossel padrão de e-commerce: rotação automática no tempo
// configurado (segundos por banner), pontinhos tocáveis, arrastar
// pro lado no celular, pausa enquanto o cliente segura/arrasta/
// passa o mouse/foca e retoma depois com o tempo cheio, transição
// suave com altura fixa (nada empurra o layout). Com um banner só,
// sem rotação nem pontinhos. Quem prefere menos movimento
// (prefers-reduced-motion) não tem rotação automática.
export function CampaignCarousel({
  banners,
  rotationSeconds,
  onOpen,
}: {
  banners: CampaignBanner[];
  rotationSeconds: number;
  onOpen: (banner: CampaignBanner) => void;
}) {
  const count = banners.length;
  // Posição na trilha: 0..count-1 são os banners; count é um clone
  // do primeiro, pra girar do último pro primeiro sem rebobinar
  // passando pelos do meio — ao chegar no clone, volta pro 0 sem
  // animação (mesma imagem, ninguém percebe).
  const [pos, setPos] = useState(0);
  const [animate, setAnimate] = useState(true);
  const [dragX, setDragX] = useState(0);
  const [dragging, setDragging] = useState(false);
  const [holdPaused, setHoldPaused] = useState(false);
  const [hoverPaused, setHoverPaused] = useState(false);
  const [focusPaused, setFocusPaused] = useState(false);
  const [tabHidden, setTabHidden] = useState(false);
  const [cycle, setCycle] = useState(0);
  const dragRef = useRef<{ startX: number; pointerId: number; moved: boolean } | null>(
    null,
  );
  const suppressClickRef = useRef(false);
  const reducedMotion = useMemo(
    () =>
      typeof window !== "undefined" &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches,
    [],
  );
  const paused = holdPaused || hoverPaused || focusPaused || tabHidden;
  const logical = count === 0 ? 0 : pos % count;

  // Lista mudou (dono editou/ocultou banner): volta pro primeiro.
  const signature = banners.map((banner) => banner.id).join("|");
  useEffect(() => {
    setPos(0);
    setDragX(0);
    setDragging(false);
    dragRef.current = null;
  }, [signature]);

  // Temporizador da rotação: cada banner fica rotationSeconds na
  // tela; qualquer interação (arrastar, pontinho, pausa) reinicia a
  // contagem cheia pro banner atual.
  useEffect(() => {
    if (count <= 1 || paused || reducedMotion) return;
    const timer = window.setTimeout(() => {
      setAnimate(true);
      setPos((current) => Math.min(current + 1, count));
    }, rotationSeconds * 1000);
    return () => window.clearTimeout(timer);
  }, [count, paused, reducedMotion, rotationSeconds, pos, cycle]);

  // Aba escondida não gira banner à toa (e não volta num banner
  // inesperado quando o cliente retorna).
  useEffect(() => {
    const onVisibility = () => setTabHidden(document.hidden);
    document.addEventListener("visibilitychange", onVisibility);
    return () => document.removeEventListener("visibilitychange", onVisibility);
  }, []);

  // Chegou no clone do primeiro: volta pro 0 sem animação. O
  // transitionEnd faz isso na hora; o prazo aqui é só garantia se
  // a transição for interrompida (aba escondida no meio etc.).
  const snapBackToStart = () => {
    setAnimate(false);
    setPos(0);
    requestAnimationFrame(() =>
      requestAnimationFrame(() => setAnimate(true)),
    );
  };
  useEffect(() => {
    if (count <= 1 || pos !== count) return;
    const timer = window.setTimeout(snapBackToStart, 750);
    return () => window.clearTimeout(timer);
    // snapBackToStart é estável o bastante (só usa setters).
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [count, pos]);

  const goTo = (index: number) => {
    setAnimate(true);
    setPos(index);
    setCycle((current) => current + 1);
  };
  const goNext = () => {
    setAnimate(true);
    setPos((current) => Math.min(current + 1, count));
    setCycle((current) => current + 1);
  };
  const goPrev = () => {
    if (pos === 0) {
      // Pula pro clone do primeiro (sem animação) e desliza pro
      // último, como nos carrosséis padrão.
      setAnimate(false);
      setPos(count);
      requestAnimationFrame(() =>
        requestAnimationFrame(() => {
          setAnimate(true);
          setPos(count - 1);
        }),
      );
    } else {
      setAnimate(true);
      setPos(pos - 1);
    }
    setCycle((current) => current + 1);
  };

  const endDrag = (clientX: number | null) => {
    const drag = dragRef.current;
    dragRef.current = null;
    setDragging(false);
    setHoldPaused(false);
    if (!drag) return;
    const dx = clientX === null ? 0 : clientX - drag.startX;
    setDragX(0);
    if (drag.moved) {
      // Arrastou: o toque que fecha o gesto não abre o banner.
      suppressClickRef.current = true;
      window.setTimeout(() => {
        suppressClickRef.current = false;
      }, 400);
    }
    if (dx <= -48) goNext();
    else if (dx >= 48) goPrev();
    else setCycle((current) => current + 1);
  };

  // Internet lenta (28/12): as imagens dos outros banners só começam a baixar depois que a do primeiro chegou
  // (ou em 6 s, ou quando o cliente passa para o lado), para não disputar a conexão com ela.
  const [firstReady, setFirstReady] = useState(false);
  useEffect(() => {
    const timer = window.setTimeout(() => setFirstReady(true), 6000);
    return () => window.clearTimeout(timer);
  }, []);
  const loadOthers = firstReady || pos !== 0 || dragging;

  const slides =
    count > 1 ? [...banners, banners[0] as CampaignBanner] : banners;

  return (
    <div
      role="region"
      aria-roledescription="carrossel"
      aria-label="Banners de campanha"
      className="relative h-[216px] touch-pan-y select-none overflow-hidden rounded-[28px] bg-black shadow-[0_14px_32px_rgba(0,0,0,0.28)] sm:h-[340px]"
      onPointerDown={(e) => {
        if (count <= 1 || !e.isPrimary) return;
        dragRef.current = { startX: e.clientX, pointerId: e.pointerId, moved: false };
        setDragging(true);
        setHoldPaused(true);
      }}
      onPointerMove={(e) => {
        const drag = dragRef.current;
        if (!drag || e.pointerId !== drag.pointerId) return;
        const dx = e.clientX - drag.startX;
        if (Math.abs(dx) > 8) drag.moved = true;
        // Resistência nas pontas: no primeiro banner não há anterior
        // pra revelar, e no clone do primeiro não há próximo.
        const resisted =
          (pos === 0 && dx > 0) || (pos === count && dx < 0) ? dx * 0.35 : dx;
        setDragX(resisted);
      }}
      onPointerUp={(e) => endDrag(e.clientX)}
      onPointerCancel={() => endDrag(null)}
      onPointerLeave={(e) => {
        if (dragRef.current && e.pointerType === "mouse") endDrag(e.clientX);
      }}
      onMouseEnter={() => setHoverPaused(true)}
      onMouseLeave={() => setHoverPaused(false)}
      onFocus={() => setFocusPaused(true)}
      onBlur={(e) => {
        if (!e.currentTarget.contains(e.relatedTarget as Node | null)) {
          setFocusPaused(false);
        }
      }}
      onKeyDown={(e) => {
        if (count <= 1) return;
        if (e.key === "ArrowRight") goNext();
        else if (e.key === "ArrowLeft") goPrev();
      }}
    >
      <div
        className="flex h-full"
        style={{
          transform: `translateX(calc(${-pos * 100}% + ${dragX}px))`,
          transition:
            animate && !dragging && !reducedMotion
              ? "transform 550ms cubic-bezier(0.22, 0.61, 0.36, 1)"
              : "none",
        }}
        onTransitionEnd={() => {
          if (count > 1 && pos === count) snapBackToStart();
        }}
      >
        {slides.map((banner, index) => {
          // A imagem vem da configuração (o painel troca); sem ela,
          // vale a arte fixa.
          const art = banner.artDesktop
            ? { desktop: banner.artDesktop, mobile: banner.artMobile || undefined }
            : CAMPAIGN_ARTS[banner.imageArt];
          // Arte do motoqueiro: personagem inteiro à direita, então
          // o texto mora numa coluna mais estreita à esquerda e o
          // véu é mais leve pra não apagar a arte.
          const isMoto = banner.imageArt === "entrega-moto";
          const isCrush = banner.imageArt === "protein-crush";
          // Arte com texto embutido preenche o card limpa, sem
          // título/botão sobrepostos duplicando o desenho.
          const showOverlay =
            banner.showText && !EMBEDDED_TEXT_ARTS.includes(banner.imageArt);
          const isClone = index === count;
          const isActive = index === logical;
          const load = index === 0 || loadOthers;
          return (
            <button
              key={`${banner.id}-${index}`}
              type="button"
              tabIndex={isActive ? 0 : -1}
              aria-hidden={!isActive}
              aria-roledescription="banner"
              data-bfx="flat"
              aria-label={
                banner.buttonText.trim()
                  ? `${banner.title}. ${banner.buttonText}`
                  : banner.title
              }
              onClick={() => {
                if (suppressClickRef.current) return;
                onOpen(banner);
              }}
              className="relative h-full w-full shrink-0 overflow-hidden bg-black text-left text-white"
            >
              {art && load ? (
                <>
                  {/* A arte preenche o card inteiro. Nas da Byopure,
                      a versão celular (mais alta) entra no telefone e
                      a desktop nas telas maiores, sem cortar potes
                      nem texto. */}
                  <picture>
                    {art.mobile && (
                      <source media="(max-width: 639px)" srcSet={art.mobile} />
                    )}
                    <img
                      src={art.desktop}
                      alt=""
                      draggable={false}
                      fetchPriority={index === 0 ? "high" : "auto"}
                      onLoad={index === 0 ? () => setFirstReady(true) : undefined}
                      onError={index === 0 ? () => setFirstReady(true) : undefined}
                      className={`absolute inset-0 h-full w-full object-cover ${
                        showOverlay ? "object-[72%_center]" : "object-center"
                      }`}
                    />
                  </picture>
                  {showOverlay && (
                    <span
                      aria-hidden
                      className={`absolute inset-0 bg-gradient-to-r ${
                        isCrush
                          ? "from-[#fff6e8]/90 via-[#fff6e8]/40 to-transparent"
                          : isMoto
                            ? "from-black/88 via-black/45 to-transparent"
                            : "from-black/92 via-black/72 to-black/10"
                      }`}
                    />
                  )}
                </>
              ) : (
                <span aria-hidden className="absolute inset-0 bg-black" />
              )}
              {showOverlay ? (
                <span className="relative flex h-full flex-col justify-center px-5 pb-8 pt-4 sm:px-7 sm:pb-10 sm:pt-5">
                  <span
                    className={`line-clamp-3 shrink-0 font-display font-black uppercase tracking-tight ${
                      isCrush
                        ? "max-w-[47%] text-[20px] leading-[1.04] text-[#14365e] sm:max-w-[42%] sm:text-[38px]"
                        : `[text-shadow:0_2px_14px_rgba(0,0,0,0.85)] ${
                            isMoto
                              ? "max-w-[58%] text-[27px] leading-[1.02] sm:max-w-[48%] sm:text-[42px]"
                              : "max-w-[84%] text-[21px] leading-[1.08] sm:max-w-[62%] sm:text-[34px]"
                          }`
                    }`}
                  >
                    {banner.title}
                  </span>
                  {banner.subtitle.trim() && (
                    <span
                      className={`mt-1.5 shrink-0 font-medium leading-snug sm:mt-2.5 ${
                        isCrush
                          ? "line-clamp-3 max-w-[45%] text-[11.5px] font-semibold text-[#6b3a24] sm:max-w-[40%] sm:text-[15px]"
                          : `text-white/90 ${
                              isMoto
                                ? "line-clamp-3 max-w-[56%] text-[12.5px] sm:max-w-[44%] sm:text-[15px]"
                                : "line-clamp-2 max-w-[84%] text-[13px] sm:max-w-[58%] sm:text-[15px]"
                            }`
                      }`}
                    >
                      {banner.subtitle}
                    </span>
                  )}
                  <span
                    className={`inline-flex shrink-0 items-center gap-1.5 self-start rounded-full bg-[var(--accent)] font-display font-extrabold uppercase text-white ${
                      isCrush
                        ? "mt-2.5 min-h-9 max-w-[47%] px-3.5 text-[12px] sm:mt-4 sm:min-h-11 sm:px-5 sm:text-sm"
                        : "mt-3 min-h-10 max-w-[calc(100%-6rem)] px-4 text-[13px] sm:mt-4 sm:min-h-12 sm:px-5 sm:text-sm"
                    }`}
                  >
                    <span className="truncate">{banner.buttonText}</span>
                    <ArrowRight size={15} className="shrink-0" aria-hidden />
                  </span>
                </span>
              ) : (
                // Artes Byopure/Protein Crush já trazem o botão
                // desenhado: sem botãozinho sobreposto duplicando.
                banner.buttonText.trim() &&
                !EMBEDDED_TEXT_ARTS.includes(banner.imageArt) && (
                  <span className="absolute bottom-3 left-3.5 inline-flex min-h-8 max-w-[calc(100%-8rem)] items-center gap-1 rounded-full border border-white/35 bg-black/60 px-3 font-display text-[11px] font-extrabold uppercase text-white backdrop-blur-sm">
                    <span className="truncate">{banner.buttonText}</span>
                    <ArrowRight size={12} className="shrink-0" aria-hidden />
                  </span>
                )
              )}
              {isClone && <span className="sr-only">{banner.title}</span>}
            </button>
          );
        })}
      </div>

      {count > 1 && (
        <div
          className="absolute bottom-2 right-3 z-10 flex items-center"
          role="group"
          aria-label="Escolher banner"
          onPointerDown={(e) => e.stopPropagation()}
        >
          {banners.map((banner, index) => (
            <button
              key={banner.id}
              type="button"
              onClick={() => goTo(index)}
              aria-label={`Mostrar banner ${index + 1} de ${count}: ${banner.title}`}
              aria-current={logical === index}
              className="flex h-9 w-8 items-center justify-center"
            >
              <span
                aria-hidden
                className={`h-2 rounded-full shadow-[0_1px_6px_rgba(0,0,0,0.7)] transition-all duration-300 ${
                  logical === index ? "w-6 bg-white" : "w-2 bg-white/45"
                }`}
              />
            </button>
          ))}
        </div>
      )}
    </div>
  );
}

// Especial Lançamentos em carrossel paginado (pedido do Fernando
// em 15/12/2026, a partir de gravação do Atacadão Maromba):
// setinhas nas bordas avançam/voltam de página em página (2
// produtos por vez no celular, 3 no tablet, 4 no desktop),
// pontinhos embaixo indicam a página e são tocáveis, e arrastar
// pro lado continua valendo — a página ativa acompanha a rolagem.
// Cards são os mesmos da vitrine: selo de desconto real, preço
// riscado, Pix/parcelado e COMPRAR verde.
export function LaunchesCarousel({
  products,
  settings,
  cart,
  favorites,
  onToggleFavorite,
  onOpenProduct,
}: {
  products: Product[];
  settings: Settings;
  cart: CartLine[];
  favorites: ReadonlySet<number>;
  onToggleFavorite: (product: Product) => void;
  onOpenProduct: (product: Product) => void;
}) {
  const trackRef = useRef<HTMLDivElement | null>(null);
  const [page, setPage] = useState(0);
  const [pageCount, setPageCount] = useState(1);

  // Página = quantos cards cabem na largura visível; a conta sai do
  // tamanho real do primeiro card, então acompanha qualquer tela.
  const measure = useCallback(() => {
    const el = trackRef.current;
    if (!el) return null;
    const first = el.firstElementChild as HTMLElement | null;
    if (!first) return null;
    const step = first.offsetWidth + 12;
    const perPage = Math.max(1, Math.round((el.clientWidth - 32 + 12) / step));
    const pageWidth = step * perPage;
    const count = Math.max(1, Math.ceil(products.length / perPage));
    return { el, pageWidth, count };
  }, [products.length]);

  const update = useCallback(() => {
    const m = measure();
    if (!m) return;
    setPageCount(m.count);
    const maxScroll = m.el.scrollWidth - m.el.clientWidth;
    const current =
      maxScroll > 4 && m.el.scrollLeft >= maxScroll - 4
        ? m.count - 1
        : Math.round(m.el.scrollLeft / m.pageWidth);
    setPage(Math.min(m.count - 1, Math.max(0, current)));
  }, [measure]);

  useEffect(() => {
    update();
    window.addEventListener("resize", update);
    return () => window.removeEventListener("resize", update);
  }, [update]);

  const goToPage = (target: number) => {
    const m = measure();
    if (!m) return;
    const clamped = Math.min(m.count - 1, Math.max(0, target));
    const reduceMotion = window.matchMedia(
      "(prefers-reduced-motion: reduce)",
    ).matches;
    m.el.scrollTo({
      left: clamped * m.pageWidth,
      behavior: reduceMotion ? "auto" : "smooth",
    });
    setPage(clamped);
  };

  const arrowClass =
    "absolute top-[38%] z-10 flex h-11 w-11 -translate-y-1/2 items-center justify-center rounded-full border border-[var(--border)] bg-white text-[var(--text)] shadow-[0_6px_18px_rgba(0,0,0,0.22)] transition-opacity active:scale-95 disabled:opacity-35";

  return (
    <section
      id="lancamentos"
      aria-label="Especial Lançamentos"
      className="mt-20 scroll-mt-40 sm:mt-24"
    >
      <h2 className="flex items-center gap-2 font-display text-[24px] font-black leading-tight tracking-tight">
        <Sparkles size={23} className="shrink-0 text-[var(--accent)]" aria-hidden />
        Especial <span className="text-[var(--accent)]">Lançamentos</span>
      </h2>
      <div className="relative">
        <div
          ref={trackRef}
          onScroll={update}
          role="region"
          aria-label="Carrossel de lançamentos — arraste para o lado ou use as setinhas"
          className="no-scrollbar -mx-4 mt-5 flex snap-x snap-mandatory gap-3 overflow-x-auto scroll-px-4 px-4 pb-1"
        >
          {products.map((p) => (
            <div
              key={p.id}
              className="flex w-[calc(50%-6px)] shrink-0 snap-start sm:w-[calc(33.333%-8px)] lg:w-[calc(25%-9px)] [&>article]:flex-1"
            >
              <ProductCard
                showLaunchTag={false}
                product={p}
                settings={settings}
                inCartQty={cart
                  .filter((l) => l.productId === p.id)
                  .reduce((sum, l) => sum + l.qty, 0)}
                favorite={favorites.has(p.id)}
                onToggleFavorite={() => onToggleFavorite(p)}
                onOpen={() => onOpenProduct(p)}
              />
            </div>
          ))}
        </div>
        {pageCount > 1 && (
          <>
            <button
              type="button"
              onClick={() => goToPage(page - 1)}
              disabled={page <= 0}
              aria-label="Ver página anterior dos lançamentos"
              className={`${arrowClass} -left-2 sm:-left-4`}
            >
              <ChevronLeft size={22} aria-hidden />
            </button>
            <button
              type="button"
              onClick={() => goToPage(page + 1)}
              disabled={page >= pageCount - 1}
              aria-label="Ver próxima página dos lançamentos"
              className={`${arrowClass} -right-2 sm:-right-4`}
            >
              <ChevronRight size={22} aria-hidden />
            </button>
          </>
        )}
      </div>
      {pageCount > 1 && (
        <div
          className="mt-1 flex items-center justify-center"
          role="group"
          aria-label="Páginas dos lançamentos"
        >
          {Array.from({ length: pageCount }, (_, index) => (
            <button
              key={index}
              type="button"
              onClick={() => goToPage(index)}
              aria-label={`Ir para a página ${index + 1} de ${pageCount} dos lançamentos`}
              aria-current={page === index ? "true" : undefined}
              className="flex h-11 w-8 items-center justify-center"
            >
              <span
                aria-hidden
                className={`h-2 rounded-full transition-all duration-300 ${
                  page === index ? "w-6 bg-[var(--accent)]" : "w-2 bg-black/25"
                }`}
              />
            </button>
          ))}
        </div>
      )}
    </section>
  );
}

// Quais são, a ordem e a imagem vêm da configuração (config.bannersMeio, ajustada no painel).

export function BestSellersCarousel({
  products,
  settings,
  cart,
  favorites,
  onToggleFavorite,
  onOpenProduct,
  onSeeAll,
}: {
  products: Product[];
  settings: Settings;
  cart: CartLine[];
  favorites: ReadonlySet<number>;
  onToggleFavorite: (product: Product) => void;
  onOpenProduct: (product: Product) => void;
  onSeeAll: () => void;
}) {
  const trackRef = useRef<HTMLDivElement | null>(null);
  const [canPrev, setCanPrev] = useState(false);
  const [canNext, setCanNext] = useState(true);

  const updateArrows = useCallback(() => {
    const el = trackRef.current;
    if (!el) return;
    setCanPrev(el.scrollLeft > 4);
    setCanNext(el.scrollLeft < el.scrollWidth - el.clientWidth - 4);
  }, []);

  useEffect(() => {
    updateArrows();
    window.addEventListener("resize", updateArrows);
    return () => window.removeEventListener("resize", updateArrows);
  }, [updateArrows, products.length]);

  const scrollByPage = (direction: 1 | -1) => {
    const el = trackRef.current;
    if (!el) return;
    const reduceMotion = window.matchMedia(
      "(prefers-reduced-motion: reduce)",
    ).matches;
    el.scrollBy({
      left: direction * el.clientWidth * 0.85,
      behavior: reduceMotion ? "auto" : "smooth",
    });
  };

  const arrowClass =
    "flex h-11 w-11 items-center justify-center rounded-full border border-[var(--border)] bg-white text-[var(--text)] shadow-[0_1px_4px_rgba(0,0,0,0.08)] transition-opacity disabled:opacity-35";

  return (
    <section
      id="mais-vendidos"
      aria-label="Os 20 mais vendidos"
      className="mt-10 scroll-mt-40 sm:mt-12"
    >
      <div className="flex items-center justify-between gap-3">
        <h2 className="flex items-center gap-2 font-display text-[24px] font-black leading-tight tracking-tight">
          <Trophy size={23} className="shrink-0 text-[var(--accent)]" aria-hidden />
          Os 20 mais vendidos
        </h2>
        <div className="flex shrink-0 items-center gap-2">
          <button
            type="button"
            onClick={onSeeAll}
            aria-label="Ver todos os 20 mais vendidos"
            className="flex min-h-11 items-center gap-0.5 whitespace-nowrap font-display text-sm font-extrabold text-[var(--accent)]"
          >
            Ver todos <ChevronRight size={17} aria-hidden />
          </button>
          <div className="hidden gap-2 sm:flex">
          <button
            type="button"
            onClick={() => scrollByPage(-1)}
            disabled={!canPrev}
            aria-label="Ver produtos anteriores dos 20 mais vendidos"
            className={arrowClass}
          >
            <ChevronLeft size={20} aria-hidden />
          </button>
          <button
            type="button"
            onClick={() => scrollByPage(1)}
            disabled={!canNext}
            aria-label="Ver próximos produtos dos 20 mais vendidos"
            className={arrowClass}
          >
            <ChevronRight size={20} aria-hidden />
          </button>
          </div>
        </div>
      </div>
      <div
        ref={trackRef}
        onScroll={updateArrows}
        role="region"
        aria-label="Carrossel dos 20 mais vendidos — arraste para o lado para ver mais"
        className="no-scrollbar -mx-4 mt-5 flex snap-x snap-mandatory gap-3 overflow-x-auto scroll-px-4 px-4 pb-1"
      >
        {products.map((p) => (
          <div
            key={p.id}
            className="flex w-[46%] shrink-0 snap-start sm:w-[31%] lg:w-[23.5%] [&>article]:flex-1"
          >
            <ProductCard
              product={p}
              settings={settings}
              inCartQty={cart
                .filter((l) => l.productId === p.id)
                .reduce((sum, l) => sum + l.qty, 0)}
              favorite={favorites.has(p.id)}
              onToggleFavorite={() => onToggleFavorite(p)}
              onOpen={() => onOpenProduct(p)}
            />
          </div>
        ))}
      </div>
    </section>
  );
}

/* ------------------ Banners grandes de categoria ------------------ */

// Quatro banners de categoria com a arte final que o Fernando fez
// no GPT e mandou no chat (15/12/2026), depois de reprovar as
// montagens feitas aqui: empilhados na largura total do conteúdo,
// nessa ordem — Proteínas, Pré-treinos, Creatinas, Vitaminas —
// cantos arredondados, cada um clicável pra sua categoria
// (Proteínas, Pré-treino e Energia, Vitaminas e Saúde) —
// exceto o CREATINAS, que abre só a subcategoria Creatina
// (decisão do Fernando em 15/12/2026: quem toca quer creatina,
// sem misturar os outros aminoácidos, que continuam no menu
// sanduíche e na busca). A arte entra inteira, na proporção dela,
// sem corte nem distorção. Categoria oculta no Gerenciar ou sem
// produto na vitrine sai da seção — banner nunca leva pra
// prateleira vazia ou oculta. Na home o bloco vem logo abaixo dos
// 20 mais vendidos, com respiro generoso acima.
export type CategoryShowcaseBanner = {
  key: MainCategoryKey;
  label: string;
  image: string;
  // Destino mais direto que a categoria inteira (banner
  // CREATINAS → só creatinas); sem isto, abre a categoria toda.
  subcategory?: Category;
};

export function CategoryShowcase({
  banners,
  onOpen,
  spacingClass,
}: {
  banners: CategoryShowcaseBanner[];
  onOpen: (key: MainCategoryKey, subcategory?: Category) => void;
  // Respiro acima do bloco: maior quando ele vem logo abaixo dos
  // 20 mais vendidos, menor quando abre a home (sem mais vendidos).
  spacingClass: string;
}) {
  if (banners.length === 0) return null;
  return (
    <section aria-label="Categorias em destaque" className={spacingClass}>
      <h2 className="sr-only">Categorias em destaque</h2>
      <div className="flex flex-col gap-3.5 sm:gap-5">
        {banners.map((banner) => (
          <button
            key={banner.key}
            type="button"
            onClick={() => onOpen(banner.key, banner.subcategory)}
            aria-label={`Ver categoria ${banner.label}`}
            data-bfx="lift"
            className="block w-full overflow-hidden rounded-[18px] bg-black shadow-[0_18px_36px_-16px_rgba(0,0,0,0.55)] ring-1 ring-black/10 transition-transform active:scale-[0.99] focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-[var(--accent)] focus-visible:ring-offset-2 sm:rounded-[24px]"
          >
            <img
              src={banner.image}
              alt=""
              aria-hidden
              loading="lazy"
              draggable={false}
              className="block h-auto w-full select-none"
            />
          </button>
        ))}
      </div>
    </section>
  );
}

/* ------------- Carrossel de categorias do topo (bolinhas) ------------- */

// Pedido do Fernando (15/12/2026), a partir de gravação de tela da
// Under Labz: categorias do topo em carrossel horizontal de ícones
// redondos — bolinha com a foto representativa da categoria dentro
// (a mesma já configurada no Gerenciar > Categorias; sem foto, o
// ícone da categoria), nome curto em maiúsculas embaixo, arrastando
// pro lado no celular com a próxima bolinha espiando na borda.
// Toque abre a categoria; a atual ganha anel vermelho e nome preto.
// Exceção (15/12/2026): a bolinha "Creatina" abre só a
// subcategoria Creatina, não Creatina e Aminoácidos inteira —
// os outros aminoácidos ficam no menu sanduíche e na busca.
// Sem quantidade de produtos e sem bolinha "Geral" (a home já é a
// vitrine geral — na home nenhuma bolinha fica marcada). A primeira
// bolinha é Ofertas, em vermelho (decisão de 15/12/2026): atalho
// pra página de descontos acima de 15%, não uma categoria. A gaveta
// lateral continua como está. No desktop entram setinhas, no mesmo
// padrão do carrossel dos 20 mais vendidos.
export type CategoryTile = {
  key: Tab | "ofertas";
  label: string;
  shortLabel: string;
  count: number;
  image?: string;
  icon: LineIcon;
  iconClass: string;
  // Bolinha de Ofertas: círculo e nome em vermelho, como o
  // PROMOÇÕES do menu de referência — atalho, não categoria.
  highlight?: boolean;
  // Destino mais direto que a categoria inteira (bolinha
  // "Creatina" → só creatinas); sem isto, abre a categoria toda.
  subcategory?: Category;
};

export function CategoryCarousel({
  tiles,
  selectedKey,
  onSelect,
}: {
  tiles: CategoryTile[];
  selectedKey: Tab | null;
  onSelect: (key: Tab | "ofertas", subcategory?: Category) => void;
}) {
  const trackRef = useRef<HTMLDivElement>(null);
  const [canPrev, setCanPrev] = useState(false);
  const [canNext, setCanNext] = useState(false);
  const [hasOverflow, setHasOverflow] = useState(false);
  const updateArrows = useCallback(() => {
    const el = trackRef.current;
    if (!el) return;
    setCanPrev(el.scrollLeft > 4);
    setCanNext(el.scrollLeft + el.clientWidth < el.scrollWidth - 4);
    setHasOverflow(el.scrollWidth > el.clientWidth + 4);
  }, []);
  useEffect(() => {
    updateArrows();
    window.addEventListener("resize", updateArrows);
    return () => window.removeEventListener("resize", updateArrows);
  }, [updateArrows, tiles.length]);
  // Potes "pulam" sozinhos quando o cartão entra na tela (ao
  // rolar a página ou arrastar o carrossel). Some ao sair, pra
  // animar de novo na volta. Quem pede menos movimento não vê.
  useEffect(() => {
    const el = trackRef.current;
    if (!el || typeof IntersectionObserver === "undefined") return;
    const cards = Array.from(el.querySelectorAll<HTMLElement>(".cat-card"));
    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          const card = entry.target as HTMLElement;
          if (entry.intersectionRatio >= 0.6) card.dataset.shown = "1";
          else if (entry.intersectionRatio === 0) card.dataset.shown = "0";
        }
      },
      { threshold: [0, 0.6] },
    );
    for (const card of cards) observer.observe(card);
    return () => observer.disconnect();
  }, [tiles.length]);
  // Categoria aberta por outro caminho (gaveta, banner, link
  // compartilhado): a bolinha dela entra na vista sozinha, sem
  // mexer na rolagem da página.
  useEffect(() => {
    const el = trackRef.current;
    if (!el || !selectedKey) return;
    const button = el.querySelector<HTMLElement>(
      `[data-category-key="${selectedKey}"]`,
    );
    if (!button) return;
    const left = button.offsetLeft - 16;
    const right = button.offsetLeft + button.offsetWidth + 16;
    if (left < el.scrollLeft || right > el.scrollLeft + el.clientWidth) {
      const reduceMotion = window.matchMedia(
        "(prefers-reduced-motion: reduce)",
      ).matches;
      el.scrollTo({ left, behavior: reduceMotion ? "auto" : "smooth" });
    }
  }, [selectedKey]);
  const scrollByPage = (direction: 1 | -1) => {
    const el = trackRef.current;
    if (!el) return;
    const reduceMotion = window.matchMedia(
      "(prefers-reduced-motion: reduce)",
    ).matches;
    el.scrollBy({
      left: direction * el.clientWidth * 0.85,
      behavior: reduceMotion ? "auto" : "smooth",
    });
  };
  const arrowClass =
    "flex h-11 w-11 items-center justify-center rounded-full border border-[var(--border)] bg-white text-[var(--text)] shadow-[0_1px_4px_rgba(0,0,0,0.08)] transition-opacity disabled:opacity-35";
  return (
    <section aria-label="Categorias do catálogo" className="mt-6">
      <div className="flex items-center justify-between gap-3">
        <h2 className="font-display text-lg font-extrabold">O que você procura?</h2>
        {/* Setinhas só quando não cabe tudo (no desktop largo as
            bolinhas se distribuem e as setas somem). */}
        <div
          className={`hidden shrink-0 gap-2 ${hasOverflow ? "sm:flex" : ""}`}
        >
          <button
            type="button"
            onClick={() => scrollByPage(-1)}
            disabled={!canPrev}
            aria-label="Ver categorias anteriores"
            className={arrowClass}
          >
            <ChevronLeft size={20} aria-hidden />
          </button>
          <button
            type="button"
            onClick={() => scrollByPage(1)}
            disabled={!canNext}
            aria-label="Ver próximas categorias"
            className={arrowClass}
          >
            <ChevronRight size={20} aria-hidden />
          </button>
        </div>
      </div>
      <div
        ref={trackRef}
        onScroll={updateArrows}
        role="group"
        aria-label="Categorias — arraste para o lado para ver mais"
        className="no-scrollbar relative -mx-4 mt-1 flex snap-x snap-proximity gap-2.5 overflow-x-auto scroll-px-4 px-4 pb-1"
      >
        {tiles.map((tile, index) => {
          const Icon = tile.icon;
          const isSelected = selectedKey === tile.key;
          // Cartões coloridos: cada categoria ganha um tom suave e o
          // pote sai por cima do cartão. Ofertas fica vermelho cheio.
          const tint = CATEGORY_CARD_TINTS[index % CATEGORY_CARD_TINTS.length];
          return (
            <button
              key={tile.key}
              type="button"
              data-category-key={tile.key}
              onClick={() => onSelect(tile.key, tile.subcategory)}
              aria-pressed={isSelected}
              aria-label={
                tile.highlight
                  ? tile.label
                  : `Categoria ${tile.label}${tile.count > 0 ? "" : ", em breve"}`
              }
              className="cat-card group w-[90px] shrink-0 snap-start pt-5 transition-transform active:scale-95 sm:w-[118px] lg:min-w-0 lg:max-w-[132px] lg:flex-1"
            >
              <span
                className={`cat-box relative block h-[104px] rounded-[22px] sm:h-[128px] transition-transform duration-200 ease-out group-hover:-translate-y-1.5 group-active:-translate-y-1.5 motion-reduce:transition-none ${
                  tile.highlight ? "bg-[var(--accent)]" : ""
                } ${
                  isSelected
                    ? "ring-[3px] ring-[var(--text)]"
                    : ""
                }`}
                style={tile.highlight ? undefined : { backgroundColor: tint }}
              >
                {tile.image ? (
                  <img
                    src={tile.image}
                    alt=""
                    className="cat-pot absolute -top-4 left-1/2 h-[82px] w-[82px] -translate-x-1/2 object-contain object-bottom sm:h-[100px] sm:w-[100px]"
                  />
                ) : (
                  <span
                    className={`cat-pot absolute inset-x-0 top-3 flex justify-center sm:top-4 ${
                      tile.highlight ? "text-white" : "text-[var(--text)]"
                    }`}
                  >
                    <Icon size={44} aria-hidden />
                  </span>
                )}
                <span
                  className={`absolute inset-x-1 bottom-2 flex min-h-[26px] items-end justify-center text-center font-display text-[11px] font-black uppercase leading-[1.1] tracking-wide sm:bottom-2.5 sm:text-xs ${
                    tile.highlight ? "text-white" : "text-[var(--text)]"
                  }`}
                >
                  {tile.shortLabel}
                </span>
              </span>
            </button>
          );
        })}
      </div>
    </section>
  );
}

// Tons suaves dos cartões de categoria (em ordem, repetindo).
export const CATEGORY_CARD_TINTS = [
  "#e6f4f3",
  "#fdebe4",
  "#eeeeee",
  "#fff1d6",
  "#eaf3e4",
  "#ecebfb",
  "#fde7ea",
  "#f6ecdf",
];

// "Pra você" na home (ideias 4 e 5, 17/12/2026): só aparece pra quem
// já usou o site neste aparelho. Vistos recentemente, Comprar de novo
// (último pedido) e, 2 dias depois do pedido, convite pra avaliar.
export function ForYouSection({
  products,
  settings,
  cart,
  favorites,
  onToggleFavorite,
  onOpenProduct,
  onAdd,
}: {
  products: Product[];
  settings: Settings;
  cart: CartLine[];
  favorites: ReadonlySet<number>;
  onToggleFavorite: (product: Product) => void;
  onOpenProduct: (product: Product) => void;
  onAdd: (product: Product, flavor: string, qty: number) => void;
}) {
  const [viewedIds] = useState<number[]>(() => readViewedProducts());
  const [orders] = useState<DeviceOrder[]>(() => readDeviceOrders());
  const [added, setAdded] = useState<ReadonlySet<string>>(new Set());
  const byId = (id: number) => products.find((p) => p.id === id) ?? null;
  const viewed = viewedIds
    .map(byId)
    .filter((p): p is Product => p !== null && !isOutOfStock(p))
    .slice(0, 10);
  const last = orders[0] ?? null;
  const again = (last?.items ?? [])
    .map((it) => ({ it, p: byId(it.productId) }))
    .filter((x): x is { it: DeviceOrder["items"][number]; p: Product } => {
      if (!x.p || isOutOfStock(x.p)) return false;
      const st = flavorStock(x.p, x.it.flavor);
      return st === null || st > 0;
    });
  const reviewable =
    last && Date.now() - new Date(last.at).getTime() > 2 * 24 * 3600 * 1000
      ? (last.items.map((it) => byId(it.productId)).filter(Boolean) as Product[])
      : [];
  if (viewed.length < 2 && again.length === 0 && reviewable.length === 0) return null;
  const openReview = (p: Product) => {
    onOpenProduct(p);
    window.setTimeout(() => {
      document
        .querySelector('section[aria-label="Avaliações de clientes"]')
        ?.scrollIntoView({ behavior: "smooth", block: "start" });
    }, 450);
  };
  return (
    <section aria-label="Pra você" className="mt-12 sm:mt-16">
      {reviewable.length > 0 && (
        <div className="mb-8 rounded-3xl bg-black p-4 text-white sm:p-5">
          <p className="flex items-center gap-2 font-display text-[18px] font-black uppercase">
            <Star size={19} className="fill-[#ffe14d] text-[#ffe14d]" aria-hidden /> Como foi seu pedido?
          </p>
          <p className="mt-1 text-[13px] text-white/75">
            Sua avaliação ajuda outros clientes a escolher. Leva 10 segundos.
          </p>
          <div className="mt-3 flex flex-wrap gap-2">
            {reviewable.slice(0, 4).map((p) => (
              <button
                key={p.id}
                type="button"
                onClick={() => openReview(p)}
                className="inline-flex min-h-10 max-w-full items-center gap-2 rounded-full bg-white px-3 text-left text-[13px] font-bold text-black"
              >
                <Star size={14} className="shrink-0 fill-[#f5b301] text-[#f5b301]" aria-hidden />
                <span className="line-clamp-1">Avaliar {p.name}</span>
              </button>
            ))}
          </div>
        </div>
      )}
      {again.length > 0 && (
        <div className="mb-8">
          <h2 className="font-display text-[22px] font-black leading-tight tracking-tight">
            Comprar de novo
          </h2>
          <p className="text-[13px] text-[var(--dim)]">Do seu último pedido · preço e estoque de hoje</p>
          <div className="no-scrollbar -mx-4 mt-3 flex gap-2.5 overflow-x-auto px-4 pb-1">
            {again.map(({ it, p }) => {
              const k = `${p.id}|${it.flavor}`;
              const img = productImage(p);
              const v = effectivePrice(p, it.flavor);
              const done = added.has(k);
              return (
                <div key={k} className="flex w-[260px] shrink-0 items-center gap-3 rounded-2xl border border-[var(--border)] bg-white p-2.5">
                  <button type="button" onClick={() => onOpenProduct(p)} className="flex h-14 w-14 shrink-0 items-center justify-center overflow-hidden rounded-xl bg-white" aria-label={`Ver ${p.name}`}>
                    {img ? <img src={img} alt="" className="h-full w-full object-contain" /> : <Package size={20} aria-hidden />}
                  </button>
                  <span className="min-w-0 flex-1">
                    <span className="line-clamp-2 text-[12.5px] font-bold leading-tight">{p.name}</span>
                    <span className="block text-[12px] text-[var(--dim)]">
                      {it.flavor ? `${it.flavor} · ` : ""}
                      {brl(v - pixDiscountFor(v, settings))} no Pix
                    </span>
                  </span>
                  <button
                    type="button"
                    disabled={done}
                    onClick={() => {
                      onAdd(p, it.flavor, 1);
                      setAdded((prev) => new Set(prev).add(k));
                    }}
                    aria-label={`Adicionar de novo ${p.name}`}
                    className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-full text-white ${done ? "bg-[#0b7a3e]" : "bg-[var(--button)]"}`}
                  >
                    {done ? <Check size={18} strokeWidth={3} aria-hidden /> : <Plus size={19} strokeWidth={3} aria-hidden />}
                  </button>
                </div>
              );
            })}
          </div>
        </div>
      )}
      {viewed.length >= 2 && (
        <div>
          <h2 className="font-display text-[22px] font-black leading-tight tracking-tight">
            Vistos recentemente
          </h2>
          <div className="no-scrollbar -mx-4 mt-3 flex gap-3 overflow-x-auto px-4 pb-1">
            {viewed.map((p) => (
              <div key={p.id} className="w-[46%] shrink-0 sm:w-[30%]">
                <ProductCard
                  product={p}
                  settings={settings}
                  inCartQty={cart.filter((l) => l.productId === p.id).reduce((s, l) => s + l.qty, 0)}
                  favorite={favorites.has(p.id)}
                  onToggleFavorite={() => onToggleFavorite(p)}
                  onOpen={() => onOpenProduct(p)}
                />
              </div>
            ))}
          </div>
        </div>
      )}
    </section>
  );
}
