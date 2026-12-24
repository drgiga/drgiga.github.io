// Filtros e ordenação das listas de produtos.
import { ChevronDown, X, SlidersHorizontal } from "lucide-react";
import { effectivePrice, pixDiscountFor } from "./contas";
import { type Category, inSubcategory, isOutOfStock, type Product, type Settings, useBackLayer } from "./comum";
import {
  type CategorySort,
} from "./navegacao";

const LF_PRICE_BANDS = [
  { key: "0-10000", label: "Até R$ 100" },
  { key: "10000-20000", label: "R$ 100 a 200" },
  { key: "20000-30000", label: "R$ 200 a 300" },
  { key: "30000-0", label: "Acima de R$ 300" },
];
function lfPixPrice(p: Product, settings: Settings): number {
  const v = effectivePrice(p);
  return v - pixDiscountFor(v, settings);
}
function lfInBand(p: Product, band: string, settings: Settings): boolean {
  if (!band) return true;
  const [lo, hi] = band.split("-").map(Number);
  const v = lfPixPrice(p, settings);
  return v >= lo! && (hi === 0 || v < hi!);
}
const LF_SORTS: { key: CategorySort; label: string }[] = [
  { key: "padrao", label: "Recomendados" },
  { key: "menor-preco", label: "Menor preço" },
  { key: "maior-preco", label: "Maior preço" },
  { key: "desconto", label: "Maior desconto" },
  { key: "az", label: "Nome (A–Z)" },
];

export type LfState = {
  brands: string[];
  price: string;
  stockOnly: boolean;
  /** Característica marcada no produto (zero lactose); "" = sem filtro. */
  mark: Category | "";
  sort: CategorySort;
};

type MarkOption = { key: Category; label: string } | null;

export function lfApply(list: Product[], f: LfState, settings: Settings, skip?: "brands" | "price" | "stock" | "mark"): Product[] {
  return list.filter(
    (p) =>
      (skip === "brands" || f.brands.length === 0 || f.brands.includes(p.brand)) &&
      (skip === "price" || lfInBand(p, f.price, settings)) &&
      (skip === "stock" || !f.stockOnly || !isOutOfStock(p)) &&
      (skip === "mark" || !f.mark || inSubcategory(p, f.mark)),
  );
}

// Barra de filtros (fica grudada com os tipos, abaixo do cabeçalho).
export function FilterBar({
  base,
  markOption,
  f,
  set,
  onOpen,
}: {
  base: Product[];
  markOption: MarkOption;
  f: LfState;
  set: (patch: Partial<LfState>) => void;
  onOpen: () => void;
}) {
  const n = f.brands.length + (f.price ? 1 : 0) + (f.stockOnly ? 1 : 0) + (f.mark ? 1 : 0);
  const markCount = markOption ? base.filter((p) => inSubcategory(p, markOption.key)).length : 0;
  const sortLabel = LF_SORTS.find((s) => s.key === f.sort)?.label ?? "Recomendados";
  return (
    <div className="lf-bar" role="group" aria-label="Filtros e ordem">
      <button type="button" className="lf-chip" onClick={onOpen} aria-label={`Abrir filtros${n ? `, ${n} ativos` : ""}`}>
        <SlidersHorizontal size={13} aria-hidden /> Filtrar
        {n > 0 && <span className="lf-n">{n}</span>}
      </button>
      <label className="lf-chip">
        <select
          className="lf-sortsel"
          value={f.sort}
          aria-label="Ordenar"
          onChange={(e) => set({ sort: e.target.value as CategorySort })}
        >
          {LF_SORTS.map((s) => (
            <option key={s.key} value={s.key}>
              {s.key === "padrao" ? "Ordenar" : s.label}
            </option>
          ))}
        </select>
        <ChevronDown size={13} aria-hidden />
        <span className="sr-only">{sortLabel}</span>
      </label>
      {markOption && (markCount > 0 || f.mark) && (
        <button
          type="button"
          className={`lf-chip ${f.mark ? "lf-on" : ""}`}
          aria-pressed={!!f.mark}
          onClick={() => set({ mark: f.mark ? "" : markOption.key })}
        >
          {markOption.label}
          {f.mark ? (
            <span className="lf-x" aria-hidden>
              <X size={13} strokeWidth={2.5} />
            </span>
          ) : (
            <span>{markCount}</span>
          )}
        </button>
      )}
      {f.brands.map((b) => (
        <button key={b} type="button" className="lf-chip lf-on" onClick={() => set({ brands: f.brands.filter((x) => x !== b) })} aria-label={`Tirar filtro ${b}`}>
          {b}
          <span className="lf-x" aria-hidden>
            <X size={13} strokeWidth={2.5} />
          </span>
        </button>
      ))}
      {f.stockOnly && (
        <button type="button" className="lf-chip lf-on" onClick={() => set({ stockOnly: false })} aria-label="Tirar filtro só com estoque">
          Só com estoque
          <span className="lf-x" aria-hidden>
            <X size={13} strokeWidth={2.5} />
          </span>
        </button>
      )}
      {f.price && (
        <button type="button" className="lf-chip lf-on" onClick={() => set({ price: "" })} aria-label="Tirar filtro de preço">
          {LF_PRICE_BANDS.find((b) => b.key === f.price)?.label}
          <span className="lf-x" aria-hidden>
            <X size={13} strokeWidth={2.5} />
          </span>
        </button>
      )}
    </div>
  );
}

// Janela "Filtrar": marca, preço no Pix, estoque e ordem, com a
// quantidade de produtos ao vivo (o número pula a cada toque).
export function FilterSheet({
  base,
  markOption,
  f,
  set,
  settings,
  onClose,
}: {
  base: Product[];
  markOption: MarkOption;
  f: LfState;
  set: (patch: Partial<LfState>) => void;
  settings: Settings;
  onClose: () => void;
}) {
  useBackLayer(() => {
    onClose();
    return false;
  });
  const total = lfApply(base, f, settings).length;
  const forBrands = lfApply(base, f, settings, "brands");
  const brands = [...new Set(base.map((p) => p.brand).filter(Boolean))].sort((a, b) => a.localeCompare(b, "pt-BR"));
  const forPrice = lfApply(base, f, settings, "price");
  return (
    <div className="lf-ov" role="dialog" aria-modal="true" aria-label="Filtrar produtos" onClick={(e) => e.target === e.currentTarget && onClose()}>
      <div className="lf-panel">
        <div className="lf-head">
          <h2>Filtrar</h2>
          <button type="button" className="lf-close" aria-label="Fechar filtros" onClick={onClose}>
            <X size={20} strokeWidth={2.25} aria-hidden />
          </button>
        </div>
        <div className="lf-body">
          <div className="lf-sec">
            <h3>Disponibilidade</h3>
            <div className="lf-opts">
              <button type="button" className="lf-opt" aria-pressed={f.stockOnly} onClick={() => set({ stockOnly: !f.stockOnly })}>
                Só com estoque <small>{lfApply(base, f, settings, "stock").filter((p) => !isOutOfStock(p)).length}</small>
              </button>
            </div>
          </div>
          {markOption && base.some((p) => inSubcategory(p, markOption.key)) && (
            <div className="lf-sec">
              <h3>Característica</h3>
              <div className="lf-opts">
                <button type="button" className="lf-opt" aria-pressed={!!f.mark} onClick={() => set({ mark: f.mark ? "" : markOption.key })}>
                  {markOption.label} <small>{lfApply(base, f, settings, "mark").filter((p) => inSubcategory(p, markOption.key)).length}</small>
                </button>
              </div>
            </div>
          )}
          {brands.length > 1 && (
            <div className="lf-sec">
              <h3>Marca</h3>
              <div className="lf-opts">
                {brands.map((b) => {
                  const on = f.brands.includes(b);
                  const c = forBrands.filter((p) => p.brand === b).length;
                  return (
                    <button
                      key={b}
                      type="button"
                      className="lf-opt"
                      aria-pressed={on}
                      disabled={!on && c === 0}
                      onClick={() => set({ brands: on ? f.brands.filter((x) => x !== b) : [...f.brands, b] })}
                    >
                      {b} <small>{c}</small>
                    </button>
                  );
                })}
              </div>
            </div>
          )}
          <div className="lf-sec">
            <h3>Preço no Pix</h3>
            <div className="lf-opts" role="radiogroup" aria-label="Faixa de preço">
              {LF_PRICE_BANDS.map((b) => {
                const on = f.price === b.key;
                const c = forPrice.filter((p) => lfInBand(p, b.key, settings)).length;
                if (c === 0 && !on) return null;
                return (
                  <button key={b.key} type="button" role="radio" className="lf-opt" aria-checked={on} onClick={() => set({ price: on ? "" : b.key })}>
                    {b.label} <small>{c}</small>
                  </button>
                );
              })}
            </div>
          </div>
          <div className="lf-sec">
            <h3>Ordenar por</h3>
            <div className="lf-opts" role="radiogroup" aria-label="Ordenar por">
              {LF_SORTS.map((s) => (
                <button key={s.key} type="button" role="radio" className="lf-opt" aria-checked={f.sort === s.key} onClick={() => set({ sort: s.key })}>
                  {s.label}
                </button>
              ))}
            </div>
          </div>
        </div>
        <div className="lf-foot">
          <button type="button" className="lf-clear" onClick={() => set({ brands: [], price: "", stockOnly: false, mark: "", sort: "padrao" })}>
            Limpar
          </button>
          <button type="button" className="lf-go" disabled={total === 0} onClick={onClose}>
            Ver <span key={total} className="lf-num">{total}</span> {total === 1 ? "produto" : "produtos"}
          </button>
        </div>
      </div>
    </div>
  );
}
