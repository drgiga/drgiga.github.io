// "Compre junto" (Fernando, 27/12/2026, no lugar do "Turbine seu resultado"): o produto da página e o que combina com ele
// numa lista só, com caixa de marcar, sabor, total na hora e um botão. Sem desconto: o total é a soma dos preços da loja, e
// cada item entra no carrinho como produto normal. Quem ajusta é o painel (Configurar > Compre junto), em config.compreJunto.
import { useEffect, useRef, useState } from "react";
import { Check, ChevronDown, Truck } from "lucide-react";
import { formatKm, effectivePrice, installmentFor, pixDiscountFor, stripBaseCents, visibleShippingBands } from "./contas";
import {
  brl, flavorImage, flavorOptions, flavorStock, groupCategoryOf, inStorefront, inSubcategory, isOutOfStock, mainCategoryOf, NO_SUGGEST_MAINS, type Product, productImage, type SavedCouponInfo, savedCepShipping,
  type Settings, useSavedCep, visitPrice,
} from "./comum";
import { countTo } from "./shim/delight";

// Par certo pra cada tipo de produto, com o motivo em poucas palavras (18/12/2026). Só produtos reais com estoque e foto.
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

// O que o próprio produto da página faz (ou o item de um kit montado no painel).
const MOTIVO: [RegExp, string][] = [
  [/^proteinas-/, "Proteína pro músculo"],
  [/^amino-creatina/, "Mais força e volume"],
  [/^energia-pre-treino/, "Mais gás no treino"],
  [/^saude-(multivitaminico|vitaminas)/, "Vitaminas em dia"],
];
const motivoDe = (p: Product) => MOTIVO.find(([re]) => re.test(String(p.category)))?.[1] ?? "";

// Item que veio das vendas: o mesmo motivo que os pares já dão a essa categoria (ômega 3, magnésio, termogênico...).
const motivoDoPar = (p: Product) => LEVE_JUNTO_PAIRS.flatMap((r) => r.pairs).find((x) => x.cats.some((key) => inSubcategory(p, key)))?.why ?? "";

// O tipo do item, para não oferecer dois iguais: toda proteína é uma coisa só (whey, isolada, blend, da carne, hipercalórico).
const tipoDe = (p: Product) => (mainCategoryOf(p.category) === "proteinas" ? "proteinas" : groupCategoryOf(p.category));
// Das vendas não entra o que a loja nunca sugere sozinha, nem acessório (fone, camisa, coqueteleira).
const sugerivel = (p: Product) => !NO_SUGGEST_MAINS.has(mainCategoryOf(p.category)) && mainCategoryOf(p.category) !== "acessorios";

export type TituloKit = "treino" | "definicao" | "saude";
// Título e fundo claro escolhidos pelo Fernando (27/12). O painel pode trocar o título de cada grupo.
const TITULO = "Leve junto", FRASE = "Combina com este produto.";
const grupoDe = (p: Product): TituloKit => (/^peso-/.test(String(p.category)) ? "definicao" : /^saude-/.test(String(p.category)) ? "saude" : "treino");

type ConfigKit = { ativo?: boolean; vendas?: boolean; juntos?: Record<string, number[]>; titulos?: Partial<Record<TituloKit, string>>; kits?: { skus?: string[]; ativo?: boolean }[] } | null;
type Item = { product: Product; flavor: string; why: string };
export type Kit = { titulo: string; items: Item[] };

const saboresComEstoque = (p: Product) => flavorOptions(p).filter((f) => { const st = flavorStock(p, f); return st === null || st > 0; });
const temPraVender = (p: Product, settings: Settings) =>
  inStorefront(p, settings) && !isOutOfStock(p) && (flavorOptions(p).length === 0 || saboresComEstoque(p).length > 0);

/** O produto da página em primeiro, mais o kit montado no painel ou, sem ele, 2 itens: primeiro, se ligado no painel, os que os clientes
 *  mais compram junto (as vendas dos últimos 90 dias, contadas no servidor) e depois a regra da categoria. null = nada a oferecer. */
export function montarKit(products: Product[], product: Product, settings: Settings): Kit | null {
  const cfg = ((settings as { buyTogether?: ConfigKit }).buyTogether ?? {}) as NonNullable<ConfigKit>;
  if (cfg.ativo === false) return null;
  const extras: Item[] = [];
  const meu = (cfg.kits ?? []).find((k) => k.ativo !== false && !!product.sku && k.skus?.includes(product.sku));
  for (const sku of meu?.skus ?? []) {
    const p = products.find((x) => x.sku === sku);
    if (p && p.id !== product.id && temPraVender(p, settings)) extras.push({ product: p, flavor: saboresComEstoque(p)[0] ?? "", why: motivoDe(p) });
  }
  if (extras.length === 0) {
    const serve = (p: Product) => p.id !== product.id && !extras.some((x) => x.product.id === p.id) && !/sach|dose|salgad/i.test(p.name) && temPraVender(p, settings);
    for (const id of cfg.vendas === true ? (cfg.juntos?.[product.id] ?? []) : []) {
      if (extras.length >= 2) break;
      const p = products.find((x) => x.id === id);
      // outro do mesmo tipo (dois wheys, duas creatinas) é troca, não complemento
      if (p && serve(p) && sugerivel(p) && ![product, ...extras.map((x) => x.product)].some((x) => tipoDe(x) === tipoDe(p))) extras.push({ product: p, flavor: saboresComEstoque(p)[0] ?? "", why: motivoDe(p) || motivoDoPar(p) || "Costuma sair junto" });
    }
    const dasVendas = extras.map((x) => tipoDe(x.product));
    const pairs = LEVE_JUNTO_PAIRS.find((r) => r.from.test(String(product.category)))?.pairs ?? [];
    for (const pair of pairs) {
      if (extras.length >= 2) break;
      const lugar = (p: Product) => pair.cats.findIndex((key) => inSubcategory(p, key));
      const pick = products
        .filter((p) => serve(p) && lugar(p) !== -1 && groupCategoryOf(p.category) !== groupCategoryOf(product.category) && !dasVendas.includes(tipoDe(p)))
        .map((p) => ({ p, flavor: saboresComEstoque(p)[0] ?? "" }))
        .sort((a, b) => lugar(a.p) - lugar(b.p) || Number(b.p.bestSeller) - Number(a.p.bestSeller) || effectivePrice(a.p, a.flavor) - effectivePrice(b.p, b.flavor))[0];
      if (pick) extras.push({ product: pick.p, flavor: pick.flavor, why: pair.why });
    }
  }
  if (extras.length === 0) return null;
  const g = grupoDe(product);
  return { titulo: cfg.titulos?.[g]?.trim() || TITULO, items: [{ product, flavor: "", why: motivoDe(product) }, ...extras.slice(0, 3)] };
}

// O que o cliente desmarcou aqui não volta em seguida no "Ofertas para você" do carrinho. Vale nesta visita.
const RECUSADOS = "drgiga-junto-recusados";
export function recusadosNoKit(): Set<number> {
  try { return new Set((JSON.parse(window.sessionStorage.getItem(RECUSADOS) ?? "[]") as unknown[]).map(Number)); } catch { return new Set(); }
}
function marcarRecusa(id: number, recusou: boolean) {
  const s = recusadosNoKit();
  if (recusou) s.add(id); else s.delete(id);
  try { window.sessionStorage.setItem(RECUSADOS, JSON.stringify([...s])); } catch { /* sem armazenamento: só não lembra */ }
}

/** O que já está no carrinho e o cupom que vale nele: o frete e o estoque da lista seguem a mesma conta do pedido. */
export type PedidoAtual = { items: { product: Product; flavor: string; qty: number }[]; cupom: SavedCouponInfo | null };

/** Frete grátis só quando é verdade: pela faixa do CEP do cliente ou, sem CEP, até onde este valor já libera.
 *  baseCents = como o carrinho vai contar depois do toque: o que já está nele mais a lista, com o cupom. */
function FreteDoKit({ settings, baseCents, n }: { settings: Settings; baseCents: number; n: number }) {
  const cep = useSavedCep();
  if (!settings.deliveryEnabled || n === 0) return null;
  const levando = n > 1 ? `Levando os ${n}` : "Levando este";
  let texto = "", ok = true;
  if (cep) {
    const livre = savedCepShipping(settings, cep, baseCents)?.band?.freeAboveCents ?? null;
    if (livre === null) return null;
    ok = baseCents >= livre;
    texto = ok ? `${levando}, seu frete sai grátis` : `Faltam ${brl(livre - baseCents).replace(/,00$/, "")} para o frete grátis no seu CEP`;
  } else {
    let km = 0; // as faixas liberadas em sequência, da mais perto para a mais longe
    for (const b of visibleShippingBands(settings)) { if (b.freeAboveCents === null || baseCents < b.freeAboveCents) break; km = b.maxKm; }
    if (!km) return null;
    texto = `${levando}, frete grátis até ${formatKm(km)} da loja`;
  }
  return (
    <p data-frete-kit className={`mb-3 flex items-center gap-2 rounded-[10px] px-3 py-2 text-[13px] font-bold leading-snug ${ok ? "bg-[#e7f6ed] text-[#0b6b36]" : "bg-[#f5f3ef] text-[#3d3833]"}`}>
      <Truck size={18} className="shrink-0" aria-hidden /> {texto}
    </p>
  );
}

export function CompreJunto({ kit, settings, pedido, flavor, onFlavor, onAddProduct, onOpenCart, onVisible }: {
  kit: Kit;
  settings: Settings;
  pedido: PedidoAtual;
  flavor: string; // sabor escolhido na página: vale para o primeiro item
  onFlavor: (flavor: string) => void;
  onAddProduct: (product: Product, flavor: string, qty: number) => void;
  onOpenCart: () => void;
  onVisible: (visible: boolean) => void;
}) {
  const [fora, setFora] = useState<Record<number, boolean>>({});
  const [sabores, setSabores] = useState<Record<number, string>>({});
  const [falta, setFalta] = useState(false);
  const [feito, setFeito] = useState(false);
  const caixa = useRef<HTMLElement>(null);
  const timers = useRef<number[]>([]);
  useEffect(() => () => timers.current.forEach((t) => window.clearTimeout(t)), []);

  // Só um sabor com estoque: não há o que escolher, o item da página já vem com ele.
  const doPrincipal = saboresComEstoque(kit.items[0]!.product);
  const principal = doPrincipal.includes(flavor) ? flavor : doPrincipal.length === 1 ? doPrincipal[0]! : "";
  const linhas = kit.items.map((x, i) => ({ ...x, main: i === 0, flavor: i === 0 ? principal : (sabores[x.product.id] ?? x.flavor), on: !fora[x.product.id] }));
  const levar = linhas.filter((l) => l.on);
  const n = levar.length;
  const total = levar.reduce((s, l) => s + visitPrice(l.product, l.flavor), 0);
  // Quem já tem no carrinho todo o estoque do item não ganha mais um dele.
  const entram = levar.filter((l) => {
    const st = flavorStock(l.product, l.flavor);
    return st === null || (pedido.items.find((c) => c.product.id === l.product.id && c.flavor === l.flavor)?.qty ?? 0) < st;
  });
  const base = stripBaseCents([...pedido.items, ...entram.map((l) => ({ product: l.product, flavor: l.flavor, qty: 1 }))], pedido.cupom);
  const pix = pixDiscountFor(total, settings);
  const parcela = installmentFor(total, settings);

  // O total conta até o valor novo quando o cliente marca ou desmarca.
  const alvo = total - pix;
  const [mostra, setMostra] = useState(alvo);
  const atual = useRef(alvo);
  useEffect(() => countTo(atual.current, alvo, (v) => { atual.current = v; setMostra(v); }, 380), [alvo]);

  // A lista no meio da tela esconde a barra COMPRAR do celular.
  useEffect(() => {
    const el = caixa.current;
    if (!el || typeof IntersectionObserver === "undefined") return;
    const io = new IntersectionObserver((es) => onVisible(es[es.length - 1]!.isIntersecting), { rootMargin: "-35% 0px -35% 0px" });
    io.observe(el);
    return () => { io.disconnect(); onVisible(false); };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const alternar = (id: number, main: boolean) => {
    const sai = !fora[id];
    setFora((f) => ({ ...f, [id]: sai }));
    if (!main) marcarRecusa(id, sai);
    setFalta(false);
  };
  const comprar = () => {
    if (feito || n === 0) return;
    if (levar.some((l) => flavorOptions(l.product).length > 0 && !l.flavor)) {
      setFalta(true);
      caixa.current?.querySelector("[data-sabor-principal]")?.scrollIntoView({ behavior: "smooth", block: "center" });
      return;
    }
    for (const l of entram) onAddProduct(l.product, l.flavor, 1);
    setFeito(true);
    timers.current.push(window.setTimeout(onOpenCart, 650), window.setTimeout(() => setFeito(false), 2600));
  };
  const quatro = linhas.length > 3;

  return (
    <section ref={caixa} aria-label="Compre junto" className="mt-8 max-w-3xl overflow-hidden rounded-[20px] border border-[#ddd6cc] bg-white shadow-[0_6px_24px_rgba(0,0,0,0.10)]">
      <div className="cj-topo border-b border-[#e6e0d6] px-3 pb-[18px] pt-4 text-center">
        <h2 className="text-balance font-display text-[20px] font-black uppercase leading-[1.05] tracking-tight">{kit.titulo}</h2>
        <p className="mb-3.5 mt-1.5 text-[13.5px] font-medium text-[#5b5b5b]">{FRASE}</p>
        <div className="flex items-center justify-center">
          {linhas.map((l, i) => {
            const img = flavorImage(l.product, l.flavor) || productImage(l.product);
            const z = quatro ? (l.main ? 82 : 72) : l.main ? 112 : 96;
            return (
              <span key={l.product.id} className="contents">
                {i > 0 && <b aria-hidden className="relative z-[2] -mx-[7px] h-6 w-6 shrink-0 rounded-full bg-[var(--accent)] text-center text-[19px] leading-[23px] text-white">+</b>}
                <button
                  type="button"
                  tabIndex={-1}
                  aria-hidden
                  onClick={() => alternar(l.product.id, l.main)}
                  data-on={l.on ? "" : undefined}
                  className="cj-foto relative flex shrink-0 items-center justify-center rounded-[18px] bg-white"
                  style={{ width: z, height: z }}
                >
                  {img && <img src={img} alt="" className="max-h-[86%] max-w-[86%] object-contain" />}
                  <span className="cj-ok"><Check size={13} strokeWidth={4} /></span>
                </button>
              </span>
            );
          })}
        </div>
      </div>
      <ul>
        {linhas.map((l) => {
          const opcoes = saboresComEstoque(l.product);
          const preco = visitPrice(l.product, l.flavor);
          const semSabor = l.main && opcoes.length > 0 && !l.flavor;
          return (
            <li key={l.product.id} className="flex items-center gap-1 border-b border-[#eee9e1] py-1 pr-3.5">
              <button
                type="button"
                role="checkbox"
                aria-checked={l.on}
                aria-label={`Levar ${l.product.name}`}
                onClick={() => alternar(l.product.id, l.main)}
                className="flex h-[52px] w-[52px] shrink-0 items-center justify-center"
              >
                <span className={`cj-caixa flex h-[26px] w-[26px] items-center justify-center rounded-lg ${l.on ? "bg-[var(--button)] text-white" : "border-2 border-[#cfc9c0] bg-white"}`} data-on={l.on ? "" : undefined}>
                  {l.on && <Check size={16} strokeWidth={3.6} aria-hidden />}
                </span>
              </button>
              <div className={`min-w-0 flex-1 py-1 transition-opacity ${l.on ? "" : "opacity-50"}`}>
                <b className="block text-[15px] font-black leading-tight">{l.why || (l.main ? "Este produto" : l.product.brand || "Combina com este")}</b>
                <span className="block text-[12.5px] font-medium leading-snug text-[#5b5b5b]">{l.product.name}</span>
                {opcoes.length > 1 ? (
                  <span className={`relative mt-1 inline-flex max-w-full items-center rounded-lg border bg-white ${falta && semSabor && l.on ? "border-[var(--accent)]" : "border-[#cfc9c0]"}`} data-sabor-principal={l.main ? "" : undefined}>
                    <select
                      value={l.flavor}
                      aria-label={`Sabor de ${l.product.name}`}
                      onChange={(e) => {
                        setFalta(false);
                        if (l.main) onFlavor(e.target.value);
                        else setSabores((s) => ({ ...s, [l.product.id]: e.target.value }));
                      }}
                      className="h-[32px] max-w-full appearance-none truncate rounded-lg bg-transparent pl-2.5 pr-7 text-[12.5px] font-bold"
                    >
                      {semSabor && <option value="" disabled>Escolha o sabor</option>}
                      {opcoes.map((f) => <option key={f} value={f}>{f}</option>)}
                    </select>
                    <ChevronDown size={14} strokeWidth={3} className="pointer-events-none absolute right-2" aria-hidden />
                  </span>
                ) : l.flavor ? (
                  <span className="block text-[12.5px] font-semibold text-[#5b5b5b]">Sabor {l.flavor}</span>
                ) : null}
              </div>
              <span className={`shrink-0 text-right leading-none text-[#128c4b] transition-opacity ${l.on ? "" : "opacity-50"}`}>
                <b className="block text-[15px] font-black">{brl(preco - pixDiscountFor(preco, settings))}</b>
                {pix > 0 || pixDiscountFor(preco, settings) > 0 ? <span className="mt-1 block text-[11px] font-bold">no Pix</span> : null}
              </span>
            </li>
          );
        })}
      </ul>
      <div className="px-3.5 pb-3.5 pt-3">
        <FreteDoKit settings={settings} baseCents={base} n={n} />
        <div className="flex items-end justify-between gap-3">
          <span className="text-[14px] font-extrabold">{n > 1 ? `Os ${n} juntos` : n === 1 ? "1 item" : "Nada marcado"}</span>
          <span className="whitespace-nowrap text-[#128c4b]" data-total-kit={alvo}>
            <b className="font-display text-[27px] font-black leading-none tabular-nums">{brl(mostra)}</b>
            {pix > 0 && <span className="ml-1 text-[12px] font-bold">no Pix</span>}
          </span>
        </div>
        {(pix > 0 || parcela) && total > 0 && (
          <p className="mt-1 text-right text-[12.5px] leading-snug text-[#5b5b5b]">
            ou <b>{brl(total)}</b>{parcela ? ` em até ${parcela.count}x de ${brl(parcela.valueCents)} sem juros` : ""}
          </p>
        )}
        {falta && <p role="alert" className="mt-2 text-sm font-bold text-[var(--accent)]">Escolha o sabor pra continuar.</p>}
        <button
          type="button"
          onClick={comprar}
          disabled={n === 0}
          className={`mt-3 flex min-h-[54px] w-full items-center justify-center gap-2 rounded-[10px] font-display text-[17px] font-black uppercase text-white active:brightness-90 ${n === 0 ? "bg-[#6b6660]" : feito ? "bg-[#0b7a3e]" : "bg-[var(--button)]"}`}
        >
          {feito ? <><Check size={20} strokeWidth={3} aria-hidden /> No seu pedido</> : n > 1 ? `Levar os ${n} juntos` : n === 1 ? "Levar só este" : "Marque um item"}
        </button>
      </div>
    </section>
  );
}
