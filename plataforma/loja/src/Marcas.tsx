// Busca por marca (pedido do Fernando, 24/12/2026): faixa com o logo das marcas principais passando, em cima dos banners de parceria, perto do fim da página
// inicial, lista de todas as marcas no menu lateral, página de cada marca (/marca/<nome>/) e a página com todas (/marcas/).
// As marcas saem do cadastro dos produtos (campo marca); a escolha das principais e os logos, de config.marcas.
import { useEffect, useMemo, useRef, useState } from "react";
import { ArrowRight, ChevronLeft, Package, Tag } from "lucide-react";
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

function BrandLogo({ brand, now }: { brand: Brand; now: boolean }) {
  if (brand.logo)
    return <img src={brand.logo} alt="" loading={now ? "eager" : "lazy"} decoding="sync" draggable={false} className="pointer-events-none h-full w-full select-none object-contain" />;
  return (
    <span
      className="line-clamp-2 text-center font-display text-[17px] font-black uppercase leading-tight tracking-tight"
      style={{ color: isDark(brand.background) ? "#fff" : "#111" }}
    >
      {brand.name}
    </span>
  );
}

const RESUME_MS = 3000; // soltou sem tocar: volta a andar depois disto
const HOLD_MS = 450; // segurar mais que isto é só para olhar; o toque rápido abre a marca
const COPIES = 15;
const MIDDLE = 7;
const MIN_TILES = 8; // com poucas marcas, repete a lista até encher a tela do computador

// Faixa de logos em cima dos banners de parceria, perto do fim da página inicial: passa sozinha, sem parar, como o letreiro.
// Encostou o dedo (ou o mouse em cima), para e destaca a marca; dá para arrastar para os dois lados; um toque abre a marca. Quem pede menos movimento só arrasta.
// A lista aparece várias vezes seguidas, e a faixa começa na cópia do meio: tem marca de sobra para os dois lados.
export function BrandsCarousel({ brands, title, speed, onOpen }: { brands: Brand[]; title: string; speed: number; onOpen: (section: SectionRoute) => void }) {
  const trackRef = useRef<HTMLDivElement | null>(null);
  const drag = useRef({ down: false, touch: false, x: 0, y: 0, left: 0, at: 0, moved: false });
  const resumeAt = useRef(0);
  const [held, setHeld] = useState<number | null>(null);
  const [near, setNear] = useState(false); // chegando perto, carrega todos os logos de uma vez: nenhum aparece no meio do movimento
  const mains = brands.filter((b) => b.main);
  const lap = mains.length ? Array.from({ length: Math.ceil(MIN_TILES / mains.length) }, () => mains).flat() : [];
  const count = lap.length;

  useEffect(() => {
    const el = trackRef.current;
    if (!el || count === 0) return;
    const calm = window.matchMedia("(prefers-reduced-motion: reduce)");
    const mouse = window.matchMedia("(hover: hover) and (pointer: fine)"); // no iPhone o :hover fica preso depois do toque
    const turn = () => (el.children[count] as HTMLElement).offsetLeft - (el.children[0] as HTMLElement).offsetLeft;
    // Volta para a cópia do meio, na mesma marca. Mexer na posição com a faixa à vista dá uma tremida no iPhone: só fora da tela
    // ou, parada, quando faltam menos de uma lista e meia para a ponta (minutos olhando sem parar, ou dezenas de marcas arrastadas).
    const center = () => {
      const off = Math.round(el.scrollLeft / turn()) - MIDDLE;
      if (off) el.scrollLeft -= off * turn();
      pos = seen = el.scrollLeft;
    };
    const nearEnd = () => el.scrollLeft < turn() * 1.5 || el.scrollLeft > turn() * (COPIES - 1.5) - el.clientWidth;
    let pos = turn() * MIDDLE;
    let last = 0;
    let frame = 0;
    let inView = false;
    el.scrollLeft = pos;
    let seen = el.scrollLeft; // o que o navegador guardou da última vez (o iPhone arredonda)
    const step = (now: number) => {
      frame = window.requestAnimationFrame(step);
      const dt = Math.min(now - last, 100);
      last = now;
      // rolou por fora daqui (dedo, embalo, roda do mouse): só acompanha, sem mexer, até assentar
      const at = el.scrollLeft;
      if (drag.current.down || Math.abs(at - seen) > 0.5) {
        if (at !== seen) resumeAt.current = Date.now() + RESUME_MS;
        pos = seen = at;
        return;
      }
      if (Date.now() < resumeAt.current) return;
      setHeld(null);
      if (nearEnd()) center();
      if (calm.matches || (mouse.matches && el.matches(":hover")) || el.querySelector(":focus-visible")) return;
      pos += (speed * dt) / 1000;
      el.scrollLeft = pos;
      seen = el.scrollLeft;
    };
    const io = new IntersectionObserver((entries) => {
      const now = entries[entries.length - 1].isIntersecting;
      if (now === inView) return;
      inView = now;
      window.cancelAnimationFrame(frame);
      if (inView) {
        last = performance.now();
        frame = window.requestAnimationFrame(step);
      } else center();
    });
    io.observe(el);
    const ahead = new IntersectionObserver((entries) => entries.some((e) => e.isIntersecting) && setNear(true), { rootMargin: "800px 0px" });
    ahead.observe(el);
    return () => {
      window.cancelAnimationFrame(frame);
      io.disconnect();
      ahead.disconnect();
    };
  }, [count, speed]);

  if (count === 0) return null;
  const release = () => {
    if (!drag.current.down) return;
    drag.current.down = false;
    if (drag.current.touch && Date.now() - drag.current.at > HOLD_MS) drag.current.moved = true; // segurou só para olhar: não abre
    window.setTimeout(() => (drag.current.moved = false), 60); // depois do clique que o navegador manda ao soltar
    resumeAt.current = Date.now() + RESUME_MS;
    if (!drag.current.touch) setHeld(null);
  };
  const grab = (e: React.PointerEvent) => {
    if (e.button !== 0) return;
    drag.current = { down: true, touch: e.pointerType !== "mouse", x: e.clientX, y: e.clientY, left: trackRef.current?.scrollLeft ?? 0, at: Date.now(), moved: false };
    const tile = (e.target as HTMLElement).closest<HTMLElement>("[data-i]");
    setHeld(tile ? Number(tile.dataset.i) : null);
  };
  // no celular quem arrasta é a rolagem do próprio aparelho; aqui é só o mouse
  const pull = (e: React.PointerEvent) => {
    const d = drag.current;
    if (!d.down || d.touch || !trackRef.current) return;
    if (Math.abs(e.clientX - d.x) > 5) d.moved = true;
    if (d.moved) trackRef.current.scrollLeft = d.left - (e.clientX - d.x);
  };
  return (
    <section id="marcas" aria-label={title} className="mt-20 scroll-mt-40 sm:mt-24">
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
      <div
        ref={trackRef}
        role="group"
        aria-label="Marcas da loja: arraste para o lado para ver mais"
        onPointerDown={grab}
        onPointerMove={pull}
        onPointerUp={release}
        onPointerLeave={(e) => e.pointerType === "mouse" && release()}
        onTouchMove={(e) => Math.abs(e.touches[0].clientX - drag.current.x) + Math.abs(e.touches[0].clientY - drag.current.y) > 8 && setHeld(null)}
        onTouchEnd={release}
        onTouchCancel={release}
        onContextMenu={(e) => e.preventDefault()}
        className="no-scrollbar -mx-4 mt-2 flex cursor-grab gap-3 overflow-x-auto px-4 pb-7 pt-3 active:cursor-grabbing sm:[mask-image:linear-gradient(90deg,transparent,#000_7%,#000_93%,transparent)]"
        style={{ WebkitTouchCallout: "none" }}
      >
        {Array.from({ length: COPIES }, (_, copy) => copy).flatMap((copy) =>
          lap.map((brand, j) => {
            const i = copy * count + j;
            const real = copy === MIDDLE && j < mains.length; // só uma cópia existe para o teclado e o leitor de tela
            const section: SectionRoute = `marca-${brand.slug}`;
            return (
              <a
                key={i}
                data-i={i}
                href={routeUrl(`#${section}`)}
                onClick={(e) => {
                  e.preventDefault();
                  if (!drag.current.moved) onOpen(section);
                }}
                aria-label={`Ver produtos ${brand.name}`}
                aria-hidden={real ? undefined : true}
                tabIndex={real ? undefined : -1}
                draggable={false}
                className={`flex aspect-[8/5] w-[148px] sm:w-[168px] shrink-0 select-none items-center justify-center overflow-hidden rounded-[18px] px-[22px] py-[18px] ring-1 transition duration-200 ${
                  held === i
                    ? "scale-[1.07] shadow-[0_18px_28px_-12px_rgba(0,0,0,0.5)] ring-2 ring-[var(--accent)]"
                    : "shadow-[0_10px_20px_-14px_rgba(0,0,0,0.5)] ring-black/10 hover:scale-[1.04]"
                }`}
                style={{ backgroundColor: brand.background }}
              >
                <BrandLogo brand={brand} now={near} />
              </a>
            );
          }),
        )}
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

// Página /marcas/: só os nomes, as principais primeiro e depois as outras de A a Z.
export function AllBrandsPage({ brands, onOpen, onBack }: { brands: Brand[]; onOpen: (section: SectionRoute) => void; onBack: () => void }) {
  return (
    <main className="mx-auto max-w-5xl px-4 pb-44 pt-4">
      <BackButton onBack={onBack} />
      <h1 className="mt-4 flex items-center gap-2 font-display text-[24px] font-black leading-tight tracking-tight">
        <Tag size={23} className="shrink-0 text-[var(--accent)]" aria-hidden /> Marcas
      </h1>
      <ul className="mt-5 grid grid-cols-2 gap-2.5 sm:grid-cols-3 lg:grid-cols-4">
        {brands.map((b) => (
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
    </main>
  );
}

// Categoria escolhida em cada marca: abrir um produto e voltar mantém o filtro. Entrar na marca de novo começa em "Todos".
const brandFilter = new Map<string, MainCategoryKey>();
export const clearBrandFilter = (section: SectionRoute) => brandFilter.delete(section);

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
  const [only, setOnly] = useState<MainCategoryKey | null>((brand && brandFilter.get(`marca-${brand.slug}`)) || null);
  const choose = (key: MainCategoryKey | null) => {
    if (brand && key) brandFilter.set(`marca-${brand.slug}`, key);
    else if (brand) brandFilter.delete(`marca-${brand.slug}`);
    setOnly(key);
  };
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
  const shown = only && cats.some((m) => m.key === only) ? products.filter((p) => mainCategoryOf(p.category) === only) : products;
  const chip = (on: boolean) =>
    `flex min-h-10 shrink-0 items-center whitespace-nowrap rounded-full px-4 font-display text-[13.5px] font-extrabold active:scale-95 ${
      on ? "bg-[var(--accent)] text-white" : "bg-[#f3f3f3] text-[var(--text)]"
    }`;
  return (
    <main className="mx-auto max-w-5xl px-4 pb-44 pt-4">
      <BackButton onBack={onBack} />
      <h1 className="mt-4 font-display text-[24px] font-black leading-tight tracking-tight">{brand.name}</h1>
      <p className="text-sm font-medium text-[var(--dim)]">
        {shown.length} {shown.length === 1 ? "produto" : "produtos"}
      </p>
      {cats.length > 1 && (
        <div role="group" aria-label={`Categorias de ${brand.name}`} className="no-scrollbar -mx-4 mt-4 flex gap-2 overflow-x-auto px-4 py-0.5 lg:flex-wrap">
          <button type="button" aria-pressed={only === null} onClick={() => choose(null)} className={chip(only === null)}>
            Todos
          </button>
          {cats.map((m) => (
            <button key={m.key} type="button" aria-pressed={only === m.key} onClick={() => choose(m.key)} className={chip(only === m.key)}>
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
