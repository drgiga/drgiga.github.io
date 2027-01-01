// O modo Gerenciar do Muse saiu daqui em 24/12/2026 (ninguém conseguia
// usar). Onde um comentário deste arquivo diz "Gerenciar", leia o painel
// da loja (plataforma/painel-previa e plataforma/servidor).
//
// Catálogo Dr. Giga — vitrine mobile-first da Dr. Giga Suplementos, no
// padrão intuitivo dos apps de loja/delivery atuais: busca fixa no topo,
// categorias do topo em carrossel de bolinhas (foto dentro, nome
// curto embaixo — estilo Under Labz, pedido do Fernando em
// 15/12/2026, sem bolinha "Geral"), produto em página própria
// com uma decisão de cada vez — sabor, quantidade,
// adicionar — barra do pedido fixa embaixo com o progresso do frete
// grátis e checkout em etapas numeradas com ajuda pelo WhatsApp.
//
// As categorias espelham a estrutura da Olist do Fernando (exportação de
// 14/12/2026) adaptada pro cliente: Proteínas, Pré-treino e Energia,
// Creatina e Aminoácidos, Perder Peso, Vitaminas e Saúde, Pré-Hormonais,
// Snacks e Acessórios, cada uma com suas subcategorias em chips. O mesmo
// produto aparece na subcategoria, na categoria principal (todas) e no
// Geral, sem duplicar cadastro. O checkout aceita cupom de desconto
// (sobre o subtotal; frete grátis calculado depois do desconto) e o
// botão final abre o WhatsApp da loja com o pedido todo organizado. No
// modo Gerenciar (completo, 15/12/2026), o dono importa a planilha da
// Olist com prévia antes de aplicar, cadastra/edita produtos com foto,
// descrição, sabores e estoque, mostra/oculta categorias, cria cupons e
// configura a loja inteira (WhatsApp, frete grátis e bairros, horário,
// aviso no topo, pagamentos aceitos, entrega/retirada, link do Asaas) —
// tudo na mão, sem depender do Muse, e tudo também como actions pra ele
// poder pedir ao Muse no chat. A página inicial segue a estrutura das
// grandes lojas adaptada ao nosso jeito direto (referência do
// Fernando: Growth, inspirado, não igual — sem home gigante):
// tarjinha fina de avisos em letreiro contínuo acima da logo e da
// busca (avisos editáveis no Gerenciar, o primeiro em destaque,
// pausa ao segurar), carrossel de banners de campanha no topo da
// vitrine (banners
// padrão com temporizador de rotação, pontinhos e arrastar pro
// lado, como nas grandes lojas; os primeiros são as artes
// aprovadas da Byopure recompostas preenchendo o card inteiro,
// sem texto por cima; cada
// banner editável no Gerenciar com destino tocável pra ofertas,
// categoria, blocos por objetivo, objetivo ou produto), faixa
// compacta de benefícios logo abaixo (frete grátis
// com valor das configurações, formas de pagamento, retirada),
// categorias, vitrine "Os 20 mais vendidos" separada (só produtos
// marcados pelo dono no Gerenciar — sem marcação, a seção não
// aparece; nenhum ranking inventado), quatro banners
// grandes de categoria clicáveis (um largo + três verticais, na
// proposta do print da Growth que o Fernando mandou em 15/12/2026,
// com arte própria preto/vermelho e fotos reais de produtos da
// base) e, mais abaixo, os
// blocos por objetivo ("Qual é o seu objetivo?") juntando produtos de
// várias categorias sem duplicar cadastro: associação automática
// pelas subcategorias (GOALS) + curadoria manual do dono no Gerenciar
// (incluir/excluir produto, mostrar/ocultar quadradinho), guardada nas
// settings pra sobreviver às reimportações da Olist. No final da
// home, dois banners grandes de parceria clicáveis pro WhatsApp da
// loja ("Seja nutricionista parceiro" e "Quero ser do time GIGA",
// na proposta do print da Growth que o Fernando mandou em
// 15/12/2026, com foto e arte próprias preto/vermelho; textos
// editáveis no Gerenciar).
//
// Página própria de produto (pedido do Fernando, 15/12/2026, no
// padrão Max Titanium/Growth): tocar num produto (card, banner ou
// sugestão da busca) abre a página dele em tela cheia, no lugar da
// vitrine — não é mais gaveta que sobe. Cada produto tem endereço
// próprio e estável (#/produto/<slug-do-nome>-<sku ou id>) pra
// compartilhar quando o site for público; o botão Compartilhar usa
// o endereço público configurado no Gerenciar > Loja (sem ele, copia
// o produto com o caminho /produto/<slug>). Voltar (botão da página
// ou histórico do navegador) retorna à vitrine/categoria/busca de
// onde veio, com posição e carrinho preservados; a logo continua
// voltando ao início. Sabor esgotado aparece esmaecido como
// indisponível (sem X nem riscado — correção do Fernando em
// 15/12/2026) e impossível de selecionar; produto todo esgotado
// ganha destaque "Produto esgotado!".
//
// Estoque no Gerenciar (pedido do Fernando, 15/12/2026, estilo
// Vendizap — fácil de mexer): aba Estoque com busca, filtro por
// categoria/subcategoria e por situação (em estoque, acabando,
// zerado, sem controle), edição direto na linha (−/+ ou digitando,
// por produto e por sabor) salvando na hora, sem botão de
// confirmar, com selo "Salvo" — zerou, a vitrine marca esgotado na
// hora. Compartilhar por produto e por categoria (botão na linha do
// Estoque, na categoria filtrada e na aba Categorias): caminho
// estável /produto/<slug> e /categoria/<chave> (a rota
// #/categoria/<chave> já abre a vitrine naquela categoria), usando o
// endereço público do Gerenciar > Loja quando ele existir. A mesma
// aba mostra o estado da sincronização com a Olist sem inventar:
// hoje é importação manual da planilha (última importação, arquivo e
// contagens reais); a integração automática é o passo 4 do roteiro.
//
// Especial Lançamentos (pedido do Fernando, 15/12/2026, a partir de
// gravação do Atacadão Maromba): seção da home depois dos banners de
// categoria (mais vendidos e lançamentos trocaram de lugar a pedido
// do Fernando em 15/12/2026), em carrossel paginado —
// setinhas nas bordas avançam/voltam de página em página (2
// produtos por vez no celular), pontinhos embaixo indicam a página
// e também são tocáveis, arrastar pro lado continua valendo. Só
// produtos marcados como lançamento no Gerenciar > Produtos
// (marcação nova, sobrevive à reimportação da Olist); sem nenhum
// marcado na vitrine, a seção não aparece. Cards são os mesmos da
// loja (selo de desconto real, preço riscado, Pix/parcelado,
// COMPRAR verde e coração de favorito no canto da foto, como na
// referência — favorito fica guardado no aparelho do cliente
// (localStorage), sem conta. Sem quantidade no título.
//
// Ofertas fora da home (decisão do Fernando, 15/12/2026, a partir
// do menu do Atacadão Maromba): a seção "Ofertas e destaques" saiu
// da página inicial e Ofertas virou atalho — item em vermelho no
// menu lateral e bolinha no carrossel de categorias do topo, os
// dois abrindo a página #/ofertas (/ofertas no site público) em
// grade. O critério é automático, sem marcação manual: só entra
// produto com desconto real acima de 15% (preço normal → preço
// promocional), ordenado do maior desconto pro menor; baixou o
// preço promocional na Olist ou no Gerenciar, entra sozinho; voltou
// o preço, sai sozinho. O selo de desconto percentual real continua
// no card em todo o site, tenha o produto 5% ou 35% de desconto.
//
// "Ver todos ›" na seção Os 20 mais vendidos (pedido do Fernando,
// 15/12/2026, padrão dos grandes sites): abre a página da seção
// inteira em grade, com endereço próprio e estável
// (#/mais-vendidos hoje, /mais-vendidos no site público). Voltar
// (botão da página ou histórico) retorna à home na posição
// guardada, com o carrinho intacto; produto aberto de dentro da
// seção volta pra seção, também na posição guardada.
//
// Menu lateral de categorias (pedido do Fernando, 15/12/2026, no
// padrão Growth/Max Titanium): logo centralizada no topo, botão
// sanduíche no cantinho esquerdo (Gerenciar/carrinho à direita,
// busca logo abaixo) abre
// uma gaveta deslizante com logo da loja, atalhos no topo
// espelhando a barra do rodapé (Whey, Ofertas em vermelho — página
// de descontos acima de 15% —, Objetivos e os 20 mais vendidos,
// este só se houver marcados), categorias com ícone de linha
// genérico, estilo Growth (as bolinhas do topo da home continuam
// com foto de produto) — tocar numa categoria expande as
// subcategorias ali mesmo (modelo Growth), com "Ver tudo em
// [Categoria]" como primeira opção pra abrir todos os produtos
// dela; o atalho Objetivos expande do mesmo jeito, mostrando os
// 4 objetivos ali mesmo na gaveta (pedido do Fernando,
// 15/12/2026 — nada de levar pros banners da home), e tocar num
// objetivo abre a página dele — e "Falar com a
// loja" no fim. É só adição — letreiro, tarjinha, banners, blocos de
// categoria, objetivos, busca e botões verdes COMPRAR continuam como
// estavam; tocar num item da gaveta fecha e navega pra seção, com o
// carrinho preservado. No desktop vale o mesmo botão/gaveta.
//
// Barra de navegação fixa no rodapé (pedido do Fernando, 15/12/2026,
// a partir do print da Growth e de dois esboços aprovados): no
// celular, barra fina sempre visível com Início, Whey, Ofertas,
// Categorias e Objetivos (ícone + nome, item da página atual
// em vermelho — o Whey, carro-chefe da loja, entrou no lugar do
// Menu, que já mora no sanduíche do cabeçalho, como na Growth).
// Início volta pra home (mesmo caminho da logo), Whey abre
// Proteínas > Whey Protein direto nos filtros/produtos, com
// salto instantâneo sem parar nas bolinhas do topo (correção
// pedida pelo Fernando em 15/12/2026), Ofertas abre a página
// #/ofertas, Categorias abre a gaveta lateral e Objetivos abre a
// mesma
// gaveta já com os objetivos expandidos (pedido do Fernando,
// 15/12/2026 — sem rolar a home até os banners). Regra combinada
// com ele: uma barra de cada vez — carrinho
// vazio mostra a navegação; com item no carrinho, ela some e entra
// a barra do pedido (itens, total, FINALIZAR); esvaziou/finalizou,
// volta a navegação. O respiro no fim das páginas (pb-44) já cobre
// as duas, nada fica tampado. No desktop a barra some (cabeçalho,
// bolinhas e gaveta já dão os mesmos caminhos).
//
// Frete por raio/faixas (decisão do Fernando, 15/12/2026): frete
// grátis a partir de R$100 para Candeias, Piedade e Boa Viagem, ou
// num raio de até 10 km da loja. No Gerenciar > Loja ele configura
// origem (CEP/endereço/coordenadas), bairros nomeados, faixas por
// quilometragem (taxa, mínimo pro grátis, prazo, mostrar/ocultar) e
// métodos de envio (entrega própria, retirada e integrações como
// SuperFrete/Melhor Envio, chave só no servidor). No checkout, o
// bairro nomeado vale a primeira faixa; senão a distância estimada
// em linha reta do CEP do cliente (BrasilAPI) escolhe a faixa; fora
// das faixas ou sem cálculo, "a confirmar no WhatsApp" sem travar a
// compra. A mesma regra roda no servidor ao registrar o pedido.
import { useCallback, useEffect, useMemo, useRef, useState, type CSSProperties } from "react";
import { useQuery } from "@tanstack/react-query";
import { ArrowRight, Check, Copy, Heart, Menu, Package, Search, Share2, ShoppingCart, Truck, X, type LucideIcon } from "lucide-react";
import { ClubeSheet } from "./Clube";
import { abrirClube } from "./shim/clube";
import { abrirJanelaDesconto, JanelaDesconto, letreiroDaJanela } from "./JanelaDesconto";
import { useClube } from "./shim/clube-react";
import { setFailureNoticeText } from "./shim/sdk-client";
import { api } from "./api";
import { cartMath, effectivePrice, formatKm, pixDiscountFor, setQtyDiscountConfig, skuCovered, stripBaseCents, visibleShippingBands } from "./contas";
import { buildSearchIndex, searchCatalog, type SearchOutcome } from "./search";
import { flyToCart } from "./shim/cart-fly";
import { buzz, confetti, heartBurst } from "./shim/delight";
import { setPreselect } from "./shim/novidades";
import {
  brl, buildListMessage, type CartLine, type Category, categoryKeysOf, COUPON_INFO_KEY, flavorImage, flavorOptions, flavorStock, formatCpf, formatPhoneBR,
  freeShippingTarget, inStorefront, isCurrentSub, isOutOfStock, isValidCpf, type MainCategoryKey, PARTNER, PARTNER_ON, PARTNER_VIEW_KEY, type Product, productImage,
  readDeviceOrders, readPartnerParam, savedCepShipping, type SavedCouponInfo, setPartnerConfig, type Settings, sheetHistory, startCouponLink, startPartnerVisit,
  TAXONOMY, useBackLayer, useSavedCep, visitPrice, whatsappLinkProps, whatsappUrl,
} from "./comum";
import { POLITICA_HASH, PoliticaPrivacidade } from "./Rodape";
import { CartSheet, esquecerEscolhaEntrega } from "./Carrinho";
import { categoryLabelOf, productSlug, slugify } from "./cartao";
import {
  type BottomNavKey, type CatalogNavState, logoDrGiga, type MenuNavRequest, routeHash, routeUrl, type SectionRoute, WhatsAppGlyph,
} from "./navegacao";
import { clearBrandFilter } from "./Marcas";
import { ligarTema, saudacaoVencida } from "./temas";
import {
  ArrivedSheet, BottomNavBar, CartReminder, CategoryDrawer, MarqueeStrip, readCartReminderConfig, ShippingTopStrip,
} from "./Topo";
import {
  PartnerPage,
} from "./Parceria";
import {
  CatalogView,
} from "./Vitrine";

// Fotos dos banners de parceria do final da home (banco de imagem
// Pexels, cópias próprias em assets/parceria/ — procedência no
// DATA-PLAN.md): nutricionista sorrindo com legumes e atleta de
// regata preta com luz vermelha, sem as pessoas da Growth.
const imgParceriaNutricionista = "c/369.webp";
const imgParceriaTimeGiga = "c/370.webp";

setFailureNoticeText(() => "Algo não saiu como esperado. Tente de novo.");

type Appearance = Settings["appearance"];

// Aparência editável (Gerenciar > Loja > Aparência): padrão Dr.
// Giga enquanto as settings não chegam. O texto sobre cada fundo
// escolhido se ajusta sozinho — preto ou branco, o que contrastar
// mais — pra cor nova não quebrar a leitura.
const DEFAULT_APPEARANCE: Appearance = {
  // Botões de compra verdes "COMPRAR" no padrão Growth (pedido do
  // Fernando em 15/12/2026); o destaque segue vermelho nos selos.
  buttonColor: "#00a651",
  accentColor: "#d90429",
  // Topo preto (teste pedido pelo Fernando em 15/12/2026): ícones e
  // textos brancos automáticos, logo oficial transparente destacando.
  headerBg: "#000000",
  benefitsBg: "#f7f5f2",
  // Letreiro branco com texto preto e raio vermelho (pedido do
  // Fernando em 15/12/2026, pra contrastar com o cabeçalho preto).
  marqueeBg: "#ffffff",
};

function hexLuminance(hex: string): number {
  const channel = (value: number) => {
    const c = value / 255;
    return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
  };
  const r = channel(parseInt(hex.slice(1, 3), 16));
  const g = channel(parseInt(hex.slice(3, 5), 16));
  const b = channel(parseInt(hex.slice(5, 7), 16));
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

function contrastRatio(a: string, b: string): number {
  const la = hexLuminance(a);
  const lb = hexLuminance(b);
  return (Math.max(la, lb) + 0.05) / (Math.min(la, lb) + 0.05);
}

function readableTextOn(bg: string): string {
  return contrastRatio(bg, "#111111") >= contrastRatio(bg, "#ffffff")
    ? "#111111"
    : "#ffffff";
}

function appearanceVars(appearance: Appearance): Record<string, string> {
  const headerText = readableTextOn(appearance.headerBg);
  return {
    "--accent": appearance.accentColor,
    "--button": appearance.buttonColor,
    "--header-bg": appearance.headerBg,
    "--header-text": headerText,
    // Borda dos botões do topo acompanha o fundo: clarinha sobre o
    // preto, cinza padrão sobre fundo claro.
    "--header-border":
      headerText === "#ffffff" ? "rgba(255,255,255,0.22)" : "#e8e4de",
    "--benefits-bg": appearance.benefitsBg,
    "--benefits-text": readableTextOn(appearance.benefitsBg),
    "--marquee-bg": appearance.marqueeBg,
    "--marquee-text": readableTextOn(appearance.marqueeBg),
  };
}

function readCouponInfo(): SavedCouponInfo | null {
  try {
    const raw = window.localStorage.getItem(COUPON_INFO_KEY);
    if (!raw) return null;
    const v = JSON.parse(raw);
    return v && typeof v.discountValue === "number" ? v : null;
  } catch {
    return null;
  }
}

function useSavedCouponInfo(): SavedCouponInfo | null {
  const [info, setInfo] = useState<SavedCouponInfo | null>(() => readCouponInfo());
  useEffect(() => {
    const update = () => setInfo(readCouponInfo());
    window.addEventListener(COUPON_INFO_KEY, update);
    window.addEventListener("storage", update);
    return () => {
      window.removeEventListener(COUPON_INFO_KEY, update);
      window.removeEventListener("storage", update);
    };
  }, []);
  return info;
}

function findProductBySlug(products: Product[], slug: string): Product | null {
  const exact = products.find((p) => productSlug(p) === slug);
  if (exact) return exact;
  // Nome editado depois do link compartilhado: o sufixo (SKU ou id)
  // ainda aponta pro produto certo.
  const bySku = products.find(
    (p) => p.sku && slug.endsWith(`-${slugify(p.sku)}`),
  );
  if (bySku) return bySku;
  const idMatch = /-(\d+)$/.exec(slug);
  if (idMatch) {
    return products.find((p) => p.id === Number(idMatch[1])) ?? null;
  }
  return null;
}

// A rota do produto mora no hash (#/produto/<slug>): funciona dentro
// do Muse hoje e vira o caminho /produto/<slug> no site público,
// sem mudar o slug. Sem hash de produto = vitrine.
function parseProductHash(): string | null {
  const match = /^#produto-(.+)$/.exec(routeHash());
  // Link antigo do site (#produto-7): só o número do produto.
  if (match?.[1] && /^\d+$/.test(match[1])) return `produto-${match[1]}`;
  if (!match?.[1]) return null;
  try {
    return decodeURIComponent(match[1]);
  } catch {
    return match[1];
  }
}

// Endereço próprio de cada categoria, no mesmo padrão do produto:
// /categoria/<chave> — chave da categoria principal (proteinas) ou
// da subcategoria (proteinas-whey). A rota #/categoria/<chave> abre
// a vitrine direto naquela prateleira; no site público vira o
// caminho /categoria/<chave>, sem mudar a chave.
function parseCategoryHash(): {
  mainKey: MainCategoryKey;
  subcategory?: Category;
} | null {
  const match = /^#categoria-(.+)$/.exec(routeHash());
  if (!match?.[1]) return null;
  let key = match[1];
  try {
    key = decodeURIComponent(key);
  } catch {
    // Chave como veio no endereço.
  }
  const main = TAXONOMY.find((m) => m.key === key);
  if (main) return { mainKey: main.key };
  const owner = TAXONOMY.find((m) =>
    m.subcategories.some((sub) => sub.key === key),
  );
  if (owner) return { mainKey: owner.key, subcategory: key as Category };
  return null;
}

function parseSectionHash(): SectionRoute | null {
  const match = /^#(mais-vendidos|ofertas|favoritos|marcas|avaliar|marca-[a-z0-9-]+)$/.exec(routeHash());
  return match?.[1] ? (match[1] as SectionRoute) : null;
}

// Tarjinha de benefícios abaixo do banner, decisão do Fernando:
// estática, fina e elegante, só com as condições de pagamento
// ("5% de desconto no Pix" e "Até 3x sem juros") — o frete grátis
// já está no letreiro de cima e não se repete aqui. Fundo claro
// neutro (editável na Aparência), uma linha só, ícone pequeno +
// texto curto com divisória. Se o dono adicionar itens no
// Gerenciar e não couber, a linha quebra centrada em vez de rolar.
function BenefitsStrip({
  items,
}: {
  items: { icon: LucideIcon; text: string }[];
}) {
  return (
    <div
      role="region"
      aria-label={`Benefícios da loja: ${items.map((item) => item.text).join(". ")}`}
      className="flex min-h-9 flex-wrap items-center justify-center gap-y-1 rounded-full border border-[#e8e4de] bg-[var(--benefits-bg)] px-4 py-1.5"
    >
      {items.map((item, index) => {
        const Icon = item.icon;
        return (
          <span key={item.text} className="flex items-center whitespace-nowrap">
            <span className="flex items-center gap-1.5 text-[12.5px] font-semibold text-[var(--benefits-text)]">
              <Icon size={15} strokeWidth={2} className="shrink-0 text-[var(--accent)]" aria-hidden />
              {item.text}
            </span>
            {index < items.length - 1 && (
              <span aria-hidden className="mx-5 h-3.5 w-px shrink-0 bg-[var(--benefits-text)] opacity-25" />
            )}
          </span>
        );
      })}
    </div>
  );
}

// O botão do WhatsApp flutua por cima da vitrine e às vezes parava bem em cima de um COMPRAR (28/12/2026). Enquanto houver um
// botão de compra embaixo dele ele some, e volta quando a tela para num lugar livre. Olha só os pontos do próprio botão.
function useCoversBuyButton() {
  const [el, setEl] = useState<HTMLElement | null>(null);
  const [covers, setCovers] = useState(false);
  useEffect(() => {
    if (!el) return;
    let timer = 0, last = 0;
    const look = () => {
      timer = 0;
      last = Date.now();
      const r = el.getBoundingClientRect(), m = 6;
      const xs = [r.left - m, (r.left + r.right) / 2, Math.min(r.right + m, window.innerWidth - 1)];
      const ys = [r.top - m, (r.top + r.bottom) / 2, Math.min(r.bottom + m, window.innerHeight - 1)];
      const hit = xs.some((x) => ys.some((y) => document.elementsFromPoint(x, y).some((n) => n.closest("[data-comprar]"))));
      setCovers(hit);
    };
    // No máximo uma conferida a cada 100 ms, e sempre uma no fim da rolagem.
    const soon = () => {
      if (!timer) timer = window.setTimeout(look, Math.max(0, 100 - (Date.now() - last)));
    };
    look();
    const slow = window.setInterval(soon, 1000); // a lista muda sem rolar (filtro, fotos, carrinho)
    window.addEventListener("scroll", soon, { capture: true, passive: true });
    window.addEventListener("resize", soon);
    return () => {
      window.clearTimeout(timer);
      window.clearInterval(slow);
      window.removeEventListener("scroll", soon, { capture: true });
      window.removeEventListener("resize", soon);
    };
  }, [el]);
  return [setEl, covers] as const;
}

// "Seu carrinho está te esperando" (Fernando aprovou 21/12/2026):
// quem volta ao site com itens no carrinho de uma visita anterior vê,
// uma vez por visita, um cartão discreto acima da barra do pedido com
// as fotos, o total no Pix e "Continuar compra". Some sozinho depois de
// alguns segundos, no X ou ao mexer no carrinho. Controle no painel:
// config.carrinhoEspera {ativo, minutos, titulo}.
const CART_TS_KEY = "drgiga-carrinho-ts";

export function App() {
  const catalog = useQuery({ queryKey: ["catalog"], queryFn: () => api.listCatalog({}) });
  const [search, setSearch] = useState("");
  const [searchFocused, setSearchFocused] = useState(false);
  // Carrinho guardado no aparelho (como nas grandes lojas): fechou a
  // aba ou recarregou, os itens continuam lá. Some quando o pedido é
  // enviado.
  const [cart, setCart] = useState<CartLine[]>(() => {
    try {
      const raw = window.localStorage.getItem("drgiga-carrinho");
      const parsed = raw ? (JSON.parse(raw) as unknown) : [];
      return Array.isArray(parsed)
        ? parsed.filter(
            (l): l is CartLine =>
              typeof l === "object" &&
              l !== null &&
              typeof (l as CartLine).productId === "number" &&
              typeof (l as CartLine).qty === "number" &&
              typeof (l as CartLine).key === "string",
          )
        : [];
    } catch {
      return [];
    }
  });
  // Voltou do WhatsApp/recarregou com a entrada do pedido no histórico:
  // ela vira uma entrada comum (o pedido não está aberto).
  useEffect(() => {
    if ((window.history.state as { drgigaSheet?: string } | null)?.drgigaSheet)
      window.history.replaceState(null, "", window.location.href);
  }, []);
  // Lembrete do carrinho: decide ao abrir o site se o carrinho é de
  // uma visita anterior (mexido há mais de N minutos).
  const [cartReminderEligible] = useState(() => {
    try {
      const ts = Number(window.localStorage.getItem(CART_TS_KEY) || 0);
      return cart.length > 0 && (!ts || Date.now() - ts > 60_000);
    } catch {
      return false;
    }
  });
  // Página do parceiro: aberta pelo link; "Ver a loja completa" sai dela (o cupom continua).
  const [partnerView, setPartnerView] = useState(() => {
    startPartnerVisit();
    startCouponLink();
    try {
      return !!readPartnerParam() || window.sessionStorage.getItem(PARTNER_VIEW_KEY) === "1";
    } catch {
      return !!readPartnerParam();
    }
  });
  const [partnerGoal, setPartnerGoal] = useState("todos");
  const cartReminderTsRef = useRef<number>(0);
  if (cartReminderTsRef.current === 0) {
    try {
      cartReminderTsRef.current = Number(window.localStorage.getItem(CART_TS_KEY) || 0) || 1;
    } catch {
      cartReminderTsRef.current = 1;
    }
  }
  const cartFirstSave = useRef(true);
  useEffect(() => {
    try {
      window.localStorage.setItem("drgiga-carrinho", JSON.stringify(cart));
      if (cart.length === 0) esquecerEscolhaEntrega();
      if (cartFirstSave.current) cartFirstSave.current = false;
      else window.localStorage.setItem(CART_TS_KEY, String(Date.now()));
    } catch {
      /* aparelho sem espaço: segue sem guardar */
    }
  }, [cart]);
  // Favoritos do coração nos cards: guardados no aparelho do cliente
  // (localStorage), sem conta nem login. O estado mora aqui porque o
  // cabeçalho mostra o contador e abre a página #/favoritos; a
  // vitrine recebe a lista e o alternar por prop.
  const [favorites, setFavorites] = useState<ReadonlySet<number>>(() => {
    try {
      const raw = window.localStorage.getItem("drgiga-favoritos");
      const ids = raw ? (JSON.parse(raw) as unknown) : [];
      return new Set(
        Array.isArray(ids) ? ids.filter((id): id is number => typeof id === "number") : [],
      );
    } catch {
      return new Set();
    }
  });
  const favoritesRef = useRef(favorites);
  favoritesRef.current = favorites;
  const toggleFavorite = useCallback((product: Product) => {
    if (!favoritesRef.current.has(product.id)) heartBurst();
    setFavorites((prev) => {
      const next = new Set(prev);
      if (next.has(product.id)) next.delete(product.id);
      else next.add(product.id);
      try {
        window.localStorage.setItem("drgiga-favoritos", JSON.stringify([...next]));
      } catch {
        // Sem armazenamento no aparelho, vale só nesta visita.
      }
      return next;
    });
  }, []);
  const [cartOpen, setCartOpen] = useState(false);
  // Lista recebida pelo link #lista-… (alguém mandou o carrinho).
  const [receivedList, setReceivedList] = useState<string | null>(() => readListHash());
  useEffect(() => {
    const onHash = () => {
      const t = readListHash();
      if (t) setReceivedList(t);
    };
    window.addEventListener("hashchange", onHash);
    return () => window.removeEventListener("hashchange", onHash);
  }, []);
  const closeReceivedList = () => {
    setReceivedList(null);
    if (/^#lista-/.test(window.location.hash))
      window.history.replaceState(null, "", window.location.pathname + window.location.search);
  };
  const [notice, setNotice] = useState("");
  // Trocar a chave remonta a vitrine no estado inicial (Geral, sem
  // subcategoria nem produto aberto) — é o "voltar ao início" da logo.
  const [homeKey, setHomeKey] = useState(0);
  // Menu lateral de categorias: a gaveta abre pelo botão sanduíche ao
  // lado da logo; tocar num item fecha a gaveta e manda o pedido de
  // navegação pra vitrine (que guarda aba/subcategoria/objetivo). O
  // carrinho mora aqui fora e não é tocado pela navegação.
  const [drawerOpen, setDrawerOpen] = useState(false);
  // Como a gaveta nasce: pelo "Objetivos" da barra do rodapé ela já
  // abre com os objetivos expandidos; pelo sanduíche/Categorias,
  // do jeito normal.
  const [drawerObjectivesExpanded, setDrawerObjectivesExpanded] =
    useState(false);
  const openDrawer = (objectivesExpanded = false) => {
    setDrawerObjectivesExpanded(objectivesExpanded);
    setDrawerOpen(true);
  };
  const [menuNavRequest, setMenuNavRequest] = useState<MenuNavRequest | null>(
    null,
  );
  // Link de categoria compartilhado (#/categoria/<chave>): a vitrine
  // já nasce naquela prateleira. Limpa quando a pessoa volta ao
  // início pela logo ou navega pela gaveta, pra remontagem da
  // vitrine não ressuscitar a categoria do link.
  const [initialCategory, setInitialCategory] = useState(() =>
    parseCategoryHash(),
  );
  const [catalogNav, setCatalogNav] = useState<CatalogNavState>({
    tab: "geral",
    subcategory: "todas",
    goalKey: null,
  });
  // Cópia em ref pro onNavigate (registrado uma vez só) saber qual
  // categoria a vitrine já mostra.
  const catalogNavRef = useRef<CatalogNavState>({
    tab: "geral",
    subcategory: "todas",
    goalKey: null,
  });
  const handleCatalogNavChange = useCallback((nav: CatalogNavState) => {
    catalogNavRef.current = nav;
    setCatalogNav((prev) =>
      prev.tab === nav.tab &&
      prev.subcategory === nav.subcategory &&
      prev.goalKey === nav.goalKey
        ? prev
        : nav,
    );
  }, []);

  // Página própria do produto: a rota é o slug no hash
  // (#/produto/<slug>), com histórico de verdade — abrir empilha,
  // voltar (botão da página ou do navegador) desempilha e retorna à
  // vitrine/categoria/busca de onde veio, com a posição de rolagem
  // guardada e o carrinho intacto (ele mora aqui fora). Link direto
  // pra um produto já abre na página dele.
  const [productRouteSlug, setProductRouteSlug] = useState<string | null>(
    () => parseProductHash(),
  );
  const productRouteSlugRef = useRef(productRouteSlug);
  const catalogScrollRef = useRef(0);
  // Verdadeiro quando a entrada atual do produto foi empilhada por
  // nós (há uma vitrine atrás no histórico pra onde voltar).
  const productPushedRef = useRef(false);
  // Página de seção ("Ver todos" de Ofertas/Mais vendidos): rota no
  // hash (#/ofertas, #/mais-vendidos), mesmo padrão da página do
  // produto — abrir empilha, voltar desempilha e restaura a posição
  // da home; produto aberto de dentro da seção volta pra ela, na
  // posição guardada da seção. Carrinho mora aqui fora, intacto.
  const [sectionRoute, setSectionRoute] = useState<SectionRoute | null>(() =>
    parseSectionHash(),
  );
  const sectionRouteRef = useRef(sectionRoute);
  // Posição de cada seção: de uma marca para "todas as marcas" e de volta, cada página volta no lugar dela.
  const sectionScrollRef = useRef<Record<string, number>>({});
  const sectionPushedRef = useRef(false);
  const getScroller = () =>
    document.querySelector<HTMLElement>("[data-generated-space-root]") ??
    document.scrollingElement;
  const scrollCatalogTo = (top: number) => {
    // Dois quadros: a página nova (produto ou vitrine) precisa
    // renderizar antes de rolar, senão o navegador desfaz a rolagem
    // ao trocar o conteúdo. O timer é reserva pra quando o quadro
    // de animação atrasa (aba em segundo plano): a posição certa
    // vale do mesmo jeito.
    const apply = () => {
      const scroller = getScroller();
      if (scroller) scroller.scrollTop = top;
    };
    requestAnimationFrame(() => requestAnimationFrame(apply));
    window.setTimeout(apply, 90);
  };
  const openProduct = (product: Product) => {
    const slug = productSlug(product);
    if (productRouteSlugRef.current === slug) return;
    try {
      if (productRouteSlugRef.current) {
        // Já numa página de produto (ex.: sugestão da busca): troca
        // o endereço sem empilhar outra entrada.
        window.history.replaceState({ drgigaProduct: slug }, "", routeUrl(`#produto-${slug}`));
      } else {
        const scroller = getScroller();
        if (scroller) {
          // Produto aberto de dentro de uma seção volta pra seção:
          // guarda a posição dela, não a da home.
          if (sectionRouteRef.current) {
            sectionScrollRef.current[sectionRouteRef.current] = scroller.scrollTop;
          } else {
            catalogScrollRef.current = scroller.scrollTop;
          }
        }
        window.history.pushState({ drgigaProduct: slug }, "", routeUrl(`#produto-${slug}`));
        productPushedRef.current = true;
      }
    } catch {
      // Sem histórico disponível, a navegação continua pelo estado.
    }
    productRouteSlugRef.current = slug;
    setProductRouteSlug(slug);
    setDrawerOpen(false);
    setSearchFocused(false);
    if (document.activeElement instanceof HTMLElement) {
      document.activeElement.blur();
    }
    scrollCatalogTo(0);
  };
  // Fecha a página do produto sem usar o botão voltar: "push" quando
  // a navegação é um destino novo (gaveta de categorias — o voltar
  // do navegador retorna ao produto, como num site normal) e
  // "replace" quando é correção de rota (busca nova, logo).
  const closeProductRoute = (mode: "push" | "replace") => {
    if (!productRouteSlugRef.current) return;
    try {
      if (mode === "push") window.history.pushState(null, "", routeUrl("#inicio"));
      else window.history.replaceState(null, "", routeUrl("#inicio"));
    } catch {
      // Sem histórico disponível, a navegação continua pelo estado.
    }
    productRouteSlugRef.current = null;
    setProductRouteSlug(null);
    if (mode === "replace") productPushedRef.current = false;
  };
  const backFromProduct = () => {
    if (productPushedRef.current) {
      window.history.back();
      return;
    }
    // Chegou direto pelo link do produto: voltar cai na vitrine.
    closeProductRoute("replace");
    scrollCatalogTo(catalogScrollRef.current);
  };
  // "Ver todos" de uma seção da home: empilha a página da seção
  // inteira, guardando a posição da home pra volta.
  const openSection = (section: SectionRoute) => {
    if (sectionRouteRef.current === section && !productRouteSlugRef.current) {
      return;
    }
    const scroller = getScroller();
    if (scroller && !productRouteSlugRef.current) {
      if (sectionRouteRef.current) sectionScrollRef.current[sectionRouteRef.current] = scroller.scrollTop;
      else catalogScrollRef.current = scroller.scrollTop;
    }
    try {
      window.history.pushState({ drgigaSection: section }, "", routeUrl(`#${section}`));
      sectionPushedRef.current = true;
    } catch {
      // Sem histórico disponível, a navegação continua pelo estado.
    }
    sectionRouteRef.current = section;
    setSectionRoute(section);
    // Atalho de Ofertas (gaveta/bolinha/banner) também vale de
    // dentro da página de um produto: a seção toma o lugar dela e o
    // voltar do navegador retorna ao produto.
    productRouteSlugRef.current = null;
    setProductRouteSlug(null);
    sectionScrollRef.current[section] = 0;
    clearBrandFilter(section);
    setDrawerOpen(false);
    setSearchFocused(false);
    if (document.activeElement instanceof HTMLElement) {
      document.activeElement.blur();
    }
    scrollCatalogTo(0);
  };
  const backFromSection = () => {
    if (sectionPushedRef.current) {
      window.history.back();
      return;
    }
    // Chegou direto pelo link da seção: voltar cai na vitrine.
    try {
      window.history.replaceState(null, "", routeUrl("#inicio"));
    } catch {
      // Sem histórico disponível, a navegação continua pelo estado.
    }
    sectionRouteRef.current = null;
    setSectionRoute(null);
    scrollCatalogTo(catalogScrollRef.current);
  };
  // Fecha produto e/ou seção de uma vez (gaveta, busca nova, logo):
  // "push" = destino novo no histórico (voltar retorna), "replace" =
  // correção de rota.
  const clearRoutes = (mode: "push" | "replace") => {
    if (!productRouteSlugRef.current && !sectionRouteRef.current) return;
    try {
      if (mode === "push") window.history.pushState(null, "", routeUrl("#inicio"));
      else window.history.replaceState(null, "", routeUrl("#inicio"));
    } catch {
      // Sem histórico disponível, a navegação continua pelo estado.
    }
    productRouteSlugRef.current = null;
    setProductRouteSlug(null);
    sectionRouteRef.current = null;
    setSectionRoute(null);
    if (mode === "replace") {
      productPushedRef.current = false;
      sectionPushedRef.current = false;
    }
  };
  // Voltar/avançar do navegador (e edição manual do hash) mandam na
  // rota: produto sobe pro topo, vitrine restaura a posição guardada.
  useEffect(() => {
    const onNavigate = (ev?: Event) => {
      // Voltar dentro do pedido aberto é do pedido (CartSheet), não
      // muda a página de trás.
      if (ev && sheetHistory.handled === ev) return;
      // A política abre por cima da página: não é troca de rota.
      if (window.location.hash === POLITICA_HASH) return;
      const category = parseCategoryHash();
      const slug = parseProductHash();
      const section = parseSectionHash();
      const prevSlug = productRouteSlugRef.current;
      const prevSection = sectionRouteRef.current;
      // Guarda a rolagem da superfície que está saindo, antes da
      // troca de conteúdo: seção guarda a dela, vitrine a dela.
      const scroller = getScroller();
      if (scroller && !prevSlug) {
        if (prevSection && prevSection !== section) {
          sectionScrollRef.current[prevSection] = scroller.scrollTop;
        } else if (!prevSection && (section || slug)) {
          catalogScrollRef.current = scroller.scrollTop;
        }
      }
      // Voltar de um produto pra categoria que já está aberta atrás dele
      // (o endereço da categoria acompanha a vitrine): não refaz a
      // navegação, mantém filtro, ordem e o lugar onde a pessoa estava.
      const nav = catalogNavRef.current;
      const sameCategory =
        !!category &&
        !nav.goalKey &&
        nav.tab === category.mainKey &&
        nav.subcategory === (category.subcategory ?? "todas");
      if (category && !sameCategory) {
        setInitialCategory(category);
        setMenuNavRequest((prev) => ({
          seq: (prev?.seq ?? 0) + 1,
          kind: category.subcategory ? "subcategoria" : "categoria",
          mainKey: category.mainKey,
          subcategory: category.subcategory,
        }));
      }
      productRouteSlugRef.current = slug;
      setProductRouteSlug(slug);
      // Produto por cima de uma seção mantém a seção atrás dele:
      // voltar do produto cai na seção, na posição guardada dela.
      const nextSection = slug ? prevSection : section;
      sectionRouteRef.current = nextSection;
      setSectionRoute(nextSection);
      scrollCatalogTo(
        slug || (category && !sameCategory)
          ? 0
          : nextSection
            ? (sectionScrollRef.current[nextSection] ?? 0)
            : catalogScrollRef.current,
      );
    };
    window.addEventListener("popstate", onNavigate);
    window.addEventListener("hashchange", onNavigate);
    return () => {
      window.removeEventListener("popstate", onNavigate);
      window.removeEventListener("hashchange", onNavigate);
    };
    // Só registra uma vez; lê/escreve refs, não estado velho.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  // Digitar na busca estando na página do produto volta pra vitrine
  // com os resultados — a busca nunca fica escondida atrás da página.
  const handleSearchChange = (value: string) => {
    // Começou a buscar rolado no meio da home: vai pro topo no mesmo
    // quadro em que os resultados aparecem (sem pular no meio da lista).
    if (value.trim().length >= 2 && window.scrollY > 0) window.scrollTo(0, 0);
    setSearch(value);
    if (productRouteSlugRef.current || sectionRouteRef.current) {
      clearRoutes("replace");
    }
  };

  const navigateFromDrawer = (request: Omit<MenuNavRequest, "seq">) => {
    setDrawerOpen(false);
    setInitialCategory(null);
    if (request.kind === "ofertas" || request.kind === "favoritos") {
      // Ofertas e Favoritos são páginas próprias (#/ofertas,
      // #/favoritos): o atalho da gaveta abre direto, limpando a
      // busca pra volta cair na vitrine, não em resultado velho.
      setSearch("");
      setSearchFocused(false);
      openSection(request.kind);
      return;
    }
    if (request.kind === "marca") {
      const section: SectionRoute = request.brandSlug ? `marca-${request.brandSlug}` : "marcas";
      setSearch("");
      setSearchFocused(false);
      if (sectionRouteRef.current === section && !productRouteSlugRef.current) scrollCatalogTo(0);
      else openSection(section);
      return;
    }
    // Da página do produto ou de uma seção, a gaveta leva pra
    // categoria como destino novo no histórico (voltar retorna).
    clearRoutes("push");
    setMenuNavRequest((prev) => ({ ...request, seq: (prev?.seq ?? 0) + 1 }));
  };

  // Barra de navegação do rodapé: Whey abre Proteínas > Whey
  // Protein direto nos filtros/produtos, com salto instantâneo
  // sem passar pela home nem parar nas bolinhas do topo (mesmo
  // destino e mesmo salto da subcategoria na gaveta; correção
  // pedida pelo Fernando em 15/12/2026), Ofertas abre a página
  // #/ofertas
  // (já estando nela, só sobe pro topo) e Objetivos abre a gaveta
  // lateral já com os objetivos expandidos (pedido do Fernando,
  // 15/12/2026 — sem rolar a home até os banners; a página onde o
  // cliente está fica atrás da gaveta, e tocar num objetivo navega
  // pra página dele). Whey/Ofertas valem também de dentro da
  // página de um produto ou de uma seção, como destino novo no
  // histórico, com a busca ativa limpa; o carrinho não é tocado (a
  // barra só aparece com ele vazio, de qualquer forma).
  const goToWhey = () => {
    setDrawerOpen(false);
    setInitialCategory(null);
    setSearch("");
    setSearchFocused(false);
    clearRoutes("push");
    setMenuNavRequest((prev) => ({
      seq: (prev?.seq ?? 0) + 1,
      kind: "subcategoria",
      mainKey: "proteinas",
      subcategory: "proteinas-whey",
    }));
  };
  const goToOffers = () => {
    if (sectionRouteRef.current === "ofertas" && !productRouteSlugRef.current) {
      scrollCatalogTo(0);
      return;
    }
    setSearch("");
    setSearchFocused(false);
    openSection("ofertas");
  };
  const goToObjectives = () => {
    setSearchFocused(false);
    openDrawer(true);
  };

  const products = catalog.data?.products ?? [];
  const settings = catalog.data?.settings;
  setPartnerConfig((settings as { partnerCoupons?: unknown } | undefined)?.partnerCoupons);
  setQtyDiscountConfig((settings as { qtyDiscount?: unknown } | undefined)?.qtyDiscount ?? null);
  // Busca inteligente (search.ts): entende erro de digitação, sinônimo e
  // termo fora de ordem. O índice é montado uma vez por catálogo carregado.
  const searchIndex = useMemo(
    () =>
      buildSearchIndex(
        (settings ? products.filter((p) => inStorefront(p, settings)) : [])
          .map((p) => ({ ...p, categoryLabel: categoryLabelOf(p.category), categoryKeys: categoryKeysOf(p) })),
      ),
    [products, settings],
  );
  const searchOutcome = useMemo<SearchOutcome<Product & { categoryLabel: string }> | null>(
    () => {
      if (!search.trim()) return null;
      const outcome = searchCatalog(searchIndex, search, settings?.searchNeeds !== false);
      // Esgotado vai pro fim, como no resto da loja (regra do Fernando):
      // ordenação estável, então a relevância da busca continua valendo
      // entre os disponíveis e entre os esgotados. Vale pras sugestões
      // enquanto digita e pra página de resultados.
      const results = [...outcome.results].sort(
        (a, b) => Number(isOutOfStock(a.product)) - Number(isOutOfStock(b.product)),
      );
      return { ...outcome, results };
    },
    [searchIndex, search, settings],
  );
  const searchSuggestions =
    searchFocused && !productRouteSlug && search.trim().length >= 2 && searchOutcome
      ? searchOutcome.results.slice(0, 4)
      : [];
  // Produto da página aberta: resolvido pelo slug entre os produtos
  // da vitrine. Slug que não resolve (produto saiu da vitrine ou link
  // errado) vira página "não encontrado", nunca tela quebrada.
  const productPageProduct =
    productRouteSlug && settings
      ? (() => {
          const found = findProductBySlug(products, productRouteSlug);
          return found && inStorefront(found, settings) ? found : null;
        })()
      : null;
  const productNotFound =
    productRouteSlug !== null &&
    catalog.data !== undefined &&
    productPageProduct === null;
  const cartCount = cart.reduce((sum, line) => sum + line.qty, 0);
  const cartItems = useMemo(
    () =>
      cart.flatMap((line) => {
        const product = products.find((p) => p.id === line.productId);
        return product ? [{ product, flavor: line.flavor, qty: line.qty }] : [];
      }),
    [cart, products],
  );
  const cartTotal = useMemo(() => cartMath(cartItems, null, () => 0).totalCents, [cartItems]);
  // Base do frete grátis: produtos depois do cupom (sem o Pix).
  const savedCouponInfo = useSavedCouponInfo();
  const partnerInfo = PARTNER && PARTNER_ON ? PARTNER : null;
  const pedidoAtual = useMemo(() => {
    const cupom: SavedCouponInfo | null =
      savedCouponInfo ?? (partnerInfo ? { discountType: "percent", discountValue: partnerInfo.pct, minSubtotalCents: null, skus: partnerInfo.skus, pcts: partnerInfo.pcts } : null);
    return { items: cartItems, cupom };
  }, [cartItems, savedCouponInfo, partnerInfo]);
  const shippingBaseCents = useMemo(() => stripBaseCents(pedidoAtual.items, pedidoAtual.cupom), [pedidoAtual]);
  // Barra do pedido: com cupom por produto (parceiro) já mostra o valor com ele; nos outros cupons segue como antes.
  const barTotal = savedCouponInfo ? (savedCouponInfo.skus ? shippingBaseCents : cartTotal) : partnerInfo ? shippingBaseCents : cartTotal;

  const addToCart = (product: Product, flavor: string, qty: number) => {
    flyToCart(flavorImage(product, flavor));
    buzz();
    return setCart((prev) => {
      const key = `${product.id}|${flavor}`;
      const existing = prev.find((line) => line.key === key);
      if (existing) {
        return prev.map((line) =>
          line.key === key ? { ...line, qty: Math.min(line.qty + qty, 99) } : line,
        );
      }
      return [...prev, { key, productId: product.id, flavor, qty: Math.min(qty, 99) }];
    });
  };

  const setLineQty = (key: string, qty: number) =>
    setCart((prev) =>
      qty <= 0
        ? prev.filter((line) => line.key !== key)
        : prev.map((line) => (line.key === key ? { ...line, qty: Math.min(qty, 99) } : line)),
    );

  // Logo no topo = início, como nos sites normais, esteja onde estiver:
  // limpa a busca, sai da página do produto e fecha
  // o pedido aberto (a vitrine remonta), volta pra aba Geral, sobe pro
  // topo e recarrega preços/estoque — sensação de "reiniciar o site".
  // O carrinho não é apagado — voltar ao início não cancela o pedido.
  const goHome = () => {
    clearRoutes("replace");
    setDrawerOpen(false);
    setMenuNavRequest(null);
    setInitialCategory(null);
    setSearch("");
    setSearchFocused(false);
    setCartOpen(false);
    setNotice("");
    setHomeKey((key) => key + 1);
    if (document.activeElement instanceof HTMLElement) {
      document.activeElement.blur();
    }
    // Sobe pro topo com rolagem suave e perceptível, como nos sites
    // normais (a pessoa vê a página subindo, sensação de recarregar a
    // inicial). Animação própria, quadro a quadro: a rolagem "smooth"
    // do navegador era interrompida no meio quando a vitrine remontava
    // e os dados recarregavam — parecia que o toque não fez nada.
    // Começa depois da remontagem e só recarrega preços/estoque no
    // fim da subida, pra nada cancelar o movimento. Se a pessoa tocar
    // ou rolar no meio, a animação para e ela assume o controle.
    const reduceMotion = window.matchMedia(
      "(prefers-reduced-motion: reduce)",
    ).matches;
    requestAnimationFrame(() => {
      // Quem rola não é a janela: é o contêiner raiz do app
      // ([data-generated-space-root], overflow auto). Rolar a janela
      // não fazia nada — era por isso que a logo "não funcionava"
      // com a página rolada pra baixo.
      const scroller =
        document.querySelector<HTMLElement>("[data-generated-space-root]") ??
        document.scrollingElement;
      if (!scroller) {
        void catalog.refetch();
        return;
      }
      const startY = scroller.scrollTop;
      if (reduceMotion || startY < 4) {
        scroller.scrollTop = 0;
        void catalog.refetch();
        return;
      }
      const duration = Math.min(1100, Math.max(500, 450 + startY * 0.08));
      const startedAt = performance.now();
      let cancelled = false;
      const cancel = () => {
        cancelled = true;
      };
      // Só um arrasto de verdade cancela (touchmove): o toque que
      // apertou a logo não pode cancelar a própria subida.
      window.addEventListener("touchmove", cancel, { once: true, passive: true });
      let finished = false;
      const finish = () => {
        if (finished || cancelled) return;
        finished = true;
        window.removeEventListener("touchmove", cancel);
        scroller.scrollTop = 0;
        void catalog.refetch();
      };
      const step = (now: number) => {
        if (cancelled || finished) return;
        const progress = Math.min(1, (now - startedAt) / duration);
        const eased =
          progress < 0.5
            ? 4 * progress * progress * progress
            : 1 - Math.pow(-2 * progress + 2, 3) / 2;
        scroller.scrollTop = Math.round(startY * (1 - eased));
        if (progress < 1) {
          requestAnimationFrame(step);
        } else {
          finish();
        }
      };
      requestAnimationFrame(step);
      // Reserva: se o quadro de animação atrasar (aba em segundo
      // plano), a subida termina pelo timer — a logo nunca fica
      // sem levar ao início. Arrasto de verdade continua cancelando.
      window.setTimeout(finish, duration + 120);
    });
  };

  // Tarjinha de avisos em letreiro no topo da vitrine (no Gerenciar
  // ela some pra dar espaço de trabalho). {valor}/{bairros} saem
  // das configurações, como na faixa de benefícios.
  // Quem já fez pedido neste aparelho não vê mais o aviso de
  // cupom de primeira compra (varredura 17/12/2026).
  const alreadyOrdered = useMemo(() => readDeviceOrders().length > 0, [cartCount]);
  const marqueeMessages = settings
    ? settings.marquee.messages
        .filter((message) => !(alreadyOrdered && /primeira/i.test(message)) && !saudacaoVencida(message))
        .map((message) => letreiroDaJanela(settings.discountWindow, message)) // janela ligada: sem o código, que o cliente pega nela
        .map((message) =>
          message
            .replaceAll("{valor}", brl(settings.freeShippingThresholdCents))
            .replaceAll("{bairros}", settings.freeShippingAreas)
            .replaceAll(
              "{raio}",
              visibleShippingBands(settings)[0]
                ? formatKm(visibleShippingBands(settings)[0]?.maxKm ?? 0)
                : "",
            )
            .trim(),
        )
        .filter(Boolean)
    : [];
  // Enquanto está na página do parceiro (e nos produtos abertos por ela), o topo fica só com logo e carrinho.
  const partnerPage = partnerView ? PARTNER : null;
  // Tema de data (Carnaval): enfeite do topo e a frase dele, primeira do letreiro. Na página do parceiro não entra.
  const theme = partnerPage ? null : (settings?.theme ?? null);
  const themeKey = theme ? JSON.stringify(theme) : ""; // as configurações podem ser relidas: só religa se o tema mudou
  const [zapRef, zapCovers] = useCoversBuyButton();
  useEffect(() => (themeKey ? ligarTema(JSON.parse(themeKey)) : undefined), [themeKey]);
  if (theme?.frase) marqueeMessages.unshift(theme.frase);
  const showMarquee =
    !partnerPage &&
    !!settings?.marquee.visible &&
    marqueeMessages.length > 0;
  // Faixa de frete (CEP) acima do letreiro: mesma regra de
  // visibilidade do letreiro (só na vitrine).
  const showShipStrip = !!settings;
  const showTopStrips = showMarquee || showShipStrip;
  // Caixinha do CEP aberta: o cabeçalho sobe acima da logo fixa.
  const [shipBoxOpen, setShipBoxOpen] = useState(false);
  // Topo que encolhe ao rolar (varredura 17/12/2026): rolando pra
  // baixo, faixas + logo sobem e só a busca fica grudada no topo;
  // rolando pra cima, o topo inteiro volta. Feito com "top"
  // negativo no sticky: a altura do cabeçalho não muda, então a
  // página não pula.
  const headerRef = useRef<HTMLElement>(null);
  const searchRowRef = useRef<HTMLDivElement>(null);
  const [headerTuck, setHeaderTuck] = useState(0);
  // Cabeçalho fixo no jeito da Growth (Fernando, 17/12/2026): sempre
  // visível; ao rolar vira uma linha só (menu, logo, busca, carrinho).
  const FIXED_HEADER = true;
  const [compactHeader, setCompactHeader] = useState(false);
  const searchFocusedRef = useRef(false);
  const searchBlurTimer = useRef<number | undefined>(undefined);
  // Fernando (17/12/2026): igual à Growth, a barra do topo NÃO muda ao
  // rolar; só o letreiro branco some. Linha compacta desligada.
  const compactRow = false;
  const [headerFullHeight, setHeaderFullHeight] = useState(0);
  useEffect(() => {
    if (!FIXED_HEADER) return;
    // Igual à Growth: rolando pra baixo, letreiro e menu de atalhos
    // somem e só voltam no topo da página.
    let lastY = window.scrollY;
    const onScroll = () => {
      const y = window.scrollY;
      // Digitando na busca o topo não muda de tamanho (Fernando, 18/12:
      // "nem se mexer"); volta ao normal quando a busca perde o foco.
      if (searchFocusedRef.current) {
        lastY = y;
        return;
      }
      // Fernando (17/12): igual à Growth, só volta quando a página
      // chega de novo ao topo; subir um pouco não traz de volta.
      if (y <= 24) setCompactHeader(false);
      else if (y - lastY > 8) setCompactHeader(true);
      if (Math.abs(y - lastY) > 8 || y <= 24) lastY = y;
    };
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);
  useEffect(() => {
    if (!FIXED_HEADER) return;
    const header = headerRef.current;
    if (!header) return;
    const apply = () => {
      if (window.scrollY <= 24) setHeaderFullHeight(header.offsetHeight);
      document.documentElement.style.setProperty("--site-header-bottom", `${header.offsetHeight}px`);
    };
    apply();
    const ro = new ResizeObserver(apply);
    ro.observe(header);
    return () => ro.disconnect();
  }, []);
  searchFocusedRef.current = searchFocused;
  useEffect(() => {
    // Saiu da busca no topo da página: o topo volta inteiro (sem buraco).
    if (!searchFocused && window.scrollY <= 24) setCompactHeader(false);
  }, [searchFocused]);
  const headerLocked = shipBoxOpen || searchFocused || drawerOpen || cartOpen;
  useEffect(() => {
    if (headerLocked || FIXED_HEADER) {
      setHeaderTuck(0);
      return;
    }
    let lastY = window.scrollY;
    let tucked = false;
    let raf = 0;
    const onScroll = () => {
      cancelAnimationFrame(raf);
      raf = requestAnimationFrame(() => {
        const header = headerRef.current;
        const row = searchRowRef.current;
        if (!header || !row) return;
        const y = window.scrollY;
        let next = tucked;
        if (y < header.offsetHeight) next = false;
        else if (y - lastY > 8) next = true;
        else if (lastY - y > 8) next = false;
        if (Math.abs(y - lastY) > 8 || y < header.offsetHeight) lastY = y;
        if (next !== tucked) {
          tucked = next;
          setHeaderTuck(next ? Math.max(0, row.offsetTop - 8) : 0);
        }
      });
    };
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener("scroll", onScroll);
    };
  }, [headerLocked]);
  // Barra de tipos da categoria gruda logo abaixo da parte visível
  // do cabeçalho (com o topo encolhido, sobe junto).
  useEffect(() => {
    const header = headerRef.current;
    if (!header) return;
    document.documentElement.style.setProperty(
      "--site-header-bottom",
      `${Math.round(header.getBoundingClientRect().height - headerTuck)}px`,
    );
  }, [headerTuck]);
  // Altura das faixas acima da linha da logo (2,25rem cada).
  const topStripsRem = (showMarquee && !(FIXED_HEADER && compactHeader) ? 2.25 : 0) + (showShipStrip ? 2.25 : 0);
  // Frete grátis da barra do carrinho: faixa do CEP salvo (ou a
  // mais perto da loja, sem CEP). CEP fora das faixas: combinado.
  const savedCepForCart = useSavedCep();
  const savedCartQuote = settings ? savedCepShipping(settings, savedCepForCart, shippingBaseCents) : null;
  const cartShipTarget = settings
    ? freeShippingTarget(settings, savedCartQuote?.band ?? null, !!savedCepForCart)
    : null;
  const freeShippingMissing = cartShipTarget
    ? Math.max(0, cartShipTarget.thresholdCents - shippingBaseCents)
    : 0;
  const freeShippingProgress = cartShipTarget
    ? Math.min(
        100,
        cartShipTarget.thresholdCents > 0
          ? (shippingBaseCents / cartShipTarget.thresholdCents) * 100
          : 100,
      )
    : 0;
  // Confete quando o carrinho chega no valor do frete grátis (19/12/2026).
  // Sem CEP não diz "ganhou" (regra da varredura de 17/12).
  const prevMissingRef = useRef<number | null>(null);
  useEffect(() => {
    const prev = prevMissingRef.current;
    prevMissingRef.current = cartShipTarget ? freeShippingMissing : null;
    if (prev != null && prev > 0 && cartShipTarget && freeShippingMissing === 0 && shippingBaseCents > 0)
      confetti(savedCepForCart ? "Você ganhou frete grátis!" : "Valor do frete grátis atingido!");
  }, [freeShippingMissing, cartShipTarget, shippingBaseCents, savedCepForCart]);
  // Seção de objetivos visível na home ao rolar: é ela que fica em
  // vermelho no rodapé, não o Início.
  const [objectivesInView, setObjectivesInView] = useState(false);
  useEffect(() => {
    if (
      sectionRoute ||
      productRouteSlug ||
      catalogNav.tab !== "geral" ||
      catalogNav.goalKey ||
      search.trim()
    ) {
      setObjectivesInView(false);
      return;
    }
    const section = document.getElementById("objetivos");
    if (!section) {
      setObjectivesInView(false);
      return;
    }
    const observer = new IntersectionObserver(
      (entries) =>
        setObjectivesInView(entries.some((entry) => entry.isIntersecting)),
      { rootMargin: "-30% 0px -55% 0px" },
    );
    observer.observe(section);
    return () => observer.disconnect();
  }, [
    sectionRoute,
    productRouteSlug,
    catalogNav.tab,
    catalogNav.goalKey,
    search,
    homeKey,
    catalog.data,
  ]);
  // Item em vermelho na barra do rodapé: a página onde o cliente
  // está — na página de Whey Protein, é o Whey (não Categorias).
  // Página de produto, busca e Os 20 mais vendidos não são
  // item da barra — nenhum fica vermelho neles.
  const bottomNavActive: BottomNavKey | null =
    productRouteSlug || search.trim()
      ? null
      : sectionRoute === "ofertas"
        ? "ofertas"
        : sectionRoute
          ? null
          : catalogNav.goalKey
            ? "objetivos"
            : catalogNav.tab === "proteinas" &&
                isCurrentSub(catalogNav.subcategory, "proteinas-whey")
              ? "whey"
              : catalogNav.tab !== "geral"
                ? "categorias"
                : objectivesInView
                  ? "objetivos"
                  : "inicio";

  return (
    <div
      className="min-h-screen bg-[var(--bg)] text-[var(--text)]"
      style={appearanceVars(settings?.appearance ?? DEFAULT_APPEARANCE) as CSSProperties}
    >
      {/* Logo centralizada no topo (padrão Growth/Max Titanium, pedido
          do Fernando), fixa por cima de tudo (z-[60]): tocável rolando
          a página e mesmo com produto/pedido aberto na janelinha —
          tocar nela volta ao início de qualquer lugar, com subida
          suave e carrinho preservado. Alinhada com a linha do topo
          (barra do app + tarjinha de avisos encostada no topo,
          quando visível — sem o respiro da safe-area acima dela,
          pedido do Fernando em 15/12/2026 — ou safe-area sem
          tarjinha, + respiro), que guarda o espaço dela no centro
          com um espaçador do mesmo tamanho; sanduíche no canto
          esquerdo e favoritos/carrinho à direita. */}
      {/* Topo fixo abaixo da barra do app (senão, rolando a página, ele
          desliza pra baixo dela e o toque não chega). Investigação de
          15/12/2026 (Fernando: a tarjinha "não subiu muito"): o espaço
          acima dela não era o pt-safe — dentro do app o inset do
          aparelho já vem zerado, porque quem reserva a faixa do topo
          é o contêiner da página (padding-top de --header-height, a
          altura da barra do Muse sobre a vitrine). Tirar o pt-safe
          quase não mexeu porque ele já valia ~0. Agora, com a
          tarjinha visível, a caixa do cabeçalho começa no topo
          absoluto da tela (margem negativa cancela a reserva) e o
          fundo da tarjinha preenche a faixa reservada até em cima —
          sem faixa de outra cor acima dela, nem rolando. O texto do
          letreiro fica encostado logo abaixo da barra do app: mais
          pra cima que isso ele entraria atrás da barra do Muse e do
          relógio do aparelho, que são do app/sistema, não da loja.
          Sem tarjinha, a safe-area volta pra linha da logo não ficar
          sob o recorte da tela. */}
      <header
        ref={headerRef}
        data-tuck={headerTuck}
        className={`${FIXED_HEADER ? "fixed inset-x-0 shadow-[0_6px_18px_-10px_rgba(0,0,0,0.6)]" : "sticky"} ${shipBoxOpen ? "z-[46]" : "z-30"} transition-[top] duration-300 ease-out border-b border-[var(--header-border)] ${
          showTopStrips
            ? "top-0"
            : "top-[var(--header-height,0px)] bg-[var(--header-bg)] pt-safe"
        }`}
        style={
          showTopStrips
            ? {
                ...(headerTuck > 0 ? { top: `-${headerTuck}px` } : {}),
                marginTop: "calc(-1 * var(--header-height, 0px))",
                paddingTop: "var(--header-height, 0px)",
                backgroundImage: `linear-gradient(to bottom, ${
                  showShipStrip ? "#ec0a30" : "var(--marquee-bg)"
                } 0, ${showShipStrip ? "#ec0a30" : "var(--marquee-bg)"} calc(var(--header-height, 0px) + ${topStripsRem}rem), var(--header-bg) calc(var(--header-height, 0px) + ${topStripsRem}rem))`,
              }
            : headerTuck > 0
              ? { top: `calc(var(--header-height, 0px) - ${headerTuck}px)` }
              : undefined
        }
      >
        {showShipStrip && settings && (
          <ShippingTopStrip
            settings={settings}
            cartTotal={shippingBaseCents}
            onOpenChange={setShipBoxOpen}
          />
        )}
        {showMarquee && settings && !(FIXED_HEADER && compactHeader) && (
          <div data-encolhe>
            <MarqueeStrip messages={marqueeMessages} speed={settings.marquee.speed} highlight={theme?.frase} onTap={settings.discountWindow?.active && !partnerPage ? { text: settings.discountWindow.marquee.replaceAll("{desconto}", settings.discountWindow.label), go: abrirJanelaDesconto } : undefined} />
          </div>
        )}
        <div className={`mx-auto grid max-w-5xl grid-cols-[1fr_auto_1fr] items-center gap-2 px-4 pb-2 pt-3 ${compactRow ? "hidden" : ""}`}>
          <div className="flex items-center justify-self-start">
            {/* Botão sanduíche do menu lateral de categorias no
                cantinho esquerdo, logo centralizada e demais ícones
                à direita, no padrão das grandes lojas — só adiciona
                um caminho; bolinhas de categoria e busca continuam. */}
            {!partnerPage && (
              <button
                type="button"
                onClick={() => openDrawer()}
                aria-label="Abrir menu de categorias"
                aria-haspopup="dialog"
                aria-expanded={drawerOpen}
                className="flex min-h-11 items-center gap-1.5 rounded-full border border-[var(--header-border)] px-3 text-sm font-bold text-[var(--header-text)] active:scale-95"
              >
                <Menu size={20} aria-hidden />
                <span className="hidden sm:inline">Categorias</span>
              </button>
            )}
          </div>
          {/* Logo DENTRO do cabeçalho (antes era fixa por cima, à
              parte): com a rolagem nativa da página, o "elástico" do
              iPhone/Android puxava o cabeçalho e a logo ficava parada,
              parecendo solta. Agora ela anda junto com o cabeçalho. */}
          <button
            type="button"
            onClick={goHome}
            aria-label="Dr. Giga Suplementos — voltar ao início"
            className="flex h-[62px] w-[140px] shrink-0 sm:w-[164px] touch-manipulation items-center justify-center active:scale-95 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--accent)]"
          >
            <img
              src={logoDrGiga}
              alt=""
              draggable={false}
              className="pointer-events-none h-[60px] w-auto max-w-full select-none object-contain sm:h-[68px]"
            />
          </button>
          <div className="flex items-center justify-end gap-1.5 justify-self-end sm:gap-2">
            {/* Sem botão "Ajuda" no topo (pedido do Fernando: cabeçalho
                limpo). O contato com a loja continua no rodapé da
                vitrine ("Falar com a loja") e dentro do pedido. */}
            {!partnerPage && (
              <button
                type="button"
                onClick={() => {
                  setSearch("");
                  setSearchFocused(false);
                  openSection("favoritos");
                }}
                aria-label={
                  favorites.size > 0
                    ? `Ver favoritos, ${favorites.size} ${favorites.size === 1 ? "produto salvo" : "produtos salvos"}`
                    : "Ver favoritos"
                }
                aria-current={sectionRoute === "favoritos" ? "page" : undefined}
                className="relative flex h-10 w-10 items-center justify-center rounded-full border border-[var(--header-border)] text-[var(--header-text)] active:scale-95 sm:h-11 sm:w-11"
              >
                <Heart
                  size={20}
                  aria-hidden
                  className={favorites.size > 0 ? "fill-[var(--accent)] text-[var(--accent)]" : ""}
                />
                {favorites.size > 0 && (
                  <span className="absolute -right-1 -top-1 flex h-5 min-w-5 items-center justify-center rounded-full bg-[var(--accent)] px-1 text-xs font-bold text-white ring-2 ring-[var(--header-bg)]">
                    {favorites.size}
                  </span>
                )}
              </button>
            )}
            <button
              type="button"
              onClick={() => setCartOpen(true)}
              aria-label={`Abrir pedido, ${cartCount} itens`}
              className="relative flex h-10 w-10 items-center justify-center rounded-full bg-[var(--accent)] text-white sm:h-11 sm:w-11"
            >
              <ShoppingCart size={20} aria-hidden />
              {cartCount > 0 && (
                <span className="absolute -right-1 -top-1 flex h-5 min-w-5 items-center justify-center rounded-full bg-black px-1 text-xs font-bold text-white ring-2 ring-[var(--header-bg)]">
                  {cartCount}
                </span>
              )}
            </button>
          </div>
        </div>
        {!partnerPage && (
          <div ref={searchRowRef} className={`relative mx-auto max-w-5xl px-4 ${compactRow ? "flex items-center gap-2 py-2" : "pb-3"}`}>
            {compactRow && (
              <>
                <button
                  type="button"
                  onClick={() => openDrawer()}
                  aria-label="Abrir menu de categorias"
                  className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full text-[var(--header-text)] active:scale-95"
                >
                  <Menu size={24} aria-hidden />
                </button>
                <button type="button" onClick={goHome} aria-label="Voltar ao início" className="shrink-0 animate-[drgiga-sheet_0.25s_ease-out]">
                  <img src={logoDrGiga} alt="" className="h-9 w-auto" />
                </button>
              </>
            )}
            <label className={`flex items-center gap-2.5 rounded-full border border-transparent bg-white shadow-[0_1px_6px_rgba(0,0,0,0.18)] focus-within:border-[var(--accent)] ${compactRow ? "min-h-10 min-w-0 flex-1 px-3" : "min-h-12 px-4"}`}>
              <Search size={20} className="shrink-0 text-[var(--dim)]" aria-hidden />
              <input
                type="search"
                // Na página do produto a busca aparece vazia (o texto
                // antigo volta junto com os resultados ao voltar).
                value={productRouteSlug ? "" : search}
                onChange={(e) => handleSearchChange(e.target.value)}
                onFocus={() => {
                  window.clearTimeout(searchBlurTimer.current);
                  setSearchFocused(true);
                }}
                // No iPhone o campo perde o foco antes do toque na prévia
                // chegar: a lista sumia e o toque caía no que estava embaixo
                // (Fernando, 18/12). Espera um pouco antes de fechar.
                onBlur={() => {
                  window.clearTimeout(searchBlurTimer.current);
                  searchBlurTimer.current = window.setTimeout(() => setSearchFocused(false), 400);
                }}
                onKeyDown={(e) => {
                  if (e.key === "Escape" || e.key === "Enter") {
                    e.preventDefault();
                    setSearchFocused(false);
                    e.currentTarget.blur();
                    // Enter abre a página dos resultados, do começo.
                    if (e.key === "Enter" && search.trim()) {
                      searchFocusedRef.current = false;
                      // Como página nova: some num piscar e volta já nos resultados.
                      const root = document.documentElement;
                      root.classList.add("drgiga-salto");
                      window.setTimeout(() => root.classList.remove("drgiga-salto"), 120);
                      window.scrollTo(0, 0);
                      setCompactHeader(false);
                    }
                  }
                }}
                placeholder={compactRow ? "Buscar..." : "Buscar produto..."}
                aria-label="Buscar produto"
                className="w-full bg-transparent py-2 text-base outline-none placeholder:text-[var(--dim)]"
              />
              {search && !productRouteSlug && (
                <button
                  type="button"
                  onClick={() => handleSearchChange("")}
                  aria-label="Limpar busca"
                  className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-white"
                >
                  <X size={18} aria-hidden />
                </button>
              )}
            </label>
            {compactRow && (
              <button
                type="button"
                onClick={() => setCartOpen(true)}
                aria-label={`Abrir pedido, ${cartCount} itens`}
                className="relative flex h-10 w-10 shrink-0 animate-[drgiga-sheet_0.25s_ease-out] items-center justify-center rounded-full bg-[var(--accent)] text-white"
              >
                <ShoppingCart size={19} aria-hidden />
                {cartCount > 0 && (
                  <span className="absolute -right-1 -top-1 flex h-5 min-w-5 items-center justify-center rounded-full bg-black px-1 text-xs font-bold text-white ring-2 ring-[var(--header-bg)]">
                    {cartCount}
                  </span>
                )}
              </button>
            )}
            {searchFocused && search.trim().length >= 2 && searchOutcome && (
              <div
                className="nx-sx absolute inset-x-4 top-full z-40 -mt-1 overflow-hidden rounded-3xl border border-[var(--border)] bg-white shadow-[0_18px_40px_rgba(0,0,0,0.22)]"
                role="listbox"
                aria-label="Sugestões de busca"
              >
                {searchOutcome.suggestion && (
                  <button
                    type="button"
                    onPointerDown={(e) => e.preventDefault()}
                    onMouseDown={(e) => e.preventDefault()}
                    onClick={() => handleSearchChange(searchOutcome.suggestion ?? "")}
                    className="flex min-h-12 w-full items-center gap-2 bg-[var(--space-surface-alt)] px-4 text-left text-sm font-medium"
                  >
                    Você quis dizer{" "}
                    <strong className="font-extrabold text-[var(--accent)]">
                      “{searchOutcome.suggestion}”
                    </strong>
                    ?
                  </button>
                )}
                {searchSuggestions.map(({ product }) => {
                  const image = productImage(product);
                  // O mesmo preço em destaque no cartão e na página do produto (28/12: aqui saía o do cartão, sem avisar).
                  const price = visitPrice(product);
                  const pixOff = settings ? pixDiscountFor(price, settings) : 0;
                  return (
                    <button
                      key={product.id}
                      type="button"
                      role="option"
                      aria-selected="false"
                      aria-label={`Abrir ${product.name}`}
                      onPointerDown={(e) => e.preventDefault()}
                    onMouseDown={(e) => e.preventDefault()}
                      onClick={() => openProduct(product)}
                      className="flex min-h-[60px] w-full items-center gap-3 border-t border-[var(--border)] px-4 py-2 text-left first:border-t-0"
                    >
                      <span className="flex h-11 w-11 shrink-0 items-center justify-center overflow-hidden rounded-xl bg-white">
                        {image ? (
                          <img src={image} alt="" className="h-full w-full object-contain" />
                        ) : (
                          <Package size={20} className="text-[var(--dim)]" aria-hidden />
                        )}
                      </span>
                      <span className="min-w-0 flex-1">
                        <span className="line-clamp-2 text-sm font-bold leading-tight">
                          {product.name}
                        </span>
                        <span className="text-[13px] font-medium text-[var(--dim)]">
                          {categoryLabelOf(product.category)}
                        </span>
                      </span>
                      <span className="shrink-0 text-right font-display text-[15px] font-black leading-tight">
                        {brl(price - pixOff)}
                        {pixOff > 0 && <span className="block text-[11px] font-bold text-[var(--dim)]">no Pix</span>}
                      </span>
                    </button>
                  );
                })}
                {searchOutcome.results.length > 0 ? (
                  <button
                    type="button"
                    onPointerDown={(e) => e.preventDefault()}
                    onMouseDown={(e) => e.preventDefault()}
                    onClick={() => setSearchFocused(false)}
                    className="flex min-h-12 w-full items-center justify-center gap-1.5 border-t border-[var(--border)] font-display text-[13px] font-extrabold uppercase"
                  >
                    Ver {searchOutcome.results.length}{" "}
                    {searchOutcome.results.length === 1 ? "resultado" : "resultados"}
                    <ArrowRight size={15} aria-hidden />
                  </button>
                ) : (
                  <p className="px-4 py-3.5 text-sm font-medium text-[var(--dim)]">
                    Nada com esse nome por aqui. Confira a escrita ou fale com a loja que a
                    gente ajuda.
                  </p>
                )}
              </div>
            )}
          </div>
        )}
        {FIXED_HEADER && !compactHeader && !partnerPage && (
          <nav data-encolhe aria-label="Atalhos da loja" className="no-scrollbar mx-auto flex max-w-5xl gap-5 overflow-x-auto border-t border-white/10 px-4 py-2.5">
            {([
              ["Mais vendidos", { kind: "mais-vendidos" }],
              ["Ofertas", { kind: "ofertas" }],
              ["Whey", { kind: "subcategoria", mainKey: "proteinas", subcategory: "proteinas-whey" }],
              ["Creatina", { kind: "subcategoria", mainKey: "creatina-aminoacidos", subcategory: "amino-creatina" }],
              ["Pré-treino", { kind: "categoria", mainKey: "pre-treino-energia" }],
              ["Perder peso", { kind: "categoria", mainKey: "perder-peso" }],
              ["Vitaminas", { kind: "categoria", mainKey: "vitaminas-saude" }],
              ["Pré-hormonais", { kind: "categoria", mainKey: "pre-hormonais" }],
              ["Snacks", { kind: "categoria", mainKey: "snacks" }],
              ["Acessórios", { kind: "categoria", mainKey: "acessorios" }],
            ] as [string, Omit<MenuNavRequest, "seq">][]).map(([label, req]) => (
              <button
                key={label}
                type="button"
                onClick={() => {
                  // Vai direto pros produtos (Fernando, 18/12), sem subir pro topo.
                  navigateFromDrawer(req);
                }}
                className={`shrink-0 whitespace-nowrap text-[12.5px] font-extrabold uppercase tracking-wide ${label === "Ofertas" ? "text-[#ffe14d]" : "text-white/85"}`}
              >
                {label}
              </button>
            ))}
          </nav>
        )}
      </header>
      {FIXED_HEADER && <div aria-hidden style={{ height: headerFullHeight }} />}

      {notice && (
        <p role="status" className="mx-auto max-w-5xl px-4 pt-3 text-sm font-medium text-[var(--accent)]">
          {notice}
        </p>
      )}

      {catalog.isPending && <p className="px-4 py-10 text-center text-[var(--dim)]">Carregando o catálogo…</p>}
      {catalog.error && (
        <div className="px-4 py-10 text-center">
          <p className="text-[var(--dim)]">Não foi possível carregar o catálogo.</p>
          <button
            type="button"
            onClick={() => catalog.refetch()}
            className="mt-3 rounded-full bg-black px-4 py-2 text-sm font-semibold text-white"
          >
            Tentar de novo
          </button>
        </div>
      )}

      {partnerPage && settings && catalog.data && !productRouteSlug && (
        <PartnerPage
          link={partnerPage}
          products={products}
          settings={settings}
          cart={cart}
          goal={partnerGoal}
          onGoal={setPartnerGoal}
          onOpen={openProduct}
          onStore={() => {
            try {
              window.sessionStorage.removeItem(PARTNER_VIEW_KEY);
              // tira o cupom do endereço: recarregar a página não pode voltar para a do parceiro
              const url = new URL(routeUrl("#inicio"), window.location.href);
              url.searchParams.delete("nutri");
              url.searchParams.delete("cliente");
              window.history.replaceState(null, "", url.pathname + url.search);
            } catch {
              // segue pelo estado
            }
            setPartnerView(false);
            window.scrollTo(0, 0);
          }}
        />
      )}
      {catalog.data && settings && !(partnerPage && !productRouteSlug) && (
        <CatalogView
          key={homeKey}
          products={products}
          settings={settings}
          search={search}
          searchOutcome={searchOutcome}
          onSearchChange={handleSearchChange}
          onClearSearch={() => handleSearchChange("")}
          productPage={productPageProduct}
          pedido={pedidoAtual}
          productNotFound={productNotFound}
          onOpenProduct={openProduct}
          onBackFromProduct={backFromProduct}
          cart={cart}
          favorites={favorites}
          onToggleFavorite={toggleFavorite}
          onAdd={addToCart}
          onOpenCart={() => setCartOpen(true)}
          menuNavRequest={menuNavRequest}
          initialCategory={initialCategory}
          sectionPage={sectionRoute}
          onOpenSection={openSection}
          onBackFromSection={backFromSection}
          onNavStateChange={handleCatalogNavChange}
        />
      )}
      {drawerOpen && settings && (
        <CategoryDrawer
          products={products}
          settings={settings}
          currentNav={catalogNav}
          currentSection={productRouteSlug ? null : sectionRoute}
          initialObjectivesExpanded={drawerObjectivesExpanded}
          onClose={() => setDrawerOpen(false)}
          onNavigate={navigateFromDrawer}
        />
      )}

      {/* Barra de navegação do rodapé (celular): só com o carrinho
          vazio — com item no carrinho, ela dá lugar à barra do
          pedido logo abaixo (uma de cada vez). Some também com a
          gaveta/pedido abertos e enquanto a busca está focada (o
          teclado do celular empurraria a barra pra cima dele). */}
      {catalog.data &&
        settings &&
        !cartOpen &&
        !drawerOpen &&
        !searchFocused &&
        // Na página do produto o menu de baixo some e fica só a barra
        // de compra (igual Growth, pedido do Fernando 17/12).
        !productPageProduct && !(partnerPage && cartCount === 0) && (
          <BottomNavBar
            cartSlot={
              cartCount > 0 ? (
                // Barra do pedido grudada no menu de baixo (celular):
                // antes uma substituía a outra e o menu sumia com
                // item no carrinho (varredura 17/12/2026).
                <div className="bg-black px-3 pb-2 pt-2 text-white">
                  <div className="mx-auto flex max-w-xl items-center justify-between gap-3">
                    <p className="min-w-0 leading-tight">
                      <span className="block text-[12px] font-medium text-white/70">
                        {cartCount} {cartCount === 1 ? "item" : "itens"} · {brl(barTotal)}
                      </span>
                      <span className="block font-display text-[19px] font-black text-[#7ee2a8]">
                        {brl(barTotal - pixDiscountFor(barTotal, settings))}
                        <span className="ml-1 font-sans text-[12px] font-bold">no Pix</span>
                      </span>
                    </p>
                    <button
                      type="button"
                      onClick={() => setCartOpen(true)}
                      aria-label={`Finalizar pedido, ${cartCount} itens, total ${brl(barTotal)}`}
                      className="flex min-h-[46px] shrink-0 items-center gap-1.5 rounded-full bg-[var(--button)] px-5 font-display text-[15px] font-extrabold uppercase text-white"
                    >
                      Finalizar <ArrowRight size={17} aria-hidden />
                    </button>
                  </div>
                  <div className="mx-auto mt-1.5 max-w-xl">
                    <p className="truncate text-[12px] font-medium text-white/85">
                      {!cartShipTarget ? (
                        <>Frete da sua região combinado no WhatsApp</>
                      ) : freeShippingMissing > 0 ? (
                        <>
                          {freeShippingProgress >= 80 ? "Falta só" : "Faltam"} <strong className="text-white">{brl(freeShippingMissing)}</strong> pro frete grátis{" "}
                          {cartShipTarget.where}
                        </>
                      ) : !savedCepForCart ? (
                        <>
                          <strong className="text-white">Frete grátis</strong> {cartShipTarget.where} · confira com seu CEP
                        </>
                      ) : (
                        <span className="font-bold text-[#4ade80]">Frete grátis garantido {cartShipTarget.where}</span>
                      )}
                    </p>
                    <div
                      className="mt-1 h-1 overflow-hidden rounded-full bg-white/20"
                      role="progressbar"
                      aria-label="Progresso pro frete grátis"
                      aria-valuemin={0}
                      aria-valuemax={100}
                      aria-valuenow={Math.round(freeShippingProgress)}
                data-perto={freeShippingProgress >= 80 && freeShippingProgress < 100 ? "" : undefined}
                    >
                      <div
                        className="h-full rounded-full bg-[#1fa855] transition-[width] duration-300"
                        style={{ width: `${freeShippingProgress}%` }}
                      />
                    </div>
                  </div>
                </div>
              ) : null
            }
            active={bottomNavActive}
            onInicio={goHome}
            onWhey={goToWhey}
            onOfertas={goToOffers}
            onCategorias={() => openDrawer()}
            onObjetivos={goToObjectives}
          />
        )}

      {receivedList && settings && products.length > 0 && (
        <ReceivedListSheet
          items={resolveList(receivedList, products, settings)}
          settings={settings}
          cartCount={cart.reduce((n, l) => n + l.qty, 0)}
          onClose={closeReceivedList}
          onPickFlavor={(p) => {
            closeReceivedList();
            window.setTimeout(() => openProduct(p), 60);
          }}
          onAccept={(ok) => {
            setCart((prev) => {
              let next = [...prev];
              for (const it of ok) {
                const key = `${it.product!.id}|${it.flavor}`;
                const found = next.find((l) => l.key === key);
                next = found
                  ? next.map((l) => (l.key === key ? { ...l, qty: Math.min(99, l.qty + it.qty) } : l))
                  : [...next, { key, productId: it.product!.id, flavor: it.flavor, qty: it.qty }];
              }
              return next;
            });
            closeReceivedList();
            window.setTimeout(() => setCartOpen(true), 120);
          }}
        />
      )}

      {settings && <PoliticaPrivacidade settings={settings} />}

      {!cartOpen && !drawerOpen && !searchFocused && !productPageProduct && !receivedList && (
        <ArrivedSheet
          products={products}
          onOpen={(p, flavor) => {
            setPreselect(p.id, flavor);
            openProduct(p);
          }}
        />
      )}

      {/* Botão flutuante do WhatsApp (dúvida sem sair da página):
          canto direito, acima da barra do rodapé ou da barra do
          pedido, nunca por cima delas. Abre na mesma aba (regra do
          Fernando, whatsappLinkProps). Some com gaveta, pedido ou
          busca abertos. Desligado desde 28/12 (Fernando); liga
          no painel: Loja > Botão do WhatsApp. */}
      {settings &&
        settings.whatsappButton &&
        settings.whatsappNumber &&
        !cartOpen &&
        !drawerOpen &&
        !searchFocused &&
        // Na página do produto já tem "Falar com a loja" junto do
        // COMPRAR; o flutuante cobria sabores e campos (varredura).
        !productPageProduct &&
        // Na página de avaliar ele ficava em cima do campo de texto.
        sectionRoute !== "avaliar" &&
        (() => {
          const href = whatsappUrl(
            settings.whatsappNumber,
            productPageProduct
              ? `Olá! Tenho uma dúvida sobre o ${productPageProduct.name}.`
              : "Olá! Vim pelo site da Dr. Giga e queria tirar uma dúvida.",
          );
          if (!href) return null;
          return (
            <a
              ref={zapRef}
              href={href}
              {...whatsappLinkProps()}
              aria-label="Tirar dúvida com a loja pelo WhatsApp"
              className={`fixed right-3 z-[39] flex h-14 w-14 items-center justify-center rounded-full bg-[#25d366] text-white shadow-[0_6px_20px_rgba(0,0,0,0.28)] ring-4 ring-white/70 transition-[bottom,opacity,visibility] duration-300 active:scale-95 sm:right-6 ${
                zapCovers ? "invisible opacity-0" : ""
              } ${
                cartCount > 0
                  ? "bottom-[calc(var(--twsa-safe-area-inset-bottom,0px)+10rem)] sm:bottom-[calc(var(--twsa-safe-area-inset-bottom,0px)+9.25rem)]"
                  : "bottom-[calc(var(--twsa-safe-area-inset-bottom,0px)+5rem)] sm:bottom-6"
              }`}
              style={{ transform: "translateY(calc(-1 * var(--drg-lemb, 0px)))" }}
            >
              <WhatsAppGlyph className="h-7 w-7" />
            </a>
          );
        })()}

      {settings && !cartOpen && !drawerOpen && !searchFocused && !productPageProduct && (
        <CartReminder
          eligible={
            cartReminderEligible &&
            Date.now() - cartReminderTsRef.current >= readCartReminderConfig(settings).minutes * 60_000
          }
          settings={settings}
          count={cartCount}
          totalPixCents={barTotal - pixDiscountFor(barTotal, settings)}
          photos={cart
            .map((l) => {
              const p = products.find((x) => x.id === l.productId);
              return p ? flavorImage(p, l.flavor) : null;
            })
            .filter((x): x is string => !!x)
            .filter((x, i, a) => a.indexOf(x) === i)}
          onContinue={() => setCartOpen(true)}
        />
      )}
      {cartCount > 0 && !cartOpen && (
        <div data-drg-cartbar className="fixed inset-x-0 bottom-0 z-40 hidden px-3 pb-safe sm:block">
          <div className="sheet-up mx-auto mb-3 max-w-5xl rounded-3xl bg-black p-3 text-white shadow-[0_14px_36px_rgba(0,0,0,0.38)]">
            <div className="flex items-center justify-between gap-3">
              <p className="min-w-0 pl-2">
                <span className="block text-[13px] font-medium text-white/70">
                  {cartCount} {cartCount === 1 ? "item" : "itens"} no pedido
                </span>
                <span className="block font-display text-[22px] font-black leading-tight">
                  {brl(barTotal)}
                </span>
                {settings && pixDiscountFor(barTotal, settings) > 0 && (
                  <span className="block text-[12px] font-bold text-[#7ee2a8]">
                    {brl(barTotal - pixDiscountFor(barTotal, settings))} no Pix
                  </span>
                )}
              </p>
              <button
                type="button"
                onClick={() => setCartOpen(true)}
                aria-label={`Finalizar pedido, ${cartCount} itens, total ${brl(barTotal)}`}
                className="flex min-h-[52px] shrink-0 items-center gap-1.5 rounded-full bg-[var(--button)] px-6 font-display text-[15px] font-extrabold uppercase text-white"
              >
                Finalizar <ArrowRight size={17} aria-hidden />
              </button>
            </div>
            <div className="px-2 pb-1 pt-2">
              <p className="flex items-start gap-1.5 text-[13px] font-medium leading-snug text-white/85">
                <Truck size={15} className="mt-0.5 shrink-0" aria-hidden />
                <span className="min-w-0 flex-1">
                  {!cartShipTarget ? (
                    <>Frete da sua região combinado no WhatsApp</>
                  ) : freeShippingMissing > 0 ? (
                    <>
                      {freeShippingProgress >= 80 ? "Falta só" : "Faltam"} <strong className="text-white">{brl(freeShippingMissing)}</strong>{" "}
                      pro frete grátis {cartShipTarget.where}
                    </>
                  ) : !savedCepForCart ? (
                    <>
                      <strong className="text-white">Frete grátis</strong> {cartShipTarget.where} · confira com seu CEP
                    </>
                  ) : (
                    <span className="font-bold text-[#4ade80]">
                      Frete grátis garantido {cartShipTarget.where}
                    </span>
                  )}
                </span>
              </p>
              <div
                className="mt-1.5 h-1.5 overflow-hidden rounded-full bg-white/20"
                role="progressbar"
                aria-label="Progresso pro frete grátis"
                aria-valuemin={0}
                aria-valuemax={100}
                aria-valuenow={Math.round(freeShippingProgress)}
                data-perto={freeShippingProgress >= 80 && freeShippingProgress < 100 ? "" : undefined}
              >
                <div
                  className="h-full rounded-full bg-[#1fa855] transition-[width] duration-300"
                  style={{ width: `${freeShippingProgress}%` }}
                />
              </div>
            </div>
          </div>
        </div>
      )}

      {cartOpen && settings && (
        <CartSheet
          products={products}
          cart={cart}
          setLineQty={setLineQty}
          addToCart={addToCart}
          restoreLine={(line, index) =>
            setCart((prev) =>
              prev.some((l) => l.key === line.key)
                ? prev
                : [...prev.slice(0, index), line, ...prev.slice(index)],
            )
          }
          totalCents={cartTotal}
          settings={settings}
          onClose={() => setCartOpen(false)}
          onDone={() => setCart([])}
        />
      )}
      {settings && (
        <JanelaDesconto
          settings={settings}
          livre={!cartOpen && !drawerOpen && !searchFocused && !receivedList && !partnerPage}
          cartCount={cartCount}
          naProduto={!!productPageProduct}
          onObjetivo={(goalKey) => navigateFromDrawer({ kind: "objetivo", goalKey })}
        />
      )}
      {settings && (
        <ClubeJanela
          products={products}
          settings={settings}
          onComprar={() => {
            abrirClube(false);
            if (cart.length) window.setTimeout(() => setCartOpen(true), 60);
          }}
          onProduto={(p) => {
            abrirClube(false);
            window.setTimeout(() => openProduct(p), 60);
          }}
        />
      )}
    </div>
  );
}

// Janela "Meus pontos" do clube: o VOLTAR do celular fecha a janela, como nas outras.
function ClubeJanela(props: { products: Product[]; settings: Settings; onComprar: () => void; onProduto: (p: Product) => void }) {
  return useClube().aberto ? <ClubeAberto {...props} /> : null;
}
function ClubeAberto({ products, settings, onComprar, onProduto }: { products: Product[]; settings: Settings; onComprar: () => void; onProduto: (p: Product) => void }) {
  useBackLayer(() => {
    abrirClube(false);
    return false;
  });
  const doSku = (s: string) => products.find((p) => inStorefront(p, settings) && skuCovered(p, [s]));
  return (
    <ClubeSheet
      mascaras={{ fone: formatPhoneBR, cpf: formatCpf, cpfOk: isValidCpf }}
      whats={(t) => whatsappUrl(settings.whatsappNumber, t)}
      nomeDoSku={(s) => doSku(s)?.name ?? null}
      onComprar={onComprar}
      onDobro={(s) => {
        const p = doSku(s);
        if (p) onProduto(p);
      }}
    />
  );
}

/* ---------- Mandar a lista pra alguém + filtros da categoria (prévia 19/12/2026) ---------- */
// Pedido do Fernando: (1) o cliente manda o carrinho pelo WhatsApp
// com um link; quem abre recebe o carrinho já montado (por SKU e
// sabor). (2) Filtros da categoria mais claros: barra fixa com
// Filtrar / Só com estoque / Ordenar e janela com marca, preço no Pix
// e contagem ao vivo. Estilos próprios (lf-*), injetados aqui, sem
// regenerar o app.css.
const LF_CSS = `
.lf-bar{display:flex;align-items:center;gap:6px;overflow-x:auto;scrollbar-width:none;margin:6px -16px 0;padding:0 16px}
.lf-bar::-webkit-scrollbar{display:none}
.lf-chip{flex-shrink:0;display:inline-flex;align-items:center;gap:5px;height:30px;padding:0 10px;border-radius:8px;background:#fff;border:1px solid #e3e0db;font:700 12.5px Archivo,system-ui,sans-serif;color:#222;white-space:nowrap}
.lf-chip:active{background:#f4f2ef}
.lf-chip .lf-n{color:#d90429;font-weight:900}
.lf-chip.lf-on{border-color:#222;padding-right:7px}
.lf-chip.lf-on .lf-x{color:#888;display:inline-flex}
.lf-ck{width:14px;height:14px;border-radius:4px;border:1.5px solid #b5b0a8;display:inline-flex;align-items:center;justify-content:center;flex-shrink:0;transition:background .15s,border-color .15s}
[aria-pressed=true] .lf-ck{background:#111;border-color:#111;color:#fff}
.lf-chip[aria-pressed=true]{border-color:#222}
.lf-sortsel{appearance:none;-webkit-appearance:none;background:transparent;border:0;font:inherit;color:inherit;padding:0;outline:none}
.lf-ov{position:fixed;inset:0;z-index:70;background:rgba(0,0,0,.4);display:flex;align-items:flex-end;justify-content:center;animation:lf-fade .2s ease-out}
.lf-panel{width:100%;max-width:560px;max-height:80dvh;background:#fff;border-radius:18px 18px 0 0;display:flex;flex-direction:column;animation:lf-up .3s cubic-bezier(.2,1,.4,1);padding-bottom:env(safe-area-inset-bottom)}
@media (min-width:1024px){.lf-ov{align-items:stretch;justify-content:flex-end}.lf-panel{max-width:360px;max-height:none;height:100dvh;border-radius:0;animation:lf-side .28s cubic-bezier(.2,1,.4,1)}}
.lf-head{display:flex;align-items:center;justify-content:space-between;padding:12px 16px 8px}
.lf-head h2{font:900 16px Archivo,system-ui,sans-serif}
.lf-close{width:34px;height:34px;border-radius:999px;display:flex;align-items:center;justify-content:center;color:#555}
.lf-body{overflow-y:auto;padding:0 16px 8px;flex:1;min-height:0}
.lf-sec{padding:10px 0}
.lf-sec h3{font:800 11.5px Archivo,system-ui,sans-serif;text-transform:uppercase;letter-spacing:.05em;color:#8a8a8a;margin-bottom:7px}
.lf-opts{display:flex;flex-wrap:wrap;gap:6px}
.lf-opt{display:inline-flex;align-items:center;gap:5px;height:32px;padding:0 10px;border-radius:8px;border:1px solid #e3e0db;background:#fff;font:600 13px Archivo,system-ui,sans-serif;color:#222}
.lf-opt small{font-size:11px;color:#9a9a9a;font-weight:600}
.lf-opt[aria-pressed=true],.lf-opt[aria-checked=true]{border-color:#111;box-shadow:inset 0 0 0 1px #111;font-weight:800}
.lf-opt:disabled{opacity:.35}
.lf-foot{display:flex;align-items:center;gap:12px;padding:10px 16px 12px;border-top:1px solid #f0eeea}
.lf-clear{height:44px;padding:0 6px;font:700 13.5px Archivo,system-ui,sans-serif;color:#555;text-decoration:underline}
.lf-go{flex:1;height:44px;border-radius:10px;background:#111;color:#fff;font:800 14px Archivo,system-ui,sans-serif}
.lf-go:disabled{background:#bbb}
.lf-num{display:inline-block;animation:lf-bump .3s ease-out}
.lf-empty{margin:24px auto;max-width:320px;text-align:center}
.lf-empty b{display:block;font:800 16px Archivo,system-ui,sans-serif;margin-top:6px}
.lf-empty p{font-size:13.5px;color:#6b6b6b;margin-top:4px}
.lf-empty button{margin-top:12px;height:40px;padding:0 16px;border-radius:10px;border:1px solid #222;font:700 13.5px Archivo,system-ui,sans-serif}
.lf-line{display:flex;align-items:center;justify-content:center;gap:14px;margin-top:4px}
.lf-line a{display:inline-flex;align-items:center;gap:6px;min-height:34px;font:700 12.5px Archivo,system-ui,sans-serif;color:#128c4b}
.lf-line button{min-height:34px;font:600 12px Archivo,system-ui,sans-serif;color:#8a8a8a;text-decoration:underline}
.lf-share{margin-top:4px;margin-bottom:10px;display:flex;flex-wrap:wrap;align-items:center;gap:10px;border-radius:14px;border:1.5px dashed #b9b3aa;background:#fff;padding:10px 10px 10px 12px}
.lf-share .lf-ic{width:40px;height:40px;border-radius:12px;background:#e9f8ef;color:#128c4b;display:flex;align-items:center;justify-content:center;flex-shrink:0}
.lf-share b{display:block;font:800 14px Archivo,system-ui,sans-serif;line-height:1.2}
.lf-share span.lf-sub{display:block;font-size:12px;color:#6b6b6b;line-height:1.3;margin-top:2px}
.lf-share .lf-acts{display:flex;gap:8px;width:100%}
.lf-share a.lf-wa{flex:1;display:inline-flex;align-items:center;justify-content:center;gap:6px;min-height:42px;padding:0 12px;border-radius:10px;background:#00a651;color:#fff;font:900 12.5px Archivo,system-ui,sans-serif;text-transform:uppercase}
.lf-share button.lf-cp{flex-shrink:0;display:inline-flex;gap:5px;padding:0 12px;font:800 12.5px Archivo,system-ui,sans-serif;height:42px;border-radius:10px;border:1.5px solid #e2ded8;display:flex;align-items:center;justify-content:center;color:#444}
.lf-share[data-ok] button.lf-cp{border-color:#00a651;color:#00a651}
.lf-recv-it{display:flex;gap:10px;align-items:center;padding:10px 0;border-bottom:1px solid #f0eeea}
.lf-recv-it:last-child{border-bottom:0}
.lf-recv-it img,.lf-recv-it .lf-noimg{width:58px;height:58px;border-radius:10px;object-fit:contain;background:#fff;border:1px solid #eee;flex-shrink:0}
.lf-recv-it[data-off] img{opacity:.45;filter:grayscale(1)}
.lf-recv-it p{font:700 14px Archivo,system-ui,sans-serif;line-height:1.2}
.lf-recv-it .lf-fl{display:inline-block;margin-top:3px;font-size:12px;background:#f2f0ed;border-radius:6px;padding:1px 6px}
.lf-recv-it .lf-pr{font:900 15px Archivo,system-ui,sans-serif;color:#128c4b;white-space:nowrap;text-align:right}
.lf-recv-it .lf-pr small{display:block;font:600 11px system-ui,sans-serif;color:#777}
.lf-tag{display:inline-block;margin-top:4px;font:800 11px Archivo,system-ui,sans-serif;border-radius:6px;padding:2px 7px;background:#fff1f3;color:#b00020}
.lf-tag.lf-pick{background:#fff6d6;color:#5c4300;border:0;cursor:pointer;text-decoration:underline}
.lf-hello{display:flex;gap:12px;align-items:center;background:linear-gradient(110deg,#111 0%,#2a0008 100%);color:#fff;border-radius:16px;padding:14px;margin:14px 0 6px}
.lf-hello .lf-gift{width:46px;height:46px;border-radius:14px;background:#d90429;display:flex;align-items:center;justify-content:center;flex-shrink:0;animation:lf-wig 1.4s .4s ease-in-out 2}
.lf-hello b{font:900 16px Archivo,system-ui,sans-serif;display:block}
.lf-hello span{font-size:12.5px;color:#ddd}
@keyframes lf-fade{from{opacity:0}}
@keyframes lf-up{from{transform:translateY(100%)}}
@keyframes lf-side{from{transform:translateX(100%)}}
@keyframes lf-bump{0%{transform:translateY(-4px);opacity:.3}100%{transform:none;opacity:1}}
@keyframes lf-wig{0%,100%{transform:rotate(0)}20%{transform:rotate(-12deg)}40%{transform:rotate(10deg)}60%{transform:rotate(-6deg)}80%{transform:rotate(4deg)}}
@media (prefers-reduced-motion:reduce){.lf-ov,.lf-panel,.lf-num,.lf-hello .lf-gift{animation:none!important}.lf-ck{transition:none}}
`;
if (typeof document !== "undefined" && !document.getElementById("lf-css")) {
  const s = document.createElement("style");
  s.id = "lf-css";
  s.textContent = LF_CSS;
  document.head.appendChild(s);
}

function lfB64Decode(code: string): string {
  const s = code.replace(/-/g, "+").replace(/_/g, "/");
  const bin = atob(s + "===".slice((s.length + 3) % 4));
  return new TextDecoder().decode(Uint8Array.from(bin, (c) => c.charCodeAt(0)));
}

function readListHash(): string | null {
  const m = /^#lista-([A-Za-z0-9_-]+)/.exec(window.location.hash);
  if (!m?.[1]) return null;
  try {
    return lfB64Decode(m[1]);
  } catch {
    return null;
  }
}

type ReceivedItem = {
  code: string;
  product: Product | null;
  flavor: string;
  qty: number;
  status: "ok" | "sabor" | "esgotado" | "sumiu";
};

function resolveList(text: string, products: Product[], settings: Settings): ReceivedItem[] {
  const norm = (s: string) => s.trim().toLowerCase();
  return text
    .split("|")
    .filter(Boolean)
    .slice(0, 40)
    .map((entry) => {
      const star = entry.lastIndexOf("*");
      const code = star > 0 ? entry.slice(0, star) : entry;
      const qty = Math.max(1, Math.min(99, Number(entry.slice(star + 1)) || 1));
      let product: Product | null = null;
      let flavor = "";
      const at = code.indexOf("@");
      if (at > 0) {
        const base = code.slice(0, at);
        const wanted = code.slice(at + 1);
        product =
          products.find((p) => (base.startsWith("#") ? p.id === Number(base.slice(1)) : p.sku === base)) ?? null;
        if (product) flavor = flavorOptions(product).find((f) => norm(f) === norm(wanted)) ?? "";
      } else {
        for (const p of products) {
          const v = p.variants.find((x) => x.sku && x.sku === code);
          if (v) {
            product = p;
            flavor = v.label;
            break;
          }
        }
        if (!product) product = products.find((p) => p.sku === code || `#${p.id}` === code) ?? null;
      }
      if (!product || !inStorefront(product, settings)) return { code, product: null, flavor, qty, status: "sumiu" as const };
      const options = flavorOptions(product);
      if (!flavor && options.length === 1) flavor = options[0]!;
      if (!flavor && options.length > 1) return { code, product, flavor, qty, status: "sabor" as const };
      const stock = flavorStock(product, flavor);
      if (isOutOfStock(product) || (stock !== null && stock <= 0))
        return { code, product, flavor, qty, status: "esgotado" as const };
      return { code, product, flavor, qty: stock !== null ? Math.min(qty, stock) : qty, status: "ok" as const };
    });
}

// Cartão no carrinho: manda a lista pelo WhatsApp (mesma aba) ou copia o link.
function ShareListCard({
  items,
  settings,
}: {
  items: { product: Product; line: CartLine }[];
  settings: Settings;
}) {
  const [copied, setCopied] = useState(false);
  if (items.length === 0) return null;
  const message = buildListMessage(items, settings);
  const href = `https://wa.me/?text=${encodeURIComponent(message)}`;
  return (
    <div className="lf-share" data-ok={copied ? "" : undefined}>
      <span className="lf-ic" aria-hidden>
        <Share2 size={19} />
      </span>
      <span className="min-w-0 flex-1">
        <b>Mandar a lista pra um amigo</b>
        <span className="lf-sub">Não vai pra loja: você escolhe o contato. Quem abrir recebe o carrinho já montado.</span>
      </span>
      <span className="lf-acts">
      <a className="lf-wa" href={href} {...whatsappLinkProps()} aria-label="Enviar a lista pra um amigo pelo WhatsApp">
        <Share2 size={16} aria-hidden /> Enviar pra um amigo
      </a>
      <button
        type="button"
        className="lf-cp"
        aria-label={copied ? "Link copiado" : "Copiar link da lista"}
        onClick={() => {
          void navigator.clipboard?.writeText(message).then(
            () => {
              setCopied(true);
              window.setTimeout(() => setCopied(false), 2200);
            },
            () => window.prompt("Copie a lista:", message),
          );
        }}
      >
        {copied ? <Check size={16} aria-hidden /> : <Copy size={15} aria-hidden />}
        {copied ? "Copiado" : "Copiar"}
      </button>
      </span>
    </div>
  );
}

// Quem abriu o link: janela com os itens e "Colocar no carrinho".
function ReceivedListSheet({
  items,
  settings,
  cartCount,
  onAccept,
  onPickFlavor,
  onClose,
}: {
  items: ReceivedItem[];
  settings: Settings;
  cartCount: number;
  onAccept: (ok: ReceivedItem[]) => void;
  onPickFlavor: (p: Product) => void;
  onClose: () => void;
}) {
  useBackLayer(() => {
    onClose();
    return false;
  });
  const ok = items.filter((i) => i.status === "ok");
  const totalCents = ok.reduce((s, i) => s + effectivePrice(i.product!, i.flavor) * i.qty, 0);
  const pixCents = totalCents - pixDiscountFor(totalCents, settings);
  const units = ok.reduce((n, i) => n + i.qty, 0);
  return (
    <div className="lf-ov" role="dialog" aria-modal="true" aria-label="Lista que mandaram pra você" onClick={(e) => e.target === e.currentTarget && onClose()}>
      <div className="lf-panel">
        <div className="lf-head">
          <h2>Lista pra você</h2>
          <button type="button" className="lf-close" aria-label="Fechar" onClick={onClose}>
            <X size={20} strokeWidth={2.5} aria-hidden />
          </button>
        </div>
        <div className="lf-body">
          <div className="lf-hello">
            <span className="lf-gift" aria-hidden>
              <ShoppingCart size={22} />
            </span>
            <span>
              <b>Alguém montou esse pedido pra você</b>
              <span>Confira os itens e coloque tudo no carrinho com um toque.</span>
            </span>
          </div>
          {items.map((it, i) => {
            const p = it.product;
            const img = p ? flavorImage(p, it.flavor) : null;
            const cents = p ? effectivePrice(p, it.flavor) * it.qty : 0;
            return (
              <div key={i} className="lf-recv-it" data-off={it.status !== "ok" ? "" : undefined}>
                {img ? <img src={img} alt="" /> : <span className="lf-noimg" />}
                <div className="min-w-0 flex-1">
                  <p className="line-clamp-2">
                    {it.qty}x {p ? p.name : "Produto"}
                  </p>
                  {it.flavor && <span className="lf-fl">Sabor: <strong>{it.flavor}</strong></span>}
                  {it.status === "esgotado" && <span className="lf-tag">Esgotado no momento</span>}
                  {it.status === "sumiu" && <span className="lf-tag">Não está mais no site</span>}
                  {it.status === "sabor" && p && (
                    <button type="button" className="lf-tag lf-pick" onClick={() => onPickFlavor(p)}>
                      Escolher o sabor
                    </button>
                  )}
                </div>
                {it.status === "ok" && p && (
                  <span className="lf-pr">
                    {brl(cents - pixDiscountFor(cents, settings))}
                    <small>no Pix</small>
                  </span>
                )}
              </div>
            );
          })}
          {ok.length > 0 && (
            <div className="mt-2 flex items-baseline justify-between rounded-xl bg-[#f2faf5] px-3 py-2.5">
              <span className="text-[13px] font-bold text-[#128c4b]">
                {units} {units === 1 ? "item" : "itens"} · no Pix ou dinheiro
              </span>
              <span className="font-display text-[20px] font-black text-[#128c4b]">{brl(pixCents)}</span>
            </div>
          )}
          {cartCount > 0 && ok.length > 0 && (
            <p className="mt-3 rounded-lg bg-[var(--space-surface-alt)] px-3 py-2 text-[12.5px] text-[var(--dim)]">
              Você já tinha {cartCount} {cartCount === 1 ? "item" : "itens"} no carrinho: eles continuam lá, junto com estes.
            </p>
          )}
        </div>
        <div className="lf-foot">
          <button type="button" className="lf-clear" onClick={onClose}>
            Agora não
          </button>
          <button type="button" className="lf-go" style={{ background: "#00a651" }} disabled={ok.length === 0} onClick={() => onAccept(ok)}>
            {ok.length === 0 ? "Nada disponível" : "Colocar no carrinho"}
          </button>
        </div>
      </div>
    </div>
  );
}
