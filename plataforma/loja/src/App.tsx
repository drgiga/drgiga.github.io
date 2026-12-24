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

import { enviarPedidoAoPainel } from "./shim/painel-pedido";
import { estoqueDeAgora } from "./shim/local-api";
import {
  useCallback,
  Fragment,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ComponentType,
  type CSSProperties,
  type FormEvent,
  type MouseEvent as ReactMouseEvent,
  type PointerEvent as ReactPointerEvent,
  type ReactNode,
} from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  ArrowRight,
  Banknote,
  Bike,
  BicepsFlexed,
  Check,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  ChevronUp,
  ClipboardCheck,
  Clock,
  Bell,
  Copy,
  CreditCard,
  Dumbbell,
  Eye,
  EyeOff,
  Flame,
  Handshake,
  Heart,
  HeartPulse,
  Home,
  Leaf,
  ImagePlus,
  LayoutGrid,
  MapPin,
  Menu,
  MessageCircle,
  Minus,
  Package,
  Pencil,
  Pill,
  Plus,
  QrCode,
  RefreshCw,
  Search,
  Settings2,
  Share2,
  ShoppingCart,
  Sparkles,
  Star,
  Store,
  TicketPercent,
  Trash2,
  TriangleAlert,
  Trophy,
  Truck,
  Upload,
  Users,
  Wallet,
  X,
  Zap,
  type LucideIcon,
  ShieldCheck,
  Lock,
  SlidersHorizontal,
  ArrowUpDown,
} from "lucide-react";
import { BannerClube, ClubeSheet, QueroParticipar, RendePontos, UsarCredito } from "./Clube";
import { abrirClube, amigoClube, carregarConta, creditoPara, jaPediuClube, marcarPediuClube, pontosDaCompra, previaClube, tokenClube } from "./shim/clube";
import { useClube } from "./shim/clube-react";
import { buildReceiptMessage, type ReceiptData } from "./shim/receipt";
import { fileToBase64, setFailureNoticeText, actionFields } from "./shim/sdk-client";
import type { Actions } from "../../server/src/actions";
import { api, type ApiResponse } from "./api";
import { buildSearchIndex, searchCatalog, type SearchOutcome } from "./search";
import { flyToCart } from "./shim/cart-fly";
import { iniciarPagamentoOnline, servidorPagamento } from "./shim/pagamento-online";
// Pagamento online (Pix InfinitePay + cartão Asaas): só com <meta name="pagamento-servidor"> no index.html.
const PAG_ONLINE = typeof document !== "undefined" && !!servidorPagamento();
import { buzz, confetti, countTo, heartBurst } from "./shim/delight";
import { couponPop } from "./shim/delight-ui";
import { getWatches, isWatching, toggleWatch, removeWatch, onWatchesChange, takePreselect, setPreselect, ringBell } from "./shim/novidades";
// Logo oficial em alta definição enviada pelo Fernando (15/12/2026),
// fundo preto removido: PNG transparente recortado no desenho, pra
// assentar direto no cabeçalho preto (cópia em
// ~/workspace/dr-giga/logo-dr-giga-transparente.png).
const logoDrGiga = "c/358.webp";
const imgIsolateCarne = "";
const imgByobeef900 = "";
const imgByobeefSache = "";
const imgBestWheyIso = "";
const imgByohydro907 = "";
const imgByohydroSache = "";
const imgWhey2wSache = "";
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
// Artes dos banners de campanha da página inicial: as da Byopure
// (Whey 2W e Whey Salgado) foram aprovadas pelo Fernando no chat
// (15/12/2026) e recompostas no formato do card — celular e
// desktop — mantendo os mesmos produtos e textos dos banners
// panorâmicos originais, preenchendo o card inteiro sem faixa
// vazia e sem título por cima; as outras são artes próprias
// geradas pra loja, cena escura preto/vermelho com espaço livre à
// esquerda pro título, sem imagem copiada de outra loja — a do
// banner institucional é o motoqueiro entregador (capacete e
// mochila vermelhos, linhas de velocidade), celular e desktop,
// personagem inteiro à direita e título à esquerda.
const imgBannerWheyByopure = "c/361.webp";
const imgBannerWheyByopureMobile = "c/362.webp";
const imgBannerWheySalgado = "c/363.webp";
const imgBannerWheySalgadoMobile = "c/364.webp";
const imgBannerEntregaMoto = "c/365.webp";
const imgBannerEntregaMotoMobile = "c/366.webp";
// Artes que o Fernando fez no GPT e mandou no chat (15/12/2026),
// adaptadas ao card sem cortar texto nem produto. Nome de arquivo
// novo (-gpt) de propósito: a substituição anterior não apareceu
// no celular dele, então nada de reaproveitar o nome da arte velha.
const imgBannerProteinCrush = "c/367.webp";
const imgBannerProteinCrushMobile = "c/368.webp";
const imgBannerCampanha = "";
const imgBannerZeroLactose = "";
const imgBannerObjetivo = "";
// Arte final dos quatro banners de categoria que o Fernando fez
// no GPT e mandou no chat numa imagem só (15/12/2026), recortada
// banner a banner sem corte nem distorção: Proteínas e Creatinas
// em fundo claro, Pré-treinos e Vitaminas em fundo preto, três
// produtos por banner, identidade branco/preto/vermelho da loja.
const imgCatProteinas = "c/371.webp";
const imgCatPreTreinos = "c/372.webp";
const imgCatCreatinas = "c/373.webp";
const imgCatVitaminas = "c/374.webp";
// Fotos dos banners de parceria do final da home (banco de imagem
// Pexels, cópias próprias em assets/parceria/ — procedência no
// DATA-PLAN.md): nutricionista sorrindo com legumes e atleta de
// regata preta com luz vermelha, sem as pessoas da Growth.
const imgParceriaNutricionista = "c/369.webp";
const imgParceriaTimeGiga = "c/370.webp";

setFailureNoticeText(() => "Algo não saiu como esperado. Tente de novo.");

const FIELDS = actionFields<typeof Actions>();

type Catalog = ApiResponse<typeof api, "listCatalog">;
type Product = Catalog["products"][number];
type Settings = Catalog["settings"];
type Order = ApiResponse<typeof api, "listOrders">["orders"][number];
type Coupon = ApiResponse<typeof api, "listCoupons">["coupons"][number];
type Category = Product["category"];
type CampaignBanner = Settings["campaignBanners"][number];
type PartnerBanner = Settings["partnerBanners"][number];
type ShippingBand = Settings["shipping"]["bands"][number];
type ImageArg = { dataBase64: string; mimeType: string } | "keep" | "remove";
type PaymentMethod = "pix" | "cartao" | "dinheiro" | "online";

type CartLine = { key: string; productId: number; flavor: string; qty: number };

// Cliente que volta (checkout expresso, como Shopify/Mercado Livre):
// nome, celular e endereço do último pedido ficam SÓ neste aparelho
// (localStorage "drgiga-cliente"). Na próxima compra já vem tudo
// preenchido e o carrinho pula direto pro pagamento, com "Alterar"
// em cada bloco. "Não é você?" apaga.
type SavedCustomer = {
  name: string;
  phone: string;
  email?: string;
  // Só a marca de que o CPF já foi informado: o número nunca fica guardado no aparelho.
  cpfOk?: boolean;
  delivery: "entrega" | "retirada";
  cep: string;
  street: string;
  addressNumber: string;
  complement: string;
  neighborhood: string;
  city: string;
  state: string;
  reference: string;
  payment: PaymentMethod;
};
const SAVED_CUSTOMER_KEY = "drgiga-cliente";

function readSavedCustomer(): SavedCustomer | null {
  try {
    const raw = window.localStorage.getItem(SAVED_CUSTOMER_KEY);
    if (!raw) return null;
    const c = JSON.parse(raw) as Partial<SavedCustomer>;
    if (typeof c !== "object" || c === null || typeof c.name !== "string" || typeof c.phone !== "string") {
      return null;
    }
    const str = (v: unknown) => (typeof v === "string" ? v : "");
    return {
      name: c.name,
      phone: c.phone,
      email: str(c.email),
      cpfOk: c.cpfOk === true,
      delivery: c.delivery === "retirada" ? "retirada" : "entrega",
      cep: str(c.cep),
      street: str(c.street),
      addressNumber: str(c.addressNumber),
      complement: str(c.complement),
      neighborhood: str(c.neighborhood),
      city: str(c.city),
      state: str(c.state),
      reference: str(c.reference),
      payment: (["pix", "cartao", "dinheiro", "online"] as const).includes(c.payment as PaymentMethod)
        ? (c.payment as PaymentMethod)
        : "pix",
    };
  } catch {
    return null;
  }
}

function writeSavedCustomer(c: SavedCustomer | null) {
  try {
    if (c) window.localStorage.setItem(SAVED_CUSTOMER_KEY, JSON.stringify(c));
    else window.localStorage.removeItem(SAVED_CUSTOMER_KEY);
  } catch {
    /* sem espaço: segue sem guardar */
  }
}

// Celular com máscara enquanto digita: (81) 99999-9999.
function formatPhoneBR(value: string): string {
  let d = value.replace(/\D/g, "");
  if (d.startsWith("55") && d.length > 11) d = d.slice(2);
  d = d.slice(0, 11);
  if (d.length === 0) return "";
  if (d.length <= 2) return `(${d}`;
  if (d.length <= 6) return `(${d.slice(0, 2)}) ${d.slice(2)}`;
  if (d.length <= 10) return `(${d.slice(0, 2)}) ${d.slice(2, 6)}-${d.slice(6)}`;
  return `(${d.slice(0, 2)}) ${d.slice(2, 7)}-${d.slice(7)}`;
}

// E-mail no checkout (Fernando, 21/12): config.checkoutEmail
// {ativo, obrigatorio}. Sem a chave no dados.json: campo aparece e é
// opcional. Controle no painel (Configurar > Pedido e checkout).
function checkoutEmailConfig(settings: unknown): { on: boolean; required: boolean } {
  const c = (settings as { checkoutEmail?: { ativo?: boolean; obrigatorio?: boolean } | null } | undefined)
    ?.checkoutEmail;
  const on = c?.ativo !== false;
  return { on, required: on && c?.obrigatorio === true };
}
// CPF opcional no checkout (Fernando, 23/12): config.checkoutCpf
// {ativo, dica}. SEM a chave = desligado (a loja fica como era).
// O CPF vai só para o painel da loja; não entra na mensagem do WhatsApp.
const CPF_HINT = "Só a loja vê. Ajuda a achar seu cadastro na hora, sem criar outro repetido.";
function checkoutCpfConfig(settings: unknown): { on: boolean; hint: string } {
  const c = (settings as { checkoutCpf?: { ativo?: boolean; dica?: string } | null } | undefined)?.checkoutCpf;
  return { on: c?.ativo === true, hint: (typeof c?.dica === "string" && c.dica.trim()) || CPF_HINT };
}
function formatCpf(v: string): string {
  const d = v.replace(/\D/g, "").slice(0, 11);
  return d
    .replace(/^(\d{3})(\d)/, "$1.$2")
    .replace(/^(\d{3})\.(\d{3})(\d)/, "$1.$2.$3")
    .replace(/^(\d{3})\.(\d{3})\.(\d{3})(\d)/, "$1.$2.$3-$4");
}
function isValidCpf(v: string): boolean {
  const d = v.replace(/\D/g, "");
  if (d.length !== 11 || /^(\d)\1{10}$/.test(d)) return false;
  const digit = (n: number) => {
    let sum = 0;
    for (let i = 0; i < n; i++) sum += Number(d[i]) * (n + 1 - i);
    return ((sum * 10) % 11) % 10;
  };
  return digit(9) === Number(d[9]) && digit(10) === Number(d[10]);
}
function isValidEmail(v: string): boolean {
  return /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(v.trim());
}

// "Complete seu pedido": sugestões de verdade do catálogo (com estoque
// e foto, preço real, nada inventado). Prioriza o que COMPLETA o que
// já está no carrinho (whey pede creatina/coqueteleira; creatina pede
// whey...), os mais vendidos e, faltando pouco pro frete grátis, o
// item que fecha a diferença sem passar muito dela.
const COMPLEMENT_HINTS: Record<string, string[]> = {
  proteinas: ["creatina-aminoacidos", "pre-treino-energia", "acessorios", "vitaminas-saude"],
  "creatina-aminoacidos": ["proteinas", "pre-treino-energia", "acessorios"],
  "pre-treino-energia": ["creatina-aminoacidos", "proteinas"],
  "perder-peso": ["vitaminas-saude", "proteinas"],
  "vitaminas-saude": ["proteinas", "creatina-aminoacidos"],
  snacks: ["proteinas", "snacks"],
  acessorios: ["proteinas", "creatina-aminoacidos"],
};
// Nunca sugerimos sozinhos: pré-hormonais e "outros".
const NO_SUGGEST_MAINS = new Set(["pre-hormonais", "outros"]);

function suggestCompletions(
  products: Product[],
  cart: CartLine[],
  settings: Settings,
  missingPixCents: number,
  limit = 8,
): { product: Product; flavor: string; priceCents: number; unlocksFree: boolean }[] {
  const inCart = new Set(cart.map((l) => l.productId));
  const cartProducts = products.filter((p) => inCart.has(p.id));
  const cartMains = new Set(cartProducts.map((p) => mainCategoryOf(p.category) as string));
  const wanted = new Set<string>();
  for (const main of cartMains) for (const w of COMPLEMENT_HINTS[main] ?? []) wanted.add(w);
  const pixFactor = 1 - (pixDiscountFor(10000, settings) / 10000);
  const scored = products
    .filter(
      (p) =>
        !inCart.has(p.id) &&
        // Nada do mesmo tipo do que já está no carrinho (2 creatinas, 2 wheys).
        !cartProducts.some((c) => c.category === p.category) &&
        inStorefront(p, settings) &&
        !isOutOfStock(p) &&
        !NO_SUGGEST_MAINS.has(mainCategoryOf(p.category)),
    )
    .map((p) => {
      const flavors = flavorOptions(p).filter((f) => {
        const st = flavorStock(p, f);
        return st === null || st > 0;
      });
      if (flavorOptions(p).length > 0 && flavors.length === 0) return null;
      const flavor = flavors[0] ?? "";
      const priceCents = effectivePrice(p, flavor);
      const pixPrice = Math.round(priceCents * pixFactor);
      const main = mainCategoryOf(p.category) as string;
      let score = 0;
      if (wanted.has(main)) score += 4;
      else if (!cartMains.has(main)) score += 1;
      if (p.bestSeller) score += 3;
      const unlocksFree = missingPixCents > 0 && pixPrice >= missingPixCents;
      if (missingPixCents > 0) {
        if (unlocksFree) score += 4 - Math.min(3, (pixPrice - missingPixCents) / Math.max(missingPixCents, 3000));
        else score += (pixPrice / missingPixCents) * 1.5;
      } else if (priceCents <= 8000) {
        score += 1.5;
      }
      if (priceCents > 40000) score -= 2;
      return { product: p, flavor, priceCents, unlocksFree, score };
    })
    .filter((x): x is NonNullable<typeof x> => x !== null)
    .sort((a, b) => b.score - a.score || a.priceCents - b.priceCents);
  // Um por marca+categoria, pra não sugerir 3 wheys iguais.
  // Variedade: primeiro um de cada tipo, depois completa (sem repetir
  // marca+categoria), pra lista não virar 4 creatinas seguidas.
  const seen = new Set<string>();
  const usedCat = new Set<string>();
  const out: { product: Product; flavor: string; priceCents: number; unlocksFree: boolean }[] = [];
  for (const pass of [0, 1]) {
    for (const x of scored) {
      if (out.length >= limit) break;
      const k = `${mainCategoryOf(x.product.category)}|${x.product.brand}`;
      if (seen.has(k)) continue;
      if (pass === 0 && usedCat.has(String(x.product.category))) continue;
      seen.add(k);
      usedCat.add(String(x.product.category));
      out.push({ product: x.product, flavor: x.flavor, priceCents: x.priceCents, unlocksFree: x.unlocksFree });
    }
  }
  return out;
}

// "Leve junto" (18/12/2026): par certo pra cada tipo de produto, com o
// motivo em poucas palavras. Só produtos reais com estoque e foto.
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
function leveJunto(
  products: Product[],
  product: Product,
  settings: Settings,
): { product: Product; flavor: string; why: string }[] {
  const rule = LEVE_JUNTO_PAIRS.find((r) => r.from.test(String(product.category)));
  if (!rule) return [];
  const used = new Set<number>([product.id]);
  const out: { product: Product; flavor: string; why: string }[] = [];
  for (const pair of rule.pairs) {
    if (out.length >= 3) break;
    const pick = products
      .filter(
        (p) =>
          !used.has(p.id) &&
          p.category !== product.category &&
          pair.cats.includes(String(p.category)) &&
          !/sach|dose|salgad/i.test(p.name) &&
          inStorefront(p, settings) &&
          !isOutOfStock(p),
      )
      .map((p) => {
        const fl = flavorOptions(p).filter((f) => {
          const st = flavorStock(p, f);
          return st === null || st > 0;
        });
        return flavorOptions(p).length > 0 && fl.length === 0 ? null : { p, flavor: fl[0] ?? "" };
      })
      .filter((x): x is { p: Product; flavor: string } => x !== null)
      .sort(
        (a, b) =>
          pair.cats.indexOf(String(a.p.category)) - pair.cats.indexOf(String(b.p.category)) ||
          Number(b.p.bestSeller) - Number(a.p.bestSeller) ||
          effectivePrice(a.p, a.flavor) - effectivePrice(b.p, b.flavor),
      )[0];
    if (pick) {
      used.add(pick.p.id);
      out.push({ product: pick.p, flavor: pick.flavor, why: pair.why });
    }
  }
  return out;
}

// Descrição em menus (18/12/2026): descricoes.json traz tópicos em
// <section data-secao="Título">…</section>; sem isso, vira um menu só.
function descriptionSections(htmlText: string): { title: string; html: string }[] {
  const out: { title: string; html: string }[] = [];
  const re = /<section data-secao="([^"]+)">([\s\S]*?)<\/section>/g;
  let m: RegExpExecArray | null;
  while ((m = re.exec(htmlText))) if (m[2].trim()) out.push({ title: m[1], html: m[2] });
  return out.length ? out : [{ title: "Descrição", html: htmlText }];
}

// Comprar de novo sem login (15/12/2026): cada pedido fechado neste
// aparelho guarda os itens aqui (localStorage), e a página de
// Favoritos mostra o último pedido pra adicionar de volta ao
// carrinho num toque. Login/histórico na conta é etapa do link
// público; por enquanto, o aparelho é a memória do cliente.
type DeviceOrder = {
  orderId: number;
  at: string;
  items: { productId: number; flavor: string; qty: number }[];
};

// Vistos recentemente (ideia 5, 17/12/2026): ids no aparelho.
const VIEWED_KEY = "drgiga-vistos";
function readViewedProducts(): number[] {
  try {
    const raw = JSON.parse(window.localStorage.getItem(VIEWED_KEY) || "[]");
    return Array.isArray(raw) ? raw.filter((x) => typeof x === "number") : [];
  } catch {
    return [];
  }
}
function rememberViewedProduct(id: number) {
  try {
    const next = [id, ...readViewedProducts().filter((x) => x !== id)].slice(0, 12);
    window.localStorage.setItem(VIEWED_KEY, JSON.stringify(next));
  } catch {
    // ignore
  }
}

function readDeviceOrders(): DeviceOrder[] {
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

function saveDeviceOrder(order: DeviceOrder) {
  try {
    const previous = readDeviceOrders().filter((o) => o.orderId !== order.orderId);
    window.localStorage.setItem(
      "drgiga-pedidos",
      JSON.stringify([order, ...previous].slice(0, 10)),
    );
  } catch {
    // Sem armazenamento no aparelho, comprar de novo não fica salvo.
  }
}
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
type LineIcon = ComponentType<LineIconProps>;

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
const WheyPotIcon = lineIcon(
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
const CreatinePotIcon = lineIcon(
  <>
    <ellipse cx="12" cy="6.8" rx="8.1" ry="1.8" />
    <path d="M3.9 6.8v3.8c0 1 3.6 1.8 8.1 1.8s8.1-.8 8.1-1.8V6.8" />
    <path d="M4.7 12.6c2.3.8 4.7 1.2 7.3 1.2s5-.4 7.3-1.2" />
    <path d="M4.7 12.6v5.2a2.6 2.6 0 0 0 2.6 2.6h9.4a2.6 2.6 0 0 0 2.6-2.6v-5.2" />
  </>,
);

// Barrinha de proteína na embalagem: selos nas pontas e os gomos
// da barra no meio.
const ProteinBarIcon = lineIcon(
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
const ShakerIcon = lineIcon(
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
type MainCategoryKey =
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
  subcategories: { key: Category; label: string }[];
};

const TAXONOMY: MainCategoryDef[] = [
  {
    key: "proteinas",
    label: "Proteínas",
    shortLabel: "Proteínas",
    icon: WheyPotIcon,
    iconClass: "bg-white",
    chipPrompt: "Tipo de proteína:",
    subcategories: [
      { key: "proteinas-whey", label: "Whey Protein" },
      { key: "proteinas-concentrado", label: "Concentrado" },
      { key: "proteinas-isolado-hidrolisado", label: "Isolado/Hidrolisado" },
      { key: "proteinas-blends", label: "Blends" },
      { key: "proteinas-hipercalorico", label: "Hipercalórico" },
      { key: "proteinas-carne", label: "Beef Protein / Proteína da Carne" },
      { key: "proteinas-zero-lactose", label: "Zero Lactose" },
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

function mainCategoryOf(category: Category): MainCategoryKey {
  return MAIN_BY_CATEGORY.get(category)?.key ?? "outros";
}

// Rótulo completo da categoria do produto (Gerenciar, busca): a
// subcategoria carrega a categoria principal junto.
const CATEGORY_LABELS: Record<Category, string> = Object.fromEntries(
  TAXONOMY.flatMap((main) =>
    main.subcategories.map((sub) => [
      sub.key,
      main.subcategories.length > 1 ? `${main.label} · ${sub.label}` : main.label,
    ]),
  ),
) as Record<Category, string>;

// Fotos reais dos produtos do teste zero lactose (material do catálogo de
// 14/12/2026), ligadas pelo SKU da Olist. Se o dono subir uma foto nova no
// Gerenciar, ela passa a valer no lugar desta.
const PRODUCT_IMAGES: Record<string, string> = {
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


// Valor que conta de 0 até o número (economia no carrinho, 19/12/2026).
function CountUpBrl({ cents }: { cents: number }) {
  const [v, setV] = useState(0);
  const prev = useRef(0);
  useEffect(() => {
    const stop = countTo(prev.current, cents, setV);
    prev.current = cents;
    return stop;
  }, [cents]);
  return <>{brl(v)}</>;
}

function brl(cents: number): string {
  return (cents / 100).toLocaleString("pt-BR", { style: "currency", currency: "BRL" });
}

function centsToInput(cents: number | null): string {
  if (cents === null) return "";
  return (cents / 100).toFixed(2).replace(".", ",");
}

function inputToCents(value: string): number | null {
  const normalized = value.replace(/\./g, "").replace(",", ".").trim();
  if (!normalized) return null;
  const n = Number(normalized);
  if (!Number.isFinite(n) || n <= 0) return null;
  return Math.round(n * 100);
}

function variantOf(p: Product, flavor: string) {
  return p.variants.find((v) => v.label === flavor);
}

// Preço que vale: o da variação escolhida (quando ela tem preço próprio na
// Olist), senão o do produto; promoção sempre ganha do preço normal.
function effectivePrice(p: Product, flavor = ""): number {
  const variant = flavor ? variantOf(p, flavor) : undefined;
  return (
    variant?.promoPriceCents ?? variant?.priceCents ?? p.promoPriceCents ?? p.priceCents
  );
}


// Desconto progressivo por quantidade (prévia 18/12/2026, ideia de
// cliente do Fernando, formato "por quantidade do produto"). Config em
// dados.json config.descontoQuantidade {ativo, faixas:[{min,pct}],
// skus (SÓ produtos selecionados, pedido do Fernando), acumulaComPromocao}.
// Regras do Fernando (18/12): soma com os 5% do Pix/dinheiro, NÃO soma
// com cupom (no carrinho vale o que der mais desconto pro cliente). Conta as unidades do MESMO
// produto no carrinho, somando sabores (2 wheys de sabores diferentes
// = 2 un). Desliga sozinho se a config não existir.
type QtyTier = { min: number; pct: number };
let QTY_DISCOUNT: { tiers: QtyTier[]; onPromo: boolean; skus: Set<string> } | null = null;
// Página do parceiro (Fernando aprovou 22/12): o link /?nutri=CUPOM (ou /?cliente=CUPOM, para clientes antigos) abre só a linha do cupom, com ele já aplicado.
// O cupom (config.cupons) traz "skus" (onde desconta) e "pagina" {nome, titulo, marca}. A indicação fica guardada no
// aparelho por 30 dias, e os preços da visita já aparecem com o desconto. Outro cupom digitado tira este (não somam).
type PartnerLink = { code: string; pct: number; skus: string[]; pcts?: Record<string, number> | null; name: string; title: string; brand: string; kind?: string; photo?: string | null };
const PARTNER_KEY = "drgiga-indicacao";
const PARTNER_VIEW_KEY = "drgiga-indicacao-pagina";
let PARTNER: PartnerLink | null = null;
let PARTNER_ON = false; // false quando o cliente trocou por outro cupom
function readPartnerParam(): string {
  try {
    const q = new URLSearchParams(window.location.search);
    return (q.get("nutri") ?? q.get("cliente") ?? "").trim().toUpperCase().slice(0, 20);
  } catch {
    return "";
  }
}
// O link acabou de ser aberto: guarda a indicação e o cupom dela passa a ser o do pedido.
function startPartnerVisit() {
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
function setPartnerConfig(raw: unknown) {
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
function skuCovered(p: Product, skus: string[] | null | undefined): boolean {
  if (!skus) return true;
  return (!!p.sku && skus.includes(p.sku)) || p.variants.some((v) => !!(v as { sku?: string | null }).sku && skus.includes((v as { sku?: string }).sku!));
}
// Desconto próprio do produto dentro do cupom (Fernando 22/12); sem ele vale a porcentagem geral. Igual a preco.ts.
function couponPctOf(p: Product, general: number, pcts: Record<string, number> | null | undefined): number {
  if (!pcts) return general;
  for (const sku of [p.sku, ...p.variants.map((v) => (v as { sku?: string | null }).sku)]) if (sku && pcts[sku] != null) return pcts[sku];
  return general;
}
// Desconto de um cupom sobre os itens que ele cobre. Porcentagens diferentes somam por grupo, uma conta para cada.
function couponOffFor(
  c: { discountType: string; discountValue: number; pcts?: Record<string, number> | null },
  covered: { product: Product; cents: number }[],
): number {
  const total = covered.reduce((n, i) => n + i.cents, 0);
  if (c.discountType !== "percent") return Math.max(0, Math.min(c.discountValue, total));
  const groups = new Map<number, number>();
  for (const i of covered) {
    const pct = couponPctOf(i.product, c.discountValue, c.pcts);
    groups.set(pct, (groups.get(pct) ?? 0) + i.cents);
  }
  let off = 0;
  for (const [pct, cents] of groups) off += Math.round((cents * pct) / 100);
  return Math.max(0, Math.min(off, total));
}
const pctLabel = (n: number) => `${String(n).replace(".", ",")}%`;
function partnerPctFor(p: Product): number {
  return PARTNER && PARTNER_ON && skuCovered(p, PARTNER.skus) ? couponPctOf(p, PARTNER.pct, PARTNER.pcts) : 0;
}
// Preço mostrado na visita: com o cupom do parceiro quando o produto entra nele.
function visitPrice(p: Product, flavor = ""): number {
  const price = effectivePrice(p, flavor);
  const pct = partnerPctFor(p);
  return pct > 0 ? price - Math.round((price * pct) / 100) : price;
}

function setQtyDiscountConfig(raw: unknown) {
  const c = raw as { ativo?: boolean; faixas?: QtyTier[]; acumulaComPromocao?: boolean; skus?: string[] } | null;
  if (!c || !c.ativo || !Array.isArray(c.faixas) || c.faixas.length === 0) {
    QTY_DISCOUNT = null;
    return;
  }
  QTY_DISCOUNT = {
    tiers: c.faixas.filter((t) => t.min >= 2 && t.pct > 0).sort((a, b) => a.min - b.min),
    onPromo: !!c.acumulaComPromocao,
    skus: new Set(c.skus ?? []),
  };
}
function qtyTiersFor(p: Product, flavor = ""): QtyTier[] {
  if (!QTY_DISCOUNT) return [];
  const picked = QTY_DISCOUNT.skus;
  if (!(p.sku && picked.has(p.sku)) && !p.variants.some((v) => v.sku && picked.has(v.sku))) return [];
  if (!QTY_DISCOUNT.onPromo) {
    const v = flavor ? variantOf(p, flavor) : undefined;
    const promo = v ? v.promoPriceCents ?? p.promoPriceCents : p.promoPriceCents;
    if (promo != null && promo < (v?.priceCents ?? p.priceCents)) return [];
  }
  return QTY_DISCOUNT.tiers;
}
function qtyPercentFor(p: Product, units: number, flavor = ""): number {
  let pct = 0;
  for (const t of qtyTiersFor(p, flavor)) if (units >= t.min) pct = t.pct;
  return pct;
}
function productUnitsInCart(cart: CartLine[], productId: number): number {
  return cart.reduce((n, l) => (l.productId === productId ? n + l.qty : n), 0);
}
// Preço unitário da linha do carrinho já com o desconto por quantidade.
function cartUnitPrice(p: Product, flavor: string, cart: CartLine[]): number {
  const base = effectivePrice(p, flavor);
  const pct = qtyPercentFor(p, productUnitsInCart(cart, p.id), flavor);
  return pct > 0 ? Math.round(base * (1 - pct / 100)) : base;
}

// Percentual de desconto do selinho no topo da foto (pedido do
// Fernando, estilo Atacadão Maromba): calculado do preço normal pro
// promocional, arredondado pra baixo pra nunca anunciar desconto
// maior que o real. Sem promoção de verdade — ou desconto menor que
// 1% — retorna null: nenhum percentual inventado.
function discountPercent(baseCents: number, nowCents: number): number | null {
  if (baseCents <= 0 || nowCents >= baseCents) return null;
  const percent = Math.floor(((baseCents - nowCents) / baseCents) * 100);
  return percent >= 1 ? percent : null;
}

// Ofertas (decisão do Fernando, 15/12/2026): oferta de verdade é
// desconto real ACIMA de 15% do preço normal pro promocional —
// critério automático, sem marcação manual (o antigo campo onOffer
// virou só espelho derivado no servidor e não manda mais em nada).
// A conta é a razão exata, não o percentual arredondado do selo:
// 15,4% entra (selo -15%), 15,0% cravado não entra.
const OFFER_MIN_DISCOUNT_RATIO = 0.15;

function productDiscountRatio(p: Product): number {
  if (p.priceCents <= 0 || p.promoPriceCents === null) return 0;
  return Math.max(0, (p.priceCents - p.promoPriceCents) / p.priceCents);
}

function isOfferProduct(p: Product): boolean {
  return productDiscountRatio(p) > OFFER_MIN_DISCOUNT_RATIO;
}

// Condições de pagamento (regra da loja, configurável no Gerenciar):
// desconto no Pix e parcelamento sem juros no cartão, calculados
// sobre o preço que vale (promoção é a base). Mesma conta do
// servidor no fechamento do pedido.
// Pix e dinheiro têm o mesmo desconto à vista (regra do Fernando, 2026-12-17).
const hasCashDiscount = (method: string) => method === "pix" || method === "dinheiro";

function pixDiscountFor(cents: number, settings: Settings): number {
  const conditions = settings.paymentConditions;
  if (!conditions.visible || !settings.paymentMethods.pix) return 0;
  return Math.max(
    0,
    Math.min(Math.round((cents * conditions.pixDiscountPercent) / 100), cents),
  );
}

function installmentFor(
  cents: number,
  settings: Settings,
): { count: number; valueCents: number } | null {
  const conditions = settings.paymentConditions;
  if (
    !conditions.visible ||
    !settings.paymentMethods.cartao ||
    conditions.maxInstallments <= 1
  ) {
    return null;
  }
  return {
    count: conditions.maxInstallments,
    valueCents: Math.round(cents / conditions.maxInstallments),
  };
}


// --- Frete por raio/faixas (mesma regra do servidor) ---------------------
// Bairro nomeado vale a primeira faixa mesmo sem distância; senão a
// distância estimada em linha reta (coordenadas do CEP do cliente
// pela BrasilAPI pública, sem chave) escolhe a faixa pelo raio; fora
// das faixas ou sem como calcular, "a confirmar no WhatsApp" — a
// compra nunca trava. Frete grátis sobre o valor final dos produtos.
function visibleShippingBands(settings: Settings): ShippingBand[] {
  return settings.shipping.bands
    .filter((band) => band.visible)
    .sort((a, b) => a.maxKm - b.maxKm);
}

function formatKm(km: number): string {
  return `${String(Math.round(km * 10) / 10).replace(".", ",")} km`;
}

// "Candeias, Piedade e Boa Viagem (ou até 10 km da loja)" — o texto
// curto da área de frete grátis pras telas do cliente.
function freeShippingAreaLabel(settings: Settings): string {
  const first = visibleShippingBands(settings)[0];
  return settings.freeShippingAreas.trim() || (first ? `até ${formatKm(first.maxKm)} da loja` : "");
}

// "De 5 a 10 km da loja" / "Até 5 km da loja": faixa pela anterior.
function bandRangeLabel(settings: Settings, band: ShippingBand): string {
  const bands = visibleShippingBands(settings);
  const prev = bands[bands.findIndex((b) => b.id === band.id) - 1];
  return prev
    ? `De ${formatKm(prev.maxKm).replace(" km", "")} a ${formatKm(band.maxKm)} da loja`
    : `Até ${formatKm(band.maxKm)} da loja`;
}

// Frete grátis "da vez" pro cliente (faixas por distância, 17/12/2026):
// com CEP salvo dentro das faixas, vale o mínimo da faixa dele; com
// CEP fora das faixas, frete combinado (null); sem CEP, o mínimo da
// faixa mais perto da loja (o menor valor) com o nome da área.
function freeShippingTarget(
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

function normalizeAreaName(value: string): string {
  return value
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .trim()
    .replace(/\s+/g, " ");
}

function haversineKm(lat1: number, lng1: number, lat2: number, lng2: number): number {
  const rad = (deg: number) => (deg * Math.PI) / 180;
  const dLat = rad(lat2 - lat1);
  const dLng = rad(lng2 - lng1);
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(rad(lat1)) * Math.cos(rad(lat2)) * Math.sin(dLng / 2) ** 2;
  return 6371 * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
}

type ShippingQuote = {
  status: "free" | "fee" | "to-confirm";
  band: ShippingBand | null;
  feeCents: number | null;
  missingCents: number;
  distanceKm: number | null;
  matchedArea: string | null;
  label: string;
};

function quoteShippingClient(
  settings: Settings,
  neighborhood: string,
  distanceKm: number | null,
  amountCents: number,
): ShippingQuote {
  const bands = visibleShippingBands(settings);
  const normalized = normalizeAreaName(neighborhood);
  const matchedArea =
    normalized.length > 0
      ? (settings.shipping.freeAreas.find((area) => {
          const areaNormalized = normalizeAreaName(area);
          return normalized === areaNormalized || normalized.startsWith(`${areaNormalized} `);
        }) ?? null)
      : null;
  const distance =
    distanceKm !== null && Number.isFinite(distanceKm) && distanceKm >= 0
      ? Math.round(distanceKm * 10) / 10
      : null;
  const band = matchedArea
    ? (bands[0] ?? null)
    : distance !== null
      ? (bands.find((candidate) => distance <= candidate.maxKm) ?? null)
      : null;
  if (!band) {
    return {
      status: "to-confirm",
      band: null,
      feeCents: null,
      missingCents: 0,
      distanceKm: distance,
      matchedArea,
      label:
        distance !== null
          ? `Fora das faixas de entrega (distância estimada de ${formatKm(distance)} da loja)`
          : "Fora da área de frete calculado",
    };
  }
  const missingCents =
    band.freeAboveCents !== null ? Math.max(0, band.freeAboveCents - amountCents) : 0;
  const label = matchedArea
    ? `${matchedArea} (bairro do frete grátis)`
    : `${bandRangeLabel(settings, band)}${
        distance !== null ? ` · distância estimada ${formatKm(distance)}` : ""
      }`;
  if (band.freeAboveCents !== null && missingCents === 0) {
    return { status: "free", band, feeCents: 0, missingCents: 0, distanceKm: distance, matchedArea, label };
  }
  if (band.feeCents !== null) {
    return { status: "fee", band, feeCents: band.feeCents, missingCents, distanceKm: distance, matchedArea, label };
  }
  return { status: "to-confirm", band, feeCents: null, missingCents, distanceKm: distance, matchedArea, label };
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

function readSavedCep(): SavedCep | null {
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

function writeSavedCep(value: SavedCep | null) {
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

function useSavedCep(): SavedCep | null {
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
const COUPON_INFO_KEY = "drgiga-cupom-info";
type SavedCouponInfo = {
  skus?: string[] | null;
  // porcentagem própria de alguns produtos; os outros usam discountValue
  pcts?: Record<string, number> | null;
  discountType: "percent" | "fixed";
  discountValue: number;
  minSubtotalCents: number | null;
};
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
function writeCouponInfo(info: SavedCouponInfo | null) {
  try {
    const next = info
      ? JSON.stringify({
          discountType: info.discountType,
          discountValue: info.discountValue,
          minSubtotalCents: info.minSubtotalCents,
          ...(info.skus ? { skus: info.skus } : {}),
          ...(info.pcts ? { pcts: info.pcts } : {}),
        })
      : null;
    if (next === window.localStorage.getItem(COUPON_INFO_KEY)) return;
    if (next) window.localStorage.setItem(COUPON_INFO_KEY, next);
    else window.localStorage.removeItem(COUPON_INFO_KEY);
    window.dispatchEvent(new Event(COUPON_INFO_KEY));
  } catch {
    // Sem armazenamento: a faixa conta sem o cupom.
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

function formatCepDigits(value: string): string {
  const digits = value.replace(/\D/g, "").slice(0, 8);
  return digits.length > 5 ? `${digits.slice(0, 5)}-${digits.slice(5)}` : digits;
}

// Valor curto pra faixa: "R$ 100" quando redondo, senão "R$ 99,90".
function shortBrl(cents: number): string {
  return cents % 100 === 0 ? `R$ ${Math.round(cents / 100)}` : brl(cents);
}

// Frete da faixa do topo pro CEP salvo: dentro da área (bairro
// nomeado ou até o raio) ou fora. Sem CEP: null.
function savedCepShipping(settings: Settings, saved: SavedCep | null, amountCents: number) {
  if (!saved) return null;
  const { originLat, originLng } = settings.shipping;
  const distanceKm =
    saved.lat !== null && saved.lng !== null && originLat !== null && originLng !== null
      ? haversineKm(originLat, originLng, saved.lat, saved.lng)
      : null;
  return quoteShippingClient(settings, saved.neighborhood, distanceKm, amountCents);
}

/* ---------------------- Faixa de frete no topo ---------------------- */

// Faixa fixa acima do letreiro (pedido do Fernando, 17/12/2026, no
// padrão da Growth: "Faltam R$ X para FRETE GRÁTIS" + seletor de
// região). Três estados: sem CEP (regra geral + "Informar CEP"),
// CEP dentro da área (frete grátis da região + quanto falta, com a
// pílula enchendo) e CEP fora (frete combinado no WhatsApp). O CEP
// fica guardado no aparelho e é o mesmo do checkout.
function ShippingTopStrip({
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

/* ------------------- Faixa de confiança (home) ------------------- */

// Abaixo dos banners: quatro garantias curtas, ícone + duas linhas,
// numa linha só no celular (padrão Netshoes/Growth).
function TrustStrip({ settings }: { settings: Settings }) {
  const cond = settings.paymentConditions;
  const items: { icon: LucideIcon; title: string; text: string }[] = [
    { icon: Truck, title: "Frete grátis", text: "por região" },
    ...(cond.visible && cond.pixDiscountPercent > 0
      ? [{ icon: QrCode, title: `${cond.pixDiscountPercent}% no Pix`, text: "de desconto" }]
      : []),
    ...(cond.visible && cond.maxInstallments > 1
      ? [{ icon: CreditCard, title: `${cond.maxInstallments}x sem juros`, text: "no cartão" }]
      : []),
    { icon: Bike, title: "Entrega", text: "rápida na região" },
  ];
  return (
    <ul
      aria-label="Vantagens da loja"
      className="grid gap-1.5"
      style={{ gridTemplateColumns: `repeat(${items.length}, minmax(0, 1fr))` }}
    >
      {items.map(({ icon: Icon, title, text }) => (
        <li
          key={title}
          className="flex flex-col items-center gap-1 rounded-2xl bg-[var(--space-surface-alt,#f5f3f0)] px-1 py-2 text-center sm:flex-row sm:justify-center sm:gap-2.5 sm:px-3 sm:text-left"
        >
          <Icon size={22} strokeWidth={2} className="shrink-0 text-[var(--accent)]" aria-hidden />
          <span className="min-w-0">
            <span className="block whitespace-nowrap text-[12px] font-extrabold leading-tight sm:text-[14px]">{title}</span>
            <span className="block whitespace-nowrap text-[11px] font-medium leading-tight text-[var(--dim)] sm:text-[12.5px]">
              {text}
            </span>
          </span>
        </li>
      ))}
    </ul>
  );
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
function ShippingBandsList({ settings, activeId }: { settings: Settings; activeId?: string | null }) {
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

function flavorOptions(p: Product): string[] {
  if (p.variants.length > 0) return p.variants.map((v) => v.label);
  return p.flavor
    .split(/[;•]/)
    .map((f) => f.trim())
    .filter(Boolean);
}

function productImage(p: Product): string | null {
  return p.imageUrl ?? PRODUCT_IMAGES[p.sku] ?? null;
}

// Foto do sabor escolhido (carrinho/resumo): a da variação quando
// existe, senão a do produto (correção pedida pelo Fernando 17/12).
function flavorImage(p: Product, flavor: string): string | null {
  return (flavor ? variantOf(p, flavor)?.imageUrl : null) ?? productImage(p);
}

function productGallery(p: Product): string[] {
  const bundled = PRODUCT_IMAGES[p.sku];
  const urls = [...p.galleryUrls];
  if (bundled && !urls.includes(bundled)) urls.unshift(bundled);
  return urls;
}

// Esgotado: estoque controlado e zerado (no produto ou em todas as
// variações). Estoque null = sem controle, vende normal.
function isOutOfStock(p: Product): boolean {
  if (p.variants.length > 0 && p.variants.every((v) => v.stock !== null)) {
    return p.variants.every((v) => (v.stock ?? 0) <= 0);
  }
  return p.stock !== null && p.stock <= 0;
}

// "Chegou!" (prévia 19/12/2026): ao abrir o site, se um sabor que o
// cliente marcou "Avise-me" voltou ao estoque, sobe um aviso com a
// foto e "Ver". Tudo salvo só no aparelho, sem sair do site.
function ArrivedSheet({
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

function flavorStock(p: Product, flavor: string): number | null {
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
  if (settings.hiddenCategories.includes(mainCategoryOf(p.category)))
    return "categoria oculta";
  return null;
}

function inStorefront(p: Product, settings: Settings): boolean {
  return storefrontBlockReason(p, settings) === null;
}

// Endereço próprio de cada produto: slug do nome + SKU (ou id, quando
// não há SKU) — legível pra compartilhar e estável: mesmo se o nome
// mudar depois, o sufixo continua resolvendo pro mesmo produto.
function slugify(text: string): string {
  return text
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 80)
    .replace(/-+$/g, "");
}

function productSlug(p: Product): string {
  const base = slugify(p.name) || "produto";
  const suffix = slugify(p.sku) || String(p.id);
  return `${base}-${suffix}`;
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

// Endereços sem # (Fernando aprovou 20/12/2026, para o Google achar os produtos):
// no site público (index.html com <base href="/">) a rota mora no caminho:
// /produto/<slug>/, /categoria/<chave>/, /ofertas/, /mais-vendidos/, /favoritos/.
// Dentro do Claude (sem <base>) continua no # como antes. Links antigos com #
// continuam abrindo: o index.html troca para o caminho antes do app começar.
const PATH_ROUTES =
  typeof document !== "undefined" && document.querySelector('base[href="/"]') !== null;
function routeHash(): string {
  const h = window.location.hash;
  if (!PATH_ROUTES || /^#(produto-|categoria-|mais-vendidos$|ofertas$|favoritos$|inicio$)/.test(h)) return h;
  const path = window.location.pathname.replace(/\/+$/, "");
  let m = /^\/produto\/(.+)$/.exec(path);
  if (m) return `#produto-${m[1]}`;
  m = /^\/categoria\/(.+)$/.exec(path);
  if (m) return `#categoria-${m[1]}`;
  m = /^\/(mais-vendidos|ofertas|favoritos)$/.exec(path);
  if (m) return `#${m[1]}`;
  return h;
}
function routeUrl(hash: string): string {
  if (!PATH_ROUTES) return hash;
  const q = window.location.search;
  if (hash === "#inicio") return `/${q}`;
  let m = /^#produto-(.+)$/.exec(hash);
  if (m) return `/produto/${m[1]}/${q}`;
  m = /^#categoria-(.+)$/.exec(hash);
  if (m) return `/categoria/${m[1]}/${q}`;
  m = /^#(mais-vendidos|ofertas|favoritos)$/.exec(hash);
  if (m) return `/${m[1]}/${q}`;
  return hash;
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
function categorySharePath(key: string): string {
  return `/categoria/${key}`;
}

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

// Páginas de seção da home ("Ver todos"): endereço próprio e
// estável, no mesmo padrão do produto e da categoria.
type SectionRoute = "mais-vendidos" | "ofertas" | "favoritos";

function parseSectionHash(): SectionRoute | null {
  const match = /^#(mais-vendidos|ofertas|favoritos)$/.exec(routeHash());
  return match?.[1] ? (match[1] as SectionRoute) : null;
}

// Compartilhar produto ou categoria: com o endereço público
// configurado no Gerenciar > Loja, manda o link direto; sem ele
// (site ainda não público), copia o texto com o caminho do endereço,
// já pronto pra quando o link sair. Nunca usa o endereço interno do
// Muse, que não abre pra quem recebe. No celular usa o
// compartilhamento nativo quando existe. Devolve o recado pra tela
// ("" quando o compartilhamento nativo abriu ou a pessoa cancelou).
const PUBLIC_STORE_LINK = "https://claude.ai/artifact/MFMYFEs2aDuiCM1Rj21XwD";

async function shareStoreLink(
  settings: Settings,
  path: string,
  title: string,
  text: string,
): Promise<string> {
  // Site no Claude: o endereço público é o link do artifact e a
  // página vai no #nome (#produto-<slug>, #categoria-<chave>).
  const publicBase = (settings.publicStoreUrl.trim() || (PATH_ROUTES ? window.location.origin : PUBLIC_STORE_LINK)).replace(/\/+$/, "");
  const shareUrl = /claude\.ai/.test(publicBase)
    ? `${publicBase}#${path.replace(/^\//, "").replace("/", "-")}`
    : `${publicBase}${path.replace(/\/?$/, "/")}`;
  if (navigator.share) {
    try {
      await navigator.share({
        title,
        text,
        ...(shareUrl ? { url: shareUrl } : {}),
      });
      return "";
    } catch (err) {
      if ((err as { name?: string } | null)?.name === "AbortError") return "";
      // Compartilhamento nativo falhou: cai pra cópia abaixo.
    }
  }
  try {
    await navigator.clipboard.writeText(`${text}\n${shareUrl ?? path}`);
    return "Copiado pra compartilhar!";
  } catch {
    return `Endereço: ${shareUrl ?? path}`;
  }
}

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
type GoalKey =
  | "massa-muscular"
  | "emagrecimento"
  | "energia"
  | "qualidade-de-vida";

type GoalDef = {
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
const GOALS: GoalDef[] = [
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
function inGoal(p: Product, goal: GoalDef, settings: Settings): boolean {
  const override = goalOverrideState(p, goal.key, settings);
  if (override === "include") return true;
  if (override === "exclude") return false;
  return autoInGoal(p, goal);
}

// Ordem dentro do objetivo: esgotado por último; produto incluído na
// mão pelo dono na frente; depois a prioridade das subcategorias do
// objetivo, mais vendidos e ofertas.
function sortGoalProducts(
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

// Ajuda direta com a loja: quem travar em qualquer ponto cai no WhatsApp
// da Dr. Giga com a mensagem já começada.
function whatsappUrl(whatsappNumber: string, message: string): string | null {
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
function whatsappLinkProps(): { rel: "noopener" } {
  return { rel: "noopener" };
}

function helpUrl(whatsappNumber: string): string | null {
  return whatsappUrl(
    whatsappNumber,
    "Olá! Preciso de ajuda com meu pedido no catálogo da Dr. Giga.",
  );
}

// Selo "Fórmula limpa" (pedido do Fernando, 17/12/2026): wheys de
// pote da Byopure (A2W e Byohydro). Por SKU, em dados.json
// config.seloFormulaLimpa = { skus: [...], texto }. No card fica no
// canto de baixo da foto; na página do produto, no canto de cima à
// direita. Não cobre os selos de desconto (canto de cima à esquerda).

function CleanFormulaSeal({ product, big = false }: { product: Product; big?: boolean }) {
  const text = (product as Product & { cleanFormula?: string }).cleanFormula;
  if (!text) return null;
  return (
    <div className={`pointer-events-none absolute ${big ? "right-3 top-3" : "bottom-2 left-2"}`}>
      <span
        className={`inline-flex items-center rounded-full bg-white/95 font-display font-extrabold uppercase leading-none tracking-wide text-[#0b7a3e] shadow-[0_2px_8px_rgba(0,0,0,0.12)] ring-1 ring-[#0b7a3e]/25 ${
          big ? "gap-1.5 py-1 pl-1 pr-4 text-[12px]" : "gap-1 py-[3px] pl-[3px] pr-2.5 text-[9.5px]"
        }`}
      >
        <span
          className={`flex items-center justify-center rounded-full bg-[#00a651] text-white ${big ? "h-6 w-6" : "h-[18px] w-[18px]"}`}
          aria-hidden
        >
          <Leaf size={big ? 14 : 11} strokeWidth={2.6} />
        </span>
        {text}
      </span>
    </div>
  );
}

// Selinhos no topo da foto. O de desconto (vermelho, pra contrastar
// com o botão verde) mostra o percentual real do preço normal pro
// promocional — "-18%" em vez de só "Oferta" (pedido do Fernando,
// estilo Atacadão Maromba). Na página do produto ele acompanha o
// sabor escolhido, porque variação pode ter preço/promoção próprios;
// no card vale o preço do produto, que é o preço exibido ali.
// Nos cards (discountOnly, pedido do Fernando em 15/12/2026) só fica
// o selo de desconto percentual real: fora as tarjinhas informativas
// (zero lactose, mais vendido, isolado, esgotado, oferta genérica) e
// produto sem desconto fica sem selo nenhum. A página do produto
// mantém os selos informativos.
function ProductBadges({
  product,
  flavor = "",
  discountOnly = false,
  showLaunchTag = true,
  settings,
}: {
  product: Product;
  flavor?: string;
  discountOnly?: boolean;
  showLaunchTag?: boolean;
  settings?: Settings;
}) {
  const variant = flavor ? variantOf(product, flavor) : undefined;
  const basePrice = variant?.priceCents ?? product.priceCents;
  const nowPrice = effectivePrice(product, flavor);
  // Fernando (19/12): o selo compara o preço riscado com o preço do Pix
  // (o que aparece primeiro, em destaque), arredondado pra baixo. Só
  // aparece com promoção de verdade: sem promoção, nada de "-5%".
  const percent =
    discountPercent(basePrice, nowPrice) === null
      ? null
      : discountPercent(basePrice, nowPrice - (settings ? pixDiscountFor(nowPrice, settings) : 0));
  if (discountOnly) {
    // Card da vitrine: no máximo um selo, pequeno no canto. Desconto
    // real primeiro; sem desconto, "Lançamento" (fora do carrossel
    // de Lançamentos, onde seria repetido). "Mais vendido" não vira
    // selo: já tem a seção própria na home.
    if (percent === null) {
      if (!product.newLaunch || !showLaunchTag) return null;
      return (
        <div className="absolute left-2.5 top-2.5">
          <span className="rounded-md bg-black px-2 py-[3px] font-display text-[10.5px] font-extrabold uppercase leading-tight tracking-wider text-white">
            Lançamento
          </span>
        </div>
      );
    }
    return (
      <div className="absolute left-2.5 top-2.5 flex flex-col items-start gap-1">
        <span className="dl-shine rounded-md bg-[var(--accent)] px-2 py-0.5 font-display text-[13px] font-black leading-tight tracking-wide text-white">
          <span aria-hidden="true">-{percent}%</span>
          <span className="sr-only">{percent}% de desconto</span>
        </span>
      </div>
    );
  }
  return (
    <div className="absolute left-2.5 top-2.5 flex flex-col items-start gap-1">
      {isOutOfStock(product) && (
        <span className="rounded-md bg-[#6b6660] px-2 py-0.5 text-[11px] font-bold uppercase tracking-wide text-white">
          Esgotado
        </span>
      )}
      {product.category === "proteinas-zero-lactose" && product.sku !== "ATL009" && (
        <span className="rounded-md bg-[#128c4b] px-2 py-0.5 text-[11px] font-bold uppercase tracking-wide text-white">
          Zero lactose
        </span>
      )}
      {product.sku === "ATL009" && (
        <span className="rounded-md bg-black px-2 py-0.5 text-[11px] font-bold uppercase tracking-wide text-white">
          Isolado
        </span>
      )}
      {product.bestSeller && (
        <span className="rounded-md bg-black px-2 py-0.5 text-[11px] font-bold uppercase tracking-wide text-white">
          Mais vendido
        </span>
      )}
      {product.newLaunch && (
        <span className="rounded-md bg-[var(--accent)] px-2 py-0.5 text-[11px] font-bold uppercase tracking-wide text-white">
          Lançamento
        </span>
      )}
      {percent !== null && (
        <span className="dl-shine rounded-md bg-[var(--accent)] px-2 py-0.5 font-display text-[13px] font-black leading-tight tracking-wide text-white">
          <span aria-hidden="true">-{percent}%</span>
          <span className="sr-only">{percent}% de desconto</span>
        </span>
      )}
    </div>
  );
}

// Ícone do WhatsApp (desenho simples próprio: balão com telefone).
function WhatsAppGlyph({ className = "" }: { className?: string }) {
  return (
    <svg viewBox="0 0 32 32" className={className} aria-hidden fill="currentColor">
      <path d="M16 3C8.8 3 3 8.7 3 15.8c0 2.5.7 4.9 2 7L3 29l6.4-2c2 1.1 4.3 1.7 6.6 1.7 7.2 0 13-5.7 13-12.8S23.2 3 16 3Zm0 23.4c-2.1 0-4.1-.6-5.8-1.7l-.4-.3-3.8 1.2 1.2-3.7-.3-.4a10.4 10.4 0 0 1-1.7-5.7C5.2 10 10 5.3 16 5.3S26.8 10 26.8 15.8 22 26.4 16 26.4Z" />
      <path d="M21.9 18.6c-.3-.2-1.9-.9-2.2-1-.3-.1-.5-.2-.7.2l-1 1.2c-.2.2-.4.2-.7.1-.3-.2-1.4-.5-2.6-1.6-1-.9-1.6-1.9-1.8-2.2-.2-.3 0-.5.1-.7l.5-.6c.2-.2.2-.4.3-.6.1-.2 0-.4 0-.6l-1-2.4c-.3-.6-.5-.5-.7-.5h-.6c-.2 0-.6.1-.9.4-.3.3-1.2 1.1-1.2 2.8s1.2 3.2 1.4 3.5c.2.2 2.4 3.6 5.8 5 .8.4 1.4.6 1.9.7.8.3 1.6.2 2.2.1.7-.1 1.9-.8 2.2-1.5.3-.7.3-1.4.2-1.5-.1-.2-.3-.3-.6-.4Z" />
    </svg>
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
function MarqueeStrip({
  messages,
  speed,
}: {
  messages: string[];
  speed: number;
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
          >
            {message}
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

/* --------------------- Menu lateral de categorias --------------------- */

// Pedido de navegação da gaveta pra vitrine: o botão sanduíche e a
// gaveta moram no App (topo), mas quem guarda aba/subcategoria/
// objetivo é a CatalogView — o pedido viaja por prop com um número
// de sequência pra cada toque valer uma vez só.
type MenuNavRequest = {
  seq: number;
  kind:
    | "inicio"
    | "categoria"
    | "subcategoria"
    | "objetivo"
    | "ofertas"
    | "mais-vendidos"
    | "favoritos";
  mainKey?: MainCategoryKey;
  subcategory?: Category;
  goalKey?: GoalKey;
};

// Onde o cliente está na vitrine, espelhado pra gaveta destacar o
// item atual (a CatalogView avisa a cada troca).
type CatalogNavState = {
  tab: Tab;
  subcategory: SubcategoryFilter;
  goalKey: GoalKey | null;
};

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
function CategoryDrawer({
  products,
  settings,
  currentNav,
  initialObjectivesExpanded,
  onClose,
  onNavigate,
}: {
  products: Product[];
  settings: Settings;
  currentNav: CatalogNavState;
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
    active.filter((p) => p.category === key).length;
  const visibleGoals = GOALS.filter(
    (goal) => !settings.goalCuration.hiddenGoals.includes(goal.key),
  );
  const bestSellerCount = active.filter((p) => p.bestSeller).length;
  // Atalho Whey destacado quando o cliente já está na página dele
  // (Proteínas > Whey Protein), igual ao item vermelho da barra.
  const isWheyCurrent =
    !currentNav.goalKey &&
    currentNav.tab === "proteinas" &&
    currentNav.subcategory === "proteinas-whey";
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
                    <Star size={20} aria-hidden />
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
                (sub) => !settings.hiddenCategories.includes(sub.key),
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
                          isCurrent && currentNav.subcategory === sub.key;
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
type BottomNavKey = "inicio" | "whey" | "ofertas" | "categorias" | "objetivos";

function BottomNavBar({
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

// "Seu carrinho está te esperando" (Fernando aprovou 21/12/2026):
// quem volta ao site com itens no carrinho de uma visita anterior vê,
// uma vez por visita, um cartão discreto acima da barra do pedido com
// as fotos, o total no Pix e "Continuar compra". Some sozinho depois de
// alguns segundos, no X ou ao mexer no carrinho. Controle no painel:
// config.carrinhoEspera {ativo, minutos, titulo}.
const CART_TS_KEY = "drgiga-carrinho-ts";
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
function readCartReminderConfig(settings: unknown): { on: boolean; minutes: number; title: string } {
  const c = (settings as { cartReminder?: { ativo?: boolean; minutos?: number; titulo?: string } | null } | undefined)
    ?.cartReminder;
  const m = Number(c?.minutos);
  return {
    on: c?.ativo !== false,
    minutes: Number.isFinite(m) && m >= 0 ? m : 30,
    title: (c?.titulo ?? "").trim() || "Seu carrinho está te esperando",
  };
}
function CartReminder({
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

type CheckoutDraft = {
  name: string;
  phone: string;
  email?: string;
  delivery: "entrega" | "retirada";
  cep: string;
  street: string;
  addressNumber: string;
  complement: string;
  neighborhood: string;
  city: string;
  state: string;
  reference: string;
  notes: string;
};
const CHECKOUT_DRAFT_KEY = "drgiga-checkout-rascunho";
function readCheckoutDraft(): CheckoutDraft | null {
  try {
    const raw = window.sessionStorage.getItem(CHECKOUT_DRAFT_KEY);
    return raw ? (JSON.parse(raw) as CheckoutDraft) : null;
  } catch {
    return null;
  }
}
function writeCheckoutDraft(d: CheckoutDraft | null) {
  try {
    if (d) window.sessionStorage.setItem(CHECKOUT_DRAFT_KEY, JSON.stringify(d));
    else window.sessionStorage.removeItem(CHECKOUT_DRAFT_KEY);
  } catch {
    /* sem armazenamento: segue sem rascunho */
  }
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
const sheetHistory = {
  stack: [] as BackLayer[],
  skip: 0,
  seq: 0,
  handled: null as Event | null,
};
if (typeof window !== "undefined") {
  window.addEventListener("popstate", (ev) => {
    if (sheetHistory.skip > 0) {
      sheetHistory.skip -= 1;
      sheetHistory.handled = ev;
      // Janela que abriu enquanto a outra saía do histórico: entra agora.
      if (sheetHistory.skip === 0)
        for (const l of sheetHistory.stack) if (l.pendingPush) pushLayerEntry(l);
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
function useBackLayer(onBack: () => boolean) {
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

// O app.css no ar não é gerado de novo a cada versão: as classes que só esta página usa vão junto dela.
const PARTNER_CSS = `
.pn-pagina{padding:16px 16px 40px}
.pn-topo{border:1px solid #eadfcd;background:linear-gradient(115deg,#fffaf1 0%,#f7ecd9 100%)}
.pn-dentro{padding:20px}
.pn-quem{display:flex;align-items:center;gap:16px}
.pn-selo{display:grid;place-items:center;flex-shrink:0;width:76px;height:76px;border-radius:999px;color:#fff;background:radial-gradient(circle at 32% 26%,#46464c,#18181b 55%,#060608);border:3px solid #fff;box-shadow:0 0 0 2.5px #d90429,0 12px 22px -8px rgba(0,0,0,.45)}
.pn-selo svg{width:60%;height:60%}
.pn-foto{flex-shrink:0;width:92px;height:92px;border-radius:999px;object-fit:cover;background:#fff;border:3px solid #fff;box-shadow:0 0 0 2.5px #d90429,0 12px 22px -8px rgba(0,0,0,.45)}
.pn-titulo{color:#7a6a52}
.pn-pct{flex-shrink:0;padding-right:14px;border-right:2px dashed #eadfcd;font-size:34px}
.pn-check{margin-top:1px}
.pn-fim{margin-top:36px;padding-top:24px;border-top:1px solid var(--border)}
@media (min-width:640px){.pn-pagina{padding-top:24px}.pn-dentro{padding:32px}.pn-quem{gap:24px}.pn-selo{width:104px;height:104px}.pn-foto{width:120px;height:120px}.pn-cupom{max-width:560px}.pn-h2{font-size:24px}}
`;
const PARTNER_GOALS: { key: string; label: string; icon: LineIcon; test: (p: Product) => boolean }[] = [
  { key: "todos", label: "Todos", icon: LayoutGrid, test: () => true },
  { key: "massa", label: "Ganho de massa", icon: Dumbbell, test: (p) => /^proteinas-|^amino-/.test(p.category) },
  { key: "peso", label: "Emagrecimento", icon: Flame, test: (p) => /^peso-|zero-lactose/.test(p.category) },
  { key: "energia", label: "Energia", icon: Zap, test: (p) => /^energia-|cafeina/.test(p.category) },
  { key: "saude", label: "Saúde e sono", icon: HeartPulse, test: (p) => /^saude-/.test(p.category) },
];
function PartnerPage({
  link, products, settings, cart, goal, onGoal, onOpen, onStore,
}: {
  link: PartnerLink; products: Product[]; settings: Settings; cart: CartLine[]; goal: string; onGoal: (key: string) => void; onOpen: (p: Product) => void; onStore: () => void;
}) {
  const line = products
    .filter((p) => inStorefront(p, settings) && (p.brand ?? "") === link.brand && !isOutOfStock(p))
    .sort(
      (a, b) =>
        Number(skuCovered(b, link.skus)) - Number(skuCovered(a, link.skus)) ||
        Number(a.priceCents <= 2000) - Number(b.priceCents <= 2000) ||
        Number(b.bestSeller) - Number(a.bestSeller) ||
        b.priceCents - a.priceCents,
    );
  const current = PARTNER_GOALS.find((g) => g.key === goal)!;
  const shown = line.filter(current.test);
  const whole = line.every((p) => skuCovered(p, link.skus));
  // produtos com porcentagens diferentes: o destaque diz "até" a maior, para não prometer a mesma em tudo
  const pcts = [...new Set(line.filter((p) => skuCovered(p, link.skus)).map((p) => couponPctOf(p, link.pct, link.pcts)))];
  const mixed = pcts.length > 1;
  const pctText = pctLabel(pcts.length > 0 ? Math.max(...pcts) : link.pct);
  // figurinha do parceiro (foto do painel); sem foto, ou se ela não abrir, fica o desenho
  const [noPhoto, setNoPhoto] = useState(false);
  // a maçã e o "NUTRI" são só do nutricionista
  const nutri = !link.kind || link.kind === "nutri";
  const mark = nutri ? "NUTRI" : link.kind === "cli" ? "VIP" : "";
  return (
    <main className="pn-pagina mx-auto max-w-5xl">
      <style>{PARTNER_CSS}</style>
      <section className="pn-topo relative overflow-hidden rounded-3xl">
        <span
          aria-hidden
          className="pointer-events-none absolute hidden font-display font-black sm:block"
          style={{ right: 8, bottom: -14, fontSize: "clamp(64px,15vw,170px)", lineHeight: 1, color: "rgba(217,4,41,.055)", letterSpacing: "-.04em" }}
        >
          {mark}
        </span>
        <div className="pn-dentro relative">
          <div className="pn-quem">
            {link.photo && !noPhoto ? (
              <img src={link.photo} alt="" className="pn-foto" onError={() => setNoPhoto(true)} />
            ) : (
              <span className="pn-selo">
                {nutri ? <NutriAppleIcon /> : <Handshake strokeWidth={1.8} aria-hidden />}
              </span>
            )}
            <div className="min-w-0">
              <p className="pn-titulo text-[13px] font-bold sm:text-[15px]">{link.title}</p>
              <h1 className="font-display font-black leading-[1.02]" style={{ fontSize: `clamp(${link.name.length > 18 ? 25 : 30}px,5vw,50px)`, letterSpacing: "-.02em" }}>
                {link.name.replace(/(^|\s)(\S{1,3}\.)\s/g, "$1$2\u00a0")}
              </h1>
            </div>
          </div>
          <div className="mt-5 flex items-center gap-3.5 rounded-2xl bg-white p-3.5 pn-cupom" style={{ boxShadow: "0 1px 0 #eadfcd" }}>
            <span className="pn-pct font-display font-black leading-none text-[var(--accent)]">
              {mixed && <span className="mb-0.5 block text-[13px] font-extrabold">ATÉ</span>}
              {pctText}
              <span className="mt-0.5 block text-[13px] font-extrabold">OFF</span>
            </span>
            <p className="min-w-0 text-[14.5px] leading-snug">
              <strong className="block font-extrabold">{whole ? `Seu desconto em toda a linha ${link.brand}` : `Seu desconto na linha ${link.brand}`}</strong>
              <span className="mt-1 flex items-start gap-1.5 text-[13px] font-semibold text-[#128c4b]">
                <Check size={16} strokeWidth={3} className="pn-check shrink-0" aria-hidden />
                <span>{PARTNER_ON ? "Cupom já aplicado" : "Você está usando outro cupom"}</span>
              </span>
            </p>
          </div>
        </div>
      </section>

      <div className="no-scrollbar -mx-4 mt-5 flex gap-2 overflow-x-auto px-4 pb-1" role="group" aria-label="Filtrar por objetivo">
        {PARTNER_GOALS.map((g) => {
          const on = g.key === goal;
          const Icon = g.icon;
          return (
            <button
              key={g.key}
              type="button"
              aria-pressed={on}
              onClick={() => onGoal(g.key)}
              className={`flex min-h-11 shrink-0 items-center gap-1.5 whitespace-nowrap rounded-full border px-4 text-[14px] font-bold active:scale-95 ${
                on ? "border-black bg-black text-white" : "border-[var(--border)] bg-white"
              }`}
            >
              <Icon size={17} aria-hidden /> {g.label}
            </button>
          );
        })}
      </div>

      <div className="mb-3 mt-4 flex items-baseline justify-between gap-3">
        <h2 className="pn-h2 font-display text-[20px] font-black">{goal === "todos" ? `Linha ${link.brand}` : current.label}</h2>
        <span className="text-[13px] font-medium text-[var(--dim)]">{shown.length} {shown.length === 1 ? "produto" : "produtos"}</span>
      </div>
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
        {shown.map((p) => (
          <ProductCard
            key={p.id}
            product={p}
            settings={settings}
            partnerNote
            showLaunchTag={false}
            inCartQty={productUnitsInCart(cart, p.id)}
            onOpen={() => onOpen(p)}
          />
        ))}
      </div>

      <div className="pn-fim text-center">
        <button
          type="button"
          onClick={onStore}
          className="inline-flex min-h-11 items-center gap-1.5 rounded-full border border-[var(--border)] bg-white px-5 text-[14px] font-bold active:scale-95"
        >
          Ver a loja completa <ArrowRight size={16} aria-hidden />
        </button>
        <p className="mt-2 text-[13px] text-[var(--dim)]">{whole ? `Seu desconto continua valendo nos produtos ${link.brand}.` : mixed ? "Seu desconto continua valendo nos produtos com o selo de desconto." : `Seu desconto continua valendo nos produtos com o selo -${pctText}.`}</p>
      </div>
    </main>
  );
}

export function App() {
  const catalog = useQuery({ queryKey: ["catalog"], queryFn: () => api.listCatalog({}) });
  const [view, setView] = useState<"catalogo" | "gerenciar">("catalogo");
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
  const sectionScrollRef = useRef(0);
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
            sectionScrollRef.current = scroller.scrollTop;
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
    if (scroller && !sectionRouteRef.current) {
      catalogScrollRef.current = scroller.scrollTop;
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
    sectionScrollRef.current = 0;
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
          sectionScrollRef.current = scroller.scrollTop;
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
        setView("catalogo");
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
            ? sectionScrollRef.current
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
          .map((p) => ({ ...p, categoryLabel: CATEGORY_LABELS[p.category] })),
      ),
    [products, settings],
  );
  const searchOutcome = useMemo<SearchOutcome<Product & { categoryLabel: string }> | null>(
    () => {
      if (!search.trim()) return null;
      const outcome = searchCatalog(searchIndex, search);
      // Esgotado vai pro fim, como no resto da loja (regra do Fernando):
      // ordenação estável, então a relevância da busca continua valendo
      // entre os disponíveis e entre os esgotados. Vale pras sugestões
      // enquanto digita e pra página de resultados.
      const results = [...outcome.results].sort(
        (a, b) => Number(isOutOfStock(a.product)) - Number(isOutOfStock(b.product)),
      );
      return { ...outcome, results };
    },
    [searchIndex, search],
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
  const cartTotal = useMemo(
    () =>
      cart.reduce((sum, line) => {
        const product = products.find((p) => p.id === line.productId);
        return product ? sum + cartUnitPrice(product, line.flavor, cart) * line.qty : sum;
      }, 0),
    [cart, products],
  );
  // Base do frete grátis: produtos depois do cupom (sem o Pix).
  const savedCouponInfo = useSavedCouponInfo();
  const partnerInfo = PARTNER && PARTNER_ON ? PARTNER : null;
  const shippingBaseCents = useMemo(() => {
    const c: SavedCouponInfo | null =
      savedCouponInfo ?? (partnerInfo ? { discountType: "percent", discountValue: partnerInfo.pct, minSubtotalCents: null, skus: partnerInfo.skus, pcts: partnerInfo.pcts } : null);
    if (c?.skus) {
      const covered: { product: Product; cents: number }[] = [];
      let plain = 0;
      let sub = 0;
      for (const l of cart) {
        const p = products.find((x) => x.id === l.productId);
        if (!p || !skuCovered(p, c.skus)) continue;
        covered.push({ product: p, cents: effectivePrice(p, l.flavor) * l.qty });
        plain += effectivePrice(p, l.flavor) * l.qty;
        sub += cartUnitPrice(p, l.flavor, cart) * l.qty;
      }
      if (c.minSubtotalCents != null && plain < c.minSubtotalCents) return cartTotal;
      const off = couponOffFor(c, covered);
      return off > 0 && off >= plain - sub ? cartTotal - sub + plain - off : cartTotal;
    }
    if (!c || cartTotal <= 0) return cartTotal;
    if (c.minSubtotalCents != null && cartTotal < c.minSubtotalCents) return cartTotal;
    const off =
      c.discountType === "percent"
        ? Math.round((cartTotal * c.discountValue) / 100)
        : c.discountValue;
    return Math.max(0, cartTotal - Math.max(0, Math.min(off, cartTotal)));
  }, [cart, products, cartTotal, savedCouponInfo, partnerInfo]);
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
  // sai do Gerenciar, limpa a busca, sai da página do produto e fecha
  // o pedido aberto (a vitrine remonta), volta pra aba Geral, sobe pro
  // topo e recarrega preços/estoque — sensação de "reiniciar o site".
  // O carrinho não é apagado — voltar ao início não cancela o pedido.
  const goHome = () => {
    setView("catalogo");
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
        .filter((message) => !(alreadyOrdered && /primeira/i.test(message)))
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
  const partnerPage = partnerView && view === "catalogo" ? PARTNER : null;
  const showMarquee =
    !partnerPage &&
    view === "catalogo" &&
    !!settings?.marquee.visible &&
    marqueeMessages.length > 0;
  // Faixa de frete (CEP) acima do letreiro: mesma regra de
  // visibilidade do letreiro (só na vitrine).
  const showShipStrip = view === "catalogo" && !!settings;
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
    if (view !== "catalogo" || headerLocked || FIXED_HEADER) {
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
  }, [view, headerLocked]);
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
      view !== "catalogo" ||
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
    view,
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
                catalogNav.subcategory === "proteinas-whey"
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
          esquerdo e Gerenciar/carrinho à direita. */}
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
            <MarqueeStrip messages={marqueeMessages} speed={settings.marquee.speed} />
          </div>
        )}
        <div className={`mx-auto grid max-w-5xl grid-cols-[1fr_auto_1fr] items-center gap-2 px-4 pb-2 pt-3 ${compactRow ? "hidden" : ""}`}>
          <div className="flex items-center justify-self-start">
            {/* Botão sanduíche do menu lateral de categorias no
                cantinho esquerdo, logo centralizada e demais ícones
                à direita, no padrão das grandes lojas — só adiciona
                um caminho; bolinhas de categoria e busca continuam. */}
            {view === "catalogo" && !partnerPage && (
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
            {catalog.data?.canManage && (view === "catalogo" ? (
              <button
                type="button"
                onClick={() => setView("gerenciar")}
                aria-label="Gerenciar a loja"
                className="flex min-h-11 items-center gap-1.5 rounded-full border border-[var(--header-border)] px-2.5 text-sm font-medium text-[var(--header-text)] sm:px-3"
              >
                <Settings2 size={16} aria-hidden />
                <span className="hidden sm:inline">Gerenciar</span>
              </button>
            ) : (
              <button
                type="button"
                onClick={() => setView("catalogo")}
                className="flex min-h-11 items-center gap-1.5 rounded-full bg-[var(--header-text)] px-3 text-sm font-medium text-[var(--header-bg)]"
              >
                <Store size={16} aria-hidden /> Ver catálogo
              </button>
            ))}
            {view === "catalogo" && !partnerPage && (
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
        {view === "catalogo" && !partnerPage && (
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
                          {CATEGORY_LABELS[product.category]}
                        </span>
                      </span>
                      <span className="shrink-0 font-display text-[15px] font-black">
                        {brl(visitPrice(product))}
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
        {FIXED_HEADER && view === "catalogo" && !compactHeader && !partnerPage && (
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
      {catalog.data && settings && view === "catalogo" && !(partnerPage && !productRouteSlug) && (
        <CatalogView
          key={homeKey}
          products={products}
          settings={settings}
          search={search}
          searchOutcome={searchOutcome}
          onSearchChange={handleSearchChange}
          onClearSearch={() => handleSearchChange("")}
          productPage={productPageProduct}
          productNotFound={productNotFound}
          onOpenProduct={openProduct}
          onBackFromProduct={backFromProduct}
          cart={cart}
          favorites={favorites}
          onToggleFavorite={toggleFavorite}
          onAdd={addToCart}
          onOpenCart={() => setCartOpen(true)}
          onManage={() => setView("gerenciar")}
          menuNavRequest={menuNavRequest}
          initialCategory={initialCategory}
          sectionPage={sectionRoute}
          onOpenSection={openSection}
          onBackFromSection={backFromSection}
          onNavStateChange={handleCatalogNavChange}
        />
      )}
      {drawerOpen && view === "catalogo" && settings && (
        <CategoryDrawer
          products={products}
          settings={settings}
          currentNav={catalogNav}
          initialObjectivesExpanded={drawerObjectivesExpanded}
          onClose={() => setDrawerOpen(false)}
          onNavigate={navigateFromDrawer}
        />
      )}
      {catalog.data && settings && view === "gerenciar" && (
        <ManageView
          products={products}
          settings={settings}
          onNotice={setNotice}
        />
      )}

      {/* Barra de navegação do rodapé (celular): só com o carrinho
          vazio — com item no carrinho, ela dá lugar à barra do
          pedido logo abaixo (uma de cada vez). Some também com a
          gaveta/pedido abertos e enquanto a busca está focada (o
          teclado do celular empurraria a barra pra cima dele). */}
      {view === "catalogo" &&
        catalog.data &&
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

      {view === "catalogo" && !cartOpen && !drawerOpen && !searchFocused && !productPageProduct && !receivedList && (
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
          busca abertos. */}
      {view === "catalogo" &&
        settings &&
        settings.whatsappNumber &&
        !cartOpen &&
        !drawerOpen &&
        !searchFocused &&
        // Na página do produto já tem "Falar com a loja" junto do
        // COMPRAR; o flutuante cobria sabores e campos (varredura).
        !productPageProduct &&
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
              href={href}
              {...whatsappLinkProps()}
              aria-label="Tirar dúvida com a loja pelo WhatsApp"
              className={`fixed right-3 z-[39] flex h-14 w-14 items-center justify-center rounded-full bg-[#25d366] text-white shadow-[0_6px_20px_rgba(0,0,0,0.28)] ring-4 ring-white/70 transition-[bottom] duration-300 active:scale-95 sm:right-6 ${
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

      {view === "catalogo" && settings && !cartOpen && !drawerOpen && !searchFocused && !productPageProduct && (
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
      {view === "catalogo" && cartCount > 0 && !cartOpen && (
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

/* ------------------------- Banners de campanha ------------------------- */

// Arte de fundo de cada banner (chave guardada nas settings),
// sempre preenchendo o card inteiro (largura e altura, sem faixa
// vazia). As da Byopure já trazem o texto da campanha e foram
// recompostas no formato do card: versão celular (mais alta) e
// versão desktop, mesmos produtos e textos dos banners originais.
// As artes próprias são cenas escuras com espaço à esquerda pro
// título sobreposto.
const CAMPAIGN_ARTS: Record<
  CampaignBanner["imageArt"],
  { desktop: string; mobile?: string } | null
> = {
  "byopure-whey": {
    desktop: imgBannerWheyByopure,
    mobile: imgBannerWheyByopureMobile,
  },
  "byopure-salgado": {
    desktop: imgBannerWheySalgado,
    mobile: imgBannerWheySalgadoMobile,
  },
  "protein-crush": {
    desktop: imgBannerProteinCrush,
    mobile: imgBannerProteinCrushMobile,
  },
  "entrega-moto": {
    desktop: imgBannerEntregaMoto,
    mobile: imgBannerEntregaMotoMobile,
  },
  campanha: { desktop: imgBannerCampanha },
  "zero-lactose": { desktop: imgBannerZeroLactose },
  objetivo: { desktop: imgBannerObjetivo },
  nenhuma: null,
};

// Artes que já trazem título, texto e botão desenhados (as da
// Byopure e a da Protein Crush feita pelo Fernando no GPT): nunca
// recebem título sobreposto, mesmo se o showText guardado nas
// settings estiver ligado — foi isso que fez a arte nova da
// Protein Crush não aparecer limpa no celular dele.
// "arte-pronta" = imagem enviada pelo painel que já traz o texto.
const EMBEDDED_TEXT_ARTS: CampaignBanner["imageArt"][] = [
  "arte-pronta",
  "byopure-whey",
  "byopure-salgado",
  "protein-crush",
];

// Carrossel padrão de e-commerce: rotação automática no tempo
// configurado (segundos por banner), pontinhos tocáveis, arrastar
// pro lado no celular, pausa enquanto o cliente segura/arrasta/
// passa o mouse/foca e retoma depois com o tempo cheio, transição
// suave com altura fixa (nada empurra o layout). Com um banner só,
// sem rotação nem pontinhos. Quem prefere menos movimento
// (prefers-reduced-motion) não tem rotação automática.
function CampaignCarousel({
  banners,
  rotationSeconds,
  onOpen,
}: {
  banners: CampaignBanner[];
  rotationSeconds: number;
  onOpen: (banner: CampaignBanner) => void;
}) {
  const count = banners.length;
  // Posição na trilha: 0..count-1 são os banners; count é um clone
  // do primeiro, pra girar do último pro primeiro sem rebobinar
  // passando pelos do meio — ao chegar no clone, volta pro 0 sem
  // animação (mesma imagem, ninguém percebe).
  const [pos, setPos] = useState(0);
  const [animate, setAnimate] = useState(true);
  const [dragX, setDragX] = useState(0);
  const [dragging, setDragging] = useState(false);
  const [holdPaused, setHoldPaused] = useState(false);
  const [hoverPaused, setHoverPaused] = useState(false);
  const [focusPaused, setFocusPaused] = useState(false);
  const [tabHidden, setTabHidden] = useState(false);
  const [cycle, setCycle] = useState(0);
  const dragRef = useRef<{ startX: number; pointerId: number; moved: boolean } | null>(
    null,
  );
  const suppressClickRef = useRef(false);
  const reducedMotion = useMemo(
    () =>
      typeof window !== "undefined" &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches,
    [],
  );
  const paused = holdPaused || hoverPaused || focusPaused || tabHidden;
  const logical = count === 0 ? 0 : pos % count;

  // Lista mudou (dono editou/ocultou banner): volta pro primeiro.
  const signature = banners.map((banner) => banner.id).join("|");
  useEffect(() => {
    setPos(0);
    setDragX(0);
    setDragging(false);
    dragRef.current = null;
  }, [signature]);

  // Temporizador da rotação: cada banner fica rotationSeconds na
  // tela; qualquer interação (arrastar, pontinho, pausa) reinicia a
  // contagem cheia pro banner atual.
  useEffect(() => {
    if (count <= 1 || paused || reducedMotion) return;
    const timer = window.setTimeout(() => {
      setAnimate(true);
      setPos((current) => Math.min(current + 1, count));
    }, rotationSeconds * 1000);
    return () => window.clearTimeout(timer);
  }, [count, paused, reducedMotion, rotationSeconds, pos, cycle]);

  // Aba escondida não gira banner à toa (e não volta num banner
  // inesperado quando o cliente retorna).
  useEffect(() => {
    const onVisibility = () => setTabHidden(document.hidden);
    document.addEventListener("visibilitychange", onVisibility);
    return () => document.removeEventListener("visibilitychange", onVisibility);
  }, []);

  // Chegou no clone do primeiro: volta pro 0 sem animação. O
  // transitionEnd faz isso na hora; o prazo aqui é só garantia se
  // a transição for interrompida (aba escondida no meio etc.).
  const snapBackToStart = () => {
    setAnimate(false);
    setPos(0);
    requestAnimationFrame(() =>
      requestAnimationFrame(() => setAnimate(true)),
    );
  };
  useEffect(() => {
    if (count <= 1 || pos !== count) return;
    const timer = window.setTimeout(snapBackToStart, 750);
    return () => window.clearTimeout(timer);
    // snapBackToStart é estável o bastante (só usa setters).
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [count, pos]);

  const goTo = (index: number) => {
    setAnimate(true);
    setPos(index);
    setCycle((current) => current + 1);
  };
  const goNext = () => {
    setAnimate(true);
    setPos((current) => Math.min(current + 1, count));
    setCycle((current) => current + 1);
  };
  const goPrev = () => {
    if (pos === 0) {
      // Pula pro clone do primeiro (sem animação) e desliza pro
      // último, como nos carrosséis padrão.
      setAnimate(false);
      setPos(count);
      requestAnimationFrame(() =>
        requestAnimationFrame(() => {
          setAnimate(true);
          setPos(count - 1);
        }),
      );
    } else {
      setAnimate(true);
      setPos(pos - 1);
    }
    setCycle((current) => current + 1);
  };

  const endDrag = (clientX: number | null) => {
    const drag = dragRef.current;
    dragRef.current = null;
    setDragging(false);
    setHoldPaused(false);
    if (!drag) return;
    const dx = clientX === null ? 0 : clientX - drag.startX;
    setDragX(0);
    if (drag.moved) {
      // Arrastou: o toque que fecha o gesto não abre o banner.
      suppressClickRef.current = true;
      window.setTimeout(() => {
        suppressClickRef.current = false;
      }, 400);
    }
    if (dx <= -48) goNext();
    else if (dx >= 48) goPrev();
    else setCycle((current) => current + 1);
  };

  const slides =
    count > 1 ? [...banners, banners[0] as CampaignBanner] : banners;

  return (
    <div
      role="region"
      aria-roledescription="carrossel"
      aria-label="Banners de campanha"
      className="relative h-[216px] touch-pan-y select-none overflow-hidden rounded-[28px] bg-black shadow-[0_14px_32px_rgba(0,0,0,0.28)] sm:h-[340px]"
      onPointerDown={(e) => {
        if (count <= 1 || !e.isPrimary) return;
        dragRef.current = { startX: e.clientX, pointerId: e.pointerId, moved: false };
        setDragging(true);
        setHoldPaused(true);
      }}
      onPointerMove={(e) => {
        const drag = dragRef.current;
        if (!drag || e.pointerId !== drag.pointerId) return;
        const dx = e.clientX - drag.startX;
        if (Math.abs(dx) > 8) drag.moved = true;
        // Resistência nas pontas: no primeiro banner não há anterior
        // pra revelar, e no clone do primeiro não há próximo.
        const resisted =
          (pos === 0 && dx > 0) || (pos === count && dx < 0) ? dx * 0.35 : dx;
        setDragX(resisted);
      }}
      onPointerUp={(e) => endDrag(e.clientX)}
      onPointerCancel={() => endDrag(null)}
      onPointerLeave={(e) => {
        if (dragRef.current && e.pointerType === "mouse") endDrag(e.clientX);
      }}
      onMouseEnter={() => setHoverPaused(true)}
      onMouseLeave={() => setHoverPaused(false)}
      onFocus={() => setFocusPaused(true)}
      onBlur={(e) => {
        if (!e.currentTarget.contains(e.relatedTarget as Node | null)) {
          setFocusPaused(false);
        }
      }}
      onKeyDown={(e) => {
        if (count <= 1) return;
        if (e.key === "ArrowRight") goNext();
        else if (e.key === "ArrowLeft") goPrev();
      }}
    >
      <div
        className="flex h-full"
        style={{
          transform: `translateX(calc(${-pos * 100}% + ${dragX}px))`,
          transition:
            animate && !dragging && !reducedMotion
              ? "transform 550ms cubic-bezier(0.22, 0.61, 0.36, 1)"
              : "none",
        }}
        onTransitionEnd={() => {
          if (count > 1 && pos === count) snapBackToStart();
        }}
      >
        {slides.map((banner, index) => {
          // A imagem vem da configuração (o painel troca); sem ela,
          // vale a arte fixa.
          const art = banner.artDesktop
            ? { desktop: banner.artDesktop, mobile: banner.artMobile || undefined }
            : CAMPAIGN_ARTS[banner.imageArt];
          // Arte do motoqueiro: personagem inteiro à direita, então
          // o texto mora numa coluna mais estreita à esquerda e o
          // véu é mais leve pra não apagar a arte.
          const isMoto = banner.imageArt === "entrega-moto";
          const isCrush = banner.imageArt === "protein-crush";
          // Arte com texto embutido preenche o card limpa, sem
          // título/botão sobrepostos duplicando o desenho.
          const showOverlay =
            banner.showText && !EMBEDDED_TEXT_ARTS.includes(banner.imageArt);
          const isClone = index === count;
          const isActive = index === logical;
          return (
            <button
              key={`${banner.id}-${index}`}
              type="button"
              tabIndex={isActive ? 0 : -1}
              aria-hidden={!isActive}
              aria-roledescription="banner"
              data-bfx="flat"
              aria-label={
                banner.buttonText.trim()
                  ? `${banner.title}. ${banner.buttonText}`
                  : banner.title
              }
              onClick={() => {
                if (suppressClickRef.current) return;
                onOpen(banner);
              }}
              className="relative h-full w-full shrink-0 overflow-hidden bg-black text-left text-white"
            >
              {art ? (
                <>
                  {/* A arte preenche o card inteiro. Nas da Byopure,
                      a versão celular (mais alta) entra no telefone e
                      a desktop nas telas maiores, sem cortar potes
                      nem texto. */}
                  <picture>
                    {art.mobile && (
                      <source media="(max-width: 639px)" srcSet={art.mobile} />
                    )}
                    <img
                      src={art.desktop}
                      alt=""
                      draggable={false}
                      className={`absolute inset-0 h-full w-full object-cover ${
                        showOverlay ? "object-[72%_center]" : "object-center"
                      }`}
                    />
                  </picture>
                  {showOverlay && (
                    <span
                      aria-hidden
                      className={`absolute inset-0 bg-gradient-to-r ${
                        isCrush
                          ? "from-[#fff6e8]/90 via-[#fff6e8]/40 to-transparent"
                          : isMoto
                            ? "from-black/88 via-black/45 to-transparent"
                            : "from-black/92 via-black/72 to-black/10"
                      }`}
                    />
                  )}
                </>
              ) : (
                <span aria-hidden className="absolute inset-0 bg-black" />
              )}
              {showOverlay ? (
                <span className="relative flex h-full flex-col justify-center px-5 pb-8 pt-4 sm:px-7 sm:pb-10 sm:pt-5">
                  <span
                    className={`line-clamp-3 shrink-0 font-display font-black uppercase tracking-tight ${
                      isCrush
                        ? "max-w-[47%] text-[20px] leading-[1.04] text-[#14365e] sm:max-w-[42%] sm:text-[38px]"
                        : `[text-shadow:0_2px_14px_rgba(0,0,0,0.85)] ${
                            isMoto
                              ? "max-w-[58%] text-[27px] leading-[1.02] sm:max-w-[48%] sm:text-[42px]"
                              : "max-w-[84%] text-[21px] leading-[1.08] sm:max-w-[62%] sm:text-[34px]"
                          }`
                    }`}
                  >
                    {banner.title}
                  </span>
                  {banner.subtitle.trim() && (
                    <span
                      className={`mt-1.5 shrink-0 font-medium leading-snug sm:mt-2.5 ${
                        isCrush
                          ? "line-clamp-3 max-w-[45%] text-[11.5px] font-semibold text-[#6b3a24] sm:max-w-[40%] sm:text-[15px]"
                          : `text-white/90 ${
                              isMoto
                                ? "line-clamp-3 max-w-[56%] text-[12.5px] sm:max-w-[44%] sm:text-[15px]"
                                : "line-clamp-2 max-w-[84%] text-[13px] sm:max-w-[58%] sm:text-[15px]"
                            }`
                      }`}
                    >
                      {banner.subtitle}
                    </span>
                  )}
                  <span
                    className={`inline-flex shrink-0 items-center gap-1.5 self-start rounded-full bg-[var(--accent)] font-display font-extrabold uppercase text-white ${
                      isCrush
                        ? "mt-2.5 min-h-9 max-w-[47%] px-3.5 text-[12px] sm:mt-4 sm:min-h-11 sm:px-5 sm:text-sm"
                        : "mt-3 min-h-10 max-w-[calc(100%-6rem)] px-4 text-[13px] sm:mt-4 sm:min-h-12 sm:px-5 sm:text-sm"
                    }`}
                  >
                    <span className="truncate">{banner.buttonText}</span>
                    <ArrowRight size={15} className="shrink-0" aria-hidden />
                  </span>
                </span>
              ) : (
                // Artes Byopure/Protein Crush já trazem o botão
                // desenhado: sem botãozinho sobreposto duplicando.
                banner.buttonText.trim() &&
                !EMBEDDED_TEXT_ARTS.includes(banner.imageArt) && (
                  <span className="absolute bottom-3 left-3.5 inline-flex min-h-8 max-w-[calc(100%-8rem)] items-center gap-1 rounded-full border border-white/35 bg-black/60 px-3 font-display text-[11px] font-extrabold uppercase text-white backdrop-blur-sm">
                    <span className="truncate">{banner.buttonText}</span>
                    <ArrowRight size={12} className="shrink-0" aria-hidden />
                  </span>
                )
              )}
              {isClone && <span className="sr-only">{banner.title}</span>}
            </button>
          );
        })}
      </div>

      {count > 1 && (
        <div
          className="absolute bottom-2 right-3 z-10 flex items-center"
          role="group"
          aria-label="Escolher banner"
          onPointerDown={(e) => e.stopPropagation()}
        >
          {banners.map((banner, index) => (
            <button
              key={banner.id}
              type="button"
              onClick={() => goTo(index)}
              aria-label={`Mostrar banner ${index + 1} de ${count}: ${banner.title}`}
              aria-current={logical === index}
              className="flex h-9 w-8 items-center justify-center"
            >
              <span
                aria-hidden
                className={`h-2 rounded-full shadow-[0_1px_6px_rgba(0,0,0,0.7)] transition-all duration-300 ${
                  logical === index ? "w-6 bg-white" : "w-2 bg-white/45"
                }`}
              />
            </button>
          ))}
        </div>
      )}
    </div>
  );
}

// Especial Lançamentos em carrossel paginado (pedido do Fernando
// em 15/12/2026, a partir de gravação do Atacadão Maromba):
// setinhas nas bordas avançam/voltam de página em página (2
// produtos por vez no celular, 3 no tablet, 4 no desktop),
// pontinhos embaixo indicam a página e são tocáveis, e arrastar
// pro lado continua valendo — a página ativa acompanha a rolagem.
// Cards são os mesmos da vitrine: selo de desconto real, preço
// riscado, Pix/parcelado e COMPRAR verde.
function LaunchesCarousel({
  products,
  settings,
  cart,
  favorites,
  onToggleFavorite,
  onOpenProduct,
}: {
  products: Product[];
  settings: Settings;
  cart: CartLine[];
  favorites: ReadonlySet<number>;
  onToggleFavorite: (product: Product) => void;
  onOpenProduct: (product: Product) => void;
}) {
  const trackRef = useRef<HTMLDivElement | null>(null);
  const [page, setPage] = useState(0);
  const [pageCount, setPageCount] = useState(1);

  // Página = quantos cards cabem na largura visível; a conta sai do
  // tamanho real do primeiro card, então acompanha qualquer tela.
  const measure = useCallback(() => {
    const el = trackRef.current;
    if (!el) return null;
    const first = el.firstElementChild as HTMLElement | null;
    if (!first) return null;
    const step = first.offsetWidth + 12;
    const perPage = Math.max(1, Math.round((el.clientWidth - 32 + 12) / step));
    const pageWidth = step * perPage;
    const count = Math.max(1, Math.ceil(products.length / perPage));
    return { el, pageWidth, count };
  }, [products.length]);

  const update = useCallback(() => {
    const m = measure();
    if (!m) return;
    setPageCount(m.count);
    const maxScroll = m.el.scrollWidth - m.el.clientWidth;
    const current =
      maxScroll > 4 && m.el.scrollLeft >= maxScroll - 4
        ? m.count - 1
        : Math.round(m.el.scrollLeft / m.pageWidth);
    setPage(Math.min(m.count - 1, Math.max(0, current)));
  }, [measure]);

  useEffect(() => {
    update();
    window.addEventListener("resize", update);
    return () => window.removeEventListener("resize", update);
  }, [update]);

  const goToPage = (target: number) => {
    const m = measure();
    if (!m) return;
    const clamped = Math.min(m.count - 1, Math.max(0, target));
    const reduceMotion = window.matchMedia(
      "(prefers-reduced-motion: reduce)",
    ).matches;
    m.el.scrollTo({
      left: clamped * m.pageWidth,
      behavior: reduceMotion ? "auto" : "smooth",
    });
    setPage(clamped);
  };

  const arrowClass =
    "absolute top-[38%] z-10 flex h-11 w-11 -translate-y-1/2 items-center justify-center rounded-full border border-[var(--border)] bg-white text-[var(--text)] shadow-[0_6px_18px_rgba(0,0,0,0.22)] transition-opacity active:scale-95 disabled:opacity-35";

  return (
    <section
      id="lancamentos"
      aria-label="Especial Lançamentos"
      className="mt-20 scroll-mt-40 sm:mt-24"
    >
      <h2 className="flex items-center gap-2 font-display text-[24px] font-black leading-tight tracking-tight">
        <Sparkles size={23} className="shrink-0 text-[var(--accent)]" aria-hidden />
        Especial <span className="text-[var(--accent)]">Lançamentos</span>
      </h2>
      <div className="relative">
        <div
          ref={trackRef}
          onScroll={update}
          role="region"
          aria-label="Carrossel de lançamentos — arraste para o lado ou use as setinhas"
          className="no-scrollbar -mx-4 mt-5 flex snap-x snap-mandatory gap-3 overflow-x-auto scroll-px-4 px-4 pb-1"
        >
          {products.map((p) => (
            <div
              key={p.id}
              className="flex w-[calc(50%-6px)] shrink-0 snap-start sm:w-[calc(33.333%-8px)] lg:w-[calc(25%-9px)] [&>article]:flex-1"
            >
              <ProductCard
                showLaunchTag={false}
                product={p}
                settings={settings}
                inCartQty={cart
                  .filter((l) => l.productId === p.id)
                  .reduce((sum, l) => sum + l.qty, 0)}
                favorite={favorites.has(p.id)}
                onToggleFavorite={() => onToggleFavorite(p)}
                onOpen={() => onOpenProduct(p)}
              />
            </div>
          ))}
        </div>
        {pageCount > 1 && (
          <>
            <button
              type="button"
              onClick={() => goToPage(page - 1)}
              disabled={page <= 0}
              aria-label="Ver página anterior dos lançamentos"
              className={`${arrowClass} -left-2 sm:-left-4`}
            >
              <ChevronLeft size={22} aria-hidden />
            </button>
            <button
              type="button"
              onClick={() => goToPage(page + 1)}
              disabled={page >= pageCount - 1}
              aria-label="Ver próxima página dos lançamentos"
              className={`${arrowClass} -right-2 sm:-right-4`}
            >
              <ChevronRight size={22} aria-hidden />
            </button>
          </>
        )}
      </div>
      {pageCount > 1 && (
        <div
          className="mt-1 flex items-center justify-center"
          role="group"
          aria-label="Páginas dos lançamentos"
        >
          {Array.from({ length: pageCount }, (_, index) => (
            <button
              key={index}
              type="button"
              onClick={() => goToPage(index)}
              aria-label={`Ir para a página ${index + 1} de ${pageCount} dos lançamentos`}
              aria-current={page === index ? "true" : undefined}
              className="flex h-11 w-8 items-center justify-center"
            >
              <span
                aria-hidden
                className={`h-2 rounded-full transition-all duration-300 ${
                  page === index ? "w-6 bg-[var(--accent)]" : "w-2 bg-black/25"
                }`}
              />
            </button>
          ))}
        </div>
      )}
    </section>
  );
}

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
// Quais são, a ordem e a imagem vêm da configuração (config.bannersMeio, ajustada no painel).

function BestSellersCarousel({
  products,
  settings,
  cart,
  favorites,
  onToggleFavorite,
  onOpenProduct,
  onSeeAll,
}: {
  products: Product[];
  settings: Settings;
  cart: CartLine[];
  favorites: ReadonlySet<number>;
  onToggleFavorite: (product: Product) => void;
  onOpenProduct: (product: Product) => void;
  onSeeAll: () => void;
}) {
  const trackRef = useRef<HTMLDivElement | null>(null);
  const [canPrev, setCanPrev] = useState(false);
  const [canNext, setCanNext] = useState(true);

  const updateArrows = useCallback(() => {
    const el = trackRef.current;
    if (!el) return;
    setCanPrev(el.scrollLeft > 4);
    setCanNext(el.scrollLeft < el.scrollWidth - el.clientWidth - 4);
  }, []);

  useEffect(() => {
    updateArrows();
    window.addEventListener("resize", updateArrows);
    return () => window.removeEventListener("resize", updateArrows);
  }, [updateArrows, products.length]);

  const scrollByPage = (direction: 1 | -1) => {
    const el = trackRef.current;
    if (!el) return;
    const reduceMotion = window.matchMedia(
      "(prefers-reduced-motion: reduce)",
    ).matches;
    el.scrollBy({
      left: direction * el.clientWidth * 0.85,
      behavior: reduceMotion ? "auto" : "smooth",
    });
  };

  const arrowClass =
    "flex h-11 w-11 items-center justify-center rounded-full border border-[var(--border)] bg-white text-[var(--text)] shadow-[0_1px_4px_rgba(0,0,0,0.08)] transition-opacity disabled:opacity-35";

  return (
    <section
      id="mais-vendidos"
      aria-label="Os 20 mais vendidos"
      className="mt-10 scroll-mt-40 sm:mt-12"
    >
      <div className="flex items-center justify-between gap-3">
        <h2 className="flex items-center gap-2 font-display text-[24px] font-black leading-tight tracking-tight">
          <Trophy size={23} className="shrink-0 text-[var(--accent)]" aria-hidden />
          Os 20 mais vendidos
        </h2>
        <div className="flex shrink-0 items-center gap-2">
          <button
            type="button"
            onClick={onSeeAll}
            aria-label="Ver todos os 20 mais vendidos"
            className="flex min-h-11 items-center gap-0.5 whitespace-nowrap font-display text-sm font-extrabold text-[var(--accent)]"
          >
            Ver todos <ChevronRight size={17} aria-hidden />
          </button>
          <div className="hidden gap-2 sm:flex">
          <button
            type="button"
            onClick={() => scrollByPage(-1)}
            disabled={!canPrev}
            aria-label="Ver produtos anteriores dos 20 mais vendidos"
            className={arrowClass}
          >
            <ChevronLeft size={20} aria-hidden />
          </button>
          <button
            type="button"
            onClick={() => scrollByPage(1)}
            disabled={!canNext}
            aria-label="Ver próximos produtos dos 20 mais vendidos"
            className={arrowClass}
          >
            <ChevronRight size={20} aria-hidden />
          </button>
          </div>
        </div>
      </div>
      <div
        ref={trackRef}
        onScroll={updateArrows}
        role="region"
        aria-label="Carrossel dos 20 mais vendidos — arraste para o lado para ver mais"
        className="no-scrollbar -mx-4 mt-5 flex snap-x snap-mandatory gap-3 overflow-x-auto scroll-px-4 px-4 pb-1"
      >
        {products.map((p) => (
          <div
            key={p.id}
            className="flex w-[46%] shrink-0 snap-start sm:w-[31%] lg:w-[23.5%] [&>article]:flex-1"
          >
            <ProductCard
              product={p}
              settings={settings}
              inCartQty={cart
                .filter((l) => l.productId === p.id)
                .reduce((sum, l) => sum + l.qty, 0)}
              favorite={favorites.has(p.id)}
              onToggleFavorite={() => onToggleFavorite(p)}
              onOpen={() => onOpenProduct(p)}
            />
          </div>
        ))}
      </div>
    </section>
  );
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
            .filter((p) => s.categories.includes(p.category) && !seen.has(p.id) && ok(p))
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

function CombosSection({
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

/* ------------------ Banners grandes de categoria ------------------ */

// Quatro banners de categoria com a arte final que o Fernando fez
// no GPT e mandou no chat (15/12/2026), depois de reprovar as
// montagens feitas aqui: empilhados na largura total do conteúdo,
// nessa ordem — Proteínas, Pré-treinos, Creatinas, Vitaminas —
// cantos arredondados, cada um clicável pra sua categoria
// (Proteínas, Pré-treino e Energia, Vitaminas e Saúde) —
// exceto o CREATINAS, que abre só a subcategoria Creatina
// (decisão do Fernando em 15/12/2026: quem toca quer creatina,
// sem misturar os outros aminoácidos, que continuam no menu
// sanduíche e na busca). A arte entra inteira, na proporção dela,
// sem corte nem distorção. Categoria oculta no Gerenciar ou sem
// produto na vitrine sai da seção — banner nunca leva pra
// prateleira vazia ou oculta. Na home o bloco vem logo abaixo dos
// 20 mais vendidos, com respiro generoso acima.
type CategoryShowcaseBanner = {
  key: MainCategoryKey;
  label: string;
  image: string;
  // Destino mais direto que a categoria inteira (banner
  // CREATINAS → só creatinas); sem isto, abre a categoria toda.
  subcategory?: Category;
};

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

function CategoryShowcase({
  banners,
  onOpen,
  spacingClass,
}: {
  banners: CategoryShowcaseBanner[];
  onOpen: (key: MainCategoryKey, subcategory?: Category) => void;
  // Respiro acima do bloco: maior quando ele vem logo abaixo dos
  // 20 mais vendidos, menor quando abre a home (sem mais vendidos).
  spacingClass: string;
}) {
  if (banners.length === 0) return null;
  return (
    <section aria-label="Categorias em destaque" className={spacingClass}>
      <h2 className="sr-only">Categorias em destaque</h2>
      <div className="flex flex-col gap-3.5 sm:gap-5">
        {banners.map((banner) => (
          <button
            key={banner.key}
            type="button"
            onClick={() => onOpen(banner.key, banner.subcategory)}
            aria-label={`Ver categoria ${banner.label}`}
            data-bfx="lift"
            className="block w-full overflow-hidden rounded-[18px] bg-black shadow-[0_18px_36px_-16px_rgba(0,0,0,0.55)] ring-1 ring-black/10 transition-transform active:scale-[0.99] focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-[var(--accent)] focus-visible:ring-offset-2 sm:rounded-[24px]"
          >
            <img
              src={banner.image}
              alt=""
              aria-hidden
              loading="lazy"
              draggable={false}
              className="block h-auto w-full select-none"
            />
          </button>
        ))}
      </div>
    </section>
  );
}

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
function NutriAppleIcon({ className }: { className?: string }) {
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

const PARTNER_BANNER_ART: Record<
  PartnerBanner["id"],
  {
    mark: string;
    light: boolean;
    main: (props: { className?: string }) => ReactNode;
    chips: [LineIcon, LineIcon, LineIcon];
  }
> = {
  nutricionista: {
    mark: "NUTRI",
    light: true,
    main: ({ className }) => (
      <span className={`${className ?? ""} grid place-items-center`}>
        <NutriAppleIcon className="pfx-beat h-full w-full" />
      </span>
    ),
    chips: [ClipboardCheck, Leaf, HeartPulse],
  },
  "time-giga": {
    mark: "GIGA",
    light: false,
    main: ({ className }) => (
      <span className={`${className ?? ""} grid place-items-center`}>
        <Dumbbell strokeWidth={1.6} aria-hidden className="pfx-lift h-full w-full" />
      </span>
    ),
    chips: [Trophy, Flame, Users],
  },
};

const PARTNER_CHIP_POS = [
  "right-[30%] top-[12%] sm:right-[26%] lg:right-[23%]",
  "right-[33%] bottom-[4%] sm:bottom-[10%] sm:right-[29%] lg:right-[26%]",
  "right-[4%] bottom-[7%]",
];

// Efeito ao tocar (pedido do Fernando, 19/12/2026): onda saindo do
// dedo, faíscas, cartão afunda e volta, medalhão gira o anel e
// cresce, maçã "bate" como coração / halter é levantado, ícones
// pulam e o botão verde acende — depois abre o WhatsApp (mesma
// aba). Classes próprias (pfx-*) com CSS embutido, para não depender
// de regerar o app.css. Quem pede menos movimento vai direto.
const PARTNER_FX_MS = 720;
const PARTNER_FX_CSS = `
.pfx-card[data-fire]{animation:pfx-press .5s cubic-bezier(.3,1.5,.5,1) both}
@keyframes pfx-press{0%{transform:scale(1)}30%{transform:scale(.965)}70%{transform:scale(1.012)}100%{transform:scale(1)}}
.pfx-ripple{position:absolute;z-index:4;width:24px;height:24px;margin:-12px 0 0 -12px;border-radius:50%;pointer-events:none;animation:pfx-ripple .7s cubic-bezier(.2,.7,.3,1) forwards}
@keyframes pfx-ripple{0%{transform:scale(0);opacity:.55}100%{transform:scale(60);opacity:0}}
.pfx-spark{position:absolute;z-index:5;width:11px;height:11px;margin:-5.5px 0 0 -5.5px;border-radius:2px;pointer-events:none;animation:pfx-spark .62s cubic-bezier(.15,.8,.3,1) forwards}
@keyframes pfx-spark{0%{transform:translate(0,0) rotate(0) scale(1);opacity:1}100%{transform:translate(var(--dx),var(--dy)) rotate(220deg) scale(.3);opacity:0}}
.pfx-card[data-fire] .pfx-med{animation:pfx-med .7s cubic-bezier(.3,1.6,.5,1) both}
@keyframes pfx-med{0%{scale:1}35%{scale:1.1}65%{scale:.98}100%{scale:1.04}}
.pfx-card[data-fire] .pfx-ring{animation:pfx-ring .7s cubic-bezier(.2,.8,.3,1) both}
@keyframes pfx-ring{to{transform:rotate(200deg)}}
.pfx-card[data-fire] .pfx-beat{animation:pfx-beat .7s ease-in-out both}
@keyframes pfx-beat{0%,100%{transform:scale(1)}15%{transform:scale(1.28)}30%{transform:scale(1)}45%{transform:scale(1.2)}60%{transform:scale(1)}}
.pfx-card[data-fire] .pfx-lift{animation:pfx-lift .7s ease-in-out both}
@keyframes pfx-lift{0%,100%{transform:translateY(0) rotate(0)}25%{transform:translateY(-14%) rotate(-14deg)}45%{transform:translateY(0) rotate(0)}70%{transform:translateY(-14%) rotate(-14deg)}}
.pfx-card[data-fire] .pfx-chip{animation:pfx-chip .6s cubic-bezier(.3,1.7,.5,1) both}
@keyframes pfx-chip{0%{transform:translateY(0) scale(1) rotate(0)}40%{transform:translateY(-30%) scale(1.25) rotate(-10deg)}100%{transform:translateY(0) scale(1) rotate(0)}}
.pfx-card[data-fire] .pfx-btn{animation:pfx-btn .7s ease-out both}
@keyframes pfx-btn{0%{box-shadow:0 0 0 0 rgba(0,166,81,.7)}100%{box-shadow:0 0 0 18px rgba(0,166,81,0)}}
.pfx-card[data-fire] .pfx-arrow{animation:pfx-arrow .5s ease-in .15s both}
@keyframes pfx-arrow{0%{transform:translateX(0);opacity:1}60%{transform:translateX(10px);opacity:0}61%{transform:translateX(-8px);opacity:0}100%{transform:translateX(0);opacity:1}}
.pfx-sheen{position:absolute;inset:0;z-index:4;pointer-events:none;background:linear-gradient(105deg,transparent 35%,rgba(255,255,255,.5) 50%,transparent 65%);transform:translateX(-120%);animation:pfx-sheen .7s cubic-bezier(.4,0,.2,1) .05s forwards}
@keyframes pfx-sheen{to{transform:translateX(120%)}}
@media (prefers-reduced-motion:reduce){.pfx-card *{animation:none!important}}
`;
const PARTNER_SPARKS = [
  [-90, -70], [90, -76], [-120, 12], [118, 6], [-54, 86], [60, 90], [0, -110], [14, 104],
];

// Formulário de parceria (Fernando, 19/12/2026): antes de ir pro
// WhatsApp, 3 telinhas rápidas (quase tudo em botões) pra a loja já
// receber a pessoa filtrada. No fim, "Enviar pelo WhatsApp" abre a
// conversa com tudo organizado (mesma aba). Respostas ficam salvas no
// aparelho enquanto a pessoa preenche (drgiga-parceria).
type PfField =
  | { k: string; type: "text"; label: string; ph?: string; req?: boolean; mode?: "numeric" | "text" }
  | { k: string; type: "area"; label: string; ph?: string }
  | { k: string; type: "chips"; label: string; opts: string[]; multi?: boolean; req?: boolean };
type PfStep = { title: string; fields: PfField[] };
const PARTNER_FORMS: Record<string, { head: string; steps: PfStep[] }> = {
  nutricionista: {
    head: "Nutricionista parceira(o)",
    steps: [
      {
        title: "Sobre você",
        fields: [
          { k: "nome", type: "text", label: "Nome completo", ph: "Ex.: Ana Souza", req: true },
          { k: "crn", type: "text", label: "CRN", ph: "Ex.: CRN-6 12345", req: true },
          { k: "cidade", type: "text", label: "Cidade e bairro", ph: "Ex.: Jaboatão, Candeias", req: true },
          { k: "instagram", type: "text", label: "Instagram (opcional)", ph: "@seuperfil" },
        ],
      },
      {
        title: "Seu atendimento",
        fields: [
          { k: "onde", type: "chips", label: "Onde você atende?", multi: true, req: true, opts: ["Consultório", "Online", "Academia", "Clínica ou hospital"] },
          { k: "pacientes", type: "chips", label: "Pacientes por mês (aproximado)", req: true, opts: ["Até 20", "20 a 50", "50 a 100", "Mais de 100"] },
        ],
      },
      {
        title: "O que você procura",
        fields: [
          { k: "interesse", type: "chips", label: "Pode marcar mais de um", multi: true, req: true, opts: ["Indicar pacientes com cupom", "Produtos para avaliação", "Eventos e palestras", "Conteúdo nas redes"] },
          { k: "obs", type: "area", label: "Quer contar mais alguma coisa? (opcional)", ph: "Ex.: atendo atletas de crossfit..." },
        ],
      },
    ],
  },
  "time-giga": {
    head: "Time GIGA",
    steps: [
      {
        title: "Sobre você",
        fields: [
          { k: "nome", type: "text", label: "Nome completo", ph: "Ex.: João Lima", req: true },
          { k: "idade", type: "text", label: "Idade", ph: "Ex.: 24", req: true, mode: "numeric" },
          { k: "cidade", type: "text", label: "Cidade e bairro", ph: "Ex.: Recife, Boa Viagem", req: true },
        ],
      },
      {
        title: "Suas redes e seu treino",
        fields: [
          { k: "instagram", type: "text", label: "Instagram", ph: "@seuperfil", req: true },
          { k: "seguidores", type: "chips", label: "Seguidores (aproximado)", req: true, opts: ["Até 1 mil", "1 a 5 mil", "5 a 20 mil", "20 a 100 mil", "Mais de 100 mil"] },
          { k: "modalidade", type: "chips", label: "Modalidade", multi: true, req: true, opts: ["Musculação", "Crossfit", "Luta", "Corrida", "Fisiculturismo", "Outra"] },
          { k: "compete", type: "chips", label: "Você compete?", req: true, opts: ["Sim", "Não"] },
        ],
      },
      {
        title: "O que você procura",
        fields: [
          { k: "interesse", type: "chips", label: "Pode marcar mais de um", multi: true, req: true, opts: ["Cupom com comissão", "Permuta (produtos por divulgação)", "Patrocínio"] },
          { k: "porque", type: "area", label: "Por que a Dr. Giga? (opcional)", ph: "Conta em uma ou duas linhas" },
        ],
      },
    ],
  },
};
const PF_CSS = `
.pf-wrap{position:fixed;inset:0;z-index:75;display:flex;align-items:flex-end;justify-content:center;background:rgba(0,0,0,.55);animation:pf-fade .2s ease-out}
@media (min-width:640px){.pf-wrap{align-items:center}}
.pf-box{position:relative;width:100%;max-width:520px;max-height:92vh;display:flex;flex-direction:column;background:#fff;border-radius:24px 24px 0 0;animation:pf-up .35s cubic-bezier(.25,1.2,.4,1)}
@media (min-width:640px){.pf-box{border-radius:24px}}
.pf-top{padding:18px 20px 12px;border-bottom:1px solid #eee}
.pf-eyebrow{font:800 11px Archivo,system-ui,sans-serif;text-transform:uppercase;letter-spacing:.08em;color:#d90429}
.pf-title{margin-top:2px;font:900 22px/1.1 Archivo,system-ui,sans-serif;text-transform:uppercase;font-stretch:80%}
.pf-x{position:absolute;top:12px;right:12px;width:40px;height:40px;border-radius:50%;background:#f2f2f0;display:grid;place-items:center}
.pf-bar{margin-top:12px;height:6px;border-radius:9px;background:#eee;overflow:hidden}
.pf-bar>i{display:block;height:100%;background:#d90429;border-radius:9px;transition:width .4s cubic-bezier(.25,1.2,.4,1)}
.pf-steps{margin-top:6px;font-size:12px;font-weight:700;color:#777}
.pf-body{flex:1;overflow-y:auto;padding:16px 20px 8px}
.pf-body>div{animation:pf-in .3s ease-out}
.pf-f{margin-bottom:16px}
.pf-l{display:block;margin-bottom:6px;font-size:14px;font-weight:800}
.pf-i{width:100%;min-height:48px;border:2px solid #e3e3e0;border-radius:14px;padding:10px 14px;font-size:16px;background:#fff}
.pf-i:focus{outline:none;border-color:#0b0b0b}
textarea.pf-i{min-height:84px;resize:vertical}
.pf-chips{display:flex;flex-wrap:wrap;gap:8px}
.pf-chip{min-height:42px;padding:0 14px;border-radius:999px;border:2px solid #e3e3e0;background:#fff;font-size:14px;font-weight:700;transition:transform .15s}
.pf-chip[aria-pressed="true"]{background:#0b0b0b;border-color:#0b0b0b;color:#fff}
.pf-chip:active{transform:scale(.95)}
.pf-err{margin:-4px 0 10px;font-size:13px;font-weight:700;color:#d90429}
.pf-foot{display:flex;gap:10px;padding:12px 20px calc(14px + var(--twsa-safe-area-inset-bottom,0px));border-top:1px solid #eee}
.pf-back{min-height:52px;padding:0 18px;border-radius:999px;border:2px solid #0b0b0b;font:900 14px Archivo,system-ui,sans-serif;text-transform:uppercase}
.pf-next{flex:1;min-height:52px;border-radius:999px;background:#0b0b0b;color:#fff;font:900 15px Archivo,system-ui,sans-serif;text-transform:uppercase;display:flex;align-items:center;justify-content:center;gap:8px}
.pf-next.pf-send{background:#1fa855}
.pf-note{font-size:12.5px;color:#777;margin-top:4px}
@keyframes pf-fade{from{opacity:0}}
@keyframes pf-up{from{transform:translateY(60px);opacity:0}}
@keyframes pf-in{from{opacity:0;transform:translateX(18px)}}
@media (prefers-reduced-motion:reduce){.pf-wrap,.pf-box,.pf-body>div{animation:none}}
`;
function PartnerForm({
  formId,
  whatsappNumber,
  onClose,
}: {
  formId: string;
  whatsappNumber: string;
  onClose: () => void;
}) {
  const form = PARTNER_FORMS[formId];
  const storeKey = `drgiga-parceria-${formId}`;
  const [vals, setVals] = useState<Record<string, string | string[]>>(() => {
    try {
      return JSON.parse(localStorage.getItem(storeKey) || "{}");
    } catch {
      return {};
    }
  });
  const [step, setStep] = useState(0);
  const [err, setErr] = useState("");
  useEffect(() => {
    try {
      localStorage.setItem(storeKey, JSON.stringify(vals));
    } catch {
      /* ok */
    }
  }, [vals, storeKey]);
  useEffect(() => {
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", onKey);
    return () => {
      document.body.style.overflow = prev;
      window.removeEventListener("keydown", onKey);
    };
  }, [onClose]);
  if (!form) return null;
  const cur = form.steps[step]!;
  const last = step === form.steps.length - 1;
  const str = (k: string) => (typeof vals[k] === "string" ? (vals[k] as string) : "");
  const arr = (k: string) => (Array.isArray(vals[k]) ? (vals[k] as string[]) : []);
  const missing = (s: PfStep) =>
    s.fields.find((f) =>
      f.type === "text" ? f.req && !str(f.k).trim() : f.type === "chips" ? f.req && arr(f.k).length === 0 : false,
    );
  const message = () => {
    const lines = [`*Cadastro de parceria - ${form.head}*`, ""];
    for (const s of form.steps)
      for (const f of s.fields) {
        const v = f.type === "chips" ? arr(f.k).join(", ") : str(f.k).trim();
        if (!v) continue;
        const label = f.label.replace(/ \(opcional\)| \(aproximado\)|\?$/g, "").replace(/^Pode marcar mais de um$/, "Interesse");
        lines.push(`*${label}:* ${v}`);
      }
    lines.push("", "Enviado pelo site da Dr. Giga.");
    return lines.join("\n");
  };
  const tryNext = () => {
    const m = missing(cur);
    if (m) {
      setErr(m.type === "chips" ? `Escolha uma opção em "${m.label}".` : `Preencha "${m.label}".`);
      return false;
    }
    setErr("");
    return true;
  };
  const href = last ? whatsappUrl(whatsappNumber, message()) : null;
  return (
    <div className="pf-wrap" onClick={(e) => e.target === e.currentTarget && onClose()}>
      <style>{PF_CSS}</style>
      <div className="pf-box" role="dialog" aria-modal="true" aria-label={`Cadastro: ${form.head}`}>
        <div className="pf-top">
          <p className="pf-eyebrow">Parceria Dr. Giga</p>
          <p className="pf-title">{form.head}</p>
          <button type="button" className="pf-x" onClick={onClose} aria-label="Fechar">
            <X size={20} aria-hidden />
          </button>
          <div className="pf-bar" aria-hidden>
            <i style={{ width: `${((step + 1) / form.steps.length) * 100}%` }} />
          </div>
          <p className="pf-steps">
            Passo {step + 1} de {form.steps.length} · {cur.title}
          </p>
        </div>
        <div className="pf-body">
          <div key={step}>
            {cur.fields.map((f) => (
              <div key={f.k} className="pf-f">
                {f.type === "chips" ? (
                  <>
                    <span className="pf-l">{f.label}</span>
                    <div className="pf-chips">
                      {f.opts.map((o) => {
                        const on = arr(f.k).includes(o);
                        return (
                          <button
                            key={o}
                            type="button"
                            className="pf-chip"
                            aria-pressed={on}
                            onClick={() => {
                              setErr("");
                              setVals((v) => {
                                const a = Array.isArray(v[f.k]) ? (v[f.k] as string[]) : [];
                                const next = f.multi ? (on ? a.filter((x) => x !== o) : [...a, o]) : on ? [] : [o];
                                return { ...v, [f.k]: next };
                              });
                            }}
                          >
                            {o}
                          </button>
                        );
                      })}
                    </div>
                  </>
                ) : (
                  <label className="block">
                    <span className="pf-l">{f.label}</span>
                    {f.type === "area" ? (
                      <textarea
                        className="pf-i"
                        placeholder={f.ph}
                        value={str(f.k)}
                        onChange={(e) => setVals((v) => ({ ...v, [f.k]: e.target.value }))}
                      />
                    ) : (
                      <input
                        className="pf-i"
                        placeholder={f.ph}
                        inputMode={f.mode}
                        value={str(f.k)}
                        onChange={(e) => {
                          setErr("");
                          setVals((v) => ({ ...v, [f.k]: e.target.value }));
                        }}
                      />
                    )}
                  </label>
                )}
              </div>
            ))}
            {err && (
              <p className="pf-err" role="alert">
                {err}
              </p>
            )}
            {last && <p className="pf-note">Ao enviar, o WhatsApp da loja abre com suas respostas organizadas.</p>}
          </div>
        </div>
        <div className="pf-foot">
          {step > 0 && (
            <button type="button" className="pf-back" onClick={() => { setErr(""); setStep(step - 1); }}>
              Voltar
            </button>
          )}
          {last && href ? (
            <a
              href={href}
              {...whatsappLinkProps()}
              className="pf-next pf-send"
              onClick={(e) => {
                if (!tryNext()) e.preventDefault();
              }}
            >
              <WhatsAppGlyph className="h-5 w-5" /> Enviar pelo WhatsApp
            </a>
          ) : (
            <button type="button" className="pf-next" onClick={() => tryNext() && setStep(step + 1)}>
              Continuar <ArrowRight size={18} aria-hidden />
            </button>
          )}
        </div>
      </div>
    </div>
  );
}

function PartnerBanners({
  banners,
  whatsappNumber,
}: {
  banners: PartnerBanner[];
  whatsappNumber: string;
}) {
  const visible = banners
    .filter(
      (banner) =>
        banner.visible && banner.title.trim() && banner.whatsappMessage.trim(),
    )
    .map((banner) => ({
      banner,
      href: whatsappUrl(whatsappNumber, banner.whatsappMessage.trim()),
    }))
    .filter(
      (item): item is { banner: PartnerBanner; href: string } =>
        item.href !== null,
    );
  const [fire, setFire] = useState<{ id: string; x: number; y: number; n: number } | null>(null);
  const [formFor, setFormFor] = useState<string | null>(null);
  // Voltando do WhatsApp (página restaurada do cache), limpa o efeito.
  useEffect(() => {
    const reset = () => setFire(null);
    window.addEventListener("pageshow", reset);
    return () => window.removeEventListener("pageshow", reset);
  }, []);
  if (visible.length === 0) return null;
  const onBannerClick = (e: ReactMouseEvent<HTMLAnchorElement>, id: string, href: string) => {
    if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button !== 0) return;
    const hasForm = !!PARTNER_FORMS[id];
    if (window.matchMedia?.("(prefers-reduced-motion: reduce)").matches) {
      if (hasForm) {
        e.preventDefault();
        setFormFor(id);
      }
      return;
    }
    e.preventDefault();
    if (fire) return;
    const rect = e.currentTarget.getBoundingClientRect();
    const x = e.clientX ? e.clientX - rect.left : rect.width / 2;
    const y = e.clientY ? e.clientY - rect.top : rect.height / 2;
    setFire({ id, x, y, n: Date.now() });
    window.setTimeout(() => {
      if (hasForm) {
        setFire(null);
        setFormFor(id);
        return;
      }
      window.location.href = href;
      window.setTimeout(() => setFire(null), 1200);
    }, PARTNER_FX_MS);
  };
  return (
    <section aria-label="Parcerias com a Dr. Giga" className="mt-14">
      <h2 className="sr-only">Parcerias com a Dr. Giga</h2>
      <style>{PARTNER_FX_CSS}</style>
      {formFor && (
        <PartnerForm formId={formFor} whatsappNumber={whatsappNumber} onClose={() => setFormFor(null)} />
      )}
      <div className="flex flex-col gap-4">
        {visible.map(({ banner, href }) => {
          const art = PARTNER_BANNER_ART[banner.id];
          const Main = art.main;
          const fx = fire && fire.id === banner.id ? fire : null;
          return (
            <a
              key={banner.id}
              href={href}
              {...whatsappLinkProps()}
              onClick={(e) => onBannerClick(e, banner.id, href)}
              data-fire={fx ? "" : undefined}
              aria-label={`${banner.title} — ${PARTNER_FORMS[banner.id] ? "preencher cadastro rápido" : "chamar a loja no WhatsApp"}`}
              className={`pfx-card group relative isolate block aspect-[1.25/1] overflow-hidden rounded-[20px] shadow-[0_20px_40px_-22px_rgba(0,0,0,0.55)] transition-transform duration-200 active:scale-[0.99] focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-[var(--accent)] focus-visible:ring-offset-2 sm:aspect-[2.4/1] lg:aspect-[3.1/1] ${
                art.light ? "bg-[#f5efe6] text-[#0b0b0b]" : "bg-[#0b0b0b] text-white"
              }`}
            >
              {/* marca d'água vazada */}
              <span
                aria-hidden
                style={{
                  fontStretch: "75%",
                  WebkitTextStroke: art.light
                    ? "1.5px rgba(0,0,0,0.06)"
                    : "1.5px rgba(255,255,255,0.09)",
                }}
                className="pointer-events-none absolute -bottom-[0.2em] -left-[0.04em] -z-10 select-none font-display text-[clamp(110px,34vw,220px)] font-black uppercase leading-none text-transparent"
              >
                {art.mark}
              </span>

              {/* efeito do toque: onda e faíscas saindo do dedo */}
              {fx && (
                <span key={fx.n} aria-hidden className="pointer-events-none absolute inset-0 z-[4] overflow-hidden">
                  <span
                    className="pfx-ripple"
                    style={{
                      left: fx.x,
                      top: fx.y,
                      background: art.light ? "rgba(217,4,41,0.3)" : "rgba(255,255,255,0.22)",
                    }}
                  />
                  <span className="pfx-sheen" />
                  {PARTNER_SPARKS.map(([dx, dy], i) => (
                    <span
                      key={i}
                      className="pfx-spark"
                      style={
                        {
                          left: fx.x,
                          top: fx.y,
                          background: i % 2 ? "#d90429" : art.light ? "#0b0b0b" : "#ffffff",
                          "--dx": `${dx}px`,
                          "--dy": `${dy}px`,
                        } as CSSProperties
                      }
                    />
                  ))}
                </span>
              )}

              {/* medalhão vermelho com o símbolo */}
              <span
                aria-hidden
                className={`pfx-med absolute right-[-24%] top-1/2 grid aspect-square h-[78%] -translate-y-1/2 place-items-center rounded-full sm:right-[-12%] sm:h-[108%] lg:right-[-6%] lg:h-[112%] ${
                  art.light
                    ? "bg-[var(--accent)]"
                    : "bg-[radial-gradient(circle_at_35%_30%,#ff2a4f,#d90429_45%,#7a0016_100%)] shadow-[0_0_80px_rgba(217,4,41,0.45)]"
                }`}
              >
                <span className="pfx-ring absolute inset-[9%] rounded-full border-2 border-dashed border-white/35" />
                <Main className="h-[44%] w-[44%] -translate-x-[24%] text-white transition-transform duration-500 group-hover:scale-105 sm:-translate-x-[14%] lg:translate-x-0" />
              </span>

              {/* ícones menores */}
              {art.chips.map((Icon, i) => (
                <span
                  key={i}
                  aria-hidden
                  style={{ animationDelay: `${i * 70}ms` }}
                  className={`pfx-chip absolute z-[2] grid aspect-square w-9 place-items-center rounded-[11px] shadow-[0_10px_24px_-10px_rgba(0,0,0,0.45)] sm:w-12 sm:rounded-[14px] lg:w-[52px] ${PARTNER_CHIP_POS[i]} ${
                    art.light
                      ? "bg-white text-[var(--accent)]"
                      : "border border-white/10 bg-[#161616] text-[#ff5c74]"
                  }`}
                >
                  <Icon strokeWidth={1.6} className="h-[52%] w-[52%]" />
                </span>
              ))}

              {/* texto */}
              <span className="relative z-[3] flex h-full w-[64%] flex-col justify-center pl-5 pr-2 sm:w-[56%] sm:pl-9 lg:w-[52%] lg:pl-14">
                {banner.eyebrow.trim() && (
                  <span
                    className={`flex items-center gap-2 font-display text-[10px] font-extrabold uppercase tracking-[0.22em] sm:text-[11px] ${
                      art.light ? "text-[var(--accent)]" : "text-[#ff5c74]"
                    }`}
                  >
                    <span aria-hidden className="h-[3px] w-5 rounded-full bg-current" />
                    {banner.eyebrow}
                  </span>
                )}
                <span
                  style={{ fontStretch: "75%" }}
                  className="mt-2.5 font-display text-[clamp(26px,7.2vw,46px)] font-black uppercase leading-[0.92] [text-wrap:balance] lg:text-[clamp(40px,3.6vw,56px)]"
                >
                  {banner.title}
                </span>
                {banner.buttonText.trim() && (
                  <span className="pfx-btn mt-4 inline-flex min-h-10 items-center gap-1.5 self-start whitespace-nowrap rounded-full bg-[#00a651] pl-3 pr-3.5 font-display text-[11px] font-extrabold uppercase tracking-wide text-white shadow-[0_8px_18px_-8px_rgba(0,166,81,0.9)] transition-colors group-hover:bg-[#00b85a] sm:min-h-11 sm:px-5 sm:text-[13px] lg:mt-5">
                    {PARTNER_FORMS[banner.id] ? <ClipboardCheck size={16} aria-hidden /> : <MessageCircle size={16} aria-hidden />}
                    {PARTNER_FORMS[banner.id] ? "Fazer cadastro rápido" : banner.buttonText}
                    <ArrowRight
                      size={14}
                      aria-hidden
                      className="pfx-arrow -mr-0.5 transition-transform group-hover:translate-x-0.5"
                    />
                  </span>
                )}
              </span>
            </a>
          );
        })}
      </div>
    </section>
  );
}

/* ------------------------------- Catálogo ------------------------------- */

type Tab = "geral" | MainCategoryKey;
type SubcategoryFilter = "todas" | Category;


/* ------------- Carrossel de categorias do topo (bolinhas) ------------- */

// Pedido do Fernando (15/12/2026), a partir de gravação de tela da
// Under Labz: categorias do topo em carrossel horizontal de ícones
// redondos — bolinha com a foto representativa da categoria dentro
// (a mesma já configurada no Gerenciar > Categorias; sem foto, o
// ícone da categoria), nome curto em maiúsculas embaixo, arrastando
// pro lado no celular com a próxima bolinha espiando na borda.
// Toque abre a categoria; a atual ganha anel vermelho e nome preto.
// Exceção (15/12/2026): a bolinha "Creatina" abre só a
// subcategoria Creatina, não Creatina e Aminoácidos inteira —
// os outros aminoácidos ficam no menu sanduíche e na busca.
// Sem quantidade de produtos e sem bolinha "Geral" (a home já é a
// vitrine geral — na home nenhuma bolinha fica marcada). A primeira
// bolinha é Ofertas, em vermelho (decisão de 15/12/2026): atalho
// pra página de descontos acima de 15%, não uma categoria. A gaveta
// lateral continua como está. No desktop entram setinhas, no mesmo
// padrão do carrossel dos 20 mais vendidos.
type CategoryTile = {
  key: Tab | "ofertas";
  label: string;
  shortLabel: string;
  count: number;
  image?: string;
  icon: LineIcon;
  iconClass: string;
  // Bolinha de Ofertas: círculo e nome em vermelho, como o
  // PROMOÇÕES do menu de referência — atalho, não categoria.
  highlight?: boolean;
  // Destino mais direto que a categoria inteira (bolinha
  // "Creatina" → só creatinas); sem isto, abre a categoria toda.
  subcategory?: Category;
};

function CategoryCarousel({
  tiles,
  selectedKey,
  onSelect,
}: {
  tiles: CategoryTile[];
  selectedKey: Tab | null;
  onSelect: (key: Tab | "ofertas", subcategory?: Category) => void;
}) {
  const trackRef = useRef<HTMLDivElement>(null);
  const [canPrev, setCanPrev] = useState(false);
  const [canNext, setCanNext] = useState(false);
  const [hasOverflow, setHasOverflow] = useState(false);
  const updateArrows = useCallback(() => {
    const el = trackRef.current;
    if (!el) return;
    setCanPrev(el.scrollLeft > 4);
    setCanNext(el.scrollLeft + el.clientWidth < el.scrollWidth - 4);
    setHasOverflow(el.scrollWidth > el.clientWidth + 4);
  }, []);
  useEffect(() => {
    updateArrows();
    window.addEventListener("resize", updateArrows);
    return () => window.removeEventListener("resize", updateArrows);
  }, [updateArrows, tiles.length]);
  // Potes "pulam" sozinhos quando o cartão entra na tela (ao
  // rolar a página ou arrastar o carrossel). Some ao sair, pra
  // animar de novo na volta. Quem pede menos movimento não vê.
  useEffect(() => {
    const el = trackRef.current;
    if (!el || typeof IntersectionObserver === "undefined") return;
    const cards = Array.from(el.querySelectorAll<HTMLElement>(".cat-card"));
    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          const card = entry.target as HTMLElement;
          if (entry.intersectionRatio >= 0.6) card.dataset.shown = "1";
          else if (entry.intersectionRatio === 0) card.dataset.shown = "0";
        }
      },
      { threshold: [0, 0.6] },
    );
    for (const card of cards) observer.observe(card);
    return () => observer.disconnect();
  }, [tiles.length]);
  // Categoria aberta por outro caminho (gaveta, banner, link
  // compartilhado): a bolinha dela entra na vista sozinha, sem
  // mexer na rolagem da página.
  useEffect(() => {
    const el = trackRef.current;
    if (!el || !selectedKey) return;
    const button = el.querySelector<HTMLElement>(
      `[data-category-key="${selectedKey}"]`,
    );
    if (!button) return;
    const left = button.offsetLeft - 16;
    const right = button.offsetLeft + button.offsetWidth + 16;
    if (left < el.scrollLeft || right > el.scrollLeft + el.clientWidth) {
      const reduceMotion = window.matchMedia(
        "(prefers-reduced-motion: reduce)",
      ).matches;
      el.scrollTo({ left, behavior: reduceMotion ? "auto" : "smooth" });
    }
  }, [selectedKey]);
  const scrollByPage = (direction: 1 | -1) => {
    const el = trackRef.current;
    if (!el) return;
    const reduceMotion = window.matchMedia(
      "(prefers-reduced-motion: reduce)",
    ).matches;
    el.scrollBy({
      left: direction * el.clientWidth * 0.85,
      behavior: reduceMotion ? "auto" : "smooth",
    });
  };
  const arrowClass =
    "flex h-11 w-11 items-center justify-center rounded-full border border-[var(--border)] bg-white text-[var(--text)] shadow-[0_1px_4px_rgba(0,0,0,0.08)] transition-opacity disabled:opacity-35";
  return (
    <section aria-label="Categorias do catálogo" className="mt-6">
      <div className="flex items-center justify-between gap-3">
        <h2 className="font-display text-lg font-extrabold">O que você procura?</h2>
        {/* Setinhas só quando não cabe tudo (no desktop largo as
            bolinhas se distribuem e as setas somem). */}
        <div
          className={`hidden shrink-0 gap-2 ${hasOverflow ? "sm:flex" : ""}`}
        >
          <button
            type="button"
            onClick={() => scrollByPage(-1)}
            disabled={!canPrev}
            aria-label="Ver categorias anteriores"
            className={arrowClass}
          >
            <ChevronLeft size={20} aria-hidden />
          </button>
          <button
            type="button"
            onClick={() => scrollByPage(1)}
            disabled={!canNext}
            aria-label="Ver próximas categorias"
            className={arrowClass}
          >
            <ChevronRight size={20} aria-hidden />
          </button>
        </div>
      </div>
      <div
        ref={trackRef}
        onScroll={updateArrows}
        role="group"
        aria-label="Categorias — arraste para o lado para ver mais"
        className="no-scrollbar relative -mx-4 mt-1 flex snap-x snap-proximity gap-2.5 overflow-x-auto scroll-px-4 px-4 pb-1"
      >
        {tiles.map((tile, index) => {
          const Icon = tile.icon;
          const isSelected = selectedKey === tile.key;
          // Cartões coloridos: cada categoria ganha um tom suave e o
          // pote sai por cima do cartão. Ofertas fica vermelho cheio.
          const tint = CATEGORY_CARD_TINTS[index % CATEGORY_CARD_TINTS.length];
          return (
            <button
              key={tile.key}
              type="button"
              data-category-key={tile.key}
              onClick={() => onSelect(tile.key, tile.subcategory)}
              aria-pressed={isSelected}
              aria-label={
                tile.highlight
                  ? tile.label
                  : `Categoria ${tile.label}${tile.count > 0 ? "" : ", em breve"}`
              }
              className="cat-card group w-[90px] shrink-0 snap-start pt-5 transition-transform active:scale-95 sm:w-[118px] lg:min-w-0 lg:max-w-[132px] lg:flex-1"
            >
              <span
                className={`cat-box relative block h-[104px] rounded-[22px] sm:h-[128px] transition-transform duration-200 ease-out group-hover:-translate-y-1.5 group-active:-translate-y-1.5 motion-reduce:transition-none ${
                  tile.highlight ? "bg-[var(--accent)]" : ""
                } ${
                  isSelected
                    ? "ring-[3px] ring-[var(--text)]"
                    : ""
                }`}
                style={tile.highlight ? undefined : { backgroundColor: tint }}
              >
                {tile.image ? (
                  <img
                    src={tile.image}
                    alt=""
                    className="cat-pot absolute -top-4 left-1/2 h-[82px] w-[82px] -translate-x-1/2 object-contain object-bottom sm:h-[100px] sm:w-[100px]"
                  />
                ) : (
                  <span
                    className={`cat-pot absolute inset-x-0 top-3 flex justify-center sm:top-4 ${
                      tile.highlight ? "text-white" : "text-[var(--text)]"
                    }`}
                  >
                    <Icon size={44} aria-hidden />
                  </span>
                )}
                <span
                  className={`absolute inset-x-1 bottom-2 flex min-h-[26px] items-end justify-center text-center font-display text-[11px] font-black uppercase leading-[1.1] tracking-wide sm:bottom-2.5 sm:text-xs ${
                    tile.highlight ? "text-white" : "text-[var(--text)]"
                  }`}
                >
                  {tile.shortLabel}
                </span>
              </span>
            </button>
          );
        })}
      </div>
    </section>
  );
}

// Tons suaves dos cartões de categoria (em ordem, repetindo).
const CATEGORY_CARD_TINTS = [
  "#e6f4f3",
  "#fdebe4",
  "#eeeeee",
  "#fff1d6",
  "#eaf3e4",
  "#ecebfb",
  "#fde7ea",
  "#f6ecdf",
];

// Tipos extras do produto (além do principal), vindos do dados.json
// por SKU: o produto aparece nos dois filtros.
function extraCategoriesOf(p: Product): string[] {
  return (p as Product & { extraCategories?: string[] }).extraCategories ?? [];
}

type CategorySort = "padrao" | "menor-preco" | "maior-preco" | "desconto" | "az";

// Ordena a lista da categoria; esgotado sempre por último.
function sortCategoryProducts(list: Product[], mode: CategorySort): Product[] {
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

function CatalogView({
  products,
  settings,
  search,
  searchOutcome,
  onSearchChange,
  onClearSearch,
  productPage,
  productNotFound,
  onOpenProduct,
  onBackFromProduct,
  cart,
  favorites,
  onToggleFavorite,
  onAdd,
  onOpenCart,
  onManage,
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
  productNotFound: boolean;
  onOpenProduct: (product: Product) => void;
  onBackFromProduct: () => void;
  cart: CartLine[];
  favorites: ReadonlySet<number>;
  onToggleFavorite: (product: Product) => void;
  onAdd: (product: Product, flavor: string, qty: number) => void;
  onOpenCart: () => void;
  onManage: () => void;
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
  const [subcategory, setSubcategory] = useState<SubcategoryFilter>(
    initialCategory?.subcategory ?? "todas",
  );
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
    onNavStateChange({ tab, subcategory, goalKey });
  }, [tab, subcategory, goalKey, onNavStateChange]);

  // Barra de endereço acompanha a categoria aberta (Fernando, 24/12:
  // ao compartilhar pela barra do navegador ia só a página inicial).
  // Troca o endereço sem criar entrada nova no histórico, pra o voltar
  // continuar igual. Produto e seção têm rota própria e mandam no
  // endereço; busca e objetivo não têm, ficam no endereço do início.
  // Endereço com # que não é rota da vitrine (link de lista, retorno de
  // pagamento) fica como veio: quem lê esse # o tira depois.
  useEffect(() => {
    if (productPage || productNotFound || sectionPage) return;
    const h = window.location.hash;
    if (h && !/^#(inicio$|categoria-)/.test(h)) return;
    const key =
      !searching && !currentGoal && tab !== "geral"
        ? subcategory !== "todas"
          ? subcategory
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
  }, [tab, subcategory, goalKey, searching, productPage, productNotFound, sectionPage]);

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
      if (
        subcategory !== "todas" &&
        p.category !== subcategory &&
        !extraCategoriesOf(p).includes(subcategory)
      )
        return false;
      return true;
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
      list = lfApply(list, { brands: brandFilter, price: priceFilter, stockOnly, sort: sortMode }, settings);
    return sortMode === "padrao" || searching || tab === "geral"
      ? list
      : sortCategoryProducts(list, sortMode);
  }, [visibleUnsorted, sortMode, searching, tab, filtersOn, brandFilter, priceFilter, stockOnly, settings]);
  const lfState: LfState = { brands: brandFilter, price: priceFilter, stockOnly, sort: sortMode };
  const lfSet = (patch: Partial<LfState>) => {
    if (patch.brands) setBrandFilter(patch.brands);
    if (patch.price !== undefined) setPriceFilter(patch.price);
    if (patch.stockOnly !== undefined) setStockOnly(patch.stockOnly);
    if (patch.sort) setSortMode(patch.sort);
  };
  const showFilterBar = filtersOn && visibleUnsorted.length > 3;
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
      counts.set(p.category, (counts.get(p.category) ?? 0) + 1);
      for (const extra of extraCategoriesOf(p)) {
        if (extra !== p.category) counts.set(extra, (counts.get(extra) ?? 0) + 1);
      }
    }
    return counts;
  }, [active, currentMain]);

  const subcategoryLabel =
    subcategory === "todas"
      ? null
      : (currentMain?.subcategories.find((s) => s.key === subcategory)?.label ?? null);
  const sectionTitle = searching
    ? `Resultados para “${search.trim()}”`
    : currentGoal
      ? currentGoal.label
      : tab === "geral"
        ? "Catálogo"
        : (subcategoryLabel ?? currentMain?.label ?? "Catálogo");
  const sectionHint = searching
    ? searchOutcome?.approximate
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
  const restProducts = isHome
    ? visible.filter((p) => !p.bestSeller && !p.newLaunch).slice(0, MID_BANNER_AFTER + 4)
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
                  (sub) => !settings.hiddenCategories.includes(sub.key),
                ),
              ] satisfies { key: SubcategoryFilter; label: string }[]
            ).map((s) => {
              const isSelected = subcategory === s.key;
              return (
                <button
                  key={s.key}
                  type="button"
                  onClick={() => setSubcategory(s.key)}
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
                  } ${(subcategoryCounts.get(s.key) ?? 0) > 0 ? "" : "pr-3.5"}`}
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
          {showFilterBar && <FilterBar f={lfState} set={lfSet} onOpen={() => setFilterOpen(true)} />}
        </div>
      )}
      {filterOpen && showFilterBar && (
        <FilterSheet base={visibleUnsorted} f={lfState} set={lfSet} settings={settings} onClose={() => setFilterOpen(false)} />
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
            <FilterBar f={lfState} set={lfSet} onOpen={() => setFilterOpen(true)} />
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
          <button
            type="button"
            onClick={onManage}
            className="mt-4 min-h-12 rounded-full bg-[var(--accent)] px-6 font-bold text-white"
          >
            Cadastrar produtos
          </button>
        </div>
      )}

      {filtersOn && visibleUnsorted.length > 0 && visible.length === 0 && (
        <div className="lf-empty">
          <SlidersHorizontal size={34} className="mx-auto text-[var(--dim)]" aria-hidden />
          <b>Nenhum produto com esses filtros</b>
          <p>Tire um filtro ou limpe tudo pra ver os {visibleUnsorted.length} produtos.</p>
          <button type="button" onClick={() => lfSet({ brands: [], price: "", stockOnly: false })}>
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
              {tab === "proteinas" && subcategory !== "proteinas-zero-lactose" && (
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

      {isHome && <BannerClube />}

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

// "Pra você" na home (ideias 4 e 5, 17/12/2026): só aparece pra quem
// já usou o site neste aparelho. Vistos recentemente, Comprar de novo
// (último pedido) e, 2 dias depois do pedido, convite pra avaliar.
function ForYouSection({
  products,
  settings,
  cart,
  favorites,
  onToggleFavorite,
  onOpenProduct,
  onAdd,
}: {
  products: Product[];
  settings: Settings;
  cart: CartLine[];
  favorites: ReadonlySet<number>;
  onToggleFavorite: (product: Product) => void;
  onOpenProduct: (product: Product) => void;
  onAdd: (product: Product, flavor: string, qty: number) => void;
}) {
  const [viewedIds] = useState<number[]>(() => readViewedProducts());
  const [orders] = useState<DeviceOrder[]>(() => readDeviceOrders());
  const [added, setAdded] = useState<ReadonlySet<string>>(new Set());
  const byId = (id: number) => products.find((p) => p.id === id) ?? null;
  const viewed = viewedIds
    .map(byId)
    .filter((p): p is Product => p !== null && !isOutOfStock(p))
    .slice(0, 10);
  const last = orders[0] ?? null;
  const again = (last?.items ?? [])
    .map((it) => ({ it, p: byId(it.productId) }))
    .filter((x): x is { it: DeviceOrder["items"][number]; p: Product } => {
      if (!x.p || isOutOfStock(x.p)) return false;
      const st = flavorStock(x.p, x.it.flavor);
      return st === null || st > 0;
    });
  const reviewable =
    last && Date.now() - new Date(last.at).getTime() > 2 * 24 * 3600 * 1000
      ? (last.items.map((it) => byId(it.productId)).filter(Boolean) as Product[])
      : [];
  if (viewed.length < 2 && again.length === 0 && reviewable.length === 0) return null;
  const openReview = (p: Product) => {
    onOpenProduct(p);
    window.setTimeout(() => {
      document
        .querySelector('section[aria-label="Avaliações de clientes"]')
        ?.scrollIntoView({ behavior: "smooth", block: "start" });
    }, 450);
  };
  return (
    <section aria-label="Pra você" className="mt-12 sm:mt-16">
      {reviewable.length > 0 && (
        <div className="mb-8 rounded-3xl bg-black p-4 text-white sm:p-5">
          <p className="flex items-center gap-2 font-display text-[18px] font-black uppercase">
            <Star size={19} className="fill-[#ffe14d] text-[#ffe14d]" aria-hidden /> Como foi seu pedido?
          </p>
          <p className="mt-1 text-[13px] text-white/75">
            Sua avaliação ajuda outros clientes a escolher. Leva 10 segundos.
          </p>
          <div className="mt-3 flex flex-wrap gap-2">
            {reviewable.slice(0, 4).map((p) => (
              <button
                key={p.id}
                type="button"
                onClick={() => openReview(p)}
                className="inline-flex min-h-10 max-w-full items-center gap-2 rounded-full bg-white px-3 text-left text-[13px] font-bold text-black"
              >
                <Star size={14} className="shrink-0 fill-[#f5b301] text-[#f5b301]" aria-hidden />
                <span className="line-clamp-1">Avaliar {p.name}</span>
              </button>
            ))}
          </div>
        </div>
      )}
      {again.length > 0 && (
        <div className="mb-8">
          <h2 className="font-display text-[22px] font-black leading-tight tracking-tight">
            Comprar de novo
          </h2>
          <p className="text-[13px] text-[var(--dim)]">Do seu último pedido · preço e estoque de hoje</p>
          <div className="no-scrollbar -mx-4 mt-3 flex gap-2.5 overflow-x-auto px-4 pb-1">
            {again.map(({ it, p }) => {
              const k = `${p.id}|${it.flavor}`;
              const img = productImage(p);
              const v = effectivePrice(p, it.flavor);
              const done = added.has(k);
              return (
                <div key={k} className="flex w-[260px] shrink-0 items-center gap-3 rounded-2xl border border-[var(--border)] bg-white p-2.5">
                  <button type="button" onClick={() => onOpenProduct(p)} className="flex h-14 w-14 shrink-0 items-center justify-center overflow-hidden rounded-xl bg-white" aria-label={`Ver ${p.name}`}>
                    {img ? <img src={img} alt="" className="h-full w-full object-contain" /> : <Package size={20} aria-hidden />}
                  </button>
                  <span className="min-w-0 flex-1">
                    <span className="line-clamp-2 text-[12.5px] font-bold leading-tight">{p.name}</span>
                    <span className="block text-[12px] text-[var(--dim)]">
                      {it.flavor ? `${it.flavor} · ` : ""}
                      {brl(v - pixDiscountFor(v, settings))} no Pix
                    </span>
                  </span>
                  <button
                    type="button"
                    disabled={done}
                    onClick={() => {
                      onAdd(p, it.flavor, 1);
                      setAdded((prev) => new Set(prev).add(k));
                    }}
                    aria-label={`Adicionar de novo ${p.name}`}
                    className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-full text-white ${done ? "bg-[#0b7a3e]" : "bg-[var(--button)]"}`}
                  >
                    {done ? <Check size={18} strokeWidth={3} aria-hidden /> : <Plus size={19} strokeWidth={3} aria-hidden />}
                  </button>
                </div>
              );
            })}
          </div>
        </div>
      )}
      {viewed.length >= 2 && (
        <div>
          <h2 className="font-display text-[22px] font-black leading-tight tracking-tight">
            Vistos recentemente
          </h2>
          <div className="no-scrollbar -mx-4 mt-3 flex gap-3 overflow-x-auto px-4 pb-1">
            {viewed.map((p) => (
              <div key={p.id} className="w-[46%] shrink-0 sm:w-[30%] lg:w-[23%]">
                <ProductCard
                  product={p}
                  settings={settings}
                  inCartQty={cart.filter((l) => l.productId === p.id).reduce((s, l) => s + l.qty, 0)}
                  favorite={favorites.has(p.id)}
                  onToggleFavorite={() => onToggleFavorite(p)}
                  onOpen={() => onOpenProduct(p)}
                />
              </div>
            ))}
          </div>
        </div>
      )}
    </section>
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

// Estrelas de avaliação: preenchidas até a nota (arredondada),
// vazias no resto. Só aparece com avaliação aprovada de verdade.
function Stars({ rating, size = 15 }: { rating: number; size?: number }) {
  return (
    <span
      className="inline-flex items-center gap-0.5"
      role="img"
      aria-label={`${rating.toLocaleString("pt-BR", { minimumFractionDigits: 1 })} de 5 estrelas`}
    >
      {[1, 2, 3, 4, 5].map((star) => (
        <Star
          key={star}
          size={size}
          aria-hidden
          className={
            star <= Math.round(rating)
              ? "fill-[#f5a623] text-[#f5a623]"
              : "text-[#d8d2c9]"
          }
        />
      ))}
    </span>
  );
}

// Avaliações na página do produto (15/12/2026): nasce vazia, sem
// nenhuma avaliação inventada — "seja o primeiro a avaliar". O
// cliente envia nome + estrelas + comentário sem login; a avaliação
// fica pendente e só aparece depois que o Fernando aprova no
// Gerenciar > Avaliações. Média/contagem contam só as aprovadas.
function ProductReviews({ product }: { product: Product }) {
  const queryClient = useQueryClient();
  const reviews = useQuery({
    queryKey: ["reviews", product.id],
    queryFn: () => api.listProductReviews({ productId: product.id }),
  });
  const [name, setName] = useState("");
  const [rating, setRating] = useState(0);
  const [comment, setComment] = useState("");
  const [error, setError] = useState("");
  const [sent, setSent] = useState(false);
  const submit = useMutation({
    mutationFn: async () =>
      await api.submitReview({
        productId: product.id,
        customerName: name.trim(),
        rating,
        comment: comment.trim(),
      }),
    onSuccess: () => {
      setSent(true);
      setError("");
      queryClient.invalidateQueries({ queryKey: ["reviews", product.id] });
    },
    onError: (err) =>
      setError(
        err instanceof Error && err.message
          ? err.message
          : "Não deu pra enviar agora. Tente de novo.",
      ),
  });
  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    if (!name.trim()) {
      setError("Me diz seu nome pra assinar a avaliação.");
      return;
    }
    if (rating < 1) {
      setError("Toque nas estrelas pra dar sua nota.");
      return;
    }
    setError("");
    submit.mutate();
  };
  const data = reviews.data;
  const inputCls =
    "mt-1.5 min-h-[52px] w-full rounded-2xl border-2 border-[var(--border)] px-4 py-3 text-base outline-none focus:border-black";

  return (
    <section aria-label="Avaliações de clientes" className="mt-12 max-w-3xl">
      <h2 className="font-display text-lg font-extrabold uppercase">
        Avaliações de clientes
      </h2>
      {reviews.isPending && (
        <p className="mt-2 text-sm text-[var(--dim)]">Carregando avaliações…</p>
      )}
      {data && data.count > 0 && data.average !== null ? (
        <>
          <p className="mt-2 flex flex-wrap items-center gap-2">
            <Stars rating={data.average} size={18} />
            <strong className="font-display text-lg font-black">
              {data.average.toLocaleString("pt-BR", { minimumFractionDigits: 1 })}
            </strong>
            <span className="text-sm text-[var(--dim)]">
              ({data.count} {data.count === 1 ? "avaliação" : "avaliações"})
            </span>
          </p>
          <ul className="mt-4 flex flex-col divide-y divide-[var(--border)] border-y border-[var(--border)]">
            {data.reviews.map((review) => (
              <li key={review.id} className="py-3.5">
                <p className="flex flex-wrap items-center gap-2">
                  <Stars rating={review.rating} />
                  <strong className="text-sm">{review.customerName}</strong>
                  <span className="text-xs text-[var(--dim)]">
                    {new Date(review.createdAt).toLocaleDateString("pt-BR")}
                  </span>
                </p>
                {review.comment && (
                  <p className="mt-1.5 text-[15px] leading-relaxed">{review.comment}</p>
                )}
              </li>
            ))}
          </ul>
        </>
      ) : data ? (
        <p className="mt-2 rounded-2xl bg-[var(--space-surface-alt)] px-4 py-3.5 text-sm font-medium">
          Ainda sem avaliações por aqui — seja o primeiro a avaliar este produto.
        </p>
      ) : null}

      {sent ? (
        <p
          role="status"
          className="mt-5 flex items-center gap-2 rounded-2xl bg-[#e3f4ea] px-4 py-3.5 text-sm font-bold text-[#0b7a3e]"
        >
          <Check size={17} strokeWidth={3} aria-hidden />
          Avaliação pronta, obrigado! Toque no botão abaixo pra mandar pra loja no WhatsApp. Ela aparece aqui depois que a loja conferir.
        </p>
      ) : null}
      {sent ? (submit.data?.url ? (
        <a
          href={submit.data.url}
          {...whatsappLinkProps()}
          className="mt-3 inline-flex min-h-12 items-center gap-2 rounded-full bg-[#1fa855] px-6 font-display text-sm font-extrabold uppercase text-white"
        >
          <MessageCircle size={18} aria-hidden /> Enviar avaliação no WhatsApp
        </a>
      ) : null) : (
        <form onSubmit={handleSubmit} className="mt-6 rounded-3xl border border-[var(--border)] p-4 sm:p-5">
          <h3 className="font-display text-base font-extrabold uppercase">
            Avaliar este produto
          </h3>
          <div className="mt-3">
            <span className="text-sm font-semibold" id={`review-stars-${product.id}`}>
              Sua nota
            </span>
            <div
              className="mt-1 flex items-center gap-1"
              role="radiogroup"
              aria-labelledby={`review-stars-${product.id}`}
            >
              {[1, 2, 3, 4, 5].map((star) => (
                <button
                  key={star}
                  type="button"
                  role="radio"
                  aria-checked={rating === star}
                  aria-label={`${star} ${star === 1 ? "estrela" : "estrelas"}`}
                  onClick={() => setRating(star)}
                  className="flex h-11 w-11 items-center justify-center rounded-full active:scale-90"
                >
                  <Star
                    size={28}
                    aria-hidden
                    className={
                      star <= rating ? "fill-[#f5a623] text-[#f5a623]" : "text-[#d8d2c9]"
                    }
                  />
                </button>
              ))}
              {rating > 0 && (
                <span className="ml-1 text-sm font-bold">{rating} de 5</span>
              )}
            </div>
          </div>
          <div className="mt-3">
            <label htmlFor={`review-name-${product.id}`} className="text-sm font-semibold">
              Seu nome
            </label>
            <input
              {...FIELDS.submitReview.customerName}
              id={`review-name-${product.id}`}
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Ex.: Maria S."
              autoComplete="name"
              className={inputCls}
            />
          </div>
          <div className="mt-3">
            <label htmlFor={`review-comment-${product.id}`} className="text-sm font-semibold">
              Comentário <span className="font-medium text-[var(--dim)]">(opcional)</span>
            </label>
            <textarea
              {...FIELDS.submitReview.comment}
              id={`review-comment-${product.id}`}
              value={comment}
              onChange={(e) => setComment(e.target.value)}
              placeholder="Conta como foi sua experiência com o produto…"
              rows={3}
              className={`${inputCls} min-h-[88px] resize-y`}
            />
          </div>
          {error && (
            <p role="alert" className="mt-3 text-sm font-bold text-[var(--accent)]">
              {error}
            </p>
          )}
          <button
            type="submit"
            disabled={submit.isPending}
            className="mt-4 flex min-h-[52px] w-full items-center justify-center gap-2 rounded-full bg-black font-display text-sm font-extrabold uppercase text-white active:scale-[0.99] disabled:opacity-60"
          >
            {submit.isPending ? "Enviando…" : "Enviar avaliação"}
          </button>
          <p className="mt-2 text-center text-xs text-[var(--dim)]">
            A avaliação aparece depois que a loja conferir.
          </p>
        </form>
      )}
    </section>
  );
}

function ProductCard({
  product,
  settings,
  inCartQty,
  favorite,
  onToggleFavorite,
  onOpen,
  partnerNote = false,
  showLaunchTag = true,
}: {
  product: Product;
  settings: Settings;
  inCartQty: number;
  showLaunchTag?: boolean;
  // Coração de favorito (só nos cards de Lançamentos, como na
  // referência): sem onToggleFavorite, o card fica como sempre foi.
  favorite?: boolean;
  onToggleFavorite?: () => void;
  onOpen: () => void;
  // Página do parceiro: avisa no cartão quando o produto da linha não entra no cupom.
  partnerNote?: boolean;
}) {
  const price = visitPrice(product);
  const partnerPct = partnerPctFor(product);
  const hasPromo = product.promoPriceCents !== null && product.promoPriceCents < product.priceCents;
  const image = productImage(product);
  const flavors = flavorOptions(product);
  const outOfStock = isOutOfStock(product);

  return (
    <article className="flex flex-col overflow-hidden rounded-3xl border border-[var(--border)] bg-white shadow-[0_1px_2px_rgba(0,0,0,0.04)]">
      <div className="relative aspect-square w-full bg-white">
        <button
          type="button"
          onClick={onOpen}
          aria-label={`Ver ${product.name}`}
          className="block h-full w-full text-left"
        >
          {image ? (
            <img
              src={image}
              alt={product.name}
              loading="lazy"
              decoding="async"
              className={`h-full w-full object-contain p-3 ${outOfStock ? "opacity-50 grayscale" : ""}`}
            />
          ) : (
            <span className="flex h-full w-full items-center justify-center bg-[var(--space-surface-alt)]">
              <Package size={44} className="text-[var(--dim)]" aria-hidden />
            </span>
          )}
        </button>
        {partnerPct > 0 ? (
          <span className="absolute left-2.5 top-2.5 rounded-md bg-[var(--accent)] px-2 py-0.5 font-display text-[13px] font-black leading-tight text-white">
            -{String(partnerPct).replace(".", ",")}%
          </span>
        ) : (
          <ProductBadges product={product} discountOnly showLaunchTag={showLaunchTag} settings={settings} />
        )}
        <CleanFormulaSeal product={product} />
        {onToggleFavorite && (
          <button
            type="button"
            onClick={onToggleFavorite}
            aria-pressed={!!favorite}
            aria-label={
              favorite
                ? `Desfavoritar ${product.name}`
                : `Favoritar ${product.name}`
            }
            className="absolute right-1.5 top-1.5 flex h-11 w-11 items-center justify-center rounded-full bg-white/90 shadow-[0_2px_8px_rgba(0,0,0,0.14)] active:scale-90"
          >
            <Heart
              size={20}
              aria-hidden
              className={favorite ? "fill-[var(--accent)] text-[var(--accent)]" : "text-[#6b6660]"}
            />
          </button>
        )}
        {inCartQty > 0 && (
          <span
            className={`absolute right-2.5 flex h-7 min-w-7 items-center justify-center rounded-full bg-[#128c4b] px-1.5 text-[13px] font-black text-white ${
              onToggleFavorite ? "top-[52px]" : "top-2.5"
            }`}
          >
            {inCartQty}
          </span>
        )}
      </div>

      <div className="flex flex-1 flex-col px-3.5 pb-3.5 pt-1">
        <button type="button" onClick={onOpen} className="text-left" aria-label={`Ver ${product.name}`}>
          <h2 className="line-clamp-4 min-h-[70px] text-sm font-bold leading-[1.25]">
            {product.name}
          </h2>
        </button>
        {product.brand && (
          <p className="mt-0.5 text-[12px] font-bold uppercase tracking-wide text-[var(--dim)]">
            {product.brand}
          </p>
        )}
        {product.reviewCount > 0 && product.reviewAverage !== null && (
          <p className="mt-1 flex items-center gap-1.5">
            <Stars rating={product.reviewAverage} size={13} />
            <span className="text-[12px] font-bold">
              {product.reviewAverage.toLocaleString("pt-BR", { minimumFractionDigits: 1 })}
            </span>
            <span className="text-[12px] font-medium text-[var(--dim)]">
              ({product.reviewCount})
            </span>
          </p>
        )}
        {flavors.length > 1 && (
          <p className="mt-0.5 text-[12px] font-medium text-[var(--dim)]">
            {flavors.length} sabores pra escolher
          </p>
        )}
        {flavors.length === 1 && (
          <p className="mt-0.5 text-[12px] font-medium text-[var(--dim)]">Sabor {flavors[0]}</p>
        )}
        <div className="mt-auto pt-2">
          {(hasPromo || partnerPct > 0) && (
            <span className="block text-[13px] text-[var(--dim)] line-through">
              {brl(product.priceCents)}
            </span>
          )}
          {/* Mesma hierarquia da página do produto: Pix em destaque, preço
              cheio parcelado menor embaixo, selo de desconto no topo
              da foto. */}
          {(() => {
            const pixDiscount = outOfStock ? 0 : pixDiscountFor(price, settings);
            const installment = outOfStock ? null : installmentFor(price, settings);
            if (pixDiscount > 0) {
              return (
                <>
                  <span className="flex flex-wrap items-baseline gap-x-1.5">
                    <span className="font-display text-[21px] font-black leading-none text-[#128c4b]">
                      {brl(price - pixDiscount)}
                    </span>
                    <span className="text-[12px] font-bold text-[#128c4b]">
                      {partnerPct > 0 ? "no Pix com o cupom" : `no Pix (-${settings.paymentConditions.pixDiscountPercent}%)`}
                    </span>
                  </span>
                  <span className="mt-1 block text-[12px] font-medium leading-snug text-[var(--dim)]">
                    ou{" "}
                    <span className="text-[13.5px] font-bold text-[#3d3833]">
                      {brl(price)}
                    </span>{" "}
                    {installment
                      ? `em até ${installment.count}x de ${brl(installment.valueCents)} sem juros`
                      : "sem o desconto à vista"}
                  </span>
                </>
              );
            }
            return (
              <>
                <span
                  className={`block font-display text-[21px] font-black leading-none ${
                    hasPromo ? "text-[var(--accent)]" : ""
                  }`}
                >
                  {brl(price)}
                </span>
                {installment && (
                  <span className="mt-1 block text-[12px] font-medium leading-snug text-[var(--dim)]">
                    ou {installment.count}x de {brl(installment.valueCents)} sem juros
                  </span>
                )}
              </>
            );
          })()}
          {partnerNote && !partnerPct && PARTNER_ON && (
            <p className="mt-1 text-[12px] font-medium text-[var(--dim)]">Não entra no cupom</p>
          )}
          {!outOfStock && product.stock !== null && product.stock > 0 && product.stock <= 5 && (
            <p className="mt-1 text-[12px] font-bold text-[var(--accent)]">
              {product.stock === 1 ? "Última unidade" : `Últimas ${product.stock} unidades`}
            </p>
          )}
          {(() => {
            // Selinho do "Leve mais, pague menos" (Fernando 18/12, no
            // lugar de banner na home): só nos produtos selecionados.
            const tiers = outOfStock ? [] : qtyTiersFor(product);
            if (tiers.length === 0) return null;
            const top = tiers[tiers.length - 1]!;
            return (
              <span className="mt-1.5 inline-flex items-center gap-1 whitespace-nowrap rounded-full bg-[#fff6d6] px-2 py-0.5 text-[11.5px] font-extrabold leading-tight text-[#5c4300]">
                <TicketPercent size={13} className="shrink-0 text-[#d90429]" aria-hidden />
                Leve {tiers[0]!.min}+ · até -{top.pct}%
              </span>
            );
          })()}
          <button
            type="button"
            onClick={onOpen}
            aria-label={
              outOfStock
                ? `Ver ${product.name} (esgotado)`
                : `Comprar ${product.name}`
            }
            className={`mt-2.5 flex min-h-12 w-full items-center justify-center gap-1.5 rounded-xl font-display text-[15px] font-extrabold uppercase tracking-wide text-white active:brightness-90 ${
              outOfStock ? "bg-[#6b6660]" : "bg-[var(--button)]"
            }`}
          >
            {outOfStock ? (
              "Esgotado"
            ) : (
              <>
                <ShoppingCart size={18} strokeWidth={2.5} aria-hidden />
                Comprar
              </>
            )}
          </button>
        </div>
      </div>
    </article>
  );
}

// Fechar fácil, padrão de app moderno, pra todas as janelinhas:
// botão "Fechar" grande e contrastante fixo no topo, tocar fora (no
// fundo escurecido) fecha, arrastar a janelinha pra baixo pelo topo
// fecha, e Esc fecha no teclado. Fechar nunca apaga o pedido: o
// carrinho mora fora da janelinha.
function useSheetDismiss(onClose: () => void) {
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

function SheetShell({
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
          className={`drawer-in flex h-[100dvh] w-[calc(100%-40px)] flex-col rounded-l-[20px] bg-white pb-safe shadow-[-12px_0_32px_rgba(0,0,0,0.25)] transition-[max-width] duration-300 sm:w-full sm:max-w-[480px] sm:rounded-l-[24px] ${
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

// Seletor de quantidade compacto, padrão e-commerce (Max Titanium):
// caixinha retangular com borda fina, − e + neutros nas pontas e o
// número no meio, separadores finos entre as três partes. Na página
// do produto fica ao lado do botão COMPRAR (mesma altura dele e um
// tiquinho mais comprida, pra equilibrar a linha — o COMPRAR, que
// ocupa o resto, fica um tiquinho menos largo); no carrinho, uma
// versão um pouco mais baixa e mais estreita. Os alvos de toque têm
// 40–44px de largura e a altura toda da caixinha, fáceis de acertar.
function QuantityStepper({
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

// Página própria do produto (padrão Max Titanium/Growth, pedido do
// Fernando): tela cheia no lugar da vitrine, com voltar, endereço
// próprio pra compartilhar e uma decisão de cada vez — carrossel de
// fotos deslizável com pontinhos (galeria completa + fotos das
// variações; tocar num sabor desliza até a foto dele), preço do Pix
// em destaque, "Sabor: X"
// acima dos botões, quantidade visível, botão verde COMPRAR com
// total ao vivo e descrição completa. Sabor esgotado aparece
// esmaecido como indisponível (sem X nem riscado) e impossível de
// selecionar; produto todo esgotado ganha o destaque "Produto
// esgotado!". Adicionar ao pedido
// não sai da página: confirma no botão e a barra do pedido fixa
// aparece/atualiza embaixo, como nos sites grandes.
function ProductPage({
  product,
  settings,
  onBack,
  onAdd,
  onOpenCart,
  products = [],
  onAddProduct,
}: {
  product: Product;
  settings: Settings;
  onBack: () => void;
  onAdd: (flavor: string, qty: number) => void;
  onOpenCart: () => void;
  products?: Product[];
  onAddProduct?: (product: Product, flavor: string, qty: number) => void;
}) {
  const options = flavorOptions(product);
  const [arrivedFlavor] = useState(() => takePreselect(product.id));
  const [selectedFlavor, setSelectedFlavor] = useState(
    arrivedFlavor && options.includes(arrivedFlavor)
      ? arrivedFlavor
      : options.length === 1 ? (options[0] ?? "") : "",
  );
  // "Chegou!" (prévia 19/12/2026): aviso de sabor esgotado salvo no aparelho.
  const [, setWatchTick] = useState(0);
  useEffect(() => onWatchesChange(() => setWatchTick((t) => t + 1)), []);
  const [watchNote, setWatchNote] = useState("");
  const [qty, setQty] = useState(1);
  const [showPayInfo, setShowPayInfo] = useState(false);
  const [hint, setHint] = useState("");
  const [added, setAdded] = useState(false);
  const [shareFeedback, setShareFeedback] = useState("");
  // Carrossel de fotos deslizável (pedido do Fernando, 15/12/2026, no
  // lugar das miniaturas): galeria completa do produto + fotos das
  // variações, sem repetir. Foto grande ocupando a largura, arrastar
  // pro lado no celular e pontinhos indicadores embaixo (tocáveis).
  // Tocar num sabor desliza até a foto daquela variação; sabor sem
  // foto própria volta pra foto do pai (a primeira). Produto com uma
  // foto só mostra a foto única, sem pontinhos.
  const photos = (() => {
    const urls = [...productGallery(product)];
    const main = productImage(product);
    if (main && !urls.includes(main)) urls.unshift(main);
    for (const variant of product.variants) {
      if (variant.imageUrl && !urls.includes(variant.imageUrl)) {
        urls.push(variant.imageUrl);
      }
    }
    return urls;
  })();
  const initialPhotoIndex = (() => {
    if (options.length !== 1) return 0;
    const url = variantOf(product, options[0] ?? "")?.imageUrl;
    const index = url ? photos.indexOf(url) : -1;
    return index >= 0 ? index : 0;
  })();
  const [photoIndex, setPhotoIndex] = useState(initialPhotoIndex);
  const carouselRef = useRef<HTMLDivElement | null>(null);
  const scrollToPhoto = (index: number, smooth = true) => {
    const el = carouselRef.current;
    if (!el) return;
    const reduceMotion = window.matchMedia(
      "(prefers-reduced-motion: reduce)",
    ).matches;
    el.scrollTo({
      left: index * el.clientWidth,
      behavior: smooth && !reduceMotion ? "smooth" : "auto",
    });
  };
  const goToPhoto = (index: number) => {
    setPhotoIndex(index);
    scrollToPhoto(index);
  };
  // Abre já na foto inicial (sabor único com foto própria), sem deslize.
  useEffect(() => {
    if (initialPhotoIndex > 0) scrollToPhoto(initialPhotoIndex, false);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [product.id]);

  // Página nova abre no topo, como nos sites normais — mesmo vindo
  // de uma vitrine bem rolada (a posição dela fica guardada no App
  // pra volta).
  useEffect(() => {
    const scroller =
      document.querySelector<HTMLElement>("[data-generated-space-root]") ??
      document.scrollingElement;
    if (scroller) scroller.scrollTop = 0;
  }, [product.id]);

  // Pré-carrega as fotos do carrossel pra deslizar sem piscar.
  useEffect(() => {
    for (const url of photos) {
      const preload = new Image();
      preload.src = url;
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [product.id]);
  const plainPrice = effectivePrice(product, selectedFlavor);
  const price = visitPrice(product, selectedFlavor);
  const partnerPct = partnerPctFor(product);
  const variant = selectedFlavor ? variantOf(product, selectedFlavor) : undefined;
  const basePrice = variant?.priceCents ?? product.priceCents;
  const hasPromo = price < basePrice;
  const outOfStock = isOutOfStock(product);
  const selectedStock = selectedFlavor
    ? flavorStock(product, selectedFlavor)
    : options.length === 0
      ? product.stock
      : null;
  const maxQty = selectedStock !== null && selectedStock > 0 ? Math.min(99, selectedStock) : 99;
  const canAdd = !outOfStock && selectedStock !== 0;
  // Hierarquia de preço da página (clareza estilo Max Titanium,
  // aprovada pelo Fernando): Pix é o preço principal em destaque,
  // preço cheio parcelado menor embaixo e o percentual do Pix
  // explícito. Esgotado mantém só o preço, como antes.
  const pixDiscount = outOfStock ? 0 : pixDiscountFor(price, settings);
  const installment = outOfStock ? null : installmentFor(price, settings);
  const lojaHelpUrl = helpUrl(settings.whatsappNumber);
  const mainCategory = TAXONOMY.find((m) => m.key === mainCategoryOf(product.category));
  const subcategoryLabel =
    mainCategory && mainCategory.subcategories.length > 1
      ? (mainCategory.subcategories.find((sub) => sub.key === product.category)?.label ??
        null)
      : null;

  // Descrição completa vem sob demanda (não pesa na lista do catálogo).
  const details = useQuery({
    queryKey: ["product-details", product.id],
    queryFn: () => api.getProductDetails({ id: product.id }),
    enabled: product.hasDescription,
  });

  const addedTimerRef = useRef<number | null>(null);
  useEffect(
    () => () => {
      if (addedTimerRef.current !== null) window.clearTimeout(addedTimerRef.current);
    },
    [],
  );

  const handleAdd = () => {
    if (added || !canAdd) return;
    if (options.length > 0 && !selectedFlavor) {
      setHint("Escolha um sabor pra continuar.");
      // Mostra os sabores (teste geral 18/12: no PC a lista ficava
      // fora da tela e só aparecia o aviso).
      flavorBoxRef.current?.scrollIntoView({ behavior: "smooth", block: "center" });
      return;
    }
    setHint("");
    onAdd(selectedFlavor, Math.min(qty, maxQty));
    setAdded(true);
    addedTimerRef.current = window.setTimeout(() => setAdded(false), 2600);
    // Igual Growth (pedido do Fernando 17/12): depois de adicionar, o
    // carrinho abre na aba lateral pro cliente ver o que entrou —
    // antes cada toque somava mais 1 sem ele perceber.
    window.setTimeout(onOpenCart, 450);
    // A barra do pedido aparece embaixo: se ela for cobrir o botão
    // recém-tocado (e o "Adicionado"), a página sobe um pouco.
    window.setTimeout(() => {
      const btn = buyButtonRef.current;
      if (!btn) return;
      const limit = window.innerHeight - 172;
      const bottom = btn.getBoundingClientRect().bottom;
      if (bottom > limit) window.scrollBy({ top: bottom - limit + 12, behavior: "smooth" });
    }, 150);
  };
  const buyButtonRef = useRef<HTMLButtonElement>(null);

  // Vistos recentemente (ideia 5, 17/12/2026): guarda no aparelho.
  useEffect(() => {
    rememberViewedProduct(product.id);
  }, [product.id]);

  // Barra de compra fixa no celular (ideia 1): aparece quando o botão
  // COMPRAR sai da tela pra cima (lendo a descrição), grudada em cima
  // do menu de baixo.
  const flavorBoxRef = useRef<HTMLFieldSetElement>(null);
  const [stickyBuy, setStickyBuy] = useState(false);
  const [navOffset, setNavOffset] = useState(0);
  useEffect(() => {
    // Rolagem (não IntersectionObserver): o botão pode ser recriado
    // ao trocar de sabor e o observador ficava preso no antigo.
    const check = () => {
      const btn = buyButtonRef.current;
      setStickyBuy(!!btn && btn.getBoundingClientRect().bottom < 0);
    };
    check();
    window.addEventListener("scroll", check, { passive: true });
    window.addEventListener("resize", check);
    return () => {
      window.removeEventListener("scroll", check);
      window.removeEventListener("resize", check);
    };
  }, [product.id]);
  useEffect(() => {
    if (!stickyBuy) return;
    const measure = () => {
      const nav = document.querySelector('nav[aria-label="Navegação principal"]');
      setNavOffset(nav ? Math.round(nav.getBoundingClientRect().height) : 0);
    };
    measure();
    const t = window.setInterval(measure, 500);
    return () => window.clearInterval(t);
  }, [stickyBuy]);
  const stickyBuyTap = () => {
    if (options.length > 0 && !selectedFlavor) {
      setHint("Escolha um sabor pra continuar.");
      flavorBoxRef.current?.scrollIntoView({ behavior: "smooth", block: "center" });
      return;
    }
    handleAdd();
  };

  // Avise-me (ideia 3): RETIRADO da tela em 17/12/2026 a pedido do
  // Fernando (não quer o cliente saindo da página); helpers mantidos.
  // Antes: sabor ou produto esgotado vira um pedido de
  // aviso pelo WhatsApp, na mesma aba (regra do Fernando).
  const notifyUrl = (flavor: string) =>
    whatsappUrl(
      settings.whatsappNumber,
      `Oi! Quero ser avisado(a) quando chegar: ${product.name}${flavor ? ` (sabor ${flavor})` : ""}.`,
    );
  const outFlavors = options.filter((f) => {
    const st = flavorStock(product, f);
    return st !== null && st <= 0;
  });

  // Compre junto (ideia 2): 2 produtos que combinam, já com sabor
  // disponível, pra levar tudo num toque.
  const buyTogether = useMemo(
    () =>
      outOfStock || !onAddProduct || products.length === 0
        ? []
        : leveJunto(products, product, settings),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [product.id, products.length],
  );
  const [togetherFlavor, setTogetherFlavor] = useState<Record<number, string>>({});
  const [togetherDone, setTogetherDone] = useState<Record<number, boolean>>({});
  const togetherFlavorOf = (x: (typeof buyTogether)[number]) =>
    togetherFlavor[x.product.id] ?? x.flavor;

  // Compartilhar o produto pelo endereço próprio dele
  // (/produto/<slug>) — mesmo caminho do Gerenciar > Estoque.
  const handleShare = async () => {
    const text = `${product.name} na Dr. Giga Suplementos — ${
      // quem recebe não tem o cupom desta visita: vai o preço normal
      pixDiscount > 0
        ? `${brl(plainPrice - pixDiscountFor(plainPrice, settings))} à vista no Pix`
        : brl(plainPrice)
    }${selectedFlavor ? ` (sabor ${selectedFlavor})` : ""}`;
    setShareFeedback(
      await shareStoreLink(
        settings,
        `/produto/${productSlug(product)}`,
        product.name,
        text,
      ),
    );
  };

  return (
    <main className="mx-auto max-w-5xl px-4 pb-44 pt-4">
      <div className="flex items-center justify-between gap-3">
        <button
          type="button"
          onClick={onBack}
          aria-label="Voltar"
          className="flex min-h-11 items-center gap-1 rounded-full border-2 border-black bg-white py-1 pl-2 pr-4 font-display text-sm font-extrabold active:scale-95"
        >
          <ChevronLeft size={19} aria-hidden /> Voltar
        </button>
        <button
          type="button"
          onClick={() => void handleShare()}
          aria-label={`Compartilhar ${product.name}`}
          className="flex min-h-11 items-center gap-1.5 rounded-full border-2 border-black bg-white px-4 font-display text-sm font-extrabold active:scale-95"
        >
          <Share2 size={17} aria-hidden /> Compartilhar
        </button>
      </div>
      {shareFeedback && (
        <p role="status" className="mt-2 text-right text-sm font-bold text-[#128c4b]">
          {shareFeedback}
        </p>
      )}

      <div className="mt-4 grid gap-6 lg:grid-cols-2 lg:gap-10">
        <div>
          <div className="relative overflow-hidden rounded-3xl border border-[var(--border)] bg-white">
            {photos.length > 0 ? (
              <div
                ref={carouselRef}
                role="group"
                aria-label={`Fotos de ${product.name}`}
                onScroll={(event) => {
                  const el = event.currentTarget;
                  if (el.clientWidth === 0) return;
                  const index = Math.round(el.scrollLeft / el.clientWidth);
                  const clamped = Math.max(
                    0,
                    Math.min(photos.length - 1, index),
                  );
                  if (clamped !== photoIndex) setPhotoIndex(clamped);
                }}
                className={`no-scrollbar flex snap-x snap-mandatory ${
                  photos.length > 1 ? "overflow-x-auto" : "overflow-hidden"
                }`}
              >
                {photos.map((url, index) => {
                  const flavorOfPhoto = product.variants.find(
                    (v) => v.imageUrl === url,
                  )?.label;
                  return (
                    <div
                      key={`${url}-${index}`}
                      className="h-[320px] w-full shrink-0 snap-center sm:h-[400px] lg:h-[500px]"
                    >
                      <img
                        src={url}
                        alt={
                          flavorOfPhoto
                            ? `${product.name}, sabor ${flavorOfPhoto}`
                            : product.name
                        }
                        draggable={false}
                        className={`h-full w-full select-none object-contain p-5 ${outOfStock ? "opacity-50 grayscale" : ""}`}
                      />
                    </div>
                  );
                })}
              </div>
            ) : (
              <div className="flex h-[320px] w-full items-center justify-center bg-[var(--space-surface-alt)] sm:h-[400px] lg:h-[500px]">
                <Package size={64} className="text-[var(--dim)]" aria-hidden />
              </div>
            )}
            <ProductBadges product={product} flavor={selectedFlavor} settings={settings} />
            <CleanFormulaSeal product={product} big />
            {photos.length > 1 && (
              <div
                className="absolute inset-x-0 bottom-2 flex items-center justify-center gap-1"
                role="group"
                aria-label="Escolher foto do produto"
              >
                {photos.map((url, index) => (
                  <button
                    key={`${url}-${index}`}
                    type="button"
                    onClick={() => goToPhoto(index)}
                    aria-current={photoIndex === index ? "true" : undefined}
                    aria-label={`Foto ${index + 1} de ${photos.length} de ${product.name}`}
                    className="flex h-8 min-w-8 items-center justify-center"
                  >
                    <span
                      aria-hidden
                      className={`h-2 rounded-full transition-all ${
                        photoIndex === index
                          ? "w-6 bg-black"
                          : "w-2 bg-black/25"
                      }`}
                    />
                  </button>
                ))}
              </div>
            )}
          </div>
        </div>

        <div>
          <p className="text-[13px] font-semibold text-[var(--dim)]">
            Início
            {mainCategory ? ` › ${mainCategory.label}` : ""}
            {subcategoryLabel ? ` › ${subcategoryLabel}` : ""}
          </p>
          <h1 className="mt-1.5 text-2xl font-extrabold leading-snug sm:text-[28px]">
            {product.name}
          </h1>
          <p className="mt-1 text-sm font-medium text-[var(--dim)]">
            {product.brand ? `${product.brand} · ` : ""}
            {CATEGORY_LABELS[product.category]}
          </p>

          <div className="mt-3">
            {pixDiscount > 0 ? (
              <>
                {/* Igual Growth (Fernando, 18/12): riscado + selo, "A partir
                    de:" com o Pix, parcelas e link Formas de pagamento. */}
                {hasPromo && (
                  <div className="flex items-center gap-2">
                    <span className="text-[15px] font-medium text-[var(--dim)] line-through">{brl(basePrice)}</span>
                    {basePrice > price && (
                      <span className="rounded-full bg-[#128c4b] px-2.5 py-0.5 text-[13px] font-extrabold text-white">
                        -{partnerPct > 0 ? String(partnerPct).replace(".", ",") : (discountPercent(basePrice, price - pixDiscount) ?? 0)}%
                      </span>
                    )}
                  </div>
                )}
                <p className="mt-1.5 text-[15px] font-bold text-[#4a4a4a]">A partir de:</p>
                <p className="font-display text-[40px] font-black leading-none text-[#128c4b]">
                  {brl(price - pixDiscount)}
                </p>
                {partnerPct > 0 && (
                  <p className="mt-1.5 flex items-center gap-1.5 text-[14px] font-bold text-[#128c4b]">
                    <TicketPercent size={16} aria-hidden /> no Pix com o cupom {PARTNER?.code}
                  </p>
                )}
                <p className="mt-2 text-[14.5px] leading-snug text-[#4a4a4a]">
                  {installment ? (
                    <>
                      Ou a partir de <strong>{brl(price)}</strong> em até <strong>{installment.count}x</strong> de{" "}
                      <strong>{brl(installment.valueCents)}</strong> sem juros.
                    </>
                  ) : (
                    <>
                      Ou <strong>{brl(price)}</strong> no cartão.
                    </>
                  )}
                </p>
                <button
                  type="button"
                  onClick={() => setShowPayInfo((v) => !v)}
                  aria-expanded={showPayInfo}
                  className="mt-1 text-[14.5px] font-medium text-[#2a6fb0] underline underline-offset-2"
                >
                  Formas de pagamento
                </button>
                {showPayInfo && (
                  <ul className="mt-2 flex flex-col gap-1.5 rounded-xl border border-[var(--border)] bg-white p-3 text-[13.5px]">
                    <li className="flex items-center justify-between gap-3">
                      <span className="flex items-center gap-1.5">
                        <QrCode size={15} className="shrink-0 text-[#128c4b]" aria-hidden /> Pix ou dinheiro (-{settings.paymentConditions.pixDiscountPercent}%)
                      </span>
                      <strong className="text-[#128c4b]">{brl(price - pixDiscount)}</strong>
                    </li>
                    {installment &&
                      Array.from({ length: installment.count }, (_, i) => i + 1).map((n) => (
                        <li key={n} className="flex items-center justify-between gap-3">
                          <span>Cartão {n}x sem juros</span>
                          <span>
                            {n}x de <strong>{brl(Math.round(price / n))}</strong>
                          </span>
                        </li>
                      ))}
                    {!installment && (
                      <li className="flex items-center justify-between gap-3">
                        <span>Cartão</span>
                        <strong>{brl(price)}</strong>
                      </li>
                    )}
                  </ul>
                )}
              </>
            ) : (
              <>
                <p
                  className={`font-display text-[34px] font-black leading-none ${
                    hasPromo ? "text-[var(--accent)]" : ""
                  }`}
                >
                  {brl(price)}
                </p>
                {installment && (
                  <p className="mt-1.5 flex items-center gap-1.5 text-sm text-[var(--dim)]">
                    <CreditCard size={15} className="shrink-0" aria-hidden />
                    ou em até {installment.count}x de {brl(installment.valueCents)} sem
                    juros no cartão
                  </p>
                )}
              </>
            )}
          </div>

          {(() => {
            // Leve mais, pague menos (prévia 18/12): tabela de preço por
            // quantidade, estilo Mercado Livre/Drogasil. Tocar numa
            // linha já põe a quantidade no seletor.
            const tiers = outOfStock ? [] : qtyTiersFor(product, selectedFlavor);
            if (tiers.length === 0) return null;
            const rows = [{ min: 1, pct: 0 }, ...tiers];
            const activePct = qtyPercentFor(product, qty, selectedFlavor);
            const pixPct = settings.paymentConditions.visible ? settings.paymentConditions.pixDiscountPercent : 0;
            return (
              <section aria-label="Desconto por quantidade" className="mt-4 overflow-hidden rounded-2xl border-2 border-[#d90429]/15 bg-white">
                <header className="flex items-center gap-2 bg-[#d90429] px-3.5 py-1.5 text-white">
                  <TicketPercent size={18} className="shrink-0" aria-hidden />
                  <span className="font-display text-[15px] font-black uppercase tracking-wide">Leve mais, pague menos</span>
                </header>
                <ul>
                  {rows.map((r, i) => {
                    const next = rows[i + 1];
                    const label = next && next.min > r.min + 1 ? `${r.min} a ${next.min - 1} un.` : !next && i > 0 ? `${r.min} ou mais` : `${r.min} ${r.min === 1 ? "unidade" : "unidades"}`;
                    const unit = Math.round(price * (1 - r.pct / 100));
                    const unitPix = unit - Math.round((unit * pixPct) / 100);
                    const isActive = r.pct === activePct && (r.pct > 0 || qty < (tiers[0]?.min ?? 2));
                    const pixOne = price - Math.round((price * pixPct) / 100);
                    const save = (pixOne - unitPix) * r.min;
                    return (
                      <li key={r.min} className="border-t border-[var(--border)] first:border-t-0">
                        <button
                          type="button"
                          onClick={() => setQty(Math.min(r.min, maxQty))}
                          aria-pressed={isActive}
                          className={`flex w-full items-center gap-2.5 px-3.5 py-2 text-left transition-colors ${isActive ? "bg-[#fff6d6]" : "active:bg-[var(--space-surface-alt)]"}`}
                        >
                          <span className={`flex h-5 w-5 shrink-0 items-center justify-center rounded-full border-2 ${isActive ? "border-[#d90429]" : "border-[#c9c9c9]"}`}>
                            {isActive && <span className="h-2.5 w-2.5 rounded-full bg-[#d90429]" />}
                          </span>
                          <span className="min-w-0 flex-1 leading-tight">
                            <span className="flex items-center gap-1.5 whitespace-nowrap text-[15px] font-extrabold">
                              {label}
                              {r.pct > 0 && (
                                <span className="rounded-full bg-[#128c4b] px-1.5 py-0.5 text-[11.5px] font-extrabold leading-none text-white">-{r.pct}%</span>
                              )}
                            </span>
                            {save > 0 ? (
                              <span className="block whitespace-nowrap text-[12px] font-semibold text-[#128c4b]">Economize {brl(save)}</span>
                            ) : (
                              <span className="block text-[12px] text-[var(--dim)]">Preço normal</span>
                            )}
                          </span>
                          <span className="shrink-0 text-right leading-tight">
                            <span className="block whitespace-nowrap">
                              <span className="font-display text-[17px] font-black text-[#128c4b]">{brl(unitPix)}</span>
                              <span className="ml-1 text-[11px] font-bold text-[#128c4b]">Pix</span>
                            </span>
                            <span className="block whitespace-nowrap text-[11px] text-[var(--dim)]">ou {brl(unit)} no cartão</span>
                          </span>
                        </button>
                      </li>
                    );
                  })}
                </ul>
                <p className="border-t border-[var(--border)] bg-[#fafafa] px-3.5 py-1.5 text-[11.5px] leading-snug text-[var(--dim)]">
                  Preço por unidade. {pixPct > 0 ? `No Pix já com os ${pixPct}% à vista. ` : ""}Sabores do mesmo produto somam.
                </p>
              </section>
            );
          })()}

          {outOfStock ? (
            <>
              <p
                role="status"
                className="mt-4 rounded-2xl bg-[var(--accent)] px-4 py-3 text-center font-display text-lg font-black uppercase tracking-wide text-white"
              >
                Produto esgotado!
              </p>
              {(() => {
                const on = isWatching(product.id, "");
                return (
                  <>
                    <button
                      type="button"
                      onClick={(e) => {
                        const nowOn = toggleWatch(product.id, "");
                        ringBell(e.currentTarget.querySelector(".nx-bell"));
                        setWatchNote(nowOn ? "Pronto! Quando voltar, o site te mostra aqui mesmo." : "");
                      }}
                      className="mt-3 flex min-h-12 w-full items-center justify-center rounded-2xl border-2 border-[var(--border)] bg-white"
                    >
                      <span className="nx-bell" data-on={on ? "" : undefined} style={{ fontSize: 13, padding: "6px 12px" }}>
                        {on ? <Check aria-hidden /> : <Bell aria-hidden />}
                        {on ? "Aviso ligado · te mostro quando chegar" : "Avise-me quando chegar"}
                      </span>
                    </button>
                    {watchNote && <p className="nx-note" role="status">{watchNote}</p>}
                  </>
                );
              })()}
            </>
          ) : selectedStock !== null && selectedStock > 0 && selectedStock <= 5 ? (
            <p className={`mt-2 text-sm font-bold text-[var(--accent)] ${selectedStock <= 3 ? "nx-lowline" : ""}`}>
              {selectedStock <= 3 && <span className="nx-dot" aria-hidden />}
              {selectedStock === 1 ? "Última unidade" : `Últimas ${selectedStock} unidades`}
              {selectedFlavor ? ` do sabor ${selectedFlavor}` : ""}.
            </p>
          ) : null}

          {options.length > 0 && (
            <fieldset ref={flavorBoxRef} className="mt-5 scroll-mt-40">
              {/* Rótulo do sabor escolhido acima dos botões (clareza
                  estilo Max Titanium): "Sabor: Morango", nome em
                  negrito atualizando ao tocar em outro sabor — a foto
                  troca junto, como já fazia. */}
              <legend className="text-base" aria-live="polite">
                {selectedFlavor ? (
                  <>
                    <span className="font-semibold">Sabor:</span>{" "}
                    <strong className="font-black">{selectedFlavor}</strong>
                  </>
                ) : (
                  <span className="font-extrabold">Escolha o sabor</span>
                )}
              </legend>
              <div className="mt-2.5 grid grid-cols-2 gap-2">
                {options.map((flavor) => {
                  const isSelected = selectedFlavor === flavor;
                  const stock = flavorStock(product, flavor);
                  const flavorOut = stock !== null && stock <= 0;
                  const watching = isWatching(product.id, flavor);
                  const arrived = !flavorOut && (watching || arrivedFlavor === flavor);
                  const low = !flavorOut && stock !== null && stock > 0 && stock <= 3;
                  return (
                    <button
                      key={flavor}
                      type="button"
                      onClick={(e) => {
                        if (flavorOut) {
                          const nowOn = toggleWatch(product.id, flavor);
                          ringBell(e.currentTarget.querySelector(".nx-bell"));
                          setWatchNote(
                            nowOn
                              ? `Pronto! Quando ${flavor} voltar, o site te mostra aqui mesmo.`
                              : "",
                          );
                          return;
                        }
                        if (watching) removeWatch(product.id, flavor);
                        // Tocar de novo no sabor escolhido desmarca
                        // (pedido do Fernando, 17/12/2026); sabor único fica.
                        if (isSelected && options.length > 1) {
                          setSelectedFlavor("");
                          setQty(1);
                          return;
                        }
                        setSelectedFlavor(flavor);
                        setQty(1);
                        setHint("");
                        // O carrossel desliza até a foto do sabor;
                        // sem foto própria, volta pra foto do pai.
                        const flavorPhoto =
                          variantOf(product, flavor)?.imageUrl ?? null;
                        const target = flavorPhoto
                          ? photos.indexOf(flavorPhoto)
                          : 0;
                        goToPhoto(target >= 0 ? target : 0);
                      }}
                      aria-pressed={isSelected}
                      aria-label={
                        flavorOut
                          ? `Sabor ${flavor} de ${product.name}, esgotado. ${watching ? "Aviso ligado" : "Toque pra ser avisado quando chegar"}`
                          : `Sabor ${flavor} de ${product.name}${low ? `, últimas ${stock}` : ""}${arrived ? ", chegou" : ""}`
                      }
                      className={`relative flex min-h-[52px] items-center justify-between gap-2 overflow-hidden rounded-2xl border-2 px-3.5 py-2 text-left text-[15px] font-bold leading-tight ${
                        flavorOut
                          ? "nx-out border-[var(--border)] bg-[var(--space-surface-alt)] text-[var(--dim)]"
                          : arrived && !isSelected
                            ? "nx-arrived border-[#00a651] bg-white"
                          : isSelected
                            ? "border-black bg-black text-white"
                            : "border-[var(--border)] bg-white"
                      }`}
                    >
                      <span>
                        <span className={flavorOut ? "nx-name" : undefined}>{flavor}</span>
                        {flavorOut && (
                          <span className="nx-bell" data-on={watching ? "" : undefined} style={{ display: "flex", width: "fit-content" }}>
                            {watching ? <Check aria-hidden /> : <Bell aria-hidden />}
                            {watching ? "Aviso ligado" : "Avise-me"}
                          </span>
                        )}
                        {low && (
                          <span className="nx-low" style={{ display: "flex" }}>
                            <span className="nx-dot" aria-hidden />
                            {stock === 1 ? "Última!" : `Só ${stock}!`}
                          </span>
                        )}
                      </span>
                      {isSelected && !flavorOut && (
                        <Check size={17} className="shrink-0" aria-hidden />
                      )}
                    </button>
                  );
                })}
              </div>
              {hint && (
                <p role="alert" className="mt-2 text-sm font-bold text-[var(--accent)]">
                  {hint}
                </p>
              )}
              {watchNote && (
                <p className="nx-note" role="status">
                  {watchNote} Fica salvo neste aparelho.
                </p>
              )}
            </fieldset>
          )}

          <div className="mt-6 flex items-stretch gap-2.5">
            {!outOfStock && (
              <QuantityStepper
                tall
                qty={Math.min(qty, maxQty)}
                onChange={(next) => setQty(Math.max(1, Math.min(maxQty, next)))}
                labelSuffix={product.name}
                minusDisabled={qty <= 1}
                plusDisabled={qty >= maxQty}
              />
            )}
            <button
              ref={buyButtonRef}
              type="button"
              onClick={handleAdd}
              disabled={!canAdd}
              aria-label={
                canAdd
                  ? `Comprar ${Math.min(qty, maxQty)} ${product.name} por ${brl(price * Math.min(qty, maxQty))}`
                  : `${product.name} esgotado`
              }
              className={`flex min-h-[56px] min-w-0 flex-1 items-center justify-center gap-2 rounded-lg px-3 text-center font-display text-[15px] font-extrabold uppercase leading-tight tracking-wide text-white active:brightness-90 ${
                !canAdd ? "bg-[#6b6660]" : added ? "bg-[#0b7a3e]" : "bg-[var(--button)]"
              }`}
            >
              {!canAdd ? (
                "Produto esgotado!"
              ) : added ? (
                <>
                  <Check size={20} strokeWidth={3} aria-hidden /> Adicionado ao pedido
                </>
              ) : (
                <span className="text-[18px]">Comprar</span>
              )}
            </button>
          </div>
          <div className="mt-2 flex flex-wrap items-center justify-center gap-x-5 gap-y-1">
            <button
              type="button"
              onClick={onOpenCart}
              className="min-h-11 py-2 text-sm font-bold text-[#128c4b]"
            >
              Ver meu pedido
            </button>
            {lojaHelpUrl && (
              <a
                href={lojaHelpUrl}
                {...whatsappLinkProps()}
                aria-label="Falar com a loja pelo WhatsApp"
                className="inline-flex min-h-11 items-center gap-1.5 py-2 text-sm font-bold text-[#128c4b]"
              >
                <MessageCircle size={16} aria-hidden /> Falar com a loja
              </a>
            )}
          </div>
        </div>
      </div>

      {buyTogether.length > 0 && (
        <section aria-label="Combina com este" className="mt-8 max-w-3xl rounded-[20px] bg-[#fff4f5] px-3.5 pb-4 pt-3.5 sm:px-5">
          <div className="flex items-center gap-2">
            <span className="flex h-7 w-7 items-center justify-center rounded-full bg-[#d90429] text-white">
              <Zap size={15} strokeWidth={2.6} aria-hidden />
            </span>
            <h2 className="font-display text-[17px] font-black uppercase leading-none">Turbine seu resultado</h2>
          </div>
          <p className="mt-1.5 text-[13px] font-semibold text-[#5b5b5b]">
            Quem leva este costuma levar junto:
          </p>
          <ul className="-mx-3.5 mt-3 flex snap-x gap-2.5 overflow-x-auto px-3.5 pb-1 sm:mx-0 sm:grid sm:grid-cols-3 sm:overflow-visible sm:px-0">
            {buyTogether.map((x) => {
              const flavors = flavorOptions(x.product).filter((f) => {
                const st = flavorStock(x.product, f);
                return st === null || st > 0;
              });
              const fl = togetherFlavorOf(x);
              const v = visitPrice(x.product, fl);
              const img = flavorImage(x.product, fl) || productImage(x.product);
              const done = !!togetherDone[x.product.id];
              return (
                <li
                  key={x.product.id}
                  className="flex w-[156px] shrink-0 snap-start flex-col rounded-2xl bg-white p-2.5 shadow-[0_1px_4px_rgba(0,0,0,0.08)] sm:w-auto"
                >
                  <span className="self-start rounded-full bg-[#fff1b8] px-2 py-0.5 text-[10.5px] font-extrabold leading-tight text-[#6b4e00]">
                    {x.why}
                  </span>
                  <span className="mt-1.5 flex h-[104px] items-center justify-center">
                    {img && <img src={img} alt="" className="h-full w-full object-contain" />}
                  </span>
                  <span className="mt-1.5 line-clamp-2 min-h-[2.4em] text-[12.5px] font-bold leading-tight">
                    {x.product.name}
                  </span>
                  {flavors.length > 1 ? (
                    <select
                      value={fl}
                      onChange={(e) =>
                        setTogetherFlavor((prev) => ({ ...prev, [x.product.id]: e.target.value }))
                      }
                      aria-label={`Sabor de ${x.product.name}`}
                      className="mt-1 h-[26px] w-full rounded-lg border border-[var(--border)] bg-white px-1.5 text-[11.5px] font-bold"
                    >
                      {flavors.map((f) => (
                        <option key={f} value={f}>
                          {f}
                        </option>
                      ))}
                    </select>
                  ) : (
                    <span className="mt-1 block h-[26px] truncate text-[11.5px] leading-[26px] text-[var(--dim)]">
                      {flavors[0] ? `Sabor ${flavors[0]}` : ""}
                    </span>
                  )}
                  <span className="mt-auto block pt-2 font-display text-[16px] font-black leading-none text-[#128c4b]">
                    {brl(v - pixDiscountFor(v, settings))}
                    <span className="ml-1 font-sans text-[10.5px] font-bold">no Pix</span>
                  </span>
                  <button
                    type="button"
                    disabled={done}
                    onClick={() => {
                      onAddProduct?.(x.product, fl, 1);
                      setTogetherDone((prev) => ({ ...prev, [x.product.id]: true }));
                    }}
                    aria-label={`Adicionar ${x.product.name} ao pedido`}
                    className={`mt-2 flex min-h-10 w-full items-center justify-center gap-1 rounded-full text-[13px] font-extrabold text-white ${
                      done ? "bg-[#0b7a3e]" : "bg-[var(--button)]"
                    }`}
                  >
                    {done ? (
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
        </section>
      )}

      {!outOfStock && (
        // Barra de compra SEMPRE no rodapé do celular (igual Growth):
        // o menu de baixo some na página do produto.
        <div className="fixed inset-x-0 bottom-0 z-[41] border-t border-[var(--border)] bg-white/95 px-3 pt-2 pb-[max(0.5rem,env(safe-area-inset-bottom))] shadow-[0_-6px_18px_rgba(0,0,0,0.10)] backdrop-blur sm:hidden">
          <div className="mx-auto flex max-w-xl items-center gap-3">
            <p className="min-w-0 flex-1 leading-tight">
              <span className="line-clamp-1 text-[12px] font-medium text-[var(--dim)]">
                {selectedFlavor ? `${selectedFlavor} · ` : ""}
                {product.name}
              </span>
              <span className="font-display text-[18px] font-black">
                {brl(price - pixDiscountFor(price, settings))}
                <span className="ml-1 font-sans text-[12px] font-bold text-[var(--dim)]">no Pix</span>
              </span>
            </p>
            <button
              type="button"
              onClick={stickyBuyTap}
              className={`flex min-h-[46px] shrink-0 items-center gap-1.5 rounded-xl px-5 font-display text-[15px] font-extrabold uppercase text-white ${
                added ? "bg-[#0b7a3e]" : "bg-[var(--button)]"
              }`}
            >
              {added ? (
                <>
                  <Check size={18} strokeWidth={3} aria-hidden /> Adicionado
                </>
              ) : options.length > 0 && !selectedFlavor ? (
                "Escolher sabor"
              ) : (
                <>
                  <ShoppingCart size={17} strokeWidth={2.5} aria-hidden /> Comprar
                </>
              )}
            </button>
          </div>
        </div>
      )}

      {product.hasDescription && (
        <section aria-label="Informações do produto" className="mt-10 max-w-3xl">
          {details.isPending && (
            <p className="mt-2 text-sm text-[var(--dim)]">Carregando as informações…</p>
          )}
          {details.data?.description && (
            <div className="border-t border-[var(--border)]">
              {descriptionSections(details.data.description).map((sec) => (
                // Menus que abrem e fecham (igual Growth, pedido do
                // Fernando 18/12): a descrição vem dividida em tópicos.
                <details key={sec.title} className="desc-acc border-b border-[var(--border)]">
                  <summary className="flex min-h-[56px] cursor-pointer list-none items-center justify-between gap-3 py-3 font-display text-[15px] font-extrabold uppercase">
                    {sec.title}
                    <Plus size={22} strokeWidth={2.4} className="desc-acc-plus shrink-0 text-[#d90429]" aria-hidden />
                  </summary>
                  <div
                    className="product-description pb-4 text-[15px] leading-relaxed text-[var(--text)]"
                    // HTML do descricoes.json (só formatação).
                    dangerouslySetInnerHTML={{ __html: sec.html }}
                  />
                </details>
              ))}
            </div>
          )}
        </section>
      )}

      <ProductReviews product={product} />
    </main>
  );
}

/* --------------------------- Pedido / checkout --------------------------- */

type CheckoutResult = {
  orderId: number;
  subtotalCents: number;
  discountCents: number;
  couponCode: string;
  pixDiscountCents: number;
  pixDiscountPercent: number;
  installments: number;
  installmentCents: number;
  shippingFeeCents: number;
  shippingStatus: "free" | "fee" | "to-confirm" | "pickup";
  shippingLabel: string;
  shippingDistanceKm: number | null;
  totalCents: number;
  url: string | null;
  notConfigured: boolean;
};

type AppliedCoupon = {
  code: string;
  discountType: "percent" | "fixed";
  discountValue: number;
  minSubtotalCents: number | null;
  firstPurchaseOnly: boolean;
  // false = não soma com o desconto do Pix/dinheiro (painel, Fernando 22/12). Sem o campo = soma.
  stacksWithPix?: boolean;
  // Lista de produtos onde o cupom desconta. Sem a lista = loja toda.
  skus?: string[] | null;
  // porcentagem própria de alguns produtos; os outros usam discountValue
  pcts?: Record<string, number> | null;
};

// Deslizar o item do carrinho pro lado pra tirar (prévia 19/12/2026).
// Fundo vermelho "Remover" aparece atrás; passou de ~35% da largura,
// o item sai. Na primeira vez que o carrinho abre, o 1º item mostra o
// gesto sozinho (uma vez por aparelho).
function SwipeRow({
  onRemove,
  hint,
  children,
}: {
  onRemove: () => void;
  hint?: boolean;
  children: React.ReactNode;
}) {
  const fg = useRef<HTMLDivElement>(null);
  const st = useRef<{ x: number; y: number; dx: number; on: boolean; lock: "" | "x" | "y" }>({ x: 0, y: 0, dx: 0, on: false, lock: "" });
  const set = (dx: number, anim: boolean) => {
    const el = fg.current;
    if (!el) return;
    el.style.transition = anim ? "transform .25s ease-out" : "none";
    el.style.transform = dx ? `translateX(${dx}px)` : "";
  };
  return (
    <div className="nx-swipe" data-hint={hint ? "" : undefined}>
      <div className="nx-swipe-bg" aria-hidden>
        <Trash2 size={18} /> Remover
      </div>
      <div
        ref={fg}
        className="nx-swipe-fg"
        onPointerDown={(e) => {
          if (e.pointerType === "mouse" && e.button !== 0) return;
          if ((e.target as Element).closest("button,a,input")) return;
          st.current = { x: e.clientX, y: e.clientY, dx: 0, on: true, lock: "" };
        }}
        onPointerMove={(e) => {
          const c = st.current;
          if (!c.on) return;
          const dx = e.clientX - c.x;
          const dy = e.clientY - c.y;
          if (!c.lock) {
            if (Math.abs(dx) < 8 && Math.abs(dy) < 8) return;
            c.lock = Math.abs(dx) > Math.abs(dy) ? "x" : "y";
            if (c.lock === "x") (e.currentTarget as HTMLElement).setPointerCapture?.(e.pointerId);
          }
          if (c.lock !== "x") return;
          c.dx = Math.min(0, dx);
          set(c.dx, false);
        }}
        onPointerUp={() => {
          const c = st.current;
          c.on = false;
          if (c.lock !== "x") return;
          const w = fg.current?.offsetWidth ?? 300;
          if (-c.dx > w * 0.35) {
            set(-w - 40, true);
            window.setTimeout(onRemove, 230);
          } else set(0, true);
        }}
        onPointerCancel={() => {
          st.current.on = false;
          set(0, true);
        }}
      >
        {children}
      </div>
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
function CartSheet({
  products,
  cart,
  setLineQty,
  addToCart,
  restoreLine,
  totalCents,
  settings,
  onClose,
  onDone,
}: {
  products: Product[];
  cart: CartLine[];
  setLineQty: (key: string, qty: number) => void;
  addToCart: (product: Product, flavor: string, qty: number) => void;
  restoreLine?: (line: CartLine, index: number) => void;
  totalCents: number;
  settings: Settings;
  onClose: () => void;
  onDone: () => void;
}) {
  const [removed, setRemoved] = useState<{ line: CartLine; index: number; name: string } | null>(null);
  // Itens do pedido enviado (o carrinho é limpo), pro convite "mande pra um amigo".
  const [sentItems, setSentItems] = useState<{ product: Product; line: CartLine }[]>([]);
  const removedTimer = useRef<number | undefined>(undefined);
  const removeWithUndo = (line: CartLine, name: string) => {
    const index = cart.findIndex((l) => l.key === line.key);
    setLineQty(line.key, 0);
    if (!restoreLine) return;
    window.clearTimeout(removedTimer.current);
    setRemoved({ line, index, name });
    removedTimer.current = window.setTimeout(() => setRemoved(null), 3000);
  };
  const [swipeHint] = useState(() => {
    try {
      if (localStorage.getItem("drgiga-dica-deslizar")) return false;
      localStorage.setItem("drgiga-dica-deslizar", "1");
      return true;
    } catch {
      return false;
    }
  });
  const [step, setStep] = useState<"pedido" | "dados" | "entrega" | "pagamento" | "pronto">(
    "pedido",
  );
  // Cliente que já comprou neste aparelho: dados do último pedido.
  // O endereço só vem junto se o CEP salvo for o mesmo (se ele trocou
  // o CEP na faixa do topo, vale o novo e o endereço é refeito).
  const [returning, setReturning] = useState<SavedCustomer | null>(() => readSavedCustomer());
  const returningAddress =
    returning &&
    returning.cep &&
    (readSavedCep()?.cep ?? returning.cep.replace(/\D/g, "")) === returning.cep.replace(/\D/g, "")
      ? returning
      : null;
  // Rascunho do checkout (teste geral 18/12): fechar o pedido no meio
  // (pra escolher mais produtos) não apaga o que o cliente já digitou.
  const [draft] = useState<CheckoutDraft | null>(() => readCheckoutDraft());
  const draftAddress =
    draft && draft.cep && (readSavedCep()?.cep ?? "") === draft.cep ? draft : null;
  const [name, setName] = useState(draft?.name || returning?.name || "");
  const [phone, setPhone] = useState(draft?.phone || returning?.phone || "");
  const emailCfg = checkoutEmailConfig(settings);
  const [email, setEmail] = useState(draft?.email || returning?.email || "");
  const cpfCfg = checkoutCpfConfig(settings);
  // Não entra no rascunho nem nos dados salvos do aparelho (dado pessoal).
  const [cpf, setCpf] = useState("");
  // Clube de pontos (Fernando, 23/12): só aparece com o clube ligado no painel (ou no aparelho de teste).
  const { regras: clube, conta: contaClube } = useClube();
  const [querClube, setQuerClube] = useState(false);
  const [usaCredito, setUsaCredito] = useState(false);
  // Lido uma vez ao abrir: marcar no toque do ENVIAR não pode mudar a mensagem que está saindo.
  const [jaPediu] = useState(jaPediuClube);
  const clubePediu = !contaClube && jaPediu;
  const convidaClube = !!clube && !contaClube && !clubePediu;
  const cpfOn = cpfCfg.on || convidaClube;
  const cpfEnvio = cpfOn && isValidCpf(cpf) ? { cpf: cpf.replace(/\D/g, "") } : {};
  const [delivery, setDelivery] = useState<"entrega" | "retirada">(() => {
    if (draft?.delivery === "retirada" && settings.pickupEnabled) return "retirada";
    if (draft?.delivery === "entrega") return "entrega";
    if (returning?.delivery === "retirada" && settings.pickupEnabled) return "retirada";
    return settings.deliveryEnabled ? "entrega" : "retirada";
  });
  // CEP já informado na faixa do topo (ou num pedido anterior) vem
  // preenchido; o endereço é buscado de novo ao abrir.
  const [cep, setCep] = useState(() =>
    formatCepDigits(readSavedCep()?.cep ?? returning?.cep.replace(/\D/g, "") ?? ""),
  );
  const [cepStatus, setCepStatus] = useState<"idle" | "loading" | "found" | "notfound" | "error">("idle");
  // Resumo do endereço que o CEP trouxe ("Av. Beira Mar — Candeias,
  // Jaboatão dos Guararapes/PE"), pra mostrar embaixo do CEP.
  const [cepFoundSummary, setCepFoundSummary] = useState("");
  // Só a busca do CEP mais recente vale: se o cliente corrigir um
  // número no meio, a resposta atrasada do CEP antigo é ignorada.
  const cepLookupRef = useRef(0);
  const cepAutofillRef = useRef({ street: "", neighborhood: "", city: "", state: "" });
  // Coordenadas do CEP do cliente (BrasilAPI) pra estimar a distância
  // até a loja e escolher a faixa de frete. Sem coordenadas, vale o
  // bairro nomeado ou "a confirmar" — nunca trava a compra.
  const [customerCoords, setCustomerCoords] = useState<{ lat: number; lng: number } | null>(null);
  const [street, setStreet] = useState(draftAddress?.street || returningAddress?.street || "");
  const [addressNumber, setAddressNumber] = useState(draftAddress?.addressNumber || returningAddress?.addressNumber || "");
  const [complement, setComplement] = useState(draftAddress?.complement || returningAddress?.complement || "");
  const [neighborhood, setNeighborhood] = useState(draftAddress?.neighborhood || returningAddress?.neighborhood || "");
  const [city, setCity] = useState(draftAddress?.city || returningAddress?.city || "");
  const [stateUf, setStateUf] = useState(draftAddress?.state || returningAddress?.state || "");
  const [reference, setReference] = useState(draftAddress?.reference || returningAddress?.reference || "");
  const [payment, setPayment] = useState<PaymentMethod>(() =>
    returning && settings.paymentMethods[returning.payment]
      ? returning.payment
      : ((["pix", "cartao", "dinheiro", "online"] as PaymentMethod[]).find(
          (method) => settings.paymentMethods[method],
        ) ?? "pix"),
  );
  // Nº do pedido gerado ao abrir o checkout: vai no cupom do WhatsApp
  // e no registro (o mesmo número nos dois).
  const [orderNumber] = useState(() => String(Date.now()).slice(-6));
  // Resumo recolhível no topo (celular), como no checkout da Shopify.
  const [summaryOpen, setSummaryOpen] = useState(false);
  const [installments, setInstallments] = useState(1);
  const [changeFor, setChangeFor] = useState("");
  const [notes, setNotes] = useState(draft?.notes ?? "");
  useEffect(() => {
    if (step === "pronto") {
      writeCheckoutDraft(null);
      return;
    }
    writeCheckoutDraft({
      name,
      phone,
      email,
      delivery,
      cep: cep.replace(/\D/g, ""),
      street,
      addressNumber,
      complement,
      neighborhood,
      city,
      state: stateUf,
      reference,
      notes,
    });
  }, [step, name, phone, email, delivery, cep, street, addressNumber, complement, neighborhood, city, stateUf, reference, notes]);
  const [couponInput, setCouponInput] = useState("");
  const [appliedCoupon, setAppliedCoupon] = useState<AppliedCoupon | null>(null);
  const [couponMessage, setCouponMessage] = useState<{ kind: "ok" | "erro"; text: string } | null>(
    null,
  );
  const [formError, setFormError] = useState("");
  const [payBusy, setPayBusy] = useState(false);
  // Fernando 22/12: com pagamento online, cartão presencial só na retirada (na entrega o cartão é online).
  // Depois (22/12 04h19): só "Cartão de crédito" (online), sem cartão presencial em nenhuma modalidade.
  useEffect(() => {
    if (PAG_ONLINE && payment === "cartao") setPayment("online");
  }, [delivery, payment]);
  const [copyStatus, setCopyStatus] = useState<"" | "copiado" | "erro">("");
  const orderTextRef = useRef<HTMLTextAreaElement>(null);
  const [result, setResult] = useState<CheckoutResult | null>(null);
  const scrollRef = useRef<HTMLDivElement>(null);
  // Pedido já disparado pelo toque no link do WhatsApp (registra uma
  // vez só; ver handleOrderLinkClick).
  const orderRegisteredRef = useRef(false);
  // Mesmo fechar fácil da janelinha do produto: Fechar grande no topo,
  // tocar fora fecha, arrastar pra baixo fecha — sem perder os itens.
  const { dragHandlers, sheetStyle } = useSheetDismiss(onClose);

  // Cada etapa começa do topo: ninguém cai no meio da tela seguinte.
  useEffect(() => {
    scrollRef.current?.scrollTo({ top: 0 });
  }, [step]);

  const formatCep = (value: string) => {
    const digits = value.replace(/\D/g, "").slice(0, 8);
    return digits.length > 5 ? `${digits.slice(0, 5)}-${digits.slice(5)}` : digits;
  };

  // Busca do endereço pelo CEP: primeiro a base própria de CEPs da
  // Região Metropolitana do Recife (cep/*.json, funciona dentro do
  // Claude), depois ViaCEP + BrasilAPI (hospedagem própria). Chamada direta do navegador do cliente pode ser
  // bloqueada em silêncio dentro do WhatsApp/iframe da vitrine, e aí
  // ele digita o CEP e nada acontece. Achou: preenche rua, bairro,
  // cidade e UF, guarda as coordenadas pro frete e joga o cursor no
  // número — pro cliente só falta número e complemento. Não achou
  // ou falhou: ele preenche na mão, sem travar a compra.
  const lookupCep = async (digits: string) => {
    const lookupId = ++cepLookupRef.current;
    setCepStatus("loading");
    try {
      const data = await api.lookupCep({ cep: digits });
      if (cepLookupRef.current !== lookupId) return;
      // O que o CEP anterior preencheu sozinho (e o cliente não mexeu)
      // sai junto quando ele troca o CEP: nada de rua de outro CEP.
      const prev = cepAutofillRef.current;
      const clearStale = (cur: string, was: string, set: (v: string) => void) => {
        if (was && cur === was) set("");
      };
      cepAutofillRef.current = { street: "", neighborhood: "", city: "", state: "" };
      if (data.status !== "found") {
        clearStale(street, prev.street, setStreet);
        clearStale(neighborhood, prev.neighborhood, setNeighborhood);
        clearStale(city, prev.city, setCity);
        clearStale(stateUf, prev.state, setStateUf);
        setCustomerCoords(null);
        setCepFoundSummary("");
        setCepStatus(data.status);
        return;
      }
      if (data.street) setStreet(data.street);
      else clearStale(street, prev.street, setStreet);
      if (data.neighborhood) setNeighborhood(data.neighborhood);
      else clearStale(neighborhood, prev.neighborhood, setNeighborhood);
      if (data.city) setCity(data.city);
      if (data.state) setStateUf(data.state);
      cepAutofillRef.current = {
        street: data.street ?? "",
        neighborhood: data.neighborhood ?? "",
        city: data.city ?? "",
        state: data.state ?? "",
      };
      setCustomerCoords(
        data.lat !== null && data.lng !== null ? { lat: data.lat, lng: data.lng } : null,
      );
      // Guarda no aparelho: a faixa de frete do topo acompanha.
      writeSavedCep({
        cep: digits,
        street: data.street ?? "",
        neighborhood: data.neighborhood ?? "",
        city: data.city ?? "",
        state: data.state ?? "",
        lat: data.lat ?? null,
        lng: data.lng ?? null,
      });
      setCepFoundSummary(
        [
          data.street,
          [data.neighborhood, data.city && `${data.city}/${data.state}`]
            .filter(Boolean)
            .join(", "),
        ]
          .filter(Boolean)
          .join(" — "),
      );
      setCepStatus("found");
      // Cursor direto no que falta: rua (CEP geral, sem logradouro)
      // ou número. Rola até o campo pra ele ver onde parou.
      window.setTimeout(() => {
        if (cepLookupRef.current !== lookupId) return;
        const el = document.getElementById(data.street ? "co-number" : "co-street");
        if (!el) return;
        el.scrollIntoView({ behavior: "smooth", block: "center" });
        if (el instanceof HTMLInputElement) el.focus({ preventScroll: true });
      }, 150);
    } catch {
      if (cepLookupRef.current !== lookupId) return;
      setCepStatus("error");
    }
  };

  // Abriu o pedido com CEP salvo: preenche rua/bairro/cidade sozinho.
  // Trocou o CEP na faixa do topo com o pedido aberto: acompanha.
  const savedCep = useSavedCep();
  useEffect(() => {
    if (!savedCep) return;
    if (cep.replace(/\D/g, "") === savedCep.cep && cepStatus !== "idle") return;
    setCep(formatCepDigits(savedCep.cep));
    void lookupCep(savedCep.cep);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [savedCep?.cep]);

  // Cliente que volta sem CEP na faixa do topo: busca o do último
  // pedido pra ter a distância (frete) já na abertura.
  useEffect(() => {
    const digits = cep.replace(/\D/g, "");
    if (!readSavedCep() && digits.length === 8) void lookupCep(digits);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const handleCepChange = (value: string) => {
    const formatted = formatCep(value);
    setCep(formatted);
    const digits = formatted.replace(/\D/g, "");
    if (digits.length >= 3) void api.prefetchCep({ cep: digits }).catch(() => {});
    if (digits.length === 8) {
      void lookupCep(digits);
    } else {
      cepLookupRef.current++;
      setCustomerCoords(null);
      setCepFoundSummary("");
      if (cepStatus !== "idle") setCepStatus("idle");
    }
  };

  const items = cart
    .map((line) => ({ line, product: products.find((p) => p.id === line.productId) }))
    .filter((i): i is { line: CartLine; product: Product } => Boolean(i.product));

  // Estoque conferido antes do envio (24/12): alguém pode ter levado o último enquanto o cliente preenchia os dados.
  // Confere ao chegar no pagamento, ao voltar para a loja e a cada minuto. Nunca segura o toque no WhatsApp esperando
  // resposta: sem resposta do painel, o pedido segue normal. Depois de enviado não confere mais (o próprio pedido reserva).
  const [liveStock, setLiveStock] = useState<((id: number, flavor: string) => number | null) | null>(null);
  useEffect(() => {
    if (step !== "pagamento" || !settings.stockCheck) return;
    let alive = true;
    const check = async () => {
      if (document.visibilityState !== "visible" || orderRegisteredRef.current) return;
      const now = await estoqueDeAgora();
      if (alive && now && !orderRegisteredRef.current) setLiveStock(() => now);
    };
    void check();
    const timer = window.setInterval(check, 60_000);
    document.addEventListener("visibilitychange", check);
    return () => {
      alive = false;
      window.clearInterval(timer);
      document.removeEventListener("visibilitychange", check);
    };
  }, [step, settings.stockCheck]);
  const stockShort = !liveStock
    ? []
    : items.flatMap(({ line, product }) => {
        const left = liveStock(product.id, line.flavor);
        return left !== null && left < line.qty ? [{ line, product, left: Math.max(0, left) }] : [];
      });
  const stockNotice =
    stockShort.length > 0 ? (
      <section id="co-stock" role="alert" className="rounded-2xl border-2 border-[var(--accent)] bg-[#fff1f2] p-4">
        <p className="flex items-center gap-2 text-base font-bold">
          <TriangleAlert size={19} className="shrink-0 text-[var(--accent)]" aria-hidden />
          O estoque mudou
        </p>
        <ul className="mt-2 flex flex-col gap-2">
          {stockShort.map(({ line, product, left }) => (
            <li key={line.key} className="text-sm">
              <strong>
                {product.name}
                {line.flavor ? ` · ${line.flavor}` : ""}
              </strong>
              <span className="block font-semibold text-[#9f1239]">
                {left === 0 ? "Acabou" : `${left === 1 ? "Resta 1 unidade" : `Restam ${left} unidades`}, você pediu ${line.qty}`}
              </span>
            </li>
          ))}
        </ul>
        <button
          type="button"
          onClick={() => {
            setFormError("");
            for (const s of stockShort) setLineQty(s.line.key, s.left);
          }}
          className="mt-3 flex min-h-12 w-full items-center justify-center gap-2 rounded-full bg-black font-display text-sm font-extrabold uppercase text-white"
        >
          Atualizar meu pedido
        </button>
      </section>
    ) : null;

  // Botão VOLTAR do celular/navegador dentro do pedido (bug achado
  // pelo Fernando 17/12): antes o pedido ficava aberto e a página de
  // trás mudava (ou o cliente saía do site). Agora o pedido ocupa uma
  // entrada do histórico: voltar desce uma etapa (pagamento → entrega
  // → dados → carrinho) e, no carrinho, fecha o pedido na mesma página.
  useBackLayer(() => {
    const prev: Record<typeof step, typeof step | null> = {
      pedido: null,
      dados: "pedido",
      entrega: "dados",
      pagamento: "entrega",
      pronto: null,
    };
    const back = prev[step];
    if (back) {
      setFormError("");
      setStep(back);
      return true;
    }
    onClose();
    return false;
  });

  // Removeu o último produto: o carrinho fecha sozinho (sugestão do
  // Fernando, 17/12). Só no passo do carrinho/checkout, nunca depois
  // do pedido enviado (lá o carrinho é esvaziado de propósito).
  // Com o "Desfazer" na tela (3 s, Fernando 19/12), espera ele antes de fechar
  // (Fernando, 19/12: o aviso sumia rápido ao tirar o último item).
  const hadItemsRef = useRef(items.length > 0);
  useEffect(() => {
    if (items.length > 0) {
      hadItemsRef.current = true;
      return;
    }
    if (hadItemsRef.current && step !== "pronto") {
      const t = window.setTimeout(onClose, removed ? 3200 : 700);
      return () => window.clearTimeout(t);
    }
  }, [items.length, step, onClose, removed]);

  // totalCents é o subtotal dos produtos. O cupom desconta dele, o
  // desconto do Pix incide sobre o valor já com cupom e o frete
  // grátis é calculado sobre o valor FINAL pago (depois de cupom e
  // Pix) — as contas aparecem abertas no resumo, sem surpresa.
  // Leve mais, pague menos x cupom (Fernando 18/12: não somam). Vale o
  // que der mais desconto pro cliente; o outro fica de fora e avisa.
  const plainTotalCents = items.reduce((sum, i) => sum + effectivePrice(i.product, i.line.flavor) * i.line.qty, 0);
  const qtySavingCents = Math.max(0, plainTotalCents - totalCents);
  // Cupom com lista de produtos (Fernando 22/12): desconta só neles e a comparação com o "leve mais" é só entre eles;
  // o resto do carrinho segue como se não houvesse cupom. Mesma conta de preco.ts.
  const couponCovers = (p: Product) => skuCovered(p, appliedCoupon?.skus);
  const coveredPlainCents = items.reduce((n, i) => n + (couponCovers(i.product) ? effectivePrice(i.product, i.line.flavor) * i.line.qty : 0), 0);
  const coveredCents = items.reduce((n, i) => n + (couponCovers(i.product) ? cartUnitPrice(i.product, i.line.flavor, cart) * i.line.qty : 0), 0);
  const outsideCents = totalCents - coveredCents;
  const couponHasItems = !appliedCoupon?.skus || coveredPlainCents > 0;
  const couponMinMissing =
    couponHasItems && appliedCoupon?.minSubtotalCents != null && coveredPlainCents < appliedCoupon.minSubtotalCents
      ? appliedCoupon.minSubtotalCents - coveredPlainCents
      : 0;
  const couponOnPlainCents =
    appliedCoupon && couponMinMissing === 0
      ? couponOffFor(appliedCoupon, items.filter((i) => couponCovers(i.product)).map((i) => ({ product: i.product, cents: effectivePrice(i.product, i.line.flavor) * i.line.qty })))
      : 0;
  const withCouponCents = Math.max(0, coveredPlainCents - couponOnPlainCents) + outsideCents;
  // Cupom que não soma com o Pix/dinheiro (painel, Fernando 22/12): à vista vale o que deixar os produtos mais
  // baratos, o cupom sozinho ou o resto sem ele (empate = cupom). No cartão nada muda. Mesma conta de preco.ts.
  const couponWinsCard = couponOnPlainCents > 0 && couponOnPlainCents >= coveredPlainCents - coveredCents;
  const couponNoStack = appliedCoupon?.stacksWithPix === false && pixDiscountFor(totalCents, settings) > 0;
  const couponWinsCash =
    couponWinsCard && (!couponNoStack || withCouponCents <= totalCents - pixDiscountFor(totalCents, settings));
  const couponBlocksPix = couponWinsCash && couponNoStack;
  // No carrinho a forma ainda não foi escolhida: as linhas seguem a conta do cartão e o Pix aparece à parte.
  const cashView = step !== "pedido" && hasCashDiscount(payment);
  const couponWins = cashView ? couponWinsCash : couponWinsCard;
  const couponLoses = couponOnPlainCents > 0 && !couponWins;
  const linePrice = (product: Product, flavor: string) =>
    couponWins && couponCovers(product) ? effectivePrice(product, flavor) : cartUnitPrice(product, flavor, cart);
  const subtotalCents = couponWins ? coveredPlainCents + outsideCents : totalCents;
  const discountCents = couponWins ? couponOnPlainCents : 0;
  // Desconto do cupom em cada item do resumo (Fernando 22/12). Os centavos que sobram do arredondamento entram nas
  // linhas com maior fração, para a soma dos itens dar exatamente o desconto do pedido.
  const couponLineOff = new Map<string, { pct: number; cents: number }>();
  if (settings.couponPerItem && couponWins && appliedCoupon?.skus && appliedCoupon.discountType === "percent") {
    const parts = items
      .filter((i) => couponCovers(i.product))
      .map((i) => {
        const pct = couponPctOf(i.product, appliedCoupon.discountValue, appliedCoupon.pcts);
        const exact = (effectivePrice(i.product, i.line.flavor) * i.line.qty * pct) / 100;
        return { key: i.line.key, pct, cents: Math.floor(exact), rest: exact - Math.floor(exact) };
      });
    let left = discountCents - parts.reduce((n, x) => n + x.cents, 0);
    for (const x of [...parts].sort((m, n) => n.rest - m.rest)) if (left > 0) { x.cents++; left--; }
    for (const x of parts) couponLineOff.set(x.key, { pct: x.pct, cents: x.cents });
  }
  // Linha "Desconto leve 2: -R$ X" nos totais (nenhuma regra escondida).
  const qtyShownCents = couponWins ? Math.max(0, plainTotalCents - coveredPlainCents - outsideCents) : qtySavingCents;
  const qtyDiscountLabel = (() => {
    const got = new Map<number, number>();
    for (const i of items) {
      if (couponWins && couponCovers(i.product)) continue;
      const u = productUnitsInCart(cart, i.product.id);
      if (qtyPercentFor(i.product, u, i.line.flavor) > 0) got.set(i.product.id, u);
    }
    return got.size === 1 ? `Desconto leve ${[...got.values()][0]}` : "Desconto leve mais, pague menos";
  })();
  const payableCents = Math.max(0, subtotalCents - discountCents);
  const cardPayableCents = couponWinsCard ? withCouponCents : totalCents;
  const cashPayableCents = couponWinsCash ? withCouponCents : totalCents;
  // Crédito do clube: sai antes do Pix; não soma com cupom nem com o leve mais. O painel confere de novo.
  const leveMais = items.some((i) => !(couponWins && couponCovers(i.product)) && qtyPercentFor(i.product, productUnitsInCart(cart, i.product.id), i.line.flavor) > 0);
  const creditoPode = clube && contaClube?.estado === "ativo" ? creditoPara(clube, contaClube.saldo, totalCents) : { pontos: 0, centavos: 0 };
  const creditoMotivo = !clube || !contaClube ? "" : appliedCoupon ? "Com cupom o crédito não entra. Tire o cupom para usar."
    : leveMais ? "O crédito não soma com o desconto leve mais, pague menos."
    : phone.replace(/\D/g, "").slice(-4) !== contaClube.final ? `Vale só com o celular do seu cadastro, final ${contaClube.final}.`
    : creditoPode.centavos === 0 ? `Vale em pedidos a partir de ${brl(Math.ceil((clube.valor * 100) / clube.maxPct))} em produtos.` : "";
  const clubeCents = usaCredito && step !== "pedido" && step !== "dados" && step !== "entrega" && !creditoMotivo ? creditoPode.centavos : 0;
  const pixDiscountCents = couponBlocksPix ? 0 : pixDiscountFor(cashPayableCents - clubeCents, settings);
  const pixFinalCents = cashPayableCents - clubeCents - pixDiscountCents;
  // Quanto o Pix/dinheiro economiza em relação ao cartão (igual ao desconto do Pix, menos quando o cupom fica de fora).
  const pixSavesCents = Math.max(0, cardPayableCents - clubeCents - pixFinalCents);
  const finalPayableCents = hasCashDiscount(payment) ? pixFinalCents : cardPayableCents - clubeCents;
  const pontosPedido = clube && !appliedCoupon
    ? pontosDaCompra(clube, finalPayableCents, items.map((i) => ({ skus: [i.product.sku, ...i.product.variants.map((v) => (v as { sku?: string }).sku)], total: linePrice(i.product, i.line.flavor) * i.line.qty })))
    : 0;
  const noClube = !!contaClube || clubePediu || (querClube && isValidCpf(cpf));
  const maxInstallments = settings.paymentConditions.visible
    ? settings.paymentConditions.maxInstallments
    : 1;
  const chosenInstallments = Math.min(installments, maxInstallments);
  // Frete pelas faixas: distância estimada do CEP até a loja +
  // bairro nomeado, sobre o valor final dos produtos. Taxa conhecida
  // entra no total (e nas parcelas); a confirmar não soma nada.
  const originLat = settings.shipping.originLat;
  const originLng = settings.shipping.originLng;
  const distanceKm =
    customerCoords && originLat !== null && originLng !== null
      ? haversineKm(originLat, originLng, customerCoords.lat, customerCoords.lng)
      : null;
  const shippingQuote =
    delivery === "entrega"
      ? quoteShippingClient(settings, neighborhood, distanceKm, payableCents)
      : null;
  const shippingFeeCents = shippingQuote?.status === "fee" ? (shippingQuote.feeCents ?? 0) : 0;
  // Meta de frete grátis do carrinho: faixa do CEP (digitado aqui ou
  // salvo na faixa do topo); sem CEP, a faixa mais perto da loja.
  const shipTarget = freeShippingTarget(
    settings,
    (shippingQuote?.band ?? null) ?? savedCepShipping(settings, savedCep, payableCents)?.band ?? null,
    !!savedCep || (shippingQuote !== null && distanceKm !== null),
  );
  const threshold = shipTarget?.thresholdCents ?? 0;
  const missing = shipTarget ? Math.max(0, threshold - payableCents) : 0;
  // Frete grátis (Fernando, 17/12/2026): produtos depois do cupom; o
  // desconto do Pix/dinheiro NÃO conta, então pagar à vista nunca perde o frete.
  const missingPixFinal = missing;
  const progress = !shipTarget ? 0 : Math.min(100, threshold > 0 ? (payableCents / threshold) * 100 : 100);
  const shipWhere = shipTarget?.where ?? "";
  // CEP ainda não informado: a faixa usada é a mais perto da loja,
  // então não dá pra dizer "você ganhou" (varredura 17/12/2026).
  const cepKnown = !!savedCep || (shippingQuote !== null && distanceKm !== null);
  const grandTotalCents = finalPayableCents + shippingFeeCents;
  const installmentValueCents =
    chosenInstallments > 1
      ? Math.round(grandTotalCents / chosenInstallments)
      : grandTotalCents;

  const applyCoupon = useMutation({
    mutationFn: async (code: string) =>
      await api.validateCoupon({ code, subtotalCents: plainTotalCents, items: items.map((i) => ({ productId: i.product.id, cents: effectivePrice(i.product, i.line.flavor) * i.line.qty })) }),
    onSuccess: (data) => {
      if (data.valid && data.discountType && data.discountValue !== null) {
        setAppliedCoupon({
          code: data.code,
          discountType: data.discountType,
          discountValue: data.discountValue,
          minSubtotalCents: data.minSubtotalCents,
          firstPurchaseOnly: data.firstPurchaseOnly,
          stacksWithPix: data.stacksWithPix,
          skus: data.skus ?? null,
          pcts: data.pcts ?? null,
        });
        setCouponInput(data.code);
        setCouponMessage({ kind: "ok", text: data.message });
      } else {
        setCouponMessage({ kind: "erro", text: data.message });
        writeCouponInfo(null);
        try {
          window.localStorage.removeItem("drgiga-cupom");
        } catch {
          // ignore
        }
      }
    },
    onError: () =>
      setCouponMessage({
        kind: "erro",
        text: "Não deu pra conferir o cupom agora. Tente de novo — seu pedido segue normal.",
      }),
  });

  const removeCoupon = () => {
    setAppliedCoupon(null);
    setCouponInput("");
    setCouponMessage(null);
    writeCouponInfo(null);
    try {
      window.localStorage.removeItem("drgiga-cupom");
    } catch {
      // ignore
    }
  };
  // Cupom guardado no aparelho (varredura 17/12/2026): fechar o
  // pedido ou recarregar a página não some mais com ele. Ao abrir,
  // o código é conferido de novo (vale a mesma regra de antes).
  const couponRestoredRef = useRef(false);
  useEffect(() => {
    if (couponRestoredRef.current) return;
    couponRestoredRef.current = true;
    try {
      const stored = window.localStorage.getItem("drgiga-cupom") || PARTNER?.code;
      if (stored && items.length > 0) applyCoupon.mutate(stored);
    } catch {
      // Sem armazenamento: segue sem cupom guardado.
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  useEffect(() => {
    try {
      if (items.length === 0) window.localStorage.removeItem("drgiga-cupom");
      else if (appliedCoupon) window.localStorage.setItem("drgiga-cupom", appliedCoupon.code);
      if (items.length === 0) writeCouponInfo(null);
      else if (appliedCoupon) writeCouponInfo(appliedCoupon);
    } catch {
      // ignore
    }
  }, [appliedCoupon, items.length]);
  const freightLabel =
    delivery === "retirada"
      ? "Sem custo (retirada na loja)"
      : shippingQuote?.status === "free"
        ? "Grátis"
        : shippingQuote?.status === "fee"
          ? brl(shippingFeeCents)
          : "A confirmar no WhatsApp";

  const placeOrder = useMutation({
    mutationFn: async () =>
      await api.placeOrder({
        customerName: name.trim(),
        customerPhone: phone.trim(),
        customerEmail: emailCfg.on ? email.trim() : "",
        delivery,
        cep: delivery === "entrega" ? cep.trim() : "",
        street: delivery === "entrega" ? street.trim() : "",
        addressNumber: delivery === "entrega" ? addressNumber.trim() : "",
        complement: delivery === "entrega" ? complement.trim() : "",
        neighborhood: delivery === "entrega" ? neighborhood.trim() : "",
        city: delivery === "entrega" ? city.trim() : "",
        state: delivery === "entrega" ? stateUf.trim().toUpperCase() : "",
        reference: delivery === "entrega" ? reference.trim() : "",
        paymentMethod: payment,
        installments: payment === "cartao" ? chosenInstallments : 1,
        changeForCents: payment === "dinheiro" ? inputToCents(changeFor) : null,
        notes: notes.trim(),
        couponCode: appliedCoupon?.code ?? "",
        clubCreditCents: clubeCents,
        shippingDistanceKm: delivery === "entrega" ? distanceKm : null,
        channel: "whatsapp",
        _message: orderMessage,
        _orderNumber: orderNumber,
        items: items.map((i) => ({ productId: i.product.id, flavor: i.line.flavor, qty: i.line.qty })),
      }),
    onSuccess: (data) => {
      rememberCustomer();
      // Guarda os itens neste aparelho pro "comprar de novo" da
      // página de Favoritos (sem login).
      saveDeviceOrder({
        orderId: data.orderId,
        at: new Date().toISOString(),
        items: items.map((i) => ({
          productId: i.product.id,
          flavor: i.line.flavor,
          qty: i.line.qty,
        })),
      });
      setSentItems(items);
      setResult(data);
      setStep("pronto");
      confetti("Pedido enviado!");
      if (tokenClube()) window.setTimeout(() => void carregarConta(), 2500);
      onDone();
    },
    onError: (error) => {
      if (orderRegisteredRef.current) {
        // Veio do toque no link: o WhatsApp já abriu com o pedido,
        // então não assusta o cliente com erro de registro — só
        // libera registrar de novo se ele tocar outra vez.
        orderRegisteredRef.current = false;
        return;
      }
      setFormError(
        error instanceof Error && error.message
          ? error.message
          : "Não foi possível registrar o pedido. Tente de novo.",
      );
    },
  });

  // Erro de preenchimento aponta a etapa e o campo exatos: a tela
  // volta pra etapa certa e rola até o campo, com o cursor nele —
  // ninguém fica caçando o que faltou (tester relatou em 15/12/2026
  // que "não finalizava" e não via o motivo).
  type CheckoutFieldError = {
    step: "dados" | "entrega" | "pagamento";
    fieldId: string;
    message: string;
  };

  const dadosError = (): CheckoutFieldError | null => {
    if (!name.trim()) {
      return {
        step: "dados",
        fieldId: "co-name",
        message: "Me diz seu nome pra gente separar o pedido.",
      };
    }
    if (phone.replace(/\D/g, "").length < 10) {
      return {
        step: "dados",
        fieldId: "co-phone",
        message:
          "Coloque seu celular com DDD — é por ele que a loja confirma o pedido com você.",
      };
    }
    if (emailCfg.on && (email.trim() || emailCfg.required) && !isValidEmail(email)) {
      return {
        step: "dados",
        fieldId: "co-email",
        message: email.trim()
          ? "Esse e-mail parece incompleto. Confere se tem @ e o final (ex.: .com)."
          : "Coloque seu e-mail pra receber o resumo do pedido.",
      };
    }
    if (convidaClube && querClube && !cpf) {
      return { step: "dados", fieldId: "co-cpf", message: "Para entrar no clube, coloque seu CPF. Ou desmarque a opção do clube." };
    }
    if (cpfOn && cpf && !isValidCpf(cpf)) {
      return {
        step: "dados",
        fieldId: "co-cpf",
        message: "Esse CPF não confere. Olhe os números ou deixe em branco.",
      };
    }
    return null;
  };

  const entregaError = (): CheckoutFieldError | null => {
    if (delivery !== "entrega") return null;
    if (cep.replace(/\D/g, "").length !== 8) {
      return {
        step: "entrega",
        fieldId: "co-cep",
        message: "Coloque o CEP com 8 números pra gente localizar seu endereço.",
      };
    }
    if (!street.trim()) {
      return { step: "entrega", fieldId: "co-street", message: "Falta a rua do endereço de entrega." };
    }
    if (!addressNumber.trim()) {
      return { step: "entrega", fieldId: "co-number", message: "Falta o número do endereço." };
    }
    if (!neighborhood.trim()) {
      return {
        step: "entrega",
        fieldId: "co-neighborhood",
        message: "Falta o bairro do endereço de entrega.",
      };
    }
    if (!city.trim()) {
      return {
        step: "entrega",
        fieldId: "co-city",
        message: "Falta a cidade do endereço de entrega.",
      };
    }
    if (stateUf.trim().length !== 2) {
      return { step: "entrega", fieldId: "co-state", message: "Falta a UF do endereço de entrega." };
    }
    return null;
  };

  const pagamentoError = (): CheckoutFieldError | null => {
    if (stockShort.length > 0) {
      return { step: "pagamento", fieldId: "co-stock", message: "O estoque mudou. Atualize seu pedido antes de enviar." };
    }
    if (appliedCoupon && couponMinMissing > 0) {
      return {
        step: "pagamento",
        fieldId: "coupon-box-pagamento",
        message: `O cupom ${appliedCoupon.code} precisa de compra mínima de ${brl(appliedCoupon.minSubtotalCents ?? 0)} — faltam ${brl(couponMinMissing)}. Adiciona mais um produto ou remove o cupom.`,
      };
    }
    if (payment === "dinheiro" && changeFor.trim()) {
      const changeCents = inputToCents(changeFor);
      if (changeCents === null || changeCents <= grandTotalCents) {
        return {
          step: "pagamento",
          fieldId: "co-change",
          message:
            "O troco precisa ser para um valor maior que o total do pedido — ou deixe o campo vazio se não precisar de troco.",
        };
      }
    }
    return null;
  };

  const showFieldError = (error: CheckoutFieldError) => {
    setFormError(error.message);
    setStep(error.step);
    // Espera a etapa renderizar (e o "começa do topo" passar) pra
    // rolar até o campo e deixar o cursor nele.
    window.setTimeout(() => {
      const el = document.getElementById(error.fieldId);
      if (!el) return;
      el.scrollIntoView({ behavior: "smooth", block: "center" });
      if (el instanceof HTMLInputElement || el instanceof HTMLTextAreaElement) {
        el.focus({ preventScroll: true });
      }
    }, 120);
  };

  const validateDados = (): boolean => {
    const error = dadosError();
    if (error) {
      showFieldError(error);
      return false;
    }
    setFormError("");
    return true;
  };

  const validateEntrega = (): boolean => {
    const error = entregaError();
    if (error) {
      showFieldError(error);
      return false;
    }
    setFormError("");
    return true;
  };

  const checkoutError = (): CheckoutFieldError | null =>
    dadosError() ?? entregaError() ?? pagamentoError();

  // Mensagem do pedido montada aqui, atualizada a cada tecla: o
  // botão final é um link wa.me de verdade (<a>), não window.open
  // nem abertura depois de chamada ao servidor — navegador interno
  // e iframe bloqueiam abertura programática e o cliente achava
  // que "não finalizava" (relato do tester em 15/12/2026). O
  // registro do pedido no servidor dispara junto do toque, sem
  // segurar a abertura do WhatsApp. Espelha a mensagem que o
  // servidor monta em placeOrder (que segue valendo na tela
  // "pronto" e no registro).
  const orderMessage = (() => {
    const paymentLabel =
      payment === "pix"
        ? pixDiscountCents > 0
          ? `Pix (com ${settings.paymentConditions.pixDiscountPercent}% de desconto)`
          : "Pix"
        : payment === "cartao"
          ? `Cartão de crédito${
              chosenInstallments > 1
                ? ` em ${chosenInstallments}x de ${brl(installmentValueCents)} sem juros`
                : ""
            }`
          : payment === "dinheiro"
            ? `Dinheiro${
                pixDiscountCents > 0 ? ` com ${settings.paymentConditions.pixDiscountPercent}% de desconto` : ""
              }${
                changeFor.trim() && inputToCents(changeFor)
                  ? ` (troco para ${brl(inputToCents(changeFor) ?? 0)})`
                  : " (sem troco)"
              }`
            : "Pagar online (link de pagamento da loja)";
    const shippingEta = shippingQuote?.band?.etaText
      ? ` Prazo estimado: ${shippingQuote.band.etaText}.`
      : "";
    const freightLine =
      delivery === "retirada"
        ? "Frete: retirada na loja, sem custo."
        : shippingQuote?.status === "free"
          ? `Frete: grátis (${shippingQuote.label}).${shippingEta}`
          : shippingQuote?.status === "fee"
            ? `Frete: ${brl(shippingFeeCents)} (${shippingQuote.label}).${shippingEta}`
            : shippingQuote?.band &&
                shippingQuote.missingCents > 0 &&
                shippingQuote.band.freeAboveCents !== null
              ? `Frete: a confirmar (${shippingQuote.label}; faltam ${brl(shippingQuote.missingCents)} pro frete grátis a partir de ${brl(shippingQuote.band.freeAboveCents)}).${shippingEta}`
              : `Frete: a confirmar (${shippingQuote?.label ?? "a confirmar"}).`;
    const cepDigits = cep.replace(/\D/g, "");
    const addressLine = [
      street.trim(),
      addressNumber.trim() ? `nº ${addressNumber.trim()}` : "",
      complement.trim(),
      neighborhood.trim(),
      city.trim() ? `${city.trim()}${stateUf.trim() ? `/${stateUf.trim().toUpperCase()}` : ""}` : "",
      cepDigits.length === 8 ? `CEP ${cepDigits.slice(0, 5)}-${cepDigits.slice(5)}` : "",
    ]
      .filter(Boolean)
      .join(", ");
    // Cupom pro WhatsApp e pra térmica de 80 mm (ver shim/receipt.ts).
    const now = new Date();
    const at = now.toLocaleString("pt-BR", {
      timeZone: "America/Recife",
      day: "2-digit",
      month: "2-digit",
      year: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    }).replace(",", "");
    const cepFmt = cepDigits.length === 8 ? `CEP ${cepDigits.slice(0, 5)}-${cepDigits.slice(5)}` : "";
    const cityLine = city.trim() ? `${city.trim()}${stateUf.trim() ? `/${stateUf.trim().toUpperCase()}` : ""}` : "";
    // Só a faixa ("até 5 km da loja") e a distância aproximada.
    const bandText = (shippingQuote?.label ?? "")
      .replace(/distância estimada/i, "aprox.")
      .replace(/^Até/, "até");
    const freightText =
      shippingQuote?.status === "free"
        ? `Grátis · ${bandText}`
        : shippingQuote?.status === "fee"
          ? `${brl(shippingFeeCents)} · ${bandText}`
          : `a confirmar${bandText ? ` · ${bandText}` : ""}`;
    const receipt: ReceiptData = {
      number: orderNumber,
      at,
      customer: name.trim(),
      phone: phone.trim(),
      email: emailCfg.on ? email.trim() : "",
      delivery,
      address:
        delivery === "entrega"
          ? [
              [street.trim(), addressNumber.trim()].filter(Boolean).join(", "),
              [complement.trim(), neighborhood.trim()].filter(Boolean).join(" - "),
              cityLine,
              cepFmt,
            ].filter(Boolean)
          : [],
      reference: delivery === "entrega" ? reference.trim() : "",
      freightText: freightText + (shippingQuote?.band?.etaText ? ` · ${shippingQuote.band.etaText}` : ""),
      items: items.map(({ line, product }) => ({
        qty: line.qty,
        name: product.name,
        flavor: line.flavor,
        sku: product.sku ?? "",
        totalCents: linePrice(product, line.flavor) * line.qty,
        fullCents: Math.max(
          effectivePrice(product, line.flavor),
          variantOf(product, line.flavor)?.priceCents ?? product.priceCents,
        ) * line.qty,
      })),
      subtotalCents,
      coupon: appliedCoupon && discountCents > 0 ? { code: appliedCoupon.code, cents: discountCents } : null,
      club: clube && (clubeCents > 0 || (convidaClube && querClube)) ? { name: clube.nome, cents: clubeCents, join: convidaClube && querClube } : null,
      pix:
        hasCashDiscount(payment) && pixDiscountCents > 0
          ? {
              percent: settings.paymentConditions.pixDiscountPercent,
              cents: pixDiscountCents,
              label: payment === "dinheiro" ? "em dinheiro" : "Pix",
            }
          : null,
      freightCents: delivery === "entrega" ? shippingFeeCents : 0,
      freightToConfirm: delivery === "entrega" && shippingQuote?.status !== "free" && shippingQuote?.status !== "fee",
      totalCents: grandTotalCents,
      payment:
        payment === "pix"
          ? "Pix"
          : payment === "cartao"
            ? `Cartão de crédito${
                chosenInstallments > 1 ? ` em ${chosenInstallments}x de ${brl(installmentValueCents)}` : ""
              }`
            : payment === "dinheiro"
              ? "Dinheiro"
              : "Pagar online",
      paymentNote:
        payment === "dinheiro"
          ? changeFor.trim() && inputToCents(changeFor)
            ? `troco para ${brl(inputToCents(changeFor) ?? 0)}`
            : "sem troco"
          : "",
      notes: notes.trim(),
      pickup:
        delivery === "retirada"
          ? (() => {
              const addr = (settings as Settings & { pickupAddress?: string }).pickupAddress || "";
              return {
                address: addr,
                hours: settings.openingHours.trim(),
                mapUrl: addr
                  ? `https://maps.google.com/?q=${encodeURIComponent(addr).replace(/%20/g, "+")}`
                  : "",
              };
            })()
          : null,
    };
    void paymentLabel;
    void freightLine;
    void addressLine;
    return buildReceiptMessage(receipt);
  })();
  const orderWhatsappUrl = whatsappUrl(settings.whatsappNumber, orderMessage);

  // Registra o pedido uma vez só, junto do toque no link (sem
  // preventDefault: o WhatsApp abre pelo link de verdade). Se o
  // registro falhar, libera pra tentar de novo no próximo toque —
  // a mensagem já foi, a loja confirma por lá de qualquer jeito.
  const rememberCustomer = () => {
    if (convidaClube && querClube) marcarPediuClube();
    writeSavedCustomer({
      name: name.trim(),
      phone: phone.trim(),
      email: email.trim(),
      cpfOk: (cpfOn && isValidCpf(cpf)) || returning?.cpfOk === true,
      delivery,
      cep: cep.trim(),
      street: street.trim(),
      addressNumber: addressNumber.trim(),
      complement: complement.trim(),
      neighborhood: neighborhood.trim(),
      city: city.trim(),
      state: stateUf.trim().toUpperCase(),
      reference: reference.trim(),
      payment,
    });
  };
  const clubeEnvio =
    clube || tokenClube() ? { clube: { token: tokenClube(), credito: clubeCents, leveMais, entrar: convidaClube && querClube, amigo: amigoClube(), previa: previaClube() } } : {};

  // "Não é você?": apaga os dados guardados e começa do zero.
  const forgetCustomer = () => {
    writeSavedCustomer(null);
    setReturning(null);
    setName("");
    setPhone("");
    setEmail("");
    setCpf("");
    setAddressNumber("");
    setComplement("");
    setReference("");
    setFormError("");
    setStep("dados");
  };

  // Carrinho → próxima etapa: quem já tem tudo preenchido (cliente
  // que volta) vai direto pro pagamento, com tudo revisável lá.
  const goFromCart = () => {
    setFormError("");
    if (returning && !dadosError() && !entregaError()) setStep("pagamento");
    else if (!dadosError()) setStep("entrega");
    else setStep("dados");
  };

  const handleOrderLinkClick = (e: ReactMouseEvent<HTMLAnchorElement>) => {
    const error = checkoutError();
    if (error) {
      e.preventDefault();
      showFieldError(error);
      return;
    }
    setFormError("");
    rememberCustomer();
    if (!orderRegisteredRef.current) {
      orderRegisteredRef.current = true;
      enviarPedidoAoPainel({
        ref: orderNumber,
        name: name.trim(),
        phone: phone.trim(),
        email: emailCfg.on ? email.trim() : "",
        ...cpfEnvio,
        ...clubeEnvio,
        delivery,
        address:
          delivery === "entrega"
            ? { cep: cep.trim(), street: street.trim(), number: addressNumber.trim(), complement: complement.trim(), neighborhood: neighborhood.trim(), city: city.trim(), state: stateUf.trim().toUpperCase(), reference: reference.trim() }
            : null,
        paymentMethod: payment,
        installments: payment === "cartao" ? chosenInstallments : 1,
        couponCode: appliedCoupon && discountCents > 0 ? appliedCoupon.code : "",
        // o cupom aplicado mesmo quando o "leve mais" venceu: a venda continua contando para o parceiro (só o painel usa)
        typedCoupon: appliedCoupon ? appliedCoupon.code : "",
        notes: notes.trim(),
        items: items.map(({ line, product }) => ({ productId: product.id, flavor: line.flavor, qty: line.qty, unitCents: linePrice(product, line.flavor), name: product.name, sku: product.sku ?? "" })),
        subtotalCents,
        discountCents: appliedCoupon && discountCents > 0 ? discountCents : 0,
        pixDiscountCents: hasCashDiscount(payment) ? pixDiscountCents : 0,
        shippingFeeCents: delivery === "entrega" ? shippingFeeCents : 0,
        totalCents: grandTotalCents,
      });
      placeOrder.mutate();
    }
  };

  // Fernando (18/12): quando o ENVIAR do fim da página aparece na tela,
  // a barra fixa de baixo (mesmo botão) some, pra não ficar repetido;
  // volta quando ele sai da tela.
  const [inlineSendVisible, setInlineSendVisible] = useState(false);
  useEffect(() => {
    setInlineSendVisible(false);
    if (step !== "pagamento" || !orderWhatsappUrl) return;
    const el = document.getElementById("co-send-whatsapp");
    if (!el || typeof IntersectionObserver === "undefined") return;
    const io = new IntersectionObserver(
      ([entry]) => setInlineSendVisible(!!entry?.isIntersecting),
      { threshold: 0.6 },
    );
    io.observe(el);
    return () => io.disconnect();
  }, [step, !!orderWhatsappUrl]);

  // Botão de enviar reaproveitado na barra fixa do celular e no resumo
  // do PC (varredura de compra, 17/12/2026): o cliente não precisa
  // rolar até o fim do formulário pra achar o ENVIAR.
  const payOnline = PAG_ONLINE && (payment === "pix" || payment === "online");
  const startOnlinePayment = async () => {
    const error = checkoutError();
    if (error) {
      showFieldError(error);
      return;
    }
    if (payBusy) return;
    setFormError("");
    setPayBusy(true);
    rememberCustomer();
    try {
      await iniciarPagamentoOnline(
        {
          name: name.trim(),
          phone: phone.trim(),
          email: emailCfg.on ? email.trim() : "",
          ...cpfEnvio,
        ...clubeEnvio,
          delivery,
          cep: delivery === "entrega" ? cep.trim() : "",
          neighborhood: delivery === "entrega" ? neighborhood.trim() : "",
          address:
            delivery === "entrega"
              ? { cep: cep.trim(), street: street.trim(), number: addressNumber.trim(), complement: complement.trim(), neighborhood: neighborhood.trim(), city: city.trim(), state: stateUf.trim().toUpperCase(), reference: reference.trim() }
              : null,
          paymentMethod: payment === "online" ? "cartao" : "pix",
          installments: payment === "online" ? maxInstallments : 1,
          couponCode: appliedCoupon && discountCents > 0 ? appliedCoupon.code : "",
          typedCoupon: appliedCoupon ? appliedCoupon.code : "",
          note: notes.trim(),
          items: items.map(({ line, product }) => ({ productId: product.id, flavor: line.flavor, qty: line.qty })),
          expectedTotalCents: grandTotalCents,
        },
        payment === "online" ? "cartao" : "pix",
        orderWhatsappUrl ?? "",
      );
    } catch (e: any) {
      setPayBusy(false);
      setFormError(String(e?.message ?? "Não foi possível abrir o pagamento. Envie o pedido pelo WhatsApp."));
    }
  };
  const payButton = (extraClass = "") => (
    <div className={`flex flex-col items-stretch gap-1.5 ${extraClass}`}>
      <button
        type="button"
        onClick={() => void startOnlinePayment()}
        disabled={payBusy}
        className="flex min-h-[54px] w-full items-center justify-center gap-2 rounded-full bg-[#00a651] font-display text-base font-extrabold uppercase text-white disabled:opacity-70"
      >
        {payment === "pix" ? <QrCode size={19} aria-hidden /> : <CreditCard size={19} aria-hidden />}
        {payBusy ? "Abrindo pagamento…" : payment === "pix" ? "Pagar com Pix" : "Pagar no cartão"}
      </button>
      {orderWhatsappUrl && (
        <a href={orderWhatsappUrl} {...whatsappLinkProps()} onClick={handleOrderLinkClick} className="py-1 text-center text-[13px] font-semibold text-[#128c4b] underline underline-offset-2">
          ou enviar pelo WhatsApp e pagar depois
        </a>
      )}
    </div>
  );
  const sendOrderLink = (extraClass = "") =>
    orderWhatsappUrl && payOnline ? payButton(extraClass) : orderWhatsappUrl ? (
      <a
        href={orderWhatsappUrl}
        {...whatsappLinkProps()}
        onClick={handleOrderLinkClick}
        className={`flex min-h-[54px] w-full items-center justify-center gap-2 rounded-full bg-[#1fa855] font-display text-base font-extrabold uppercase text-white ${extraClass}`}
      >
        <MessageCircle size={19} aria-hidden />
        Enviar pedido pelo WhatsApp
      </a>
    ) : null;

  const submit = (e: FormEvent) => {
    e.preventDefault();
    const error = checkoutError();
    if (error) {
      showFieldError(error);
      return;
    }
    setFormError("");
    if (orderWhatsappUrl) {
      // Enter no formulário não abre link sozinho (bloqueio de
      // popup): leva o foco pro botão pra pessoa tocar nele.
      document.getElementById("co-send-whatsapp")?.focus();
      document
        .getElementById("co-send-whatsapp")
        ?.scrollIntoView({ behavior: "smooth", block: "center" });
      return;
    }
    // Sem WhatsApp configurado: registra e mostra a tela final.
    placeOrder.mutate();
  };

  // Plano B do botão do WhatsApp: se o toque não abrir o WhatsApp
  // (navegador interno teimoso), o cliente copia o texto do pedido
  // e cola na conversa com a loja — ninguém fica preso na tela.
  const copyOrderText = async (text: string, validate: boolean) => {
    if (validate) {
      const error = checkoutError();
      if (error) {
        showFieldError(error);
        return;
      }
    }
    try {
      await navigator.clipboard.writeText(text);
      setCopyStatus("copiado");
    } catch {
      const el = orderTextRef.current;
      if (el) {
        el.focus();
        el.select();
        try {
          if (document.execCommand("copy")) {
            setCopyStatus("copiado");
            return;
          }
        } catch {
          // Cai pro aviso abaixo: o texto já ficou selecionado.
        }
      }
      setCopyStatus("erro");
    }
  };

  // Aviso de erro de preenchimento: faixa vermelha fixa logo abaixo
  // do topo da janelinha (fora da área que rola), pra pessoa ver o
  // motivo mesmo com a tela rolada até o campo que faltou — nada de
  // "toquei e não passou" sem explicação.
  const formErrorBanner = formError ? (
    <p
      role="alert"
      className="flex items-start gap-2 rounded-2xl border-2 border-[var(--accent)] bg-[#fff1f2] px-4 py-3 text-[15px] font-bold leading-snug text-[#9f1239]"
    >
      <TriangleAlert size={19} className="mt-0.5 shrink-0" aria-hidden />
      <span>{formError}</span>
    </p>
  ) : null;

  const lojaHelpUrl = helpUrl(settings.whatsappNumber);
  // Texto do pedido registrado (o mesmo que vai no link da tela
  // "pronto"), pro plano B de copiar e colar na conversa.
  const resultOrderText = (() => {
    if (!result?.url) return orderMessage;
    try {
      return new URL(result.url).searchParams.get("text") ?? orderMessage;
    } catch {
      return orderMessage;
    }
  })();
  const checkoutSteps = [
    { key: "dados", label: "Seus dados" },
    { key: "entrega", label: "Entrega ou retirada" },
    { key: "pagamento", label: "Pagamento" },
  ] as const;
  const currentStepIndex = checkoutSteps.findIndex((s) => s.key === step);
  const stepTitle =
    step === "pronto"
      ? "Pedido pronto"
      : step === "dados"
        ? "1. Seus dados"
        : step === "entrega"
          ? "2. Entrega ou retirada"
          : step === "pagamento"
            ? "3. Pagamento"
            : "Seu pedido";

  const helpLink = lojaHelpUrl ? (
    <a
      href={lojaHelpUrl}
      {...whatsappLinkProps()}
      className="flex min-h-11 w-full items-center justify-center gap-2 rounded-full border border-[#128c4b] font-display text-sm font-extrabold uppercase text-[#128c4b]"
    >
      <MessageCircle size={17} aria-hidden /> Falar com a loja
    </a>
  ) : null;

  const paymentOptions: { key: PaymentMethod; label: string; hint: string; icon: typeof QrCode }[] = ([
    {
      key: "pix",
      label: "Pix",
      hint:
        pixDiscountCents > 0
          ? `${settings.paymentConditions.pixDiscountPercent}% de desconto · ${PAG_ONLINE ? "QR Code na hora, confirmação automática" : "a loja envia a chave"}`
          : PAG_ONLINE ? "QR Code na hora, confirmação automática" : "A loja envia a chave no WhatsApp",
      icon: QrCode,
    },
    {
      key: "online",
      label: "Cartão de crédito",
      hint: maxInstallments > 1 ? `Até ${maxInstallments}x sem juros · pague agora pelo site` : "Pague agora pelo site",
      icon: CreditCard,
    },
    {
      key: "cartao",
      label: "Cartão de crédito", // sem "na entrega"/"maquininha" (Fernando, 22/12)
      hint:
        maxInstallments > 1
          ? `Até ${maxInstallments}x sem juros`
          : "À vista",
      icon: CreditCard,
    },
    {
      key: "dinheiro",
      label: "Dinheiro",
      hint:
        pixDiscountCents > 0
          ? `${settings.paymentConditions.pixDiscountPercent}% de desconto · com ou sem troco`
          : "Com ou sem troco",
      icon: Banknote,
    },
  ] as { key: PaymentMethod; label: string; hint: string; icon: typeof QrCode }[]).filter(
    (option) =>
      option.key === "online"
        ? PAG_ONLINE
        : option.key === "cartao" && PAG_ONLINE
          ? false
          : settings.paymentMethods[option.key],
  );

  // Campo de cupom na revisão do pedido e no pagamento (mesmo estado):
  // válido mostra o desconto e dá pra remover; inválido avisa sem travar.
  const couponField = (idSuffix: string) => (
    <div
      id={`coupon-box-${idSuffix}`}
      className="rounded-xl border-2 border-dashed border-[var(--border)] bg-white p-3.5"
    >
      <label htmlFor={`coupon-${idSuffix}`} className="flex items-center gap-2 text-base font-bold">
        <TicketPercent size={19} className="text-[var(--accent)]" aria-hidden />
        Tem cupom de desconto?
      </label>
      {appliedCoupon ? (
        <div className="mt-2.5 flex items-center justify-between gap-3">
          <p className="min-w-0 text-sm">
            <span className="font-display font-extrabold uppercase">{appliedCoupon.code}</span>{" "}
            {discountCents > 0 ? (
              <span className="font-semibold text-[#128c4b]">-{brl(discountCents)} no pedido</span>
            ) : couponLoses && couponWinsCard ? (
              <span className="text-[var(--dim)]">
                não soma com o desconto do Pix e do dinheiro, que já te dá mais desconto
              </span>
            ) : couponLoses ? (
              <span className="text-[var(--dim)]">
                não soma com o leve mais, pague menos, que já te dá mais desconto (-{brl(qtySavingCents)})
              </span>
            ) : !couponHasItems ? (
              <span className="text-[var(--dim)]">não vale para os produtos deste pedido</span>
            ) : (
              <span className="text-[var(--dim)]">aguardando a compra mínima</span>
            )}
          </p>
          <button
            type="button"
            onClick={removeCoupon}
            aria-label={`Remover cupom ${appliedCoupon.code}`}
            className="min-h-11 shrink-0 rounded-full border-2 border-black px-4 text-sm font-bold"
          >
            Remover
          </button>
        </div>
      ) : (
        <div className="mt-2.5 flex gap-2">
          <input
            {...FIELDS.validateCoupon.code}
            // Cupom é opcional: sem isto o required do schema
            // bloqueava o fechamento do pedido com o campo vazio.
            required={false}
            id={`coupon-${idSuffix}`}
            value={couponInput}
            onChange={(e) => setCouponInput(e.target.value.toUpperCase())}
            onKeyDown={(e) => {
              if (e.key === "Enter") {
                e.preventDefault();
                if (couponInput.trim()) applyCoupon.mutate(couponInput.trim(), { onSuccess: (d) => d.valid && couponPop() });
              }
            }}
            placeholder="Ex.: PRIMEIRA10"
            autoCapitalize="characters"
            autoComplete="off"
            className="min-h-[52px] min-w-0 flex-1 rounded-2xl border-2 border-[var(--border)] px-4 py-3 text-base font-bold uppercase outline-none focus:border-black"
          />
          <button
            type="button"
            disabled={!couponInput.trim() || applyCoupon.isPending}
            onClick={() => applyCoupon.mutate(couponInput.trim(), { onSuccess: (d) => d.valid && couponPop() })}
            aria-label="Aplicar cupom de desconto"
            className="min-h-[52px] shrink-0 rounded-full bg-black px-5 font-display text-sm font-extrabold uppercase text-white disabled:opacity-50"
          >
            {applyCoupon.isPending ? "Conferindo…" : "Aplicar"}
          </button>
        </div>
      )}
      {appliedCoupon && couponBlocksPix && (
        <p className="mt-2 text-sm text-[var(--dim)]">
          Esse cupom não soma com o desconto do Pix e do dinheiro.
        </p>
      )}
      {appliedCoupon && couponMinMissing > 0 && (
        <p role="alert" className="mt-2 text-sm font-semibold text-[var(--accent)]">
          Esse cupom precisa de compra mínima de {brl(appliedCoupon.minSubtotalCents ?? 0)} —
          faltam {brl(couponMinMissing)}. Adiciona mais um produto ou remove o cupom.
        </p>
      )}
      {couponMessage && !(appliedCoupon && couponMinMissing > 0) && !(couponLoses && couponWinsCard) && (
        <p
          role={couponMessage.kind === "erro" ? "alert" : "status"}
          className={`mt-2 text-sm font-semibold ${
            couponMessage.kind === "ok" ? "text-[#128c4b]" : "text-[var(--accent)]"
          }`}
        >
          {couponMessage.text}
        </p>
      )}
    </div>
  );

  const summary = (
    <div className="rounded-xl bg-[var(--space-surface-alt)] p-3.5 text-sm">
      <p className="font-display text-[13px] font-extrabold uppercase">Resumo do pedido</p>
      <ul className="mt-3 flex flex-col gap-3">
        {items.map(({ line, product }) => {
          const image = flavorImage(product, line.flavor);
          const lineCents = linePrice(product, line.flavor) * line.qty, off = couponLineOff.get(line.key);
          return (
            <li key={line.key} className="flex items-center gap-3">
              <span className="relative h-12 w-12 shrink-0 rounded-lg border border-[var(--border)] bg-white">
                {image ? (
                  <img src={image} alt="" className="h-full w-full rounded-lg object-contain p-0.5" />
                ) : (
                  <Package size={18} className="m-auto mt-3 text-[var(--dim)]" aria-hidden />
                )}
                <span className="absolute -right-2 -top-2 flex h-5 min-w-5 items-center justify-center rounded-full bg-black px-1 text-[11px] font-bold text-white">
                  {line.qty}
                </span>
              </span>
              <span className="min-w-0 flex-1 leading-tight">
                <span className="line-clamp-2 font-semibold">{product.name}</span>
                {line.flavor ? (
                  <span className="block text-xs text-[var(--dim)]">Sabor {line.flavor}</span>
                ) : null}
                {off && off.cents > 0 ? (
                  <span className="mt-1 flex items-center gap-1 text-[12px] font-bold text-[#128c4b]">
                    <TicketPercent size={14} aria-hidden /> {pctLabel(off.pct)} do cupom
                  </span>
                ) : null}
              </span>
              {off && off.cents > 0 ? (
                <span className="shrink-0 text-right leading-tight">
                  <span className="block text-xs text-[var(--dim)] line-through">{brl(lineCents)}</span>
                  <span className="block font-bold text-[#128c4b]">{brl(lineCents - off.cents)}</span>
                </span>
              ) : (
                <span className="shrink-0 font-medium">{brl(lineCents)}</span>
              )}
            </li>
          );
        })}
      </ul>
      <div className="mt-3 flex flex-col gap-1 border-t border-[var(--border)] pt-2.5">
        <p className="flex justify-between">
          <span className="text-[var(--dim)]">Subtotal</span>
          <span className="font-medium">{brl(subtotalCents + qtyShownCents)}</span>
        </p>
        {qtyShownCents > 0 && (
          <p className="flex justify-between font-semibold text-[#128c4b]">
            <span>{qtyDiscountLabel}</span>
            <span>-{brl(qtyShownCents)}</span>
          </p>
        )}
        {appliedCoupon && discountCents > 0 && (
          <p className="flex justify-between font-semibold text-[#128c4b]">
            <span>Desconto (cupom {appliedCoupon.code})</span>
            <span className="shrink-0 whitespace-nowrap">-{brl(discountCents)}</span>
          </p>
        )}
        {clube && clubeCents > 0 && (
          <p className="flex justify-between font-semibold text-[#128c4b]">
            <span>Crédito do {clube.nome}</span>
            <span className="shrink-0 whitespace-nowrap">-{brl(clubeCents)}</span>
          </p>
        )}
        {hasCashDiscount(payment) && pixDiscountCents > 0 && (
          <p className="flex justify-between font-semibold text-[#128c4b]">
            <span>
              Desconto no {payment === "dinheiro" ? "dinheiro" : "Pix"} ({settings.paymentConditions.pixDiscountPercent}%)
            </span>
            <span>-{brl(pixDiscountCents)}</span>
          </p>
        )}
        <p className="flex justify-between gap-3">
          <span className="text-[var(--dim)]">
            Frete
            {delivery === "entrega" && shippingQuote && (
              <span className="block text-xs">{shippingQuote.label}</span>
            )}
          </span>
          <span className={`shrink-0 font-medium ${freightLabel === "Grátis" ? "text-[#128c4b]" : ""}`}>{freightLabel}</span>
        </p>
        <p className="flex items-baseline justify-between">
          <span className="font-semibold">Total</span>
          <span className="font-display text-xl font-black">
            {brl(grandTotalCents)}
            {shippingQuote?.status === "to-confirm" && (
              <span className="ml-1 text-xs font-semibold text-[var(--dim)]">+ frete a confirmar</span>
            )}
          </span>
        </p>
        {payment === "cartao" && chosenInstallments > 1 && (
          <p className="flex justify-between font-semibold">
            <span>Parcelas no cartão</span>
            <span>
              {chosenInstallments}x de {brl(installmentValueCents)} sem juros
            </span>
          </p>
        )}
        {delivery === "entrega" && shippingQuote && shippingQuote.missingCents > 0 && shippingQuote.band?.freeAboveCents != null && (
          <p className="text-xs text-[var(--dim)]">
            Faltam {brl(shippingQuote.missingCents)} pro frete grátis (a partir de{" "}
            {brl(shippingQuote.band.freeAboveCents)} na sua faixa; vale
            sobre o valor dos produtos
            {appliedCoupon && discountCents > 0 ? " com o cupom" : ""}
            ).
          </p>
        )}
        {delivery === "entrega" && shippingQuote?.status === "free" && (
          <p className="text-xs font-semibold text-[#128c4b]">
            Frete grátis garantido: pedido a partir de{" "}
            {brl(shippingQuote.band?.freeAboveCents ?? threshold)} na sua faixa.
          </p>
        )}
      </div>
    </div>
  );


  // --- Checkout inteligente (2026-12-17) ---------------------------------
  // Total de cada forma de pagamento já com o frete daquela forma (o
  // frete grátis vale sobre o valor final, então Pix e cartão podem
  // cair em situações diferentes): cada opção mostra quanto fica.
  const totalForMethod = (method: PaymentMethod) => {
    const base = hasCashDiscount(method) ? pixFinalCents : cardPayableCents - clubeCents;
    const quote =
      delivery === "entrega"
        ? quoteShippingClient(settings, neighborhood, distanceKm, hasCashDiscount(method) ? cashPayableCents : cardPayableCents)
        : null;
    return base + (quote?.status === "fee" ? (quote.feeCents ?? 0) : 0);
  };

  const suggestions = items.length
    ? suggestCompletions(products, cart, settings, missingPixFinal)
    : [];
  const [suggestFlavor, setSuggestFlavor] = useState<Record<number, string>>({});

  // "Ofertas para você" (pedido do Fernando, 17/12, inspirado no carrinho
  // da Growth): no lugar da fileira, um cartão só que passa sozinho de
  // uma sugestão pra outra (setas, contador, X pra fechar). Para de
  // girar quando o cliente mexe (toque, seta, sabor) e com movimento
  // reduzido ligado.
  const [offerIdx, setOfferIdx] = useState(0);
  const [offerHidden, setOfferHidden] = useState(false);
  // Pausa só por alguns segundos depois que o cliente mexe (seta,
  // sabor, Adicionar) e volta a girar sozinho. Rolar o carrinho com o
  // dedo em cima do cartão não pausa (antes parava pra sempre).
  const offerPauseUntil = useRef(0);
  const setOfferPaused = (_: boolean) => {
    offerPauseUntil.current = Date.now() + 7000;
  };
  const offerTouch = useRef<{ x: number; y: number } | null>(null);
  const offerList = suggestions.slice(0, 8);
  const offerCount = offerList.length;
  useEffect(() => {
    if (offerHidden || offerCount < 2) return;
    if (typeof window !== "undefined" && window.matchMedia?.("(prefers-reduced-motion: reduce)").matches) return;
    const t = window.setInterval(() => {
      if (Date.now() < offerPauseUntil.current) return;
      setOfferIdx((i) => (i + 1) % offerCount);
    }, 3000);
    return () => window.clearInterval(t);
  }, [offerHidden, offerCount]);

  const completeOrderRail = (compact: boolean, inFooter = false) => {
    if (offerCount === 0 || offerHidden) return null;
    const idx = offerIdx % offerCount;
    const { product, flavor, unlocksFree } = offerList[idx];
    const flavors = flavorOptions(product).filter((f) => {
      const st = flavorStock(product, f);
      return st === null || st > 0;
    });
    const chosen = suggestFlavor[product.id] ?? flavor;
    const price = !appliedCoupon || (PARTNER && appliedCoupon.code === PARTNER.code) ? visitPrice(product, chosen) : effectivePrice(product, chosen);
    const variant = chosen ? variantOf(product, chosen) : undefined;
    const fullPrice = Math.max(variant?.priceCents ?? product.priceCents, price);
    const pix = price - pixDiscountFor(price, settings);
    const image = flavorImage(product, chosen);
    const go = (step: number) => {
      setOfferPaused(true);
      setOfferIdx((i) => (((i % offerCount) + step) % offerCount + offerCount) % offerCount);
    };
    return (
      <section
        aria-label="Ofertas para você"
        aria-roledescription="carrossel"
        // Arrastar com o dedo pro lado passa a oferta (igual Growth).
        onTouchStart={(e) => {
          const t = e.touches[0];
          offerTouch.current = t ? { x: t.clientX, y: t.clientY } : null;
        }}
        onTouchEnd={(e) => {
          const start = offerTouch.current;
          const t = e.changedTouches[0];
          offerTouch.current = null;
          if (!start || !t || offerCount < 2) return;
          const dx = t.clientX - start.x;
          const dy = t.clientY - start.y;
          if (Math.abs(dx) > 40 && Math.abs(dx) > Math.abs(dy) * 1.3) go(dx < 0 ? 1 : -1);
        }}
        className={`touch-pan-y overflow-hidden rounded-xl border ${compact ? "border-[#128c4b]/30 bg-[#f2faf5]" : "border-[var(--border)] bg-white"}`}
      >
        <div className="flex items-center gap-0.5 border-b border-[var(--border)] pl-3 pr-0.5 text-[var(--dim)]">
          <h3 className="min-w-0 flex-1 truncate text-[11px] font-bold uppercase tracking-wide">
            Ofertas para você
          </h3>
          {offerCount > 1 && (
            <>
              <button type="button" onClick={() => go(-1)} aria-label="Oferta anterior" className="flex h-7 w-7 items-center justify-center rounded-full active:bg-black/5">
                <ChevronLeft size={16} aria-hidden />
              </button>
              <span className="min-w-[26px] text-center text-[11px] font-semibold tabular-nums" aria-live="polite">
                {idx + 1}/{offerCount}
              </span>
              <button type="button" onClick={() => go(1)} aria-label="Próxima oferta" className="flex h-7 w-7 items-center justify-center rounded-full active:bg-black/5">
                <ChevronRight size={16} aria-hidden />
              </button>
            </>
          )}
          <button type="button" onClick={() => setOfferHidden(true)} aria-label="Fechar ofertas" className="flex h-7 w-7 items-center justify-center rounded-full active:bg-black/5">
            <X size={15} aria-hidden />
          </button>
        </div>
        {!inFooter && missingPixFinal > 0 && shipTarget && (
          <p className="px-3 pt-2 text-[12px] font-semibold leading-tight text-[#128c4b]">
            Faltam <strong>{brl(missingPixFinal)}</strong> pro frete grátis {shipWhere}.
          </p>
        )}
        <div key={`${product.id}-${idx}`} className="offer-slide flex items-center gap-2 px-2.5 py-1.5">
          <div className="h-12 w-12 shrink-0 rounded-lg bg-white">
            {image && <img src={image} alt="" loading="lazy" className="h-full w-full object-contain" />}
          </div>
          <div className="flex min-w-0 flex-1 flex-col">
            <p className="line-clamp-2 text-[12px] font-semibold leading-tight">{product.name}</p>
            {flavors.length > 1 && (
              <select
                aria-label={`Sabor de ${product.name}`}
                value={chosen}
                onFocus={() => setOfferPaused(true)}
                onChange={(e) => { setOfferPaused(true); setSuggestFlavor((prev) => ({ ...prev, [product.id]: e.target.value })); }}
                className="mt-0.5 min-h-7 w-full rounded-md border border-[var(--border)] bg-white px-1.5 text-[12px] font-medium"
              >
                {flavors.map((f) => (
                  <option key={f} value={f}>
                    {f}
                  </option>
                ))}
              </select>
            )}
            {flavors.length === 1 && flavors[0] && (
              <p className="mt-0.5 text-[12px] font-medium text-[var(--dim)]">Sabor {flavors[0]}</p>
            )}
            <div className="mt-1 flex flex-wrap items-baseline gap-x-1.5 leading-tight">
              {fullPrice > price && (
                <span className="text-[12px] text-[var(--dim)] line-through">{brl(fullPrice)}</span>
              )}
              <span className="font-display text-[14px] font-black text-[#128c4b]">{brl(pix)}</span>
              {pix < price && <span className="text-[11px] font-bold text-[#128c4b]">no Pix</span>}
            </div>
            {unlocksFree && (
              <p className="mt-0.5 flex items-center gap-1 text-[11px] font-extrabold text-[#128c4b]">
                <Check size={12} strokeWidth={3} aria-hidden /> Libera o frete grátis
              </p>
            )}
          </div>
          <button
            type="button"
            onClick={() => {
              setOfferPaused(true);
              addToCart(product, chosen, 1);
            }}
            aria-label={`Adicionar ${product.name}${chosen ? ` sabor ${chosen}` : ""} ao pedido por ${brl(price)}`}
            className="flex h-9 shrink-0 items-center gap-1 self-center rounded-full border-2 border-[#00a651] px-2.5 font-display text-[11.5px] font-extrabold uppercase text-[#00a651] active:bg-[#00a651] active:text-white"
          >
            <Plus size={14} strokeWidth={3} aria-hidden /> Adicionar
          </button>
        </div>
        {offerCount > 1 && (
          <div className="flex justify-center gap-1 pb-1.5" aria-hidden>
            {offerList.map((o, i) => (
              <span key={o.product.id} className={`h-1 rounded-full transition-all ${i === idx ? "w-3 bg-black/60" : "w-1 bg-black/15"}`} />
            ))}
          </div>
        )}
      </section>
    );
  };

  const trustBlock = (
    <ul className="grid grid-cols-2 gap-2 text-[12px] font-semibold leading-tight text-[var(--dim)]">
      <li className="flex items-center gap-1.5">
        <ShieldCheck size={16} className="shrink-0 text-[#128c4b]" aria-hidden />
        Você só paga depois que a loja confirma
      </li>
      <li className="flex items-center gap-1.5">
        <MessageCircle size={16} className="shrink-0 text-[#128c4b]" aria-hidden />
        Atendimento de gente no WhatsApp
      </li>
      <li className="flex items-center gap-1.5">
        <Store size={16} className="shrink-0 text-[#128c4b]" aria-hidden />
        Retirada grátis na loja
      </li>
      <li className="flex items-center gap-1.5">
        <Lock size={16} className="shrink-0 text-[#128c4b]" aria-hidden />
        Seus dados ficam só com a loja
      </li>
    </ul>
  );

  // Barra "Ver resumo" recolhível no topo das etapas (só celular).
  const mobileSummaryToggle = (
    <div className="mb-4 lg:hidden">
      <button
        type="button"
        onClick={() => setSummaryOpen((v) => !v)}
        aria-expanded={summaryOpen}
        className="flex min-h-12 w-full items-center justify-between gap-2 rounded-xl border border-[var(--border)] bg-[var(--space-surface-alt)] px-3.5 text-sm font-bold"
      >
        <span className="flex items-center gap-2">
          <ShoppingCart size={17} aria-hidden />
          {summaryOpen ? "Esconder resumo" : "Ver resumo"} ({items.reduce((n, i) => n + i.line.qty, 0)}{" "}
          {items.reduce((n, i) => n + i.line.qty, 0) === 1 ? "item" : "itens"})
          {summaryOpen ? <ChevronUp size={16} aria-hidden /> : <ChevronDown size={16} aria-hidden />}
        </span>
        <span className="font-display text-base font-black">{brl(grandTotalCents)}</span>
      </button>
      {summaryOpen && <div className="mt-2">{summary}</div>}
    </div>
  );

  // Revisão rápida no pagamento: quem é, pra onde vai, com "Alterar".
  const reviewCard = (
    <div className="divide-y divide-[var(--border)] rounded-xl border border-[var(--border)] text-sm">
      <div className="flex items-start justify-between gap-3 p-3">
        <p className="min-w-0">
          <span className="block text-xs font-bold uppercase text-[var(--dim)]">Contato</span>
          <span className="font-semibold">{name.trim()}</span> · {phone.trim()}
          {emailCfg.on && email.trim() && (
            <span className="block text-[var(--dim)]" style={{ overflowWrap: "anywhere" }}>{email.trim()}</span>
          )}
          {/* Quem já comprou pula a etapa "Seus dados": sem este atalho nunca veria o campo. */}
          {cpfOn &&
            (isValidCpf(cpf) ? (
              <span className="block text-[var(--dim)]">CPF {formatCpf(cpf)}</span>
            ) : returning?.cpfOk && !convidaClube ? null : (
              <button
                type="button"
                onClick={() => {
                  setFormError("");
                  setStep("dados");
                  window.setTimeout(() => document.getElementById("co-cpf")?.focus(), 350);
                }}
                className="block min-h-9 text-sm font-bold text-[#128c4b] underline"
              >
                {convidaClube && pontosPedido > 0 ? `+ Entrar no clube e ganhar ${pontosPedido.toLocaleString("pt-BR")} pontos` : convidaClube ? "+ Entrar no clube de pontos" : "+ Informar CPF (opcional)"}
              </button>
            ))}
        </p>
        <button
          type="button"
          onClick={() => {
            setFormError("");
            setStep("dados");
          }}
          className="min-h-9 shrink-0 text-sm font-bold text-[#128c4b] underline"
        >
          Alterar
        </button>
      </div>
      <div className="flex items-start justify-between gap-3 p-3">
        <p className="min-w-0">
          <span className="block text-xs font-bold uppercase text-[var(--dim)]">
            {delivery === "entrega" ? "Entrega" : "Retirada"}
          </span>
          {delivery === "entrega" ? (
            <>
              {street.trim()}, {addressNumber.trim()}
              {complement.trim() ? ` · ${complement.trim()}` : ""} — {neighborhood.trim()},{" "}
              {city.trim()}/{stateUf.trim().toUpperCase()}
              <span className={`block text-xs font-semibold ${freightLabel === "Grátis" ? "text-[#128c4b]" : "text-[var(--dim)]"}`}>
                Frete: {freightLabel}
                {shippingQuote ? ` · ${shippingQuote.label}` : ""}
              </span>
            </>
          ) : (
            "Retirada na loja, sem custo"
          )}
        </p>
        <button
          type="button"
          onClick={() => {
            setFormError("");
            setStep("entrega");
          }}
          className="min-h-9 shrink-0 text-sm font-bold text-[#128c4b] underline"
        >
          Alterar
        </button>
      </div>
    </div>
  );

  const cartFreteBox = (
    <>
                  {/* Carrinho compacto (estilo Growth, 18/12): aviso de frete numa linha. */}
                  <div className="mt-3 rounded-xl border border-[var(--border)] bg-white px-3 py-2.5">
                    <p className="truncate text-[13px]">
                      {!shipTarget ? (
                        <>Frete combinado no WhatsApp · retirada grátis</>
                      ) : missing > 0 ? (
                        <>
                          {progress >= 80 ? "Falta só" : "Faltam"} <strong>{brl(missing)}</strong> pro <strong>frete grátis</strong> {shipWhere}
                        </>
                      ) : !cepKnown ? (
                        <>
                          <strong>Frete grátis</strong> {shipWhere} · confira com o CEP
                        </>
                      ) : (
                        <span className="font-semibold text-[#128c4b]">
                          ✓ Você ganhou frete grátis {shipWhere}!
                        </span>
                      )}
                    </p>
                    <div
                      className="mt-1.5 h-1.5 overflow-hidden rounded-full bg-white"
                      role="progressbar"
                      aria-label="Progresso pro frete grátis"
                      aria-valuemin={0}
                      aria-valuemax={100}
                      aria-valuenow={Math.round(progress)}
                      data-perto={progress >= 80 && progress < 100 ? "" : undefined}
                    >
                      <div
                        className="h-full rounded-full bg-[#128c4b] transition-[width] duration-300"
                        style={{ width: `${progress}%` }}
                      />
                    </div>
                  </div>
    </>
  );
  const cartTotals = (
    <>
                  <div className="mt-4 flex flex-col gap-1">
                    <p className="flex items-center justify-between">
                      <span className="text-sm text-[var(--dim)]">Subtotal</span>
                      <span className="font-semibold">{brl(subtotalCents + qtyShownCents)}</span>
                    </p>
                    {qtyShownCents > 0 && (
                      <p className="flex items-center justify-between font-semibold text-[#128c4b]">
                        <span className="text-sm">{qtyDiscountLabel}</span>
                        <span>-{brl(qtyShownCents)}</span>
                      </p>
                    )}
                    {appliedCoupon && discountCents > 0 && (
                      <p className="flex items-center justify-between font-semibold text-[#128c4b]">
                        <span className="text-sm">Desconto (cupom {appliedCoupon.code})</span>
                        <span>-{brl(discountCents)}</span>
                      </p>
                    )}
                    <p className="flex items-center justify-between">
                      <span className="text-sm font-semibold">Total</span>
                      <span className="font-display text-2xl font-black">{brl(payableCents)}</span>
                    </p>
                    {(pixDiscountCents > 0 || installmentFor(payableCents, settings)) && (
                      <p className="text-sm">
                        {pixDiscountCents > 0 && (
                          <span className="font-bold text-[#128c4b]">
                            {brl(pixFinalCents)} no Pix
                            {pixSavesCents === pixDiscountCents ? ` (-${settings.paymentConditions.pixDiscountPercent}%)` : ""}
                          </span>
                        )}
                        {pixDiscountCents > 0 && installmentFor(payableCents, settings)
                          ? " · "
                          : ""}
                        {installmentFor(payableCents, settings) && (
                          <span className="font-medium text-[var(--dim)]">
                            ou até {installmentFor(payableCents, settings)?.count}x de{" "}
                            {brl(installmentFor(payableCents, settings)?.valueCents ?? 0)}{" "}
                            sem juros no cartão
                          </span>
                        )}
                      </p>
                    )}
                  </div>
    </>
  );
  // Carrinho na aba lateral estreita: resumo vai embaixo (sem coluna).
  const hasAside = step !== "pronto" && step !== "pedido" && items.length > 0;
  const continueButton = (
    <button
      type="button"
      onClick={goFromCart}
      className="flex min-h-[48px] w-full items-center justify-center gap-2 rounded-xl bg-[var(--button)] font-display text-[15px] font-extrabold uppercase text-white"
    >
      Finalizar compra{" "}
      <ArrowRight size={18} aria-hidden />
    </button>
  );

  return (
    <SheetShell label="Pedido" onClose={onClose} sheetStyle={sheetStyle} wide={hasAside} side>
        <div className="shrink-0 border-b border-[var(--border)] px-4 pb-3 pt-[max(0.75rem,env(safe-area-inset-top))]">
          <div className="flex items-center justify-between gap-2.5">
            <h2 className="flex min-w-0 flex-1 items-center gap-2 font-display text-[17px] font-black leading-tight">
              {stepTitle}
              {step === "pedido" && items.length > 0 && (
                <span className="rounded-full bg-[var(--space-surface-alt)] px-2 py-0.5 font-sans text-[11px] font-bold text-[var(--dim)]">
                  {items.reduce((n, i) => n + i.line.qty, 0)}{" "}
                  {items.reduce((n, i) => n + i.line.qty, 0) === 1 ? "item" : "itens"}
                </span>
              )}
            </h2>
            <div className="flex shrink-0 items-center gap-2">
              {/* Botão de WhatsApp do topo retirado a pedido do Fernando (17/12). */}
              <button
                type="button"
                onClick={onClose}
                aria-label="Fechar pedido"
                className="flex h-10 w-10 items-center justify-center rounded-full bg-[var(--space-surface-alt)] active:scale-95"
              >
                <X size={20} strokeWidth={2.5} aria-hidden />
              </button>
            </div>
          </div>
          {currentStepIndex >= 0 && (
            <ol className="mt-4 flex items-start" aria-label="Etapas do checkout">
              {checkoutSteps.map((s, i) => {
                const done = i < currentStepIndex;
                const current = i === currentStepIndex;
                return (
                  <li key={s.key} className="flex flex-1 items-start last:flex-none">
                    <span className="flex flex-col items-center gap-1">
                      <span
                        className={`flex h-8 w-8 items-center justify-center rounded-full text-sm font-black ${
                          done
                            ? "nx-stepdone bg-[#128c4b] text-white"
                            : current
                              ? "bg-[var(--accent)] text-white"
                              : "bg-[var(--space-surface-alt)] text-[var(--dim)]"
                        }`}
                        aria-current={current ? "step" : undefined}
                      >
                        {done ? <Check size={15} aria-hidden /> : i + 1}
                      </span>
                      <span
                        className={`whitespace-nowrap text-[11px] font-bold ${
                          current ? "text-[var(--text)]" : "text-[var(--dim)]"
                        }`}
                      >
                        {s.label}
                      </span>
                    </span>
                    {i < checkoutSteps.length - 1 && (
                      <span
                        className={`mx-2 mt-4 h-0.5 flex-1 rounded-full ${
                          done ? "nx-stepline bg-[#128c4b]" : "bg-[var(--border)]"
                        }`}
                        aria-hidden
                      />
                    )}
                  </li>
                );
              })}
            </ol>
          )}
        </div>

        <div
          className={`flex min-h-0 flex-1 flex-col ${
            hasAside ? "lg:grid lg:grid-cols-[minmax(0,1fr)_400px]" : ""
          }`}
        >
        <div className="flex min-h-0 flex-1 flex-col lg:h-full">
        {formError && step !== "pronto" && (
          <div className="shrink-0 px-5 pt-3 lg:px-8">{formErrorBanner}</div>
        )}

        <div ref={scrollRef} className={`min-h-0 flex-1 overflow-y-auto px-5 py-4 lg:px-8 lg:py-6 ${step === "pedido" && items.length > 0 ? "bg-[#f4f4f2]" : ""}`}>
          {step !== "pedido" && step !== "pronto" && items.length > 0 && mobileSummaryToggle}
          {step === "pedido" && (
            <>
              {items.length === 0 && (
                <p className="py-8 text-center text-[var(--dim)]">
                  Seu pedido está vazio. Toque num produto, escolha o sabor e a quantidade e adicione aqui.
                </p>
              )}
              {items.map(({ line, product }, itemIndex) => {
                const image = flavorImage(product, line.flavor);
                return (
                  <SwipeRow key={line.key} hint={swipeHint && itemIndex === 0} onRemove={() => removeWithUndo(line, product.name)}>
                  <div className="mb-2.5 rounded-xl border border-[var(--border)] bg-white p-2.5">
                    <div className="flex items-start gap-2.5">
                      <div className="shrink-0 overflow-hidden rounded-lg bg-white" style={{ width: 52, height: 52 }}>
                        {image ? (
                          <img src={image} alt="" className="h-full w-full object-contain" />
                        ) : (
                          <div className="flex h-full w-full items-center justify-center bg-[var(--space-surface-alt)]">
                            <Package size={22} className="text-[var(--dim)]" aria-hidden />
                          </div>
                        )}
                      </div>
                      <div className="min-w-0 flex-1">
                        <div className="flex items-start gap-1">
                          <p className="line-clamp-2 min-w-0 flex-1 text-[14px] font-bold leading-tight">{product.name}</p>
                          <button
                            type="button"
                            onClick={() => removeWithUndo(line, product.name)}
                            aria-label={`Remover ${product.name}${line.flavor ? ` sabor ${line.flavor}` : ""} do pedido`}
                            className="-mr-1 -mt-1 flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-[var(--dim)] active:bg-[var(--space-surface-alt)]"
                          >
                            <Trash2 size={17} aria-hidden />
                          </button>
                        </div>
                        {line.flavor && (
                          <span className="mt-1 inline-block rounded-md bg-[var(--space-surface-alt)] px-1.5 py-0.5 text-[12px]">
                            Sabor: <strong>{line.flavor}</strong>
                          </span>
                        )}
                        {appliedCoupon?.skus && couponWins && (
                          <span
                            className={`mt-1 flex items-center gap-1 text-[12px] font-bold ${
                              couponCovers(product) ? "text-[#128c4b]" : "text-[var(--dim)]"
                            }`}
                          >
                            {couponCovers(product) ? (
                              <>
                                <TicketPercent size={14} aria-hidden />{" "}
                                {appliedCoupon.discountType === "percent" ? `${pctLabel(couponPctOf(product, appliedCoupon.discountValue, appliedCoupon.pcts))} do cupom` : "Entra no cupom"}
                              </>
                            ) : (
                              "Fora do cupom, preço normal"
                            )}
                          </span>
                        )}
                        <div className="mt-2 flex flex-wrap items-center justify-between gap-1">
                          <QuantityStepper
                            qty={line.qty}
                            onChange={(next) => setLineQty(line.key, next)}
                            labelSuffix={`${product.name}${line.flavor ? ` sabor ${line.flavor}` : ""}`}
                            plusDisabled={(() => {
                              const stock = flavorStock(product, line.flavor);
                              return stock !== null && line.qty >= stock;
                            })()}
                          />
                          <div className="whitespace-nowrap text-right leading-tight" style={{ marginLeft: "auto" }}>
                            {(() => {
                              const baseCents = linePrice(product, line.flavor) * line.qty;
                              const lineCents =
                                appliedCoupon?.skus && appliedCoupon.discountType === "percent" && couponWins && couponCovers(product)
                                  ? baseCents - Math.round((baseCents * couponPctOf(product, appliedCoupon.discountValue, appliedCoupon.pcts)) / 100)
                                  : baseCents;
                              const plainCents = effectivePrice(product, line.flavor) * line.qty;
                              const linePixCents = couponBlocksPix ? lineCents : lineCents - pixDiscountFor(lineCents, settings);
                              return (
                                <>
                                  <p className="text-[12px] text-[var(--dim)]">
                                    {lineCents < plainCents ? (
                                      <span className="line-through">{brl(plainCents)}</span>
                                    ) : linePixCents < lineCents ? (
                                      brl(lineCents)
                                    ) : null}
                                  </p>
                                  <p className="font-display text-[16px] font-black text-[#128c4b]">
                                    {brl(linePixCents)}
                                    {linePixCents < lineCents && (
                                      <span className="ml-0.5 font-sans text-[10px] font-bold">Pix</span>
                                    )}
                                  </p>
                                </>
                              );
                            })()}
                          </div>
                        </div>
                      </div>
                    </div>
                    {(() => {
                      // Leve mais, pague menos: mostra o desconto já
                      // ganho e quanto falta pro próximo degrau.
                      const tiers = qtyTiersFor(product, line.flavor);
                      if (tiers.length === 0) return null;
                      const units = productUnitsInCart(cart, product.id);
                      const pct = qtyPercentFor(product, units, line.flavor);
                      const next = tiers.find((t) => t.min > units);
                      const stock = flavorStock(product, line.flavor);
                      const canMore = stock === null || line.qty < stock;
                      if (!pct && !next) return null;
                      if (couponWins && couponCovers(product))
                        return (
                          <p className="mt-2 rounded-lg bg-[var(--space-surface-alt)] px-2.5 py-1.5 text-[12px] leading-snug text-[var(--dim)]">
                            Com o cupom {appliedCoupon?.code} (que dá mais desconto), o "leve mais, pague menos" não soma.
                          </p>
                        );
                      return (
                        <div className="mt-2 flex items-center gap-2 rounded-lg bg-[#fff6d6] px-2.5 py-1.5 text-[12.5px] leading-snug text-[#5c4300]">
                          <TicketPercent size={15} className="shrink-0 text-[#d90429]" aria-hidden />
                          <span className="min-w-0 flex-1">
                            {pct > 0 && <strong className="block">Você ganhou {pct}% OFF levando {units}. </strong>}
                            {next && canMore
                              ? (() => {
                                  // Economia a mais (no Pix) se levar até o próximo degrau.
                                  const unit = effectivePrice(product, line.flavor);
                                  const pixF = settings.paymentConditions.visible ? 1 - settings.paymentConditions.pixDiscountPercent / 100 : 1;
                                  const extra = Math.round(unit * next.min * (next.pct / 100) * pixF - unit * units * (pct / 100) * pixF);
                                  const add = next.min - units;
                                  return (
                                    <>
                                      Leve mais {add} e economize <strong>{brl(extra)}</strong>
                                    </>
                                  );
                                })()
                              : null}
                          </span>
                          {next && canMore && (
                            <button
                              type="button"
                              onClick={() => setLineQty(line.key, line.qty + (next.min - units))}
                              className="shrink-0 rounded-full bg-[#d90429] px-2.5 py-1 text-[12px] font-extrabold text-white active:scale-95"
                            >
                              + {next.min - units}
                            </button>
                          )}
                        </div>
                      );
                    })()}
                  </div>
                  </SwipeRow>
                );
              })}
              {removed && (
                <div className="nx-undo" role="status">
                  <span>Item removido</span>
                  <button
                    type="button"
                    onClick={() => {
                      window.clearTimeout(removedTimer.current);
                      restoreLine?.(removed.line, removed.index);
                      setRemoved(null);
                    }}
                  >
                    Desfazer
                  </button>
                </div>
              )}
              {items.length > 0 && (
                <>
                  {cartFreteBox}
                  <div>
                    {/* Cupom só no pagamento (Fernando, 19/12/2026): carrinho mais limpo. */}
                    {cartTotals}
                  </div>
                </>
              )}
            </>
          )}

          {step === "dados" && (
            <form
              // noValidate: quem avisa o que faltou é a validação
              // em português da loja (rola até o campo), não a
              // bolhinha nativa do navegador em inglês.
              noValidate
              onSubmit={(e) => {
                e.preventDefault();
                if (validateDados()) setStep("entrega");
              }}
              className="flex flex-col gap-4"
            >
              {returning ? (
                <div className="flex items-center justify-between gap-3 rounded-xl bg-[#f2faf5] p-3 text-sm">
                  <p className="min-w-0">
                    <strong>Que bom te ver de novo, {returning.name.split(" ")[0]}!</strong> Seus dados
                    do último pedido já estão aqui.
                  </p>
                  <button
                    type="button"
                    onClick={forgetCustomer}
                    className="min-h-9 shrink-0 text-sm font-bold text-[var(--dim)] underline"
                  >
                    Não é você?
                  </button>
                </div>
              ) : (
                <p className="text-sm text-[var(--dim)]">
                  {emailCfg.on
                    ? "Seu nome, celular e e-mail. É rapidinho — depois vem a entrega e o pagamento."
                    : "Só seu nome e celular. É rapidinho — depois vem a entrega e o pagamento."}
                </p>
              )}
              <div>
                <label htmlFor="co-name" className="text-base font-bold">Seu nome</label>
                <input
                  {...FIELDS.placeOrder.customerName}
                  id="co-name"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="Ex.: Maria Silva"
                  className="mt-1.5 min-h-[52px] w-full rounded-2xl border-2 border-[var(--border)] px-4 py-3 text-base outline-none focus:border-black"
                />
              </div>
              <div>
                <label htmlFor="co-phone" className="text-base font-bold">Seu celular (WhatsApp)</label>
                <input
                  {...FIELDS.placeOrder.customerPhone}
                  id="co-phone"
                  type="tel"
                  inputMode="tel"
                  autoComplete="tel"
                  value={phone}
                  onChange={(e) => setPhone(formatPhoneBR(e.target.value))}
                  placeholder="Ex.: (81) 99999-9999"
                  className="mt-1.5 min-h-[52px] w-full rounded-2xl border-2 border-[var(--border)] px-4 py-3 text-base outline-none focus:border-black"
                />
                <p className="mt-1 text-xs text-[var(--dim)]">
                  É por esse número que a loja confirma o pedido e avisa sobre a entrega. Sem spam.
                </p>
              </div>
              {emailCfg.on && (
                <div>
                  <label htmlFor="co-email" className="text-base font-bold">
                    Seu e-mail{!emailCfg.required && <span className="font-normal text-[var(--dim)]"> (opcional)</span>}
                  </label>
                  <input
                    id="co-email"
                    name="email"
                    type="email"
                    inputMode="email"
                    autoComplete="email"
                    autoCapitalize="none"
                    spellCheck={false}
                    value={email}
                    onChange={(e) => setEmail(e.target.value.replace(/\s/g, ""))}
                    placeholder="Ex.: maria@gmail.com"
                    className="mt-1.5 min-h-[52px] w-full rounded-2xl border-2 border-[var(--border)] px-4 py-3 text-base outline-none focus:border-black"
                  />
                  <p className="mt-1 text-xs text-[var(--dim)]">
                    Pra receber o resumo do pedido e avisos da sua compra.
                  </p>
                </div>
              )}
              {cpfOn && (
                <div>
                  <label htmlFor="co-cpf" className="text-base font-bold">
                    Seu CPF<span className="font-normal text-[var(--dim)]"> (opcional)</span>
                  </label>
                  <input
                    id="co-cpf"
                    name="cpf"
                    inputMode="numeric"
                    autoComplete="off"
                    value={cpf}
                    onChange={(e) => {
                      setCpf(formatCpf(e.target.value));
                      setFormError("");
                    }}
                    placeholder={returning?.cpfOk ? "Você já informou" : "000.000.000-00"}
                    className="mt-1.5 min-h-[52px] w-full rounded-2xl border-2 border-[var(--border)] px-4 py-3 text-base outline-none focus:border-black"
                  />
                  <p className="mt-1 text-xs text-[var(--dim)]">
                    {convidaClube && pontosPedido > 0 ? `Entre no ${clube!.nome}: esta compra já rende ${pontosPedido.toLocaleString("pt-BR")} pontos.` : cpfCfg.hint}
                  </p>
                </div>
              )}
              {convidaClube && <QueroParticipar r={clube!} marcado={querClube} onChange={(v) => { setQuerClube(v); setFormError(""); }} />}
              <button
                type="submit"
                className="flex min-h-[56px] w-full items-center justify-center gap-2 rounded-full bg-[var(--button)] font-display text-base font-extrabold uppercase text-white"
              >
                Continuar <ArrowRight size={18} aria-hidden />
              </button>
              <button
                type="button"
                onClick={() => {
                  setFormError("");
                  setStep("pedido");
                }}
                className="flex min-h-12 w-full items-center justify-center gap-1 rounded-full border-2 border-black font-display text-sm font-extrabold uppercase"
              >
                <ChevronLeft size={17} aria-hidden /> Voltar ao pedido
              </button>
              {helpLink}
            </form>
          )}

          {step === "entrega" && (
            <form
              noValidate
              onSubmit={(e) => {
                e.preventDefault();
                if (validateEntrega()) setStep("pagamento");
              }}
              className="flex flex-col gap-4"
            >
              <fieldset>
                <legend className="text-base font-bold">Como você quer receber?</legend>
                <div
                  className={`mt-2 grid gap-2 ${
                    settings.deliveryEnabled && settings.pickupEnabled
                      ? "grid-cols-2"
                      : "grid-cols-1"
                  }`}
                >
                  {settings.deliveryEnabled && (
                  <button
                    type="button"
                    onClick={() => setDelivery("entrega")}
                    aria-pressed={delivery === "entrega"}
                    className={`flex min-h-[64px] flex-col items-center justify-center gap-1 rounded-2xl border-2 px-3 py-3 font-bold ${
                      delivery === "entrega" ? "border-black bg-black text-white" : "border-[var(--border)]"
                    }`}
                  >
                    <span className="flex items-center gap-2">
                      <Truck size={19} aria-hidden /> Entrega
                    </span>
                    <span className={`text-xs font-medium ${delivery === "entrega" ? "text-white/70" : "text-[var(--dim)]"}`}>
                      Receba em casa
                    </span>
                  </button>
                  )}
                  {settings.pickupEnabled && (
                  <button
                    type="button"
                    onClick={() => setDelivery("retirada")}
                    aria-pressed={delivery === "retirada"}
                    className={`flex min-h-[64px] flex-col items-center justify-center gap-1 rounded-2xl border-2 px-3 py-3 font-bold ${
                      delivery === "retirada" ? "border-black bg-black text-white" : "border-[var(--border)]"
                    }`}
                  >
                    <span className="flex items-center gap-2">
                      <Store size={19} aria-hidden /> Retirada
                    </span>
                    <span className={`text-xs font-medium ${delivery === "retirada" ? "text-white/70" : "text-[var(--dim)]"}`}>
                      Pegue na loja
                    </span>
                  </button>
                  )}
                </div>
              </fieldset>
              {delivery === "entrega" && (
                <>
                  <div>
                    <label htmlFor="co-cep" className="text-base font-bold">CEP</label>
                    <input
                      {...FIELDS.placeOrder.cep}
                      id="co-cep"
                      inputMode="numeric"
                      autoComplete="postal-code"
                      value={cep}
                      onChange={(e) => handleCepChange(e.target.value)}
                      placeholder="Ex.: 54400-000"
                      aria-describedby="cep-status"
                      className="mt-1.5 min-h-[52px] w-full rounded-2xl border-2 border-[var(--border)] px-4 py-3 text-base outline-none focus:border-black"
                    />
                    <p id="cep-status" role="status" className="mt-1 text-xs text-[var(--dim)]">
                      {cepStatus === "loading" && "Buscando seu endereço pelo CEP…"}
                      {cepStatus === "found" && (
                        <span className="flex items-start gap-1 font-medium text-[#128c4b]">
                          <Check size={13} className="mt-0.5 shrink-0" aria-hidden />
                          <span>
                            {cepFoundSummary ? `${cepFoundSummary}. ` : "Endereço encontrado. "}
                            Só falta o número{street ? "" : " e a rua"} — e o complemento, se
                            tiver. Se algo estiver diferente, é só corrigir aqui embaixo.
                          </span>
                        </span>
                      )}
                      {cepStatus === "notfound" &&
                        "Não achei esse CEP. Confira os números ou preencha o endereço aqui embaixo."}
                      {cepStatus === "error" &&
                        "Não deu pra buscar pelo CEP agora. Preencha o endereço aqui embaixo que o pedido segue normal."}
                      {cepStatus === "idle" &&
                        "Digite o CEP que a gente preenche rua, bairro, cidade e UF pra você."}
                    </p>
                  </div>
                  <div>
                    <label htmlFor="co-street" className="text-base font-bold">Rua / avenida</label>
                    <input
                      {...FIELDS.placeOrder.street}
                      id="co-street"
                      autoComplete="street-address"
                      value={street}
                      onChange={(e) => setStreet(e.target.value)}
                      placeholder="Ex.: Av. Bernardo Vieira de Melo"
                      className="mt-1.5 min-h-[52px] w-full rounded-2xl border-2 border-[var(--border)] px-4 py-3 text-base outline-none focus:border-black"
                    />
                  </div>
                  <div className="grid grid-cols-[1fr_2fr] gap-3">
                    <div>
                      <label htmlFor="co-number" className="text-base font-bold">Número</label>
                      <input
                        {...FIELDS.placeOrder.addressNumber}
                        id="co-number"
                        inputMode="numeric"
                        value={addressNumber}
                        onChange={(e) => setAddressNumber(e.target.value)}
                        placeholder="Ex.: 1234"
                        className="mt-1.5 min-h-[52px] w-full rounded-2xl border-2 border-[var(--border)] px-4 py-3 text-base outline-none focus:border-black"
                      />
                    </div>
                    <div>
                      <label htmlFor="co-complement" className="text-sm font-semibold">
                        Complemento <span className="font-normal text-[var(--dim)]">(opcional)</span>
                      </label>
                      <input
                        {...FIELDS.placeOrder.complement}
                        id="co-complement"
                        value={complement}
                        onChange={(e) => setComplement(e.target.value)}
                        placeholder="Apto, bloco, casa…"
                        className="mt-1.5 min-h-[52px] w-full rounded-2xl border-2 border-[var(--border)] px-4 py-3 text-base outline-none focus:border-black"
                      />
                    </div>
                  </div>
                  <div>
                    <label htmlFor="co-neighborhood" className="text-base font-bold">Bairro</label>
                    <input
                      {...FIELDS.placeOrder.neighborhood}
                      id="co-neighborhood"
                      value={neighborhood}
                      onChange={(e) => setNeighborhood(e.target.value)}
                      placeholder="Ex.: Candeias"
                      className="mt-1.5 min-h-[52px] w-full rounded-2xl border-2 border-[var(--border)] px-4 py-3 text-base outline-none focus:border-black"
                    />
                    <div
                      className="mt-3 rounded-2xl bg-[var(--space-surface-alt)] p-3.5 text-sm"
                      aria-live="polite"
                    >
                      <p className="flex items-center gap-1.5 font-bold">
                        <Truck size={16} className="text-[#128c4b]" aria-hidden /> Frete da sua entrega
                      </p>
                      <p className="mt-1">O frete depende da distância até a loja:</p>
                      <ShippingBandsList settings={settings} activeId={shippingQuote?.band?.id ?? null} />
                      {neighborhood.trim() || distanceKm !== null ? (
                        <p className="mt-2 font-semibold">
                          {shippingQuote?.status === "free" && (
                            <span className="text-[#128c4b]">
                              Seu pedido já ganhou frete grátis ({shippingQuote.label}).
                            </span>
                          )}
                          {shippingQuote?.status === "fee" && (
                            <>
                              Frete de {brl(shippingFeeCents)} ({shippingQuote.label.replace(/^./, (c) => c.toLowerCase())})
                              {shippingQuote.missingCents > 0 &&
                              shippingQuote.band?.freeAboveCents != null
                                ? ` — faltam ${brl(shippingQuote.missingCents)} pro frete grátis a partir de ${brl(shippingQuote.band.freeAboveCents)}.`
                                : "."}
                            </>
                          )}
                          {shippingQuote?.status === "to-confirm" && (
                            <>
                              Frete a confirmar no WhatsApp ({shippingQuote.label})
                              {shippingQuote.missingCents > 0 &&
                              shippingQuote.band?.freeAboveCents != null
                                ? ` — faltam ${brl(shippingQuote.missingCents)} pro frete grátis a partir de ${brl(shippingQuote.band.freeAboveCents)}.`
                                : ". A loja confirma o valor antes de fechar, sem surpresa."}
                            </>
                          )}
                        </p>
                      ) : (
                        <p className="mt-2 text-[13px] text-[var(--dim)]">
                          Digite o CEP que a gente já mostra aqui se o frete sai grátis, a
                          taxa da sua faixa ou se fica a confirmar no WhatsApp.
                        </p>
                      )}
                    </div>
                  </div>
                  <div className="grid grid-cols-[2fr_1fr] gap-3">
                    <div>
                      <label htmlFor="co-city" className="text-base font-bold">Cidade</label>
                      <input
                        {...FIELDS.placeOrder.city}
                        id="co-city"
                        autoComplete="address-level2"
                        value={city}
                        onChange={(e) => setCity(e.target.value)}
                        placeholder="Ex.: Jaboatão dos Guararapes"
                        className="mt-1.5 min-h-[52px] w-full rounded-2xl border-2 border-[var(--border)] px-4 py-3 text-base outline-none focus:border-black"
                      />
                    </div>
                    <div>
                      <label htmlFor="co-state" className="text-base font-bold">UF</label>
                      <input
                        {...FIELDS.placeOrder.state}
                        id="co-state"
                        autoComplete="address-level1"
                        value={stateUf}
                        onChange={(e) => setStateUf(e.target.value.toUpperCase().slice(0, 2))}
                        placeholder="PE"
                        className="mt-1.5 min-h-[52px] w-full rounded-2xl border-2 border-[var(--border)] px-4 py-3 text-base outline-none focus:border-black uppercase"
                      />
                    </div>
                  </div>
                  <div>
                    <label htmlFor="co-reference" className="text-sm font-semibold">
                      Ponto de referência <span className="font-normal text-[var(--dim)]">(opcional)</span>
                    </label>
                    <input
                      {...FIELDS.placeOrder.reference}
                      id="co-reference"
                      value={reference}
                      onChange={(e) => setReference(e.target.value)}
                      placeholder="Ex.: Em frente à academia, portão preto…"
                      className="mt-1.5 min-h-[52px] w-full rounded-2xl border-2 border-[var(--border)] px-4 py-3 text-base outline-none focus:border-black"
                    />
                  </div>
                </>
              )}

              {delivery === "retirada" && (
                <div className="rounded-2xl bg-[var(--space-surface-alt)] p-4 text-sm">
                  <p className="flex items-start gap-2">
                    <MapPin size={17} className="mt-0.5 shrink-0 text-[var(--accent)]" aria-hidden />
                    <span>
                      <strong>Retirada na loja</strong>
                      <span className="block">
                        {(settings as Settings & { pickupAddress?: string }).pickupAddress ||
                          "Candeias, Jaboatão dos Guararapes/PE"}
                      </span>
                    </span>
                  </p>
                  <p className="mt-2 flex items-start gap-2">
                    <Clock size={16} className="mt-0.5 shrink-0 text-[var(--dim)]" aria-hidden />
                    <span>
                      {settings.openingHours.trim()
                        ? `${settings.openingHours} · a loja avisa no WhatsApp quando estiver separado.`
                        : "A loja confirma o horário com você no WhatsApp."}
                    </span>
                  </p>
                  <a
                    href={`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(
                      (settings as Settings & { pickupAddress?: string }).pickupAddress ||
                        "Dr. Giga Suplementos Candeias Jaboatão",
                    )}`}
                    target="_blank"
                    rel="noopener"
                    className="mt-3 inline-flex min-h-10 items-center gap-1.5 rounded-full border-2 border-black bg-white px-4 font-bold"
                  >
                    <MapPin size={15} aria-hidden /> Ver no mapa
                  </a>
                </div>
              )}
              <button
                type="submit"
                className="flex min-h-[56px] w-full items-center justify-center gap-2 rounded-full bg-[var(--button)] font-display text-base font-extrabold uppercase text-white"
              >
                Continuar <ArrowRight size={18} aria-hidden />
              </button>
              <button
                type="button"
                onClick={() => {
                  setFormError("");
                  setStep("dados");
                }}
                className="flex min-h-12 w-full items-center justify-center gap-1 rounded-full border-2 border-black font-display text-sm font-extrabold uppercase"
              >
                <ChevronLeft size={17} aria-hidden /> Voltar
              </button>
              {helpLink}
            </form>
          )}

          {step === "pagamento" && (
            <form noValidate onSubmit={submit} className="flex flex-col gap-4">
              {stockNotice}
              {reviewCard}
              {/* Só quando falta pouco pro frete grátis (até R$ 60): antes
                  chegava a sugerir whey de R$ 256 pra poupar R$ 30 de
                  frete, e empurrava o ENVIAR pra baixo. */}
              {delivery === "entrega" && shipTarget && missingPixFinal > 0 && missingPixFinal <= 6000 && completeOrderRail(true)}
              {clube && contaClube && contaClube.credito > 0 && (
                <UsarCredito r={clube} usa={usaCredito && !creditoMotivo} onChange={setUsaCredito} pontos={creditoPode.pontos} centavos={creditoPode.centavos} saldo={contaClube.saldo} motivo={creditoMotivo} />
              )}
              <fieldset>
                <legend className="text-base font-bold">Como você quer pagar?</legend>
                <div className="mt-2 flex flex-col gap-2">
                  {paymentOptions.map((option) => {
                    const Icon = option.icon;
                    const selected = payment === option.key;
                    const methodTotal = totalForMethod(option.key);
                    const amount =
                      (option.key === "cartao" || option.key === "online") && maxInstallments > 1
                        ? `${maxInstallments}x de ${brl(Math.round(methodTotal / maxInstallments))}`
                        : brl(methodTotal);
                    const best = option.key === "pix" && pixDiscountCents > 0;
                    const saves = hasCashDiscount(option.key) && pixDiscountCents > 0;
                    return (
                      <button
                        key={option.key}
                        type="button"
                        onClick={() => setPayment(option.key)}
                        aria-pressed={selected}
                        className={`relative flex min-h-[68px] items-center gap-3 rounded-2xl border-2 px-3.5 py-3 text-left ${
                          selected ? "border-black bg-black text-white" : "border-[var(--border)] bg-white"
                        }`}
                      >
                        <span
                          aria-hidden
                          className={`flex h-5 w-5 shrink-0 items-center justify-center rounded-full border-2 ${
                            selected ? "border-white" : "border-[var(--dim)]"
                          }`}
                        >
                          {selected && <span className="h-2.5 w-2.5 rounded-full bg-white" />}
                        </span>
                        <span className="min-w-0 flex-1">
                          <span className="flex flex-wrap items-center gap-x-2 gap-y-1 font-bold">
                            <span className="flex items-center gap-2">
                              <Icon size={18} className="shrink-0" aria-hidden /> {option.label}
                            </span>
                            {best && (
                              <span className="rounded-full bg-[#128c4b] px-2 py-0.5 text-[10px] font-extrabold uppercase text-white">
                                Mais vantajoso
                              </span>
                            )}
                          </span>
                          <span className={`mt-0.5 block text-xs ${selected ? "text-white/70" : "text-[var(--dim)]"}`}>
                            {option.hint}
                          </span>
                        </span>
                        <span
                          className={`shrink-0 text-right font-display text-[15px] font-black leading-tight ${
                            saves && !selected ? "text-[#128c4b]" : ""
                          }`}
                        >
                          {amount}
                          {(option.key === "cartao" || option.key === "online") && maxInstallments > 1 && (
                            <span className={`block text-[11px] font-semibold ${selected ? "text-white/70" : "text-[var(--dim)]"}`}>
                              sem juros
                            </span>
                          )}
                          {saves && (
                            <span className={`block text-[11px] font-bold ${selected ? "text-white/80" : "text-[#128c4b]"}`}>
                              economiza {brl(pixSavesCents)}
                            </span>
                          )}
                        </span>
                      </button>
                    );
                  })}
                </div>
                {payment === "online" && (
                  <p className="mt-2 rounded-xl bg-[var(--space-surface-alt)] p-3 text-[13px]">
                    Você escolhe as parcelas na página segura de pagamento e volta pra cá com o pedido
                    confirmado. Até {maxInstallments}x sem juros.
                  </p>
                )}
                {payment === "pix" && pixDiscountCents > 0 && (
                  <p className="mt-2 rounded-xl bg-[#e9f7ee] p-3 text-[13px] font-semibold text-[#0d6b38]">
                    Você economiza <CountUpBrl cents={pixDiscountCents} /> pagando no Pix (
                    {settings.paymentConditions.pixDiscountPercent}% de desconto já
                    aplicado no total abaixo). {PAG_ONLINE ? "O QR Code aparece na hora e o pedido é confirmado sozinho." : "A loja envia a chave no WhatsApp."}
                  </p>
                )}
                {payment === "dinheiro" && pixDiscountCents > 0 && (
                  <p className="mt-2 rounded-xl bg-[#e9f7ee] p-3 text-[13px] font-semibold text-[#0d6b38]">
                    Você economiza <CountUpBrl cents={pixDiscountCents} /> pagando em dinheiro (
                    {settings.paymentConditions.pixDiscountPercent}% de desconto já
                    aplicado no total abaixo).
                  </p>
                )}
                {payment === "cartao" && maxInstallments > 1 && (
                  <div className="mt-3">
                    <p className="text-sm font-semibold" id="co-installments-label">
                      Parcelas sem juros
                    </p>
                    <div
                      className="mt-2 grid grid-cols-3 gap-2"
                      role="group"
                      aria-labelledby="co-installments-label"
                    >
                      {Array.from({ length: maxInstallments }, (_, i) => i + 1).map(
                        (count) => {
                          const selected = chosenInstallments === count;
                          const value = Math.round(grandTotalCents / count);
                          return (
                            <button
                              key={count}
                              type="button"
                              onClick={() => setInstallments(count)}
                              aria-pressed={selected}
                              aria-label={
                                count === 1
                                  ? `Pagar em 1 vez de ${brl(value)} no cartão`
                                  : `Parcelar em ${count} vezes de ${brl(value)} sem juros no cartão`
                              }
                              className={`flex min-h-[56px] flex-col items-center justify-center rounded-2xl border-2 px-2 py-2 text-center ${
                                selected
                                  ? "border-black bg-black text-white"
                                  : "border-[var(--border)]"
                              }`}
                            >
                              <span className="font-display text-[15px] font-extrabold leading-tight">
                                {count}x de {brl(value)}
                              </span>
                              <span
                                className={`text-[11px] font-semibold ${
                                  selected ? "text-white/70" : "text-[var(--dim)]"
                                }`}
                              >
                                {count === 1 ? "à vista" : "sem juros"}
                              </span>
                            </button>
                          );
                        },
                      )}
                    </div>
                  </div>
                )}
                {payment === "dinheiro" && (
                  <div className="mt-3">
                    <label htmlFor="co-change" className="text-sm font-semibold">
                      Troco para quanto? <span className="font-normal text-[var(--dim)]">(opcional)</span>
                    </label>
                    <input
                      id="co-change"
                      inputMode="decimal"
                      value={changeFor}
                      onChange={(e) => setChangeFor(e.target.value)}
                      placeholder="Ex.: 200,00 — deixa vazio se não precisar de troco"
                      className="mt-1.5 min-h-[52px] w-full rounded-2xl border-2 border-[var(--border)] px-4 py-3 text-base outline-none focus:border-black"
                    />
                  </div>
                )}
              </fieldset>

              <div>
                <label htmlFor="co-notes" className="text-sm font-semibold">
                  Observações do pedido <span className="font-normal text-[var(--dim)]">(opcional)</span>
                </label>
                <textarea
                  {...FIELDS.placeOrder.notes}
                  id="co-notes"
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  placeholder="Ex.: Entregar depois das 18h, ligar quando chegar…"
                  rows={3}
                  className="mt-1.5 min-h-[52px] w-full rounded-2xl border-2 border-[var(--border)] px-4 py-3 text-base outline-none focus:border-black"
                />
              </div>

              {couponField("pagamento")}

              <div className="lg:hidden">{summary}</div>

              {clube && noClube && pontosPedido > 0 && <RendePontos pontos={pontosPedido} carencia={clube.carencia} retirada={delivery === "retirada"} />}

              {orderWhatsappUrl && payOnline ? payButton() : orderWhatsappUrl ? (
                // Link de verdade, com a mensagem do pedido já na
                // URL e atualizada ao digitar: tocar abre o
                // WhatsApp direto, sem depender de window.open nem
                // de resposta do servidor (bloqueados em navegador
                // interno/iframe — era o "não finaliza" do tester).
                // Se faltar preenchimento, o toque é segurado e a
                // tela rola até o campo que falta.
                <a
                  id="co-send-whatsapp"
                  href={orderWhatsappUrl}
                  {...whatsappLinkProps()}
                  onClick={handleOrderLinkClick}
                  className="flex min-h-[56px] w-full items-center justify-center gap-2 rounded-full bg-[#1fa855] font-display text-base font-extrabold uppercase text-white"
                >
                  <MessageCircle size={19} aria-hidden />
                  Enviar pedido pelo WhatsApp
                </a>
              ) : (
                <button
                  type="submit"
                  disabled={placeOrder.isPending}
                  className="flex min-h-[56px] w-full items-center justify-center gap-2 rounded-full bg-[#1fa855] font-display text-base font-extrabold uppercase text-white disabled:opacity-60"
                >
                  <MessageCircle size={19} aria-hidden />
                  {placeOrder.isPending ? "Registrando…" : "Confirmar pedido"}
                </button>
              )}
              {orderWhatsappUrl && (
                <details className="rounded-2xl border-2 border-dashed border-[var(--border)] px-4 py-2 text-left">
                  <summary className="flex min-h-11 cursor-pointer items-center font-display text-sm font-extrabold uppercase">
                    Se o WhatsApp não abriu
                  </summary>
                  <div className="pb-3">
                    <p className="text-sm text-[var(--dim)]">
                      Copie o texto do pedido e cole na conversa com a loja no WhatsApp — vai tudo
                      prontinho, igual ao botão verde.
                    </p>
                    <button
                      type="button"
                      onClick={() => void copyOrderText(orderMessage, true)}
                      aria-label="Copiar texto do pedido"
                      className="mt-3 flex min-h-12 w-full items-center justify-center gap-2 rounded-full border-2 border-black font-display text-sm font-extrabold uppercase"
                    >
                      <Copy size={17} aria-hidden />
                      {copyStatus === "copiado" ? "Pedido copiado!" : "Copiar pedido"}
                    </button>
                    {copyStatus === "erro" && (
                      <p role="alert" className="mt-2 text-sm font-bold text-[var(--accent)]">
                        Não deu pra copiar sozinho — o texto abaixo já está selecionado: segura nele
                        e toca em Copiar.
                      </p>
                    )}
                    <label htmlFor="co-order-text" className="sr-only">
                      Texto do pedido pra copiar
                    </label>
                    <textarea
                      ref={orderTextRef}
                      id="co-order-text"
                      readOnly
                      value={orderMessage}
                      rows={6}
                      onFocus={(e) => e.target.select()}
                      className="mt-3 w-full rounded-xl border border-[var(--border)] bg-[var(--space-surface-alt)] px-3 py-2.5 text-[13px] leading-relaxed"
                    />
                  </div>
                </details>
              )}
              <button
                type="button"
                onClick={() => {
                  setFormError("");
                  setStep("entrega");
                }}
                className="flex min-h-12 w-full items-center justify-center gap-1 rounded-full border-2 border-black font-display text-sm font-extrabold uppercase"
              >
                <ChevronLeft size={17} aria-hidden /> Voltar
              </button>
              {helpLink}
            </form>
          )}

          {step === "pronto" && result && (
            <div className="py-2 text-center">
              <span className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-[#128c4b] text-white">
                <Check size={26} aria-hidden />
              </span>
              <p className="mt-3 font-display text-lg font-extrabold uppercase">Pedido #{result.orderId} pronto</p>
              <p className="mx-auto mt-1 max-w-sm text-sm text-[var(--dim)]">
                Total: <strong className="text-[var(--text)]">{brl(result.totalCents)}</strong>
                {result.couponCode && result.discountCents > 0
                  ? ` (cupom ${result.couponCode}: -${brl(result.discountCents)})`
                  : ""}
                {result.pixDiscountCents > 0
                  ? ` (${payment === "dinheiro" ? "dinheiro" : "Pix"} ${result.pixDiscountPercent}%: -${brl(result.pixDiscountCents)})`
                  : ""}
                {result.installments > 1
                  ? ` em ${result.installments}x de ${brl(result.installmentCents)} sem juros`
                  : ""}
                {result.shippingStatus === "free"
                  ? ` · frete grátis (${result.shippingLabel})`
                  : result.shippingStatus === "fee"
                    ? ` · frete de ${brl(result.shippingFeeCents)} (${result.shippingLabel})`
                    : result.shippingStatus === "to-confirm"
                      ? ` · frete a confirmar no WhatsApp (${result.shippingLabel})`
                      : " · retirada na loja"}
                . Agora toca no botão abaixo pra enviar tudo prontinho — itens, sabores, endereço e
                pagamento — no WhatsApp da loja.
              </p>
              {result.url ? (
                <a
                  href={result.url}
                  {...whatsappLinkProps()}
                  className="mt-5 flex w-full items-center justify-center gap-2 rounded-full bg-[#1fa855] py-3.5 font-display text-base font-extrabold uppercase text-white"
                >
                  <MessageCircle size={19} aria-hidden /> Enviar pedido pelo WhatsApp
                </a>
              ) : (
                <p role="alert" className="mt-5 rounded-xl bg-[var(--space-surface-alt)] p-3.5 text-sm">
                  O WhatsApp da loja ainda não foi configurado no catálogo. Seu pedido ficou registrado; a
                  loja confirma com você pelos canais dela.
                </p>
              )}
              {result.trackUrl && (
                <a
                  href={result.trackUrl}
                  className="mt-3 flex min-h-12 w-full items-center justify-center gap-2 rounded-full border-2 border-black font-display text-sm font-extrabold uppercase"
                >
                  <Truck size={18} aria-hidden /> Acompanhar meu pedido
                </a>
              )}
              {result.url && (
                <details className="mt-4 rounded-2xl border-2 border-dashed border-[var(--border)] px-4 py-2 text-left">
                  <summary className="flex min-h-11 cursor-pointer items-center font-display text-sm font-extrabold uppercase">
                    Se o WhatsApp não abriu
                  </summary>
                  <div className="pb-3">
                    <p className="text-sm text-[var(--dim)]">
                      Copie o texto do pedido e cole na conversa com a loja no WhatsApp.
                    </p>
                    <button
                      type="button"
                      onClick={() => void copyOrderText(resultOrderText, false)}
                      aria-label="Copiar texto do pedido"
                      className="mt-3 flex min-h-12 w-full items-center justify-center gap-2 rounded-full border-2 border-black font-display text-sm font-extrabold uppercase"
                    >
                      <Copy size={17} aria-hidden />
                      {copyStatus === "copiado" ? "Pedido copiado!" : "Copiar pedido"}
                    </button>
                    {copyStatus === "erro" && (
                      <p role="alert" className="mt-2 text-sm font-bold text-[var(--accent)]">
                        Não deu pra copiar sozinho — o texto abaixo já está selecionado: segura nele
                        e toca em Copiar.
                      </p>
                    )}
                    <label htmlFor="co-order-text-pronto" className="sr-only">
                      Texto do pedido pra copiar
                    </label>
                    <textarea
                      ref={orderTextRef}
                      id="co-order-text-pronto"
                      readOnly
                      value={resultOrderText}
                      rows={6}
                      onFocus={(e) => e.target.select()}
                      className="mt-3 w-full rounded-xl border border-[var(--border)] bg-[var(--space-surface-alt)] px-3 py-2.5 text-[13px] leading-relaxed"
                    />
                  </div>
                </details>
              )}
              <div className="mt-4 rounded-xl bg-[#f2faf5] px-3 py-2">
                <p className="text-[13px] font-bold text-[#128c4b]">Gostou? Mande a lista pra um amigo</p>
                <ShareListLine items={sentItems} settings={settings} label="Enviar pra um amigo" />
              </div>
              <button type="button" onClick={onClose} className="mt-4 py-2 text-sm font-semibold">
                Continuar comprando
              </button>
            </div>
          )}
        </div>
        {step === "pedido" && items.length > 0 && (
          // Barra fixa do carrinho no celular: total sempre à vista,
          // Pix em destaque e o botão de seguir no polegar.
          <div className="shrink-0 border-t border-[var(--border)] bg-white px-4 pb-2.5 pt-2.5 shadow-[0_-6px_16px_rgba(0,0,0,0.06)]">
            {/* Igual Growth (Fernando, 18/12): ofertas ficam aqui embaixo,
                separadas do que o cliente já está comprando. */}
            <div className="mb-2.5 empty:hidden">{completeOrderRail(false, true)}</div>
            {qtyShownCents > 0 && (
              <div className="mb-1 flex items-baseline justify-between gap-3 text-[13px] font-semibold text-[#128c4b]">
                <span>{qtyDiscountLabel}</span>
                <span>-{brl(qtyShownCents)}</span>
              </div>
            )}
            {appliedCoupon && discountCents > 0 && (
              <div className="mb-1 flex items-baseline justify-between gap-3 text-[13px] font-semibold text-[#128c4b]">
                <span>{PARTNER && appliedCoupon.code === PARTNER.code ? `Cupom na linha ${PARTNER.brand}` : `Cupom ${appliedCoupon.code}`}</span>
                <span>-{brl(discountCents)}</span>
              </div>
            )}
            <div className="mb-2 flex items-baseline justify-between gap-3 text-[13px]">
              <span className="text-[var(--dim)]">{qtyShownCents > 0 || discountCents > 0 ? "Total no cartão" : "Subtotal"}</span>
              <span className="font-semibold">{brl(payableCents)}</span>
            </div>
            {pixDiscountCents > 0 && (
              <div className="mb-2.5 flex items-center justify-between gap-2 rounded-xl border border-[#128c4b]/30 bg-[#f2faf5] px-3 py-2">
                <span className="leading-tight">
                  <span className="block text-[13px] font-bold text-[#128c4b]">À vista no Pix ou dinheiro</span>
                  <span className="block text-[11.5px] text-[#128c4b]">Você economiza <CountUpBrl cents={pixSavesCents} /></span>
                </span>
                <span className="font-display text-[20px] font-black text-[#128c4b]">{brl(pixFinalCents)}</span>
              </div>
            )}
            {continueButton}
            <button
              type="button"
              onClick={onClose}
              className="mt-2 min-h-10 w-full rounded-xl border border-[var(--border)] text-[13px] font-semibold"
            >
              Escolher mais produtos
            </button>
            <ShareListLine items={items} settings={settings} label="Mandar a lista pra um amigo" />
          </div>
        )}
        {step === "pagamento" && items.length > 0 && orderWhatsappUrl && !inlineSendVisible && (
          // Barra fixa do pagamento no celular: total da forma
          // escolhida + ENVIAR sempre no polegar (antes ficava 2–3
          // telas abaixo, depois do resumo).
          <div className="shrink-0 border-t border-[var(--border)] bg-white px-5 pb-3 pt-2.5 shadow-[0_-6px_16px_rgba(0,0,0,0.06)] lg:hidden">
            <div className="mb-2 flex items-baseline justify-between gap-3">
              <span className="text-sm font-semibold">
                Total {payment === "pix" ? "no Pix" : payment === "cartao" || payment === "online" ? "no cartão" : "em dinheiro"}
              </span>
              <span className="text-right font-display text-xl font-black leading-tight">
                {brl(grandTotalCents)}
                {shippingQuote?.status === "to-confirm" && (
                  <span className="ml-1 font-sans text-xs font-semibold text-[var(--dim)]">+ frete a confirmar</span>
                )}
              </span>
            </div>
            {sendOrderLink()}
          </div>
        )}
        </div>
        {hasAside && (
          <aside
            aria-label="Resumo do pedido"
            className="hidden min-h-0 flex-col gap-4 overflow-y-auto border-l border-[var(--border)] bg-[#fafafa] p-6 lg:flex"
          >
            {step === "pedido" ? (
              <>
                <p className="font-display text-[15px] font-black uppercase">Resumo</p>
                <div>{cartTotals}</div>
                {continueButton}
                <button
                  type="button"
                  onClick={onClose}
                  className="min-h-12 w-full rounded-full border-2 border-black font-display text-sm font-extrabold uppercase"
                >
                  Adicionar mais produtos
                </button>
              </>
            ) : (
              <>
                {summary}
                {step === "pagamento" && sendOrderLink()}
              </>
            )}
            {trustBlock}
          </aside>
        )}
        </div>
    </SheetShell>
  );
}

/* ------------------------------ Gerenciar ------------------------------- */

type ManageTab =
  | "importar"
  | "produtos"
  | "estoque"
  | "categorias"
  | "objetivos"
  | "cupons"
  | "avaliacoes"
  | "loja"
  | "pedidos";

// Gerenciar completo: tudo que o Fernando mexe na mão, em abas simples no
// celular — importar a planilha da Olist, produtos (com filas de sem foto /
// sem categoria / sem descrição / zerados), categorias, cupons,
// configurações da loja e pedidos. As mesmas operações existem como
// actions, pra ele também poder pedir ao Muse no chat.
function ManageView({
  products,
  settings,
  onNotice,
}: {
  products: Product[];
  settings: Settings;
  onNotice: (msg: string) => void;
}) {
  const [tab, setTab] = useState<ManageTab>("produtos");
  const orders = useQuery({
    queryKey: ["orders"],
    queryFn: () => api.listOrders({ limit: 30 }),
    enabled: tab === "pedidos",
  });
  const needsAttention =
    products.filter((p) => p.needsCategory).length +
    products.filter((p) => !productImage(p)).length;

  const tabs: { key: ManageTab; label: string }[] = [
    { key: "importar", label: "Importar" },
    { key: "produtos", label: `Produtos (${products.length})` },
    { key: "estoque", label: "Estoque" },
    { key: "categorias", label: "Categorias" },
    { key: "objetivos", label: "Objetivos" },
    { key: "cupons", label: "Cupons" },
    { key: "avaliacoes", label: "Avaliações" },
    { key: "loja", label: "Loja" },
    { key: "pedidos", label: "Pedidos" },
  ];

  return (
    <main className="mx-auto max-w-5xl px-4 pb-28 pt-5">
      <h2 className="font-display text-xl font-black uppercase">Gerenciar a loja</h2>
      <p className="mt-1 text-sm text-[var(--dim)]">
        Mexe em tudo por aqui, sem depender de ninguém — ou pede pro Muse no chat que ele faz
        na mesma base.
        {needsAttention > 0 &&
          ` Tem ${needsAttention} ${needsAttention === 1 ? "item" : "itens"} pedindo atenção em Produtos (sem foto ou sem categoria).`}
      </p>

      <div
        className="mt-4 flex flex-wrap gap-2"
        role="group"
        aria-label="Áreas do Gerenciar"
      >
        {tabs.map((item) => (
          <button
            key={item.key}
            type="button"
            onClick={() => setTab(item.key)}
            aria-pressed={tab === item.key}
            aria-label={`Gerenciar: ${item.label}`}
            className={`min-h-11 rounded-full px-4 text-sm font-bold ${
              tab === item.key
                ? "bg-black text-white"
                : "border border-[var(--border)] bg-white"
            }`}
          >
            {item.label}
          </button>
        ))}
      </div>

      {tab === "importar" && <ImportSection onNotice={onNotice} />}
      {tab === "produtos" && (
        <ProductsSection products={products} settings={settings} onNotice={onNotice} />
      )}
      {tab === "estoque" && (
        <StockSection
          products={products}
          settings={settings}
          onNotice={onNotice}
          onGoImport={() => setTab("importar")}
        />
      )}
      {tab === "categorias" && (
          <CategoriesSection products={products} settings={settings} onNotice={onNotice} />
        )}
      {tab === "objetivos" && (
        <GoalsSection products={products} settings={settings} onNotice={onNotice} />
      )}
      {tab === "cupons" && <CouponsSection onNotice={onNotice} />}
      {tab === "avaliacoes" && <ReviewsSection onNotice={onNotice} />}
      {tab === "loja" && (
        <SettingsForm products={products} settings={settings} onNotice={onNotice} />
      )}
      {tab === "pedidos" && (
        <section className="mt-6">
          <h3 className="font-display text-lg font-extrabold uppercase">Pedidos recentes</h3>
          {orders.isPending && <p className="mt-3 text-sm text-[var(--dim)]">Carregando pedidos…</p>}
          {orders.data && orders.data.orders.length === 0 && (
            <p className="mt-3 rounded-xl bg-[var(--space-surface-alt)] p-4 text-sm text-[var(--dim)]">
              Nenhum pedido registrado ainda. Quando um cliente fechar uma compra pelo catálogo, o pedido
              aparece aqui — mesmo que ele finalize no WhatsApp ou no Asaas.
            </p>
          )}
          <ul className="mt-3 flex flex-col gap-3">
            {orders.data?.orders.map((order) => (
              <OrderCard key={order.id} order={order} />
            ))}
          </ul>
        </section>
      )}
    </main>
  );
}

type ImportPreview = ApiResponse<typeof api, "previewOlistImport">;
type ImportResult = ApiResponse<typeof api, "applyOlistImport">;

// Importação manual da planilha da Olist: escolhe o arquivo, confere a
// prévia (nada entra no escuro) e só então confirma. Reimportar reconhece
// por SKU e atualiza sem duplicar; produto ausente da planilha nunca é
// apagado — no máximo ocultado, se o dono marcar a opção.
function ImportSection({ onNotice }: { onNotice: (msg: string) => void }) {
  const queryClient = useQueryClient();
  const [preview, setPreview] = useState<ImportPreview | null>(null);
  const [result, setResult] = useState<ImportResult | null>(null);
  const [hideMissing, setHideMissing] = useState(false);
  const [error, setError] = useState("");
  const [reading, setReading] = useState(false);

  const previewImport = useMutation({
    mutationFn: async (args: { fileName: string; dataBase64: string }) =>
      await api.previewOlistImport(args),
    onSuccess: (data) => {
      setPreview(data);
      setResult(null);
      setHideMissing(false);
      setError("");
    },
    onError: (err) =>
      setError(
        err instanceof Error && err.message
          ? err.message
          : "Não consegui ler esse arquivo. Confere se é a exportação de produtos da Olist e tenta de novo.",
      ),
  });
  const applyImport = useMutation({
    mutationFn: async () => {
      if (!preview) throw new Error("Gera a prévia primeiro.");
      return await api.applyOlistImport({ previewId: preview.previewId, hideMissing });
    },
    onSuccess: (data) => {
      setResult(data);
      setPreview(null);
      setError("");
      onNotice(
        `Importação aplicada: ${data.inserted} novos, ${data.updated} atualizados.`,
      );
    },
    onError: (err) =>
      setError(
        err instanceof Error && err.message
          ? err.message
          : "Não foi possível aplicar a importação. Tenta de novo.",
      ),
    onSettled: () => {
      queryClient.invalidateQueries({ queryKey: ["catalog"] });
      queryClient.invalidateQueries({ queryKey: ["olist-sync"] });
    },
  });
  const downloadPhotos = useMutation({
    mutationFn: async () => await api.downloadPendingPhotos({}),
    onSuccess: (data) => {
      setResult((prev) =>
        prev
          ? {
              ...prev,
              photosDownloaded: prev.photosDownloaded + data.downloaded,
              photosPending: data.pending,
            }
          : prev,
      );
      onNotice(
        data.pending > 0
          ? `Baixei mais ${data.downloaded} fotos. Ainda faltam ${data.pending} — toca de novo ou elas vêm na próxima importação.`
          : "Todas as fotos importadas já estão guardadas na loja.",
      );
    },
    onError: () => setError("Não foi possível baixar as fotos agora. Tenta de novo daqui a pouco."),
    onSettled: () => queryClient.invalidateQueries({ queryKey: ["catalog"] }),
  });

  const pickFile = async (file: File | undefined) => {
    if (!file) return;
    setReading(true);
    setError("");
    try {
      const { dataBase64 } = await fileToBase64(file);
      previewImport.mutate({ fileName: file.name, dataBase64 });
    } catch {
      setError("Não consegui ler esse arquivo no celular. Tenta de novo ou exporta em .csv na Olist.");
    } finally {
      setReading(false);
    }
  };

  const summaryCards: { label: string; value: number; hint: string }[] = preview
    ? [
        { label: "Produtos na planilha", value: preview.totalProducts, hint: `${preview.totalRows} linhas, ${preview.variationRows} variações agrupadas` },
        { label: "Novos", value: preview.newCount, hint: "entram no catálogo" },
        { label: "Atualizados", value: preview.updatedCount, hint: "já existiam, algo mudou" },
        { label: "Preço mudou", value: preview.priceChangedCount, hint: "confere a lista abaixo" },
        { label: "Zerados", value: preview.outOfStockCount, hint: "aparecem como esgotado" },
        { label: "Sem foto", value: preview.noPhotoCount, hint: "ficam fora da vitrine" },
        { label: "Sem categoria", value: preview.uncategorizedCount, hint: "fila pra classificar" },
        { label: "Sem descrição", value: preview.emptyDescriptionCount, hint: "sinalizados pra completar" },
      ]
    : [];

  const previewList = (
    title: string,
    items: { sku: string; name: string; extra?: string }[],
    total: number,
  ) =>
    total > 0 ? (
      <details className="rounded-2xl border border-[var(--border)] px-4 py-3">
        <summary className="cursor-pointer text-sm font-bold">
          {title} ({total})
        </summary>
        <ul className="mt-2 flex flex-col gap-1 text-sm text-[var(--dim)]">
          {items.map((item, index) => (
            <li key={`${item.sku}-${index}`}>
              {item.name}
              {item.sku ? ` · ${item.sku}` : ""}
              {item.extra ? ` · ${item.extra}` : ""}
            </li>
          ))}
          {total > items.length && <li>…e mais {total - items.length}.</li>}
        </ul>
      </details>
    ) : null;

  return (
    <section className="mt-6">
      <h3 className="flex items-center gap-2 font-display text-lg font-extrabold uppercase">
        <Upload size={20} className="text-[var(--accent)]" aria-hidden /> Importar planilha da
        Olist
      </h3>
      <ol className="mt-3 flex flex-col gap-2 text-sm">
        <li>
          <strong>1.</strong> Na Olist, exporta os produtos (arquivo .xls ou .csv).
        </li>
        <li>
          <strong>2.</strong> Escolhe o arquivo aqui embaixo — a gente lê nome, preço, promoção,
          foto, descrição, categoria, sabores e estoque de cada produto.
        </li>
        <li>
          <strong>3.</strong> Confere a prévia do que vai mudar. Nada entra antes de tu
          confirmares.
        </li>
        <li>
          <strong>4.</strong> Confirmou, o catálogo atualiza. Importar de novo não duplica:
          reconhece pelo código (SKU) e só atualiza o que mudou.
        </li>
      </ol>

      <label className="mt-4 flex min-h-[56px] cursor-pointer items-center justify-center gap-2 rounded-full bg-[var(--accent)] px-6 font-display text-sm font-extrabold uppercase text-white">
        <Upload size={18} aria-hidden />
        {reading || previewImport.isPending
          ? "Lendo a planilha…"
          : "Escolher planilha da Olist"}
        <input
          type="file"
          accept=".xls,.xlsx,.csv,application/vnd.ms-excel,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet,text/csv"
          className="sr-only"
          aria-label="Planilha de produtos exportada da Olist"
          onChange={(e) => {
            void pickFile(e.target.files?.[0]);
            e.target.value = "";
          }}
        />
      </label>
      <p className="mt-2 text-xs text-[var(--dim)]">
        Produto sem foto entra no Gerenciar marcado “sem foto” e fica fora da vitrine até ter
        imagem. Sem categoria vai pra fila de classificação. Sabor zerado aparece esgotado, sem
        sumir.
      </p>

      {error && (
        <p role="alert" className="mt-3 rounded-2xl bg-[#fde8ec] p-4 text-sm font-semibold text-[var(--accent)]">
          {error}
        </p>
      )}

      {result && (
        <div className="mt-4 rounded-2xl border-2 border-[#128c4b] p-4" role="status">
          <p className="font-display text-base font-extrabold uppercase text-[#128c4b]">
            Importação aplicada
          </p>
          <p className="mt-1 text-sm">
            {result.inserted} produtos novos, {result.updated} atualizados
            {result.hiddenMissing > 0
              ? `, ${result.hiddenMissing} ausentes ocultados`
              : ""}
            . Fotos guardadas na loja: {result.photosDownloaded}
            {result.photosPending > 0
              ? ` (ainda faltam ${result.photosPending}, que seguem aparecendo pela Olist enquanto isso)`
              : ""}
            .
          </p>
          {result.photosPending > 0 && (
            <button
              type="button"
              onClick={() => downloadPhotos.mutate()}
              disabled={downloadPhotos.isPending}
              className="mt-3 min-h-12 rounded-full bg-black px-5 font-display text-sm font-extrabold uppercase text-white disabled:opacity-60"
            >
              {downloadPhotos.isPending ? "Baixando fotos…" : "Baixar fotos que faltam"}
            </button>
          )}
        </div>
      )}

      {preview && (
        <div className="mt-5">
          <h4 className="font-display text-base font-extrabold uppercase">
            Prévia{preview.fileName ? ` — ${preview.fileName}` : ""}
          </h4>
          <p className="mt-1 text-sm text-[var(--dim)]">
            Confere antes de aplicar. {preview.unchangedCount} produtos já estão iguais aos da
            planilha.
            {preview.skippedCount > 0 &&
              ` ${preview.skippedCount} linhas foram ignoradas (sem nome, sem preço ou SKU repetido).`}
          </p>
          <div className="mt-3 grid grid-cols-2 gap-2.5 sm:grid-cols-4">
            {summaryCards.map((card) => (
              <div key={card.label} className="rounded-2xl bg-[var(--space-surface-alt)] p-3.5">
                <p className="font-display text-[26px] font-black leading-none">{card.value}</p>
                <p className="mt-1 text-sm font-bold leading-tight">{card.label}</p>
                <p className="text-xs text-[var(--dim)]">{card.hint}</p>
              </div>
            ))}
          </div>

          <div className="mt-4 flex flex-col gap-2">
            {previewList("Produtos novos", preview.newProducts, preview.newCount)}
            {previewList(
              "Preços que mudam",
              preview.priceChanges.map((c) => ({
                sku: c.sku,
                name: c.name,
                extra: `${brl(c.fromCents)} → ${brl(c.toCents)}`,
              })),
              preview.priceChangedCount,
            )}
            {previewList("Zerados (esgotados)", preview.outOfStock, preview.outOfStockCount)}
            {previewList("Sem foto (fora da vitrine)", preview.noPhoto, preview.noPhotoCount)}
            {previewList(
              "Sem categoria (fila pra classificar)",
              preview.uncategorized.map((c) => ({
                sku: c.sku,
                name: c.name,
                extra: c.olistCategory ? `na Olist: ${c.olistCategory}` : "sem categoria na Olist",
              })),
              preview.uncategorizedCount,
            )}
            {previewList(
              "Sem descrição",
              preview.emptyDescription,
              preview.emptyDescriptionCount,
            )}
            {previewList(
              "Importados antes e ausentes nesta planilha",
              preview.missing,
              preview.missingCount,
            )}
            {previewList(
              "Linhas ignoradas",
              preview.skipped.map((s) => ({ sku: "", name: s.name, extra: s.reason })),
              preview.skippedCount,
            )}
          </div>

          {preview.missingCount > 0 && (
            <label className="mt-4 flex min-h-11 items-start gap-2.5 text-sm font-medium">
              <input
                type="checkbox"
                checked={hideMissing}
                onChange={(e) => setHideMissing(e.target.checked)}
                className="mt-0.5 h-5 w-5 shrink-0 accent-black"
              />
              <span>
                Ocultar os {preview.missingCount} produtos importados antes que não estão nesta
                planilha. Desmarcado, eles continuam na vitrine como estão. Nada é apagado.
              </span>
            </label>
          )}

          <div className="mt-4 flex flex-col gap-2.5 sm:flex-row">
            <button
              type="button"
              onClick={() => applyImport.mutate()}
              disabled={applyImport.isPending}
              aria-label="Confirmar importação da planilha"
              className="flex min-h-[56px] flex-1 items-center justify-center gap-2 rounded-full bg-[#128c4b] px-6 font-display text-sm font-extrabold uppercase text-white disabled:opacity-60"
            >
              {applyImport.isPending
                ? "Importando e baixando fotos…"
                : "Confirmar importação"}
            </button>
            <button
              type="button"
              onClick={() => setPreview(null)}
              disabled={applyImport.isPending}
              className="min-h-[56px] rounded-full border-2 border-black px-6 font-display text-sm font-extrabold uppercase disabled:opacity-60"
            >
              Cancelar
            </button>
          </div>
          {applyImport.isPending && (
            <p className="mt-2 text-xs text-[var(--dim)]" role="status">
              Pode levar um minutinho na primeira importação, enquanto as fotos são guardadas na
              loja. Não fecha essa tela.
            </p>
          )}
        </div>
      )}
    </section>
  );
}

type ProductFilter =
  | "todos"
  | "lancamentos"
  | "mais-vendidos"
  | "sem-foto"
  | "sem-categoria"
  | "sem-descricao"
  | "zerados"
  | "ocultos";

function ProductsSection({
  products,
  settings,
  onNotice,
}: {
  products: Product[];
  settings: Settings;
  onNotice: (msg: string) => void;
}) {
  const queryClient = useQueryClient();
  const [editing, setEditing] = useState<Product | null>(null);
  const [formOpen, setFormOpen] = useState(false);
  const [search, setSearch] = useState("");
  const [filter, setFilter] = useState<ProductFilter>("todos");
  const [confirmDeleteId, setConfirmDeleteId] = useState<number | null>(null);
  const invalidate = () => queryClient.invalidateQueries({ queryKey: ["catalog"] });

  const remove = useMutation({
    mutationFn: async (id: number) => await api.deleteProduct({ id }),
    onSuccess: () => {
      setConfirmDeleteId(null);
      onNotice("Produto excluído.");
    },
    onError: () => onNotice("Não foi possível excluir o produto."),
    onSettled: invalidate,
  });
  const toggleActive = useMutation({
    mutationFn: async (p: Product) =>
      await api.setProductVisibility({ id: p.id, active: !p.active }),
    onSuccess: (_data, p) =>
      onNotice(p.active ? `${p.name} ocultado da vitrine.` : `${p.name} visível na vitrine.`),
    onError: () => onNotice("Não foi possível mudar a visibilidade do produto."),
    onSettled: invalidate,
  });
  const classify = useMutation({
    mutationFn: async (args: { id: number; category: Category }) =>
      await api.setProductCategory(args),
    onSuccess: () => onNotice("Produto classificado. Ele já pode aparecer na vitrine."),
    onError: () => onNotice("Não foi possível classificar o produto."),
    onSettled: invalidate,
  });
  const toggleNewLaunch = useMutation({
    mutationFn: async (p: Product) =>
      await api.setProductNewLaunch({ id: p.id, newLaunch: !p.newLaunch }),
    onSuccess: (_data, p) =>
      onNotice(
        p.newLaunch
          ? `${p.name} saiu dos lançamentos.`
          : `${p.name} entrou no Especial Lançamentos da página inicial.`,
      ),
    onError: () => onNotice("Não foi possível mudar os lançamentos."),
    onSettled: invalidate,
  });
  const toggleBestSeller = useMutation({
    mutationFn: async (p: Product) =>
      await api.setProductBestSeller({ id: p.id, bestSeller: !p.bestSeller }),
    onSuccess: (_data, p) =>
      onNotice(
        p.bestSeller
          ? `${p.name} saiu dos 20 mais vendidos.`
          : `${p.name} entrou nos 20 mais vendidos da página inicial.`,
      ),
    onError: () => onNotice("Não foi possível mudar os 20 mais vendidos."),
    onSettled: invalidate,
  });

  const matchesFilter = (p: Product) => {
    switch (filter) {
      case "lancamentos":
        return p.newLaunch;
      case "mais-vendidos":
        return p.bestSeller;
      case "sem-foto":
        return !productImage(p);
      case "sem-categoria":
        return p.needsCategory;
      case "sem-descricao":
        return !p.hasDescription;
      case "zerados":
        return isOutOfStock(p);
      case "ocultos":
        return !p.active;
      default:
        return true;
    }
  };
  const term = search.trim().toLowerCase();
  const visible = products.filter(
    (p) =>
      matchesFilter(p) &&
      (!term ||
        p.name.toLowerCase().includes(term) ||
        p.brand.toLowerCase().includes(term) ||
        p.sku.toLowerCase().includes(term)),
  );

  const markedBestSellers = products.filter((p) => p.bestSeller);
  const visibleBestSellers = markedBestSellers.filter((p) => inStorefront(p, settings));
  const markedLaunches = products.filter((p) => p.newLaunch);
  const visibleLaunches = markedLaunches.filter((p) => inStorefront(p, settings));

  const filters: { key: ProductFilter; label: string; count: number }[] = [
    { key: "todos", label: "Todos", count: products.length },
    { key: "lancamentos", label: "Lançamentos", count: markedLaunches.length },
    { key: "mais-vendidos", label: "Os 20 mais vendidos", count: markedBestSellers.length },
    { key: "sem-foto", label: "Sem foto", count: products.filter((p) => !productImage(p)).length },
    { key: "sem-categoria", label: "Sem categoria", count: products.filter((p) => p.needsCategory).length },
    { key: "sem-descricao", label: "Sem descrição", count: products.filter((p) => !p.hasDescription).length },
    { key: "zerados", label: "Zerados", count: products.filter((p) => isOutOfStock(p)).length },
    { key: "ocultos", label: "Ocultos", count: products.filter((p) => !p.active).length },
  ];

  return (
    <section className="mt-6">
      <div className="flex items-center justify-between gap-3">
        <h3 className="font-display text-lg font-extrabold uppercase">Produtos</h3>
        <button
          type="button"
          onClick={() => {
            setEditing(null);
            setFormOpen(true);
          }}
          className="flex min-h-11 items-center gap-1.5 rounded-full bg-[var(--accent)] px-4 text-sm font-semibold text-white"
        >
          <Plus size={16} aria-hidden /> Novo produto
        </button>
      </div>

      <div className="mt-3 rounded-2xl bg-[var(--space-surface-alt)] p-4">
        <p className="flex items-center gap-2 font-display text-sm font-extrabold uppercase">
          <Sparkles size={17} className="text-[var(--accent)]" aria-hidden /> Vitrine
          “Especial Lançamentos”
        </p>
        <p className="mt-1 text-sm text-[var(--dim)]">
          {markedLaunches.length === 0
            ? "Ainda não aparece pro cliente, porque nenhum produto está marcado. Toca em “Marcar lançamento” nos produtos novos que a seção nasce na página inicial, em carrossel com setinhas e pontinhos. A marcação sobrevive às reimportações da Olist."
            : visibleLaunches.length > 0
              ? `${visibleLaunches.length} ${visibleLaunches.length === 1 ? "produto marcado aparece" : "produtos marcados aparecem"} na seção “Especial Lançamentos” da página inicial, em carrossel paginado com setinhas e pontinhos.${
                  markedLaunches.length > visibleLaunches.length
                    ? ` Outros ${markedLaunches.length - visibleLaunches.length} marcados estão fora da vitrine (sem foto, sem categoria ou ocultos) e só entram quando voltarem pra loja.`
                    : ""
                } A marcação sobrevive às reimportações da Olist.`
              : `${markedLaunches.length} ${markedLaunches.length === 1 ? "produto marcado está" : "produtos marcados estão"} fora da vitrine (sem foto, sem categoria ou oculto), então a seção ainda não aparece pro cliente. Quando um deles voltar pra loja, a seção nasce sozinha.`}
        </p>
      </div>

      <div className="mt-3 rounded-2xl bg-[var(--space-surface-alt)] p-4">
        <p className="flex items-center gap-2 font-display text-sm font-extrabold uppercase">
          <Trophy size={17} className="text-[var(--accent)]" aria-hidden /> Vitrine “Os 20
          mais vendidos”
        </p>
        <p className="mt-1 text-sm text-[var(--dim)]">
          {markedBestSellers.length === 0
            ? "Ainda não aparece pro cliente, porque nenhum produto está marcado. Toca em “Marcar mais vendido” nos produtos que a galera mais compra que a seção nasce na página inicial. A marcação sobrevive às reimportações da Olist."
            : visibleBestSellers.length > 0
              ? `${visibleBestSellers.length} ${visibleBestSellers.length === 1 ? "produto marcado aparece" : "produtos marcados aparecem"} na seção “Os 20 mais vendidos” da página inicial.${
                  markedBestSellers.length > visibleBestSellers.length
                    ? ` Outros ${markedBestSellers.length - visibleBestSellers.length} marcados estão fora da vitrine (sem foto, sem categoria ou ocultos) e só entram quando voltarem pra loja.`
                    : ""
                } A marcação sobrevive às reimportações da Olist.`
              : `${markedBestSellers.length} ${markedBestSellers.length === 1 ? "produto marcado está" : "produtos marcados estão"} fora da vitrine (sem foto, sem categoria ou oculto), então a seção ainda não aparece pro cliente. Quando um deles voltar pra loja, a seção nasce sozinha.`}
        </p>
      </div>

      <label className="mt-3 flex min-h-12 items-center gap-2.5 rounded-full border border-[var(--border)] bg-[var(--space-surface-alt)] px-4 focus-within:border-black focus-within:bg-white">
        <Search size={18} className="shrink-0 text-[var(--dim)]" aria-hidden />
        <input
          type="search"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Buscar por nome, marca ou código (SKU)…"
          aria-label="Buscar produto no Gerenciar"
          className="w-full bg-transparent py-2 text-base outline-none placeholder:text-[var(--dim)]"
        />
        {search && (
          <button
            type="button"
            onClick={() => setSearch("")}
            aria-label="Limpar busca de produtos"
            className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-white"
          >
            <X size={18} aria-hidden />
          </button>
        )}
      </label>

      <div className="mt-3 flex flex-wrap gap-2" role="group" aria-label="Filtrar produtos">
        {filters.map((item) => (
          <button
            key={item.key}
            type="button"
            onClick={() => setFilter(item.key)}
            aria-pressed={filter === item.key}
            aria-label={`Filtrar: ${item.label}`}
            className={`min-h-11 rounded-full px-3.5 text-sm font-bold ${
              filter === item.key
                ? "bg-[var(--accent)] text-white"
                : "border border-[var(--border)] bg-white"
            }`}
          >
            {item.label} · {item.count}
          </button>
        ))}
      </div>

      {formOpen && (
        <ProductForm
          key={editing?.id ?? "novo"}
          product={editing}
          onClose={() => setFormOpen(false)}
          onSaved={() => {
            setFormOpen(false);
            onNotice("Produto salvo.");
          }}
          onNotice={onNotice}
        />
      )}

      {products.length === 0 && !formOpen && (
        <p className="mt-4 rounded-xl bg-[var(--space-surface-alt)] p-4 text-sm text-[var(--dim)]">
          Nenhum produto cadastrado ainda. Importa a planilha da Olist na aba Importar ou toca em
          “Novo produto” e cadastra na mão — foto, nome, sabor e preço.
        </p>
      )}
      {products.length > 0 && visible.length === 0 && (
        <p className="mt-4 rounded-xl bg-[var(--space-surface-alt)] p-4 text-sm text-[var(--dim)]">
          Nenhum produto nesse filtro{search ? ` com “${search}”` : ""}. Troca o filtro ou limpa
          a busca.
        </p>
      )}

      <ul className="mt-4 flex flex-col divide-y divide-[var(--border)] border-y border-[var(--border)]">
        {visible.map((p) => {
          const image = productImage(p);
          const badges: string[] = [];
          if (!image) badges.push("Sem foto — fora da vitrine");
          if (p.needsCategory) badges.push("Sem categoria — fora da vitrine");
          if (!p.hasDescription) badges.push("Sem descrição");
          if (isOutOfStock(p)) badges.push("Zerado");
          if (!p.active) badges.push("Oculto");
          return (
            <li key={p.id} className="py-3">
              <div className="flex items-center gap-3">
                <div className="h-12 w-12 shrink-0 overflow-hidden rounded-lg bg-[var(--space-surface-alt)]">
                  {image ? (
                    <img src={image} alt="" className="h-full w-full object-contain" />
                  ) : (
                    <div className="flex h-full w-full items-center justify-center">
                      <Package size={18} className="text-[var(--dim)]" aria-hidden />
                    </div>
                  )}
                </div>
                <div className="min-w-0 flex-1">
                  <p className="text-sm font-extrabold leading-tight">{p.name}</p>
                  <p className="text-xs text-[var(--dim)]">
                    {p.brand ? `${p.brand} · ` : ""}
                    {p.needsCategory
                      ? p.olistCategory
                        ? `Na Olist: ${p.olistCategory}`
                        : "Sem categoria"
                      : CATEGORY_LABELS[p.category]}
                    {p.sku ? ` · SKU ${p.sku}` : ""}
                    {p.stock !== null ? ` · Estoque ${p.stock}` : ""}
                    {p.newLaunch ? " · Lançamento" : ""}
                    {p.bestSeller ? " · Mais vendido" : ""}
                    {isOfferProduct(p)
                      ? ` · Em Ofertas (-${discountPercent(p.priceCents, p.promoPriceCents ?? p.priceCents)}%)`
                      : ""}
                  </p>
                  {flavorOptions(p).length > 0 && (
                    <p className="text-xs text-[var(--dim)]">
                      Sabores:{" "}
                      {flavorOptions(p)
                        .map((flavor) => {
                          const stock = flavorStock(p, flavor);
                          return stock !== null ? `${flavor} (${stock})` : flavor;
                        })
                        .join(", ")}
                    </p>
                  )}
                  <p className="text-sm font-semibold">
                    {p.promoPriceCents ? (
                      <>
                        <span className="mr-1.5 text-[var(--dim)] line-through">{brl(p.priceCents)}</span>
                        <span className="text-[var(--accent)]">{brl(p.promoPriceCents)}</span>
                      </>
                    ) : (
                      brl(p.priceCents)
                    )}
                  </p>
                  {badges.length > 0 && (
                    <p className="mt-1 flex flex-wrap gap-1">
                      {badges.map((badge) => (
                        <span
                          key={badge}
                          className="rounded-md bg-[#fdf0dd] px-2 py-0.5 text-[11px] font-bold uppercase tracking-wide text-[#b45309]"
                        >
                          {badge}
                        </span>
                      ))}
                    </p>
                  )}
                </div>
                <div className="flex shrink-0 items-center gap-1">
                  <button
                    type="button"
                    onClick={() => toggleActive.mutate(p)}
                    aria-label={p.active ? `Ocultar ${p.name} do catálogo` : `Mostrar ${p.name} no catálogo`}
                    className="flex h-11 w-11 items-center justify-center rounded-full border border-[var(--border)]"
                  >
                    {p.active ? <Eye size={16} aria-hidden /> : <EyeOff size={16} aria-hidden />}
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setEditing(p);
                      setFormOpen(true);
                    }}
                    aria-label={`Editar ${p.name}`}
                    className="flex h-11 w-11 items-center justify-center rounded-full border border-[var(--border)]"
                  >
                    <Pencil size={16} aria-hidden />
                  </button>
                  <button
                    type="button"
                    onClick={() => setConfirmDeleteId(confirmDeleteId === p.id ? null : p.id)}
                    aria-label={`Excluir ${p.name}`}
                    aria-expanded={confirmDeleteId === p.id}
                    className="flex h-11 w-11 items-center justify-center rounded-full border border-[var(--border)] text-[var(--accent)]"
                  >
                    <Trash2 size={16} aria-hidden />
                  </button>
                </div>
              </div>

              <div className="mt-2.5 flex flex-wrap gap-2 pl-[60px]">
                <button
                  type="button"
                  onClick={() => toggleNewLaunch.mutate(p)}
                  disabled={toggleNewLaunch.isPending}
                  aria-pressed={p.newLaunch}
                  aria-label={
                    p.newLaunch
                      ? `Desmarcar ${p.name} como lançamento`
                      : `Marcar ${p.name} como lançamento`
                  }
                  className={`flex min-h-11 items-center gap-1.5 rounded-full px-4 text-sm font-bold disabled:opacity-60 ${
                    p.newLaunch
                      ? "bg-[var(--accent)] text-white"
                      : "border border-[var(--border)] bg-white"
                  }`}
                >
                  <Sparkles
                    size={15}
                    className={p.newLaunch ? "text-white" : "text-[var(--accent)]"}
                    aria-hidden
                  />
                  {p.newLaunch ? "Lançamento ✓" : "Marcar lançamento"}
                </button>
                <button
                  type="button"
                  onClick={() => toggleBestSeller.mutate(p)}
                  disabled={toggleBestSeller.isPending}
                  aria-pressed={p.bestSeller}
                  aria-label={
                    p.bestSeller
                      ? `Desmarcar ${p.name} como mais vendido`
                      : `Marcar ${p.name} como mais vendido`
                  }
                  className={`flex min-h-11 items-center gap-1.5 rounded-full px-4 text-sm font-bold disabled:opacity-60 ${
                    p.bestSeller
                      ? "bg-black text-white"
                      : "border border-[var(--border)] bg-white"
                  }`}
                >
                  <Trophy
                    size={15}
                    className={p.bestSeller ? "text-white" : "text-[var(--accent)]"}
                    aria-hidden
                  />
                  {p.bestSeller ? "Mais vendido ✓" : "Marcar mais vendido"}
                </button>
              </div>

              {p.needsCategory && (
                <div className="mt-2.5 flex items-center gap-2 pl-[60px]">
                  <label htmlFor={`classify-${p.id}`} className="shrink-0 text-sm font-bold">
                    Classificar em:
                  </label>
                  <select
                    id={`classify-${p.id}`}
                    defaultValue=""
                    aria-label={`Categoria de ${p.name}`}
                    onChange={(e) => {
                      if (e.target.value) {
                        classify.mutate({ id: p.id, category: e.target.value as Category });
                      }
                    }}
                    className="min-h-11 min-w-0 flex-1 rounded-full border-2 border-[var(--border)] bg-white px-3 text-sm font-semibold"
                  >
                    <option value="">Escolhe a categoria…</option>
                    {TAXONOMY.map((main) =>
                      main.subcategories.length > 1 ? (
                        <optgroup key={main.key} label={main.label}>
                          {main.subcategories.map((sub) => (
                            <option key={sub.key} value={sub.key}>
                              {sub.label}
                            </option>
                          ))}
                        </optgroup>
                      ) : (
                        <option key={main.key} value={main.subcategories[0]?.key ?? "outros"}>
                          {main.label}
                        </option>
                      ),
                    )}
                  </select>
                </div>
              )}

              {confirmDeleteId === p.id && (
                <div className="mt-2.5 flex flex-wrap items-center gap-2 rounded-2xl bg-[#fde8ec] p-3 pl-[60px]">
                  <p className="text-sm font-semibold">
                    Excluir “{p.name}” de vez? Pra só tirar da vitrine, usa o olho.
                  </p>
                  <button
                    type="button"
                    onClick={() => remove.mutate(p.id)}
                    disabled={remove.isPending}
                    aria-label={`Confirmar exclusão de ${p.name}`}
                    className="min-h-11 rounded-full bg-[var(--accent)] px-4 text-sm font-bold text-white disabled:opacity-60"
                  >
                    {remove.isPending ? "Excluindo…" : "Excluir de vez"}
                  </button>
                  <button
                    type="button"
                    onClick={() => setConfirmDeleteId(null)}
                    className="min-h-11 rounded-full border-2 border-black px-4 text-sm font-bold"
                  >
                    Cancelar
                  </button>
                </div>
              )}
            </li>
          );
        })}
      </ul>
    </section>
  );
}

// Categorias da vitrine: mostrar/ocultar categoria e subcategoria e mudar a
// ordem dos blocos principais. Salva na hora, sem botão de confirmar.
/* ------------------------- Estoque (Gerenciar) ------------------------- */

// Área de estoque no padrão que o Fernando pediu (estilo Vendizap:
// fácil de mexer e de entender): lista simples com foto, nome e
// código, busca, filtro por categoria/subcategoria e por situação,
// e edição direto na linha — tocar em −/+ ou digitar já salva na
// hora, sem botão de confirmar, com o selo "Salvo" confirmando.
// Produto com sabores expande e cada sabor tem o estoque próprio.
// Zerou, a vitrine marca esgotado na hora (mesma base). Cada produto
// e cada categoria têm botão de compartilhar com o endereço próprio
// (/produto/<slug>, /categoria/<chave>). No topo, o estado real da
// sincronização com a Olist: hoje é a importação manual da planilha;
// a integração automática é o passo 4 do roteiro, ainda não ligada.

type StockStatus = "em-estoque" | "acabando" | "zerado" | "sem-controle";

// Total controlado do produto: sem sabores, o estoque dele; com
// sabores, a soma dos sabores controlados. Null = ninguém controla
// (vende normal, sem marcar esgotado).
function stockTotal(p: Product): number | null {
  if (p.variants.length === 0) return p.stock;
  const controlled = p.variants.filter((v) => v.stock !== null);
  if (controlled.length === 0) return null;
  return controlled.reduce((sum, v) => sum + (v.stock ?? 0), 0);
}

function stockStatusOf(p: Product): StockStatus {
  if (isOutOfStock(p)) return "zerado";
  const total = stockTotal(p);
  if (total === null) return "sem-controle";
  if (total <= 3) return "acabando";
  return "em-estoque";
}

type StockSaveArgs = { id: number; variantLabel: string | null; stock: number | null };
type StockSaveState = { state: "saving" | "saved" | "error"; message?: string };

// Aplica a edição de estoque no produto em memória do mesmo jeito
// que o servidor grava (soma dos sabores quando todos controlados),
// pra linha responder na hora, antes da resposta voltar.
function applyStockLocal(p: Product, args: StockSaveArgs): Product {
  if (!args.variantLabel) return { ...p, stock: args.stock };
  const variants = p.variants.map((v) =>
    v.label === args.variantLabel ? { ...v, stock: args.stock } : v,
  );
  const stock = variants.every((v) => v.stock !== null)
    ? variants.reduce((sum, v) => sum + (v.stock ?? 0), 0)
    : null;
  return { ...p, variants, stock };
}

// Caixinha de estoque − [número] + que salva sozinha: −/+ salva na
// hora; digitar salva ao parar de digitar, ao sair do campo ou no
// Enter. Sem controle (null) mostra o botão pra começar a controlar;
// controlado tem o "não controlar" discreto embaixo.
function StockStepper({
  value,
  label,
  saveState,
  onCommit,
}: {
  value: number | null;
  label: string;
  saveState?: StockSaveState;
  onCommit: (stock: number | null) => void;
}) {
  const [text, setText] = useState(value === null ? "" : String(value));
  const focusedRef = useRef(false);
  const timerRef = useRef<number | null>(null);

  // Valor mudou por fora (salvou, importou, outro toque): o campo
  // acompanha, sem atropelar quem está digitando.
  useEffect(() => {
    if (!focusedRef.current) setText(value === null ? "" : String(value));
  }, [value]);
  useEffect(
    () => () => {
      if (timerRef.current) window.clearTimeout(timerRef.current);
    },
    [],
  );

  const commitText = () => {
    if (timerRef.current) window.clearTimeout(timerRef.current);
    const parsed = Number(text.replace(/\D/g, ""));
    if (text.trim() === "" || !Number.isFinite(parsed)) {
      setText(value === null ? "" : String(value));
      return;
    }
    const next = Math.max(0, Math.min(1_000_000, Math.round(parsed)));
    setText(String(next));
    if (next !== value) onCommit(next);
  };

  const indicator =
    saveState?.state === "saving" ? (
      <span className="text-xs font-semibold text-[var(--dim)]" role="status">
        Salvando…
      </span>
    ) : saveState?.state === "saved" ? (
      <span
        className="flex items-center gap-1 text-xs font-bold text-[#128c4b]"
        role="status"
      >
        <Check size={13} aria-hidden /> Salvo
      </span>
    ) : saveState?.state === "error" ? (
      <span className="text-xs font-bold text-[var(--accent)]" role="alert">
        {saveState.message ?? "Não salvou. Tenta de novo."}
      </span>
    ) : null;

  if (value === null) {
    return (
      <div className="flex flex-col items-end gap-1">
        <div className="flex items-center gap-2">
          <span className="rounded-md bg-[var(--space-surface-alt)] px-2 py-1 text-[11px] font-bold uppercase tracking-wide text-[var(--dim)]">
            Sem controle
          </span>
          <button
            type="button"
            onClick={() => onCommit(0)}
            aria-label={`Começar a controlar o estoque de ${label}`}
            className="min-h-11 rounded-full border-2 border-black bg-white px-3.5 text-sm font-bold"
          >
            Controlar
          </button>
        </div>
        {indicator}
      </div>
    );
  }

  return (
    <div className="flex flex-col items-end gap-0.5">
      <div className="flex items-stretch overflow-hidden rounded-full border-2 border-black bg-white">
        <button
          type="button"
          onClick={() => value > 0 && onCommit(value - 1)}
          disabled={value <= 0}
          aria-label={`Diminuir estoque de ${label}`}
          className="flex min-h-11 w-10 items-center justify-center disabled:opacity-30"
        >
          <Minus size={17} aria-hidden />
        </button>
        <input
          value={text}
          inputMode="numeric"
          aria-label={`Estoque de ${label}`}
          onFocus={() => {
            focusedRef.current = true;
          }}
          onChange={(e) => {
            const next = e.target.value.replace(/\D/g, "").slice(0, 7);
            setText(next);
            if (timerRef.current) window.clearTimeout(timerRef.current);
            // Digitou e parou: salva sozinho, sem precisar sair do campo.
            timerRef.current = window.setTimeout(commitText, 700);
          }}
          onBlur={() => {
            focusedRef.current = false;
            commitText();
          }}
          onKeyDown={(e) => {
            if (e.key === "Enter") e.currentTarget.blur();
          }}
          className={`w-14 border-x border-[var(--border)] py-1 text-center font-display text-base font-extrabold outline-none ${
            value === 0 ? "text-[var(--accent)]" : ""
          }`}
        />
        <button
          type="button"
          onClick={() => onCommit(Math.min(1_000_000, value + 1))}
          aria-label={`Aumentar estoque de ${label}`}
          className="flex min-h-11 w-10 items-center justify-center"
        >
          <Plus size={17} aria-hidden />
        </button>
      </div>
      <div className="flex items-center gap-2">
        {indicator}
        <button
          type="button"
          onClick={() => onCommit(null)}
          aria-label={`Não controlar o estoque de ${label}`}
          className="min-h-8 text-xs font-semibold text-[var(--dim)] underline underline-offset-2"
        >
          não controlar
        </button>
      </div>
    </div>
  );
}

function StockSection({
  products,
  settings,
  onNotice,
  onGoImport,
}: {
  products: Product[];
  settings: Settings;
  onNotice: (msg: string) => void;
  onGoImport: () => void;
}) {
  const queryClient = useQueryClient();
  const [search, setSearch] = useState("");
  // "" = todas; "main:<chave>" = categoria principal inteira;
  // senão é a chave da subcategoria.
  const [categoryFilter, setCategoryFilter] = useState("");
  const [statusFilter, setStatusFilter] = useState<StockStatus | "todos">("todos");
  const [expanded, setExpanded] = useState<ReadonlySet<number>>(new Set());
  const [showCount, setShowCount] = useState(60);
  const [saveStates, setSaveStates] = useState<Record<string, StockSaveState>>({});
  const savedTimers = useRef<Record<string, number>>({});
  // "Copiado!" no próprio botão de compartilhar (o aviso geral fica
  // no topo da página, longe de quem está no meio da lista).
  const [copiedKey, setCopiedKey] = useState<string | null>(null);
  const copiedTimer = useRef<number | null>(null);
  const markCopied = (key: string) => {
    setCopiedKey(key);
    if (copiedTimer.current) window.clearTimeout(copiedTimer.current);
    copiedTimer.current = window.setTimeout(() => setCopiedKey(null), 2500);
  };

  const sync = useQuery({
    queryKey: ["olist-sync"],
    queryFn: () => api.getOlistSyncStatus({}),
  });

  const saveKey = (args: StockSaveArgs) => `${args.id}|${args.variantLabel ?? ""}`;
  const saveStock = useMutation({
    mutationFn: async (args: StockSaveArgs) => await api.setProductStock(args),
    onMutate: async (args) => {
      setSaveStates((prev) => ({ ...prev, [saveKey(args)]: { state: "saving" } }));
      await queryClient.cancelQueries({ queryKey: ["catalog"] });
      const previous = queryClient.getQueryData<Catalog>(["catalog"]);
      if (previous) {
        queryClient.setQueryData<Catalog>(["catalog"], {
          ...previous,
          products: previous.products.map((p) =>
            p.id === args.id ? applyStockLocal(p, args) : p,
          ),
        });
      }
      return { previous };
    },
    onSuccess: (data, args) => {
      // Resposta do servidor manda: acerta a linha com o gravado.
      queryClient.setQueryData<Catalog>(["catalog"], (prev) =>
        prev
          ? {
              ...prev,
              products: prev.products.map((p) =>
                p.id === data.id
                  ? {
                      ...p,
                      stock: data.stock,
                      variants: p.variants.map((v) => {
                        const found = data.variants.find((d) => d.label === v.label);
                        return found ? { ...v, stock: found.stock } : v;
                      }),
                    }
                  : p,
              ),
            }
          : prev,
      );
      const key = saveKey(args);
      setSaveStates((prev) => ({ ...prev, [key]: { state: "saved" } }));
      if (savedTimers.current[key]) window.clearTimeout(savedTimers.current[key]);
      savedTimers.current[key] = window.setTimeout(() => {
        setSaveStates((prev) => {
          const next = { ...prev };
          delete next[key];
          return next;
        });
      }, 2500);
    },
    onError: (err, args, context) => {
      if (context?.previous) {
        queryClient.setQueryData<Catalog>(["catalog"], context.previous);
      }
      const message =
        err instanceof Error && err.message
          ? err.message
          : "Não foi possível salvar o estoque. Tenta de novo.";
      setSaveStates((prev) => ({
        ...prev,
        [saveKey(args)]: { state: "error", message },
      }));
      onNotice(message);
    },
  });

  const commit = (id: number, variantLabel: string | null, stock: number | null) =>
    saveStock.mutate({ id, variantLabel, stock });

  const shareProduct = async (p: Product) => {
    const feedback = await shareStoreLink(
      settings,
      `/produto/${productSlug(p)}`,
      p.name,
      `${p.name} na Dr. Giga Suplementos — ${brl(effectivePrice(p))}`,
    );
    if (feedback.startsWith("Copiado")) markCopied(`produto-${p.id}`);
    else if (feedback) onNotice(feedback);
  };

  // Categoria escolhida no filtro, pra compartilhar a prateleira toda.
  const selectedCategory = (() => {
    if (!categoryFilter) return null;
    if (categoryFilter.startsWith("main:")) {
      const main = TAXONOMY.find((m) => m.key === categoryFilter.slice(5));
      return main ? { key: main.key as string, label: main.label } : null;
    }
    const owner = TAXONOMY.find((m) =>
      m.subcategories.some((sub) => sub.key === categoryFilter),
    );
    const sub = owner?.subcategories.find((s) => s.key === categoryFilter);
    return owner && sub
      ? {
          key: sub.key as string,
          label:
            owner.subcategories.length > 1
              ? `${owner.label} · ${sub.label}`
              : owner.label,
        }
      : null;
  })();

  const shareCategory = async () => {
    if (!selectedCategory) return;
    const feedback = await shareStoreLink(
      settings,
      categorySharePath(selectedCategory.key),
      selectedCategory.label,
      `${selectedCategory.label} na Dr. Giga Suplementos — confere os produtos:`,
    );
    if (feedback.startsWith("Copiado")) markCopied("categoria");
    else if (feedback) onNotice(feedback);
  };

  const term = normalizeAreaName(search);
  const matchesCategory = (p: Product) => {
    if (!categoryFilter) return true;
    if (categoryFilter.startsWith("main:")) {
      return mainCategoryOf(p.category) === categoryFilter.slice(5);
    }
    return p.category === categoryFilter;
  };
  // Base da lista: categoria + busca. Os contadores de situação
  // contam dentro dessa base, pra não confundir (filtrando
  // Proteínas, "Zerados" é zerados de Proteínas).
  const inScope = products.filter(
    (p) =>
      matchesCategory(p) &&
      (!term ||
        normalizeAreaName(
          `${p.name} ${p.brand} ${p.sku} ${p.variants.map((v) => `${v.label} ${v.sku}`).join(" ")}`,
        ).includes(term)),
  );
  const visible = inScope
    .filter((p) => statusFilter === "todos" || stockStatusOf(p) === statusFilter)
    .sort((a, b) => a.name.localeCompare(b.name, "pt-BR"));

  const statusChips: { key: StockStatus | "todos"; label: string; count: number }[] = [
    { key: "todos", label: "Todos", count: inScope.length },
    {
      key: "em-estoque",
      label: "Em estoque",
      count: inScope.filter((p) => stockStatusOf(p) === "em-estoque").length,
    },
    {
      key: "acabando",
      label: "Acabando (3 ou menos)",
      count: inScope.filter((p) => stockStatusOf(p) === "acabando").length,
    },
    {
      key: "zerado",
      label: "Zerados",
      count: inScope.filter((p) => stockStatusOf(p) === "zerado").length,
    },
    {
      key: "sem-controle",
      label: "Sem controle",
      count: inScope.filter((p) => stockStatusOf(p) === "sem-controle").length,
    },
  ];

  const resetList = () => setShowCount(60);
  const lastImport = sync.data?.lastImportAt
    ? new Date(sync.data.lastImportAt).toLocaleString("pt-BR", {
        timeZone: "America/Recife",
        day: "2-digit",
        month: "2-digit",
        year: "numeric",
        hour: "2-digit",
        minute: "2-digit",
      })
    : null;

  return (
    <section className="mt-6">
      <h3 className="font-display text-lg font-extrabold uppercase">Estoque</h3>
      <p className="mt-1 text-sm text-[var(--dim)]">
        Toca em − ou +, ou digita a quantidade: salva na hora, sem botão de confirmar, e a
        vitrine acompanha — zerou, o produto aparece esgotado pro cliente. Produto com
        sabores: toca em “Sabores” e ajusta um por um.
      </p>

      <details className="mt-4 rounded-2xl border border-[var(--border)] px-4 py-3">
        <summary className="flex min-h-11 cursor-pointer items-center gap-2 text-sm font-bold">
          <RefreshCw size={17} className="shrink-0 text-[var(--accent)]" aria-hidden />
          <span>
            Sincronização com a Olist: planilha manual
            {lastImport ? ` · última importação ${lastImport}` : ""}
          </span>
        </summary>
        <div className="mt-2 text-sm text-[var(--dim)]">
          {sync.isPending && <p>Conferindo o estado da sincronização…</p>}
          {sync.data && (
            <>
              <p>
                {lastImport
                  ? `Última importação aplicada em ${lastImport}${
                      sync.data.lastImportFileName
                        ? `, do arquivo ${sync.data.lastImportFileName}`
                        : ""
                    }${
                      sync.data.lastImportInserted !== null &&
                      sync.data.lastImportUpdated !== null
                        ? ` (${sync.data.lastImportInserted} novos, ${sync.data.lastImportUpdated} atualizados)`
                        : ""
                    }.`
                  : "Nenhuma importação registrada nesta base ainda."}{" "}
                Hoje {sync.data.olistProducts} produtos vieram da Olist e{" "}
                {sync.data.manualProducts} foram cadastrados na mão, de{" "}
                {sync.data.totalProducts} no total.
              </p>
              <p className="mt-2">
                Como funciona hoje: tu exportas a planilha na Olist e importas na aba
                Importar — estoque, preço, foto e descrição atualizam pelo código (SKU),
                sem duplicar. O ajuste manual que fizeres aqui vale na hora na vitrine,
                mas na próxima importação o estoque da Olist vem por cima. A sincronização
                automática, com o estoque andando sozinho entre a Olist e o mini-site, é o
                passo 4 do roteiro e ainda não está ligada — quando entrar, ela aparece
                aqui.
              </p>
              <button
                type="button"
                onClick={onGoImport}
                className="mt-3 flex min-h-11 items-center gap-1.5 rounded-full bg-black px-4 text-sm font-bold text-white"
              >
                <Upload size={15} aria-hidden /> Importar planilha da Olist
              </button>
            </>
          )}
          {sync.isError && (
            <p>Não consegui conferir a sincronização agora. Fecha e abre essa aba de novo.</p>
          )}
        </div>
      </details>

      <label className="mt-4 flex min-h-12 items-center gap-2.5 rounded-full border border-[var(--border)] bg-[var(--space-surface-alt)] px-4 focus-within:border-black focus-within:bg-white">
        <Search size={18} className="shrink-0 text-[var(--dim)]" aria-hidden />
        <input
          type="search"
          value={search}
          onChange={(e) => {
            setSearch(e.target.value);
            resetList();
          }}
          placeholder="Buscar por nome, marca, código (SKU) ou sabor…"
          aria-label="Buscar produto no estoque"
          className="w-full bg-transparent py-2 text-base outline-none placeholder:text-[var(--dim)]"
        />
        {search && (
          <button
            type="button"
            onClick={() => {
              setSearch("");
              resetList();
            }}
            aria-label="Limpar busca do estoque"
            className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-white"
          >
            <X size={18} aria-hidden />
          </button>
        )}
      </label>

      <div className="mt-3 flex items-center gap-2">
        <label htmlFor="stock-category" className="sr-only">
          Filtrar estoque por categoria
        </label>
        <select
          id="stock-category"
          value={categoryFilter}
          onChange={(e) => {
            setCategoryFilter(e.target.value);
            resetList();
          }}
          className="min-h-12 min-w-0 flex-1 rounded-full border-2 border-[var(--border)] bg-white px-4 text-sm font-semibold outline-none focus:border-black"
        >
          <option value="">Todas as categorias</option>
          {TAXONOMY.map((main) =>
            main.subcategories.length > 1 ? (
              <optgroup key={main.key} label={main.label}>
                <option value={`main:${main.key}`}>Todas de {main.label}</option>
                {main.subcategories.map((sub) => (
                  <option key={sub.key} value={sub.key}>
                    {sub.label}
                  </option>
                ))}
              </optgroup>
            ) : (
              <option key={main.key} value={`main:${main.key}`}>
                {main.label}
              </option>
            ),
          )}
        </select>
        {selectedCategory && (
          <button
            type="button"
            onClick={() => void shareCategory()}
            aria-label={`Compartilhar categoria ${selectedCategory.label}`}
            className={`flex min-h-12 shrink-0 items-center gap-1.5 rounded-full border-2 px-4 font-display text-[13px] font-extrabold uppercase ${
              copiedKey === "categoria"
                ? "border-[#128c4b] bg-[#e3f4ea] text-[#128c4b]"
                : "border-black bg-white"
            }`}
          >
            {copiedKey === "categoria" ? (
              <>
                <Check size={15} aria-hidden /> Copiado!
              </>
            ) : (
              <>
                <Share2 size={15} aria-hidden /> Compartilhar
              </>
            )}
          </button>
        )}
      </div>
      {!settings.publicStoreUrl.trim() && (
        <p className="mt-2 text-xs text-[var(--dim)]">
          Compartilhar copia o endereço do produto ou da categoria (ex.:{" "}
          {categorySharePath("proteinas")}). Quando o site tiver o endereço público
          configurado em Gerenciar &gt; Loja, o link vai completo e direto.
        </p>
      )}

      <div
        className="mt-3 flex flex-wrap gap-2"
        role="group"
        aria-label="Filtrar estoque por situação"
      >
        {statusChips.map((chip) => (
          <button
            key={chip.key}
            type="button"
            onClick={() => {
              setStatusFilter(chip.key);
              resetList();
            }}
            aria-pressed={statusFilter === chip.key}
            aria-label={`Filtrar estoque: ${chip.label}`}
            className={`min-h-11 rounded-full px-3.5 text-sm font-bold ${
              statusFilter === chip.key
                ? "bg-[var(--accent)] text-white"
                : "border border-[var(--border)] bg-white"
            }`}
          >
            {chip.label} · {chip.count}
          </button>
        ))}
      </div>

      <p className="mt-3 text-sm text-[var(--dim)]" role="status">
        {visible.length}{" "}
        {visible.length === 1 ? "produto" : "produtos"}
        {selectedCategory ? ` em ${selectedCategory.label}` : ""}
        {search ? ` com “${search}”` : ""}.
      </p>

      {visible.length === 0 && (
        <p className="mt-3 rounded-xl bg-[var(--space-surface-alt)] p-4 text-sm text-[var(--dim)]">
          Nenhum produto nesse filtro. Troca a categoria, a situação ou limpa a busca.
        </p>
      )}

      <ul className="mt-2 flex flex-col divide-y divide-[var(--border)] border-y border-[var(--border)]">
        {visible.slice(0, showCount).map((p) => {
          const image = productImage(p);
          const status = stockStatusOf(p);
          const total = stockTotal(p);
          const zeroFlavors = p.variants.filter((v) => v.stock === 0).length;
          const flavorMatch =
            term.length > 0 &&
            p.variants.some((v) => normalizeAreaName(v.label).includes(term));
          const isExpanded = expanded.has(p.id) || flavorMatch;
          const badges: { label: string; className: string }[] = [];
          if (status === "zerado")
            badges.push({ label: "Zerado", className: "bg-[#fde8ec] text-[var(--accent)]" });
          if (status === "acabando")
            badges.push({ label: "Acabando", className: "bg-[#fdf0dd] text-[#b45309]" });
          if (!p.active)
            badges.push({
              label: "Oculto da vitrine",
              className: "bg-[var(--space-surface-alt)] text-[var(--dim)]",
            });
          if (!image)
            badges.push({
              label: "Sem foto — fora da vitrine",
              className: "bg-[#fdf0dd] text-[#b45309]",
            });
          if (p.needsCategory)
            badges.push({
              label: "Sem categoria — fora da vitrine",
              className: "bg-[#fdf0dd] text-[#b45309]",
            });
          return (
            <li key={p.id} className="py-3">
              <div className="flex items-start gap-3">
                <div className="h-12 w-12 shrink-0 overflow-hidden rounded-lg bg-[var(--space-surface-alt)]">
                  {image ? (
                    <img src={image} alt="" className="h-full w-full object-contain" />
                  ) : (
                    <div className="flex h-full w-full items-center justify-center">
                      <Package size={18} className="text-[var(--dim)]" aria-hidden />
                    </div>
                  )}
                </div>
                <div className="min-w-0 flex-1">
                  <p className="text-sm font-extrabold leading-tight">{p.name}</p>
                  <p className="text-xs text-[var(--dim)]">
                    {p.brand ? `${p.brand} · ` : ""}
                    {p.needsCategory ? "Sem categoria" : CATEGORY_LABELS[p.category]}
                    {p.sku ? ` · SKU ${p.sku}` : ""}
                  </p>
                  {badges.length > 0 && (
                    <p className="mt-1 flex flex-wrap gap-1">
                      {badges.map((badge) => (
                        <span
                          key={badge.label}
                          className={`rounded-md px-2 py-0.5 text-[11px] font-bold uppercase tracking-wide ${badge.className}`}
                        >
                          {badge.label}
                        </span>
                      ))}
                    </p>
                  )}
                </div>
                <button
                  type="button"
                  onClick={() => void shareProduct(p)}
                  aria-label={`Compartilhar ${p.name}`}
                  className={`flex h-11 shrink-0 items-center justify-center gap-1 rounded-full border px-2 ${
                    copiedKey === `produto-${p.id}`
                      ? "border-[#128c4b] bg-[#e3f4ea] text-[#128c4b]"
                      : "w-11 border-[var(--border)]"
                  }`}
                >
                  {copiedKey === `produto-${p.id}` ? (
                    <>
                      <Check size={16} aria-hidden />
                      <span className="text-xs font-bold">Copiado!</span>
                    </>
                  ) : (
                    <Share2 size={16} aria-hidden />
                  )}
                </button>
              </div>

              <div className="mt-2 flex items-start justify-between gap-3 pl-[60px]">
                {p.variants.length > 0 ? (
                  <>
                    <button
                      type="button"
                      onClick={() =>
                        setExpanded((prev) => {
                          const next = new Set(prev);
                          if (next.has(p.id)) next.delete(p.id);
                          else next.add(p.id);
                          return next;
                        })
                      }
                      aria-expanded={isExpanded}
                      aria-label={`${isExpanded ? "Fechar" : "Ver"} sabores de ${p.name}`}
                      className="flex min-h-11 shrink-0 items-center gap-1.5 whitespace-nowrap rounded-full border border-[var(--border)] bg-white px-3.5 text-sm font-bold"
                    >
                      Sabores ({p.variants.length})
                      {isExpanded ? (
                        <ChevronUp size={16} aria-hidden />
                      ) : (
                        <ChevronDown size={16} aria-hidden />
                      )}
                    </button>
                    <p className="pt-2 text-right text-sm font-semibold">
                      {total === null ? (
                        <span className="text-[var(--dim)]">Sem controle</span>
                      ) : (
                        <>
                          Total: {total}
                          {zeroFlavors > 0 && (
                            <span className="text-[var(--accent)]">
                              {" "}
                              · {zeroFlavors}{" "}
                              {zeroFlavors === 1 ? "sabor zerado" : "sabores zerados"}
                            </span>
                          )}
                        </>
                      )}
                    </p>
                  </>
                ) : (
                  <>
                    <p className="pt-2 text-sm font-semibold text-[var(--dim)]">
                      {brl(effectivePrice(p))}
                    </p>
                    <StockStepper
                      value={p.stock}
                      label={p.name}
                      saveState={saveStates[`${p.id}|`]}
                      onCommit={(stock) => commit(p.id, null, stock)}
                    />
                  </>
                )}
              </div>

              {p.variants.length > 0 && isExpanded && (
                <ul className="mt-2 flex flex-col divide-y divide-[var(--border)] rounded-2xl bg-[var(--space-surface-alt)] px-3.5 py-1 sm:ml-[60px]">
                  {p.variants.map((variant) => (
                    <li
                      key={variant.label}
                      className="flex items-center justify-between gap-3 py-2"
                    >
                      <div className="min-w-0">
                        <p
                          className={`text-sm font-bold leading-tight ${
                            variant.stock === 0 ? "text-[var(--accent)]" : ""
                          }`}
                        >
                          {variant.label}
                          {variant.stock === 0 ? " · zerado" : ""}
                        </p>
                        {variant.sku && (
                          <p className="text-xs text-[var(--dim)]">SKU {variant.sku}</p>
                        )}
                      </div>
                      <StockStepper
                        value={variant.stock}
                        label={`${p.name}, sabor ${variant.label}`}
                        saveState={saveStates[`${p.id}|${variant.label}`]}
                        onCommit={(stock) => commit(p.id, variant.label, stock)}
                      />
                    </li>
                  ))}
                </ul>
              )}
            </li>
          );
        })}
      </ul>

      {visible.length > showCount && (
        <button
          type="button"
          onClick={() => setShowCount((count) => count + 60)}
          className="mt-4 flex min-h-12 w-full items-center justify-center rounded-full border-2 border-black bg-white font-display text-sm font-extrabold uppercase"
        >
          Mostrar mais produtos (restam {visible.length - showCount})
        </button>
      )}
    </section>
  );
}

function CategoriesSection({
  products,
  settings,
  onNotice,
}: {
  products: Product[];
  settings: Settings;
  onNotice: (msg: string) => void;
}) {
  const queryClient = useQueryClient();
  const save = useMutation({
    mutationFn: async (args: Parameters<typeof api.saveSettings>[0]) =>
      await api.saveSettings(args),
    onError: () => onNotice("Não foi possível salvar as categorias."),
    onSettled: () => queryClient.invalidateQueries({ queryKey: ["catalog"] }),
  });
  // Foto do bloco da categoria: produto representativo da base
  // (padrão), outro produto escolhido aqui ou imagem enviada.
  const saveImage = useMutation({
    mutationFn: async (args: Parameters<typeof api.saveCategoryImage>[0]) =>
      await api.saveCategoryImage(args),
    onSuccess: (data) =>
      onNotice(
        data.hasUpload
          ? "Imagem da categoria salva."
          : data.isDefault
            ? "Categoria voltou pra foto padrão."
            : `Foto da categoria: ${data.productName}.`,
      ),
    onError: (err) =>
      onNotice(
        err instanceof Error && err.message
          ? err.message
          : "Não foi possível salvar a foto da categoria.",
      ),
    onSettled: () => queryClient.invalidateQueries({ queryKey: ["catalog"] }),
  });
  const uploadCategoryImage = async (category: MainCategoryKey, file: File) => {
    try {
      const image = await fileToBase64(file);
      saveImage.mutate({ category, image });
    } catch {
      onNotice("Não deu pra ler essa imagem. Tenta outra foto.");
    }
  };

  const orderedMains = [...TAXONOMY].sort((a, b) => {
    const orderA = settings.categoryOrder.indexOf(a.key);
    const orderB = settings.categoryOrder.indexOf(b.key);
    return (orderA === -1 ? 99 : orderA) - (orderB === -1 ? 99 : orderB);
  });

  const toggleHidden = (key: string, label: string) => {
    const hidden = settings.hiddenCategories.includes(key)
      ? settings.hiddenCategories.filter((k) => k !== key)
      : [...settings.hiddenCategories, key];
    save.mutate({ hiddenCategories: hidden });
    onNotice(
      settings.hiddenCategories.includes(key)
        ? `${label} visível na vitrine.`
        : `${label} oculto da vitrine.`,
    );
  };

  const move = (index: number, direction: -1 | 1) => {
    const keys = orderedMains.map((main) => main.key);
    const target = index + direction;
    if (target < 0 || target >= keys.length) return;
    const [moved] = keys.splice(index, 1);
    if (!moved) return;
    keys.splice(target, 0, moved);
    save.mutate({ categoryOrder: keys });
  };

  const [copiedCategory, setCopiedCategory] = useState<string | null>(null);
  const shareCategory = async (key: string, label: string) => {
    const feedback = await shareStoreLink(
      settings,
      categorySharePath(key),
      label,
      `${label} na Dr. Giga Suplementos — confere os produtos:`,
    );
    if (feedback.startsWith("Copiado")) {
      setCopiedCategory(key);
      window.setTimeout(() => setCopiedCategory(null), 2500);
    } else if (feedback) {
      onNotice(feedback);
    }
  };

  const shareButton = (key: string, label: string) => (
    <button
      type="button"
      onClick={() => void shareCategory(key, label)}
      aria-label={`Compartilhar categoria ${label}`}
      className={`flex h-11 shrink-0 items-center justify-center gap-1 rounded-full border px-2 ${
        copiedCategory === key
          ? "border-[#128c4b] bg-[#e3f4ea] text-[#128c4b]"
          : "w-11 border-[var(--border)]"
      }`}
    >
      {copiedCategory === key ? (
        <>
          <Check size={16} aria-hidden />
          <span className="text-xs font-bold">Copiado!</span>
        </>
      ) : (
        <Share2 size={16} aria-hidden />
      )}
    </button>
  );

  const toggleButton = (key: string, label: string) => {
    const hidden = settings.hiddenCategories.includes(key);
    return (
      <button
        type="button"
        onClick={() => toggleHidden(key, label)}
        aria-pressed={!hidden}
        aria-label={hidden ? `Mostrar ${label} na vitrine` : `Ocultar ${label} da vitrine`}
        className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-full border ${
          hidden ? "border-[var(--border)] text-[var(--dim)]" : "border-black bg-black text-white"
        }`}
      >
        {hidden ? <EyeOff size={16} aria-hidden /> : <Eye size={16} aria-hidden />}
      </button>
    );
  };

  return (
    <section className="mt-6">
      <h3 className="font-display text-lg font-extrabold uppercase">Categorias da vitrine</h3>
      <p className="mt-1 text-sm text-[var(--dim)]">
        Olho aberto = aparece pro cliente; fechado = some da vitrine (os produtos continuam
        cadastrados). As setinhas mudam a ordem dos blocos na página inicial, e o botão de
        compartilhar manda o endereço da categoria pra quem tu quiseres. A foto de
        cada bloco é de um produto representativo da loja — troca por outro produto da
        categoria ou envia uma imagem, quando quiseres.
      </p>
      <ul className="mt-4 flex flex-col gap-3">
        {orderedMains.map((main, index) => {
          const mainHidden = settings.hiddenCategories.includes(main.key);
          return (
            <li
              key={main.key}
              className={`rounded-2xl border border-[var(--border)] p-4 ${mainHidden ? "opacity-60" : ""}`}
            >
              <div className="flex items-center gap-2">
                <p className="min-w-0 flex-1 font-display text-base font-extrabold uppercase">
                  {main.label}
                  {mainHidden && (
                    <span className="ml-2 rounded-md bg-[var(--space-surface-alt)] px-2 py-0.5 text-[11px] font-bold uppercase tracking-wide text-[var(--dim)]">
                      Oculta
                    </span>
                  )}
                </p>
                <button
                  type="button"
                  onClick={() => move(index, -1)}
                  disabled={index === 0}
                  aria-label={`Subir categoria ${main.label}`}
                  className="flex h-11 w-11 items-center justify-center rounded-full border border-[var(--border)] disabled:opacity-30"
                >
                  <ChevronUp size={18} aria-hidden />
                </button>
                <button
                  type="button"
                  onClick={() => move(index, 1)}
                  disabled={index === orderedMains.length - 1}
                  aria-label={`Descer categoria ${main.label}`}
                  className="flex h-11 w-11 items-center justify-center rounded-full border border-[var(--border)] disabled:opacity-30"
                >
                  <ChevronDown size={18} aria-hidden />
                </button>
                {shareButton(main.key, main.label)}
                {toggleButton(main.key, main.label)}
              </div>
              {(() => {
                const choice = settings.categoryImageChoices[main.key];
                const imageUrl = settings.categoryImages[main.key];
                const Icon = main.icon;
                const candidates = products
                  .filter(
                    (product) =>
                      mainCategoryOf(product.category) === main.key &&
                      product.active &&
                      !product.needsCategory &&
                      productImage(product),
                  )
                  .sort((a, b) => a.name.localeCompare(b.name, "pt-BR"));
                return (
                  <div className="mt-3 flex items-start gap-3 rounded-2xl bg-[var(--space-surface-alt)] p-3">
                    <span className="flex h-14 w-14 shrink-0 items-center justify-center overflow-hidden rounded-full bg-white ring-1 ring-[var(--border)]">
                      {imageUrl ? (
                        <img src={imageUrl} alt="" className="h-full w-full object-contain p-1" />
                      ) : (
                        <Icon size={22} aria-hidden />
                      )}
                    </span>
                    <div className="min-w-0 flex-1">
                      <label
                        htmlFor={`cat-image-${main.key}`}
                        className="text-sm font-semibold"
                      >
                        Foto do bloco {main.label}
                      </label>
                      <p className="text-xs text-[var(--dim)]">
                        {choice?.hasUpload
                          ? "Imagem enviada por ti."
                          : choice?.productName
                            ? `${choice.isDefault ? "Padrão" : "Escolhida por ti"}: ${choice.productName}.`
                            : "Sem produto com foto adequada — mostrando o ícone."}
                      </p>
                      <select
                        id={`cat-image-${main.key}`}
                        aria-label={`Escolher produto da foto da categoria ${main.label}`}
                        value={choice && !choice.isDefault && !choice.hasUpload ? String(choice.productId ?? "") : ""}
                        onChange={(e) => {
                          const productId = Number(e.target.value);
                          if (productId > 0) saveImage.mutate({ category: main.key, productId });
                        }}
                        className="mt-2 min-h-[52px] w-full rounded-2xl border-2 border-[var(--border)] bg-white px-3 py-2 text-sm outline-none focus:border-black"
                      >
                        <option value="">Escolher produto da categoria…</option>
                        {candidates.map((product) => (
                          <option key={product.id} value={product.id}>
                            {product.name}
                          </option>
                        ))}
                      </select>
                      <div className="mt-2 flex flex-wrap gap-2">
                        <label
                          className="flex min-h-11 cursor-pointer items-center gap-1.5 rounded-full border-2 border-black bg-white px-4 font-display text-[13px] font-extrabold uppercase"
                        >
                          <ImagePlus size={15} aria-hidden /> Enviar imagem
                          <input
                            type="file"
                            accept="image/jpeg,image/png,image/webp,image/gif"
                            aria-label={`Enviar imagem pra categoria ${main.label}`}
                            className="sr-only"
                            onChange={(e) => {
                              const file = e.target.files?.[0];
                              if (file) void uploadCategoryImage(main.key, file);
                              e.target.value = "";
                            }}
                          />
                        </label>
                        {choice && !choice.isDefault && (
                          <button
                            type="button"
                            disabled={saveImage.isPending}
                            onClick={() => saveImage.mutate({ category: main.key, productId: null })}
                            aria-label={`Voltar foto da categoria ${main.label} ao padrão`}
                            className="min-h-11 rounded-full border-2 border-[var(--border)] bg-white px-4 font-display text-[13px] font-extrabold uppercase disabled:opacity-40"
                          >
                            Voltar ao padrão
                          </button>
                        )}
                      </div>
                    </div>
                  </div>
                );
              })()}
              {main.subcategories.length > 1 && (
                <ul className="mt-2 flex flex-col divide-y divide-[var(--border)]">
                  {main.subcategories.map((sub) => {
                    const subHidden = settings.hiddenCategories.includes(sub.key);
                    return (
                      <li key={sub.key} className="flex items-center gap-2 py-1.5">
                        <p className={`min-w-0 flex-1 text-sm font-semibold ${subHidden ? "text-[var(--dim)] line-through" : ""}`}>
                          {sub.label}
                        </p>
                        {shareButton(sub.key, `${main.label} · ${sub.label}`)}
                        {toggleButton(sub.key, `${main.label} · ${sub.label}`)}
                      </li>
                    );
                  })}
                </ul>
              )}
            </li>
          );
        })}
      </ul>
    </section>
  );
}

// Objetivos da página inicial: o dono mostra/oculta cada quadradinho e
// ajusta a curadoria produto a produto. O padrão é automático (pelas
// categorias); incluir/retirar na mão fica guardado e não some quando a
// planilha da Olist é reimportada. "Automático" desfaz o ajuste manual.
function GoalsSection({
  products,
  settings,
  onNotice,
}: {
  products: Product[];
  settings: Settings;
  onNotice: (msg: string) => void;
}) {
  const queryClient = useQueryClient();
  const [goalKey, setGoalKey] = useState<GoalKey>("massa-muscular");
  const [filter, setFilter] = useState<"no-objetivo" | "ajustados" | "todos">(
    "no-objetivo",
  );
  const [search, setSearch] = useState("");
  const [showAll, setShowAll] = useState(false);
  const [message, setMessage] = useState("");

  const goal = GOALS.find((g) => g.key === goalKey) ?? GOALS[0];
  const invalidate = () => queryClient.invalidateQueries({ queryKey: ["catalog"] });

  const setProductGoal = useMutation({
    mutationFn: async (args: {
      product: Product;
      goal: GoalDef;
      state: GoalOverrideState;
    }) =>
      await api.setProductGoal({
        productId: args.product.id,
        goal: args.goal.key,
        state: args.state,
      }),
    onSuccess: (_data, args) => {
      const blockReason = storefrontBlockReason(args.product, settings);
      const text =
        args.state === "exclude"
          ? `${args.product.name} retirado de ${args.goal.label}.`
          : args.state === "include"
            ? `${args.product.name} incluído em ${args.goal.label}.${blockReason ? ` Ele continua fora da vitrine (${blockReason}) até isso ser resolvido.` : ""}`
            : `${args.product.name} voltou ao automático em ${args.goal.label}.`;
      setMessage(text);
      onNotice(text);
    },
    onError: () =>
      setMessage("Não foi possível salvar o ajuste. Tenta de novo."),
    onSettled: invalidate,
  });

  const setGoalVisibility = useMutation({
    mutationFn: async (args: { goal: GoalDef; visible: boolean }) =>
      await api.setGoalVisibility({ goal: args.goal.key, visible: args.visible }),
    onSuccess: (_data, args) => {
      const text = args.visible
        ? `Quadradinho ${args.goal.label} visível na página inicial.`
        : `Quadradinho ${args.goal.label} oculto da página inicial.`;
      setMessage(text);
      onNotice(text);
    },
    onError: () =>
      setMessage("Não foi possível salvar a visibilidade. Tenta de novo."),
    onSettled: invalidate,
  });

  if (!goal) return null;

  const storefrontCount = (g: GoalDef) =>
    products.filter((p) => inStorefront(p, settings) && inGoal(p, g, settings)).length;
  const adjustedCount = products.filter(
    (p) => goalOverrideState(p, goal.key, settings) !== "auto",
  ).length;
  const goalHidden = settings.goalCuration.hiddenGoals.includes(goal.key);
  const GoalIcon = goal.icon;

  const normalize = (text: string) =>
    text
      .normalize("NFD")
      .replace(/[\u0300-\u036f]/g, "")
      .toLowerCase();
  const searchTokens = normalize(search).split(/\s+/).filter(Boolean);
  const base =
    filter === "no-objetivo"
      ? products.filter((p) => inGoal(p, goal, settings))
      : filter === "ajustados"
        ? products.filter((p) => goalOverrideState(p, goal.key, settings) !== "auto")
        : products;
  const rows = base
    .filter((p) => {
      if (searchTokens.length === 0) return true;
      const haystack = normalize(
        `${p.name} ${p.brand} ${p.sku} ${CATEGORY_LABELS[p.category]} ${p.flavor}`,
      );
      return searchTokens.every((token) => haystack.includes(token));
    })
    .sort(
      (a, b) =>
        Number(inGoal(b, goal, settings)) - Number(inGoal(a, goal, settings)) ||
        Number(inStorefront(b, settings)) - Number(inStorefront(a, settings)) ||
        Number(isOutOfStock(a)) - Number(isOutOfStock(b)) ||
        a.name.localeCompare(b.name, "pt-BR"),
    );
  const visibleRows = showAll ? rows : rows.slice(0, 60);
  const pending = setProductGoal.isPending || setGoalVisibility.isPending;

  return (
    <section className="mt-6">
      <h3 className="font-display text-lg font-extrabold uppercase">
        Quadradinhos por objetivo
      </h3>
      <p className="mt-1 text-sm text-[var(--dim)]">
        Os objetivos da página inicial juntam produtos de várias categorias. O padrão é
        automático, pelas categorias de cada produto. Se tu incluíres ou retirares um
        produto na mão, o ajuste fica guardado e não some quando a planilha da Olist for
        reimportada. Produto sem foto, sem categoria ou oculto continua fora da vitrine,
        mesmo incluído aqui.
      </p>

      <div
        className="mt-4 flex flex-wrap gap-2"
        role="group"
        aria-label="Escolher objetivo pra ajustar"
      >
        {GOALS.map((g) => {
          const Icon = g.icon;
          const hidden = settings.goalCuration.hiddenGoals.includes(g.key);
          const isSelected = g.key === goal.key;
          return (
            <button
              key={g.key}
              type="button"
              onClick={() => {
                setGoalKey(g.key);
                setShowAll(false);
                setMessage("");
              }}
              aria-pressed={isSelected}
              aria-label={`Ajustar objetivo ${g.label}, ${storefrontCount(g)} produtos na vitrine${hidden ? ", quadradinho oculto" : ""}`}
              className={`flex min-h-11 items-center gap-1.5 rounded-full px-3.5 text-sm font-bold ${
                isSelected
                  ? "bg-black text-white"
                  : "border border-[var(--border)] bg-white"
              } ${hidden ? "opacity-60" : ""}`}
            >
              <Icon size={15} aria-hidden /> {g.label} · {storefrontCount(g)}
              {hidden && <span className="text-[11px] uppercase">Oculto</span>}
            </button>
          );
        })}
      </div>

      <div className="mt-4 rounded-3xl border border-[var(--border)] p-4">
        <div className="flex items-start gap-3">
          <span
            className={`flex h-12 w-12 shrink-0 items-center justify-center rounded-full ${goal.iconClass}`}
          >
            <GoalIcon size={23} aria-hidden />
          </span>
          <div className="min-w-0 flex-1">
            <p className="font-display text-base font-extrabold uppercase">{goal.label}</p>
            <p className="text-sm text-[var(--dim)]">{goal.description}</p>
            <p className="mt-1 text-[13px] font-semibold">
              {storefrontCount(goal)}{" "}
              {storefrontCount(goal) === 1 ? "produto" : "produtos"} na vitrine
              {adjustedCount > 0 &&
                ` · ${adjustedCount} ${adjustedCount === 1 ? "ajuste manual" : "ajustes manuais"}`}
              {goalHidden && " · quadradinho oculto"}
            </p>
          </div>
          <button
            type="button"
            disabled={pending}
            onClick={() =>
              setGoalVisibility.mutate({ goal, visible: goalHidden })
            }
            aria-pressed={!goalHidden}
            aria-label={
              goalHidden
                ? `Mostrar quadradinho ${goal.label} na página inicial`
                : `Ocultar quadradinho ${goal.label} da página inicial`
            }
            className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-full border disabled:opacity-40 ${
              goalHidden
                ? "border-[var(--border)] text-[var(--dim)]"
                : "border-black bg-black text-white"
            }`}
          >
            {goalHidden ? <EyeOff size={16} aria-hidden /> : <Eye size={16} aria-hidden />}
          </button>
        </div>
        <p className="mt-2 text-[13px] text-[var(--dim)]">
          {goalHidden
            ? "O quadradinho está oculto: o cliente não vê este objetivo na página inicial. Toca no olho pra mostrar."
            : "O bloco aparece na página inicial, depois das categorias e dos primeiros destaques. Toca no olho pra ocultar."}
        </p>
      </div>

      {message && (
        <p role="status" className="mt-3 text-sm font-semibold text-[#128c4b]">
          {message}
        </p>
      )}

      <div
        className="mt-5 flex flex-wrap gap-2"
        role="group"
        aria-label="Filtrar produtos do objetivo"
      >
        {(
          [
            { key: "no-objetivo", label: "No objetivo" },
            { key: "ajustados", label: `Ajustados na mão (${adjustedCount})` },
            { key: "todos", label: "Todos os produtos" },
          ] as const
        ).map((item) => (
          <button
            key={item.key}
            type="button"
            onClick={() => {
              setFilter(item.key);
              setShowAll(false);
            }}
            aria-pressed={filter === item.key}
            aria-label={`Filtrar: ${item.label}`}
            className={`min-h-11 rounded-full px-4 text-sm font-bold ${
              filter === item.key
                ? "bg-[var(--accent)] text-white"
                : "border border-[var(--border)] bg-white"
            }`}
          >
            {item.label}
          </button>
        ))}
      </div>

      <label className="mt-3 flex min-h-12 items-center gap-2.5 rounded-full border border-[var(--border)] bg-[var(--space-surface-alt)] px-4 focus-within:border-black focus-within:bg-white">
        <Search size={18} className="shrink-0 text-[var(--dim)]" aria-hidden />
        <input
          type="search"
          value={search}
          onChange={(e) => {
            setSearch(e.target.value);
            setShowAll(false);
          }}
          placeholder="Buscar produto pra incluir ou retirar..."
          aria-label={`Buscar produto pra ajustar em ${goal.label}`}
          className="w-full bg-transparent py-2 text-base outline-none placeholder:text-[var(--dim)]"
        />
        {search && (
          <button
            type="button"
            onClick={() => setSearch("")}
            aria-label="Limpar busca de produto"
            className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-white"
          >
            <X size={18} aria-hidden />
          </button>
        )}
      </label>

      <p className="mt-3 text-sm text-[var(--dim)]">
        {rows.length} {rows.length === 1 ? "produto" : "produtos"}
        {filter === "no-objetivo" && ` em ${goal.label}`}
        {filter === "ajustados" && " com ajuste manual"}
        {search.trim() && ` pra “${search.trim()}”`}
        {!showAll && rows.length > visibleRows.length &&
          ` — mostrando os ${visibleRows.length} primeiros, busca pra refinar`}
      </p>

      {rows.length === 0 && (
        <p className="mt-3 rounded-2xl bg-[var(--space-surface-alt)] p-4 text-sm text-[var(--dim)]">
          {filter === "ajustados"
            ? "Nenhum ajuste manual neste objetivo ainda. Tudo está no automático, pelas categorias."
            : search.trim()
              ? "Nenhum produto com esse nome por aqui. Confere a escrita ou limpa a busca."
              : "Nenhum produto neste objetivo ainda. Inclui produtos pela aba Todos os produtos."}
        </p>
      )}

      <ul className="mt-3 flex flex-col gap-2.5">
        {visibleRows.map((p) => {
          const override = goalOverrideState(p, goal.key, settings);
          const effective = inGoal(p, goal, settings);
          const blockReason = storefrontBlockReason(p, settings);
          const image = productImage(p);
          return (
            <li
              key={p.id}
              className="flex items-center gap-3 rounded-2xl border border-[var(--border)] p-3"
            >
              <span className="flex h-14 w-14 shrink-0 items-center justify-center overflow-hidden rounded-xl bg-white">
                {image ? (
                  <img src={image} alt="" className="h-full w-full object-contain" />
                ) : (
                  <Package size={22} className="text-[var(--dim)]" aria-hidden />
                )}
              </span>
              <div className="min-w-0 flex-1">
                <p className="line-clamp-2 text-sm font-bold leading-tight">{p.name}</p>
                <p className="mt-0.5 text-[12px] font-medium text-[var(--dim)]">
                  {CATEGORY_LABELS[p.category]}
                  {p.sku && ` · ${p.sku}`}
                </p>
                <p className="mt-1 flex flex-wrap gap-1">
                  <span
                    className={`rounded-md px-1.5 py-0.5 text-[11px] font-bold uppercase tracking-wide ${
                      override === "include"
                        ? "bg-[#e3f4ea] text-[#128c4b]"
                        : override === "exclude"
                          ? "bg-[#fde8ec] text-[var(--accent)]"
                          : effective
                            ? "bg-[var(--space-surface-alt)] text-[var(--text)]"
                            : "bg-[var(--space-surface-alt)] text-[var(--dim)]"
                    }`}
                  >
                    {override === "include"
                      ? "Incluído na mão"
                      : override === "exclude"
                        ? "Retirado na mão"
                        : effective
                          ? "Automático"
                          : "Fora do objetivo"}
                  </span>
                  {blockReason && (
                    <span className="rounded-md bg-[#6b6660] px-1.5 py-0.5 text-[11px] font-bold uppercase tracking-wide text-white">
                      Fora da vitrine: {blockReason}
                    </span>
                  )}
                  {!blockReason && isOutOfStock(p) && (
                    <span className="rounded-md bg-[#6b6660] px-1.5 py-0.5 text-[11px] font-bold uppercase tracking-wide text-white">
                      Esgotado
                    </span>
                  )}
                </p>
              </div>
              <div className="flex shrink-0 flex-col gap-1.5">
                {effective ? (
                  <button
                    type="button"
                    disabled={pending}
                    onClick={() =>
                      setProductGoal.mutate({ product: p, goal, state: "exclude" })
                    }
                    aria-label={`Retirar ${p.name} de ${goal.label}`}
                    className="min-h-11 rounded-full border-2 border-black bg-white px-3.5 text-sm font-bold disabled:opacity-40"
                  >
                    Retirar
                  </button>
                ) : (
                  <button
                    type="button"
                    disabled={pending}
                    onClick={() =>
                      setProductGoal.mutate({
                        product: p,
                        goal,
                        state: autoInGoal(p, goal) ? "auto" : "include",
                      })
                    }
                    aria-label={`Incluir ${p.name} em ${goal.label}`}
                    className="min-h-11 rounded-full bg-black px-3.5 text-sm font-bold text-white disabled:opacity-40"
                  >
                    Incluir
                  </button>
                )}
                {override !== "auto" && (
                  <button
                    type="button"
                    disabled={pending}
                    onClick={() =>
                      setProductGoal.mutate({ product: p, goal, state: "auto" })
                    }
                    aria-label={`Voltar ${p.name} ao automático em ${goal.label}`}
                    className="min-h-11 rounded-full bg-[var(--space-surface-alt)] px-3.5 text-sm font-bold disabled:opacity-40"
                  >
                    Automático
                  </button>
                )}
              </div>
            </li>
          );
        })}
      </ul>

      {rows.length > 60 && (
        <button
          type="button"
          onClick={() => setShowAll((value) => !value)}
          aria-label={
            showAll
              ? `Mostrar menos produtos de ${goal.label}`
              : `Mostrar todos os ${rows.length} produtos de ${goal.label}`
          }
          className="mt-4 min-h-12 w-full rounded-full border-2 border-black bg-white font-bold"
        >
          {showAll ? "Mostrar menos" : `Mostrar todos os ${rows.length} produtos`}
        </button>
      )}
    </section>
  );
}

function OrderCard({ order }: { order: Order }) {
  const when = new Date(order.createdAt).toLocaleString("pt-BR", {
    day: "2-digit",
    month: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
  });
  return (
    <li className="rounded-xl border border-[var(--border)] p-4">
      <div className="flex items-start justify-between gap-3">
        <div>
          <p className="font-display text-sm font-extrabold uppercase">
            #{order.id} · {order.customerName}
          </p>
          <p className="text-xs text-[var(--dim)]">
            {when} · {order.channel === "whatsapp" ? "WhatsApp" : "Pagamento pelo site (Asaas)"} ·{" "}
            {order.delivery === "retirada"
              ? "Retirada na loja"
              : `Entrega${order.neighborhood ? ` — ${order.neighborhood}` : ""}`}
          </p>
          {order.customerPhone && (
            <p className="text-xs text-[var(--dim)]">Telefone/WhatsApp: {order.customerPhone}</p>
          )}
          {order.delivery === "entrega" && order.address && (
            <p className="text-xs text-[var(--dim)]">
              {order.address}
              {order.cep ? ` · CEP ${order.cep}` : ""}
            </p>
          )}
          {order.delivery === "entrega" && order.reference && (
            <p className="text-xs text-[var(--dim)]">Referência: {order.reference}</p>
          )}
          {order.paymentMethod && (
            <p className="text-xs text-[var(--dim)]">
              Pagamento:{" "}
              {order.paymentMethod === "pix"
                ? order.pixDiscountCents > 0
                  ? `Pix (com ${order.pixDiscountPercent}% de desconto: -${brl(order.pixDiscountCents)})`
                  : "Pix"
                : order.paymentMethod === "cartao"
                  ? order.installments > 1
                    ? `Cartão de crédito em ${order.installments}x de ${brl(order.installmentCents)} sem juros`
                    : "Cartão de crédito"
                  : order.paymentMethod === "dinheiro"
                    ? `Dinheiro${order.pixDiscountCents > 0 ? ` (com ${order.pixDiscountPercent}% de desconto: -${brl(order.pixDiscountCents)})` : ""}${order.changeForCents ? ` (troco para ${brl(order.changeForCents)})` : ""}`
                    : "Pagar online (Asaas)"}
            </p>
          )}
          {order.couponCode && (
            <p className="text-xs font-semibold text-[#128c4b]">
              Cupom {order.couponCode}: -{brl(order.discountCents)} de desconto
            </p>
          )}
          {order.delivery === "entrega" && order.shippingLabel && (
            <p className="text-xs text-[var(--dim)]">
              Frete:{" "}
              {order.shippingFeeCents > 0
                ? `${brl(order.shippingFeeCents)} (${order.shippingLabel})`
                : order.shippingLabel}
              {order.shippingDistanceKm !== null &&
                ` · distância estimada de ${formatKm(order.shippingDistanceKm)}`}
            </p>
          )}
          {order.notes && <p className="text-xs text-[var(--dim)]">Observações: {order.notes}</p>}
        </div>
        <p className="font-display text-base font-black">{brl(order.totalCents)}</p>
      </div>
      <ul className="mt-2 text-sm">
        {order.items.map((item, i) => (
          <li key={i} className="flex justify-between gap-3 py-0.5">
            <span>
              {item.qty}x {item.name}
              {item.flavor ? ` — sabor ${item.flavor}` : ""}
            </span>
            <span className="text-[var(--dim)]">{brl(item.unitCents * item.qty)}</span>
          </li>
        ))}
      </ul>
    </li>
  );
}

function formatCouponDate(iso: string): string {
  const [y, m, d] = iso.split("-");
  return y && m && d ? `${d}/${m}/${y}` : iso;
}

function couponDiscountLabel(coupon: Coupon): string {
  return coupon.discountType === "percent"
    ? `${coupon.discountValue}% de desconto`
    : `${brl(coupon.discountValue)} de desconto`;
}

// Moderação de avaliações (15/12/2026): o cliente avalia sem login
// na página do produto e a avaliação nasce pendente — só aparece na
// vitrine (e conta na média de estrelas) depois que o Fernando
// aprova aqui. Recusada nunca aparece; excluir apaga de vez.
function ReviewsSection({ onNotice }: { onNotice: (msg: string) => void }) {
  const queryClient = useQueryClient();
  const [filter, setFilter] = useState<"pending" | "approved" | "rejected" | "todas">(
    "pending",
  );
  const reviews = useQuery({
    queryKey: ["manage-reviews", filter],
    queryFn: () => api.listReviews({ status: filter, limit: 100 }),
  });
  const invalidate = () => {
    queryClient.invalidateQueries({ queryKey: ["manage-reviews"] });
    queryClient.invalidateQueries({ queryKey: ["reviews"] });
    queryClient.invalidateQueries({ queryKey: ["catalog"] });
  };
  const moderate = useMutation({
    mutationFn: async (args: { id: number; status: "approved" | "rejected" | "pending" }) =>
      await api.moderateReview(args),
    onSuccess: (_data, args) =>
      onNotice(
        args.status === "approved"
          ? "Avaliação aprovada — já está na página do produto."
          : args.status === "rejected"
            ? "Avaliação recusada — não aparece na vitrine."
            : "Avaliação voltou pra pendente.",
      ),
    onError: () => onNotice("Não foi possível moderar a avaliação."),
    onSettled: invalidate,
  });
  const remove = useMutation({
    mutationFn: async (id: number) => await api.deleteReview({ id }),
    onSuccess: () => onNotice("Avaliação excluída."),
    onError: () => onNotice("Não foi possível excluir a avaliação."),
    onSettled: invalidate,
  });
  const filters: { key: typeof filter; label: string }[] = [
    { key: "pending", label: "Pendentes" },
    { key: "approved", label: "Aprovadas" },
    { key: "rejected", label: "Recusadas" },
    { key: "todas", label: "Todas" },
  ];
  const statusLabel = {
    pending: "Pendente",
    approved: "Aprovada",
    rejected: "Recusada",
  } as const;

  return (
    <section className="mt-8">
      <h3 className="flex items-center gap-2 font-display text-lg font-extrabold uppercase">
        <Star size={20} className="text-[var(--accent)]" aria-hidden /> Avaliações de clientes
      </h3>
      <p className="mt-1 text-sm text-[var(--dim)]">
        O cliente avalia na página do produto, sem login. Nada aparece na vitrine
        sem tua aprovação aqui — aprovada conta na média de estrelas do produto.
        {reviews.data && reviews.data.pendingCount > 0
          ? ` Tem ${reviews.data.pendingCount} pendente${reviews.data.pendingCount === 1 ? "" : "s"} esperando.`
          : ""}
      </p>
      <div className="mt-4 flex flex-wrap gap-2" role="group" aria-label="Filtrar avaliações">
        {filters.map((item) => (
          <button
            key={item.key}
            type="button"
            onClick={() => setFilter(item.key)}
            aria-pressed={filter === item.key}
            aria-label={`Avaliações: ${item.label}`}
            className={`min-h-11 rounded-full px-4 text-sm font-bold ${
              filter === item.key
                ? "bg-black text-white"
                : "border border-[var(--border)] bg-white"
            }`}
          >
            {item.label}
          </button>
        ))}
      </div>
      {reviews.isPending && (
        <p className="mt-3 text-sm text-[var(--dim)]">Carregando avaliações…</p>
      )}
      {reviews.data && reviews.data.reviews.length === 0 && (
        <p className="mt-4 rounded-xl bg-[var(--space-surface-alt)] p-4 text-sm text-[var(--dim)]">
          {filter === "pending"
            ? "Nenhuma avaliação pendente. Quando um cliente avaliar um produto, ela cai aqui pra tu aprovares."
            : "Nenhuma avaliação nesta lista ainda."}
        </p>
      )}
      <ul className="mt-4 flex flex-col gap-3">
        {reviews.data?.reviews.map((review) => (
          <li key={review.id} className="rounded-2xl border border-[var(--border)] p-4">
            <p className="flex flex-wrap items-center gap-2">
              <Stars rating={review.rating} />
              <strong className="text-sm">{review.customerName}</strong>
              <span
                className={`rounded-md px-2 py-0.5 text-[11px] font-bold uppercase tracking-wide ${
                  review.status === "approved"
                    ? "bg-[#e3f4ea] text-[#128c4b]"
                    : review.status === "rejected"
                      ? "bg-[#fde8ec] text-[var(--accent)]"
                      : "bg-[#fff3d6] text-[#8a6100]"
                }`}
              >
                {statusLabel[review.status]}
              </span>
              <span className="text-xs text-[var(--dim)]">
                {new Date(review.createdAt).toLocaleDateString("pt-BR")}
              </span>
            </p>
            <p className="mt-1 text-[13px] font-semibold text-[var(--dim)]">
              {review.productName}
            </p>
            {review.comment && (
              <p className="mt-1.5 text-[15px] leading-relaxed">{review.comment}</p>
            )}
            <div className="mt-3 flex flex-wrap gap-2">
              {review.status !== "approved" && (
                <button
                  type="button"
                  disabled={moderate.isPending}
                  onClick={() => moderate.mutate({ id: review.id, status: "approved" })}
                  aria-label={`Aprovar avaliação de ${review.customerName}`}
                  className="flex min-h-11 items-center gap-1.5 rounded-full bg-[#128c4b] px-4 text-sm font-bold text-white disabled:opacity-50"
                >
                  <Check size={15} strokeWidth={3} aria-hidden /> Aprovar
                </button>
              )}
              {review.status !== "rejected" && (
                <button
                  type="button"
                  disabled={moderate.isPending}
                  onClick={() => moderate.mutate({ id: review.id, status: "rejected" })}
                  aria-label={`Recusar avaliação de ${review.customerName}`}
                  className="min-h-11 rounded-full border-2 border-[var(--accent)] bg-white px-4 text-sm font-bold text-[var(--accent)] disabled:opacity-50"
                >
                  Recusar
                </button>
              )}
              <button
                type="button"
                disabled={remove.isPending}
                onClick={() => remove.mutate(review.id)}
                aria-label={`Excluir avaliação de ${review.customerName}`}
                className="flex min-h-11 items-center gap-1.5 rounded-full border border-[var(--border)] bg-white px-4 text-sm font-bold text-[var(--dim)] disabled:opacity-50"
              >
                <Trash2 size={15} aria-hidden /> Excluir
              </button>
            </div>
          </li>
        ))}
      </ul>
    </section>
  );
}

// Cupons de desconto da loja: o dono cria, edita, desativa e exclui.
// O PRIMEIRA10 (10% na primeira compra, anunciado no letreiro) nasceu
// na migração 0018 a pedido do Fernando e é editável como os outros.
function CouponsSection({ onNotice }: { onNotice: (msg: string) => void }) {
  const queryClient = useQueryClient();
  const [editing, setEditing] = useState<Coupon | null>(null);
  const [formOpen, setFormOpen] = useState(false);
  const coupons = useQuery({
    queryKey: ["coupons"],
    queryFn: () => api.listCoupons({}),
  });
  const invalidate = () => queryClient.invalidateQueries({ queryKey: ["coupons"] });
  const remove = useMutation({
    mutationFn: async (id: number) => await api.deleteCoupon({ id }),
    onSuccess: () => onNotice("Cupom excluído."),
    onError: () => onNotice("Não foi possível excluir o cupom."),
    onSettled: invalidate,
  });
  const toggleActive = useMutation({
    mutationFn: async (coupon: Coupon) =>
      await api.saveCoupon({
        id: coupon.id,
        code: coupon.code,
        discountType: coupon.discountType,
        discountValue: coupon.discountValue,
        minSubtotalCents: coupon.minSubtotalCents,
        expiresAt: coupon.expiresAt,
        maxUses: coupon.maxUses,
        firstPurchaseOnly: coupon.firstPurchaseOnly,
        active: !coupon.active,
      }),
    onSuccess: (_data, coupon) =>
      onNotice(coupon.active ? `Cupom ${coupon.code} desativado.` : `Cupom ${coupon.code} ativado.`),
    onError: () => onNotice("Não foi possível mudar o cupom."),
    onSettled: invalidate,
  });

  return (
    <section className="mt-8">
      <div className="flex items-center justify-between">
        <h3 className="flex items-center gap-2 font-display text-lg font-extrabold uppercase">
          <TicketPercent size={20} className="text-[var(--accent)]" aria-hidden /> Cupons de desconto
        </h3>
        <button
          type="button"
          onClick={() => {
            setEditing(null);
            setFormOpen(true);
          }}
          className="flex items-center gap-1.5 rounded-full bg-[var(--accent)] px-4 py-2 text-sm font-semibold text-white"
        >
          <Plus size={16} aria-hidden /> Novo cupom
        </button>
      </div>
      <p className="mt-1 text-sm text-[var(--dim)]">
        O cliente digita o código no fechamento do pedido. O desconto sai do subtotal dos produtos
        e o frete grátis é calculado depois do desconto.
      </p>

      {formOpen && (
        <CouponForm
          key={editing?.id ?? "novo"}
          coupon={editing}
          onClose={() => setFormOpen(false)}
          onSaved={() => {
            setFormOpen(false);
            onNotice("Cupom salvo.");
          }}
        />
      )}

      {coupons.isPending && <p className="mt-3 text-sm text-[var(--dim)]">Carregando cupons…</p>}
      {coupons.data && coupons.data.coupons.length === 0 && !formOpen && (
        <p className="mt-4 rounded-xl bg-[var(--space-surface-alt)] p-4 text-sm text-[var(--dim)]">
          Nenhum cupom criado ainda. Toca em “Novo cupom” e cria o primeiro — código, desconto em %
          ou R$, e se quiser compra mínima, validade e limite de usos.
        </p>
      )}

      <ul className="mt-4 flex flex-col divide-y divide-[var(--border)] border-y border-[var(--border)]">
        {coupons.data?.coupons.map((coupon) => (
          <li key={coupon.id} className="flex items-center gap-3 py-3">
            <div className="min-w-0 flex-1">
              <p className="flex flex-wrap items-center gap-2">
                <span className="font-display text-sm font-extrabold uppercase">{coupon.code}</span>
                <span
                  className={`rounded-md px-2 py-0.5 text-[11px] font-bold uppercase tracking-wide ${
                    coupon.active ? "bg-[#e3f4ea] text-[#128c4b]" : "bg-[var(--space-surface-alt)] text-[var(--dim)]"
                  }`}
                >
                  {coupon.active ? "Ativo" : "Inativo"}
                </span>
                {coupon.firstPurchaseOnly && (
                  <span className="rounded-md bg-[#fff3d6] px-2 py-0.5 text-[11px] font-bold uppercase tracking-wide text-[#8a6100]">
                    Primeira compra
                  </span>
                )}
              </p>
              <p className="text-xs text-[var(--dim)]">
                {couponDiscountLabel(coupon)}
                {coupon.minSubtotalCents
                  ? ` · compra mínima de ${brl(coupon.minSubtotalCents)}`
                  : " · sem compra mínima"}
                {coupon.expiresAt ? ` · válido até ${formatCouponDate(coupon.expiresAt)}` : " · sem validade"}
                {` · ${coupon.usedCount} uso${coupon.usedCount === 1 ? "" : "s"}`}
                {coupon.maxUses ? ` de ${coupon.maxUses}` : ""}
              </p>
            </div>
            <div className="flex shrink-0 items-center gap-1">
              <button
                type="button"
                onClick={() => toggleActive.mutate(coupon)}
                aria-label={coupon.active ? `Desativar cupom ${coupon.code}` : `Ativar cupom ${coupon.code}`}
                className="rounded-full border border-[var(--border)] p-2.5"
              >
                {coupon.active ? <Eye size={16} aria-hidden /> : <EyeOff size={16} aria-hidden />}
              </button>
              <button
                type="button"
                onClick={() => {
                  setEditing(coupon);
                  setFormOpen(true);
                }}
                aria-label={`Editar cupom ${coupon.code}`}
                className="rounded-full border border-[var(--border)] p-2.5"
              >
                <Pencil size={16} aria-hidden />
              </button>
              <button
                type="button"
                onClick={() => remove.mutate(coupon.id)}
                aria-label={`Excluir cupom ${coupon.code}`}
                className="rounded-full border border-[var(--border)] p-2.5 text-[var(--accent)]"
              >
                <Trash2 size={16} aria-hidden />
              </button>
            </div>
          </li>
        ))}
      </ul>
    </section>
  );
}

function CouponForm({
  coupon,
  onClose,
  onSaved,
}: {
  coupon: Coupon | null;
  onClose: () => void;
  onSaved: () => void;
}) {
  const queryClient = useQueryClient();
  const [code, setCode] = useState(coupon?.code ?? "");
  const [discountType, setDiscountType] = useState<"percent" | "fixed">(
    coupon?.discountType ?? "percent",
  );
  const [value, setValue] = useState(
    coupon
      ? coupon.discountType === "percent"
        ? String(coupon.discountValue)
        : centsToInput(coupon.discountValue)
      : "",
  );
  const [minPurchase, setMinPurchase] = useState(centsToInput(coupon?.minSubtotalCents ?? null));
  const [expiresAt, setExpiresAt] = useState(coupon?.expiresAt ?? "");
  const [maxUses, setMaxUses] = useState(coupon?.maxUses ? String(coupon.maxUses) : "");
  const [activeFlag, setActiveFlag] = useState(coupon?.active ?? true);
  const [firstPurchaseOnly, setFirstPurchaseOnly] = useState(
    coupon?.firstPurchaseOnly ?? false,
  );
  const [error, setError] = useState("");

  const save = useMutation({
    mutationFn: async (args: Parameters<typeof api.saveCoupon>[0]) => await api.saveCoupon(args),
    onSuccess: onSaved,
    onError: (err) =>
      setError(
        err instanceof Error && err.message ? err.message : "Não foi possível salvar o cupom.",
      ),
    onSettled: () => queryClient.invalidateQueries({ queryKey: ["coupons"] }),
  });

  const submit = (e: FormEvent) => {
    e.preventDefault();
    const normalizedCode = code.trim().toUpperCase().replace(/\s+/g, "");
    if (!/^[A-Z0-9_-]{3,30}$/.test(normalizedCode)) {
      setError("O código precisa ter de 3 a 30 letras, números, - ou _ (sem espaços). Ex.: GIGA10");
      return;
    }
    let discountValue: number | null;
    if (discountType === "percent") {
      const n = Number(value.replace(",", "."));
      discountValue = Number.isInteger(n) && n >= 1 && n <= 100 ? n : null;
      if (discountValue === null) {
        setError("O desconto em % precisa ser um número de 1 a 100. Ex.: 10");
        return;
      }
    } else {
      discountValue = inputToCents(value);
      if (discountValue === null) {
        setError("Coloca o valor do desconto em R$. Ex.: 20,00");
        return;
      }
    }
    const minSubtotalCents = minPurchase.trim() ? inputToCents(minPurchase) : null;
    if (minPurchase.trim() && minSubtotalCents === null) {
      setError("A compra mínima não está válida (ex.: 150,00) — ou deixa vazia.");
      return;
    }
    const maxUsesValue = maxUses.trim() ? Number(maxUses) : null;
    if (maxUsesValue !== null && (!Number.isInteger(maxUsesValue) || maxUsesValue < 1)) {
      setError("O limite de usos precisa ser um número inteiro a partir de 1 — ou deixa vazio.");
      return;
    }
    setError("");
    save.mutate({
      ...(coupon ? { id: coupon.id } : {}),
      code: normalizedCode,
      discountType,
      discountValue,
      minSubtotalCents,
      expiresAt: expiresAt || null,
      maxUses: maxUsesValue,
      firstPurchaseOnly,
      active: activeFlag,
    });
  };

  const inputCls =
    "mt-1.5 min-h-[52px] w-full rounded-2xl border-2 border-[var(--border)] px-4 py-3 text-base outline-none focus:border-black";

  return (
    <form onSubmit={submit} className="mt-4 rounded-2xl border-2 border-black p-4">
      <div className="flex items-center justify-between">
        <h4 className="font-display text-base font-extrabold uppercase">
          {coupon ? "Editar cupom" : "Novo cupom"}
        </h4>
        <button
          type="button"
          onClick={onClose}
          aria-label="Fechar formulário do cupom"
          className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-black text-white active:scale-95"
        >
          <X size={20} strokeWidth={2.75} aria-hidden />
        </button>
      </div>

      <div className="mt-3 flex flex-col gap-4">
        <div>
          <label htmlFor="cp-code" className="text-sm font-semibold">Código do cupom</label>
          <input
            {...FIELDS.saveCoupon.code}
            id="cp-code"
            value={code}
            onChange={(e) => setCode(e.target.value.toUpperCase())}
            placeholder="Ex.: GIGA10"
            autoCapitalize="characters"
            autoComplete="off"
            className={`${inputCls} font-bold uppercase`}
          />
          <p className="mt-1 text-xs text-[var(--dim)]">
            É esse código que o cliente digita no fechamento do pedido.
          </p>
        </div>

        <fieldset>
          <legend className="text-sm font-semibold">Tipo de desconto</legend>
          <div className="mt-1.5 grid grid-cols-2 gap-2">
            <button
              type="button"
              onClick={() => setDiscountType("percent")}
              aria-pressed={discountType === "percent"}
              className={`min-h-[52px] rounded-2xl border-2 font-bold ${
                discountType === "percent" ? "border-black bg-black text-white" : "border-[var(--border)]"
              }`}
            >
              % de desconto
            </button>
            <button
              type="button"
              onClick={() => setDiscountType("fixed")}
              aria-pressed={discountType === "fixed"}
              className={`min-h-[52px] rounded-2xl border-2 font-bold ${
                discountType === "fixed" ? "border-black bg-black text-white" : "border-[var(--border)]"
              }`}
            >
              Valor fixo (R$)
            </button>
          </div>
        </fieldset>

        <div className="grid grid-cols-2 gap-3">
          <div>
            <label htmlFor="cp-value" className="text-sm font-semibold">
              {discountType === "percent" ? "Desconto (%)" : "Desconto (R$)"}
            </label>
            <input
              {...FIELDS.saveCoupon.discountValue}
              id="cp-value"
              inputMode="decimal"
              value={value}
              onChange={(e) => setValue(e.target.value)}
              placeholder={discountType === "percent" ? "Ex.: 10" : "Ex.: 20,00"}
              className={inputCls}
            />
          </div>
          <div>
            <label htmlFor="cp-min" className="text-sm font-semibold">
              Compra mínima (R$) <span className="font-normal text-[var(--dim)]">(opcional)</span>
            </label>
            <input
              {...FIELDS.saveCoupon.minSubtotalCents}
              id="cp-min"
              inputMode="decimal"
              value={minPurchase}
              onChange={(e) => setMinPurchase(e.target.value)}
              placeholder="Ex.: 150,00"
              className={inputCls}
            />
          </div>
          <div>
            <label htmlFor="cp-expires" className="text-sm font-semibold">
              Validade <span className="font-normal text-[var(--dim)]">(opcional)</span>
            </label>
            <input
              {...FIELDS.saveCoupon.expiresAt}
              id="cp-expires"
              type="date"
              value={expiresAt}
              onChange={(e) => setExpiresAt(e.target.value)}
              className={inputCls}
            />
          </div>
          <div>
            <label htmlFor="cp-maxuses" className="text-sm font-semibold">
              Limite de usos <span className="font-normal text-[var(--dim)]">(opcional)</span>
            </label>
            <input
              {...FIELDS.saveCoupon.maxUses}
              id="cp-maxuses"
              inputMode="numeric"
              value={maxUses}
              onChange={(e) => setMaxUses(e.target.value.replace(/\D/g, ""))}
              placeholder="Ex.: 50"
              className={inputCls}
            />
          </div>
        </div>

        <label className="flex min-h-9 items-center gap-2.5 text-sm font-medium">
          <input
            type="checkbox"
            checked={firstPurchaseOnly}
            onChange={(e) => setFirstPurchaseOnly(e.target.checked)}
            className="h-5 w-5 accent-black"
          />
          Só primeira compra (celular sem pedido anterior na loja)
        </label>
        <label className="flex min-h-9 items-center gap-2.5 text-sm font-medium">
          <input
            type="checkbox"
            checked={activeFlag}
            onChange={(e) => setActiveFlag(e.target.checked)}
            className="h-5 w-5 accent-black"
          />
          Cupom ativo (cliente já pode usar)
        </label>

        {error && (
          <p role="alert" className="text-sm font-medium text-[var(--accent)]">{error}</p>
        )}
        <button
          type="submit"
          disabled={save.isPending}
          className="rounded-full bg-[var(--accent)] py-3 font-display text-sm font-extrabold uppercase text-white disabled:opacity-60"
        >
          {save.isPending ? "Salvando…" : "Salvar cupom"}
        </button>
      </div>
    </form>
  );
}

// Aparência da vitrine: cores com seletor, prévia ao vivo aqui no
// Gerenciar, aviso quando o contraste ficar ruim (sem travar) e
// restaurar padrão Dr. Giga. Salva na hora pela action
// saveAppearance — a mesma que o Muse usa quando o Fernando pede
// cor pelo chat — e a vitrine reflete ao salvar.
function AppearanceEditor({
  appearance,
  onNotice,
}: {
  appearance: Appearance;
  onNotice: (msg: string) => void;
}) {
  const queryClient = useQueryClient();
  const [draft, setDraft] = useState<Appearance>(appearance);
  const [error, setError] = useState("");

  const save = useMutation({
    mutationFn: async (args: Appearance | { reset: true }) =>
      await api.saveAppearance(args),
    onSuccess: (data) => {
      setDraft(data.appearance);
      setError("");
      onNotice("Cores salvas. A vitrine já está com a aparência nova.");
    },
    onError: (err) =>
      setError(
        err instanceof Error && err.message
          ? err.message
          : "Não foi possível salvar as cores.",
      ),
    onSettled: () => queryClient.invalidateQueries({ queryKey: ["catalog"] }),
  });

  const fields: { key: keyof Appearance; label: string; hint: string }[] = [
    {
      key: "buttonColor",
      label: "Cor principal dos botões",
      hint: "Botões COMPRAR, finalizar e continuar (padrão: verde).",
    },
    {
      key: "accentColor",
      label: "Cor de destaque",
      hint: "Preços em promoção, selos, ícones e botão do pedido.",
    },
    { key: "headerBg", label: "Fundo do topo", hint: "A faixa da logo, busca e botões." },
    {
      key: "benefitsBg",
      label: "Cor da tarjinha de benefícios",
      hint: "A faixa fina abaixo dos banners.",
    },
    {
      key: "marqueeBg",
      label: "Cor do letreiro de avisos",
      hint: "A tarjinha que passa bem no topo.",
    },
  ];

  const warnings: string[] = [];
  if (contrastRatio(draft.buttonColor, "#ffffff") < 3) {
    warnings.push(
      "A cor dos botões está clara demais pro texto branco — pode ficar difícil de ler.",
    );
  }
  if (contrastRatio(draft.accentColor, "#ffffff") < 3) {
    warnings.push(
      "A cor de destaque está clara demais pro fundo branco — preços e selos podem sumir.",
    );
  }
  if (contrastRatio(draft.benefitsBg, draft.accentColor) < 2) {
    warnings.push(
      "Os ícones da tarjinha de benefícios quase somem nesse fundo — tenta um tom mais distante do destaque.",
    );
  }

  const previewVars = appearanceVars(draft) as CSSProperties;
  const dirty = fields.some((field) => draft[field.key] !== appearance[field.key]);

  return (
    <fieldset className="rounded-2xl bg-[var(--space-surface-alt)] p-4">
      <legend className="px-1 font-display text-sm font-extrabold uppercase">
        Aparência — cores da loja
      </legend>
      <p className="text-xs text-[var(--dim)]">
        Toca numa cor pra trocar. A prévia abaixo mostra como fica; o texto sobre
        cada fundo se ajusta sozinho (preto ou branco). Salvar reflete na vitrine
        na hora — e dá pra pedir cor pelo chat também.
      </p>

      {/* Prévia ao vivo com as cores do rascunho. */}
      <div
        aria-label="Prévia das cores"
        className="mt-3 overflow-hidden rounded-2xl border border-[var(--border)] bg-white"
        style={previewVars}
      >
        <div className="flex h-7 items-center justify-center bg-[var(--marquee-bg)] px-3 font-display text-[11px] font-black uppercase tracking-[0.08em] text-[var(--marquee-text)]">
          Frete grátis a partir de R$ 100
        </div>
        <div className="flex items-center justify-between gap-2 bg-[var(--header-bg)] px-3 py-2.5">
          <span className="font-display text-sm font-black uppercase text-[var(--header-text)]">
            Dr. Giga
          </span>
          <span className="flex h-8 w-8 items-center justify-center rounded-full bg-[var(--accent)] text-white">
            <ShoppingCart size={15} aria-hidden />
          </span>
        </div>
        <div className="px-3 pb-3">
          <div className="flex h-8 items-center justify-center gap-4 rounded-full border border-[#e8e4de] bg-[var(--benefits-bg)] px-3 text-[11.5px] font-semibold text-[var(--benefits-text)]">
            <span className="flex items-center gap-1">
              <Wallet size={13} className="text-[var(--accent)]" aria-hidden /> 5% no Pix
            </span>
            <span className="flex items-center gap-1">
              <CreditCard size={13} className="text-[var(--accent)]" aria-hidden /> Até 3x
            </span>
          </div>
          <div className="mt-2.5 flex items-center justify-between gap-3">
            <span className="font-display text-lg font-black text-[var(--accent)]">
              R$ 99,90
            </span>
            <span className="flex min-h-10 items-center rounded-xl bg-[var(--button)] px-5 font-display text-[13px] font-extrabold uppercase tracking-wide text-white">
              Comprar
            </span>
          </div>
        </div>
      </div>

      <div className="mt-3 grid gap-3 sm:grid-cols-2">
        {fields.map((field) => (
          <div key={field.key} className="flex items-center gap-3 rounded-2xl bg-white p-3">
            <input
              type="color"
              id={`set-appearance-${field.key}`}
              value={draft[field.key]}
              onChange={(e) =>
                setDraft((prev) => ({ ...prev, [field.key]: e.target.value }))
              }
              aria-label={field.label}
              className="h-12 w-14 shrink-0 cursor-pointer rounded-xl border border-[var(--border)] bg-white p-1"
            />
            <div className="min-w-0">
              <label
                htmlFor={`set-appearance-${field.key}`}
                className="text-sm font-semibold leading-tight"
              >
                {field.label}
              </label>
              <p className="text-xs text-[var(--dim)]">{field.hint}</p>
              <p className="text-xs font-bold uppercase">{draft[field.key]}</p>
            </div>
          </div>
        ))}
      </div>

      {warnings.length > 0 && (
        <div
          role="alert"
          className="mt-3 rounded-2xl border border-amber-300 bg-amber-50 p-3 text-sm font-medium text-amber-900"
        >
          {warnings.map((warning) => (
            <p key={warning}>{warning}</p>
          ))}
          <p className="mt-1 text-xs">Dá pra salvar assim mesmo, se for a intenção.</p>
        </div>
      )}
      {error && (
        <p role="alert" className="mt-3 text-sm font-bold text-[var(--accent)]">
          {error}
        </p>
      )}

      <div className="mt-3 flex flex-wrap gap-2">
        <button
          type="button"
          disabled={save.isPending || !dirty}
          onClick={() => save.mutate(draft)}
          className="min-h-11 rounded-full bg-black px-5 font-display text-sm font-extrabold uppercase text-white disabled:opacity-40"
        >
          {save.isPending ? "Salvando…" : "Salvar cores"}
        </button>
        <button
          type="button"
          disabled={save.isPending}
          onClick={() => save.mutate({ reset: true })}
          className="min-h-11 rounded-full border-2 border-black bg-white px-5 font-display text-sm font-extrabold uppercase disabled:opacity-40"
        >
          Restaurar padrão Dr. Giga
        </button>
      </div>
    </fieldset>
  );
}

function SettingsForm({
  products,
  settings,
  onNotice,
}: {
  products: Product[];
  settings: Settings;
  onNotice: (msg: string) => void;
}) {
  const queryClient = useQueryClient();
  const [whatsapp, setWhatsapp] = useState(settings.whatsappNumber);
  const [asaasLink, setAsaasLink] = useState(settings.asaasPaymentLink);
  const [publicStoreUrl, setPublicStoreUrl] = useState(settings.publicStoreUrl);
  // Frete por raio/faixas: origem, bairros nomeados e faixas em
  // rascunho editável (valores em texto, convertidos ao salvar).
  const [originCep, setOriginCep] = useState(settings.shipping.originCep);
  const [originAddress, setOriginAddress] = useState(settings.shipping.originAddress);
  const [originLat, setOriginLat] = useState(
    settings.shipping.originLat !== null ? String(settings.shipping.originLat) : "",
  );
  const [originLng, setOriginLng] = useState(
    settings.shipping.originLng !== null ? String(settings.shipping.originLng) : "",
  );
  const [originLookup, setOriginLookup] = useState("");
  const [freeAreasText, setFreeAreasText] = useState(settings.shipping.freeAreas.join("\n"));
  const [shippingBands, setShippingBands] = useState<
    {
      id: string;
      maxKm: string;
      fee: string;
      freeAbove: string;
      etaText: string;
      visible: boolean;
    }[]
  >(() =>
    settings.shipping.bands.map((band) => ({
      id: band.id,
      maxKm: String(band.maxKm).replace(".", ","),
      fee: centsToInput(band.feeCents),
      freeAbove: centsToInput(band.freeAboveCents),
      etaText: band.etaText,
      visible: band.visible,
    })),
  );
  const [integrationTokens, setIntegrationTokens] = useState({
    superfrete: "",
    "melhor-envio": "",
  });
  const [integrationMessage, setIntegrationMessage] = useState("");
  const [openingHours, setOpeningHours] = useState(settings.openingHours);
  const [bannerText, setBannerText] = useState(settings.bannerText);
  const [campaignBanners, setCampaignBanners] = useState<CampaignBanner[]>(() =>
    settings.campaignBanners.map((banner) => ({ ...banner })),
  );
  const [rotationSeconds, setRotationSeconds] = useState(
    String(settings.campaignRotationSeconds),
  );
  const [benefits, setBenefits] = useState(settings.benefits);
  const [partnerBanners, setPartnerBanners] = useState<PartnerBanner[]>(() =>
    settings.partnerBanners.map((banner) => ({ ...banner })),
  );
  const [marqueeVisible, setMarqueeVisible] = useState(settings.marquee.visible);
  const [marqueeMessagesText, setMarqueeMessagesText] = useState(
    settings.marquee.messages.join("\n"),
  );
  const [marqueeSpeed, setMarqueeSpeed] = useState(settings.marquee.speed);
  const [paymentMethods, setPaymentMethods] = useState(settings.paymentMethods);
  const [paymentConditions, setPaymentConditions] = useState(
    settings.paymentConditions,
  );
  const [deliveryEnabled, setDeliveryEnabled] = useState(settings.deliveryEnabled);
  const [pickupEnabled, setPickupEnabled] = useState(settings.pickupEnabled);
  const [error, setError] = useState("");

  // Valor em R$ do rascunho: vazio = em aberto (null), "0" = zero
  // de verdade, texto inválido = undefined (erro ao salvar).
  const parseMoneyDraft = (value: string): number | null | undefined => {
    const trimmed = value.trim();
    if (!trimmed) return null;
    if (/^0([.,]0{1,2})?$/.test(trimmed)) return 0;
    return inputToCents(trimmed) ?? undefined;
  };
  const parseCoordDraft = (value: string): number | null | undefined => {
    const trimmed = value.trim().replace(",", ".");
    if (!trimmed) return null;
    const n = Number(trimmed);
    return Number.isFinite(n) ? n : undefined;
  };
  const shippingPayload = () => ({
    originCep: originCep.trim(),
    originAddress: originAddress.trim(),
    originLat: parseCoordDraft(originLat) ?? null,
    originLng: parseCoordDraft(originLng) ?? null,
    freeAreas: freeAreasText
      .split(/\n|,/)
      .map((area) => area.trim())
      .filter(Boolean),
    bands: shippingBands.map((band) => ({
      id: band.id,
      maxKm: Number(band.maxKm.trim().replace(",", ".")) || 0,
      feeCents: parseMoneyDraft(band.fee) ?? null,
      freeAboveCents: parseMoneyDraft(band.freeAbove) ?? null,
      etaText: band.etaText.trim(),
      visible: band.visible,
    })),
  });

  const save = useMutation({
    mutationFn: async () =>
      await api.saveSettings({
        whatsappNumber: whatsapp,
        asaasPaymentLink: asaasLink.trim(),
        publicStoreUrl: publicStoreUrl.trim(),
        shipping: shippingPayload(),
        openingHours: openingHours.trim(),
        bannerText: bannerText.trim(),
        campaignBanners: campaignBanners.map((banner) => ({
          ...banner,
          title: banner.title.trim(),
          subtitle: banner.subtitle.trim(),
          buttonText: banner.buttonText.trim(),
        })),
        campaignRotationSeconds: Number(rotationSeconds),
        benefits: {
          ...benefits,
          shippingText: benefits.shippingText.trim(),
          paymentText: benefits.paymentText.trim(),
          pickupText: benefits.pickupText.trim(),
        },
        partnerBanners: partnerBanners.map((banner) => ({
          ...banner,
          eyebrow: banner.eyebrow.trim(),
          title: banner.title.trim(),
          buttonText: banner.buttonText.trim(),
          whatsappMessage: banner.whatsappMessage.trim(),
        })),
        marquee: {
          visible: marqueeVisible,
          messages: marqueeMessagesText
            .split("\n")
            .map((message) => message.trim())
            .filter(Boolean),
          speed: marqueeSpeed,
        },
        paymentMethods,
        paymentConditions,
        deliveryEnabled,
        pickupEnabled,
      }),
    onSuccess: () => {
      setError("");
      onNotice("Configurações salvas. A vitrine já está com os valores novos.");
    },
    onError: (err) =>
      setError(
        err instanceof Error && err.message
          ? err.message
          : "Não foi possível salvar as configurações.",
      ),
    onSettled: () => queryClient.invalidateQueries({ queryKey: ["catalog"] }),
  });

  // Integrações de frete (SuperFrete/Melhor Envio): a chave vai direto
  // pro servidor e nunca volta pra tela — aqui só aparece se já tem
  // chave guardada e se está ligada.
  const saveIntegration = useMutation({
    mutationFn: async (args: {
      provider: "superfrete" | "melhor-envio";
      enabled?: boolean;
      token?: string;
      clearToken?: boolean;
    }) => await api.saveShippingIntegration(args),
    onSuccess: (data) => {
      setIntegrationTokens((prev) => ({ ...prev, [data.provider]: "" }));
      setIntegrationMessage(
        `${data.provider === "superfrete" ? "SuperFrete" : "Melhor Envio"}: ${
          data.enabled
            ? "ligado, com a chave guardada no servidor."
            : data.hasToken
              ? "desligado, chave guardada no servidor."
              : "desligado e sem chave."
        }`,
      );
    },
    onError: (err) =>
      setIntegrationMessage(
        err instanceof Error && err.message
          ? err.message
          : "Não foi possível salvar a integração de frete.",
      ),
    onSettled: () => queryClient.invalidateQueries({ queryKey: ["catalog"] }),
  });

  const lookupOriginCoords = async () => {
    const digits = originCep.replace(/\D/g, "");
    if (digits.length !== 8) {
      setOriginLookup("Coloca o CEP da loja com 8 números pra buscar as coordenadas.");
      return;
    }
    setOriginLookup("Buscando coordenadas pelo CEP…");
    try {
      // Mesma busca do checkout, no servidor (ViaCEP + BrasilAPI).
      const data = await api.lookupCep({ cep: digits });
      if (data.status === "notfound") {
        setOriginLookup("Não achei esse CEP. Confere os números ou preenche latitude/longitude na mão.");
        return;
      }
      if (data.status !== "found" || data.lat === null || data.lng === null) {
        setOriginLookup("Esse CEP não trouxe coordenadas. Confere o CEP ou preenche latitude/longitude na mão.");
        return;
      }
      setOriginLat(String(data.lat));
      setOriginLng(String(data.lng));
      if (!originAddress.trim()) {
        setOriginAddress(
          [data.street, data.neighborhood, data.city && `${data.city}/${data.state}`]
            .filter(Boolean)
            .join(", "),
        );
      }
      setOriginLookup(
        `Coordenadas encontradas (${data.neighborhood || "bairro do CEP"}). Salva as configurações pra valer.`,
      );
    } catch {
      setOriginLookup("Não deu pra buscar pelo CEP agora. Tenta de novo ou preenche latitude/longitude na mão.");
    }
  };

  const updateBand = (id: string, patch: Partial<(typeof shippingBands)[number]>) =>
    setShippingBands((prev) => prev.map((band) => (band.id === id ? { ...band, ...patch } : band)));
  const moveBand = (index: number, direction: -1 | 1) =>
    setShippingBands((prev) => {
      const target = index + direction;
      if (target < 0 || target >= prev.length) return prev;
      const next = [...prev];
      const [moved] = next.splice(index, 1);
      if (!moved) return prev;
      next.splice(target, 0, moved);
      return next;
    });
  const addBand = () =>
    setShippingBands((prev) => [
      ...prev,
      {
        id: `faixa-${Date.now().toString(36)}`,
        maxKm: "",
        fee: "",
        freeAbove: "",
        etaText: "",
        visible: true,
      },
    ]);
  const removeBand = (id: string) =>
    setShippingBands((prev) => prev.filter((band) => band.id !== id));

  const submit = (e: FormEvent) => {
    e.preventDefault();
    // Faixas de frete: raio válido, valores legíveis, sem raio
    // repetido entre as visíveis — o erro diz qual faixa ajustar.
    const originCepDigits = originCep.replace(/\D/g, "");
    if (originCepDigits && originCepDigits.length !== 8) {
      setError("O CEP de origem da loja precisa ter 8 números — ou deixa vazio por enquanto.");
      return;
    }
    if (parseCoordDraft(originLat) === undefined || parseCoordDraft(originLng) === undefined) {
      setError("Latitude/longitude da loja precisam ser números (ex.: -8.11278 e -35.01472).");
      return;
    }
    if ((parseCoordDraft(originLat) === null) !== (parseCoordDraft(originLng) === null)) {
      setError("Latitude e longitude da loja andam juntas — preenche as duas ou deixa as duas vazias.");
      return;
    }
    const visibleKm: number[] = [];
    for (const [index, band] of shippingBands.entries()) {
      const maxKm = Number(band.maxKm.trim().replace(",", "."));
      if (!Number.isFinite(maxKm) || maxKm <= 0) {
        setError(`Faixa de frete ${index + 1}: coloca o raio em km (ex.: 10).`);
        return;
      }
      if (parseMoneyDraft(band.fee) === undefined) {
        setError(`Faixa de frete ${index + 1}: a taxa precisa ser um valor em R$ (ex.: 12,00) ou ficar vazia pra confirmar no WhatsApp.`);
        return;
      }
      if (parseMoneyDraft(band.freeAbove) === undefined) {
        setError(`Faixa de frete ${index + 1}: o valor do frete grátis precisa ser em R$ (ex.: 100,00) ou ficar vazio pra não ter grátis na faixa.`);
        return;
      }
      if (band.visible) visibleKm.push(maxKm);
    }
    if (new Set(visibleKm).size !== visibleKm.length) {
      setError("Tem duas faixas de frete visíveis com o mesmo raio em km. Ajusta uma delas.");
      return;
    }
    const link = asaasLink.trim();
    if (link && !/^https:\/\//i.test(link)) {
      setError("O link do Asaas precisa começar com https://");
      return;
    }
    if (!deliveryEnabled && !pickupEnabled) {
      setError("Deixa pelo menos entrega ou retirada ligada, senão o cliente não fecha o pedido.");
      return;
    }
    if (
      !paymentMethods.pix &&
      !paymentMethods.cartao &&
      !paymentMethods.dinheiro &&
      !paymentMethods.online
    ) {
      setError("Deixa pelo menos uma forma de pagamento ligada.");
      return;
    }
    if (
      paymentConditions.visible &&
      paymentConditions.pixDiscountPercent === 0 &&
      paymentConditions.maxInstallments === 1
    ) {
      setError(
        "Pra mostrar as condições de pagamento, define um desconto no Pix ou parcelas sem juros — ou desliga a exibição.",
      );
      return;
    }
    const seconds = Number(rotationSeconds);
    if (!Number.isInteger(seconds) || seconds < 2 || seconds > 30) {
      setError("O tempo de cada banner precisa ser de 2 a 30 segundos.");
      return;
    }
    for (const [index, banner] of campaignBanners.entries()) {
      if (banner.visible && !banner.title.trim()) {
        setError(`O banner ${index + 1} precisa de um título pra aparecer na loja.`);
        return;
      }
      if (banner.visible && banner.showText && !banner.buttonText.trim()) {
        setError(`O banner ${index + 1} precisa do texto do botão.`);
        return;
      }
      if (banner.destinationType === "produto" && !banner.destinationValue) {
        setError(`Escolhe o produto de destino do banner ${index + 1}.`);
        return;
      }
    }
    for (const banner of partnerBanners) {
      if (!banner.visible) continue;
      const label =
        banner.id === "nutricionista"
          ? "Seja nutricionista parceiro"
          : "Quero ser do time GIGA";
      if (!banner.title.trim()) {
        setError(`O banner "${label}" precisa de um título pra aparecer na loja.`);
        return;
      }
      if (!banner.buttonText.trim()) {
        setError(`O banner "${label}" precisa do texto do botão.`);
        return;
      }
      if (!banner.whatsappMessage.trim()) {
        setError(`O banner "${label}" precisa da mensagem pronta do WhatsApp.`);
        return;
      }
    }
    if (
      benefits.visible &&
      !benefits.shippingText.trim() &&
      !benefits.paymentText.trim() &&
      !benefits.pickupText.trim()
    ) {
      setError("A faixa de benefícios precisa de pelo menos um texto pra aparecer.");
      return;
    }
    const marqueeMessages = marqueeMessagesText
      .split("\n")
      .map((message) => message.trim())
      .filter(Boolean);
    if (marqueeVisible && marqueeMessages.length === 0) {
      setError("A tarjinha do topo precisa de pelo menos um aviso pra aparecer.");
      return;
    }
    if (marqueeMessages.length > 8) {
      setError("A tarjinha do topo aceita no máximo 8 avisos, um por linha.");
      return;
    }
    if (marqueeMessages.some((message) => message.length > 160)) {
      setError("Cada aviso da tarjinha pode ter no máximo 160 caracteres.");
      return;
    }
    setError("");
    save.mutate();
  };

  // Banners do carrossel: editar campo, trocar destino (já deixando
  // um valor válido escolhido, pra nunca salvar banner apontando pra
  // lugar nenhum), reordenar, adicionar e excluir. Tudo só entra na
  // loja ao salvar as configurações.
  const updateBanner = (id: string, patch: Partial<CampaignBanner>) =>
    setCampaignBanners((prev) =>
      prev.map((banner) => (banner.id === id ? { ...banner, ...patch } : banner)),
    );
  const changeDestinationType = (
    banner: CampaignBanner,
    destinationType: CampaignBanner["destinationType"],
  ) => {
    const destinationValue =
      destinationType === "ofertas" || destinationType === "objetivos"
        ? ""
        : destinationType === "categoria"
          ? "proteinas"
          : destinationType === "objetivo"
            ? (GOALS[0]?.key ?? "massa-muscular")
            : String(products[0]?.id ?? "");
    updateBanner(banner.id, { destinationType, destinationValue });
  };
  const moveBanner = (index: number, direction: -1 | 1) =>
    setCampaignBanners((prev) => {
      const target = index + direction;
      if (target < 0 || target >= prev.length) return prev;
      const next = [...prev];
      const [moved] = next.splice(index, 1);
      if (!moved) return prev;
      next.splice(target, 0, moved);
      return next;
    });
  const addBanner = () =>
    setCampaignBanners((prev) => [
      ...prev,
      {
        id: `banner-${Date.now().toString(36)}`,
        visible: false,
        title: "",
        subtitle: "",
        buttonText: "",
        destinationType: "ofertas",
        destinationValue: "",
        imageArt: "campanha",
        showText: true,
      },
    ]);
  const removeBanner = (id: string) =>
    setCampaignBanners((prev) => prev.filter((banner) => banner.id !== id));
  const updatePartnerBanner = (id: PartnerBanner["id"], patch: Partial<PartnerBanner>) =>
    setPartnerBanners((prev) =>
      prev.map((banner) => (banner.id === id ? { ...banner, ...patch } : banner)),
    );
  const sortedProducts = [...products].sort((a, b) =>
    a.name.localeCompare(b.name, "pt-BR"),
  );

  const inputCls =
    "mt-1.5 min-h-[52px] w-full rounded-2xl border-2 border-[var(--border)] px-4 py-3 text-base outline-none focus:border-black";
  const checkCls = "flex min-h-11 items-center gap-2.5 text-sm font-semibold";

  const paymentToggles: { key: PaymentMethod; label: string }[] = [
    { key: "pix", label: "Pix" },
    { key: "cartao", label: "Cartão de crédito" },
    { key: "dinheiro", label: "Dinheiro (com troco)" },
    { key: "online", label: "Pagar online (Asaas)" },
  ];

  return (
    <form onSubmit={submit} className="mt-6 rounded-2xl border border-[var(--border)] p-4">
      <h3 className="font-display text-base font-extrabold uppercase">Loja e pagamentos</h3>
      <p className="mt-1 text-sm text-[var(--dim)]">
        Tudo que o cliente vê e usa pra fechar o pedido. Salvar reflete na vitrine e no
        checkout na hora.
      </p>
      <div className="mt-4 flex flex-col gap-4">
        <AppearanceEditor appearance={settings.appearance} onNotice={onNotice} />

        <div>
          <label htmlFor="set-whats" className="text-sm font-semibold">WhatsApp da loja (recebe os pedidos)</label>
          <input
            {...FIELDS.saveSettings.whatsappNumber}
            id="set-whats"
            inputMode="tel"
            value={whatsapp}
            onChange={(e) => setWhatsapp(e.target.value)}
            placeholder="Ex.: 5581999999999"
            className={inputCls}
          />
          <p className="mt-1 text-xs text-[var(--dim)]">
            Só números, com código do país e DDD. É pra esse número que os pedidos chegam.
          </p>
        </div>

        <div>
          <label htmlFor="set-public-url" className="text-sm font-semibold">
            Endereço público da loja <span className="font-normal text-[var(--dim)]">(quando o site sair)</span>
          </label>
          <input
            {...FIELDS.saveSettings.publicStoreUrl}
            id="set-public-url"
            inputMode="url"
            value={publicStoreUrl}
            onChange={(e) => setPublicStoreUrl(e.target.value)}
            placeholder="https://www.sualoja.com.br"
            className={inputCls}
          />
          <p className="mt-1 text-xs text-[var(--dim)]">
            Cada produto já tem o endereço próprio dele (/produto/nome-do-produto).
            Quando o link público da loja existir, cola o endereço aqui: o botão
            Compartilhar da página do produto passa a mandar o link direto dele.
            Enquanto estiver vazio, compartilhar copia o produto com o caminho do
            endereço.
          </p>
        </div>

        <fieldset className="rounded-2xl bg-[var(--space-surface-alt)] p-4">
          <legend className="px-1 font-display text-sm font-extrabold uppercase">
            Tarjinha de avisos no topo
          </legend>
          <p className="text-xs text-[var(--dim)]">
            A tarjinha marinho bem escura, quase preta, acima da logo e da busca, em letreiro contínuo passando
            da direita pra esquerda. Um aviso por linha, na ordem que eles passam — o
            primeiro é o destaque. Nos avisos, {"{valor}"}, {"{bairros}"} e {"{raio}"} são
            trocados pelo frete grátis, bairros e raio configurados em Frete e entrega
            aqui embaixo — aviso de frete sempre com a condição completa (valor +
            bairros/raio), pra não gerar problema com o cliente. O cliente pausa o
            letreiro segurando o dedo na tarjinha.
          </p>
          <label className={`${checkCls} mt-2`}>
            <input
              type="checkbox"
              checked={marqueeVisible}
              onChange={(e) => setMarqueeVisible(e.target.checked)}
              className="h-5 w-5 accent-black"
            />
            Mostrar tarjinha no topo da loja
          </label>
          <div className="mt-2 flex flex-col gap-3">
            <div>
              <label htmlFor="set-marquee-messages" className="text-sm font-semibold">
                Avisos do letreiro <span className="font-normal text-[var(--dim)]">(um por linha, até 8)</span>
              </label>
              <textarea
                id="set-marquee-messages"
                value={marqueeMessagesText}
                onChange={(e) => setMarqueeMessagesText(e.target.value)}
                rows={4}
                placeholder={"Ex.: CONFIRA A NOVIDADE DA SEMANA\nFRETE GRÁTIS A PARTIR DE {valor} EM {bairros}"}
                className={`${inputCls} bg-white leading-snug`}
              />
            </div>
            <div className="max-w-[260px]">
              <label htmlFor="set-marquee-speed" className="text-sm font-semibold">
                Velocidade do letreiro
              </label>
              <select
                id="set-marquee-speed"
                value={marqueeSpeed}
                onChange={(e) => setMarqueeSpeed(Number(e.target.value))}
                aria-label="Velocidade do letreiro da tarjinha"
                className={`${inputCls} bg-white`}
              >
                <option value={35}>Lenta</option>
                <option value={55}>Normal</option>
                <option value={80}>Rápida</option>
                <option value={110}>Muito rápida</option>
                {![35, 55, 80, 110].includes(marqueeSpeed) && (
                  <option value={marqueeSpeed}>Atual ({marqueeSpeed})</option>
                )}
              </select>
            </div>
          </div>
        </fieldset>

        <fieldset className="rounded-2xl bg-[var(--space-surface-alt)] p-4">
          <legend className="px-1 font-display text-sm font-extrabold uppercase">
            Banners de campanha da página inicial
          </legend>
          <p className="text-xs text-[var(--dim)]">
            O carrossel no topo da vitrine: os banners visíveis giram sozinhos no tempo
            abaixo, com pontinhos e arrastar pro lado. Tocar num banner leva o cliente pro
            destino dele. Banner oculto não aparece; com um só visível, sem rotação nem
            pontinhos; sem nenhum, a home fica sem banner, sem buraco. No título e no
            subtítulo, {"{valor}"}, {"{bairros}"} e {"{raio}"} são trocados pelo frete
            grátis, bairros e raio configurados em Frete e entrega aqui embaixo.
          </p>
          <div className="mt-3 max-w-[220px]">
            <label htmlFor="set-campaign-rotation" className="text-sm font-semibold">
              Tempo de cada banner (segundos)
            </label>
            <input
              {...FIELDS.saveSettings.campaignRotationSeconds}
              id="set-campaign-rotation"
              inputMode="numeric"
              value={rotationSeconds}
              onChange={(e) => setRotationSeconds(e.target.value.replace(/\D/g, ""))}
              placeholder="5"
              className={`${inputCls} bg-white`}
            />
            <p className="mt-1 text-xs text-[var(--dim)]">
              Padrão das grandes lojas: 5 segundos. A rotação pausa enquanto o cliente
              segura ou arrasta o banner.
            </p>
          </div>

          <div className="mt-4 flex flex-col gap-3">
            {campaignBanners.length === 0 && (
              <p className="rounded-2xl bg-white px-4 py-3 text-sm text-[var(--dim)]">
                Nenhum banner cadastrado. Adiciona um abaixo pra ele aparecer no topo da
                loja.
              </p>
            )}
            {campaignBanners.map((banner, index) => (
              <div key={banner.id} className="rounded-2xl bg-white p-4">
                <div className="flex items-center gap-2">
                  <p className="min-w-0 flex-1 truncate font-display text-sm font-extrabold uppercase">
                    Banner {index + 1}
                    {banner.title.trim() && (
                      <span className="font-sans font-semibold normal-case text-[var(--dim)]">
                        {" "}
                        · {banner.title.trim()}
                      </span>
                    )}
                  </p>
                  <button
                    type="button"
                    onClick={() => moveBanner(index, -1)}
                    disabled={index === 0}
                    aria-label={`Mover banner ${index + 1} pra cima`}
                    className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full border-2 border-[var(--border)] disabled:opacity-35"
                  >
                    <ChevronUp size={18} aria-hidden />
                  </button>
                  <button
                    type="button"
                    onClick={() => moveBanner(index, 1)}
                    disabled={index === campaignBanners.length - 1}
                    aria-label={`Mover banner ${index + 1} pra baixo`}
                    className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full border-2 border-[var(--border)] disabled:opacity-35"
                  >
                    <ChevronDown size={18} aria-hidden />
                  </button>
                  <button
                    type="button"
                    onClick={() => removeBanner(banner.id)}
                    aria-label={`Excluir banner ${index + 1}`}
                    className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full border-2 border-[var(--border)] text-[var(--accent)]"
                  >
                    <Trash2 size={17} aria-hidden />
                  </button>
                </div>

                <div className="mt-1 flex flex-wrap gap-x-6">
                  <label className={checkCls}>
                    <input
                      type="checkbox"
                      checked={banner.visible}
                      onChange={(e) =>
                        updateBanner(banner.id, { visible: e.target.checked })
                      }
                      className="h-5 w-5 accent-black"
                    />
                    Mostrar na loja
                  </label>
                  <label className={checkCls}>
                    <input
                      type="checkbox"
                      checked={
                        banner.showText &&
                        !EMBEDDED_TEXT_ARTS.includes(banner.imageArt)
                      }
                      disabled={EMBEDDED_TEXT_ARTS.includes(banner.imageArt)}
                      onChange={(e) =>
                        updateBanner(banner.id, { showText: e.target.checked })
                      }
                      className="h-5 w-5 accent-black disabled:opacity-40"
                    />
                    Título e botão sobre a imagem
                  </label>
                </div>
                {EMBEDDED_TEXT_ARTS.includes(banner.imageArt) ? (
                  <p className="text-xs text-[var(--dim)]">
                    Essa arte já traz título, texto e botão desenhados, então preenche
                    o card inteiro sem nada por cima.
                  </p>
                ) : (
                  !banner.showText && (
                    <p className="text-xs text-[var(--dim)]">
                      Sem texto por cima: a arte preenche o card inteiro, só com um
                      botão discreto no canto — ideal pra arte que já traz o texto da
                      campanha.
                    </p>
                  )
                )}

                <div className="mt-2 flex flex-col gap-3">
                  <div>
                    <label
                      htmlFor={`set-banner-${banner.id}-title`}
                      className="text-sm font-semibold"
                    >
                      Título do banner {index + 1}
                    </label>
                    <input
                      {...FIELDS.saveCampaignBanner.title}
                      id={`set-banner-${banner.id}-title`}
                      value={banner.title}
                      onChange={(e) => updateBanner(banner.id, { title: e.target.value })}
                      placeholder="Ex.: Semana da creatina na Dr. Giga"
                      className={inputCls}
                    />
                  </div>
                  <div>
                    <label
                      htmlFor={`set-banner-${banner.id}-subtitle`}
                      className="text-sm font-semibold"
                    >
                      Subtítulo <span className="font-normal text-[var(--dim)]">(opcional)</span>
                    </label>
                    <input
                      {...FIELDS.saveCampaignBanner.subtitle}
                      id={`set-banner-${banner.id}-subtitle`}
                      value={banner.subtitle}
                      onChange={(e) =>
                        updateBanner(banner.id, { subtitle: e.target.value })
                      }
                      placeholder="Ex.: Monta teu pedido e finaliza pelo WhatsApp."
                      className={inputCls}
                    />
                  </div>
                  <div className="grid gap-3 sm:grid-cols-2">
                    <div>
                      <label
                        htmlFor={`set-banner-${banner.id}-button`}
                        className="text-sm font-semibold"
                      >
                        Texto do botão
                      </label>
                      <input
                        {...FIELDS.saveCampaignBanner.buttonText}
                        id={`set-banner-${banner.id}-button`}
                        value={banner.buttonText}
                        onChange={(e) =>
                          updateBanner(banner.id, { buttonText: e.target.value })
                        }
                        placeholder="Ex.: Ver ofertas"
                        className={inputCls}
                      />
                    </div>
                    <div>
                      <label
                        htmlFor={`set-banner-${banner.id}-art`}
                        className="text-sm font-semibold"
                      >
                        Imagem de fundo
                      </label>
                      <select
                        id={`set-banner-${banner.id}-art`}
                        value={banner.imageArt}
                        onChange={(e) =>
                          updateBanner(banner.id, {
                            imageArt: e.target.value as CampaignBanner["imageArt"],
                          })
                        }
                        aria-label={`Imagem de fundo do banner ${index + 1}`}
                        className={inputCls}
                      >
                        <option value="byopure-whey">
                          Whey 2W Byopure (arte aprovada, preenche o card)
                        </option>
                        <option value="byopure-salgado">
                          Whey Salgado Byopure (arte do GPT, preenche o card)
                        </option>
                        <option value="protein-crush">
                          Protein Crush Milkshake (arte do GPT, preenche o card)
                        </option>
                        <option value="entrega-moto">
                          Motoqueiro entregador (arte da loja, título à esquerda)
                        </option>
                        <option value="campanha">Arte da loja (academia e potes)</option>
                        <option value="zero-lactose">Arte zero lactose (shake)</option>
                        <option value="objetivo">Arte objetivo (largada)</option>
                        <option value="nenhuma">Sem imagem (fundo preto simples)</option>
                      </select>
                    </div>
                  </div>
                  <div>
                    <label
                      htmlFor={`set-banner-${banner.id}-destination-type`}
                      className="text-sm font-semibold"
                    >
                      Ao tocar, leva pra
                    </label>
                    <select
                      id={`set-banner-${banner.id}-destination-type`}
                      value={banner.destinationType}
                      onChange={(e) =>
                        changeDestinationType(
                          banner,
                          e.target.value as CampaignBanner["destinationType"],
                        )
                      }
                      aria-label={`Destino do banner ${index + 1}`}
                      className={inputCls}
                    >
                      <option value="ofertas">Ofertas (desconto acima de 15%)</option>
                      <option value="categoria">Uma categoria</option>
                      <option value="objetivos">Blocos por objetivo</option>
                      <option value="objetivo">Um objetivo</option>
                      <option value="produto">Um produto</option>
                    </select>
                  </div>
                  {banner.destinationType === "categoria" && (
                    <div>
                      <label
                        htmlFor={`set-banner-${banner.id}-category`}
                        className="text-sm font-semibold"
                      >
                        Categoria de destino
                      </label>
                      <select
                        id={`set-banner-${banner.id}-category`}
                        value={banner.destinationValue}
                        onChange={(e) =>
                          updateBanner(banner.id, { destinationValue: e.target.value })
                        }
                        aria-label={`Categoria de destino do banner ${index + 1}`}
                        className={inputCls}
                      >
                        {TAXONOMY.map((main) => (
                          <optgroup key={main.key} label={main.label}>
                            <option value={main.key}>{main.label} (todas)</option>
                            {main.subcategories
                              .filter((sub) => sub.key !== main.key)
                              .map((sub) => (
                                <option key={sub.key} value={sub.key}>
                                  {main.label} · {sub.label}
                                </option>
                              ))}
                          </optgroup>
                        ))}
                      </select>
                    </div>
                  )}
                  {banner.destinationType === "objetivo" && (
                    <div>
                      <label
                        htmlFor={`set-banner-${banner.id}-goal`}
                        className="text-sm font-semibold"
                      >
                        Objetivo de destino
                      </label>
                      <select
                        id={`set-banner-${banner.id}-goal`}
                        value={banner.destinationValue}
                        onChange={(e) =>
                          updateBanner(banner.id, { destinationValue: e.target.value })
                        }
                        aria-label={`Objetivo de destino do banner ${index + 1}`}
                        className={inputCls}
                      >
                        {GOALS.map((goal) => (
                          <option key={goal.key} value={goal.key}>
                            {goal.label}
                          </option>
                        ))}
                      </select>
                    </div>
                  )}
                  {banner.destinationType === "produto" && (
                    <div>
                      <label
                        htmlFor={`set-banner-${banner.id}-product`}
                        className="text-sm font-semibold"
                      >
                        Produto de destino
                      </label>
                      <select
                        id={`set-banner-${banner.id}-product`}
                        value={banner.destinationValue}
                        onChange={(e) =>
                          updateBanner(banner.id, { destinationValue: e.target.value })
                        }
                        aria-label={`Produto de destino do banner ${index + 1}`}
                        className={inputCls}
                      >
                        {sortedProducts.map((p) => (
                          <option key={p.id} value={String(p.id)}>
                            {p.name}
                            {p.sku ? ` · ${p.sku}` : ""}
                            {inStorefront(p, settings) ? "" : " (fora da vitrine)"}
                          </option>
                        ))}
                      </select>
                      <p className="mt-1 text-xs text-[var(--dim)]">
                        Produto fora da vitrine (sem foto, sem categoria ou oculto) não
                        abre: o banner leva pras ofertas até ele voltar pra loja.
                      </p>
                    </div>
                  )}
                </div>
              </div>
            ))}
          </div>

          <button
            type="button"
            onClick={addBanner}
            disabled={campaignBanners.length >= 8}
            className="mt-4 inline-flex min-h-12 items-center gap-1.5 rounded-full border-2 border-black px-5 font-display text-sm font-extrabold uppercase disabled:opacity-40"
          >
            <Plus size={16} aria-hidden />
            Adicionar banner
          </button>
          {campaignBanners.length >= 8 && (
            <p className="mt-1.5 text-xs text-[var(--dim)]">
              O carrossel aceita no máximo 8 banners. Exclui um pra adicionar outro.
            </p>
          )}
          <p className="mt-2 text-xs text-[var(--dim)]">
            Banner novo nasce oculto: preenche título, botão e destino, marca “Mostrar na
            loja” e salva as configurações. Também dá pra pedir os ajustes ao Muse no
            chat.
          </p>
        </fieldset>

        <fieldset className="rounded-2xl bg-[var(--space-surface-alt)] p-4">
          <legend className="px-1 font-display text-sm font-extrabold uppercase">
            Banners de parceria do final da página
          </legend>
          <p className="text-xs text-[var(--dim)]">
            Os dois banners grandes no final da página inicial — nutricionista
            parceiro e time GIGA — com foto de pessoa à direita e texto à
            esquerda. Tocar num banner abre o WhatsApp da loja com a mensagem
            pronta dele. Banner oculto não aparece; a foto de cada um é fixa.
          </p>
          <div className="mt-4 flex flex-col gap-3">
            {partnerBanners.map((banner) => {
              const label =
                banner.id === "nutricionista"
                  ? "Nutricionista parceiro"
                  : "Time GIGA";
              return (
                <div key={banner.id} className="rounded-2xl bg-white p-4">
                  <p className="font-display text-sm font-extrabold uppercase">
                    Banner · {label}
                  </p>
                  <label className={`${checkCls} mt-1`}>
                    <input
                      type="checkbox"
                      checked={banner.visible}
                      onChange={(e) =>
                        updatePartnerBanner(banner.id, { visible: e.target.checked })
                      }
                      className="h-5 w-5 accent-black"
                    />
                    Mostrar na loja
                  </label>
                  <div className="mt-2 flex flex-col gap-3">
                    <div>
                      <label
                        htmlFor={`set-partner-${banner.id}-eyebrow`}
                        className="text-sm font-semibold"
                      >
                        Linha pequena acima do título{" "}
                        <span className="font-normal text-[var(--dim)]">(opcional)</span>
                      </label>
                      <input
                        {...FIELDS.savePartnerBanner.eyebrow}
                        id={`set-partner-${banner.id}-eyebrow`}
                        value={banner.eyebrow}
                        onChange={(e) =>
                          updatePartnerBanner(banner.id, { eyebrow: e.target.value })
                        }
                        placeholder={
                          banner.id === "nutricionista"
                            ? "Ex.: Parceria Dr. Giga"
                            : "Ex.: Time Dr. Giga"
                        }
                        className={inputCls}
                      />
                    </div>
                    <div>
                      <label
                        htmlFor={`set-partner-${banner.id}-title`}
                        className="text-sm font-semibold"
                      >
                        Título do banner de {label.toLowerCase()}
                      </label>
                      <input
                        {...FIELDS.savePartnerBanner.title}
                        id={`set-partner-${banner.id}-title`}
                        value={banner.title}
                        onChange={(e) =>
                          updatePartnerBanner(banner.id, { title: e.target.value })
                        }
                        placeholder={
                          banner.id === "nutricionista"
                            ? "Ex.: Seja nutricionista parceiro"
                            : "Ex.: Quero ser do time GIGA"
                        }
                        className={inputCls}
                      />
                    </div>
                    <div>
                      <label
                        htmlFor={`set-partner-${banner.id}-button`}
                        className="text-sm font-semibold"
                      >
                        Texto do botão
                      </label>
                      <input
                        {...FIELDS.savePartnerBanner.buttonText}
                        id={`set-partner-${banner.id}-button`}
                        value={banner.buttonText}
                        onChange={(e) =>
                          updatePartnerBanner(banner.id, { buttonText: e.target.value })
                        }
                        placeholder="Ex.: Chamar no WhatsApp"
                        className={inputCls}
                      />
                    </div>
                    <div>
                      <label
                        htmlFor={`set-partner-${banner.id}-message`}
                        className="text-sm font-semibold"
                      >
                        Mensagem pronta do WhatsApp
                      </label>
                      <textarea
                        {...FIELDS.savePartnerBanner.whatsappMessage}
                        id={`set-partner-${banner.id}-message`}
                        value={banner.whatsappMessage}
                        onChange={(e) =>
                          updatePartnerBanner(banner.id, {
                            whatsappMessage: e.target.value,
                          })
                        }
                        rows={3}
                        placeholder="Ex.: Olá! Quero saber mais sobre a parceria com a Dr. Giga."
                        className={`${inputCls} leading-snug`}
                      />
                      <p className="mt-1 text-xs text-[var(--dim)]">
                        É essa mensagem que já vem escrita quando a pessoa toca no
                        banner e cai no WhatsApp da loja.
                      </p>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </fieldset>

        <fieldset className="rounded-2xl bg-[var(--space-surface-alt)] p-4">
          <legend className="px-1 font-display text-sm font-extrabold uppercase">
            Faixa de benefícios
          </legend>
          <p className="text-xs text-[var(--dim)]">
            A tarjinha fina e estática logo abaixo dos banners, em uma linha só,
            com as condições de pagamento (o frete grátis já vai no letreiro de
            cima, sem repetir). Pagamento: cada condição do subtítulo
            separada por “·” vira um item da tarjinha. {"{valor}"}, {"{bairros}"} e{" "}
            {"{raio}"} saem do frete configurado aqui embaixo; {"{pix}"} e{" "}
            {"{parcelas}"}, das condições de pagamento. Texto vazio some da faixa —
            entrega e retirada, por exemplo, só aparecem se tu escreveres algo
            nelas.
          </p>
          <label className={`${checkCls} mt-2`}>
            <input
              type="checkbox"
              checked={benefits.visible}
              onChange={(e) => setBenefits((prev) => ({ ...prev, visible: e.target.checked }))}
              className="h-5 w-5 accent-black"
            />
            Mostrar faixa de benefícios
          </label>
          <div className="mt-2 flex flex-col gap-3">
            <div>
              <label htmlFor="set-benefit-shipping" className="text-sm font-semibold">
                Benefício da entrega{" "}
                <span className="font-normal text-[var(--dim)]">(opcional)</span>
              </label>
              <input
                {...FIELDS.saveSettings.benefits.shippingText}
                id="set-benefit-shipping"
                value={benefits.shippingText}
                onChange={(e) =>
                  setBenefits((prev) => ({ ...prev, shippingText: e.target.value }))
                }
                placeholder="Vazio = não aparece. Ex.: Frete grátis a partir de {valor} em {bairros}"
                className={`${inputCls} bg-white`}
              />
            </div>
            <div className="grid gap-3 sm:grid-cols-2">
              <div>
                <label htmlFor="set-benefit-payment" className="text-sm font-semibold">
                  Benefício do pagamento
                </label>
                <input
                  {...FIELDS.saveSettings.benefits.paymentText}
                  id="set-benefit-payment"
                  value={benefits.paymentText}
                  onChange={(e) =>
                    setBenefits((prev) => ({ ...prev, paymentText: e.target.value }))
                  }
                  placeholder="Ex.: Pix, cartão ou dinheiro — {pix} de desconto no Pix · até {parcelas} sem juros"
                  className={`${inputCls} bg-white`}
                />
              </div>
              <div>
                <label htmlFor="set-benefit-pickup" className="text-sm font-semibold">
                  Benefício da retirada{" "}
                  <span className="font-normal text-[var(--dim)]">(opcional)</span>
                </label>
                <input
                  {...FIELDS.saveSettings.benefits.pickupText}
                  id="set-benefit-pickup"
                  value={benefits.pickupText}
                  onChange={(e) =>
                    setBenefits((prev) => ({ ...prev, pickupText: e.target.value }))
                  }
                  placeholder="Vazio = não aparece. Ex.: Retirada na loja em Candeias"
                  className={`${inputCls} bg-white`}
                />
              </div>
            </div>
          </div>
        </fieldset>

        <div>
          <label htmlFor="set-banner" className="text-sm font-semibold">
            Aviso no topo da loja <span className="font-normal text-[var(--dim)]">(opcional)</span>
          </label>
          <input
            {...FIELDS.saveSettings.bannerText}
            id="set-banner"
            value={bannerText}
            onChange={(e) => setBannerText(e.target.value)}
            placeholder="Ex.: Promoção de whey só até sábado!"
            className={inputCls}
          />
          <p className="mt-1 text-xs text-[var(--dim)]">
            Faixa vermelha no topo do catálogo. Deixa vazio pra não mostrar nada.
          </p>
        </div>

        <div>
          <label htmlFor="set-hours" className="text-sm font-semibold">
            Horário de funcionamento <span className="font-normal text-[var(--dim)]">(opcional)</span>
          </label>
          <input
            {...FIELDS.saveSettings.openingHours}
            id="set-hours"
            value={openingHours}
            onChange={(e) => setOpeningHours(e.target.value)}
            placeholder="Ex.: Seg a sáb, 8h às 20h"
            className={inputCls}
          />
        </div>

        <fieldset className="rounded-2xl bg-[var(--space-surface-alt)] p-4">
          <legend className="px-1 font-display text-sm font-extrabold uppercase">
            Frete e entrega
          </legend>
          <p className="text-xs text-[var(--dim)]">
            Regra atual: frete grátis a partir do valor da primeira faixa em{" "}
            {settings.freeShippingAreas} ou num raio de até{" "}
            {visibleShippingBands(settings)[0]
              ? formatKm(visibleShippingBands(settings)[0]?.maxKm ?? 0)
              : "—"}{" "}
            da loja. A distância é uma <strong>estimativa em linha reta</strong> entre o CEP
            do cliente e a loja (coordenadas públicas da BrasilAPI, sem chave paga) — a rua
            de verdade pode dar um pouco mais. Bairro nomeado vale a primeira faixa mesmo
            sem cálculo; fora das faixas, o checkout mostra “a confirmar no WhatsApp” e
            nunca trava a compra. Nos textos da loja, {"{valor}"}, {"{bairros}"} e{" "}
            {"{raio}"} saem daqui.
          </p>

          <h4 className="mt-4 font-display text-[13px] font-extrabold uppercase">
            Origem (a loja)
          </h4>
          <div className="mt-2 grid gap-3 sm:grid-cols-2">
            <div>
              <label htmlFor="set-origin-cep" className="text-sm font-semibold">
                CEP da loja
              </label>
              <div className="flex gap-2">
                <input
                  {...FIELDS.saveSettings.shipping.originCep}
                  id="set-origin-cep"
                  inputMode="numeric"
                  value={originCep}
                  onChange={(e) => setOriginCep(e.target.value)}
                  placeholder="Ex.: 54440-000"
                  className={`${inputCls} bg-white`}
                />
                <button
                  type="button"
                  onClick={() => void lookupOriginCoords()}
                  aria-label="Buscar coordenadas da loja pelo CEP"
                  className="mt-1.5 min-h-[52px] shrink-0 rounded-full bg-black px-4 font-display text-[13px] font-extrabold uppercase text-white"
                >
                  Localizar
                </button>
              </div>
              <p className="mt-1 text-xs text-[var(--dim)]">
                Confere o CEP exato da loja: é dele que sai a distância estimada.{" "}
                {originLookup}
              </p>
            </div>
            <div>
              <label htmlFor="set-origin-address" className="text-sm font-semibold">
                Endereço da loja (referência)
              </label>
              <input
                {...FIELDS.saveSettings.shipping.originAddress}
                id="set-origin-address"
                value={originAddress}
                onChange={(e) => setOriginAddress(e.target.value)}
                placeholder="Ex.: Dr. Giga Suplementos — Candeias, Jaboatão dos Guararapes/PE"
                className={`${inputCls} bg-white`}
              />
            </div>
            <div>
              <label htmlFor="set-origin-lat" className="text-sm font-semibold">
                Latitude da loja
              </label>
              <input
                id="set-origin-lat"
                inputMode="decimal"
                value={originLat}
                onChange={(e) => setOriginLat(e.target.value)}
                placeholder="Ex.: -8.11278"
                className={`${inputCls} bg-white`}
              />
            </div>
            <div>
              <label htmlFor="set-origin-lng" className="text-sm font-semibold">
                Longitude da loja
              </label>
              <input
                id="set-origin-lng"
                inputMode="decimal"
                value={originLng}
                onChange={(e) => setOriginLng(e.target.value)}
                placeholder="Ex.: -35.01472"
                className={`${inputCls} bg-white`}
              />
            </div>
          </div>

          <h4 className="mt-5 font-display text-[13px] font-extrabold uppercase">
            Bairros com frete grátis (nomeados)
          </h4>
          <div className="mt-2">
            <label htmlFor="set-free-areas" className="text-sm font-semibold">
              Um bairro por linha
            </label>
            <textarea
              id="set-free-areas"
              value={freeAreasText}
              onChange={(e) => setFreeAreasText(e.target.value)}
              rows={3}
              placeholder={"Candeias\nPiedade\nBoa Viagem"}
              className={`${inputCls} bg-white leading-snug`}
            />
            <p className="mt-1 text-xs text-[var(--dim)]">
              Cliente num desses bairros entra direto na primeira faixa, mesmo que a
              distância estimada passe do raio. É essa lista que aparece nos textos da
              loja ({settings.freeShippingAreas}).
            </p>
          </div>

          <h4 className="mt-5 font-display text-[13px] font-extrabold uppercase">
            Faixas de frete por raio
          </h4>
          <p className="mt-1 text-xs text-[var(--dim)]">
            Cada faixa cobre até X km da loja. Taxa vazia = “a confirmar no WhatsApp”
            enquanto tu não defines; frete grátis vazio = faixa sem grátis. O grátis vale
            sobre o valor final pago dos produtos (depois de cupom e Pix).
          </p>
          <div className="mt-3 flex flex-col gap-3">
            {shippingBands.length === 0 && (
              <p className="rounded-2xl bg-white px-4 py-3 text-sm text-[var(--dim)]">
                Nenhuma faixa cadastrada: todo frete fica “a confirmar no WhatsApp”.
                Adiciona a primeira abaixo.
              </p>
            )}
            {shippingBands.map((band, index) => (
              <div key={band.id} className="rounded-2xl bg-white p-4">
                <div className="flex items-center gap-2">
                  <p className="min-w-0 flex-1 font-display text-sm font-extrabold uppercase">
                    Faixa {index + 1}
                    {index === 0 && (
                      <span className="font-sans font-semibold normal-case text-[var(--dim)]">
                        {" "}
                        · vale pros bairros nomeados
                      </span>
                    )}
                  </p>
                  <button
                    type="button"
                    onClick={() => moveBand(index, -1)}
                    disabled={index === 0}
                    aria-label={`Mover faixa de frete ${index + 1} pra cima`}
                    className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full border-2 border-[var(--border)] disabled:opacity-35"
                  >
                    <ChevronUp size={17} aria-hidden />
                  </button>
                  <button
                    type="button"
                    onClick={() => moveBand(index, 1)}
                    disabled={index === shippingBands.length - 1}
                    aria-label={`Mover faixa de frete ${index + 1} pra baixo`}
                    className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full border-2 border-[var(--border)] disabled:opacity-35"
                  >
                    <ChevronDown size={17} aria-hidden />
                  </button>
                  <button
                    type="button"
                    onClick={() => removeBand(band.id)}
                    aria-label={`Excluir faixa de frete ${index + 1}`}
                    className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full border-2 border-[var(--border)] text-[var(--accent)]"
                  >
                    <Trash2 size={16} aria-hidden />
                  </button>
                </div>
                <div className="mt-3 grid gap-3 sm:grid-cols-2">
                  <div>
                    <label htmlFor={`band-km-${band.id}`} className="text-sm font-semibold">
                      Até quantos km da loja?
                    </label>
                    <input
                      id={`band-km-${band.id}`}
                      inputMode="decimal"
                      value={band.maxKm}
                      onChange={(e) => updateBand(band.id, { maxKm: e.target.value })}
                      placeholder="Ex.: 10"
                      className={inputCls}
                    />
                  </div>
                  <div>
                    <label htmlFor={`band-fee-${band.id}`} className="text-sm font-semibold">
                      Taxa de entrega (R$)
                    </label>
                    <input
                      id={`band-fee-${band.id}`}
                      inputMode="decimal"
                      value={band.fee}
                      onChange={(e) => updateBand(band.id, { fee: e.target.value })}
                      placeholder="A definir — vazio = a confirmar"
                      className={inputCls}
                    />
                  </div>
                  <div>
                    <label htmlFor={`band-free-${band.id}`} className="text-sm font-semibold">
                      Frete grátis a partir de (R$)
                    </label>
                    <input
                      id={`band-free-${band.id}`}
                      inputMode="decimal"
                      value={band.freeAbove}
                      onChange={(e) => updateBand(band.id, { freeAbove: e.target.value })}
                      placeholder="Ex.: 100,00 — vazio = sem grátis"
                      className={inputCls}
                    />
                  </div>
                  <div>
                    <label htmlFor={`band-eta-${band.id}`} className="text-sm font-semibold">
                      Prazo estimado <span className="font-normal text-[var(--dim)]">(opcional)</span>
                    </label>
                    <input
                      id={`band-eta-${band.id}`}
                      value={band.etaText}
                      onChange={(e) => updateBand(band.id, { etaText: e.target.value })}
                      placeholder="Ex.: hoje, em até 2h"
                      className={inputCls}
                    />
                  </div>
                </div>
                <label className={`${checkCls} mt-2`}>
                  <input
                    type="checkbox"
                    checked={band.visible}
                    onChange={(e) => updateBand(band.id, { visible: e.target.checked })}
                    className="h-5 w-5 accent-black"
                  />
                  Faixa ativa (vale no checkout)
                </label>
              </div>
            ))}
            {shippingBands.length < 8 && (
              <button
                type="button"
                onClick={addBand}
                aria-label="Adicionar faixa de frete por raio"
                className="flex min-h-12 items-center justify-center gap-1.5 rounded-full border-2 border-dashed border-[var(--border)] bg-white font-display text-sm font-extrabold uppercase"
              >
                <Plus size={16} aria-hidden /> Adicionar faixa
              </button>
            )}
          </div>

          <h4 className="mt-5 font-display text-[13px] font-extrabold uppercase">
            Métodos de envio
          </h4>
          <div className="mt-2 flex flex-col gap-3">
            <div className="rounded-2xl bg-white p-4">
              <label className={checkCls}>
                <input
                  type="checkbox"
                  checked={deliveryEnabled}
                  onChange={(e) => setDeliveryEnabled(e.target.checked)}
                  className="h-5 w-5 accent-black"
                />
                Entrega própria (faixas por raio acima)
              </label>
              <label className={checkCls}>
                <input
                  type="checkbox"
                  checked={pickupEnabled}
                  onChange={(e) => setPickupEnabled(e.target.checked)}
                  className="h-5 w-5 accent-black"
                />
                Retirada na loja
              </label>
              <p className="mt-1 text-xs text-[var(--dim)]">
                Deixa pelo menos um dos dois ligado pro cliente fechar o pedido. Vale ao
                salvar as configurações.
              </p>
            </div>

            {(
              [
                {
                  provider: "superfrete" as const,
                  label: "SuperFrete",
                  state: settings.shipping.integrations.superfrete,
                },
                {
                  provider: "melhor-envio" as const,
                  label: "Melhor Envio",
                  state: settings.shipping.integrations.melhorEnvio,
                },
              ]
            ).map(({ provider, label, state }) => (
              <div key={provider} className="rounded-2xl bg-white p-4">
                <p className="flex flex-wrap items-center gap-2 font-display text-sm font-extrabold uppercase">
                  {label}
                  <span
                    className={`rounded-full px-2.5 py-0.5 font-sans text-xs font-bold normal-case ${
                      state.enabled
                        ? "bg-[#e9f7ee] text-[#0d6b38]"
                        : "bg-[var(--space-surface-alt)] text-[var(--dim)]"
                    }`}
                  >
                    {state.enabled
                      ? "Ligado"
                      : state.hasToken
                        ? "Desligado · chave guardada"
                        : "Desligado · sem chave"}
                  </span>
                </p>
                <p className="mt-1 text-xs text-[var(--dim)]">
                  Integração com a {label} pra cotar/enviar por transportadora. A chave fica
                  guardada só no servidor, nunca aparece pro cliente nem volta pra esta
                  tela. Enquanto não estiver ligada com a tua chave, o frete segue pelas
                  faixas por raio — nenhuma cotação é inventada.
                </p>
                <div className="mt-2">
                  <label htmlFor={`integration-token-${provider}`} className="text-sm font-semibold">
                    Chave/token da {label}
                  </label>
                  <input
                    {...FIELDS.saveShippingIntegration.token}
                    id={`integration-token-${provider}`}
                    type="password"
                    autoComplete="off"
                    value={integrationTokens[provider]}
                    onChange={(e) =>
                      setIntegrationTokens((prev) => ({ ...prev, [provider]: e.target.value }))
                    }
                    placeholder={state.hasToken ? "Chave já guardada — cola outra pra trocar" : "Cola a chave da tua conta"}
                    className={inputCls}
                  />
                </div>
                <div className="mt-3 flex flex-wrap gap-2">
                  <button
                    type="button"
                    disabled={saveIntegration.isPending || !integrationTokens[provider].trim()}
                    onClick={() =>
                      saveIntegration.mutate({
                        provider,
                        token: integrationTokens[provider].trim(),
                      })
                    }
                    aria-label={`Salvar chave da ${label}`}
                    className="min-h-11 rounded-full bg-black px-4 font-display text-[13px] font-extrabold uppercase text-white disabled:opacity-40"
                  >
                    Salvar chave
                  </button>
                  <button
                    type="button"
                    disabled={
                      saveIntegration.isPending ||
                      (!state.enabled && !state.hasToken && !integrationTokens[provider].trim())
                    }
                    onClick={() =>
                      saveIntegration.mutate({
                        provider,
                        enabled: !state.enabled,
                        token: integrationTokens[provider].trim() || undefined,
                      })
                    }
                    aria-label={`${state.enabled ? "Desligar" : "Ligar"} integração ${label}`}
                    className="min-h-11 rounded-full border-2 border-black px-4 font-display text-[13px] font-extrabold uppercase disabled:opacity-40"
                  >
                    {state.enabled ? "Desligar" : "Ligar"}
                  </button>
                  {state.hasToken && (
                    <button
                      type="button"
                      disabled={saveIntegration.isPending}
                      onClick={() => saveIntegration.mutate({ provider, clearToken: true })}
                      aria-label={`Remover chave guardada da ${label}`}
                      className="min-h-11 rounded-full border-2 border-[var(--border)] px-4 font-display text-[13px] font-extrabold uppercase text-[var(--accent)] disabled:opacity-40"
                    >
                      Remover chave
                    </button>
                  )}
                </div>
              </div>
            ))}
            {integrationMessage && (
              <p role="status" className="text-sm font-semibold">
                {integrationMessage}
              </p>
            )}
          </div>
        </fieldset>

        <fieldset>
          <legend className="text-sm font-semibold">Formas de pagamento aceitas</legend>
          <div className="mt-1 grid gap-x-6 sm:grid-cols-2">
            {paymentToggles.map((item) => (
              <label key={item.key} className={checkCls}>
                <input
                  type="checkbox"
                  checked={paymentMethods[item.key]}
                  onChange={(e) =>
                    setPaymentMethods((prev) => ({ ...prev, [item.key]: e.target.checked }))
                  }
                  className="h-5 w-5 accent-black"
                />
                {item.label}
              </label>
            ))}
          </div>
          <p className="mt-1 text-xs text-[var(--dim)]">
            Só as ligadas aparecem pro cliente no fechamento do pedido.
          </p>
        </fieldset>

        <fieldset className="rounded-2xl bg-[var(--space-surface-alt)] p-4">
          <legend className="px-1 font-display text-sm font-extrabold uppercase">
            Desconto no Pix e parcelamento
          </legend>
          <p className="text-xs text-[var(--dim)]">
            No padrão das grandes lojas: o card e a página do produto mostram o preço
            no Pix e as parcelas sem juros, e no fechamento o desconto do Pix entra de
            verdade no total (sobre o valor já com cupom) e o cliente escolhe as
            parcelas do cartão. O frete grátis vale sobre o valor final pago. Desligar
            aqui esconde as condições e para de aplicar no pedido.
          </p>
          <label className={`${checkCls} mt-2`}>
            <input
              type="checkbox"
              checked={paymentConditions.visible}
              onChange={(e) =>
                setPaymentConditions((prev) => ({ ...prev, visible: e.target.checked }))
              }
              className="h-5 w-5 accent-black"
            />
            Mostrar e aplicar desconto no Pix e parcelamento sem juros
          </label>
          <div className="mt-2 grid gap-3 sm:grid-cols-2">
            <div>
              <label htmlFor="set-pix-discount" className="text-sm font-semibold">
                Desconto no Pix (%)
              </label>
              <input
                {...FIELDS.saveSettings.paymentConditions.pixDiscountPercent}
                id="set-pix-discount"
                inputMode="numeric"
                value={paymentConditions.pixDiscountPercent}
                onChange={(e) =>
                  setPaymentConditions((prev) => ({
                    ...prev,
                    pixDiscountPercent: Math.min(
                      50,
                      Math.max(0, Number(e.target.value.replace(/\D/g, "")) || 0),
                    ),
                  }))
                }
                placeholder="5"
                className={`${inputCls} bg-white`}
              />
              <p className="mt-1 text-xs text-[var(--dim)]">
                0 = sem desconto no Pix. Vale sobre o preço promocional e, no pedido,
                depois do cupom.
              </p>
            </div>
            <div>
              <label htmlFor="set-max-installments" className="text-sm font-semibold">
                Parcelas sem juros no cartão (máximo)
              </label>
              <select
                id="set-max-installments"
                value={paymentConditions.maxInstallments}
                onChange={(e) =>
                  setPaymentConditions((prev) => ({
                    ...prev,
                    maxInstallments: Number(e.target.value),
                  }))
                }
                aria-label="Número máximo de parcelas sem juros no cartão"
                className={`${inputCls} bg-white`}
              >
                {Array.from({ length: 12 }, (_, i) => i + 1).map((count) => (
                  <option key={count} value={count}>
                    {count === 1 ? "1x (sem parcelamento)" : `Até ${count}x sem juros`}
                  </option>
                ))}
              </select>
              <p className="mt-1 text-xs text-[var(--dim)]">
                O cliente escolhe de 1x até esse máximo no fechamento do pedido.
              </p>
            </div>
          </div>
        </fieldset>

        <div>
          <label htmlFor="set-asaas" className="text-sm font-semibold">Link de pagamento do Asaas</label>
          <input
            {...FIELDS.saveSettings.asaasPaymentLink}
            id="set-asaas"
            inputMode="url"
            value={asaasLink}
            onChange={(e) => setAsaasLink(e.target.value)}
            placeholder="https://www.asaas.com/c/…"
            className={inputCls}
          />
          <p className="mt-1 text-xs text-[var(--dim)]">
            Integração futura do “Pagar online”: cria um link de pagamento na tua conta Asaas e cola aqui.
            Por enquanto o pedido vai pelo WhatsApp e a loja envia o link. A chave de API do Asaas não vai
            aqui — nunca cola ela em chat.
          </p>
        </div>

        {error && <p role="alert" className="text-sm font-medium text-[var(--accent)]">{error}</p>}
        <button
          type="submit"
          disabled={save.isPending}
          className="min-h-[52px] rounded-full bg-black font-display text-sm font-extrabold uppercase text-white disabled:opacity-60"
        >
          {save.isPending ? "Salvando…" : "Salvar configurações"}
        </button>
      </div>
    </form>
  );
}

// Descrição guardada é HTML sanitizado; no formulário ela aparece como
// texto simples pra editar sem código. Se o dono não mexer, a descrição
// original (com tabela nutricional da importação) é mantida intacta.
function descriptionToPlainText(html: string): string {
  return html
    .replace(/<br\s*\/?>/gi, "\n")
    .replace(/<\/(p|h2|h3|h4|h5|li|tr|div|blockquote)>/gi, "\n")
    .replace(/<[^>]+>/g, "")
    .replace(/&nbsp;/gi, " ")
    .replace(/&amp;/gi, "&")
    .replace(/&lt;/gi, "<")
    .replace(/&gt;/gi, ">")
    .replace(/\n{3,}/g, "\n\n")
    .trim();
}

function ProductForm({
  product,
  onClose,
  onSaved,
  onNotice,
}: {
  product: Product | null;
  onClose: () => void;
  onSaved: () => void;
  onNotice: (msg: string) => void;
}) {
  const queryClient = useQueryClient();
  const [name, setName] = useState(product?.name ?? "");
  const [brand, setBrand] = useState(product?.brand ?? "");
  const [sku, setSku] = useState(product?.sku ?? "");
  const [category, setCategory] = useState<Category | "sem-categoria">(
    product?.needsCategory ? "sem-categoria" : (product?.category ?? "outros"),
  );
  const [flavor, setFlavor] = useState(product?.flavor ?? "");
  const [flavorStocks, setFlavorStocks] = useState<Record<string, string>>(() =>
    Object.fromEntries(
      (product?.variants ?? []).map((v) => [
        v.label,
        v.stock !== null ? String(v.stock) : "",
      ]),
    ),
  );
  const [stock, setStock] = useState(
    product?.stock !== null && product?.stock !== undefined ? String(product.stock) : "",
  );
  const [price, setPrice] = useState(centsToInput(product?.priceCents ?? null));
  const [promoPrice, setPromoPrice] = useState(centsToInput(product?.promoPriceCents ?? null));
  const [weight, setWeight] = useState(
    product?.weightGrams ? String(product.weightGrams) : "",
  );
  const [description, setDescription] = useState("");
  const [descriptionDirty, setDescriptionDirty] = useState(false);
  const [imageUrlsText, setImageUrlsText] = useState("");
  const [imageUrlsDirty, setImageUrlsDirty] = useState(false);
  const [bestSeller, setBestSeller] = useState(product?.bestSeller ?? false);
  const [newLaunch, setNewLaunch] = useState(product?.newLaunch ?? false);
  const [activeFlag, setActiveFlag] = useState(product?.active ?? true);
  const [image, setImage] = useState<ImageArg>("keep");
  const [preview, setPreview] = useState<string | null>(product ? productImage(product) : null);
  const [error, setError] = useState("");

  // Descrição e URLs da galeria vêm sob demanda ao abrir a edição.
  const details = useQuery({
    queryKey: ["product-details", product?.id],
    queryFn: () => api.getProductDetails({ id: product?.id ?? 0 }),
    enabled: product !== null,
  });
  useEffect(() => {
    if (!details.data) return;
    if (!descriptionDirty) {
      setDescription(descriptionToPlainText(details.data.description));
    }
    if (!imageUrlsDirty) {
      setImageUrlsText(details.data.imageUrls.join("\n"));
    }
    // Só preenche na chegada dos dados; edição do dono não é sobrescrita.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [details.data]);

  const save = useMutation({
    mutationFn: async (args: Parameters<typeof api.saveProduct>[0]) => await api.saveProduct(args),
    onSuccess: onSaved,
    onError: (err) =>
      setError(
        err instanceof Error && err.message
          ? err.message
          : "Não foi possível salvar o produto. Confere os campos e tenta de novo.",
      ),
    onSettled: () => queryClient.invalidateQueries({ queryKey: ["catalog"] }),
  });

  const pickImage = async (file: File | undefined) => {
    if (!file) return;
    try {
      const { dataBase64, mimeType } = await fileToBase64(file);
      setImage({ dataBase64, mimeType });
      setPreview(URL.createObjectURL(file));
    } catch {
      onNotice("Não foi possível ler essa foto. Tenta outra imagem.");
    }
  };

  const flavorLabels = flavor
    .split(/[;•]/)
    .map((f) => f.trim())
    .filter(Boolean);

  const submit = (e: FormEvent) => {
    e.preventDefault();
    if (!name.trim()) {
      setError("O produto precisa de um nome.");
      return;
    }
    const priceCents = inputToCents(price);
    if (priceCents === null) {
      setError("Coloca o preço do produto (ex.: 119,99).");
      return;
    }
    const promoCents = promoPrice.trim() ? inputToCents(promoPrice) : null;
    if (promoPrice.trim() && promoCents === null) {
      setError("O preço promocional não está válido (ex.: 99,99) — ou apaga ele.");
      return;
    }
    if (promoCents !== null && promoCents >= priceCents) {
      setError("O preço promocional precisa ser menor que o preço normal.");
      return;
    }
    const parseStock = (value: string): number | null | "invalid" => {
      if (!value.trim()) return null;
      const n = Number(value.replace(/\D/g, ""));
      return Number.isInteger(n) && n >= 0 ? n : "invalid";
    };
    const variants = flavorLabels.map((label) => {
      const previous = product?.variants.find(
        (v) => v.label.toLowerCase() === label.toLowerCase(),
      );
      const stockValue = parseStock(flavorStocks[label] ?? "");
      return {
        label,
        sku: previous?.sku ?? "",
        stock: stockValue === "invalid" ? null : stockValue,
        priceCents: previous?.priceCents ?? null,
        promoPriceCents: previous?.promoPriceCents ?? null,
        imageUrl: previous?.imageUrl ?? null,
      };
    });
    const stockValue = parseStock(stock);
    if (stockValue === "invalid") {
      setError("O estoque precisa ser um número inteiro (ex.: 12) — ou deixa vazio pra não controlar.");
      return;
    }
    const weightValue = weight.trim() ? Number(weight.replace(/\D/g, "")) : null;
    setError("");
    save.mutate({
      ...(product ? { id: product.id } : {}),
      name: name.trim(),
      brand: brand.trim(),
      sku: sku.trim(),
      category: category === "sem-categoria" ? "outros" : category,
      needsCategory: category === "sem-categoria",
      flavor: flavorLabels.join(" • "),
      variants,
      stock: variants.length > 0 ? undefined : stockValue,
      priceCents,
      promoPriceCents: promoCents,
      weightGrams: weightValue && weightValue > 0 ? weightValue : null,
      ...(descriptionDirty || !product ? { description: description.trim() } : {}),
      ...(imageUrlsDirty || !product
        ? {
            imageUrls: imageUrlsText
              .split(/\n+/)
              .map((url) => url.trim())
              .filter(Boolean),
          }
        : {}),
      bestSeller,
      newLaunch,
      // Ofertas é automático (desconto acima de 15%): o campo vai
      // derivado do preço, sem marcação manual.
      onOffer:
        promoCents !== null &&
        priceCents > 0 &&
        (priceCents - promoCents) / priceCents > OFFER_MIN_DISCOUNT_RATIO,
      active: activeFlag,
      image,
    });
  };

  const inputCls = "mt-1.5 min-h-[52px] w-full rounded-2xl border-2 border-[var(--border)] px-4 py-3 text-base outline-none focus:border-black";
  const checkCls = "flex min-h-11 items-center gap-2.5 text-sm font-medium";

  return (
    <form onSubmit={submit} className="mt-4 rounded-2xl border-2 border-black p-4">
      <div className="flex items-center justify-between">
        <h4 className="font-display text-base font-extrabold uppercase">
          {product ? "Editar produto" : "Novo produto"}
        </h4>
        <button
          type="button"
          onClick={onClose}
          aria-label="Fechar formulário"
          className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-black text-white active:scale-95"
        >
          <X size={20} strokeWidth={2.75} aria-hidden />
        </button>
      </div>

      <div className="mt-3 flex flex-col gap-4">
        <div className="flex items-start gap-3">
          <div className="h-24 w-24 shrink-0 overflow-hidden rounded-xl bg-[var(--space-surface-alt)]">
            {preview ? (
              <img src={preview} alt="Foto do produto" className="h-full w-full object-cover" />
            ) : (
              <div className="flex h-full w-full items-center justify-center">
                <Package size={26} className="text-[var(--dim)]" aria-hidden />
              </div>
            )}
          </div>
          <div className="flex flex-col gap-2">
            <label className="flex min-h-11 cursor-pointer items-center gap-2 rounded-full bg-black px-4 text-sm font-semibold text-white">
              <ImagePlus size={16} aria-hidden />
              {preview ? "Trocar foto" : "Adicionar foto"}
              <input
                type="file"
                accept="image/jpeg,image/png,image/webp,image/gif"
                className="sr-only"
                aria-label="Foto do produto"
                onChange={(e) => pickImage(e.target.files?.[0])}
              />
            </label>
            {preview && (
              <button
                type="button"
                onClick={() => {
                  setImage("remove");
                  setPreview(null);
                }}
                className="min-h-11 py-1 text-left text-sm font-medium text-[var(--accent)]"
              >
                Remover foto
              </button>
            )}
            {!preview && (
              <p className="max-w-[220px] text-xs text-[var(--dim)]">
                Sem foto o produto fica fora da vitrine, até ganhar uma imagem.
              </p>
            )}
          </div>
        </div>

        <div>
          <label htmlFor="pf-name" className="text-sm font-semibold">Nome do produto</label>
          <input {...FIELDS.saveProduct.name} id="pf-name" value={name} onChange={(e) => setName(e.target.value)} placeholder="Ex.: Whey 2W Concentrado e Isolado 907g" className={inputCls} />
        </div>
        <div className="grid grid-cols-2 gap-3">
          <div>
            <label htmlFor="pf-brand" className="text-sm font-semibold">Marca</label>
            <input {...FIELDS.saveProduct.brand} id="pf-brand" value={brand} onChange={(e) => setBrand(e.target.value)} placeholder="Ex.: Byopure" className={inputCls} />
          </div>
          <div>
            <label htmlFor="pf-sku" className="text-sm font-semibold">Código (SKU)</label>
            <input {...FIELDS.saveProduct.sku} id="pf-sku" value={sku} onChange={(e) => setSku(e.target.value)} placeholder="Ex.: BYO10" className={inputCls} />
            <p className="mt-1 text-xs text-[var(--dim)]">É pelo SKU que a importação da Olist reconhece o produto.</p>
          </div>
        </div>
        <div className="grid gap-3 sm:grid-cols-2">
          <div>
            <label htmlFor="pf-category" className="text-sm font-semibold">Categoria</label>
            <select
              id="pf-category"
              value={category}
              onChange={(e) => setCategory(e.target.value as Category | "sem-categoria")}
              className={`${inputCls} bg-white`}
            >
              <option value="sem-categoria">Sem categoria (classificar depois)</option>
              {TAXONOMY.map((main) =>
                main.subcategories.length > 1 ? (
                  <optgroup key={main.key} label={main.label}>
                    {main.subcategories.map((sub) => (
                      <option key={sub.key} value={sub.key}>
                        {sub.label}
                      </option>
                    ))}
                  </optgroup>
                ) : (
                  <option key={main.key} value={main.subcategories[0]?.key ?? "outros"}>
                    {main.label}
                  </option>
                ),
              )}
            </select>
            <p className="mt-1 text-xs text-[var(--dim)]">
              O produto entra nessa subcategoria e aparece também na categoria principal (todas) e
              no Geral, sem cadastrar de novo. Sem categoria, fica fora da vitrine até classificar.
            </p>
          </div>
          <div>
            <label htmlFor="pf-flavor" className="text-sm font-semibold">Sabores disponíveis</label>
            <input {...FIELDS.saveProduct.flavor} id="pf-flavor" value={flavor} onChange={(e) => setFlavor(e.target.value)} placeholder="Ex.: Chocolate • Baunilha • Morango" className={inputCls} />
            <p className="mt-1 text-xs text-[var(--dim)]">Separa os sabores com • — cada um vira um botãozinho pro cliente escolher.</p>
          </div>
        </div>

        {flavorLabels.length > 0 ? (
          <fieldset>
            <legend className="text-sm font-semibold">Estoque por sabor</legend>
            <p className="mt-0.5 text-xs text-[var(--dim)]">
              Deixa vazio pra não controlar. Zero aparece “esgotado” pro cliente, sem sumir.
            </p>
            <div className="mt-2 grid grid-cols-2 gap-2.5 sm:grid-cols-3">
              {flavorLabels.map((label) => (
                <div key={label}>
                  <label htmlFor={`pf-stock-${label}`} className="text-xs font-semibold">
                    {label}
                  </label>
                  <input
                    id={`pf-stock-${label}`}
                    inputMode="numeric"
                    value={flavorStocks[label] ?? ""}
                    onChange={(e) =>
                      setFlavorStocks((prev) => ({
                        ...prev,
                        [label]: e.target.value.replace(/\D/g, ""),
                      }))
                    }
                    placeholder="Sem controle"
                    aria-label={`Estoque do sabor ${label}`}
                    className="mt-1 min-h-[52px] w-full rounded-2xl border-2 border-[var(--border)] px-3 py-2.5 text-base outline-none focus:border-black"
                  />
                </div>
              ))}
            </div>
          </fieldset>
        ) : (
          <div>
            <label htmlFor="pf-stock" className="text-sm font-semibold">
              Estoque <span className="font-normal text-[var(--dim)]">(opcional)</span>
            </label>
            <input
              id="pf-stock"
              inputMode="numeric"
              value={stock}
              onChange={(e) => setStock(e.target.value.replace(/\D/g, ""))}
              placeholder="Ex.: 12 — vazio = sem controle; 0 = esgotado"
              className={inputCls}
            />
          </div>
        )}

        <div className="grid grid-cols-2 gap-3">
          <div>
            <label htmlFor="pf-price" className="text-sm font-semibold">Preço (R$)</label>
            <input id="pf-price" inputMode="decimal" value={price} onChange={(e) => setPrice(e.target.value)} placeholder="119,99" className={inputCls} />
          </div>
          <div>
            <label htmlFor="pf-promo" className="text-sm font-semibold">Preço de oferta (R$)</label>
            <input id="pf-promo" inputMode="decimal" value={promoPrice} onChange={(e) => setPromoPrice(e.target.value)} placeholder="Opcional" className={inputCls} />
          </div>
          <div>
            <label htmlFor="pf-weight" className="text-sm font-semibold">
              Peso (gramas) <span className="font-normal text-[var(--dim)]">(opcional)</span>
            </label>
            <input
              id="pf-weight"
              inputMode="numeric"
              value={weight}
              onChange={(e) => setWeight(e.target.value.replace(/\D/g, ""))}
              placeholder="Ex.: 907"
              className={inputCls}
            />
          </div>
        </div>

        {(() => {
          const priceCents = inputToCents(price);
          const promoCents = promoPrice.trim() ? inputToCents(promoPrice) : null;
          const percent =
            priceCents !== null && promoCents !== null
              ? discountPercent(priceCents, promoCents)
              : null;
          const inOffers =
            priceCents !== null &&
            promoCents !== null &&
            priceCents > 0 &&
            (priceCents - promoCents) / priceCents > OFFER_MIN_DISCOUNT_RATIO;
          return (
            <p className="flex items-center gap-2 text-sm font-semibold">
              <TicketPercent
                size={17}
                aria-hidden
                className={inOffers ? "text-[var(--accent)]" : "text-[var(--dim)]"}
              />
              {inOffers
                ? `Entra em Ofertas automaticamente (-${percent}% de desconto).`
                : percent !== null
                  ? `Desconto de ${percent}%: ainda não entra em Ofertas (precisa passar de 15%).`
                  : "Ofertas é automático: desconto acima de 15% entra sozinho, sem marcar nada."}
            </p>
          );
        })()}

        <div>
          <label htmlFor="pf-description" className="text-sm font-semibold">
            Descrição do produto
          </label>
          <textarea
            id="pf-description"
            value={description}
            onChange={(e) => {
              setDescription(e.target.value);
              setDescriptionDirty(true);
            }}
            placeholder={
              details.isPending
                ? "Carregando a descrição…"
                : "Benefícios, modo de uso, tabela nutricional… aparece na página do produto."
            }
            rows={6}
            className="mt-1.5 w-full rounded-2xl border-2 border-[var(--border)] px-4 py-3 text-base outline-none focus:border-black"
          />
          {product?.hasDescription && !descriptionDirty && (
            <p className="mt-1 text-xs text-[var(--dim)]">
              Descrição importada da Olist. Se não mexeres aqui, ela continua completa, com a
              formatação e a tabela nutricional originais.
            </p>
          )}
        </div>

        <div>
          <label htmlFor="pf-gallery" className="text-sm font-semibold">
            Fotos da galeria (links) <span className="font-normal text-[var(--dim)]">(opcional)</span>
          </label>
          <textarea
            id="pf-gallery"
            value={imageUrlsText}
            onChange={(e) => {
              setImageUrlsText(e.target.value);
              setImageUrlsDirty(true);
            }}
            placeholder={"Um link de imagem por linha.\nA primeira é a foto principal quando não há foto enviada acima."}
            rows={3}
            className="mt-1.5 w-full rounded-2xl border-2 border-[var(--border)] px-4 py-3 text-sm outline-none focus:border-black"
          />
          <p className="mt-1 text-xs text-[var(--dim)]">
            As fotos importadas da Olist ficam aqui. A loja guarda cópia delas, então a vitrine
            não depende do servidor da Olist.
          </p>
        </div>

        <div className="flex flex-wrap gap-x-5 gap-y-1">
          <label className={checkCls}>
            <input type="checkbox" checked={bestSeller} onChange={(e) => setBestSeller(e.target.checked)} className="h-5 w-5 accent-black" />
            Mais vendido (vitrine da página inicial)
          </label>
          <label className={checkCls}>
            <input type="checkbox" checked={newLaunch} onChange={(e) => setNewLaunch(e.target.checked)} className="h-5 w-5 accent-black" />
            Lançamento (Especial Lançamentos da página inicial)
          </label>
          <label className={checkCls}>
            <input type="checkbox" checked={activeFlag} onChange={(e) => setActiveFlag(e.target.checked)} className="h-5 w-5 accent-black" />
            Visível no catálogo
          </label>
        </div>
        {error && <p role="alert" className="text-sm font-medium text-[var(--accent)]">{error}</p>}
        <button
          type="submit"
          disabled={save.isPending}
          className="min-h-[52px] rounded-full bg-[var(--accent)] font-display text-sm font-extrabold uppercase text-white disabled:opacity-60"
        >
          {save.isPending ? "Salvando…" : "Salvar produto"}
        </button>
      </div>
    </form>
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

// Endereço público que quem recebe abre (sem login do Claude).
const SHARE_LIST_BASE = "https://drgiga.github.io/";

function lfB64Encode(text: string): string {
  let bin = "";
  new TextEncoder().encode(text).forEach((b) => (bin += String.fromCharCode(b)));
  return btoa(bin).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}
function lfB64Decode(code: string): string {
  const s = code.replace(/-/g, "+").replace(/_/g, "/");
  const bin = atob(s + "===".slice((s.length + 3) % 4));
  return new TextDecoder().decode(Uint8Array.from(bin, (c) => c.charCodeAt(0)));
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

function buildListMessage(lines: { product: Product; line: CartLine }[], settings: Settings): string {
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

// Versão discreta (Fernando, 23/12): uma linha só, sem disputar com o botão de finalizar.
function ShareListLine({
  items,
  settings,
  label,
}: {
  items: { product: Product; line: CartLine }[];
  settings: Settings;
  label: string;
}) {
  const [copied, setCopied] = useState(false);
  if (items.length === 0) return null;
  const message = buildListMessage(items, settings);
  return (
    <div className="lf-line">
      <a href={`https://wa.me/?text=${encodeURIComponent(message)}`} {...whatsappLinkProps()} aria-label={`${label} pelo WhatsApp`}>
        <Share2 size={14} aria-hidden /> {label}
      </a>
      <button
        type="button"
        aria-label="Copiar a lista com o link"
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
        {copied ? "Copiado!" : "Copiar"}
      </button>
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

type LfState = {
  brands: string[];
  price: string;
  stockOnly: boolean;
  sort: CategorySort;
};

function lfApply(list: Product[], f: LfState, settings: Settings, skip?: "brands" | "price" | "stock"): Product[] {
  return list.filter(
    (p) =>
      (skip === "brands" || f.brands.length === 0 || f.brands.includes(p.brand)) &&
      (skip === "price" || lfInBand(p, f.price, settings)) &&
      (skip === "stock" || !f.stockOnly || !isOutOfStock(p)),
  );
}

// Barra de filtros (fica grudada com os tipos, abaixo do cabeçalho).
function FilterBar({
  f,
  set,
  onOpen,
}: {
  f: LfState;
  set: (patch: Partial<LfState>) => void;
  onOpen: () => void;
}) {
  const n = f.brands.length + (f.price ? 1 : 0) + (f.stockOnly ? 1 : 0);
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
function FilterSheet({
  base,
  f,
  set,
  settings,
  onClose,
}: {
  base: Product[];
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
          <button type="button" className="lf-clear" onClick={() => set({ brands: [], price: "", stockOnly: false, sort: "padrao" })}>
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
