// Busca por marca (pedido do Fernando, 24/12/2026): carrossel de mini banners com o logo das marcas principais na página
// inicial, lista de todas as marcas no menu lateral, página de cada marca (/marca/<nome>/) e a página com todas (/marcas/).
// As marcas saem do cadastro dos produtos (campo marca); a escolha das principais e os logos, de config.marcas.
import { useEffect, useMemo, useRef, useState } from "react";
import { ArrowRight, ChevronLeft, ChevronRight, Package, Tag } from "lucide-react";
import { ProductCard, slugify } from "./cartao";
import { type CartLine, inStorefront, isOutOfStock, type MainCategoryKey, mainCategoryOf, type Product, type Settings, TAXONOMY } from "./comum";
import { routeUrl, type SectionRoute } from "./navegacao";

export type Brand = { name: string; slug: string; logo: string; background: string; main: boolean; products: Product[] };

const semAcento = (t: string) => t.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().trim();

// Todas as marcas com produto na vitrine: as principais na ordem do painel e, depois delas, as outras de A a Z.
export function storefrontBrands(products: Product[], settings: Settings): Brand[] {
  const hidden = new Set(settings.brands.hidden.map(semAcento));
  const byKey = new Map<string, Brand>();
  for (const p of products) {
    const name = (p.brand ?? "").trim();
    const key = semAcento(name);
    if (!key || hidden.has(key) || !inStorefront(p, settings)) continue;
    const brand = byKey.get(key);
    if (brand) brand.products.push(p);
    else byKey.set(key, { name, slug: slugify(name), logo: "", background: "#ffffff", main: false, products: [p] });
  }
  const mains: Brand[] = [];
  for (const item of settings.brands.items) {
    const brand = byKey.get(semAcento(item.name));
    if (!brand || brand.main) continue;
    brand.logo = item.logo;
    brand.background = item.background;
    brand.main = item.visible;
    if (item.visible) mains.push(brand);
  }
  const others = [...byKey.values()].filter((b) => !b.main).sort((a, b) => a.name.localeCompare(b.name, "pt-BR"));
  return [...mains, ...others];
}

// O fundo escolhido no painel é escuro? Decide a cor do nome quando a marca não tem logo.
function isDark(hex: string): boolean {
  const n = Number.parseInt(hex.slice(1), 16);
  return 0.299 * ((n >> 16) & 255) + 0.587 * ((n >> 8) & 255) + 0.114 * (n & 255) < 150;
}

function BrandLogo({ brand, small = false }: { brand: Brand; small?: boolean }) {
  if (brand.logo)
    return <img src={brand.logo} alt="" loading="lazy" draggable={false} className="h-full w-full select-none object-contain" />;
  return (
    <span
      className={`line-clamp-2 text-center font-display font-black uppercase leading-tight tracking-tight ${small ? "text-[9px]" : "text-[17px]"}`}
      style={{ color: isDark(brand.background) ? "#fff" : "#111" }}
    >
      {small ? brand.name.slice(0, 2) : brand.name}
    </span>
  );
}

// Logo pequeno, em bolinha, para a lista do menu.
export function BrandDot({ brand }: { brand: Brand }) {
  return (
    <span
      className="flex h-9 w-[58px] shrink-0 items-center justify-center overflow-hidden rounded-lg px-1.5 py-1 ring-1 ring-black/10"
      style={{ backgroundColor: brand.background }}
      aria-hidden
    >
      <BrandLogo brand={brand} small />
    </span>
  );
}

function BrandTile({ brand, onOpen }: { brand: Brand; onOpen: (section: SectionRoute) => void }) {
  const section: SectionRoute = `marca-${brand.slug}`;
  return (
    <a
      href={routeUrl(`#${section}`)}
      onClick={(e) => {
        e.preventDefault();
        onOpen(section);
      }}
      aria-label={`Ver produtos ${brand.name}`}
      data-bfx="lift"
      draggable={false}
      className="flex aspect-[8/5] w-full items-center justify-center overflow-hidden rounded-[20px] px-[13%] py-[11%] shadow-[0_12px_24px_-14px_rgba(0,0,0,0.5)] ring-1 ring-black/10"
      style={{ backgroundColor: brand.background }}
    >
      <BrandLogo brand={brand} />
    </a>
  );
}

const AUTO_MS = 3200;

// Carrossel das marcas principais: anda sozinho, devagar, uma marca por vez. Para enquanto a pessoa toca, passa o mouse ou
// usa o teclado, quando sai da tela e para quem pede menos movimento.
export function BrandsCarousel({ brands, title, onOpen }: { brands: Brand[]; title: string; onOpen: (section: SectionRoute) => void }) {
  const boxRef = useRef<HTMLElement | null>(null);
  const trackRef = useRef<HTMLDivElement | null>(null);
  const holdUntil = useRef(0);
  const mains = brands.filter((b) => b.main);
  const calm = () => window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const move = (dir: 1 | -1, steps: number) => {
    const el = trackRef.current;
    const first = el?.firstElementChild as HTMLElement | null;
    if (!el || !first) return;
    const max = el.scrollWidth - el.clientWidth;
    if (max <= 4) return;
    const atEnd = dir > 0 ? el.scrollLeft >= max - 4 : el.scrollLeft <= 4;
    const left = atEnd ? (dir > 0 ? 0 : max) : el.scrollLeft + dir * steps * (first.offsetWidth + 12);
    el.scrollTo({ left, behavior: calm() ? "auto" : "smooth" });
  };
  const hold = (ms = 6000) => {
    holdUntil.current = Date.now() + ms;
  };
  useEffect(() => {
    const box = boxRef.current;
    if (!box || calm()) return;
    let inView = false;
    const io = new IntersectionObserver((entries) => (inView = entries.some((e) => e.isIntersecting)), { threshold: 0.4 });
    io.observe(box);
    const t = window.setInterval(() => {
      if (!inView || document.hidden || Date.now() < holdUntil.current) return;
      if (box.matches(":hover") || box.contains(document.activeElement)) return;
      move(1, 1);
    }, AUTO_MS);
    return () => {
      window.clearInterval(t);
      io.disconnect();
    };
  }, []);
  if (mains.length === 0) return null;
  const arrow =
    "absolute top-1/2 z-10 hidden h-11 w-11 -translate-y-1/2 items-center justify-center rounded-full border border-[var(--border)] bg-white text-[var(--text)] shadow-[0_6px_18px_rgba(0,0,0,0.22)] active:scale-95 sm:flex";
  return (
    <section ref={boxRef} id="marcas" aria-label={title} className="mt-20 scroll-mt-40 sm:mt-24">
      <div className="flex items-center justify-between gap-3">
        <h2 className="font-display text-[24px] font-black leading-tight tracking-tight">{title}</h2>
        <a
          href={routeUrl("#marcas")}
          onClick={(e) => {
            e.preventDefault();
            onOpen("marcas");
          }}
          className="flex min-h-11 shrink-0 items-center gap-1 text-sm font-extrabold text-[var(--accent)]"
        >
          Ver todas <ArrowRight size={16} aria-hidden />
        </a>
      </div>
      <div className="relative">
        <div
          ref={trackRef}
          onPointerDown={() => hold()}
          onTouchMove={() => hold()}
          onWheel={() => hold()}
          role="group"
          aria-label="Marcas da loja: arraste para o lado para ver mais"
          className="no-scrollbar -mx-4 mt-3 flex snap-x gap-3 overflow-x-auto scroll-px-4 px-4 pb-6 pt-1"
        >
          {mains.map((b) => (
            <div key={b.slug} className="w-[42%] shrink-0 snap-start sm:w-[26%] lg:w-[18.4%]">
              <BrandTile brand={b} onOpen={onOpen} />
            </div>
          ))}
        </div>
        <button type="button" onClick={() => move(-1, 2)} aria-label="Ver marcas anteriores" className={`${arrow} -left-7 -mt-2`}>
          <ChevronLeft size={22} aria-hidden />
        </button>
        <button type="button" onClick={() => move(1, 2)} aria-label="Ver mais marcas" className={`${arrow} -right-7 -mt-2`}>
          <ChevronRight size={22} aria-hidden />
        </button>
      </div>
    </section>
  );
}

function BackButton({ onBack }: { onBack: () => void }) {
  return (
    <button
      type="button"
      onClick={onBack}
      aria-label="Voltar"
      className="flex min-h-11 items-center gap-1 rounded-full border-2 border-black bg-white py-1 pl-2 pr-4 font-display text-sm font-extrabold active:scale-95"
    >
      <ChevronLeft size={19} aria-hidden /> Voltar
    </button>
  );
}

// Página /marcas/: as principais com o logo e, embaixo, todas as outras de A a Z.
export function AllBrandsPage({ brands, onOpen, onBack }: { brands: Brand[]; onOpen: (section: SectionRoute) => void; onBack: () => void }) {
  const mains = brands.filter((b) => b.main);
  const others = brands.filter((b) => !b.main);
  return (
    <main className="mx-auto max-w-5xl px-4 pb-44 pt-4">
      <BackButton onBack={onBack} />
      <h1 className="mt-4 flex items-center gap-2 font-display text-[24px] font-black leading-tight tracking-tight">
        <Tag size={23} className="shrink-0 text-[var(--accent)]" aria-hidden /> Marcas
      </h1>
      <div className="mt-5 grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">
        {mains.map((b) => (
          <BrandTile key={b.slug} brand={b} onOpen={onOpen} />
        ))}
      </div>
      {others.length > 0 && (
        <>
          {mains.length > 0 && <h2 className="mt-9 font-display text-[18px] font-black tracking-tight">Todas as outras, de A a Z</h2>}
          <ul className="mt-3 grid grid-cols-2 gap-2.5 sm:grid-cols-3 lg:grid-cols-4">
            {others.map((b) => (
              <li key={b.slug}>
                <a
                  href={routeUrl(`#marca-${b.slug}`)}
                  onClick={(e) => {
                    e.preventDefault();
                    onOpen(`marca-${b.slug}`);
                  }}
                  className="flex min-h-12 items-center rounded-2xl border border-[var(--border)] bg-white px-4 text-sm font-bold active:bg-[var(--space-surface-alt)]"
                >
                  <span className="truncate">{b.name}</span>
                </a>
              </li>
            ))}
          </ul>
        </>
      )}
    </main>
  );
}

// Página de uma marca: só os produtos dela, com botões por categoria quando ela tem mais de uma.
export function BrandPage({
  brand,
  settings,
  cart,
  favorites,
  onToggleFavorite,
  onOpenProduct,
  onOpen,
  onBack,
}: {
  brand: Brand | null;
  settings: Settings;
  cart: CartLine[];
  favorites: ReadonlySet<number>;
  onToggleFavorite: (product: Product) => void;
  onOpenProduct: (product: Product) => void;
  onOpen: (section: SectionRoute) => void;
  onBack: () => void;
}) {
  const [only, setOnly] = useState<MainCategoryKey | null>(null);
  const products = useMemo(() => {
    const order = (p: Product) => {
      const i = settings.categoryOrder.indexOf(mainCategoryOf(p.category));
      return i === -1 ? 99 : i;
    };
    return [...(brand?.products ?? [])].sort(
      (a, b) =>
        Number(isOutOfStock(a)) - Number(isOutOfStock(b)) ||
        Number(b.bestSeller) - Number(a.bestSeller) ||
        order(a) - order(b) ||
        a.name.localeCompare(b.name, "pt-BR"),
    );
  }, [brand, settings]);
  if (!brand)
    return (
      <main className="mx-auto max-w-5xl px-4 pb-44 pt-4">
        <BackButton onBack={onBack} />
        <div className="py-14 text-center">
          <Package size={40} className="mx-auto text-[var(--dim)]" aria-hidden />
          <p className="mt-3 font-display text-lg font-extrabold">Marca sem produtos no momento</p>
          <button type="button" onClick={() => onOpen("marcas")} className="mt-4 min-h-12 rounded-full bg-black px-6 font-bold text-white">
            Ver todas as marcas
          </button>
        </div>
      </main>
    );
  const cats = TAXONOMY.filter((m) => products.some((p) => mainCategoryOf(p.category) === m.key));
  const shown = only ? products.filter((p) => mainCategoryOf(p.category) === only) : products;
  const chip = (on: boolean) =>
    `flex min-h-10 shrink-0 items-center whitespace-nowrap rounded-full px-4 font-display text-[13.5px] font-extrabold active:scale-95 ${
      on ? "bg-[var(--accent)] text-white" : "bg-[#f3f3f3] text-[var(--text)]"
    }`;
  return (
    <main className="mx-auto max-w-5xl px-4 pb-44 pt-4">
      <BackButton onBack={onBack} />
      <div className="mt-4 flex items-center gap-4">
        {brand.logo && (
          <span
            className="flex h-[70px] w-[112px] shrink-0 items-center justify-center rounded-2xl px-3.5 py-2.5 ring-1 ring-black/10"
            style={{ backgroundColor: brand.background }}
          >
            <BrandLogo brand={brand} />
          </span>
        )}
        <div className="min-w-0">
          <h1 className="font-display text-[24px] font-black leading-tight tracking-tight">{brand.name}</h1>
          <p className="text-sm font-medium text-[var(--dim)]">
            {shown.length} {shown.length === 1 ? "produto" : "produtos"}
          </p>
        </div>
      </div>
      {cats.length > 1 && (
        <div role="group" aria-label={`Categorias de ${brand.name}`} className="no-scrollbar -mx-4 mt-4 flex gap-2 overflow-x-auto px-4 py-0.5 lg:flex-wrap">
          <button type="button" aria-pressed={only === null} onClick={() => setOnly(null)} className={chip(only === null)}>
            Todos
          </button>
          {cats.map((m) => (
            <button key={m.key} type="button" aria-pressed={only === m.key} onClick={() => setOnly(m.key)} className={chip(only === m.key)}>
              {m.label}
            </button>
          ))}
        </div>
      )}
      <div className="mt-5 grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
        {shown.map((p) => (
          <ProductCard
            key={p.id}
            product={p}
            settings={settings}
            inCartQty={cart.filter((l) => l.productId === p.id).reduce((sum, l) => sum + l.qty, 0)}
            favorite={favorites.has(p.id)}
            onToggleFavorite={() => onToggleFavorite(p)}
            onOpen={() => onOpenProduct(p)}
          />
        ))}
      </div>
    </main>
  );
}
