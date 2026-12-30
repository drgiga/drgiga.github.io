// O que fica em volta da página: faixa do frete, letreiro, menu lateral, barra de baixo do celular e o lembrete do carrinho.
import { useEffect, useRef, useState, type ReactNode } from "react";
import {
  BicepsFlexed, ChevronDown, Dumbbell, Flame, Heart, Home, LayoutGrid, MapPin, MessageCircle, Wallet, Package, Pill, Tag, TicketPercent, Trophy, Truck, X,
  Zap,
} from "lucide-react";
import { abrirClube } from "./shim/clube";
import { useClube } from "./shim/clube-react";
import { storefrontBrands } from "./Marcas";
import { api } from "./api";
import { formatKm, variantOf } from "./contas";
import { getWatches, removeWatch, onWatchesChange } from "./shim/novidades";
import {
  brl, type Category, CreatinePotIcon, flavorStock, formatCepDigits, freeShippingAreaLabel, helpUrl, inStorefront, inSubcategory, isCurrentSub, isOutOfStock, type LineIcon,
  type MainCategoryKey, mainCategoryOf, type Product, productImage, ProteinBarIcon, savedCepShipping, type Settings, ShakerIcon, ShippingBandsList,
  shortBrl, TAXONOMY, useBackLayer, useSavedCep, whatsappLinkProps, WheyPotIcon, writeSavedCep,
} from "./comum";
import {
  type BottomNavKey, type CatalogNavState, GOALS, inGoal, logoDrGiga, type MenuNavRequest, type SectionRoute,
} from "./navegacao";

/* ---------------------- Faixa de frete no topo ---------------------- */

// Faixa fixa acima do letreiro (pedido do Fernando, 17/12/2026, no
// padrão da Growth: "Faltam R$ X para FRETE GRÁTIS" + seletor de
// região). Três estados: sem CEP (regra geral + "Informar CEP"),
// CEP dentro da área (frete grátis da região + quanto falta, com a
// pílula enchendo) e CEP fora (frete combinado no WhatsApp). O CEP
// fica guardado no aparelho e é o mesmo do checkout.
export function ShippingTopStrip({
  settings,
  cartTotal,
  onOpenChange,
}: {
  settings: Settings;
  cartTotal: number;
  onOpenChange?: (open: boolean) => void;
}) {
  const saved = useSavedCep();
  const [open, setOpen] = useState(false);
  const [input, setInput] = useState(() => formatCepDigits(saved?.cep ?? ""));
  const [status, setStatus] = useState<"idle" | "loading" | "notfound" | "error">("idle");
  const lookupRef = useRef(0);
  const inputRef = useRef<HTMLInputElement>(null);
  const boxRef = useRef<HTMLDivElement>(null);

  const threshold = settings.freeShippingThresholdCents;
  const quote = savedCepShipping(settings, saved, cartTotal);
  const inArea = quote !== null && quote.band !== null;
  const areaThreshold = quote?.band?.freeAboveCents ?? threshold;
  const missing = Math.max(0, areaThreshold - cartTotal);
  const progress =
    cartTotal > 0 && areaThreshold > 0 ? Math.min(100, (cartTotal / areaThreshold) * 100) : 0;
  const placeLabel = saved
    ? saved.neighborhood || saved.city || formatCepDigits(saved.cep)
    : "";

  useEffect(() => {
    onOpenChange?.(open);
    if (!open) return;
    setInput(formatCepDigits(saved?.cep ?? ""));
    setStatus("idle");
    const t = window.setTimeout(() => inputRef.current?.focus(), 60);
    const onDown = (e: PointerEvent) => {
      if (boxRef.current && !boxRef.current.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener("pointerdown", onDown);
    return () => {
      window.clearTimeout(t);
      document.removeEventListener("pointerdown", onDown);
    };
    // Só ao abrir.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open]);

  const lookup = async (digits: string) => {
    const id = ++lookupRef.current;
    setStatus("loading");
    try {
      const data = await api.lookupCep({ cep: digits });
      if (lookupRef.current !== id) return;
      if (data.status !== "found") {
        setStatus(data.status === "notfound" ? "notfound" : "error");
        return;
      }
      writeSavedCep({
        cep: digits,
        street: data.street ?? "",
        neighborhood: data.neighborhood ?? "",
        city: data.city ?? "",
        state: data.state ?? "",
        lat: data.lat ?? null,
        lng: data.lng ?? null,
      });
      setStatus("idle");
      window.setTimeout(() => setOpen(false), 900);
    } catch {
      if (lookupRef.current === id) setStatus("error");
    }
  };

  const onInput = (value: string) => {
    const formatted = formatCepDigits(value);
    setInput(formatted);
    const digits = formatted.replace(/\D/g, "");
    if (digits.length >= 3) void api.prefetchCep({ cep: digits }).catch(() => {});
    if (digits.length === 8) void lookup(digits);
    else {
      lookupRef.current++;
      setStatus("idle");
    }
  };

  const fee = quote?.band?.feeCents ?? null;
  let message: ReactNode;
  if (!saved) {
    message =
      cartTotal > 0 && missing === 0 ? (
        <>
          Pedido acima de {shortBrl(threshold)}: <strong className="font-black">frete grátis</strong>
          <span className="hidden sm:inline"> {freeShippingAreaLabel(settings)}</span> · veja seu CEP
        </>
      ) : (
        <>
          <strong className="font-black">Frete grátis</strong>
          <span className="sm:hidden"> {shortBrl(threshold)}+ {freeShippingAreaLabel(settings).replace(" da loja", "")}</span>
          <span className="hidden sm:inline"> a partir de {shortBrl(threshold)} {freeShippingAreaLabel(settings)} · veja o do seu CEP</span>
        </>
      );
  } else if (inArea) {
    message =
      quote.band?.freeAboveCents == null ? (
        <>Entrega na sua região · {fee !== null ? `frete ${shortBrl(fee)}` : "taxa no WhatsApp"}</>
      ) : cartTotal === 0 ? (
        <>
          {fee !== null && (
            <>
              Frete <strong className="font-black">{shortBrl(fee)}</strong> ·{" "}
            </>
          )}
          <strong className="font-black">grátis</strong>
          <span className="sm:hidden"> {shortBrl(areaThreshold)}+</span>
          <span className="hidden sm:inline"> acima de {shortBrl(areaThreshold)} na sua região</span>
        </>
      ) : missing > 0 ? (
        <>
          Faltam <strong className="font-black">{brl(missing)}</strong>
          <span className="sm:hidden"> p/ frete grátis</span>
          <span className="hidden sm:inline"> para frete grátis na sua região</span>
        </>
      ) : (
        <>
          <strong className="font-black">Frete grátis</strong> garantido no seu CEP!
        </>
      );
  } else {
    message = (
      <>
        <span className="hidden sm:inline">Entrega na sua região: </span>
        <strong className="font-black">Frete combinado</strong> no WhatsApp
      </>
    );
  }

  return (
    <div ref={boxRef} className="relative z-[50] bg-[#ec0a30] text-white">
      {/* Faixa de frete opção B (aprovada 17/12/2026): vermelho vivo, texto branco em negrito, valores em amarelo. */}
      <div className="relative mx-auto flex h-9 max-w-5xl items-center gap-2 px-2.5 sm:px-4">
        <p role="status" className="flex min-w-0 flex-1 items-center justify-center gap-2 text-[14px] font-bold leading-none text-white sm:text-[15.5px] [&_strong]:text-[#ffe14d] [&_strong]:font-black">
          <Truck size={18} strokeWidth={2.4} className="shrink-0 text-[#ffe14d]" aria-hidden />
          <span className="truncate">{message}</span>
        </p>
        <button type="button" onClick={() => setOpen((v) => !v)} aria-expanded={open} aria-label={saved ? `Trocar CEP (${formatCepDigits(saved.cep)})` : "Informar CEP"}
          className="flex h-9 shrink-0 items-center gap-1 border-b-2 border-white px-0.5 font-display text-[12.5px] font-extrabold uppercase leading-none tracking-wide active:opacity-70 sm:text-[13px]">
          <MapPin size={13} aria-hidden />
          <span className="max-w-[84px] truncate sm:max-w-[160px]">{saved ? placeLabel : "Seu CEP"}</span>
        </button>
        {progress > 0 && (
          <span aria-hidden className="absolute bottom-0 left-0 h-[3px] w-full bg-black/20">
            <span className="block h-full bg-[#ffe14d] transition-[width] duration-500" style={{ width: `${progress}%` }} />
          </span>
        )}
      </div>
      {open && (
        <div className="absolute right-2 top-full mt-1.5 w-[min(320px,calc(100vw-16px))] rounded-2xl border border-[var(--border)] bg-white p-3.5 text-[var(--text)] shadow-[0_18px_40px_rgba(0,0,0,0.25)] sm:right-4">
          <div className="flex items-center justify-between">
            <p className="font-display text-[14px] font-extrabold">Ver frete pro seu CEP</p>
            <button
              type="button"
              onClick={() => setOpen(false)}
              aria-label="Fechar"
              className="-mr-1.5 flex h-9 w-9 items-center justify-center rounded-full active:bg-black/5"
            >
              <X size={18} aria-hidden />
            </button>
          </div>
          <input
            ref={inputRef}
            type="text"
            inputMode="numeric"
            autoComplete="postal-code"
            value={input}
            onChange={(e) => onInput(e.target.value)}
            placeholder="00000-000"
            aria-label="CEP"
            className="mt-2 h-12 w-full rounded-xl border border-[var(--border)] px-3.5 text-base font-bold tracking-wider outline-none focus:border-[var(--accent)]"
          />
          <p className="mt-2 min-h-5 text-[13px] font-medium leading-snug text-[var(--dim)]">
            {status === "loading"
              ? "Buscando o CEP…"
              : status === "notfound"
                ? "Não achei esse CEP. Confira os números."
                : status === "error"
                  ? "Não deu pra consultar agora. Tente de novo daqui a pouco."
                  : saved && input.replace(/\D/g, "") === saved.cep
                    ? inArea && quote?.band
                      ? `${[saved.neighborhood, saved.city].filter(Boolean).join(", ") || "Seu CEP"} fica a ${formatKm(quote.distanceKm ?? 0)} da loja: ${fee !== null ? `frete ${shortBrl(fee)}` : "frete a confirmar"}${quote.band.freeAboveCents !== null ? `, grátis a partir de ${shortBrl(quote.band.freeAboveCents)}` : ""}.`
                      : `${[saved.neighborhood, saved.city].filter(Boolean).join(", ") || "Sua região"}: fora das faixas de entrega. O frete é combinado no WhatsApp.`
                    : "O frete depende da distância até a loja:"}
          </p>
          <ShippingBandsList settings={settings} activeId={saved && input.replace(/\D/g, "") === saved.cep ? (quote?.band?.id ?? null) : null} />
          {saved && (
            <button
              type="button"
              onClick={() => {
                writeSavedCep(null);
                setInput("");
                inputRef.current?.focus();
              }}
              className="mt-1 text-[13px] font-bold text-[var(--accent)] underline underline-offset-2"
            >
              Apagar CEP salvo
            </button>
          )}
        </div>
      )}
    </div>
  );
}

// "Chegou!" (prévia 19/12/2026): ao abrir o site, se um sabor que o
// cliente marcou "Avise-me" voltou ao estoque, sobe um aviso com a
// foto e "Ver". Tudo salvo só no aparelho, sem sair do site.
export function ArrivedSheet({
  products,
  onOpen,
}: {
  products: Product[];
  onOpen: (p: Product, flavor: string) => void;
}) {
  const [, setTick] = useState(0);
  const [ready, setReady] = useState(false);
  useEffect(() => onWatchesChange(() => setTick((t) => t + 1)), []);
  useEffect(() => {
    const t = window.setTimeout(() => setReady(true), 900);
    return () => window.clearTimeout(t);
  }, []);
  if (!ready || products.length === 0) return null;
  const hit = getWatches()
    .map((w) => ({ w, p: products.find((x) => x.id === w.id) }))
    .find(({ w, p }) => {
      if (!p || !p.active) return false;
      if (!w.flavor) return !isOutOfStock(p);
      const st = flavorStock(p, w.flavor);
      return st === null || st > 0;
    });
  if (!hit || !hit.p) return null;
  const { w, p } = hit;
  const img = (w.flavor && variantOf(p, w.flavor)?.imageUrl) || productImage(p);
  return (
    <div className="nx-sheet" role="status" aria-live="polite">
      {img && <img src={img} alt="" />}
      <div style={{ flex: 1, minWidth: 0 }}>
        <b>Chegou! 🎉</b>
        <p>
          {w.flavor ? <>O sabor <strong>{w.flavor}</strong> de {p.name} voltou.</> : <>{p.name} voltou ao estoque.</>}
        </p>
      </div>
      <button type="button" className="nx-go" onClick={() => { removeWatch(w.id, w.flavor); onOpen(p, w.flavor); }}>
        Ver
      </button>
      <button type="button" className="nx-x" aria-label="Fechar aviso" onClick={() => removeWatch(w.id, w.flavor)}>
        ×
      </button>
    </div>
  );
}

/* ------------------------- Tarjinha de avisos ------------------------- */

// Tarjinha fina no topo, acima da logo e da busca, em letreiro
// contínuo da direita pra esquerda sem parar e sem salto: a trilha
// tem duas metades idênticas e a animação anda exatamente metade
// da largura (theme.css), então o fim de uma metade encosta no
// começo da outra. A sequência de avisos se repete dentro da
// metade até ela ficar mais larga que qualquer tela (senão sobraria
// faixa vazia no giro). A duração sai da largura real da metade ÷
// velocidade configurada (px/s), então a velocidade é a mesma no
// celular e no desktop. Segurar o dedo (ou passar o mouse) pausa
// pra ler; soltar retoma de onde parou. Quem prefere menos
// movimento vê a tarjinha parada (prefers-reduced-motion).
export function MarqueeStrip({
  messages,
  speed,
  highlight,
  onTap,
}: {
  messages: string[];
  speed: number;
  onTap?: { text: string; go: () => void }; // frase que abre a janela de desconto
  highlight?: string; // frase do tema de data, na cor de destaque
}) {
  const [paused, setPaused] = useState(false);
  const [duration, setDuration] = useState(30);
  const halfRef = useRef<HTMLDivElement | null>(null);
  const totalChars = messages.reduce((sum, message) => sum + message.length, 0);
  const repeats = Math.min(
    8,
    Math.max(1, Math.ceil(280 / Math.max(1, totalChars))),
  );
  const sequence = Array.from({ length: repeats }, () => messages).flat();
  const signature = messages.join("|");

  useEffect(() => {
    const half = halfRef.current;
    if (!half) return;
    const update = () => {
      const width = half.offsetWidth;
      if (width > 0) setDuration(width / speed);
    };
    update();
    const observer = new ResizeObserver(update);
    observer.observe(half);
    return () => observer.disconnect();
  }, [speed, signature, repeats]);

  const renderHalf = (measure: boolean) => (
    <div
      ref={measure ? halfRef : undefined}
      className="flex h-9 shrink-0 items-center"
    >
      {sequence.map((message, index) => (
        <span key={index} className="flex items-center whitespace-nowrap">
          <span
            className={
              index % messages.length === 0
                ? "font-black"
                : "font-bold opacity-90"
            }
            style={highlight && message === highlight ? { color: "var(--accent)" } : undefined}
          >
            {onTap?.text === message ? <button type="button" tabIndex={measure ? undefined : -1} className="h-9 uppercase" style={{ font: "inherit", letterSpacing: "inherit" }} onClick={onTap.go}>{message}</button> : message}
          </span>
          <Zap
            size={13}
            className="mx-5 shrink-0 fill-[var(--accent)] text-[var(--accent)]"
            aria-hidden
          />
        </span>
      ))}
    </div>
  );

  return (
    <div
      role="region"
      aria-label={`Avisos da loja: ${messages.join(". ")}`}
      className="relative h-9 touch-pan-y select-none overflow-hidden bg-[var(--marquee-bg)] font-display text-[13px] uppercase leading-9 tracking-[0.08em] text-[var(--marquee-text)] sm:text-[13.5px]"
      onPointerDown={() => setPaused(true)}
      onPointerUp={() => setPaused(false)}
      onPointerCancel={() => setPaused(false)}
      onPointerLeave={() => setPaused(false)}
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
    >
      <div
        aria-hidden
        className="marquee-track flex h-9 w-max items-center"
        style={{
          animationDuration: `${duration}s`,
          animationPlayState: paused ? "paused" : "running",
        }}
      >
        {renderHalf(true)}
        {renderHalf(false)}
      </div>
    </div>
  );
}

// Ícones de linha da gaveta (pedido do Fernando, 15/12/2026, estilo
// Growth): na gaveta, categoria e atalho usam ícone genérico
// desenhado em círculo preto, sem foto de produto — e o desenho tem
// que ser o objeto que o cliente reconhece (chama no Perder Peso,
// pote nas Proteínas, coqueteleira nos Acessórios). As bolinhas de
// categoria do topo da home continuam com a foto de produto
// configurada, exatamente como estavam.
const DRAWER_CATEGORY_ICONS: Record<MainCategoryKey, LineIcon> = {
  // Pote de whey, não bife: é o que o cliente procura na prateleira.
  proteinas: WheyPotIcon,
  // Raio: pré-treino é energia imediata.
  "pre-treino-energia": Zap,
  // Pote baixo de creatina, não frasco de laboratório.
  "creatina-aminoacidos": CreatinePotIcon,
  // Chama do termogênico (padrão Growth), não balança.
  "perder-peso": Flame,
  // Cápsula: vitamina em cápsula/tablete.
  "vitaminas-saude": Pill,
  // Bíceps flexionado: força e testosterona natural.
  "pre-hormonais": BicepsFlexed,
  // Barrinha na embalagem, não cookie.
  snacks: ProteinBarIcon,
  // Coqueteleira, não copo de refrigerante.
  acessorios: ShakerIcon,
  outros: Package,
};

// Gaveta lateral no padrão das grandes lojas: logo da Dr. Giga no
// topo, atalhos espelhando a barra do rodapé (Whey, Ofertas em
// vermelho, Objetivos e os 20 mais vendidos — este só com produto
// marcado), categorias com ícone de linha genérico (na mesma ordem
// e respeitando categoria oculta) — tocar numa categoria com
// subcategorias expande a lista ali mesmo, com "Ver tudo em
// [Categoria]" primeiro, em vez de navegar direto (modelo Growth,
// pedido do Fernando em 15/12/2026); subcategoria abre a página
// dela e categoria sem subcategoria abre direto. O atalho
// Objetivos expande igual, mostrando os 4 objetivos ali mesmo na
// gaveta (15/12/2026, sem levar pros banners da home); tocar num
// objetivo abre a página dele. "Falar com a loja" fica fixo no
// fim. Tocar num item fecha a gaveta e navega; fechar também
// tocando fora, no X ou com Esc. O carrinho não é tocado.
export function CategoryDrawer({
  products,
  settings,
  currentNav,
  currentSection,
  initialObjectivesExpanded,
  onClose,
  onNavigate,
}: {
  products: Product[];
  settings: Settings;
  currentNav: CatalogNavState;
  currentSection: SectionRoute | null;
  // Verdadeiro quando a gaveta abre pelo "Objetivos" da barra do
  // rodapé: já nasce com os objetivos expandidos nos atalhos.
  initialObjectivesExpanded: boolean;
  onClose: () => void;
  onNavigate: (request: Omit<MenuNavRequest, "seq">) => void;
}) {
  useBackLayer(() => {
    onClose();
    return false;
  });
  const { regras: clube, conta: contaClube } = useClube();
  const active = products.filter((p) => inStorefront(p, settings));
  const closeRef = useRef<HTMLButtonElement | null>(null);
  // Abre já com a categoria atual expandida, pra pessoa se localizar.
  const [expanded, setExpanded] = useState<ReadonlySet<MainCategoryKey>>(
    () =>
      new Set(
        currentNav.tab !== "geral" && !currentNav.goalKey
          ? [currentNav.tab]
          : [],
      ),
  );
  // Objetivos expandidos nos atalhos: nasce aberto quando a gaveta
  // vem do botão Objetivos da barra do rodapé, ou quando o cliente
  // já está numa página de objetivo (pra ele se localizar).
  const [objectivesExpanded, setObjectivesExpanded] = useState(
    () => initialObjectivesExpanded || currentNav.goalKey !== null,
  );

  // Marcas (24/12/2026): abre a lista embaixo, igual a Objetivos e às categorias.
  const brands = settings.brands.menu ? storefrontBrands(products, settings) : [];
  const onBrandPage = currentSection === "marcas" || !!currentSection?.startsWith("marca-");
  const [brandsExpanded, setBrandsExpanded] = useState(onBrandPage);

  // Esc fecha, o foco vai pro X ao abrir e a página atrás não rola
  // enquanto a gaveta está aberta (quem rola é o contêiner raiz).
  useEffect(() => {
    closeRef.current?.focus();
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKey);
    const scroller =
      document.querySelector<HTMLElement>("[data-generated-space-root]") ??
      document.scrollingElement;
    const previousOverflow = scroller instanceof HTMLElement ? scroller.style.overflow : "";
    if (scroller instanceof HTMLElement) scroller.style.overflow = "hidden";
    return () => {
      window.removeEventListener("keydown", onKey);
      if (scroller instanceof HTMLElement) {
        scroller.style.overflow = previousOverflow;
      }
    };
  }, [onClose]);

  const toggleExpanded = (key: MainCategoryKey) =>
    setExpanded((prev) => {
      const next = new Set(prev);
      if (next.has(key)) next.delete(key);
      else next.add(key);
      return next;
    });

  const mains = [...TAXONOMY]
    .sort((a, b) => {
      const orderA = settings.categoryOrder.indexOf(a.key);
      const orderB = settings.categoryOrder.indexOf(b.key);
      return (orderA === -1 ? 99 : orderA) - (orderB === -1 ? 99 : orderB);
    })
    .filter(
      (main) =>
        !settings.hiddenCategories.includes(main.key) &&
        (main.key !== "outros" || active.some((p) => p.category === "outros")),
    );
  const countForMain = (key: MainCategoryKey) =>
    active.filter((p) => mainCategoryOf(p.category) === key).length;
  const countForSub = (key: Category) =>
    active.filter((p) => inSubcategory(p, key)).length;
  const visibleGoals = GOALS.filter(
    (goal) => !settings.goalCuration.hiddenGoals.includes(goal.key),
  );
  const bestSellerCount = active.filter((p) => p.bestSeller).length;
  // Atalho Whey destacado quando o cliente já está na página dele
  // (Proteínas > Whey Protein), igual ao item vermelho da barra.
  const isWheyCurrent =
    !currentNav.goalKey &&
    currentNav.tab === "proteinas" &&
    isCurrentSub(currentNav.subcategory, "proteinas-whey");
  const lojaHelpUrl = helpUrl(settings.whatsappNumber);
  // Sem quantidade de produtos pro cliente (pedido do Fernando em
  // 15/12/2026): contador só dentro do Gerenciar. Categoria/objetivo
  // vazio continua avisando "Em breve", sem número.
  const emptySuffix = (count: number) => (count > 0 ? "" : ", em breve");

  const sectionTitleClass =
    "px-5 pb-1.5 pt-5 font-display text-[12px] font-black uppercase tracking-[0.14em] text-[var(--dim)]";

  return (
    <div
      className="fixed inset-0 z-[70]"
      role="dialog"
      aria-modal="true"
      aria-label="Menu de categorias"
    >
      <div aria-hidden className="drawer-backdrop absolute inset-0 bg-black/55" />
      {/* Área de fechar tocando fora: só a faixa visível ao lado do
          painel (largura da tela menos a da gaveta). */}
      <button
        type="button"
        aria-label="Fechar menu de categorias tocando fora"
        onClick={onClose}
        className="absolute inset-y-0 right-0 h-full cursor-pointer"
        style={{ width: "calc(100% - min(88vw, 360px))" }}
      />
      <div className="drawer-panel absolute inset-y-0 left-0 flex w-[min(88vw,360px)] flex-col bg-white shadow-[24px_0_48px_rgba(0,0,0,0.35)]">
        <div
          className="flex shrink-0 items-center justify-between gap-3 bg-black px-4 pb-3"
          style={{
            paddingTop:
              "calc(var(--header-height, 0px) + var(--twsa-safe-area-inset-top, 0px) + 0.75rem)",
          }}
        >
          <button
            type="button"
            onClick={() => onNavigate({ kind: "inicio" })}
            aria-label="Dr. Giga Suplementos — voltar ao início"
            className="flex h-[52px] w-[132px] items-center justify-center active:scale-95"
          >
            <img
              src={logoDrGiga}
              alt=""
              draggable={false}
              className="pointer-events-none h-[46px] w-auto select-none"
            />
          </button>
          <button
            ref={closeRef}
            type="button"
            onClick={onClose}
            aria-label="Fechar menu de categorias"
            className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-white/10 text-white active:scale-95"
          >
            <X size={21} strokeWidth={2.5} aria-hidden />
          </button>
        </div>

        <nav
          aria-label="Categorias, objetivos e destaques da loja"
          className="min-h-0 flex-1 overflow-y-auto overscroll-contain pb-4"
        >
          {/* Atalhos no topo espelhando a barra do rodapé (pedido do
              Fernando, 15/12/2026): o cliente aprende um mapa só —
              Whey, Ofertas, Objetivos e os 20 mais vendidos antes
              das categorias. Objetivos não navega: expande ali
              mesmo mostrando os 4 objetivos, igual categoria
              expande subcategoria (15/12/2026). */}
          <p className={sectionTitleClass}>Atalhos</p>
          <ul>
            <li>
              <button
                type="button"
                onClick={() =>
                  onNavigate({
                    kind: "subcategoria",
                    mainKey: "proteinas",
                    subcategory: "proteinas-whey",
                  })
                }
                aria-current={isWheyCurrent ? "page" : undefined}
                aria-label="Whey Protein"
                className={`flex min-h-[60px] w-full items-center gap-3 px-4 py-2 text-left active:bg-[var(--space-surface-alt)] ${
                  isWheyCurrent ? "bg-[var(--space-surface-alt)]" : ""
                }`}
              >
                <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-black text-white">
                  <WheyPotIcon size={21} strokeWidth={2.1} aria-hidden />
                </span>
                <span className="min-w-0 flex-1">
                  <span
                    className={`block truncate text-[15px] font-bold leading-tight ${
                      isWheyCurrent ? "text-[var(--accent)]" : ""
                    }`}
                  >
                    Whey
                  </span>
                  <span className="block text-[12px] font-medium text-[var(--dim)]">
                    Whey Protein
                  </span>
                </span>
              </button>
            </li>
            <li>
              <button
                type="button"
                onClick={() => onNavigate({ kind: "ofertas" })}
                aria-label="Ofertas"
                className="flex min-h-[60px] w-full items-center gap-3 px-4 py-2 text-left active:bg-[var(--space-surface-alt)]"
              >
                <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-[var(--accent)] text-white">
                  <TicketPercent size={20} aria-hidden />
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block truncate font-display text-[15px] font-black uppercase leading-tight text-[var(--accent)]">
                    Ofertas
                  </span>
                  <span className="block text-[12px] font-medium text-[var(--dim)]">
                    Descontos acima de 15%
                  </span>
                </span>
              </button>
            </li>
            {visibleGoals.length > 0 && (
              <li>
                {/* Objetivos expande dentro da gaveta (pedido do
                    Fernando, 15/12/2026), no mesmo modelo das
                    categorias: tocar mostra/esconde os 4 objetivos
                    ali mesmo, sem levar pros banners da home;
                    tocar num objetivo abre a página dele. */}
                <button
                  type="button"
                  onClick={() => setObjectivesExpanded((prev) => !prev)}
                  aria-expanded={objectivesExpanded}
                  aria-current={currentNav.goalKey ? "page" : undefined}
                  aria-label={`Objetivos, ${objectivesExpanded ? "esconder" : "mostrar"} objetivos`}
                  className={`flex min-h-[60px] w-full items-center gap-3 px-4 py-2 text-left active:bg-[var(--space-surface-alt)] ${
                    currentNav.goalKey ? "bg-[var(--space-surface-alt)]" : ""
                  }`}
                >
                  <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-black text-white">
                    <Dumbbell size={20} aria-hidden />
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-[15px] font-bold leading-tight">
                      Objetivos
                    </span>
                    <span className="block text-[12px] font-medium text-[var(--dim)]">
                      Comprar por objetivo
                    </span>
                  </span>
                  <ChevronDown
                    size={20}
                    aria-hidden
                    className={`shrink-0 text-[var(--dim)] transition-transform duration-200 ${objectivesExpanded ? "rotate-180" : ""}`}
                  />
                </button>
                {objectivesExpanded && (
                  <ul aria-label="Objetivos">
                    {visibleGoals.map((goal) => {
                      const count = active.filter((p) =>
                        inGoal(p, goal, settings),
                      ).length;
                      const isCurrent = currentNav.goalKey === goal.key;
                      return (
                        <li key={goal.key}>
                          <button
                            type="button"
                            onClick={() =>
                              onNavigate({ kind: "objetivo", goalKey: goal.key })
                            }
                            aria-current={isCurrent ? "page" : undefined}
                            aria-label={`Objetivo ${goal.label}${emptySuffix(count)}`}
                            className={`flex min-h-[52px] w-full items-center gap-3 py-1.5 pl-[72px] pr-4 text-left text-sm active:bg-[var(--space-surface-alt)] ${
                              isCurrent ? "bg-[var(--space-surface-alt)]" : ""
                            }`}
                          >
                            <span className="h-9 w-9 shrink-0 overflow-hidden rounded-full bg-black ring-1 ring-[var(--border)]">
                              <img
                                src={goal.image}
                                alt=""
                                loading="lazy"
                                className="h-full w-full object-cover object-[center_18%]"
                              />
                            </span>
                            <span className="min-w-0 flex-1">
                              <span
                                className={`block truncate leading-tight ${
                                  isCurrent
                                    ? "font-extrabold text-[var(--accent)]"
                                    : "font-bold"
                                }`}
                              >
                                {goal.label}
                              </span>
                              {count === 0 && (
                                <span className="block text-[12px] font-medium text-[var(--dim)]">
                                  Em breve
                                </span>
                              )}
                            </span>
                          </button>
                        </li>
                      );
                    })}
                  </ul>
                )}
              </li>
            )}
            {brands.length > 0 && (
              <li>
                <button
                  type="button"
                  onClick={() => setBrandsExpanded((prev) => !prev)}
                  aria-expanded={brandsExpanded}
                  aria-label={`Marcas, ${brandsExpanded ? "esconder" : "mostrar"} marcas`}
                  className={`flex min-h-[60px] w-full items-center gap-3 px-4 py-2 text-left active:bg-[var(--space-surface-alt)] ${
                    onBrandPage ? "bg-[var(--space-surface-alt)]" : ""
                  }`}
                >
                  <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-black text-white">
                    <Tag size={20} aria-hidden />
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-[15px] font-bold leading-tight">Marcas</span>
                    <span className="block text-[12px] font-medium text-[var(--dim)]">Comprar por marca</span>
                  </span>
                  <ChevronDown
                    size={20}
                    aria-hidden
                    className={`shrink-0 text-[var(--dim)] transition-transform duration-200 ${brandsExpanded ? "rotate-180" : ""}`}
                  />
                </button>
                {brandsExpanded && (
                  <ul aria-label="Marcas">
                    {brands.map((brand) => {
                      const isCurrent = currentSection === `marca-${brand.slug}`;
                      return (
                        <li key={brand.slug}>
                          <button
                            type="button"
                            onClick={() => onNavigate({ kind: "marca", brandSlug: brand.slug })}
                            aria-current={isCurrent ? "page" : undefined}
                            aria-label={`Marca ${brand.name}`}
                            className={`flex w-full items-center gap-3 pl-[72px] pr-4 text-left text-sm active:bg-[var(--space-surface-alt)] min-h-11 py-2 ${isCurrent ? "bg-[var(--space-surface-alt)]" : ""}`}
                          >
                            <span className={`min-w-0 flex-1 truncate leading-tight ${isCurrent ? "font-extrabold text-[var(--accent)]" : "font-bold"}`}>
                              {brand.name}
                            </span>
                          </button>
                        </li>
                      );
                    })}
                  </ul>
                )}
              </li>
            )}
            {clube && (
              <li>
                <button
                  type="button"
                  onClick={() => {
                    onClose();
                    window.setTimeout(() => abrirClube(), 60);
                  }}
                  className="flex min-h-[60px] w-full items-center gap-3 px-4 py-2 text-left active:bg-[var(--space-surface-alt)]"
                >
                  <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-black text-white">
                    <Wallet size={20} aria-hidden />
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-[15px] font-bold leading-tight">{contaClube ? "Meus pontos" : clube.nome}</span>
                    <span className="block text-[12px] font-medium text-[var(--dim)]">
                      {contaClube
                        ? `${contaClube.saldo.toLocaleString("pt-BR")} pontos${contaClube.credito > 0 ? ` · ${brl(contaClube.credito)} de crédito` : ""}`
                        : "Suas compras viram crédito"}
                    </span>
                  </span>
                </button>
              </li>
            )}
            <li>
              <button
                type="button"
                onClick={() => onNavigate({ kind: "favoritos" })}
                aria-label="Favoritos e comprar de novo"
                className="flex min-h-[60px] w-full items-center gap-3 px-4 py-2 text-left active:bg-[var(--space-surface-alt)]"
              >
                <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-black text-white">
                  <Heart size={20} aria-hidden />
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block truncate text-[15px] font-bold leading-tight">
                    Favoritos
                  </span>
                  <span className="block text-[12px] font-medium text-[var(--dim)]">
                    Salvos neste aparelho · comprar de novo
                  </span>
                </span>
              </button>
            </li>
            {bestSellerCount > 0 && (
              <li>
                <button
                  type="button"
                  onClick={() => onNavigate({ kind: "mais-vendidos" })}
                  aria-label="Os 20 mais vendidos"
                  className="flex min-h-[60px] w-full items-center gap-3 px-4 py-2 text-left active:bg-[var(--space-surface-alt)]"
                >
                  <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-black text-white">
                    <Trophy size={20} aria-hidden />
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-[15px] font-bold leading-tight">
                      Os 20 mais vendidos
                    </span>
                  </span>
                </button>
              </li>
            )}
          </ul>

          <p className={sectionTitleClass}>Categorias</p>
          <ul>
            {mains.map((main) => {
              const Icon = DRAWER_CATEGORY_ICONS[main.key];
              const count = countForMain(main.key);
              const subs = main.subcategories.filter(
                (sub) => !sub.group && !settings.hiddenCategories.includes(sub.key),
              );
              const expandable = subs.length > 1;
              const isExpanded = expanded.has(main.key);
              const isCurrent =
                !currentNav.goalKey && currentNav.tab === main.key;
              return (
                <li key={main.key}>
                  {/* Modelo Growth (pedido do Fernando, 15/12/2026, a
                      partir do print do menu deles): tocar numa
                      categoria com subcategorias NÃO navega direto —
                      expande as subcategorias ali mesmo na gaveta,
                      com a setinha indicando aberto/fechado, e a
                      primeira opção da lista aberta é "Ver tudo em
                      [Categoria]", que aí sim abre a página com
                      todos os produtos. Categoria sem subcategoria
                      (Acessórios, Outros) abre direto. */}
                  <div
                    className={`flex items-stretch ${isCurrent ? "bg-[var(--space-surface-alt)]" : ""}`}
                  >
                    <button
                      type="button"
                      onClick={() =>
                        expandable
                          ? toggleExpanded(main.key)
                          : onNavigate({ kind: "categoria", mainKey: main.key })
                      }
                      aria-expanded={expandable ? isExpanded : undefined}
                      aria-current={isCurrent && currentNav.subcategory === "todas" ? "page" : undefined}
                      aria-label={
                        expandable
                          ? `Categoria ${main.label}${emptySuffix(count)}, ${isExpanded ? "esconder" : "mostrar"} subcategorias`
                          : `Categoria ${main.label}${emptySuffix(count)}`
                      }
                      className="flex min-h-[60px] min-w-0 flex-1 items-center gap-3 px-4 py-2 text-left active:bg-[var(--space-surface-alt)]"
                    >
                      <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-black text-white">
                        <Icon size={21} strokeWidth={2.1} aria-hidden />
                      </span>
                      <span className="min-w-0 flex-1">
                        <span className="block truncate text-[15px] font-bold leading-tight">
                          {main.label}
                        </span>
                        {count === 0 && (
                          <span className="block text-[12px] font-medium text-[var(--dim)]">
                            Em breve
                          </span>
                        )}
                      </span>
                      {expandable && (
                        <ChevronDown
                          size={20}
                          aria-hidden
                          className={`shrink-0 text-[var(--dim)] transition-transform duration-200 ${isExpanded ? "rotate-180" : ""}`}
                        />
                      )}
                    </button>
                  </div>
                  {expandable && isExpanded && (
                    <ul aria-label={`Subcategorias de ${main.label}`}>
                      {/* Primeira opção da lista aberta, como na
                          Growth: abre a página com todos os produtos
                          da categoria. */}
                      <li>
                        <button
                          type="button"
                          onClick={() =>
                            onNavigate({ kind: "categoria", mainKey: main.key })
                          }
                          aria-current={
                            isCurrent && currentNav.subcategory === "todas"
                              ? "page"
                              : undefined
                          }
                          aria-label={`Ver tudo em ${main.label}${emptySuffix(count)}`}
                          className={`flex min-h-11 w-full items-center gap-2 py-2 pl-[72px] pr-4 text-left text-sm active:bg-[var(--space-surface-alt)] ${
                            isCurrent && currentNav.subcategory === "todas"
                              ? "font-extrabold text-[var(--accent)]"
                              : "font-extrabold"
                          }`}
                        >
                          <span className="min-w-0 flex-1 truncate">
                            Ver tudo em {main.label}
                          </span>
                          {count === 0 && (
                            <span className="shrink-0 text-[12px] font-medium text-[var(--dim)]">
                              Em breve
                            </span>
                          )}
                        </button>
                      </li>
                      {subs.map((sub) => {
                        const subCount = countForSub(sub.key);
                        const subCurrent =
                          isCurrent && isCurrentSub(currentNav.subcategory, sub.key);
                        return (
                          <li key={sub.key}>
                            <button
                              type="button"
                              onClick={() =>
                                onNavigate({
                                  kind: "subcategoria",
                                  mainKey: main.key,
                                  subcategory: sub.key,
                                })
                              }
                              aria-current={subCurrent ? "page" : undefined}
                              aria-label={`Subcategoria ${sub.label} de ${main.label}${emptySuffix(subCount)}`}
                              className={`flex min-h-11 w-full items-center gap-2 py-2 pl-[72px] pr-4 text-left text-sm active:bg-[var(--space-surface-alt)] ${
                                subCurrent
                                  ? "font-extrabold text-[var(--accent)]"
                                  : "font-semibold"
                              }`}
                            >
                              <span className="min-w-0 flex-1 truncate">
                                {sub.label}
                              </span>
                              {subCount === 0 && (
                                <span className="shrink-0 text-[12px] font-medium text-[var(--dim)]">
                                  Em breve
                                </span>
                              )}
                            </button>
                          </li>
                        );
                      })}
                    </ul>
                  )}
                </li>
              );
            })}
          </ul>


        </nav>

        {lojaHelpUrl && (
          <div className="shrink-0 border-t border-[var(--border)] px-4 pb-safe pt-3">
            <a
              href={lojaHelpUrl}
              {...whatsappLinkProps()}
              onClick={onClose}
              aria-label="Falar com a loja pelo WhatsApp"
              className="mb-3 flex min-h-12 items-center justify-center gap-2 rounded-full bg-[#1fa855] px-6 font-display text-sm font-extrabold uppercase text-white active:scale-[0.98]"
            >
              <MessageCircle size={18} aria-hidden /> Falar com a loja
            </a>
          </div>
        )}
      </div>
    </div>
  );
}

export function BottomNavBar({
  active,
  onInicio,
  onWhey,
  onOfertas,
  onCategorias,
  onObjetivos,
  cartSlot,
}: {
  cartSlot?: ReactNode;
  active: BottomNavKey | null;
  onInicio: () => void;
  onWhey: () => void;
  onOfertas: () => void;
  onCategorias: () => void;
  onObjetivos: () => void;
}) {
  const items: {
    key: BottomNavKey;
    label: string;
    ariaLabel: string;
    icon: LineIcon;
    onClick: () => void;
  }[] = [
    {
      key: "inicio",
      label: "Início",
      ariaLabel: "Ir para o início",
      icon: Home,
      onClick: onInicio,
    },
    {
      key: "whey",
      label: "Whey",
      ariaLabel: "Ver Whey Protein",
      icon: WheyPotIcon,
      onClick: onWhey,
    },
    {
      key: "ofertas",
      label: "Ofertas",
      ariaLabel: "Ver ofertas",
      icon: TicketPercent,
      onClick: onOfertas,
    },
    {
      key: "categorias",
      label: "Categorias",
      ariaLabel: "Abrir categorias",
      icon: LayoutGrid,
      onClick: onCategorias,
    },
    {
      key: "objetivos",
      label: "Objetivos",
      ariaLabel: "Abrir objetivos no menu",
      icon: Dumbbell,
      onClick: onObjetivos,
    },
  ];
  return (
    <nav
      aria-label="Navegação principal"
      className={`sheet-up fixed inset-x-0 bottom-0 z-40 border-t pb-safe shadow-[0_-6px_24px_rgba(0,0,0,0.10)] sm:hidden ${
        cartSlot ? "border-black bg-black" : "border-[var(--border)] bg-white"
      }`}
    >
      {cartSlot}
      {/* Com produto no carrinho os botões do menu somem e fica só a
          barra do pedido (igual Growth, pedido do Fernando 17/12). */}
      {!cartSlot && (
      <div className="mx-auto grid max-w-xl grid-cols-5">
        {items.map((item) => {
          const Icon = item.icon;
          const isActive = active === item.key;
          return (
            <button
              key={item.key}
              type="button"
              onClick={item.onClick}
              aria-label={item.ariaLabel}
              aria-current={isActive ? "page" : undefined}
              className={`flex min-h-[58px] flex-col items-center justify-center gap-[3px] px-1 py-1.5 active:bg-[var(--space-surface-alt)] ${
                isActive ? "text-[var(--accent)]" : "text-[#3d3833]"
              }`}
            >
              <Icon
                size={22}
                strokeWidth={isActive ? 2.5 : 2.2}
                aria-hidden
              />
              <span
                className={`text-[11px] leading-none ${
                  isActive ? "font-black" : "font-bold"
                }`}
              >
                {item.label}
              </span>
            </button>
          );
        })}
      </div>
      )}
    </nav>
  );
}

const CART_REMINDER_SEEN = "drgiga-lembrete-carrinho";
const CART_REMINDER_CSS = `
.drg-lemb{position:fixed;z-index:41;left:12px;right:12px;max-width:420px;margin-left:auto;background:#fff;color:#111;border:1px solid rgba(0,0,0,.08);border-radius:18px;box-shadow:0 14px 36px rgba(0,0,0,.22);padding:12px 12px 12px 12px;display:flex;align-items:center;gap:10px;animation:drg-lemb-in .28s cubic-bezier(.2,.8,.2,1) both}
@media (min-width:640px){.drg-lemb{right:24px;left:auto;width:400px}}
.drg-lemb.out{animation:drg-lemb-out .2s ease-in both}
.drg-lemb-ph{display:flex;flex-shrink:0}
.drg-lemb-ph span{width:42px;height:42px;border-radius:12px;background:#f4f4f4 center/contain no-repeat;border:2px solid #fff;box-shadow:0 1px 3px rgba(0,0,0,.12)}
.drg-lemb-ph span+span{margin-left:-16px}
.drg-lemb-tx{min-width:0;flex:1;line-height:1.25}
.drg-lemb-tx b{display:block;font-family:var(--font-display,inherit);font-weight:900;font-size:14px;line-height:1.2}
.drg-lemb-tx small{display:block;font-size:12px;color:#5f5a55;margin-top:3px;white-space:nowrap}
.drg-lemb-tx small em{font-style:normal;font-weight:800;color:#0a7a3c}
.drg-lemb-go{flex-shrink:0;min-height:40px;padding:0 12px;border-radius:999px;background:var(--button,#00a651);color:#fff;font-family:var(--font-display,inherit);font-weight:800;font-size:12.5px;text-transform:uppercase;border:0}
.drg-lemb-x{position:absolute;top:-10px;right:-6px;width:28px;height:28px;border-radius:50%;background:#111;color:#fff;display:flex;align-items:center;justify-content:center;border:2px solid #fff}
@keyframes drg-lemb-in{from{opacity:0;transform:translateY(14px)}to{opacity:1;transform:none}}
@keyframes drg-lemb-out{to{opacity:0;transform:translateY(10px)}}
@media (prefers-reduced-motion:reduce){.drg-lemb,.drg-lemb.out{animation:none}}
`;
export function readCartReminderConfig(settings: unknown): { on: boolean; minutes: number; title: string } {
  const c = (settings as { cartReminder?: { ativo?: boolean; minutos?: number; titulo?: string } | null } | undefined)
    ?.cartReminder;
  const m = Number(c?.minutos);
  return {
    on: c?.ativo !== false,
    minutes: Number.isFinite(m) && m >= 0 ? m : 30,
    title: (c?.titulo ?? "").trim() || "Seu carrinho está te esperando",
  };
}
export function CartReminder({
  eligible,
  settings,
  count,
  totalPixCents,
  photos,
  onContinue,
}: {
  eligible: boolean; // carrinho de visita anterior, decidido ao abrir o site
  settings: unknown;
  count: number;
  totalPixCents: number;
  photos: string[];
  onContinue: () => void;
}) {
  const cfg = readCartReminderConfig(settings);
  const [phase, setPhase] = useState<"wait" | "show" | "out" | "done">("wait");
  const [bottom, setBottom] = useState(96);
  const boxRef = useRef<HTMLDivElement | null>(null);
  const startCount = useRef(count);
  useEffect(() => {
    if (!eligible || !cfg.on || count <= 0) return;
    try {
      if (window.sessionStorage.getItem(CART_REMINDER_SEEN)) return;
    } catch {
      /* sem sessionStorage: mostra assim mesmo */
    }
    const t = window.setTimeout(() => {
      try {
        window.sessionStorage.setItem(CART_REMINDER_SEEN, "1");
      } catch {
        /* ok */
      }
      setPhase("show");
    }, 1200);
    return () => window.clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [eligible, cfg.on]);
  // Mexeu no carrinho: o lembrete já cumpriu o papel.
  useEffect(() => {
    if (phase === "show" && count !== startCount.current) setPhase("out");
    if (phase === "wait") startCount.current = count;
  }, [count, phase]);
  useEffect(() => {
    if (phase !== "show") return;
    const t = window.setTimeout(() => setPhase("out"), 14000);
    return () => window.clearTimeout(t);
  }, [phase]);
  useEffect(() => {
    if (phase !== "out") return;
    const t = window.setTimeout(() => setPhase("done"), 220);
    return () => window.clearTimeout(t);
  }, [phase]);
  // Fica logo acima da barra do pedido (celular e computador).
  useEffect(() => {
    if (phase !== "show" && phase !== "out") return;
    const place = () => {
      const bars = Array.from(
        document.querySelectorAll<HTMLElement>('nav[aria-label="Navegação principal"], [data-drg-cartbar]'),
      ).filter((el) => el.offsetHeight > 0 && el.getBoundingClientRect().top < window.innerHeight);
      const top = bars.length ? Math.min(...bars.map((el) => el.getBoundingClientRect().top)) : window.innerHeight - 12;
      setBottom(Math.max(12, Math.round(window.innerHeight - top + 14)));
    };
    place();
    const t = window.setInterval(place, 400);
    window.addEventListener("resize", place);
    return () => {
      window.clearInterval(t);
      window.removeEventListener("resize", place);
    };
  }, [phase]);
  // O botão do WhatsApp sobe junto pra não ficar por baixo do cartão.
  useEffect(() => {
    const root = document.documentElement;
    if (phase === "show" && boxRef.current) root.style.setProperty("--drg-lemb", `${boxRef.current.offsetHeight + 12}px`);
    else root.style.setProperty("--drg-lemb", "0px");
  }, [phase, bottom]);
  useEffect(() => {
    if (document.getElementById("drg-lemb-css")) return;
    const st = document.createElement("style");
    st.id = "drg-lemb-css";
    st.textContent = CART_REMINDER_CSS;
    document.head.appendChild(st);
  }, []);
  if (phase !== "show" && phase !== "out") return null;
  return (
    <div
      ref={boxRef}
      role="status"
      className={`drg-lemb${phase === "out" ? " out" : ""}`}
      style={{ bottom: `calc(${bottom}px)` }}
    >
      {photos.length > 0 && (
        <div className="drg-lemb-ph" aria-hidden>
          {photos.slice(0, 3).map((src, i) => (
            <span key={i} style={{ backgroundImage: `url("${src}")`, zIndex: 3 - i }} />
          ))}
        </div>
      )}
      <div className="drg-lemb-tx">
        <b>{cfg.title}</b>
        <small>
          <em>{brl(totalPixCents)} no Pix</em> · {count} {count === 1 ? "item" : "itens"}
        </small>
      </div>
      <button
        type="button"
        className="drg-lemb-go"
        onClick={() => {
          setPhase("done");
          onContinue();
        }}
      >
        Continuar
      </button>
      <button type="button" className="drg-lemb-x" aria-label="Fechar aviso do carrinho" onClick={() => setPhase("out")}>
        <X size={15} aria-hidden />
      </button>
    </div>
  );
}
