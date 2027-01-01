// Para onde o cliente pode ir na vitrine: objetivos, seções, endereços e a ordem das listas. Usado pelo menu, pela página
// inicial e pelas páginas de lista.
import { Dumbbell, Flame, HeartPulse, Zap, type LucideIcon } from "lucide-react";
import { type Category, isOutOfStock, type MainCategoryKey, type Product, type Settings } from "./comum";
import { PATH_ROUTES } from "./cartao";

// Logo oficial em alta definição enviada pelo Fernando (15/12/2026),
// fundo preto removido: PNG transparente recortado no desenho, pra
// assentar direto no cabeçalho preto (cópia em
// ~/workspace/dr-giga/logo-dr-giga-transparente.png).
export const logoDrGiga = "c/358.webp";

// Arte final dos quatro blocos por objetivo que o Fernando fez e
// mandou no chat numa imagem só 2x2 (15/12/2026, noite): pessoas em
// fundo preto/vermelho, nome do objetivo já escrito na arte com
// tracinho vermelho embaixo. Recortada quadrado a quadrado
// (476x600 cada, sem corte nem distorção) — por isso o bloco da
// home não põe mais nome nem véu por cima. Nome de arquivo novo
// (-arte) de propósito, como nos banners: nada de reaproveitar o
// nome da arte velha.
const imgGoalMassa = "c/381.webp";
const imgGoalEmagrecimento = "c/382.webp";
const imgGoalEnergia = "c/383.webp";
const imgGoalQualidade = "c/384.webp";

// Ofertas (decisão do Fernando, 15/12/2026): oferta de verdade é
// desconto real ACIMA de 15% do preço normal pro promocional —
// critério automático, sem marcação manual (o antigo campo onOffer
// virou só espelho derivado no servidor e não manda mais em nada).
// A conta é a razão exata, não o percentual arredondado do selo:
// 15,4% entra (selo -15%), 15,0% cravado não entra.
const OFFER_MIN_DISCOUNT_RATIO = 0.15;

export function productDiscountRatio(p: Product): number {
  if (p.priceCents <= 0 || p.promoPriceCents === null) return 0;
  return Math.max(0, (p.priceCents - p.promoPriceCents) / p.priceCents);
}

export function isOfferProduct(p: Product): boolean {
  return productDiscountRatio(p) > OFFER_MIN_DISCOUNT_RATIO;
}

export function routeHash(): string {
  const h = window.location.hash;
  if (!PATH_ROUTES || /^#(produto-|categoria-|marca-|marcas$|mais-vendidos$|ofertas$|favoritos$|avaliar$|inicio$)/.test(h)) return h;
  const path = window.location.pathname.replace(/\/+$/, "");
  let m = /^\/produto\/(.+)$/.exec(path);
  if (m) return `#produto-${m[1]}`;
  m = /^\/categoria\/(.+)$/.exec(path);
  if (m) return `#categoria-${m[1]}`;
  m = /^\/marca\/(.+)$/.exec(path);
  if (m) return `#marca-${m[1]}`;
  m = /^\/(mais-vendidos|ofertas|favoritos|marcas|avaliar)$/.exec(path);
  if (m) return `#${m[1]}`;
  return h;
}
export function routeUrl(hash: string): string {
  if (!PATH_ROUTES) return hash;
  // o "c" é o link pessoal de avaliar o pedido: não acompanha o cliente para o resto da loja
  const q = hash === "#avaliar" ? window.location.search : window.location.search.replace(/([?&])c=[^&]*&?/, "$1").replace(/[?&]$/, "");
  if (hash === "#inicio") return `/${q}`;
  let m = /^#produto-(.+)$/.exec(hash);
  if (m) return `/produto/${m[1]}/${q}`;
  m = /^#categoria-(.+)$/.exec(hash);
  if (m) return `/categoria/${m[1]}/${q}`;
  m = /^#marca-(.+)$/.exec(hash);
  if (m) return `/marca/${m[1]}/${q}`;
  m = /^#(mais-vendidos|ofertas|favoritos|marcas|avaliar)$/.exec(hash);
  if (m) return `/${m[1]}/${q}`;
  return hash;
}

// Páginas de seção da home ("Ver todos"): endereço próprio e
// estável, no mesmo padrão do produto e da categoria.
// Marcas (24/12/2026): "marcas" = todas; "marca-<nome>" = os produtos de uma.
export type SectionRoute = "mais-vendidos" | "ofertas" | "favoritos" | "marcas" | "avaliar" | `marca-${string}`;

/* ------------------------- Objetivos (quadradinhos) ------------------------ */

// Blocos por objetivo da página inicial, no padrão das grandes lojas
// (referência do Fernando: grade 2x2 com foto em fundo cinza e nome
// branco maiúsculo sobre a foto): quem não sabe o nome do suplemento
// procura pelo objetivo. Cada objetivo reúne produtos de várias
// categorias sem
// duplicar cadastro (o produto continua morando na categoria dele).
// A associação automática é pelas subcategorias abaixo, na ordem de
// prioridade da lista; o dono ajusta na mão no Gerenciar > Objetivos
// (incluir/excluir produto, mostrar/ocultar quadradinho) e o ajuste
// fica guardado nas settings, sobrevivendo às reimportações da Olist.
// Textos sem promessa de resultado: o objetivo é prateleira, não garantia.
export type GoalKey =
  | "massa-muscular"
  | "emagrecimento"
  | "energia"
  | "qualidade-de-vida";

export type GoalDef = {
  key: GoalKey;
  label: string;
  description: string;
  icon: LucideIcon;
  categories: Category[];
  image: string;
  iconClass: string;
};

// Quatro objetivos (15/12/2026, referência do Fernando): Ganho de
// Massa (chamado Massa Muscular até a arte nova da noite de
// 15/12/2026 — a chave interna continua "massa-muscular" pra
// curadoria e destinos de banner salvos não quebrarem) reúne o que
// era Ganhar massa + Força e performance, Emagrecimento o que era
// Perder peso, Energia o que era Energia e foco e Qualidade de
// Vida o que era Saúde e bem-estar. A curadoria manual guardada
// nas chaves antigas é migrada no servidor.
export const GOALS: GoalDef[] = [
  {
    key: "massa-muscular",
    label: "Ganho de Massa",
    description:
      "Hipercalóricos, wheys, blends, creatina e aminoácidos reunidos pra você comparar.",
    icon: Dumbbell,
    categories: [
      "proteinas-hipercalorico",
      "proteinas-whey",
      "proteinas-concentrado",
      "proteinas-3w",
      "proteinas-blends",
      "amino-creatina",
      "amino-aminoacidos",
      "amino-arginina",
      "energia-pre-treino",
    ],
    image: imgGoalMassa,
    iconClass: "bg-black text-white",
  },
  {
    key: "emagrecimento",
    label: "Emagrecimento",
    description:
      "Termogênicos, cafeína, diuréticos e proteínas isoladas ou zero lactose em um só lugar.",
    icon: Flame,
    categories: [
      "peso-termogenico",
      "peso-cafeina",
      "peso-diuretico",
      "peso-picolinato-cromo",
      "proteinas-isolado-hidrolisado",
      "proteinas-carne",
      "proteinas-zero-lactose",
    ],
    image: imgGoalEmagrecimento,
    iconClass: "bg-[var(--accent)] text-white",
  },
  {
    key: "energia",
    label: "Energia",
    description: "Pré-treinos, energéticos, cafeína, gel de carboidrato e palatinose reunidos.",
    icon: Zap,
    categories: [
      "energia-pre-treino",
      "energia-energetico",
      "peso-cafeina",
      "energia-gel-carboidrato",
      "energia-palatinose",
    ],
    image: imgGoalEnergia,
    iconClass: "bg-[#fde8ec] text-[var(--accent)]",
  },
  {
    key: "qualidade-de-vida",
    label: "Qualidade de Vida",
    description: "Vitaminas, ômega 3, magnésio, sono e outros cuidados do dia a dia.",
    icon: HeartPulse,
    categories: [
      "saude-vitaminas",
      "saude-multivitaminico",
      "saude-omega-3",
      "saude-magnesio",
      "saude-sono",
      "saude-probioticos",
      "saude-coenzima-q10",
      "saude-nac",
      "saude-antioxidantes",
    ],
    image: imgGoalQualidade,
    iconClass: "bg-[#e3f4ea] text-[#128c4b]",
  },
];

type GoalOverrideState = "auto" | "include" | "exclude";

function goalOverrideState(
  p: Product,
  goal: GoalKey,
  settings: Settings,
): GoalOverrideState {
  if (settings.goalCuration.includes[goal].includes(p.id)) return "include";
  if (settings.goalCuration.excludes[goal].includes(p.id)) return "exclude";
  return "auto";
}

function autoInGoal(p: Product, goal: GoalDef): boolean {
  if (goal.categories.includes(p.category)) return true;
  // Beta-alanina entra em Ganho de Massa pelo nome, mesmo se um dia
  // ela estiver classificada fora de Aminoácidos.
  if (goal.key === "massa-muscular") {
    const name = p.name
      .normalize("NFD")
      .replace(/[\u0300-\u036f]/g, "")
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, " ");
    if (name.includes("beta alanina")) return true;
  }
  return false;
}

// Quem está no objetivo: ajuste manual manda; sem ajuste, vale a
// associação automática pela categoria. (Aparecer na vitrine é outra
// regra — inStorefront — e continua valendo por cima: sem foto, sem
// categoria, oculto ou categoria oculta fica fora mesmo incluído na mão.)
export function inGoal(p: Product, goal: GoalDef, settings: Settings): boolean {
  const override = goalOverrideState(p, goal.key, settings);
  if (override === "include") return true;
  if (override === "exclude") return false;
  return autoInGoal(p, goal);
}

// Ordem dentro do objetivo: esgotado por último; produto incluído na
// mão pelo dono na frente; depois a prioridade das subcategorias do
// objetivo, mais vendidos e ofertas.
export function sortGoalProducts(
  products: Product[],
  goal: GoalDef,
  settings: Settings,
): Product[] {
  const priority = (p: Product) => {
    const index = goal.categories.indexOf(p.category);
    return index === -1 ? goal.categories.length : index;
  };
  return [...products].sort(
    (a, b) =>
      Number(isOutOfStock(a)) - Number(isOutOfStock(b)) ||
      Number(goalOverrideState(b, goal.key, settings) === "include") -
        Number(goalOverrideState(a, goal.key, settings) === "include") ||
      priority(a) - priority(b) ||
      Number(b.bestSeller) - Number(a.bestSeller) ||
      Number(isOfferProduct(b)) - Number(isOfferProduct(a)) ||
      a.name.localeCompare(b.name, "pt-BR"),
  );
}

// Ícone do WhatsApp (desenho simples próprio: balão com telefone).
export function WhatsAppGlyph({ className = "" }: { className?: string }) {
  return (
    <svg viewBox="0 0 32 32" className={className} aria-hidden fill="currentColor">
      <path d="M16 3C8.8 3 3 8.7 3 15.8c0 2.5.7 4.9 2 7L3 29l6.4-2c2 1.1 4.3 1.7 6.6 1.7 7.2 0 13-5.7 13-12.8S23.2 3 16 3Zm0 23.4c-2.1 0-4.1-.6-5.8-1.7l-.4-.3-3.8 1.2 1.2-3.7-.3-.4a10.4 10.4 0 0 1-1.7-5.7C5.2 10 10 5.3 16 5.3S26.8 10 26.8 15.8 22 26.4 16 26.4Z" />
      <path d="M21.9 18.6c-.3-.2-1.9-.9-2.2-1-.3-.1-.5-.2-.7.2l-1 1.2c-.2.2-.4.2-.7.1-.3-.2-1.4-.5-2.6-1.6-1-.9-1.6-1.9-1.8-2.2-.2-.3 0-.5.1-.7l.5-.6c.2-.2.2-.4.3-.6.1-.2 0-.4 0-.6l-1-2.4c-.3-.6-.5-.5-.7-.5h-.6c-.2 0-.6.1-.9.4-.3.3-1.2 1.1-1.2 2.8s1.2 3.2 1.4 3.5c.2.2 2.4 3.6 5.8 5 .8.4 1.4.6 1.9.7.8.3 1.6.2 2.2.1.7-.1 1.9-.8 2.2-1.5.3-.7.3-1.4.2-1.5-.1-.2-.3-.3-.6-.4Z" />
    </svg>
  );
}

/* --------------------- Menu lateral de categorias --------------------- */

// Pedido de navegação da gaveta pra vitrine: o botão sanduíche e a
// gaveta moram no App (topo), mas quem guarda aba/subcategoria/
// objetivo é a CatalogView — o pedido viaja por prop com um número
// de sequência pra cada toque valer uma vez só.
export type MenuNavRequest = {
  seq: number;
  kind:
    | "inicio"
    | "categoria"
    | "subcategoria"
    | "objetivo"
    | "ofertas"
    | "mais-vendidos"
    | "favoritos"
    | "marca";
  brandSlug?: string;
  mainKey?: MainCategoryKey;
  subcategory?: Category;
  goalKey?: GoalKey;
};

// Onde o cliente está na vitrine, espelhado pra gaveta destacar o
// item atual (a CatalogView avisa a cada troca).
export type CatalogNavState = {
  tab: Tab;
  subcategory: SubcategoryFilter;
  goalKey: GoalKey | null;
};

/* ---------------- Barra de navegação do rodapé ---------------- */

// Barra fina fixa embaixo no celular, no padrão dos aplicativos de
// loja (referência do Fernando: rodapé da Growth): Início, Whey,
// Ofertas, Categorias e Objetivos, ícone + nome, item da página
// atual em vermelho (Whey na página de Whey Protein). O Menu saiu
// da barra — o sanduíche do cabeçalho já abre a mesma gaveta, como
// na Growth, que deixa o sanduíche nos dois lugares e o Whey
// sozinho na barra por ser o carro-chefe. Só aparece com o
// carrinho vazio — com item no
// carrinho, quem mora no rodapé é a barra do pedido (uma de cada
// vez, regra combinada com o Fernando). No desktop ela some: o
// cabeçalho, as bolinhas e a gaveta já dão os mesmos caminhos.
export type BottomNavKey = "inicio" | "whey" | "ofertas" | "categorias" | "objetivos";

/* ------------------ Banners de parceria (final da home) ------------------ */

// Dois banners grandes no final da home, na proposta do print da
// Growth que o Fernando mandou (15/12/2026 — "Quero ser Team
// Growth" / "Nutricionista online"): foto de pessoa à direita,
// texto à esquerda, fundo escuro na identidade preto/vermelho da
// Dr. Giga, sem as pessoas da Growth. Clicáveis: abrem o WhatsApp
// da loja com a mensagem pronta de interesse. Textos editáveis no
// Gerenciar > Loja; sem número de WhatsApp configurado, a seção
// não aparece (banner nunca é toque morto).
// Recriados do zero em 17/12/2026 a pedido do Fernando (proposta B,
// símbolo 1, formato comprido): sem fotos de pessoas. Nutricionista
// em fundo creme com medalhão vermelho e maçã com batimento; time
// GIGA em preto com medalhão vermelho e halter. Ícones menores
// flutuando em cartõezinhos. Marca d'água vazada NUTRI/GIGA no fundo.
// Um embaixo do outro em todas as telas (largura toda no PC).
// Textos, mensagens e link do WhatsApp continuam vindo da config.
export function NutriAppleIcon({ className }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 100 100"
      fill="none"
      stroke="currentColor"
      strokeWidth={5}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden
      className={className}
    >
      <path d="M50 30C40 22 20 24 18 46C16 66 30 88 42 88C46 88 47 86 50 86C53 86 54 88 58 88C70 88 84 66 82 46C80 24 60 22 50 30Z" />
      <path d="M50 30C50 23 52 17 56 12" />
      <path d="M55 21C60 11 72 10 77 14C71 22 61 25 55 21Z" fill="currentColor" />
      <path d="M27 60H38L44 47L52 71L58 55H73" />
    </svg>
  );
}

/* ------------------------------- Catálogo ------------------------------- */

export type Tab = "geral" | MainCategoryKey;
export type SubcategoryFilter = "todas" | Category;

export type CategorySort = "padrao" | "menor-preco" | "maior-preco" | "desconto" | "az";

// Ordena a lista da categoria; esgotado sempre por último.
export function sortCategoryProducts(list: Product[], mode: CategorySort): Product[] {
  const price = (p: Product) =>
    p.promoPriceCents !== null && p.promoPriceCents < p.priceCents
      ? p.promoPriceCents
      : p.priceCents;
  const discount = (p: Product) =>
    p.promoPriceCents !== null && p.promoPriceCents < p.priceCents
      ? 1 - p.promoPriceCents / p.priceCents
      : 0;
  const by: (a: Product, b: Product) => number =
    mode === "menor-preco"
      ? (a, b) => price(a) - price(b)
      : mode === "maior-preco"
        ? (a, b) => price(b) - price(a)
        : mode === "desconto"
          ? (a, b) => discount(b) - discount(a)
          : (a, b) => a.name.localeCompare(b.name, "pt-BR");
  return [...list].sort(
    (a, b) => Number(isOutOfStock(a)) - Number(isOutOfStock(b)) || by(a, b),
  );
}
