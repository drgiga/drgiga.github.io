// A vitrine: página inicial, categorias, objetivos, busca, ofertas e favoritos. Escolhe quais seções mostrar e em que ordem.
import { Fragment, useEffect, useMemo, useRef, useState } from "react";
import {
  ArrowRight, Check, ChevronLeft, Clock, CreditCard, Heart, MessageCircle, Package, Plus, ShoppingCart, Store, TicketPercent, Trophy, Truck, Wallet,
  SlidersHorizontal,
} from "lucide-react";
import { BannerClube, useConviteClube } from "./Clube";
import { AllBrandsPage, BrandPage, BrandsCarousel, storefrontBrands } from "./Marcas";
import { effectivePrice, formatKm, visibleShippingBands } from "./contas";
import { type SearchOutcome } from "./search";
import { setPreselect } from "./shim/novidades";
import {
  brl, type CartLine, type Category, categoryKeysOf, type DeviceOrder, flavorOptions, flavorStock, freeShippingAreaLabel, groupCategoryOf, helpUrl, inStorefront, inSubcategory, isOutOfStock,
  type MainCategoryKey, mainCategoryOf, type Product, productImage, readDeviceOrders, type Settings, sheetHistory, subcategoryOf, TAXONOMY, whatsappLinkProps,
} from "./comum";
import { PATH_ROUTES, ProductCard, productSlug } from "./cartao";
import { ProductPage } from "./Produto";
import { type PedidoAtual } from "./CompreJunto";
import {
  BestSellersCarousel, type CampaignBanner, CampaignCarousel, CATEGORY_CARD_TINTS, CategoryCarousel, CategoryShowcase, type CategoryShowcaseBanner,
  type CategoryTile, ForYouSection, LaunchesCarousel, TrustStrip,
} from "./Inicio";
import {
  type CatalogNavState, type CategorySort, type GoalDef, type GoalKey, GOALS, inGoal, isOfferProduct, type MenuNavRequest, productDiscountRatio,
  routeUrl, type SectionRoute, sortCategoryProducts, sortGoalProducts, type SubcategoryFilter, type Tab,
} from "./navegacao";
import {
  FilterBar, FilterSheet, lfApply, type LfState,
} from "./Filtros";
import {
  CombosSection,
  useTemCombos,
} from "./Combos";
import {
  PartnerBanners,
} from "./Parceria";

// Arte final dos quatro banners de categoria que o Fernando fez
// no GPT e mandou no chat numa imagem só (15/12/2026), recortada
// banner a banner sem corte nem distorção: Proteínas e Creatinas
// em fundo claro, Pré-treinos e Vitaminas em fundo preto, três
// produtos por banner, identidade branco/preto/vermelho da loja.
const imgCatProteinas = "c/371.webp";
const imgCatPreTreinos = "c/372.webp";
const imgCatCreatinas = "c/373.webp";
const imgCatVitaminas = "c/374.webp";

// Mais vendidos em carrossel horizontal (pedido do Fernando em
// 15/12/2026, padrão Growth/Max Titanium): uma faixa só na home,
// logo antes dos banners de categoria, sem empurrar objetivos e o
// resto do catálogo pra baixo. No celular o cliente arrasta pro
// lado (o próximo card espiando na borda chama o dedo); no
// computador, setinhas dos lados da seção. Cards são os mesmos da
// vitrine — foto, selo de desconto real, Pix em destaque e COMPRAR
// verde — só ganham largura fixa de prateleira.
// Banners de marca no meio do "Continue explorando" da home (por SKU).
const MID_BANNER_AFTER = 4;
// Convite do clube: sempre com produto antes e depois, nunca encostado em outro banner (Fernando, 28/12).
const CLUBE_AFTER = MID_BANNER_AFTER + 4;

const CATEGORY_SHOWCASE_BANNERS: CategoryShowcaseBanner[] = [
  { key: "proteinas", label: "Proteínas", image: imgCatProteinas },
  {
    key: "pre-treino-energia",
    label: "Pré-treino e Energia",
    image: imgCatPreTreinos,
  },
  {
    key: "creatina-aminoacidos",
    label: "Creatinas",
    image: imgCatCreatinas,
    subcategory: "amino-creatina",
  },
  { key: "vitaminas-saude", label: "Vitaminas e Saúde", image: imgCatVitaminas },
];

export function CatalogView({
  products,
  settings,
  search,
  searchOutcome,
  onSearchChange,
  onClearSearch,
  productPage,
  pedido,
  productNotFound,
  onOpenProduct,
  onBackFromProduct,
  cart,
  favorites,
  onToggleFavorite,
  onAdd,
  onOpenCart,
  menuNavRequest,
  initialCategory,
  sectionPage,
  onOpenSection,
  onBackFromSection,
  onNavStateChange,
}: {
  products: Product[];
  settings: Settings;
  search: string;
  searchOutcome: SearchOutcome<Product & { categoryLabel: string }> | null;
  onSearchChange: (value: string) => void;
  onClearSearch: () => void;
  // Página própria do produto (rota no App): quando aberta, ela toma
  // o lugar da vitrine sem desmontar esta vista — aba, subcategoria,
  // objetivo e busca ficam guardados pra volta.
  productPage: Product | null;
  pedido: PedidoAtual;
  productNotFound: boolean;
  onOpenProduct: (product: Product) => void;
  onBackFromProduct: () => void;
  cart: CartLine[];
  favorites: ReadonlySet<number>;
  onToggleFavorite: (product: Product) => void;
  onAdd: (product: Product, flavor: string, qty: number) => void;
  onOpenCart: () => void;
  menuNavRequest: MenuNavRequest | null;
  // Categoria do link compartilhado com que a loja abriu
  // (#/categoria/<chave>): a vitrine nasce nela.
  initialCategory: { mainKey: MainCategoryKey; subcategory?: Category } | null;
  // Página da seção inteira ("Ver todos" de Ofertas/Mais vendidos,
  // rota no App): toma o lugar da home sem desmontar esta vista —
  // aba, busca e carrinho ficam guardados pra volta.
  sectionPage: SectionRoute | null;
  onOpenSection: (section: SectionRoute) => void;
  onBackFromSection: () => void;
  onNavStateChange: (nav: CatalogNavState) => void;
}) {
  // Entrada no Geral, na estrutura adaptada das grandes lojas:
  // carrossel de banners de campanha, faixa de benefícios, categorias
  // em carrossel de bolinhas (com o atalho Ofertas em vermelho),
  // Os 20 mais vendidos (se o dono marcou algum), banners de
  // categoria logo abaixo deles, Especial Lançamentos, blocos por
  // objetivo e uma prateleira curta em "Continue
  // explorando" — topo respirado, sem agrupar tudo em cima e sem
  // home gigante. Ofertas não é seção da home (15/12/2026): vive na
  // página própria, só com desconto real acima de 15%. Tocar num
  // objetivo abre a lista dele (produtos de
  // várias categorias); a logo continua voltando ao início porque
  // remonta esta vitrine (homeKey no App).
  const [tab, setTab] = useState<Tab>(initialCategory?.mainKey ?? "geral");
  // Zero lactose é característica, não tipo (Fernando, 24/12/2026): o
  // endereço e os atalhos dela abrem a categoria inteira com o filtro
  // ligado. Trocar de tipo pelos botões mantém o filtro; chegar por
  // menu, banner ou link começa sem ele.
  const markOf = (value?: SubcategoryFilter): Category | "" =>
    value && value !== "todas" && subcategoryOf(value)?.mark ? value : "";
  const [mark, setMark] = useState<Category | "">(markOf(initialCategory?.subcategory));
  const [subcategory, pickSubcategory] = useState<SubcategoryFilter>(
    mark ? "todas" : (initialCategory?.subcategory ?? "todas"),
  );
  const setSubcategory = (value: SubcategoryFilter) => {
    const nextMark = markOf(value);
    setMark(nextMark);
    pickSubcategory(nextMark ? "todas" : value);
  };
  // O que vai pro endereço e pro menu.
  const currentSub: SubcategoryFilter = subcategory === "todas" && mark ? mark : subcategory;
  const [goalKey, setGoalKey] = useState<GoalKey | null>(null);
  // Favoritos vêm do App (guardados no aparelho, sem login).
  const active = products.filter((p) => inStorefront(p, settings));
  const term = search.trim().toLowerCase();
  // Resultados só a partir de 2 letras (Fernando, 18/12: com 1 letra a
  // tela pulava pra "Não achou" e voltava).
  const searching = term.length >= 2;

  const visibleGoals = GOALS.filter(
    (goal) => !settings.goalCuration.hiddenGoals.includes(goal.key),
  );
  const currentGoal =
    !searching && goalKey
      ? (visibleGoals.find((goal) => goal.key === goalKey) ?? null)
      : null;
  const goalCount = (goal: GoalDef) =>
    active.filter((p) => inGoal(p, goal, settings)).length;
  const isHome = !searching && !currentGoal && tab === "geral";

  // Trocar de objetivo/categoria sobe pro topo da vitrine, como nos
  // sites normais — quem rola é o contêiner raiz do app, não a janela.
  const scrollToTop = () => {
    const scroller =
      document.querySelector<HTMLElement>("[data-generated-space-root]") ??
      document.scrollingElement;
    if (!scroller) return;
    const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    scroller.scrollTo({ top: 0, behavior: reduceMotion ? "auto" : "smooth" });
  };

  // Atalho direto pra uma categoria/subcategoria (Whey da barra do
  // rodapé, item da gaveta, banner de categoria): salto instantâneo
  // pros filtros/título e produtos, sem rolar pela home nem parar
  // nas bolinhas do topo — quem tocou no atalho quer ver produto
  // (Fernando, 15/12/2026: o Whey da barra ainda "linkava pra
  // bolinha"). Dois quadros: a página da categoria precisa
  // renderizar depois da troca de aba antes do salto; o timer é
  // reserva pra quando o quadro de animação atrasa.
  const jumpToCategoryStart = () => {
    // Salto único (Fernando, 18/12: a tela "tremia"): calcula onde os
    // filtros vão ficar já com o cabeçalho encolhido (letreiro e
    // atalhos somem ao descer) e rola uma vez só pra lá.
    const apply = () => {
      const target =
        document.getElementById("ancora-categoria") ??
        document.getElementById("titulo-categoria");
      if (!target) return;
      const header = document.querySelector<HTMLElement>("header");
      let headerH = header ? header.offsetHeight : 0;
      const next = target.nextElementSibling as HTMLElement | null;
      const gap = target.id === "ancora-categoria" && next ? parseFloat(getComputedStyle(next).marginTop) || 0 : 0;
      const absTop = target.getBoundingClientRect().top + window.scrollY + gap;
      if (absTop - headerH > 24) {
        document.querySelectorAll<HTMLElement>("[data-encolhe]").forEach((el) => {
          headerH -= el.offsetHeight;
        });
      }
      const y = Math.max(0, Math.round(absTop - headerH));
      if (Math.abs(window.scrollY - y) > 2) window.scrollTo({ top: y, behavior: "auto" });
    };
    // Esconde os produtos enquanto troca e salta (Fernando, 18/12: o
    // cliente via a home/categoria passando antes de parar). Some por
    // ~1 décimo de segundo e reaparece já no lugar, como página nova.
    const root = document.documentElement;
    root.classList.add("drgiga-salto");
    const reveal = () => root.classList.remove("drgiga-salto");
    requestAnimationFrame(() => requestAnimationFrame(apply));
    window.setTimeout(() => {
      apply();
      requestAnimationFrame(() => requestAnimationFrame(reveal));
    }, 90);
    window.setTimeout(reveal, 600);
  };

  // Link de categoria compartilhado (Fernando, 18/12): quem abre cai
  // direto nos produtos da categoria, não no topo com as caixinhas.
  // Espera a lista existir (produtos ainda carregando) e salta uma vez.
  const sharedCategoryJumpRef = useRef(Boolean(initialCategory));
  useEffect(() => {
    if (!sharedCategoryJumpRef.current || active.length === 0) return;
    sharedCategoryJumpRef.current = false;
    jumpToCategoryStart();
    // Só na abertura pelo link.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [active.length]);

  const openGoal = (goal: GoalDef) => {
    setGoalKey(goal.key);
    setTab("geral");
    setSubcategory("todas");
    if (term) onClearSearch();
    scrollToTop();
  };

  const closeGoal = () => {
    setGoalKey(null);
    setTab("geral");
    setSubcategory("todas");
    scrollToTop();
  };

  // Mais vendidos: só quem o dono marcou (Gerenciar > Produtos ou
  // pedindo ao Muse), já dentro das regras da vitrine — sem foto, sem
  // categoria, oculto ou categoria oculta fica fora mesmo marcado.
  // Esgotado vai pro fim, marcado, como no resto da loja. Sem nenhum
  // marcado, a seção simplesmente não existe pro cliente.
  const bestSellers = active
    .filter((p) => p.bestSeller)
    .sort(
      (a, b) =>
        Number(isOutOfStock(a)) - Number(isOutOfStock(b)) ||
        Number(isOfferProduct(b)) - Number(isOfferProduct(a)) ||
        a.name.localeCompare(b.name, "pt-BR"),
    )
    .slice(0, 20);

  // Especial Lançamentos: só quem o dono marcou (Gerenciar >
  // Produtos), dentro das regras da vitrine. Esgotado vai pro fim;
  // entre os demais, cadastro mais recente primeiro. Sem nenhum
  // marcado, a seção não existe pro cliente.
  const launches = active
    .filter((p) => p.newLaunch)
    .sort(
      (a, b) =>
        Number(isOutOfStock(a)) - Number(isOutOfStock(b)) || b.id - a.id,
    );

  // Ofertas: critério automático (desconto real acima de 15%), do
  // maior desconto pro menor — é a grade da página #/ofertas, aberta
  // pelo atalho da gaveta, pela bolinha do topo e por banner com
  // destino "ofertas". Sem marcação manual: o preço manda.
  const offersProducts = active
    .filter(isOfferProduct)
    .sort(
      (a, b) =>
        // Esgotado no fim (auditoria 17/12/2026): a primeira oferta
        // sempre dá pra comprar.
        Number(isOutOfStock(a)) - Number(isOutOfStock(b)) ||
        productDiscountRatio(b) - productDiscountRatio(a) ||
        a.name.localeCompare(b.name, "pt-BR"),
    );

  // Destino de cada banner de campanha: ofertas abre a página de
  // Ofertas, categoria abre a aba (ou subcategoria), objetivos rola
  // até os blocos por objetivo, objetivo abre a lista dele e
  // produto abre a página dele. Destino que deixou de valer
  // (produto fora da vitrine, objetivo/categoria ocultos) cai nas
  // ofertas — o banner nunca é um toque morto.
  const openOffers = () => {
    if (term) onClearSearch();
    onOpenSection("ofertas");
  };
  const openCampaign = (banner: CampaignBanner) => {
    if (banner.destinationType === "categoria") {
      const value = banner.destinationValue;
      const main = TAXONOMY.find((m) => m.key === value);
      if (main && !settings.hiddenCategories.includes(main.key)) {
        setGoalKey(null);
        setTab(main.key);
        setSubcategory("todas");
        scrollToTop();
        return;
      }
      const owner = TAXONOMY.find((m) =>
        m.subcategories.some((sub) => sub.key === value),
      );
      if (
        owner &&
        !settings.hiddenCategories.includes(owner.key) &&
        !settings.hiddenCategories.includes(value)
      ) {
        setGoalKey(null);
        setTab(owner.key);
        setSubcategory(value as Category);
        scrollToTop();
        return;
      }
    } else if (banner.destinationType === "objetivos") {
      if (visibleGoals.length > 0) {
        setGoalKey(null);
        setTab("geral");
        setSubcategory("todas");
        requestAnimationFrame(() => {
          document
            .getElementById("objetivos")
            ?.scrollIntoView({ behavior: "smooth", block: "start" });
        });
        return;
      }
    } else if (banner.destinationType === "objetivo") {
      const goal = visibleGoals.find((g) => g.key === banner.destinationValue);
      if (goal) {
        openGoal(goal);
        return;
      }
    } else if (banner.destinationType === "produto") {
      const product = active.find((p) => p.id === Number(banner.destinationValue));
      if (product) {
        // Banner abre direto a página do produto (sabor, quantidade,
        // comprar), com voltar pra home. Sabor escolhido no painel já
        // vem marcado, se ainda tiver estoque.
        const flavor = banner.destinationFlavor;
        if (flavor && flavorOptions(product).includes(flavor) && flavorStock(product, flavor) !== 0)
          setPreselect(product.id, flavor);
        onOpenProduct(product);
        return;
      }
      // Produto fora da vitrine: banner da Byopure cai na categoria
      // Proteínas > Whey Protein e o da Protein Crush em Proteínas
      // > Blends, nunca num beco sem saída.
      if (banner.imageArt === "byopure-whey" || banner.imageArt === "byopure-salgado") {
        setGoalKey(null);
        setTab("proteinas");
        setSubcategory("proteinas-whey");
        scrollToTop();
        return;
      }
      if (banner.imageArt === "protein-crush") {
        setGoalKey(null);
        setTab("proteinas");
        setSubcategory("proteinas-blends");
        scrollToTop();
        return;
      }
    }
    openOffers();
  };

  // Menu lateral: espelha onde o cliente está pra gaveta destacar o
  // item atual e aplica o pedido de navegação vindo dela (cada seq
  // vale uma vez). Categoria/subcategoria saltam direto pros
  // filtros/produtos (sem parar nas bolinhas do topo — vale pro
  // Whey da barra do rodapé, que usa este mesmo caminho), objetivo
  // sobe pro topo, Ofertas abre a página própria e mais vendidos
  // volta pra home e rola até a seção. Busca ativa é limpa pra
  // navegação valer; carrinho não é tocado.
  useEffect(() => {
    onNavStateChange({ tab, subcategory: currentSub, goalKey });
  }, [tab, currentSub, goalKey, onNavStateChange]);

  // Barra de endereço acompanha a categoria aberta (Fernando, 24/12:
  // ao compartilhar pela barra do navegador ia só a página inicial).
  // Troca o endereço sem criar entrada nova no histórico, pra o voltar
  // continuar igual. Produto e seção têm rota própria e mandam no
  // endereço; busca e objetivo não têm, ficam no endereço do início.
  // Endereço com # que não é rota da vitrine (link de lista, retorno de
  // pagamento) fica como veio: quem lê esse # o tira depois.
  // Categoria escolhida pelo menu: o menu ainda pode estar saindo do
  // histórico, e o endereço gravado iria embora com ele. Por isso grava
  // de novo quando ele termina de sair.
  useEffect(() => {
    if (productPage || productNotFound || sectionPage) return;
    const gravarEndereco = () => {
      const h = window.location.hash;
      if (h && !/^#(inicio$|categoria-)/.test(h)) return;
      const key =
        !searching && !currentGoal && tab !== "geral"
          ? currentSub !== "todas"
            ? currentSub
            : tab
          : null;
      const next = routeUrl(key ? `#categoria-${key}` : "#inicio");
      const here = PATH_ROUTES
        ? window.location.pathname + window.location.search
        : window.location.hash;
      if (here === next || (!PATH_ROUTES && !key && !here)) return;
      try {
        window.history.replaceState(window.history.state, "", next);
      } catch {
        // Sem histórico disponível, a navegação continua pelo estado.
      }
    };
    gravarEndereco();
    sheetHistory.onSettled.add(gravarEndereco);
    return () => {
      sheetHistory.onSettled.delete(gravarEndereco);
    };
  }, [tab, currentSub, goalKey, searching, productPage, productNotFound, sectionPage]);

  // Começa marcando o pedido atual como já tratado: se a vitrine
  // remontar (logo voltando ao início, ida e volta do Gerenciar), o
  // último destino da gaveta não pode se reaplicar sozinho.
  const handledMenuSeqRef = useRef(menuNavRequest?.seq ?? 0);
  useEffect(() => {
    if (!menuNavRequest || menuNavRequest.seq === handledMenuSeqRef.current) {
      return;
    }
    handledMenuSeqRef.current = menuNavRequest.seq;
    const scrollToSection = (id: string) => {
      const reduceMotion = window.matchMedia(
        "(prefers-reduced-motion: reduce)",
      ).matches;
      // Dois quadros: a home (com a seção) precisa renderizar depois
      // da troca de aba/limpeza da busca antes de rolar até ela.
      requestAnimationFrame(() => {
        requestAnimationFrame(() => {
          document
            .getElementById(id)
            ?.scrollIntoView({
              behavior: reduceMotion ? "auto" : "smooth",
              block: "start",
            });
        });
      });
    };
    if (menuNavRequest.kind === "objetivo") {
      const goal = visibleGoals.find((g) => g.key === menuNavRequest.goalKey);
      if (goal) {
        openGoal(goal);
        return;
      }
    }
    if (term) onClearSearch();
    setGoalKey(null);
    if (menuNavRequest.kind === "categoria" && menuNavRequest.mainKey) {
      setTab(menuNavRequest.mainKey);
      setSubcategory("todas");
      jumpToCategoryStart();
    } else if (
      menuNavRequest.kind === "subcategoria" &&
      menuNavRequest.mainKey &&
      menuNavRequest.subcategory
    ) {
      setTab(menuNavRequest.mainKey);
      setSubcategory(menuNavRequest.subcategory);
      jumpToCategoryStart();
    } else if (menuNavRequest.kind === "ofertas") {
      onOpenSection("ofertas");
    } else if (menuNavRequest.kind === "mais-vendidos") {
      setTab("geral");
      setSubcategory("todas");
      scrollToSection("mais-vendidos");
    } else {
      setTab("geral");
      setSubcategory("todas");
      scrollToTop();
    }
    // Só o pedido dispara a navegação; o resto é leitura do momento.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [menuNavRequest]);

  // Tarjinha estática de benefícios abaixo do banner (BenefitsStrip):
  // só pagamento por padrão (frete já está no letreiro de cima);
  // entrega/retirada só aparecem se o dono escrever algo nelas.
  // Pagamento vira um item por condição do subtítulo ("5% de
  // desconto no Pix", "Até 3x sem juros").
  // {valor} (curto, sem centavos quando redondo), {bairros}, {raio},
  // {pix} e {parcelas} saem das configurações. Texto vazio some.
  const benefitText = (raw: string) => {
    const conditions = settings.paymentConditions;
    // Desconto do Pix em 0% (desligado no painel): tira o pedaço que promete desconto, em vez de "0% de desconto no Pix".
    if (conditions.visible && conditions.pixDiscountPercent <= 0 && raw.includes("{pix}"))
      raw = raw
        .split(" — ")
        .map((part) => part.split("·").filter((t) => !t.includes("{pix}")).map((t) => t.trim()).join(" · "))
        .filter(Boolean)
        .join(" — ");
    let text = raw
      .replaceAll(
        "{valor}",
        settings.freeShippingThresholdCents % 100 === 0
          ? `R$ ${Math.round(settings.freeShippingThresholdCents / 100)}`
          : brl(settings.freeShippingThresholdCents),
      )
      .replaceAll("{bairros}", settings.freeShippingAreas)
      .replaceAll(
        "{raio}",
        visibleShippingBands(settings)[0]
          ? formatKm(visibleShippingBands(settings)[0]?.maxKm ?? 0)
          : "",
      )
      .replaceAll("{pix}", conditions.visible ? `${conditions.pixDiscountPercent}%` : "")
      .replaceAll(
        "{parcelas}",
        conditions.visible ? `${conditions.maxInstallments}x` : "",
      )
      .trim();
    // Condições de pagamento desligadas: subtítulo que só falava
    // delas some em vez de mostrar "% no Pix".
    if (!conditions.visible && (raw.includes("{pix}") || raw.includes("{parcelas}"))) {
      text = text.split(" — ")[0]?.trim() ?? text;
    }
    const [title, ...rest] = text.split(" — ");
    return { title: (title ?? "").trim(), subtitle: rest.join(" — ").trim() };
  };
  const shippingBenefit = benefitText(settings.benefits.shippingText);
  const paymentBenefit = benefitText(settings.benefits.paymentText);
  const pickupBenefit = benefitText(settings.benefits.pickupText);
  const benefitItems = settings.benefits.visible
    ? [
        shippingBenefit.title
          ? {
              icon: Truck,
              text: shippingBenefit.subtitle
                ? `${shippingBenefit.title} · ${shippingBenefit.subtitle}`
                : shippingBenefit.title,
            }
          : null,
        // Pagamento: um item por condição do subtítulo ("5% de
        // desconto no Pix", "até 3x sem juros"); sem subtítulo,
        // vale o título.
        ...(paymentBenefit.subtitle
          ? paymentBenefit.subtitle
              .split("·")
              .map((part) => part.trim())
              .filter(Boolean)
              .map((text, index) => ({
                icon: index === 0 ? Wallet : CreditCard,
                text: text.charAt(0).toUpperCase() + text.slice(1),
              }))
          : paymentBenefit.title
            ? [{ icon: Wallet, text: paymentBenefit.title }]
            : []),
        pickupBenefit.title ? { icon: Store, text: pickupBenefit.title } : null,
      ].filter(
        (item): item is { icon: typeof Truck; text: string } => item !== null,
      )
    : [];

  // Banners do carrossel da home: só os visíveis com título, na
  // ordem do Gerenciar. Um só = sem rotação nem pontinhos; nenhum =
  // home sem banner, sem buraco. {valor}/{bairros} no título e no
  // subtítulo saem das configurações (frete grátis), como na faixa
  // de benefícios e na tarjinha.
  const fillPlaceholders = (text: string) =>
    text
      .replaceAll("{valor}", brl(settings.freeShippingThresholdCents))
      .replaceAll("{bairros}", settings.freeShippingAreas)
      .replaceAll(
        "{raio}",
        visibleShippingBands(settings)[0]
          ? formatKm(visibleShippingBands(settings)[0]?.maxKm ?? 0)
          : "",
      );
  const visibleBanners = settings.campaignBanners
    .filter((banner) => banner.visible && banner.title.trim())
    .map((banner) => ({
      ...banner,
      title: fillPlaceholders(banner.title),
      subtitle: fillPlaceholders(banner.subtitle),
    }));

  const countFor = (key: Tab) =>
    key === "geral"
      ? active.length
      : active.filter((p) => mainCategoryOf(p.category) === key).length;

  // Bolinhas do carrossel de categorias do topo (árvore da Olist
  // adaptada, sem "Geral" — a home já é a vitrine geral, decisão do
  // Fernando em 15/12/2026). "Outros" só aparece se tiver produto —
  // não é vitrine. Sem quantidade de produtos. A bolinha
  // "Creatina" é atalho direto pras creatinas (subcategoria
  // amino-creatina), com nome e contagem só delas; a categoria
  // inteira continua no menu sanduíche.
  const categoryTiles: CategoryTile[] = [...TAXONOMY]
      .sort((a, b) => {
        const orderA = settings.categoryOrder.indexOf(a.key);
        const orderB = settings.categoryOrder.indexOf(b.key);
        return (orderA === -1 ? 99 : orderA) - (orderB === -1 ? 99 : orderB);
      })
      .filter(
        (main) =>
          !settings.hiddenCategories.includes(main.key) &&
          // Creatina oculta no Gerenciar: a bolinha dela some junto,
          // mesmo com os outros aminoácidos visíveis na gaveta.
          !(
            main.key === "creatina-aminoacidos" &&
            settings.hiddenCategories.includes("amino-creatina")
          ) &&
          (main.key !== "outros" || active.some((p) => p.category === "outros")),
      )
      .map((main) => ({
      key: main.key as Tab,
      label:
        main.key === "creatina-aminoacidos" ? "Creatina" : main.label,
      shortLabel: main.shortLabel,
      count:
        main.key === "creatina-aminoacidos"
          ? active.filter((p) => p.category === "amino-creatina").length
          : countFor(main.key),
      subcategory:
        main.key === "creatina-aminoacidos"
          ? ("amino-creatina" as Category)
          : undefined,
      // Foto real de produto representativo da base (padrão ou
      // escolha do dono no Gerenciar > Categorias); sem foto
      // adequada, fica o ícone.
      image: settings.categoryImages[main.key],
      icon: main.icon,
      iconClass: main.iconClass,
    }));

  // Bolinha de Ofertas na frente das categorias: círculo vermelho
  // com o ícone de desconto e nome em vermelho — quem procura
  // promoção acha em um toque, sem seção na home.
  const tiles: CategoryTile[] = [
    {
      key: "ofertas",
      label: "Ofertas",
      shortLabel: "Ofertas",
      count: offersProducts.length,
      icon: TicketPercent,
      iconClass: "bg-[var(--accent)] text-white",
      highlight: true,
    },
    ...categoryTiles,
  ];

  // Banners grandes de categoria (abaixo do Especial
  // Lançamentos): só categoria visível e com produto na vitrine —
  // banner nunca leva pra prateleira vazia ou oculta. O CREATINAS
  // conta só as creatinas, que é pra onde ele leva.
  const showcaseBanners = CATEGORY_SHOWCASE_BANNERS.filter(
    (banner) =>
      !settings.hiddenCategories.includes(banner.key) &&
      !(
        banner.subcategory &&
        settings.hiddenCategories.includes(banner.subcategory)
      ) &&
      (banner.subcategory
        ? active.some((p) => p.category === banner.subcategory)
        : countFor(banner.key) > 0),
  );
  // Banner de categoria abre DIRETO a página da categoria, já
  // nos filtros/título/produtos (decisão do Fernando em
  // 15/12/2026): mesmo salto instantâneo do Whey da barra e da
  // gaveta, sem rolar de volta pela home nem parar nas bolinhas
  // do topo — quem tocou no banner quer ver produto.
  const openShowcaseCategory = (
    key: MainCategoryKey,
    subcategory?: Category,
  ) => {
    setGoalKey(null);
    setTab(key);
    setSubcategory(subcategory ?? "todas");
    if (term) onClearSearch();
    jumpToCategoryStart();
  };

  const currentMain = tab === "geral" ? null : (TAXONOMY.find((m) => m.key === tab) ?? null);
  // Ordenar dentro da categoria (como nas lojas grandes). Volta pro
  // padrão ao trocar de categoria.
  const [sortMode, setSortMode] = useState<CategorySort>("padrao");
  // Filtro por marca e faixa de preço (ideia 6, aprovada 17/12/2026).
  const [brandFilter, setBrandFilter] = useState<string[]>([]);
  const [priceFilter, setPriceFilter] = useState("");
  // "Só com estoque" continua ligado ao trocar de categoria.
  const [stockOnly, setStockOnly] = useState(false);
  const [filterOpen, setFilterOpen] = useState(false);
  useEffect(() => {
    setSortMode("padrao");
    setBrandFilter([]);
    setPriceFilter("");
  }, [tab]);
  // Altura do cabeçalho fixo, pra barra de tipos grudar logo abaixo
  // dele (o cabeçalho muda de altura ao rolar).
  useEffect(() => {
    const header = document.querySelector("header");
    if (!header) return;
    const apply = () =>
      document.documentElement.style.setProperty(
        "--site-header-bottom",
        `${Math.round(header.getBoundingClientRect().height - Number(header.dataset.tuck || 0))}px`,
      );
    apply();
    const ro = new ResizeObserver(apply);
    ro.observe(header);
    return () => ro.disconnect();
  }, []);
  const visibleUnsorted = useMemo<Product[]>(() => {
    // Busca vale pro catálogo inteiro e já vem ordenada por relevância da
    // busca inteligente (exato primeiro, aproximado depois): quem sabe o
    // que quer não precisa navegar por categoria, mesmo digitando errado.
    if (searching) {
      return searchOutcome?.results.map((r) => r.product) ?? [];
    }
    // Objetivo aberto: produtos de várias categorias reunidos, já na
    // ordem do objetivo (esgotado por último, como nas categorias).
    if (currentGoal) {
      return sortGoalProducts(
        active.filter((p) => inGoal(p, currentGoal, settings)),
        currentGoal,
        settings,
      );
    }
    const filtered = active.filter((p) => {
      if (tab === "geral") return true;
      if (mainCategoryOf(p.category) !== tab) return false;
      return subcategory === "todas" || inSubcategory(p, subcategory);
    });
    if (tab === "geral") {
      // Prateleira "Continue explorando" da home: preço promocional
      // na frente (qualquer desconto, não só o de Ofertas). Mais
      // vendido tem vitrine própria, então não empurra ninguém aqui.
      const onSale = (p: Product) =>
        p.promoPriceCents !== null && p.promoPriceCents < p.priceCents;
      return [...filtered].sort(
        (a, b) =>
          Number(isOutOfStock(a)) - Number(isOutOfStock(b)) ||
          Number(onSale(b)) - Number(onSale(a)),
      );
    }
    return [...filtered].sort(
      (a, b) => Number(isOutOfStock(a)) - Number(isOutOfStock(b)),
    );
  }, [active, tab, subcategory, searching, searchOutcome, currentGoal, settings]);
  const filtersOn = !!currentMain && !searching && !currentGoal;
  const brandOptions = useMemo(() => {
    if (!filtersOn) return [] as string[];
    return [...new Set(visibleUnsorted.map((p) => p.brand).filter(Boolean))].sort((a, b) =>
      a.localeCompare(b, "pt-BR"),
    );
  }, [visibleUnsorted, filtersOn]);
  const visible = useMemo<Product[]>(() => {
    let list = visibleUnsorted;
    if (filtersOn)
      list = lfApply(list, { brands: brandFilter, price: priceFilter, stockOnly, mark, sort: sortMode }, settings);
    return sortMode === "padrao" || searching || tab === "geral"
      ? list
      : sortCategoryProducts(list, sortMode);
  }, [visibleUnsorted, sortMode, searching, tab, filtersOn, brandFilter, priceFilter, stockOnly, mark, settings]);
  const lfState: LfState = { brands: brandFilter, price: priceFilter, stockOnly, mark, sort: sortMode };
  const lfSet = (patch: Partial<LfState>) => {
    if (patch.brands) setBrandFilter(patch.brands);
    if (patch.price !== undefined) setPriceFilter(patch.price);
    if (patch.stockOnly !== undefined) setStockOnly(patch.stockOnly);
    if (patch.mark !== undefined) setMark(patch.mark);
    if (patch.sort) setSortMode(patch.sort);
  };
  const showFilterBar = filtersOn && (visibleUnsorted.length > 3 || mark !== "");
  const markDef = currentMain?.subcategories.find((s) => s.mark && !settings.hiddenCategories.includes(s.key));
  const markOption = markDef ? { key: markDef.key, label: markDef.label } : null;
  const stickyTypes = !searching && !currentGoal && !!currentMain && currentMain.subcategories.length > 1;
  // Os botões de tipo usam a mesma cor suave do cartão da categoria.
  const subcategoryTint = currentMain
    ? CATEGORY_CARD_TINTS[
        (Math.max(0, TAXONOMY.findIndex((m) => m.key === currentMain.key)) + 1) %
          CATEGORY_CARD_TINTS.length
      ]
    : "#f3f3f3";
  // Quantos produtos em cada tipo (pra mostrar no botão).
  const subcategoryCounts = useMemo(() => {
    const counts = new Map<string, number>();
    if (!currentMain) return counts;
    for (const p of active) {
      if (mainCategoryOf(p.category) !== currentMain.key) continue;
      counts.set("todas", (counts.get("todas") ?? 0) + 1);
      for (const key of categoryKeysOf(p)) counts.set(key, (counts.get(key) ?? 0) + 1);
    }
    return counts;
  }, [active, currentMain]);

  // Segunda linha: os tipos da subcategoria aberta (Whey Protein:
  // Concentrado, Isolado...). Tipo sem produto não aparece.
  const currentGroup = subcategory === "todas" ? null : groupCategoryOf(subcategory);
  const groupTypes = (currentMain?.subcategories ?? []).filter(
    (s) =>
      currentGroup !== null &&
      s.group === currentGroup &&
      !settings.hiddenCategories.includes(s.key) &&
      (subcategoryCounts.has(s.key) || s.key === subcategory),
  );

  const subcategoryLabel = currentSub === "todas" ? null : (subcategoryOf(currentSub)?.label ?? null);
  const sectionTitle = searching
    ? `Resultados para “${search.trim()}”`
    : currentGoal
      ? currentGoal.label
      : tab === "geral"
        ? "Catálogo"
        : (subcategoryLabel ?? currentMain?.label ?? "Catálogo");
  const sectionHint = searching
    ? searchOutcome?.need
      ? `Produtos relacionados a ${searchOutcome.need}. Toque no produto para ver os detalhes.`
      : searchOutcome?.approximate
        ? "Mostrando os produtos mais parecidos com o que você digitou. Toque no produto para escolher o sabor e a quantidade."
        : "Toque no produto para escolher o sabor e a quantidade."
    : currentGoal
      ? `${currentGoal.description} Toque no produto para escolher o sabor e a quantidade.`
      : tab === "geral"
        ? "Tudo da Dr. Giga em um só lugar. Toque no produto para montar seu pedido."
        : "Toque no produto para escolher o sabor e a quantidade. Dá pra adicionar vários antes de finalizar.";
  const lojaHelpUrl = helpUrl(settings.whatsappNumber);

  // Blocos por objetivo: grade 2x2 no celular, 4 por linha no
  // desktop. A arte do Fernando já traz pessoa, nome e tracinho
  // vermelho escritos, então o bloco é só a arte preenchendo o
  // quadrado (476x600, mesma proporção do bloco — sem corte, sem
  // nome nem véu por cima; o raio do canto cobre o canto branco da
  // arte recortada). Se o dono ocultar algum no Gerenciar, os que
  // ficam se redistribuem sozinhos; sobrando um ímpar no celular,
  // ele ocupa a largura toda com a arte inteira centralizada sobre
  // fundo preto, pra não cortar o nome escrito nela.
  const goalGridClass =
    visibleGoals.length <= 1
      ? "grid-cols-1"
      : visibleGoals.length === 2
        ? "grid-cols-2"
        : visibleGoals.length === 3
          ? "grid-cols-2 lg:grid-cols-3"
          : "grid-cols-2 lg:grid-cols-4";
  const goalTileSpan = (index: number) => {
    const total = visibleGoals.length;
    if (total % 2 === 1 && total > 1 && index === total - 1)
      return "col-span-2 lg:col-span-1";
    return "";
  };

  // Na página inicial não há grade de produtos no topo (Ofertas saiu
  // da home em 15/12/2026): alternam mais vendidos, banners de
  // categoria, lançamentos e objetivos, e "Continue explorando" fecha com uma
  // prateleira curta de 8 produtos (4 + banner + 4, Fernando 18/12) fora dos mais vendidos — o
  // catálogo inteiro continua nas categorias, na busca e nos
  // objetivos, sem ninguém rolar centenas de cards na home.
  const firstProducts = isHome ? [] : visible;
  // Lugar normal: entre os combos e os lançamentos. Faltou um dos dois, desce para o meio do "Continue explorando".
  const temCombos = useTemCombos(products, settings), conviteClube = useConviteClube() && isHome;
  const clubeNoAlto = conviteClube && temCombos && launches.length > 0;
  const clubeNoFim = conviteClube && !clubeNoAlto;
  const restProducts = isHome
    ? visible.filter((p) => !p.bestSeller && !p.newLaunch).slice(0, CLUBE_AFTER + (clubeNoFim ? 4 : 0))
    : [];
  // Banners no meio do "Continue explorando" (18/12/2026, pedido do
  // Fernando): por SKU; some sozinho se o produto sair/esgotar.
  const midBanners = isHome
    ? settings.midBanners.flatMap((b: CampaignBanner) => {
        if (!b.visible || !b.artDesktop) return [];
        if (b.destinationType !== "produto") return [{ ...b, href: undefined }];
        const product = active.find((p) => p.id === Number(b.destinationValue));
        return product ? [{ ...b, href: routeUrl(`#produto-${productSlug(product)}`) }] : [];
      })
    : [];

  const brands = isHome || sectionPage ? storefrontBrands(active, settings) : [];

  if (productPage) {
    return (
      <ProductPage
        key={productPage.id}
        product={productPage}
        settings={settings}
        onBack={onBackFromProduct}
        onAdd={(flavor, qty) => onAdd(productPage, flavor, qty)}
        onOpenCart={onOpenCart}
        products={active}
        onAddProduct={onAdd}
        pedido={pedido}
      />
    );
  }
  if (sectionPage === "favoritos") {
    return (
      <FavoritesPage
        products={active}
        settings={settings}
        cart={cart}
        favorites={favorites}
        onToggleFavorite={onToggleFavorite}
        onOpenProduct={onOpenProduct}
        onBack={onBackFromSection}
        onAdd={onAdd}
        onOpenCart={onOpenCart}
      />
    );
  }
  if (sectionPage === "marcas") return <AllBrandsPage brands={brands} onOpen={onOpenSection} onBack={onBackFromSection} />;
  if (sectionPage?.startsWith("marca-")) {
    return (
      <BrandPage
        key={sectionPage}
        brand={brands.find((b) => `marca-${b.slug}` === sectionPage) ?? null}
        settings={settings}
        cart={cart}
        favorites={favorites}
        onToggleFavorite={onToggleFavorite}
        onOpenProduct={onOpenProduct}
        onOpen={onOpenSection}
        onBack={onBackFromSection}
      />
    );
  }
  if (sectionPage) {
    const isBestSellers = sectionPage === "mais-vendidos";
    const sectionProducts = isBestSellers ? bestSellers : offersProducts;
    const title = isBestSellers ? "Os 20 mais vendidos" : "Ofertas";
    return (
      <main className="mx-auto max-w-5xl px-4 pb-44 pt-4">
        <button
          type="button"
          onClick={onBackFromSection}
          aria-label="Voltar"
          className="flex min-h-11 items-center gap-1 rounded-full border-2 border-black bg-white py-1 pl-2 pr-4 font-display text-sm font-extrabold active:scale-95"
        >
          <ChevronLeft size={19} aria-hidden /> Voltar
        </button>
        <h1
          className={`mt-4 flex items-center gap-2 font-display text-[24px] font-black leading-tight tracking-tight ${
            isBestSellers ? "" : "uppercase text-[var(--accent)]"
          }`}
        >
          {isBestSellers ? (
            <Trophy size={23} className="shrink-0 text-[var(--accent)]" aria-hidden />
          ) : (
            <TicketPercent size={23} className="shrink-0" aria-hidden />
          )}
          {title}
        </h1>
        {!isBestSellers && (
          <p className="mt-1 max-w-xl text-sm text-[var(--dim)]">
            Descontos acima de 15%, do maior pro menor. Toque no produto para montar seu pedido.
          </p>
        )}
        {sectionProducts.length === 0 ? (
          <div className="py-14 text-center">
            <Package size={40} className="mx-auto text-[var(--dim)]" aria-hidden />
            <p className="mt-3 font-display text-lg font-extrabold">
              {isBestSellers ? "Os 20 mais vendidos em montagem" : "Nenhuma oferta no momento"}
            </p>
            <p className="mx-auto mt-1 max-w-xs text-sm text-[var(--dim)]">
              {isBestSellers
                ? "Esta seção entra aqui em breve. Por enquanto, veja o catálogo completo."
                : "Quando um produto passar de 15% de desconto, ele aparece aqui automaticamente. Por enquanto, veja o catálogo completo."}
            </p>
            <button
              type="button"
              onClick={onBackFromSection}
              className="mt-4 min-h-12 rounded-full bg-black px-6 font-bold text-white"
            >
              Voltar ao catálogo
            </button>
          </div>
        ) : (
          <div className="mt-5 grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
            {sectionProducts.map((p) => (
              <ProductCard
                key={p.id}
                product={p}
                settings={settings}
                inCartQty={cart
                  .filter((l) => l.productId === p.id)
                  .reduce((sum, l) => sum + l.qty, 0)}
                favorite={favorites.has(p.id)}
                onToggleFavorite={() => onToggleFavorite(p)}
                onOpen={() => onOpenProduct(p)}
              />
            ))}
          </div>
        )}
      </main>
    );
  }
  if (productNotFound) {
    return (
      <main className="mx-auto max-w-5xl px-4 pb-44 pt-4">
        <button
          type="button"
          onClick={onBackFromProduct}
          aria-label="Voltar ao catálogo"
          className="flex min-h-11 items-center gap-1 rounded-full border-2 border-black bg-white py-1 pl-2 pr-4 font-display text-sm font-extrabold"
        >
          <ChevronLeft size={19} aria-hidden /> Voltar
        </button>
        <div className="py-16 text-center">
          <Package size={40} className="mx-auto text-[var(--dim)]" aria-hidden />
          <p className="mt-3 font-display text-lg font-extrabold">
            Produto não encontrado
          </p>
          <p className="mx-auto mt-1 max-w-xs text-sm text-[var(--dim)]">
            Esse produto não está mais na vitrine. Volta pro catálogo que tem
            muita coisa boa por lá.
          </p>
        </div>
      </main>
    );
  }

  return (
    <main className="mx-auto max-w-5xl px-4 pb-44 pt-4">
      {/* Título da página inicial só para leitor de tela e Google (auditoria 21/12): a vitrine não tinha h1. Não aparece na tela. */}
      {isHome && <h1 className="sr-only">{(settings as Settings & { storeName?: string }).storeName || "Loja"}</h1>}
      {!currentGoal && settings.bannerText.trim() && (
        <p
          role="status"
          className="mb-3 rounded-3xl bg-[var(--accent)] px-4 py-3 text-center font-display text-[15px] font-extrabold uppercase leading-tight text-white"
        >
          {settings.bannerText}
        </p>
      )}
      {isHome && visibleBanners.length > 0 && (
        <CampaignCarousel
          banners={visibleBanners}
          rotationSeconds={settings.campaignRotationSeconds}
          onOpen={openCampaign}
        />
      )}

      {isHome && settings.benefits.visible && (
        <section className="mt-3">
          <TrustStrip settings={settings} />
          {settings.openingHours.trim() && (
            <p className="mt-2 flex items-center justify-center gap-1.5 text-[13px] font-medium text-[var(--dim)]">
              <Clock size={14} aria-hidden /> {settings.openingHours}
            </p>
          )}
        </section>
      )}

      {!currentGoal && !isHome && !searching && (
      <section
        aria-label="Frete grátis"
        className="flex items-center gap-3 rounded-3xl bg-black px-4 py-3.5 text-white"
      >
        <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-[#1fa855]">
          <Truck size={21} aria-hidden />
        </span>
        <p className="min-w-0">
          <span className="block font-display text-[15px] font-extrabold uppercase leading-tight">
            Frete grátis a partir de {brl(settings.freeShippingThresholdCents)}
          </span>
          <span className="block text-[13px] text-white/70">
            {freeShippingAreaLabel(settings).replace(/^./, (c) => c.toUpperCase())}. Mais longe, o frete
            depende da distância: veja o do seu CEP no topo. Finalize pelo WhatsApp.
            {settings.openingHours.trim() && (
              <span className="mt-0.5 flex items-center gap-1 font-medium text-white/85">
                <Clock size={13} aria-hidden /> {settings.openingHours}
              </span>
            )}
          </span>
        </p>
      </section>
      )}

      {/* Na busca os resultados vêm logo abaixo da barra (Fernando, 18/12:
          ao buscar, os produtos ficavam escondidos embaixo dos cartões). */}
      {!currentGoal && !searching && (
        <CategoryCarousel
          tiles={tiles}
          selectedKey={searching || tab === "geral" ? null : tab}
          onSelect={(key, tileSubcategory) => {
            if (key === "ofertas") {
              if (term) onClearSearch();
              onOpenSection("ofertas");
              return;
            }
            setGoalKey(null);
            setTab(key);
            // Bolinha "Creatina" cai direto nas creatinas; as
            // demais abrem a categoria inteira.
            setSubcategory(tileSubcategory ?? "todas");
            if (term) onClearSearch();
            // Desce até os tipos e os primeiros produtos: sem isso, no
            // celular a tela não mudava e parecia que nada aconteceu.
            jumpToCategoryStart();
          }}
        />
      )}

      {!searching && !currentGoal && currentMain && currentMain.subcategories.length > 1 && (
        <div id="ancora-categoria" aria-hidden className="h-0" />
      )}
      {!searching && !currentGoal && currentMain && currentMain.subcategories.length > 1 && (
        <div
          id="filtros-categoria"
          className="sticky top-[var(--site-header-bottom,0px)] z-20 -mx-4 mt-4 scroll-mt-[var(--site-header-bottom,0px)] border-b border-[var(--border)] bg-white/95 px-4 pb-2 pt-1.5 backdrop-blur"
        >
          <p className="font-display text-[12.5px] font-black uppercase tracking-wide text-[var(--dim)]">{currentMain.chipPrompt.replace(/:$/, "")}</p>
          <div
            className="no-scrollbar -mx-4 mt-1.5 flex snap-x gap-1.5 overflow-x-auto scroll-px-4 px-4 py-0.5 lg:flex-wrap lg:overflow-visible"
            role="group"
            aria-label={`Subcategorias de ${currentMain.label}`}
          >
            {(
              [
                { key: "todas" as SubcategoryFilter, label: "Todas" },
                ...currentMain.subcategories.filter(
                  (sub) => !sub.group && !sub.mark && !settings.hiddenCategories.includes(sub.key),
                ),
              ] satisfies { key: SubcategoryFilter; label: string }[]
            ).map((s) => {
              const isSelected = (currentGroup ?? "todas") === s.key;
              return (
                <button
                  key={s.key}
                  type="button"
                  onClick={() => pickSubcategory(s.key)}
                  aria-pressed={isSelected}
                  aria-label={
                    s.key === "todas"
                      ? `Todas em ${currentMain.label}`
                      : `Subcategoria ${s.label} de ${currentMain.label}`
                  }
                  className={`flex min-h-9 shrink-0 snap-start items-center gap-1.5 whitespace-nowrap rounded-full pl-3.5 pr-1.5 font-display text-[13.5px] font-extrabold transition-transform active:scale-95 ${
                    isSelected
                      ? "bg-[var(--accent)] text-white shadow-[0_6px_14px_-6px_rgba(217,4,41,0.7)]"
                      : "text-[var(--text)] shadow-[inset_0_0_0_1.5px_rgba(0,0,0,0.08)]"
                  }`}
                  style={isSelected ? undefined : { backgroundColor: subcategoryTint }}
                >
                  {s.label}
                  {(subcategoryCounts.get(s.key) ?? 0) > 0 && (
                    <span
                      className={`flex h-[22px] min-w-[22px] items-center justify-center rounded-full px-1.5 text-[11px] font-black ${
                        isSelected ? "bg-white text-[var(--accent)]" : "bg-white text-[var(--text)]"
                      }`}
                    >
                      {subcategoryCounts.get(s.key)}
                    </span>
                  )}
                </button>
              );
            })}
          </div>
          {currentGroup && groupTypes.length > 0 && (
            <>
              <p className="mt-2 font-display text-[11.5px] font-black uppercase tracking-wide text-[var(--dim)]">
                {subcategoryOf(currentGroup)?.typesPrompt ?? "Tipo"}
              </p>
              <div
                id="tipos-subcategoria"
                className="no-scrollbar -mx-4 mt-1 flex snap-x gap-1.5 overflow-x-auto scroll-px-4 px-4 py-0.5 lg:flex-wrap lg:overflow-visible"
                role="group"
                aria-label={`Tipos de ${subcategoryOf(currentGroup)?.label}`}
              >
                {[{ key: currentGroup, label: "Todos" }, ...groupTypes].map((s) => {
                  const isSelected = subcategory === s.key;
                  return (
                    <button
                      key={s.key}
                      type="button"
                      onClick={() => pickSubcategory(s.key)}
                      aria-pressed={isSelected}
                      className={`flex min-h-8 shrink-0 snap-start items-center gap-1.5 whitespace-nowrap rounded-full bg-white px-3 font-display text-[12.5px] font-bold transition-transform active:scale-95 ${
                        isSelected
                          ? "text-[var(--accent)] shadow-[inset_0_0_0_1.5px_var(--accent)]"
                          : "text-[var(--text)] shadow-[inset_0_0_0_1.5px_rgba(0,0,0,0.12)]"
                      }`}
                    >
                      {s.label}
                      <span className="text-[11px] font-black">{subcategoryCounts.get(s.key) ?? 0}</span>
                    </button>
                  );
                })}
              </div>
            </>
          )}
          {showFilterBar && <FilterBar base={visibleUnsorted} markOption={markOption} f={lfState} set={lfSet} onOpen={() => setFilterOpen(true)} />}
        </div>
      )}
      {filterOpen && showFilterBar && (
        <FilterSheet base={visibleUnsorted} markOption={markOption} f={lfState} set={lfSet} settings={settings} onClose={() => setFilterOpen(false)} />
      )}

      {currentGoal && (
        <div>
          <button
            type="button"
            onClick={closeGoal}
            aria-label="Voltar aos objetivos"
            className="flex min-h-11 items-center gap-1 rounded-full border-2 border-black bg-white py-1 pl-2 pr-4 font-display text-sm font-extrabold"
          >
            <ChevronLeft size={19} aria-hidden /> Voltar aos objetivos
          </button>
          <div
            className="mt-3.5 flex flex-wrap gap-2"
            role="group"
            aria-label="Trocar de objetivo"
          >
            {visibleGoals.map((goal) => {
              const Icon = goal.icon;
              const isCurrent = goal.key === currentGoal.key;
              return (
                <button
                  key={goal.key}
                  type="button"
                  onClick={() => openGoal(goal)}
                  aria-pressed={isCurrent}
                  aria-label={`Objetivo ${goal.label}`}
                  className={`flex min-h-11 items-center gap-1.5 rounded-full px-3.5 text-sm font-bold ${
                    isCurrent
                      ? "bg-black text-white"
                      : "border border-[var(--border)] bg-white"
                  }`}
                >
                  <Icon size={15} aria-hidden /> {goal.label}
                </button>
              );
            })}
          </div>
        </div>
      )}

      {!isHome && (
        <>
          <div
            id="titulo-categoria"
            className={`${currentGoal ? "mt-5" : "mt-5"} flex scroll-mt-[calc(var(--site-header-bottom,0px)+12px)] flex-wrap items-end justify-between gap-x-3 gap-y-2`}
          >
            <div className="min-w-0">
              <h1 className="font-display text-[24px] font-black leading-tight tracking-tight">
                {sectionTitle}
              </h1>
              {currentMain && !searching && !currentGoal ? (
                <p className="text-sm font-medium text-[var(--dim)]">
                  {visible.length} {visible.length === 1 ? "produto" : "produtos"}
                </p>
              ) : null}
            </div>
          </div>
          {showFilterBar && !stickyTypes && (
            <FilterBar base={visibleUnsorted} markOption={markOption} f={lfState} set={lfSet} onOpen={() => setFilterOpen(true)} />
          )}
          {(!currentMain || searching || currentGoal) && (
            <p className="mt-1 max-w-xl text-sm text-[var(--dim)]">{sectionHint}</p>
          )}
        </>
      )}
      {searching && searchOutcome?.suggestion && visible.length > 0 && (
        <p className="mt-3 flex flex-wrap items-center gap-2 text-[15px] font-medium">
          Você quis dizer
          <button
            type="button"
            onClick={() => onSearchChange(searchOutcome.suggestion ?? "")}
            aria-label={`Buscar por ${searchOutcome.suggestion}`}
            className="min-h-11 rounded-full border-2 border-black px-4 font-extrabold"
          >
            “{searchOutcome.suggestion}”
          </button>
          ?
        </p>
      )}

      {active.length === 0 && (
        <div className="py-14 text-center">
          <Package size={40} className="mx-auto text-[var(--dim)]" aria-hidden />
          <p className="mt-3 font-display text-lg font-extrabold">Catálogo sendo montado</p>
          <p className="mx-auto mt-1 max-w-xs text-sm text-[var(--dim)]">
            Os produtos da Dr. Giga aparecem aqui assim que forem cadastrados.
          </p>
        </div>
      )}

      {filtersOn && visibleUnsorted.length > 0 && visible.length === 0 && (
        <div className="lf-empty">
          <SlidersHorizontal size={34} className="mx-auto text-[var(--dim)]" aria-hidden />
          <b>Nenhum produto com esses filtros</b>
          <p>Tire um filtro ou limpe tudo pra ver os {visibleUnsorted.length} produtos.</p>
          <button type="button" onClick={() => lfSet({ brands: [], price: "", stockOnly: false, mark: "" })}>
            Limpar filtros
          </button>
        </div>
      )}
      {active.length > 0 && visible.length === 0 && !(filtersOn && visibleUnsorted.length > 0) && (
        <div className="py-14 text-center">
          <Package size={40} className="mx-auto text-[var(--dim)]" aria-hidden />
          <p className="mt-3 font-display text-lg font-extrabold">
            {searching
              ? "Nada nessa busca"
              : currentGoal
                ? "Objetivo em montagem"
                : subcategory !== "todas"
                  ? "Subcategoria em montagem"
                  : "Categoria em montagem"}
          </p>
          <p className="mx-auto mt-1 max-w-xs text-sm text-[var(--dim)]">
            {searching
              ? searchOutcome?.suggestion
                ? `Não achamos “${search.trim()}” por aqui.`
                : "Nenhum produto encontrado com esse nome. Tente uma destas buscas ou fala com a loja que a gente ajuda."
              : currentGoal
                ? `Os produtos de ${currentGoal.label} entram aqui em breve. Por enquanto, veja os outros objetivos ou fala com a loja.`
                : subcategory !== "todas"
                  ? tab === "proteinas"
                    ? `Os produtos de ${subcategoryLabel} entram aqui em breve. Por enquanto, veja as proteínas zero lactose.`
                    : `Os produtos de ${subcategoryLabel} entram aqui em breve.`
                  : `Os produtos de ${sectionTitle} entram aqui em breve. Por enquanto, veja as proteínas.`}
          </p>
          {searching ? (
            <>
              {searchOutcome?.suggestion && (
                <p className="mt-4 flex flex-wrap items-center justify-center gap-2 text-[15px] font-medium">
                  Você quis dizer
                  <button
                    type="button"
                    onClick={() => onSearchChange(searchOutcome.suggestion ?? "")}
                    aria-label={`Buscar por ${searchOutcome.suggestion}`}
                    className="min-h-11 rounded-full border-2 border-black px-4 font-extrabold"
                  >
                    “{searchOutcome.suggestion}”
                  </button>
                  ?
                </p>
              )}
              <div
                className="mt-5 flex flex-wrap justify-center gap-2"
                role="group"
                aria-label="Buscas sugeridas"
              >
                {["Whey", "Zero lactose", "Sachê", "Proteína da carne", "Pote"].map((chip) => (
                  <button
                    key={chip}
                    type="button"
                    onClick={() => onSearchChange(chip)}
                    aria-label={`Buscar ${chip}`}
                    className="min-h-11 rounded-full bg-[var(--space-surface-alt)] px-4 text-sm font-bold"
                  >
                    {chip}
                  </button>
                ))}
              </div>
              <div className="mt-5 flex flex-wrap justify-center gap-2.5">
                <button
                  type="button"
                  onClick={onClearSearch}
                  className="min-h-12 rounded-full bg-black px-6 font-bold text-white"
                >
                  Limpar busca
                </button>
                {lojaHelpUrl && (
                  <a
                    href={lojaHelpUrl}
                    {...whatsappLinkProps()}
                    aria-label="Falar com a loja pelo WhatsApp"
                    className="inline-flex min-h-12 items-center gap-2 rounded-full bg-[#1fa855] px-6 font-bold text-white"
                  >
                    <MessageCircle size={18} aria-hidden /> Falar com a loja
                  </a>
                )}
              </div>
            </>
          ) : currentGoal ? (
            <button
              type="button"
              onClick={closeGoal}
              className="mt-4 min-h-12 rounded-full bg-black px-6 font-bold text-white"
            >
              Voltar aos objetivos
            </button>
          ) : subcategory !== "todas" ? (
            <div className="mt-4 flex flex-wrap justify-center gap-2.5">
              {tab === "proteinas" && !mark && (
                <button
                  type="button"
                  onClick={() => setSubcategory("proteinas-zero-lactose")}
                  className="min-h-12 rounded-full bg-black px-6 font-bold text-white"
                >
                  Ver Zero Lactose
                </button>
              )}
              <button
                type="button"
                onClick={() => setSubcategory("todas")}
                className="min-h-12 rounded-full border-2 border-black px-6 font-bold"
              >
                Ver tudo de {currentMain?.label}
              </button>
            </div>
          ) : (
            tab !== "proteinas" && (
              <button
                type="button"
                onClick={() => {
                  setTab("proteinas");
                  setSubcategory("todas");
                }}
                className="mt-4 min-h-12 rounded-full bg-black px-6 font-bold text-white"
              >
                Ver Proteínas
              </button>
            )
          )}
        </div>
      )}

      {firstProducts.length > 0 && (
        <div className={`mt-5 grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4 ${searching ? "nx-sx" : ""}`}>
          {firstProducts.map((p) => (
            <ProductCard
              key={p.id}
              product={p}
              settings={settings}
              inCartQty={cart.filter((l) => l.productId === p.id).reduce((s, l) => s + l.qty, 0)}
              favorite={favorites.has(p.id)}
              onToggleFavorite={() => onToggleFavorite(p)}
              onOpen={() => onOpenProduct(p)}
            />
          ))}
        </div>
      )}

      {/* Ordem da home (15/12/2026, correções do Fernando): alternar
          vitrine de produtos com bloco visual, como a Growth —
          Os 20 mais vendidos, banners de categoria logo abaixo
          deles, Especial Lançamentos, objetivos, Continue
          explorando e parceria no final (mais vendidos e
          lançamentos trocaram de lugar a pedido do Fernando em
          15/12/2026). Ofertas fora da
          home, só no atalho (gaveta + bolinha). Nada de empilhar
          bloco pesado em cima de bloco pesado. */}
      {isHome && (
        <ForYouSection
          products={active}
          settings={settings}
          cart={cart}
          favorites={favorites}
          onToggleFavorite={onToggleFavorite}
          onOpenProduct={onOpenProduct}
          onAdd={onAdd}
        />
      )}

      {isHome && bestSellers.length > 0 && (
        <BestSellersCarousel
          products={bestSellers}
          settings={settings}
          cart={cart}
          favorites={favorites}
          onToggleFavorite={onToggleFavorite}
          onOpenProduct={onOpenProduct}
          onSeeAll={() => onOpenSection("mais-vendidos")}
        />
      )}

      {isHome && showcaseBanners.length > 0 && (
        <CategoryShowcase
          banners={showcaseBanners}
          onOpen={openShowcaseCategory}
          spacingClass={
            bestSellers.length > 0 ? "mt-16 sm:mt-20" : "mt-12 sm:mt-16"
          }
        />
      )}

      {isHome && (
        <CombosSection
          products={products}
          settings={settings}
          onAdd={onAdd}
          onOpenCart={onOpenCart}
          spacingClass="mt-12 sm:mt-16"
        />
      )}

      {clubeNoAlto && <BannerClube className="mt-12 sm:mt-16" />}

      {isHome && launches.length > 0 && (
        <LaunchesCarousel
          products={launches}
          settings={settings}
          cart={cart}
          favorites={favorites}
          onToggleFavorite={onToggleFavorite}
          onOpenProduct={onOpenProduct}
        />
      )}

      {isHome && visibleGoals.length > 0 && (
        <section
          id="objetivos"
          aria-label="Comprar por objetivo"
          className="mt-20 scroll-mt-40 sm:mt-24"
        >
          {/* Título numa tarja em degradê preto → vermelho da loja (pedido do Fernando, 18/12/2026). */}
          <h2
            className="mx-auto rounded-2xl px-5 py-4 text-center font-display text-[24px] font-black uppercase leading-tight tracking-tight text-white sm:text-[28px]"
            style={{maxWidth:720,background:"linear-gradient(105deg,#d90429 0%,#8f0220 28%,#2b0710 58%,#0b0b0b 100%)",boxShadow:"0 14px 30px -16px rgba(217,4,41,.65), inset 0 1px 0 rgba(255,255,255,.12)"}}
          >
            Qual é o seu <span style={{ color: "#ff2d4f" }}>objetivo</span>?
          </h2>
          <div
            className={`mt-8 grid gap-4 sm:gap-5 ${goalGridClass}`}
            role="group"
            aria-label="Objetivos"
          >
            {visibleGoals.map((goal, index) => {
              const count = goalCount(goal);
              const spanClass = goalTileSpan(index);
              const spansWide = spanClass !== "";
              return (
                <button
                  key={goal.key}
                  type="button"
                  onClick={() => openGoal(goal)}
                  aria-label={`Objetivo ${goal.label}${count > 0 ? "" : ", em breve"}`}
                  data-bfx="lift"
                  className={`group relative overflow-hidden rounded-[24px] bg-black text-center text-white shadow-[0_18px_36px_-14px_rgba(0,0,0,0.5)] ring-1 ring-black/10 transition-transform active:scale-[0.98] sm:rounded-[28px] ${
                    spansWide
                      ? "aspect-[8/5] lg:aspect-[119/150]"
                      : "aspect-[119/150]"
                  } ${spanClass}`}
                >
                  <span
                    aria-hidden
                    className={
                      spansWide
                        ? "absolute inset-y-0 left-1/2 aspect-[119/150] -translate-x-1/2 overflow-hidden rounded-[20px] lg:inset-0 lg:left-0 lg:aspect-auto lg:translate-x-0 lg:rounded-none"
                        : "absolute inset-0"
                    }
                  >
                    <img
                      src={goal.image}
                      alt=""
                      loading="lazy"
                      className="h-full w-full object-cover"
                    />
                  </span>
                </button>
              );
            })}
          </div>
        </section>
      )}

      {restProducts.length > 0 && (
        <>
          <h2 className="mt-20 font-display text-[24px] font-black leading-tight tracking-tight sm:mt-24">
            Continue explorando
          </h2>
          <div className="mt-5 grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
            {restProducts.map((p, i) => (
              <Fragment key={p.id}>
              {i === Math.min(CLUBE_AFTER, restProducts.length - 1) && clubeNoFim && (
                <div style={{ gridColumn: "1 / -1", margin: "12px 0" }}><BannerClube /></div>
              )}
              {i === MID_BANNER_AFTER && midBanners.map((b) => (
                <a
                  key={b.id}
                  href={b.href ?? "#"}
                  onClick={(e) => {
                    e.preventDefault();
                    openCampaign(b);
                  }}
                  aria-label={b.title}
                  data-bfx="lift"
                  className="block overflow-hidden rounded-2xl ring-1 ring-black/10 transition-transform active:scale-[0.98]"
                  style={{
                    gridColumn: "1 / -1",
                    justifySelf: "center",
                    width: "100%",
                    maxWidth: 720,
                    margin: "12px 0",
                    boxShadow: "0 14px 30px -16px rgba(0,0,0,0.45)",
                  }}
                >
                  <picture>
                    {b.artMobile && (
                      <source media="(max-width: 639px)" srcSet={b.artMobile} />
                    )}
                    <img
                      src={b.artDesktop}
                      alt={b.title}
                      loading="lazy"
                      width={1400}
                      height={1000}
                      className="block w-full"
                      style={{ height: "auto" }}
                    />
                  </picture>
                </a>
              ))}
              <ProductCard
                key={p.id}
                product={p}
                settings={settings}
                inCartQty={cart
                  .filter((l) => l.productId === p.id)
                  .reduce((sum, l) => sum + l.qty, 0)}
                favorite={favorites.has(p.id)}
                onToggleFavorite={() => onToggleFavorite(p)}
                onOpen={() => onOpenProduct(p)}
              />
              </Fragment>
            ))}
          </div>
        </>
      )}

      {isHome && settings.brands.carousel && (
        <BrandsCarousel brands={brands} title={settings.brands.title} speed={settings.brands.speed} onOpen={onOpenSection} />
      )}

      {/* "Não achou o que procura?" retirado a pedido do Fernando (18/12/2026). */}

      {isHome && (
        <PartnerBanners
          banners={settings.partnerBanners}
          whatsappNumber={settings.whatsappNumber}
        />
      )}
    </main>
  );
}

// Página de Favoritos (#/favoritos, 15/12/2026): o coração dos
// cards salva no aparelho (sem login) e aqui a lista aparece de
// verdade — grade com os mesmos cards, desfavoritar pelo coração.
// Embaixo, "Comprar de novo": itens do último pedido fechado neste
// aparelho, pra adicionar de volta num toque (sabor e quantidade
// como foram pedidos, respeitando o estoque atual). Sem favorito e
// sem pedido no aparelho, estado vazio honesto ensinando o caminho.
function FavoritesPage({
  products,
  settings,
  cart,
  favorites,
  onToggleFavorite,
  onOpenProduct,
  onBack,
  onAdd,
  onOpenCart,
}: {
  products: Product[];
  settings: Settings;
  cart: CartLine[];
  favorites: ReadonlySet<number>;
  onToggleFavorite: (product: Product) => void;
  onOpenProduct: (product: Product) => void;
  onBack: () => void;
  onAdd: (product: Product, flavor: string, qty: number) => void;
  onOpenCart: () => void;
}) {
  const favoriteProducts = products
    .filter((p) => favorites.has(p.id))
    .sort(
      (a, b) =>
        Number(isOutOfStock(a)) - Number(isOutOfStock(b)) ||
        a.name.localeCompare(b.name, "pt-BR"),
    );
  const [deviceOrders] = useState<DeviceOrder[]>(() => readDeviceOrders());
  const lastOrder = deviceOrders[0] ?? null;
  const buyAgainItems = (lastOrder?.items ?? [])
    .map((item) => ({
      item,
      product: products.find((p) => p.id === item.productId) ?? null,
    }))
    .filter(
      (row): row is { item: DeviceOrder["items"][number]; product: Product } =>
        row.product !== null,
    );
  const [addedKeys, setAddedKeys] = useState<ReadonlySet<string>>(new Set());
  const addAgain = (product: Product, flavor: string, qty: number) => {
    const stock = flavorStock(product, flavor);
    const allowed = stock === null ? qty : Math.min(qty, stock);
    if (allowed <= 0) return;
    onAdd(product, flavor, allowed);
    setAddedKeys((prev) => new Set(prev).add(`${product.id}|${flavor}`));
  };
  const buyAgainAvailable = buyAgainItems.filter(({ item, product }) => {
    const stock = flavorStock(product, item.flavor);
    return !isOutOfStock(product) && (stock === null || stock > 0);
  });

  return (
    <main className="mx-auto max-w-5xl px-4 pb-44 pt-4">
      <button
        type="button"
        onClick={onBack}
        aria-label="Voltar"
        className="flex min-h-11 items-center gap-1 rounded-full border-2 border-black bg-white py-1 pl-2 pr-4 font-display text-sm font-extrabold active:scale-95"
      >
        <ChevronLeft size={19} aria-hidden /> Voltar
      </button>
      <h1 className="mt-4 flex items-center gap-2 font-display text-[24px] font-black leading-tight tracking-tight">
        <Heart size={23} className="shrink-0 fill-[var(--accent)] text-[var(--accent)]" aria-hidden />
        Favoritos
      </h1>
      <p className="mt-1 max-w-xl text-sm text-[var(--dim)]">
        Salvos neste aparelho, sem precisar de conta. Toque no coração de qualquer
        produto pra guardar aqui.
      </p>

      {favoriteProducts.length === 0 ? (
        <div className="py-12 text-center">
          <Heart size={40} className="mx-auto text-[var(--dim)]" aria-hidden />
          <p className="mt-3 font-display text-lg font-extrabold">
            Nenhum favorito ainda
          </p>
          <p className="mx-auto mt-1 max-w-xs text-sm text-[var(--dim)]">
            Toque no coração no canto da foto de um produto e ele fica guardado
            aqui pra você achar rapidinho depois.
          </p>
          <button
            type="button"
            onClick={onBack}
            className="mt-4 min-h-12 rounded-full bg-black px-6 font-bold text-white"
          >
            Ver o catálogo
          </button>
        </div>
      ) : (
        <div className="mt-5 grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
          {favoriteProducts.map((p) => (
            <ProductCard
              key={p.id}
              product={p}
              settings={settings}
              inCartQty={cart
                .filter((l) => l.productId === p.id)
                .reduce((sum, l) => sum + l.qty, 0)}
              favorite
              onToggleFavorite={() => onToggleFavorite(p)}
              onOpen={() => onOpenProduct(p)}
            />
          ))}
        </div>
      )}

      {buyAgainItems.length > 0 && (
        <section aria-label="Comprar de novo" className="mt-12">
          <h2 className="font-display text-[22px] font-black leading-tight tracking-tight">
            Comprar de novo
          </h2>
          <p className="mt-1 max-w-xl text-sm text-[var(--dim)]">
            Do seu último pedido feito neste aparelho. Adiciona de volta ao
            pedido num toque — preço e estoque são os de hoje.
          </p>
          <ul className="mt-4 flex flex-col divide-y divide-[var(--border)] border-y border-[var(--border)]">
            {buyAgainItems.map(({ item, product }) => {
              const image = productImage(product);
              const stock = flavorStock(product, item.flavor);
              const unavailable = isOutOfStock(product) || (stock !== null && stock <= 0);
              const key = `${product.id}|${item.flavor}`;
              const added = addedKeys.has(key);
              return (
                <li key={key} className="flex items-center gap-3 py-3">
                  <button
                    type="button"
                    onClick={() => onOpenProduct(product)}
                    aria-label={`Ver ${product.name}`}
                    className="flex min-w-0 flex-1 items-center gap-3 text-left"
                  >
                    <span className="flex h-14 w-14 shrink-0 items-center justify-center overflow-hidden rounded-xl bg-white">
                      {image ? (
                        <img src={image} alt="" className="h-full w-full object-contain" />
                      ) : (
                        <Package size={22} className="text-[var(--dim)]" aria-hidden />
                      )}
                    </span>
                    <span className="min-w-0">
                      <span className="line-clamp-2 text-sm font-bold leading-tight">
                        {product.name}
                      </span>
                      <span className="mt-0.5 block text-[13px] text-[var(--dim)]">
                        {item.flavor ? `Sabor: ${item.flavor} · ` : ""}
                        {item.qty} un. · {brl(effectivePrice(product, item.flavor))}
                        {unavailable ? " · esgotado no momento" : ""}
                      </span>
                    </span>
                  </button>
                  <button
                    type="button"
                    disabled={unavailable}
                    onClick={() => addAgain(product, item.flavor, item.qty)}
                    data-comprar
                    aria-label={
                      unavailable
                        ? `${product.name} esgotado`
                        : `Adicionar ${product.name}${item.flavor ? ` sabor ${item.flavor}` : ""} ao pedido de novo`
                    }
                    className={`flex min-h-11 shrink-0 items-center gap-1.5 rounded-full px-4 font-display text-[13px] font-extrabold uppercase text-white active:brightness-90 ${
                      unavailable ? "bg-[#6b6660]" : added ? "bg-[#0b7a3e]" : "bg-[var(--button)]"
                    }`}
                  >
                    {unavailable ? (
                      "Esgotado"
                    ) : added ? (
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
          {buyAgainAvailable.length > 1 && (
            <button
              type="button"
              onClick={() => {
                for (const { item, product } of buyAgainAvailable) {
                  addAgain(product, item.flavor, item.qty);
                }
              }}
              className="mt-4 flex min-h-[52px] w-full items-center justify-center gap-2 rounded-full bg-black font-display text-sm font-extrabold uppercase text-white active:scale-[0.99]"
            >
              <ShoppingCart size={17} aria-hidden /> Adicionar tudo ao pedido
            </button>
          )}
          {addedKeys.size > 0 && (
            <button
              type="button"
              onClick={onOpenCart}
              className="mt-3 flex min-h-[52px] w-full items-center justify-center gap-2 rounded-full bg-[var(--button)] font-display text-sm font-extrabold uppercase text-white active:brightness-90"
            >
              Ver meu pedido <ArrowRight size={16} aria-hidden />
            </button>
          )}
        </section>
      )}
    </main>
  );
}
