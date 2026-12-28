// "Monte seu combo": a seção da página inicial e a janela onde o cliente escolhe os itens.
import { useMemo, useRef, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { Check, ChevronRight, LayoutGrid, Package, Plus, Search, ShoppingCart, Truck, X } from "lucide-react";
import { api } from "./api";
import { effectivePrice, installmentFor, pixDiscountFor } from "./contas";
import {
  brl, flavorOptions, flavorStock, freeShippingAreaLabel, inStorefront, inSubcategory, isOutOfStock, type Product, productImage, type Settings, SheetShell,
  useBackLayer, useSheetDismiss,
} from "./comum";

function normalizeAreaName(value: string): string {
  return value
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .trim()
    .replace(/\s+/g, " ");
}

/* ------------------ Monte seu combo ------------------ */

// Seção "Monte seu combo" (pedido do Fernando, 17/12/2026). Os combos
// moram em combos.json e só dizem QUAIS produtos andam juntos, pelo
// SKU (a mesma chave do Olist). Preço e estoque saem sempre dos
// produtos do catálogo: o total é a soma dos itens, sem desconto
// inventado, e o combo some da vitrine se algum item ficar sem
// estoque ou sem foto. O cliente pode trocar a marca de cada item
// (entre as opções do combo) e escolhe o sabor; cada item entra no
// carrinho como produto normal, então o checkout não muda.
// Cada item do combo: "skus" são os destaques (aparecem primeiro, o
// primeiro com estoque é o padrão) e "categories" puxa TODOS os
// produtos dessas categorias com estoque e foto, pra o cliente
// escolher qualquer marca (Fernando, 17/12/2026). "excludeTerms"
// tira do item o que não faz sentido no combo (ex.: sachê, dose).
type ComboSlotDef = { label: string; qty: number; skus: string[]; categories: string[]; excludeTerms: string[] };
type ComboDef = { id: string; title: string; description: string; slots: ComboSlotDef[] };
type CombosData = {
  visible: boolean;
  title: string;
  subtitle: string;
  comboDiscount: { active: boolean; percent: number };
  combos: ComboDef[];
};
type ResolvedSlot = { label: string; qty: number; options: Product[] };
type ResolvedCombo = { def: ComboDef; slots: ResolvedSlot[] };

function comboFlavors(p: Product, qty: number): string[] {
  return flavorOptions(p).filter((f) => {
    const st = flavorStock(p, f);
    return st === null || st >= qty;
  });
}

function comboItemAvailable(p: Product, qty: number, settings: Settings): boolean {
  if (!inStorefront(p, settings) || isOutOfStock(p)) return false;
  if (flavorOptions(p).length > 0) return comboFlavors(p, qty).length > 0;
  return p.stock === null || p.stock >= qty;
}

function resolveCombos(data: CombosData | undefined, products: Product[], settings: Settings): ResolvedCombo[] {
  if (!data || !data.visible) return [];
  const bySku = new Map(products.filter((p) => p.sku).map((p) => [p.sku, p]));
  const out: ResolvedCombo[] = [];
  for (const def of data.combos) {
    if (def.slots.length < 2) continue;
    const slots = def.slots.map((s) => {
      const ok = (p: Product | undefined): p is Product => !!p && comboItemAvailable(p, s.qty, settings);
      const featured = s.skus.map((sku) => bySku.get(sku)).filter(ok);
      const seen = new Set(featured.map((p) => p.id));
      const terms = s.excludeTerms.map((t) => normalizeAreaName(t)).filter(Boolean);
      const rest = s.categories.length
        ? products
            .filter((p) => s.categories.some((k) => inSubcategory(p, k)) && !seen.has(p.id) && ok(p))
            .filter((p) => !terms.some((t) => normalizeAreaName(p.name).includes(t)))
            .sort((a, b) => Number(b.bestSeller) - Number(a.bestSeller) || a.name.localeCompare(b.name, "pt-BR"))
        : [];
      return { label: s.label, qty: s.qty, options: [...featured, ...rest] };
    });
    if (slots.every((s) => s.options.length > 0)) out.push({ def, slots });
  }
  return out;
}

function ComboPrice({ totalCents, settings, big = false }: { totalCents: number; settings: Settings; big?: boolean }) {
  const pix = pixDiscountFor(totalCents, settings);
  const installment = installmentFor(totalCents, settings);
  const freeShip =
    settings.freeShippingThresholdCents > 0 &&
    totalCents - pix >= settings.freeShippingThresholdCents &&
    settings.freeShippingAreas;
  return (
    <div>
      {pix > 0 ? (
        <>
          <span className="flex flex-wrap items-baseline gap-x-1.5">
            <span className={`font-display font-black leading-none text-[#128c4b] ${big ? "text-[26px]" : "text-[23px]"}`}>
              {brl(totalCents - pix)}
            </span>
            <span className="text-[12px] font-bold text-[#128c4b]">
              no Pix (-{settings.paymentConditions.pixDiscountPercent}%)
            </span>
          </span>
          <span className="mt-1 block text-[12px] font-medium leading-snug text-[var(--dim)]">
            ou <span className="text-[13.5px] font-bold text-[#3d3833]">{brl(totalCents)}</span>{" "}
            {installment ? `em até ${installment.count}x de ${brl(installment.valueCents)} sem juros` : "sem o desconto do Pix"}
          </span>
        </>
      ) : (
        <>
          <span className={`block font-display font-black leading-none ${big ? "text-[26px]" : "text-[23px]"}`}>{brl(totalCents)}</span>
          {installment && (
            <span className="mt-1 block text-[12px] font-medium text-[var(--dim)]">
              ou {installment.count}x de {brl(installment.valueCents)} sem juros
            </span>
          )}
        </>
      )}
      {freeShip && (
        <span className="mt-1.5 flex items-center gap-1 text-[12px] font-bold text-[#128c4b]">
          <Truck size={14} aria-hidden /> Frete grátis {freeShippingAreaLabel(settings)}
        </span>
      )}
    </div>
  );
}

function ComboThumbs({ items, size }: { items: Product[]; size: number }) {
  return (
    <div className="flex items-center justify-center gap-1">
      {items.map((p, i) => {
        const image = productImage(p);
        return (
          <div key={`${p.id}-${i}`} className="flex items-center gap-1">
            {i > 0 && (
              <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-[var(--accent)] text-white">
                <Plus size={15} strokeWidth={3} aria-hidden />
              </span>
            )}
            <span
              className="flex shrink-0 items-center justify-center overflow-hidden rounded-2xl border border-[var(--border)] bg-white"
              style={{ width: size, height: size }}
            >
              {image ? (
                <img src={image} alt={p.name} className="h-full w-full object-contain p-1.5" />
              ) : (
                <Package size={28} className="text-[var(--dim)]" aria-hidden />
              )}
            </span>
          </div>
        );
      })}
    </div>
  );
}

/** A seção de combos vai aparecer? (mesma consulta e mesma regra dela) */
export function useTemCombos(products: Product[], settings: Settings) {
  const { data } = useQuery({ queryKey: ["combos"], queryFn: () => (api as any).listCombos({}) as Promise<CombosData>, staleTime: 60_000 });
  return useMemo(() => resolveCombos(data, products, settings).length > 0, [data, products, settings]);
}
export function CombosSection({
  products,
  settings,
  onAdd,
  onOpenCart,
  spacingClass,
}: {
  products: Product[];
  settings: Settings;
  onAdd: (product: Product, flavor: string, qty: number) => void;
  onOpenCart: () => void;
  spacingClass: string;
}) {
  const combosQuery = useQuery({
    queryKey: ["combos"],
    queryFn: () => (api as any).listCombos({}) as Promise<CombosData>,
    staleTime: 60_000,
  });
  const combos = useMemo(
    () => resolveCombos(combosQuery.data, products, settings),
    [combosQuery.data, products, settings],
  );
  const [openId, setOpenId] = useState<string | null>(null);
  const openCombo = combos.find((c) => c.def.id === openId) ?? null;
  if (combos.length === 0) return null;
  const data = combosQuery.data!;
  const total = (c: ResolvedCombo) =>
    c.slots.reduce((sum, s) => sum + effectivePrice(s.options[0]!) * s.qty, 0);

  return (
    <section id="monte-seu-combo" aria-label={data.title} className={`${spacingClass} scroll-mt-40`}>
      <h2 className="flex items-center gap-2 font-display text-[24px] font-black leading-tight tracking-tight">
        <Package size={23} className="shrink-0 text-[var(--accent)]" aria-hidden />
        {data.title}
      </h2>
      {data.subtitle && (
        <p className="mt-1 text-[14px] font-medium leading-snug text-[var(--dim)]">{data.subtitle}</p>
      )}
      <div
        role="region"
        aria-label={`${data.title}: arraste para o lado para ver mais`}
        className="no-scrollbar -mx-4 mt-5 flex snap-x snap-mandatory gap-3 overflow-x-auto scroll-px-4 px-4 pb-1 lg:mx-0 lg:grid lg:grid-cols-2 lg:gap-4 lg:overflow-visible lg:px-0"
      >
        {combos.map((c) => {
          const items = c.slots.map((s) => s.options[0]!);
          return (
            <article
              key={c.def.id}
              className="flex w-[84%] max-w-[360px] shrink-0 snap-start flex-col rounded-3xl border border-[var(--border)] bg-white p-4 shadow-[0_1px_2px_rgba(0,0,0,0.04)] sm:w-[46%] lg:w-auto lg:max-w-none"
            >
              <button
                type="button"
                onClick={() => setOpenId(c.def.id)}
                aria-label={`Ver ${c.def.title}`}
                className="block w-full rounded-2xl bg-[var(--space-surface-alt)] py-3"
              >
                <ComboThumbs items={items} size={items.length > 2 ? 72 : 92} />
              </button>
              <h3 className="mt-3 font-display text-[18px] font-black leading-tight">{c.def.title}</h3>
              {c.def.description && (
                <p className="mt-1 text-[13px] font-medium leading-snug text-[var(--dim)]">{c.def.description}</p>
              )}
              <ul className="mt-2 space-y-0.5">
                {c.slots.map((s, i) => (
                  <li key={i} className="flex gap-1.5 text-[12.5px] leading-snug">
                    <span className="shrink-0 whitespace-nowrap font-extrabold">{s.qty > 1 ? `${s.qty}x ` : ""}{s.label}:</span>
                    <span className="min-w-0 truncate font-medium text-[#3d3833]">{s.options[0]!.name}</span>
                    {s.options.length > 1 && (
                      <span className="shrink-0 font-bold text-[var(--dim)]">+{s.options.length - 1}</span>
                    )}
                  </li>
                ))}
              </ul>
              <div className="mt-auto pt-3">
                <ComboPrice totalCents={total(c)} settings={settings} />
                <button
                  type="button"
                  onClick={() => setOpenId(c.def.id)}
                  data-comprar
                  className="mt-3 flex min-h-12 w-full items-center justify-center gap-1.5 rounded-xl bg-[var(--button)] font-display text-[15px] font-extrabold uppercase tracking-wide text-white active:brightness-90"
                >
                  <ShoppingCart size={18} strokeWidth={2.5} aria-hidden />
                  Montar combo
                </button>
              </div>
            </article>
          );
        })}
      </div>
      {openCombo && (
        <ComboSheet
          key={openCombo.def.id}
          combo={openCombo}
          settings={settings}
          onAdd={onAdd}
          onOpenCart={() => {
            setOpenId(null);
            onOpenCart();
          }}
          onClose={() => setOpenId(null)}
          others={combos.filter((c) => c.def.id !== openCombo.def.id)}
          onPickOther={(id) => setOpenId(id)}
        />
      )}
    </section>
  );
}

function ComboSheet({
  combo,
  settings,
  onAdd,
  onOpenCart,
  onClose,
  others,
  onPickOther,
}: {
  combo: ResolvedCombo;
  settings: Settings;
  onAdd: (product: Product, flavor: string, qty: number) => void;
  onOpenCart: () => void;
  onClose: () => void;
  // Os outros combos da vitrine, pra montar mais um sem sair da janelinha.
  others: ResolvedCombo[];
  onPickOther: (id: string) => void;
}) {
  useBackLayer(() => {
    onClose();
    return false;
  });
  const { dragHandlers, sheetStyle } = useSheetDismiss(onClose);
  const [choosingOther, setChoosingOther] = useState(false);
  const bodyRef = useRef<HTMLDivElement | null>(null);
  const initialFlavor = (p: Product, qty: number) => {
    const f = comboFlavors(p, qty);
    return f.length === 1 ? f[0]! : "";
  };
  const [picks, setPicks] = useState(() =>
    combo.slots.map((s) => ({ product: s.options[0]!, flavor: initialFlavor(s.options[0]!, s.qty) })),
  );
  const [hint, setHint] = useState("");
  const [added, setAdded] = useState(false);
  // Item com a lista completa aberta (todas as opções + busca).
  const [browse, setBrowse] = useState<number | null>(null);
  const [query, setQuery] = useState("");
  const totalCents = picks.reduce(
    (sum, pick, i) => sum + effectivePrice(pick.product, pick.flavor) * combo.slots[i]!.qty,
    0,
  );
  const missing = picks.findIndex((pick) => flavorOptions(pick.product).length > 0 && !pick.flavor);

  const setPick = (i: number, next: { product: Product; flavor: string }) => {
    setHint("");
    setPicks((prev) => prev.map((p, j) => (j === i ? next : p)));
  };

  const handleAdd = () => {
    if (missing >= 0) {
      setHint(`Escolha o sabor de ${combo.slots[missing]!.label.toLowerCase()} pra continuar.`);
      document.getElementById(`combo-slot-${missing}`)?.scrollIntoView({ behavior: "smooth", block: "center" });
      return;
    }
    picks.forEach((pick, i) => onAdd(pick.product, pick.flavor, combo.slots[i]!.qty));
    setAdded(true);
  };

  return (
    <SheetShell label={combo.def.title} onClose={onClose} sheetStyle={sheetStyle}>
      <div
        {...dragHandlers}
        className="shrink-0 touch-none cursor-grab border-b border-[var(--border)] px-5 pb-3 pt-3 active:cursor-grabbing"
      >
        <span className="mx-auto mb-2.5 block h-1.5 w-14 rounded-full bg-black/25" aria-hidden />
        <span className="sr-only">Arraste para baixo para fechar</span>
        <div className="flex items-center justify-between gap-2.5">
          <div className="min-w-0 flex-1">
            <h2 className="font-display text-[19px] font-black leading-tight">
              {choosingOther ? "Montar outro combo" : combo.def.title}
            </h2>
            <p className="mt-0.5 text-[13px] font-medium leading-snug text-[var(--dim)]">
              {choosingOther ? "O que você já adicionou continua no pedido." : "Escolha a marca e o sabor de cada item."}
            </p>
          </div>
          <SheetCloseButton label="Fechar combo" onClick={onClose} />
        </div>
      </div>
      <div ref={bodyRef} className="min-h-0 flex-1 overflow-y-auto px-5 pb-4">
        {choosingOther ? (
          <ul className="mt-3 space-y-2.5">
            {others.map((o) => {
              const items = o.slots.map((s) => s.options[0]!);
              const t = o.slots.reduce((sum, s) => sum + effectivePrice(s.options[0]!) * s.qty, 0);
              const pix = pixDiscountFor(t, settings);
              return (
                <li key={o.def.id}>
                  <button
                    type="button"
                    onClick={() => onPickOther(o.def.id)}
                    className="flex w-full items-center gap-3 rounded-2xl border border-[var(--border)] p-2.5 text-left active:bg-[var(--space-surface-alt)]"
                  >
                    <span className="flex h-16 w-[92px] shrink-0 items-center justify-center rounded-xl bg-[var(--space-surface-alt)]">
                      {items.map((p, k) => {
                        const img = productImage(p);
                        return (
                          <span key={k} className={`flex items-center ${k > 0 ? "-ml-2" : ""}`}>
                            {img ? (
                              <img src={img} alt="" className={`${items.length > 2 ? "h-11 w-8" : "h-12 w-10"} object-contain mix-blend-multiply`} />
                            ) : (
                              <Package size={22} className="text-[var(--dim)]" aria-hidden />
                            )}
                          </span>
                        );
                      })}
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="block font-display text-[15px] font-black leading-tight">{o.def.title}</span>
                      <span className="mt-0.5 block text-[12.5px] font-medium text-[var(--dim)]">
                        {o.slots.map((s) => s.label).join(" + ")}
                      </span>
                      <span className="mt-0.5 block text-[14px] font-black text-[#128c4b]">
                        {brl(t - pix)} <span className="text-[11.5px] font-bold">no Pix</span>
                      </span>
                    </span>
                    <ChevronRight size={20} className="shrink-0 text-[var(--dim)]" aria-hidden />
                  </button>
                </li>
              );
            })}
          </ul>
        ) : (
          <>
        {combo.slots.map((slot, i) => {
          const pick = picks[i]!;
          const flavors = flavorOptions(pick.product);
          const available = comboFlavors(pick.product, slot.qty);
          return (
            <fieldset key={i} id={`combo-slot-${i}`} className="mt-4 min-w-0 rounded-2xl border border-[var(--border)] p-3.5 first:mt-3">
              <legend className="px-1 font-display text-[15px] font-black">
                {i + 1}. {slot.qty > 1 ? `${slot.qty}x ` : ""}{slot.label}
              </legend>
              {slot.options.length > 1 && browse === i && (() => {
                const q = normalizeAreaName(query);
                const list = q
                  ? slot.options.filter((o) => normalizeAreaName(`${o.name} ${o.brand}`).includes(q))
                  : slot.options;
                return (
                  <div className="mt-1">
                    <div className="flex items-center gap-2">
                      <label className="flex h-11 min-w-0 flex-1 items-center gap-2 rounded-xl border border-[#cfc9c0] px-3">
                        <Search size={17} className="shrink-0 text-[var(--dim)]" aria-hidden />
                        <input
                          type="search"
                          value={query}
                          onChange={(e) => setQuery(e.target.value)}
                          placeholder="Buscar marca ou nome"
                          aria-label={`Buscar ${slot.label.toLowerCase()} pelo nome ou marca`}
                          className="min-w-0 flex-1 bg-transparent text-[15px] outline-none"
                        />
                      </label>
                      <button
                        type="button"
                        onClick={() => { setBrowse(null); setQuery(""); }}
                        className="h-11 shrink-0 rounded-xl border-2 border-black px-3 text-[13px] font-extrabold uppercase"
                      >
                        Fechar lista
                      </button>
                    </div>
                    <p className="mt-2 text-[12px] font-bold text-[var(--dim)]">
                      {list.length === slot.options.length
                        ? `${list.length} opções com estoque`
                        : `${list.length} de ${slot.options.length} opções`}
                    </p>
                    <ul className="mt-1 divide-y divide-[var(--border)]" role="radiogroup" aria-label={`Todas as opções de ${slot.label}`}>
                      {list.map((opt) => {
                        const selected = opt.id === pick.product.id;
                        const image = productImage(opt);
                        return (
                          <li key={opt.id}>
                            <button
                              type="button"
                              role="radio"
                              aria-checked={selected}
                              onClick={() => {
                                setPick(i, { product: opt, flavor: initialFlavor(opt, slot.qty) });
                                setBrowse(null);
                                setQuery("");
                                // Volta pro item, já com a escolha no começo da fileira e os sabores à vista.
                                window.setTimeout(() => {
                                  document.getElementById(`combo-slot-${i}`)?.scrollIntoView({ behavior: "smooth", block: "start" });
                                  const row = document.querySelector<HTMLElement>(`#combo-slot-${i} [role=radiogroup]`);
                                  if (row) row.scrollLeft = 0;
                                }, 30);
                              }}
                              className="flex w-full items-center gap-3 py-2 text-left"
                            >
                              <span className="flex h-14 w-14 shrink-0 items-center justify-center">
                                {image && <img src={image} alt="" className="h-full w-full object-contain" />}
                              </span>
                              <span className="min-w-0 flex-1">
                                <span className="line-clamp-2 text-[13.5px] font-bold leading-tight">{opt.name}</span>
                                <span className="text-[13px] font-black">{brl(effectivePrice(opt))}</span>
                              </span>
                              <span
                                className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-full border-2 ${
                                  selected ? "border-black bg-black text-white" : "border-[#cfc9c0]"
                                }`}
                              >
                                {selected && <Check size={14} strokeWidth={3} aria-hidden />}
                              </span>
                            </button>
                          </li>
                        );
                      })}
                      {list.length === 0 && (
                        <li className="py-3 text-[14px] font-medium text-[var(--dim)]">Nada com esse nome. Tente outra palavra.</li>
                      )}
                    </ul>
                  </div>
                );
              })()}
              {slot.options.length > 1 && browse !== i && (
                <div className="no-scrollbar -mx-1 flex gap-2 overflow-x-auto px-1 pb-1" role="radiogroup" aria-label={`Opções de ${slot.label}`}>
                  {(() => {
                    // Até 6 na fileira; a escolhida sempre aparece.
                    const row = slot.options.slice(0, 6);
                    if (row.some((o) => o.id === pick.product.id)) return row;
                    return [pick.product, ...row.slice(0, 5)];
                  })().map((opt) => {
                    const selected = opt.id === pick.product.id;
                    const image = productImage(opt);
                    return (
                      <button
                        key={opt.id}
                        type="button"
                        role="radio"
                        aria-checked={selected}
                        aria-label={`${opt.name}, ${brl(effectivePrice(opt))}`}
                        onClick={() => setPick(i, { product: opt, flavor: initialFlavor(opt, slot.qty) })}
                        className={`flex w-[104px] shrink-0 flex-col items-center rounded-2xl border-2 p-1.5 text-center ${
                          selected ? "border-black" : "border-[var(--border)]"
                        }`}
                      >
                        <span className="relative block h-16 w-16">
                          {image && <img src={image} alt="" className="h-full w-full object-contain" />}
                          {selected && (
                            <span className="absolute -right-1 -top-1 flex h-5 w-5 items-center justify-center rounded-full bg-black text-white">
                              <Check size={13} strokeWidth={3} aria-hidden />
                            </span>
                          )}
                        </span>
                        <span className="mt-1 line-clamp-2 text-[11px] font-bold leading-tight">{opt.brand || opt.name}</span>
                        <span className="text-[12px] font-black">{brl(effectivePrice(opt))}</span>
                      </button>
                    );
                  })}
                  {slot.options.length > 6 && (
                    <button
                      type="button"
                      onClick={() => {
                        setBrowse(i);
                        setQuery("");
                        window.setTimeout(() => document.getElementById(`combo-slot-${i}`)?.scrollIntoView({ behavior: "smooth", block: "start" }), 30);
                      }}
                      className="flex w-[104px] shrink-0 flex-col items-center justify-center gap-1 rounded-2xl border-2 border-dashed border-[#cfc9c0] p-1.5 text-center"
                    >
                      <LayoutGrid size={22} aria-hidden />
                      <span className="text-[12px] font-black leading-tight">Ver todas</span>
                      <span className="text-[11px] font-bold text-[var(--dim)]">{slot.options.length} opções</span>
                    </button>
                  )}
                </div>
              )}
              {browse !== i && (
                <>
              <p className="mt-2 text-[14px] font-bold leading-snug">{pick.product.name}</p>
              <p className="text-[13px] font-bold text-[#3d3833]">
                {brl(effectivePrice(pick.product, pick.flavor))}
                {slot.qty > 1 ? ` cada` : ""}
              </p>
              {flavors.length > 1 && (
                <div className="mt-2.5">
                  <p className="text-[14px]">
                    {pick.flavor ? (
                      <>
                        <span className="font-semibold">Sabor:</span> <strong className="font-black">{pick.flavor}</strong>
                      </>
                    ) : (
                      <span className="font-extrabold">Escolha o sabor</span>
                    )}
                  </p>
                  <div className="mt-2 grid grid-cols-2 gap-2">
                    {flavors.map((flavor) => {
                      const isSelected = pick.flavor === flavor;
                      const out = !available.includes(flavor);
                      return (
                        <button
                          key={flavor}
                          type="button"
                          disabled={out}
                          aria-pressed={isSelected}
                          aria-label={out ? `Sabor ${flavor}, indisponível` : `Sabor ${flavor}`}
                          onClick={() => setPick(i, { product: pick.product, flavor })}
                          className={`flex min-h-[46px] items-center justify-between gap-2 rounded-2xl border-2 px-3 py-1.5 text-left text-[14px] font-bold leading-tight ${
                            out
                              ? "cursor-not-allowed border-[var(--border)] bg-[var(--space-surface-alt)] text-[var(--dim)] opacity-60"
                              : isSelected
                                ? "border-black bg-black text-white"
                                : "border-[var(--border)] bg-white"
                          }`}
                        >
                          <span>
                            {flavor}
                            {out && <span className="block text-[10.5px] font-bold uppercase tracking-wide">Indisponível</span>}
                          </span>
                          {isSelected && !out && <Check size={16} className="shrink-0" aria-hidden />}
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}
              {flavors.length === 1 && (
                <p className="mt-1 text-[13px] font-medium text-[var(--dim)]">Sabor {flavors[0]}</p>
              )}
                </>
              )}
            </fieldset>
          );
        })}
                </>
        )}
      </div>
      <div className="shrink-0 border-t border-[var(--border)] px-5 pb-4 pt-3">
        {added ? (
          <div>
            <p role="status" className="flex items-center gap-1.5 font-display text-[16px] font-black text-[#128c4b]">
              <Check size={19} strokeWidth={3} aria-hidden /> Combo adicionado ao pedido!
            </p>
            <div className="mt-3 grid grid-cols-2 gap-2">
              {others.length > 0 && !choosingOther ? (
                <button
                  type="button"
                  onClick={() => {
                    setChoosingOther(true);
                    bodyRef.current?.scrollTo({ top: 0 });
                  }}
                  className="flex min-h-12 items-center justify-center gap-1 rounded-xl border-2 border-black px-1 font-display text-[13.5px] font-extrabold uppercase leading-tight"
                >
                  <Plus size={17} strokeWidth={2.75} aria-hidden /> Outro combo
                </button>
              ) : (
                <button
                  type="button"
                  onClick={onClose}
                  className="flex min-h-12 items-center justify-center rounded-xl border-2 border-black px-1 font-display text-[13.5px] font-extrabold uppercase leading-tight"
                >
                  Continuar comprando
                </button>
              )}
              <button
                type="button"
                onClick={onOpenCart}
                className="flex min-h-12 items-center justify-center gap-1.5 rounded-xl bg-[var(--button)] font-display text-[14px] font-extrabold uppercase text-white"
              >
                <ShoppingCart size={17} strokeWidth={2.5} aria-hidden /> Ver carrinho
              </button>
            </div>
          </div>
        ) : (
          <div className="flex items-end justify-between gap-3">
            <div className="min-w-0">
              <p className="text-[12px] font-bold uppercase tracking-wide text-[var(--dim)]">Total do combo</p>
              <ComboPrice totalCents={totalCents} settings={settings} big />
            </div>
          </div>
        )}
        {!added && (
          <>
            {hint && (
              <p role="alert" className="mt-2 text-sm font-bold text-[var(--accent)]">{hint}</p>
            )}
            <button
              type="button"
              onClick={handleAdd}
              className="mt-3 flex min-h-[52px] w-full items-center justify-center gap-1.5 rounded-xl bg-[var(--button)] font-display text-[15px] font-extrabold uppercase tracking-wide text-white active:brightness-90"
            >
              <ShoppingCart size={18} strokeWidth={2.5} aria-hidden />
              Adicionar combo ao pedido
            </button>
          </>
        )}
      </div>
    </SheetShell>
  );
}

function SheetCloseButton({ label, onClick }: { label: string; onClick: () => void }) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-label={label}
      className="flex h-[52px] shrink-0 items-center justify-center gap-1.5 rounded-full bg-black px-4 font-display text-sm font-extrabold uppercase text-white shadow-[0_6px_16px_rgba(0,0,0,0.35)] active:scale-95"
    >
      <X size={22} strokeWidth={2.75} aria-hidden />
      Fechar
    </button>
  );
}
