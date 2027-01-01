// O que mais de uma tela da loja usa: tipos do catálogo, categorias e ícones, fotos e sabores, CEP guardado,
// parceiro da visita, janelas com o botão Voltar e o link de lista. Aqui não entra nada de uma tela só.
import { useEffect, useRef, useState, type ComponentType, type CSSProperties, type PointerEvent as ReactPointerEvent, type ReactNode } from "react";
import { BicepsFlexed, Flame, Minus, Package, Pill, Plus, Zap } from "lucide-react";
import { actionFields } from "./shim/sdk-client";
import { type Actions } from "../../server/src/actions";
import { api, type ApiResponse } from "./api";
import { CUPOM_JANELA_KEY } from "./shim/janela";
import {
  bandRangeLabel, couponPctOf, effectivePrice, formatKm, haversineKm, lessPercent, quoteShipping, skuCovered, variantOf, visibleShippingBands,
  type CupomConta,
} from "./contas";

const imgIsolateCarne = "";
const imgByobeef900 = "";
const imgByobeefSache = "";
const imgBestWheyIso = "";
const imgByohydro907 = "";
const imgByohydroSache = "";
const imgWhey2wSache = "";

export const FIELDS = actionFields<typeof Actions>();

type Catalog = ApiResponse<typeof api, "listCatalog">;
export type Product = Catalog["products"][number];
export type Settings = Catalog["settings"];
export type Category = Product["category"];

type ShippingBand = Settings["shipping"]["bands"][number];

export type CartLine = { key: string; productId: number; flavor: string; qty: number };

// Celular com máscara enquanto digita: (81) 99999-9999.
export function formatPhoneBR(value: string): string {
  let d = value.replace(/\D/g, "");
  if (d.startsWith("55") && d.length > 11) d = d.slice(2);
  d = d.slice(0, 11);
  if (d.length === 0) return "";
  if (d.length <= 2) return `(${d}`;
  if (d.length <= 6) return `(${d.slice(0, 2)}) ${d.slice(2)}`;
  if (d.length <= 10) return `(${d.slice(0, 2)}) ${d.slice(2, 6)}-${d.slice(6)}`;
  return `(${d.slice(0, 2)}) ${d.slice(2, 7)}-${d.slice(7)}`;
}

export function formatCpf(v: string): string {
  const d = v.replace(/\D/g, "").slice(0, 11);
  return d
    .replace(/^(\d{3})(\d)/, "$1.$2")
    .replace(/^(\d{3})\.(\d{3})(\d)/, "$1.$2.$3")
    .replace(/^(\d{3})\.(\d{3})\.(\d{3})(\d)/, "$1.$2.$3-$4");
}
export function isValidCpf(v: string): boolean {
  const d = v.replace(/\D/g, "");
  if (d.length !== 11 || /^(\d)\1{10}$/.test(d)) return false;
  const digit = (n: number) => {
    let sum = 0;
    for (let i = 0; i < n; i++) sum += Number(d[i]) * (n + 1 - i);
    return ((sum * 10) % 11) % 10;
  };
  return digit(9) === Number(d[9]) && digit(10) === Number(d[10]);
}

// Comprar de novo sem login (15/12/2026): cada pedido fechado neste
// aparelho guarda os itens aqui (localStorage), e a página de
// Favoritos mostra o último pedido pra adicionar de volta ao
// carrinho num toque. Login/histórico na conta é etapa do link
// público; por enquanto, o aparelho é a memória do cliente.
export type DeviceOrder = {
  orderId: number;
  at: string;
  items: { productId: number; flavor: string; qty: number }[];
};

export function readDeviceOrders(): DeviceOrder[] {
  try {
    const raw = window.localStorage.getItem("drgiga-pedidos");
    const parsed = raw ? (JSON.parse(raw) as unknown) : [];
    if (!Array.isArray(parsed)) return [];
    return parsed.filter(
      (o): o is DeviceOrder =>
        typeof o === "object" &&
        o !== null &&
        typeof (o as DeviceOrder).orderId === "number" &&
        Array.isArray((o as DeviceOrder).items),
    );
  } catch {
    return [];
  }
}

// Ícones de linha desenhados pra loja (revisão pedida pelo Fernando
// em 15/12/2026: os genéricos anteriores tinham ícone sem sentido —
// balança em Perder Peso, bife em Proteínas, copo de refrigerante em
// Acessórios). Linha simples no mesmo padrão visual do Lucide (grade
// 24, traço arredondado), desenhados a partir do objeto que o cliente
// reconhece de primeira, como nos menus da Growth: pote de whey,
// pote baixo de creatina, barrinha e coqueteleira.
// Onde o Lucide já acerta (raio, chama, cápsula, bíceps), ele fica.
type LineIconProps = {
  size?: number;
  strokeWidth?: number;
  className?: string;
  "aria-hidden"?: boolean | "true" | "false";
};
export type LineIcon = ComponentType<LineIconProps>;

function lineIcon(paths: ReactNode): LineIcon {
  return function LineIconSvg({
    size = 24,
    strokeWidth = 2,
    className,
    "aria-hidden": ariaHidden,
  }: LineIconProps) {
    return (
      <svg
        width={size}
        height={size}
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth={strokeWidth}
        strokeLinecap="round"
        strokeLinejoin="round"
        className={className}
        aria-hidden={ariaHidden}
      >
        {paths}
      </svg>
    );
  };
}

// Pote de whey/proteína no desenho que o Fernando mandou em
// 15/12/2026 (ícone que ele achou melhor, adaptado no mesmo
// formatinho/traço dos outros): tampa retangular cheia separada
// do corpo por um respiro, bordinha do gargalo, ombros
// arredondados, uma linha horizontal de rótulo e corpo limpo,
// SEM o "W" da versão anterior. Corpo mais alto e estreito que
// o pote baixo da creatina, pra os dois não se confundirem.
// Decisão dele na mesma conversa: o mesmo desenho serve pro Whey
// E pra Proteína — categoria Proteínas da gaveta, atalho Whey da
// gaveta e Whey da barra de baixo (o sachê anterior saiu).
export const WheyPotIcon = lineIcon(
  <>
    <path
      d="M6.8 6.4V4.9a1.9 1.9 0 0 1 1.9-1.9h6.6a1.9 1.9 0 0 1 1.9 1.9v1.5Z"
      fill="currentColor"
      stroke="none"
    />
    <path d="M7.7 7.8h8.6" />
    <path d="M7.7 7.8C6.4 8.1 5.6 9.2 5.6 10.7v7.9a2.4 2.4 0 0 0 2.4 2.4h8a2.4 2.4 0 0 0 2.4-2.4v-7.9c0-1.5-.8-2.6-2.1-2.9" />
    <path d="M5.6 12.2h12.8" />
  </>,
);

// Pote baixo e largo de creatina no desenho que o Fernando mandou
// em 15/12/2026 (adaptado no mesmo formatinho/traço dos outros):
// tampa oval larga em perspectiva leve, faixa da tampa, respiro
// fino e corpo curto arredondado, sem linha de rótulo — distinto
// do pote alto de whey.
export const CreatinePotIcon = lineIcon(
  <>
    <ellipse cx="12" cy="6.8" rx="8.1" ry="1.8" />
    <path d="M3.9 6.8v3.8c0 1 3.6 1.8 8.1 1.8s8.1-.8 8.1-1.8V6.8" />
    <path d="M4.7 12.6c2.3.8 4.7 1.2 7.3 1.2s5-.4 7.3-1.2" />
    <path d="M4.7 12.6v5.2a2.6 2.6 0 0 0 2.6 2.6h9.4a2.6 2.6 0 0 0 2.6-2.6v-5.2" />
  </>,
);

// Barrinha de proteína na embalagem: selos nas pontas e os gomos
// da barra no meio.
export const ProteinBarIcon = lineIcon(
  <>
    <rect x="3" y="9" width="18" height="6.5" rx="1.5" />
    <path d="M6.5 9v6.5" />
    <path d="M17.5 9v6.5" />
    <path d="M10.2 9v6.5" />
    <path d="M13.8 9v6.5" />
  </>,
);

// Coqueteleira: bico, tampa, corpo afunilando e marquinhas de
// medida.
export const ShakerIcon = lineIcon(
  <>
    <path d="M10 3h4v2.5h-4z" />
    <rect x="7.5" y="5.5" width="9" height="2.5" rx="0.8" />
    <path d="M8 8l1 11a2 2 0 0 0 2 1.8h2a2 2 0 0 0 2-1.8l1-11" />
    <path d="M10.2 12h2" />
    <path d="M10.4 15.5h2" />
  </>,
);

// Taxonomia da vitrine, espelhando as categorias da Olist do Fernando
// (exportação de 14/12/2026) adaptadas pro cliente: "Snacs" vira Snacks,
// a "Linha Clínical" entra em Vitaminas e Saúde, Pré-Treino + Energético
// viram Pré-treino e Energia e a Creatina ganha destaque dentro de
// Creatina e Aminoácidos. Hipercalórico mora em Proteínas (decisão do
// Fernando em 15/12/2026: ganho de massa fica junto do whey/blends, como
// nas grandes lojas, e não com pré-treino/energético). No banco, cada produto guarda UMA subcategoria
// (os valores de CATEGORIES em server/src/schema.ts — manter em sincronia);
// na vitrine ele aparece na subcategoria, na categoria principal (todas)
// e no Geral, sem duplicar cadastro. Acessórios e Outros não têm
// subcategoria: a lista tem só a própria categoria e os chips somem.
export type MainCategoryKey =
  | "proteinas"
  | "pre-treino-energia"
  | "creatina-aminoacidos"
  | "perder-peso"
  | "vitaminas-saude"
  | "pre-hormonais"
  | "snacks"
  | "acessorios"
  | "outros";

type MainCategoryDef = {
  key: MainCategoryKey;
  label: string;
  // Nome curto pra bolinha do carrossel de categorias do topo
  // (estilo Under Labz, pedido do Fernando em 15/12/2026): o nome
  // completo continua valendo no resto da loja (gaveta, títulos).
  shortLabel: string;
  icon: LineIcon;
  iconClass: string;
  chipPrompt: string;
  subcategories: SubcategoryDef[];
};

// Dois casos não são "mais uma subcategoria" (Fernando, 24/12/2026):
// - group: é um TIPO de outra subcategoria (Concentradas é um tipo de
//   whey). Aparece numa segunda linha, só com o grupo aberto, e o
//   grupo mostra todos os tipos dele juntos. typesPrompt é o título
//   dessa linha.
// - mark: é uma característica (Zero lactose), que vale junto com
//   qualquer subcategoria. Vira filtro, não botão de tipo.
// Os endereços /categoria/<chave>/ de todos continuam valendo.
export type SubcategoryDef = {
  key: Category;
  label: string;
  group?: Category;
  typesPrompt?: string;
  mark?: boolean;
};

export const TAXONOMY: MainCategoryDef[] = [
  {
    key: "proteinas",
    label: "Proteínas",
    shortLabel: "Proteínas",
    icon: WheyPotIcon,
    iconClass: "bg-white",
    chipPrompt: "Tipo de proteína:",
    subcategories: [
      { key: "proteinas-whey", label: "Whey Protein", typesPrompt: "Tipo de whey" },
      { key: "proteinas-concentrado", label: "Concentradas", group: "proteinas-whey" },
      { key: "proteinas-isolado-hidrolisado", label: "Isoladas", group: "proteinas-whey" },
      { key: "proteinas-3w", label: "3W", group: "proteinas-whey" },
      { key: "proteinas-blends", label: "Blends", group: "proteinas-whey" },
      { key: "proteinas-carne", label: "Proteína da Carne" },
      { key: "proteinas-hipercalorico", label: "Hipercalórico" },
      { key: "proteinas-zero-lactose", label: "Zero Lactose", mark: true },
    ],
  },
  {
    key: "pre-treino-energia",
    label: "Pré-treino e Energia",
    shortLabel: "Pré-treino",
    icon: Zap,
    iconClass: "bg-[#fde8ec] text-[var(--accent)]",
    chipPrompt: "Tipo de energia:",
    subcategories: [
      { key: "energia-pre-treino", label: "Pré-treino" },
      { key: "energia-energetico", label: "Energético" },
      { key: "energia-gel-carboidrato", label: "Gel de Carboidrato" },
      { key: "energia-palatinose", label: "Palatinose" },
    ],
  },
  {
    key: "creatina-aminoacidos",
    label: "Creatina e Aminoácidos",
    shortLabel: "Creatina",
    icon: CreatinePotIcon,
    iconClass: "bg-black text-white",
    chipPrompt: "Filtrar:",
    subcategories: [
      { key: "amino-creatina", label: "Creatina" },
      { key: "amino-arginina", label: "Arginina" },
      { key: "amino-aminoacidos", label: "Aminoácidos" },
    ],
  },
  {
    key: "perder-peso",
    label: "Perder Peso",
    shortLabel: "Perder Peso",
    icon: Flame,
    iconClass: "bg-[#fde8ec] text-[var(--accent)]",
    chipPrompt: "Filtrar:",
    subcategories: [
      { key: "peso-termogenico", label: "Termogênico" },
      { key: "peso-cafeina", label: "Cafeína" },
      { key: "peso-diuretico", label: "Diurético" },
      { key: "peso-picolinato-cromo", label: "Picolinato de Cromo" },
    ],
  },
  {
    key: "vitaminas-saude",
    label: "Vitaminas e Saúde",
    shortLabel: "Vitaminas",
    icon: Pill,
    iconClass: "bg-[#e3f4ea] text-[#128c4b]",
    chipPrompt: "Filtrar por necessidade:",
    subcategories: [
      { key: "saude-vitaminas", label: "Vitaminas" },
      { key: "saude-multivitaminico", label: "Multivitamínico" },
      { key: "saude-sono", label: "Sono" },
      { key: "saude-omega-3", label: "Ômega 3" },
      { key: "saude-magnesio", label: "Magnésio" },
      { key: "saude-nac", label: "NAC" },
      { key: "saude-antioxidantes", label: "Antioxidantes" },
      { key: "saude-coenzima-q10", label: "Coenzima Q10" },
      { key: "saude-probioticos", label: "Probióticos" },
    ],
  },
  {
    key: "pre-hormonais",
    label: "Pré-Hormonais",
    shortLabel: "Pré-Hormonais",
    icon: BicepsFlexed,
    iconClass: "bg-[#f3e8fd] text-[#7c3aed]",
    chipPrompt: "Filtrar:",
    subcategories: [
      { key: "hormonal-tribulus", label: "Tribulus Terrestris" },
      { key: "hormonal-maca-peruana", label: "Maca Peruana" },
      { key: "hormonal-long-jack", label: "Long Jack" },
      { key: "hormonal-zma", label: "ZMA" },
      { key: "hormonal-feno-grego", label: "Feno Grego" },
      { key: "hormonal-outros", label: "Outros" },
    ],
  },
  {
    key: "snacks",
    label: "Snacks",
    shortLabel: "Snacks",
    icon: ProteinBarIcon,
    iconClass: "bg-[#fdf0dd] text-[#b45309]",
    chipPrompt: "Tipo de snack:",
    subcategories: [
      { key: "snacks-barrinhas", label: "Barrinhas" },
      { key: "snacks-salgadinhos", label: "Salgadinhos Proteicos" },
    ],
  },
  {
    key: "acessorios",
    label: "Acessórios",
    shortLabel: "Acessórios",
    icon: ShakerIcon,
    iconClass: "bg-[var(--space-surface-alt)] text-[var(--text)]",
    chipPrompt: "Filtrar:",
    subcategories: [{ key: "acessorios", label: "Acessórios" }],
  },
  {
    key: "outros",
    label: "Outros",
    shortLabel: "Outros",
    icon: Package,
    iconClass: "bg-[var(--space-surface-alt)] text-[var(--text)]",
    chipPrompt: "Filtrar:",
    subcategories: [{ key: "outros", label: "Outros" }],
  },
];

const MAIN_BY_CATEGORY = new Map<Category, MainCategoryDef>(
  TAXONOMY.flatMap((main) => main.subcategories.map((sub) => [sub.key, main] as const)),
);

export function mainCategoryOf(category: Category): MainCategoryKey {
  return MAIN_BY_CATEGORY.get(category)?.key ?? "outros";
}

// Nunca sugerimos sozinhos (carrinho e Leve junto): pré-hormonais e "outros".
export const NO_SUGGEST_MAINS = new Set<string>(["pre-hormonais", "outros"]);

const SUB_BY_CATEGORY = new Map<Category, SubcategoryDef>(
  TAXONOMY.flatMap((main) => main.subcategories.map((sub) => [sub.key, sub] as const)),
);

export function subcategoryOf(category: Category): SubcategoryDef | undefined {
  return SUB_BY_CATEGORY.get(category);
}

// Subcategoria de primeiro nível: a do próprio produto ou, quando ele
// está num tipo (Concentrado), a do grupo (Whey Protein).
export function groupCategoryOf(category: Category): Category {
  return SUB_BY_CATEGORY.get(category)?.group ?? category;
}

// A vitrine está nesta subcategoria, ou num tipo dela? (menu e barra do rodapé)
export function isCurrentSub(current: string, key: Category): boolean {
  return current !== "todas" && groupCategoryOf(current as Category) === key;
}

// Chaves extras do produto, vindas do dados.json por SKU
// (config.subcategoriasExtrasPorSku): hoje, a marca de zero lactose.
function extraCategoriesOf(p: Product): string[] {
  return (p as Product & { extraCategories?: string[] }).extraCategories ?? [];
}

// Tudo em que o produto entra: a subcategoria dele, o grupo dela e as extras.
export function categoryKeysOf(p: Product): string[] {
  return [...new Set<string>([p.category, groupCategoryOf(p.category), ...extraCategoriesOf(p)])];
}

export function inSubcategory(p: Product, key: string): boolean {
  return categoryKeysOf(p).includes(key);
}

// Fotos reais dos produtos do teste zero lactose (material do catálogo de
// 14/12/2026), ligadas pelo SKU da Olist. Se o dono subir uma foto nova no
// Gerenciar, ela passa a valer no lugar desta.
export const PRODUCT_IMAGES: Record<string, string> = {
  NM0321: imgIsolateCarne,
  BYO04: imgByobeef900,
  BYO37: imgByobeefSache,
  ATL009: imgBestWheyIso,
  BYO20: imgByohydro907,
  BYO02: imgByohydroSache,
  // BYO10 fora daqui: a foto embutida era o pote inclinado; a capa
  // agora é a foto de sabor retinha da galeria (15/12/2026).
  BYO01: imgWhey2wSache,
};

export function brl(cents: number): string {
  return (cents / 100).toLocaleString("pt-BR", { style: "currency", currency: "BRL" });
}

// Página do parceiro (Fernando aprovou 22/12): o link /?nutri=CUPOM (ou /?cliente=CUPOM, para clientes antigos) abre só a linha do cupom, com ele já aplicado.
// O cupom (config.cupons) traz "skus" (onde desconta) e "pagina" {nome, titulo, marca}. A indicação fica guardada no
// aparelho por 30 dias, e os preços da visita já aparecem com o desconto. Outro cupom digitado tira este (não somam).
export type PartnerLink = { code: string; pct: number; skus: string[]; pcts?: Record<string, number> | null; name: string; title: string; brand: string; kind?: string; photo?: string | null };
const PARTNER_KEY = "drgiga-indicacao";
export const PARTNER_VIEW_KEY = "drgiga-indicacao-pagina";
export let PARTNER: PartnerLink | null = null;
export let PARTNER_ON = false; // false quando o cliente trocou por outro cupom
export function readPartnerParam(): string {
  try {
    const q = new URLSearchParams(window.location.search);
    return (q.get("nutri") ?? q.get("cliente") ?? "").trim().toUpperCase().slice(0, 20);
  } catch {
    return "";
  }
}
// O link acabou de ser aberto: guarda a indicação e o cupom dela passa a ser o do pedido.
export function startPartnerVisit() {
  const code = readPartnerParam();
  if (!code) return;
  try {
    window.localStorage.setItem(PARTNER_KEY, JSON.stringify({ code, at: Date.now() }));
    // abriu o link agora: o cupom dele entra no lugar de outro guardado antes (só recarregar a página não tira o que o cliente digitou)
    if (window.sessionStorage.getItem(PARTNER_VIEW_KEY) !== "1") {
      window.localStorage.removeItem("drgiga-cupom");
      window.localStorage.removeItem("drgiga-cupom-info");
    }
    window.sessionStorage.setItem(PARTNER_VIEW_KEY, "1");
  } catch {
    // Sem armazenamento: vale enquanto o endereço tiver o cupom.
  }
}
// Cupom compartilhado pelo painel (30/12): o link /?cupom=CÓDIGO deixa o cupom guardado e o carrinho confere e aplica quando houver produto.
// Só na primeira abertura do link: recarregar a página não devolve o cupom que o cliente tirou nem troca o que ele digitou depois.
const LINK_CUPOM_KEY = "drgiga-link-cupom";
export function startCouponLink() {
  try {
    const code = (new URLSearchParams(window.location.search).get("cupom") ?? "").trim().toUpperCase().replace(/\s+/g, "").slice(0, 20);
    if (!code || readPartnerParam() || window.sessionStorage.getItem(LINK_CUPOM_KEY) === code) return;
    window.sessionStorage.setItem(LINK_CUPOM_KEY, code);
    window.localStorage.removeItem("drgiga-cupom-info");
    window.localStorage.setItem("drgiga-cupom", code);
    window.localStorage.setItem(CUPOM_JANELA_KEY, code); // o de cima sai com o carrinho vazio; este espera o primeiro produto
  } catch {
    // Sem armazenamento: o código está na mensagem, o cliente digita.
  }
}
/** Chegou agora por um link de cupom: a janela de desconto não oferece outro por cima. */
export const veioPorCupom = () => { try { return !!window.sessionStorage.getItem(LINK_CUPOM_KEY); } catch { return false; } };
export function setPartnerConfig(raw: unknown) {
  PARTNER = null;
  PARTNER_ON = false;
  const list = Array.isArray(raw) ? (raw as PartnerLink[]) : [];
  if (list.length === 0) return;
  let code = readPartnerParam();
  let other = "";
  try {
    const saved = JSON.parse(window.localStorage.getItem(PARTNER_KEY) ?? "null") as { code?: string; at?: number } | null;
    if (!code && saved?.code && Date.now() - Number(saved.at) < 30 * 86_400_000) code = saved.code;
    other = window.localStorage.getItem("drgiga-cupom") ?? "";
  } catch {
    // segue só com o endereço
  }
  PARTNER = list.find((c) => c.code === code) ?? null;
  PARTNER_ON = !!PARTNER && (!other || other.toUpperCase() === code);
}
export const pctLabel = (n: number) => `${String(n).replace(".", ",")}%`;
export function partnerPctFor(p: Product): number {
  return PARTNER && PARTNER_ON && skuCovered(p, PARTNER.skus) ? couponPctOf(p, PARTNER.pct, PARTNER.pcts) : 0;
}
// Preço mostrado na visita: com o cupom do parceiro quando o produto entra nele.
export function visitPrice(p: Product, flavor = ""): number {
  return lessPercent(effectivePrice(p, flavor), partnerPctFor(p));
}

// "Candeias, Piedade e Boa Viagem (ou até 10 km da loja)" — o texto
// curto da área de frete grátis pras telas do cliente.
export function freeShippingAreaLabel(settings: Settings): string {
  const first = visibleShippingBands(settings)[0];
  return settings.freeShippingAreas.trim() || (first ? `até ${formatKm(first.maxKm)} da loja` : "");
}

// Frete grátis "da vez" pro cliente (faixas por distância, 17/12/2026):
// com CEP salvo dentro das faixas, vale o mínimo da faixa dele; com
// CEP fora das faixas, frete combinado (null); sem CEP, o mínimo da
// faixa mais perto da loja (o menor valor) com o nome da área.
export function freeShippingTarget(
  settings: Settings,
  band: ShippingBand | null,
  hasCep: boolean,
): { thresholdCents: number; where: string } | null {
  if (band) {
    if (band.freeAboveCents === null) return null;
    return { thresholdCents: band.freeAboveCents, where: "na sua região" };
  }
  if (hasCep) return null;
  return { thresholdCents: settings.freeShippingThresholdCents, where: freeShippingAreaLabel(settings) };
}

// --- CEP salvo no aparelho (faixa de frete do topo + checkout) -----------
// O cliente informa o CEP uma vez (na faixa do topo ou no checkout) e
// o aparelho guarda (localStorage "drgiga-cep"). A faixa usa pra
// dizer se a região tem frete grátis; o checkout já abre com o CEP e
// o endereço preenchidos. Mudou num lugar, o outro acompanha (evento
// "drgiga-cep" na mesma aba, "storage" entre abas).
type SavedCep = {
  cep: string; // só dígitos (8)
  street: string;
  neighborhood: string;
  city: string;
  state: string;
  lat: number | null;
  lng: number | null;
};

const SAVED_CEP_KEY = "drgiga-cep";

export function readSavedCep(): SavedCep | null {
  try {
    const raw = window.localStorage.getItem(SAVED_CEP_KEY);
    if (!raw) return null;
    const v = JSON.parse(raw);
    if (!v || typeof v.cep !== "string" || !/^\d{8}$/.test(v.cep)) return null;
    return {
      cep: v.cep,
      street: String(v.street ?? ""),
      neighborhood: String(v.neighborhood ?? ""),
      city: String(v.city ?? ""),
      state: String(v.state ?? ""),
      lat: typeof v.lat === "number" ? v.lat : null,
      lng: typeof v.lng === "number" ? v.lng : null,
    };
  } catch {
    return null;
  }
}

export function writeSavedCep(value: SavedCep | null) {
  const prev = readSavedCep();
  if (JSON.stringify(prev) === JSON.stringify(value)) return;
  try {
    if (value) window.localStorage.setItem(SAVED_CEP_KEY, JSON.stringify(value));
    else window.localStorage.removeItem(SAVED_CEP_KEY);
  } catch {
    /* aparelho sem espaço/modo privado: segue sem guardar */
  }
  window.dispatchEvent(new Event(SAVED_CEP_KEY));
}

export function useSavedCep(): SavedCep | null {
  const [saved, setSaved] = useState<SavedCep | null>(() => readSavedCep());
  useEffect(() => {
    const update = () => setSaved(readSavedCep());
    window.addEventListener(SAVED_CEP_KEY, update);
    window.addEventListener("storage", update);
    return () => {
      window.removeEventListener(SAVED_CEP_KEY, update);
      window.removeEventListener("storage", update);
    };
  }, []);
  return saved;
}

// Cupom aplicado no carrinho, guardado no aparelho só pra conta do
// frete grátis da faixa do topo e da barra do pedido (Fernando,
// 17/12/2026: frete grátis = produtos depois do cupom; Pix não conta).
export const COUPON_INFO_KEY = "drgiga-cupom-info";
export type SavedCouponInfo = CupomConta;

export function formatCepDigits(value: string): string {
  const digits = value.replace(/\D/g, "").slice(0, 8);
  return digits.length > 5 ? `${digits.slice(0, 5)}-${digits.slice(5)}` : digits;
}

// Valor curto pra faixa: "R$ 100" quando redondo, senão "R$ 99,90".
export function shortBrl(cents: number): string {
  return cents % 100 === 0 ? `R$ ${Math.round(cents / 100)}` : brl(cents);
}

// Frete da faixa do topo pro CEP salvo: dentro da área (bairro
// nomeado ou até o raio) ou fora. Sem CEP: null.
export function savedCepShipping(settings: Settings, saved: SavedCep | null, amountCents: number) {
  if (!saved) return null;
  const { originLat, originLng } = settings.shipping;
  const distanceKm =
    saved.lat !== null && saved.lng !== null && originLat !== null && originLng !== null
      ? haversineKm(originLat, originLng, saved.lat, saved.lng)
      : null;
  return quoteShipping(settings, saved.neighborhood, distanceKm, amountCents);
}

// Linha curta de uma faixa pro cliente e pro Gerenciar:
// "Até 10 km: frete grátis a partir de R$ 100,00 · taxa a confirmar abaixo disso".
function shippingBandLine(settings: Settings, band: ShippingBand): string {
  const fee = band.feeCents !== null ? `frete ${shortBrl(band.feeCents)}` : "frete a confirmar no WhatsApp";
  const free =
    band.freeAboveCents !== null ? `grátis acima de ${shortBrl(band.freeAboveCents)}` : "";
  const eta = band.etaText ? ` · prazo: ${band.etaText}` : "";
  const region = band.regionText ? ` (${band.regionText})` : "";
  return `${bandRangeLabel(settings, band).replace(" da loja", "")}${region}: ${fee}${free ? `, ${free}` : ""}${eta}`;
}

// Tabelinha das faixas (caixa do CEP no topo e checkout).
export function ShippingBandsList({ settings, activeId }: { settings: Settings; activeId?: string | null }) {
  const bands = visibleShippingBands(settings);
  if (bands.length === 0) return null;
  const last = bands[bands.length - 1];
  return (
    <ul className="mt-2 flex flex-col gap-1 text-[12.5px] leading-snug">
      {bands.map((band) => (
        <li
          key={band.id}
          className={`rounded-lg px-2 py-1 ${band.id === activeId ? "bg-[#e7f6ee] font-bold text-[#0d6e3a]" : "text-[var(--dim)]"}`}
        >
          {shippingBandLine(settings, band)}
        </li>
      ))}
      <li className="px-2 py-1 text-[var(--dim)]">
        Acima de {formatKm(last.maxKm)}: frete combinado no WhatsApp
      </li>
    </ul>
  );
}

export function flavorOptions(p: Product): string[] {
  if (p.variants.length > 0) return p.variants.map((v) => v.label);
  return p.flavor
    .split(/[;•]/)
    .map((f) => f.trim())
    .filter(Boolean);
}

export function productImage(p: Product): string | null {
  return p.imageUrl ?? PRODUCT_IMAGES[p.sku] ?? null;
}

// Foto do sabor escolhido (carrinho/resumo): a da variação quando
// existe, senão a do produto (correção pedida pelo Fernando 17/12).
export function flavorImage(p: Product, flavor: string): string | null {
  return (flavor ? variantOf(p, flavor)?.imageUrl : null) ?? productImage(p);
}

// Esgotado: estoque controlado e zerado (no produto ou em todas as
// variações). Estoque null = sem controle, vende normal.
export function isOutOfStock(p: Product): boolean {
  if (p.variants.length > 0 && p.variants.every((v) => v.stock !== null)) {
    return p.variants.every((v) => (v.stock ?? 0) <= 0);
  }
  return p.stock !== null && p.stock <= 0;
}

export function flavorStock(p: Product, flavor: string): number | null {
  const variant = variantOf(p, flavor);
  return variant ? variant.stock : p.stock;
}

// Quem aparece na vitrine: ativo, classificado, com foto (regra do dono:
// sem foto, sem placeholder pro cliente) e fora de categoria oculta.
// Esgotado aparece, marcado, no fim da lista — só não vende.
function storefrontBlockReason(p: Product, settings: Settings): string | null {
  if (!p.active) return "produto oculto";
  if (p.needsCategory) return "sem categoria";
  if (!productImage(p)) return "sem foto";
  if (settings.hiddenCategories.includes(p.category)) return "categoria oculta";
  if (settings.hiddenCategories.includes(groupCategoryOf(p.category))) return "categoria oculta";
  if (settings.hiddenCategories.includes(mainCategoryOf(p.category)))
    return "categoria oculta";
  return null;
}

export function inStorefront(p: Product, settings: Settings): boolean {
  return storefrontBlockReason(p, settings) === null;
}

// Ajuda direta com a loja: quem travar em qualquer ponto cai no WhatsApp
// da Dr. Giga com a mensagem já começada.
export function whatsappUrl(whatsappNumber: string, message: string): string | null {
  const number = whatsappNumber.replace(/\D/g, "");
  if (!number) return null;
  return `https://wa.me/${number}?text=${encodeURIComponent(message)}`;
}

// Como o link do WhatsApp abre: SEMPRE fora do iframe, com
// target="_top". O wa.me manda X-Frame-Options: DENY, ou seja, ele
// se recusa a carregar dentro de iframe — e a vitrine roda dentro
// de um (link compartilhado, navegador interno do WhatsApp). Sem
// target, o toque em "Enviar pedido" tentava abrir o wa.me dentro
// do próprio iframe e travava numa tela bloqueada (relato de outro
// tester em 16/12/2026, na modalidade entrega). Com "_top", a
// navegação acontece na janela de cima: no celular cai direto no
// app do WhatsApp com a mensagem montada; fora de iframe (site
// oficial), "_top" é a própria aba, então o comportamento segue o
// normal. Vale pra TODOS os links de WhatsApp da loja — enviar
// pedido, ajuda, menu, rodapé e banners de parceria — porque todos
// passam por aqui.
export function whatsappLinkProps(): { rel: "noopener" } {
  return { rel: "noopener" };
}

export function helpUrl(whatsappNumber: string): string | null {
  return whatsappUrl(
    whatsappNumber,
    "Olá! Preciso de ajuda com meu pedido no catálogo da Dr. Giga.",
  );
}

// Janelas por cima da página (pedido, menu, combo) ganham uma entrada
// no histórico: o VOLTAR do celular fecha/volta a janela de cima em vez
// de mudar a página de trás ou sair do site (bug achado pelo Fernando
// 17/12). Um só ouvinte, registrado antes da rota da loja, decide.
type BackLayer = {
  id: number;
  onBack: () => boolean;
  closedByBack: boolean;
  pendingPush: boolean;
};
const pushLayerEntry = (layer: BackLayer) => {
  layer.pendingPush = false;
  window.history.pushState({ drgigaSheet: layer.id }, "", window.location.href);
};
export const sheetHistory = {
  stack: [] as BackLayer[],
  skip: 0,
  seq: 0,
  handled: null as Event | null,
  // Avisados quando a janela fechada termina de sair do histórico.
  onSettled: new Set<() => void>(),
};
if (typeof window !== "undefined") {
  window.addEventListener("popstate", (ev) => {
    if (sheetHistory.skip > 0) {
      sheetHistory.skip -= 1;
      sheetHistory.handled = ev;
      if (sheetHistory.skip === 0) {
        // Primeiro o endereço certo; a janela que abriu enquanto a outra
        // saía do histórico entra depois, copiando esse endereço.
        for (const avisar of sheetHistory.onSettled) avisar();
        for (const l of sheetHistory.stack) if (l.pendingPush) pushLayerEntry(l);
      }
      return;
    }
    const top = sheetHistory.stack[sheetHistory.stack.length - 1];
    if (!top) return;
    sheetHistory.handled = ev;
    if (top.onBack()) {
      window.history.pushState({ drgigaSheet: top.id }, "", window.location.href);
    } else {
      top.closedByBack = true;
    }
  });
}

// onBack: true = continua aberta (ex.: pedido desce uma etapa); false =
// a própria função já fechou a janela.
export function useBackLayer(onBack: () => boolean) {
  const ref = useRef(onBack);
  ref.current = onBack;
  useEffect(() => {
    const layer: BackLayer = {
      id: ++sheetHistory.seq,
      onBack: () => ref.current(),
      closedByBack: false,
      pendingPush: false,
    };
    sheetHistory.stack.push(layer);
    if (sheetHistory.skip > 0) layer.pendingPush = true;
    else pushLayerEntry(layer);
    return () => {
      sheetHistory.stack = sheetHistory.stack.filter((l) => l !== layer);
      const state = window.history.state as { drgigaSheet?: number } | null;
      // Só tira a entrada se ela ainda for a de cima (se a loja já foi
      // pra outra página por cima dela, fica como entrada comum).
      if (!layer.closedByBack && !layer.pendingPush && state?.drgigaSheet === layer.id) {
        // Fechou pelo X/toque fora: tira a entrada dela do histórico
        // sem a loja reagir (senão a página rolaria pro topo).
        sheetHistory.skip += 1;
        window.history.back();
      }
    };
  }, []);
}

// Fechar fácil, padrão de app moderno, pra todas as janelinhas:
// botão "Fechar" grande e contrastante fixo no topo, tocar fora (no
// fundo escurecido) fecha, arrastar a janelinha pra baixo pelo topo
// fecha, e Esc fecha no teclado. Fechar nunca apaga o pedido: o
// carrinho mora fora da janelinha.
export function useSheetDismiss(onClose: () => void) {
  const [offset, setOffset] = useState(0);
  const [dragging, setDragging] = useState(false);
  const startRef = useRef<{ y: number; time: number } | null>(null);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKey);
    const previousOverflow = document.documentElement.style.overflow;
    document.documentElement.style.overflow = "hidden";
    return () => {
      window.removeEventListener("keydown", onKey);
      document.documentElement.style.overflow = previousOverflow;
    };
  }, [onClose]);

  const dragHandlers = {
    onPointerDown: (e: ReactPointerEvent<HTMLElement>) => {
      // Botões e links do topo continuam clicáveis: arraste só começa
      // fora deles (na barrinha/handle e no fundo do cabeçalho).
      if ((e.target as HTMLElement).closest("button, a, input, select, textarea")) return;
      startRef.current = { y: e.clientY, time: Date.now() };
      setDragging(true);
      e.currentTarget.setPointerCapture(e.pointerId);
    },
    onPointerMove: (e: ReactPointerEvent<HTMLElement>) => {
      const start = startRef.current;
      if (!start) return;
      setOffset(Math.max(0, e.clientY - start.y));
    },
    onPointerUp: (e: ReactPointerEvent<HTMLElement>) => {
      const start = startRef.current;
      startRef.current = null;
      setDragging(false);
      setOffset(0);
      if (!start) return;
      const dy = e.clientY - start.y;
      const velocity = dy / Math.max(1, Date.now() - start.time);
      if (dy > 90 || (dy > 40 && velocity > 0.5)) onClose();
    },
    onPointerCancel: () => {
      startRef.current = null;
      setDragging(false);
      setOffset(0);
    },
  };

  const sheetStyle: CSSProperties = {
    transform: offset > 0 ? `translateY(${offset}px)` : undefined,
    transition: dragging ? "none" : "transform 0.2s ease-out",
  };
  return { dragHandlers, sheetStyle };
}

export function SheetShell({
  label,
  onClose,
  sheetStyle,
  children,
  wide = false,
  side = false,
}: {
  label: string;
  onClose: () => void;
  sheetStyle: CSSProperties;
  children: ReactNode;
  wide?: boolean;
  side?: boolean;
}) {
  // Aba lateral (carrinho, pedido do Fernando 17/12, igual Growth):
  // entra pela direita, altura toda; no celular ocupa a tela, no PC
  // fica estreita no carrinho e alarga nas etapas do checkout.
  if (side)
    return (
      <div
        className="fixed inset-0 z-[60] flex justify-end bg-black/55"
        role="dialog"
        aria-modal="true"
        aria-label={label}
        onClick={(e) => {
          if (e.target === e.currentTarget) onClose();
        }}
      >
        <div
          className={`drawer-in flex h-[100dvh] w-[calc(100%-40px)] flex-col rounded-l-[20px] bg-white pb-safe shadow-[-12px_0_32px_rgba(0,0,0,0.25)] transition-[max-width] duration-300 ease-[ease-out] sm:w-full sm:max-w-[480px] sm:rounded-l-[24px] ${
            wide ? "lg:max-w-[1080px] lg:overflow-hidden" : ""
          }`}
        >
          {children}
        </div>
      </div>
    );
  return (
    <div
      className="fixed inset-0 z-50 flex flex-col bg-black/55 sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-label={label}
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <button
        type="button"
        aria-label="Fechar tocando fora da janelinha"
        onClick={onClose}
        className="min-h-0 w-full flex-1 cursor-pointer appearance-none bg-transparent"
      />
      <div
        style={sheetStyle}
        className={`sheet-up mx-auto flex max-h-[94vh] w-full max-w-lg shrink-0 flex-col rounded-t-[28px] bg-white pb-safe sm:rounded-[28px] ${
          wide ? "lg:h-[90vh] lg:max-w-[1080px] lg:overflow-hidden" : ""
        }`}
      >
        {children}
      </div>
      <div
        aria-hidden="true"
        onClick={onClose}
        className="hidden min-h-0 w-full flex-1 cursor-pointer sm:block"
      />
    </div>
  );
}

// Seletor de quantidade compacto, padrão e-commerce (Max Titanium):
// caixinha retangular com borda fina, − e + neutros nas pontas e o
// número no meio, separadores finos entre as três partes. Na página
// do produto fica ao lado do botão COMPRAR (mesma altura dele e um
// tiquinho mais comprida, pra equilibrar a linha — o COMPRAR, que
// ocupa o resto, fica um tiquinho menos largo); no carrinho, uma
// versão um pouco mais baixa e mais estreita. Os alvos de toque têm
// 40–44px de largura e a altura toda da caixinha, fáceis de acertar.
export function QuantityStepper({
  qty,
  onChange,
  labelSuffix,
  minusDisabled = false,
  plusDisabled = false,
  tall = false,
}: {
  qty: number;
  onChange: (qty: number) => void;
  labelSuffix: string;
  minusDisabled?: boolean;
  plusDisabled?: boolean;
  tall?: boolean;
}) {
  return (
    <div
      className={`flex shrink-0 items-stretch overflow-hidden ${tall ? "rounded-lg" : "rounded-xl"} border border-[#cfc9c0] bg-white ${
        tall ? "h-[56px]" : "h-11"
      }`}
      role="group"
      aria-label={`Quantidade de ${labelSuffix}`}
    >
      <button
        type="button"
        disabled={minusDisabled}
        onClick={() => onChange(qty - 1)}
        aria-label={`Diminuir quantidade de ${labelSuffix}`}
        className={`flex ${tall ? "w-11" : "w-10"} items-center justify-center text-black active:bg-[var(--space-surface-alt)] disabled:opacity-30`}
      >
        <Minus size={18} strokeWidth={2.5} aria-hidden />
      </button>
      <span
        className={`flex ${tall ? "min-w-10" : "min-w-9"} items-center justify-center border-x border-[var(--border)] px-1 text-base font-extrabold tabular-nums leading-none`}
        aria-live="polite"
        aria-label={`Quantidade: ${qty}`}
      >
        {qty}
      </span>
      <button
        type="button"
        disabled={plusDisabled}
        onClick={() => onChange(Math.min(99, qty + 1))}
        aria-label={`Aumentar quantidade de ${labelSuffix}`}
        className={`flex ${tall ? "w-11" : "w-10"} items-center justify-center text-black active:bg-[var(--space-surface-alt)] disabled:opacity-30`}
      >
        <Plus size={18} strokeWidth={2.5} aria-hidden />
      </button>
    </div>
  );
}

// Endereço público que quem recebe abre (sem login do Claude).
const SHARE_LIST_BASE = "https://drgigasuplementos.com.br/";

function lfB64Encode(text: string): string {
  let bin = "";
  new TextEncoder().encode(text).forEach((b) => (bin += String.fromCharCode(b)));
  return btoa(bin).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}

// Cada item vira o SKU da variação (sabor) quando existe; senão o SKU
// do produto (ou #id) + @sabor. Quantidade depois do *.
function listItemCode(p: Product, flavor: string): string {
  const v = flavor ? variantOf(p, flavor) : undefined;
  if (v?.sku) return v.sku;
  const base = p.sku || `#${p.id}`;
  return flavor ? `${base}@${flavor}` : base;
}

function buildListLink(lines: { product: Product; line: CartLine }[], settings: Settings): string {
  const code = lfB64Encode(lines.map(({ product, line }) => `${listItemCode(product, line.flavor)}*${line.qty}`).join("|"));
  const base = (settings.publicStoreUrl.trim() || SHARE_LIST_BASE).replace(/\/*$/, "/");
  return `${base}#lista-${code}`;
}

export function buildListMessage(lines: { product: Product; line: CartLine }[], settings: Settings): string {
  const rows = lines.map(({ product, line }) => `• ${line.qty}x ${product.name}${line.flavor ? ` (${line.flavor})` : ""}`);
  return [
    "Olha a lista que montei na Dr. Giga Suplementos:",
    "",
    ...rows,
    "",
    "Toque no link que o carrinho já abre com tudo:",
    buildListLink(lines, settings),
  ].join("\n");
}
