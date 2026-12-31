// Carrinho e finalização da compra: a janela que abre no "Seu pedido" (itens, dados, entrega, cupom, pagamento, envio pelo WhatsApp).
// As contas ficam em contas.ts; o fechamento do pedido, em shim/local-api.ts.
import { CUPOM_JANELA_KEY } from "./shim/janela";
import { enviarPedidoAoPainel, registrarPedidoNoPainel, temPainel } from "./shim/painel-pedido";
import { estoqueDeAgora } from "./shim/local-api";
import { createPortal } from "react-dom";
import { useEffect, useRef, useState, type FormEvent, type MouseEvent as ReactMouseEvent } from "react";
import { useMutation } from "@tanstack/react-query";
import {
  ArrowRight, Banknote, Check, ChevronDown, ChevronLeft, ChevronRight, ChevronUp, Clock, Copy, CreditCard, MapPin, MessageCircle, Package, Plus,
  QrCode, Loader2, Share2, ShoppingCart, Store, TicketPercent, Trash2, TriangleAlert, Truck, X, ShieldCheck, Lock,
} from "lucide-react";
import { QueroParticipar, RendeCarrinho, RendePontos, UsarCredito } from "./Clube";
import { amigoClube, carregarConta, creditoPara, jaPediuClube, marcarPediuClube, pontosDaCompra, previaClube, tokenClube } from "./shim/clube";
import { useClube } from "./shim/clube-react";
import { buildReceiptMessage, type ReceiptData } from "./shim/receipt";
import { recusadosNoKit } from "./CompreJunto";
import { api } from "./api";
import {
  avistaDiscountFor, cartMath, cartUnitPrice, couponPctOf, effectivePrice, hasCashDiscount, haversineKm, installmentFor, lessPercent, productUnitsInCart,
  qtyPercentFor, qtyTiersFor, quoteShipping, splitCouponOff, variantOf, type CupomConta,
} from "./contas";
import { esquecerPagamento, iniciarPagamentoOnline, pagamentoAberto, pagamentoJaFeito, servidorPagamento, empresasPagamento, avisarChegadaPagamento, avisarFinalizarWhatsapp, pararPagamento, PagamentoParado, NOME_EMPRESA, type EmpresasPagamento } from "./shim/pagamento-online";
import { abrirPagamentoDentro } from "./shim/pagamento-dentro";
import { confetti, countTo } from "./shim/delight";
import { couponPop } from "./shim/delight-ui";
import {
  brl, buildListMessage, type CartLine, COUPON_INFO_KEY, type DeviceOrder, FIELDS, flavorImage, flavorOptions, flavorStock, formatCepDigits,
  formatCpf, formatPhoneBR, freeShippingTarget, groupCategoryOf, helpUrl, inStorefront, isOutOfStock, isValidCpf, mainCategoryOf, NO_SUGGEST_MAINS, PARTNER, pctLabel, type Product,
  QuantityStepper, readDeviceOrders, readSavedCep, savedCepShipping, type SavedCouponInfo, type Settings, SheetShell, ShippingBandsList, useBackLayer,
  useSavedCep, useSheetDismiss, visitPrice, whatsappLinkProps, whatsappUrl, writeSavedCep,
} from "./comum";

// Pagamento online (Pix InfinitePay + cartão Asaas): só com <meta name="pagamento-servidor"> no index.html.
const PAG_ONLINE = typeof document !== "undefined" && !!servidorPagamento();

type PaymentMethod = "pix" | "cartao" | "dinheiro" | "online";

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

// E-mail no checkout (Fernando, 21/12): config.checkoutEmail
// {ativo, obrigatorio}. Sem a chave no dados.json: campo aparece e é
// opcional. Controle no painel (Configurar > Pedido e checkout).
// 26/12 (Fernando: "Sim"): no pagamento online (Pix ou cartão pagos no site) o e-mail é obrigatório,
// mesmo com o campo desligado ou opcional; no pedido pelo WhatsApp/dinheiro segue a regra acima.
// obrigatorioOnline: false no painel desliga isso.
function checkoutEmailConfig(settings: unknown): { on: boolean; required: boolean; requiredOnline: boolean } {
  const c = (settings as { checkoutEmail?: { ativo?: boolean; obrigatorio?: boolean; obrigatorioOnline?: boolean } | null } | undefined)
    ?.checkoutEmail;
  const on = c?.ativo !== false;
  return { on, required: on && c?.obrigatorio === true, requiredOnline: c?.obrigatorioOnline !== false };
}
// CPF opcional no checkout (Fernando, 23/12): config.checkoutCpf
// {ativo, dica}. SEM a chave = desligado (a loja fica como era).
// O CPF vai só para o painel da loja; não entra na mensagem do WhatsApp.
const CPF_HINT = "Só a loja vê. Ajuda a achar seu cadastro na hora, sem criar outro repetido.";
function checkoutCpfConfig(settings: unknown): { on: boolean; hint: string } {
  const c = (settings as { checkoutCpf?: { ativo?: boolean; dica?: string } | null } | undefined)?.checkoutCpf;
  return { on: c?.ativo === true, hint: (typeof c?.dica === "string" && c.dica.trim()) || CPF_HINT };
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

function suggestCompletions(
  products: Product[],
  cart: CartLine[],
  settings: Settings,
  missingPixCents: number,
  limit = 8,
): { product: Product; flavor: string; priceCents: number; unlocksFree: boolean }[] {
  const inCart = new Set(cart.map((l) => l.productId));
  const recusados = recusadosNoKit(); // o que ele desmarcou no Compre junto não volta aqui em seguida
  const cartProducts = products.filter((p) => inCart.has(p.id));
  const cartMains = new Set(cartProducts.map((p) => mainCategoryOf(p.category) as string));
  const wanted = new Set<string>();
  for (const main of cartMains) for (const w of COMPLEMENT_HINTS[main] ?? []) wanted.add(w);
  const pixFactor = 1 - (avistaDiscountFor(10000, settings) / 10000);
  const scored = products
    .filter(
      (p) =>
        !inCart.has(p.id) &&
        !recusados.has(p.id) &&
        // Nada do mesmo tipo do que já está no carrinho (2 creatinas, 2 wheys).
        !cartProducts.some((c) => groupCategoryOf(c.category) === groupCategoryOf(p.category)) &&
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
      if (pass === 0 && usedCat.has(groupCategoryOf(x.product.category))) continue;
      seen.add(k);
      usedCat.add(groupCategoryOf(x.product.category));
      out.push({ product: x.product, flavor: x.flavor, priceCents: x.priceCents, unlocksFree: x.unlocksFree });
    }
  }
  return out;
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

function inputToCents(value: string): number | null {
  const normalized = value.replace(/\./g, "").replace(",", ".").trim();
  if (!normalized) return null;
  const n = Number(normalized);
  if (!Number.isFinite(n) || n <= 0) return null;
  return Math.round(n * 100);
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

type CheckoutDraft = {
  name: string;
  phone: string;
  email?: string;
  delivery: "entrega" | "retirada";
  // o cliente tocou em Entrega ou Retirada nesta compra (rascunho antigo não tem a marca: escolhe de novo)
  escolheu?: boolean;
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
// Carrinho vazio (pedido enviado ou pago): a próxima compra escolhe de novo entre entrega e retirada.
export function esquecerEscolhaEntrega() {
  const d = readCheckoutDraft();
  if (d?.escolheu) writeCheckoutDraft({ ...d, escolheu: false });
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

type AppliedCoupon = CupomConta & {
  code: string;
  firstPurchaseOnly: boolean;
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

export function CartSheet({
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
  // Entrega ou retirada (Fernando, 30/12): nada vem marcado, o cliente sempre toca. A da última compra é só um lembrete.
  // Com uma opção só ligada no painel, ela já vale.
  const podeEscolher = settings.deliveryEnabled && settings.pickupEnabled;
  const sempreEscolhe = (settings as Settings & { alwaysChooseDelivery?: boolean }).alwaysChooseDelivery !== false; // desligado no painel: já vem marcada
  const [escolheu, setEscolheu] = useState(draft?.escolheu === true);
  const [delivery, setDelivery] = useState<"entrega" | "retirada">(() => {
    if (podeEscolher && draft?.escolheu) return draft.delivery;
    if (podeEscolher && !sempreEscolhe && returning) return returning.delivery;
    return settings.deliveryEnabled ? "entrega" : "retirada";
  });
  const receber = podeEscolher && sempreEscolhe && !escolheu ? null : delivery;
  const escolherReceber = (d: "entrega" | "retirada") => {
    setDelivery(d);
    setEscolheu(true);
    setFormError("");
  };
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
  const [orderNumber, setOrderNumber] = useState(() => String(Date.now()).slice(-6));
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
      escolheu,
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
  }, [step, name, phone, email, delivery, escolheu, cep, street, addressNumber, complement, neighborhood, city, stateUf, reference, notes]);
  const [couponInput, setCouponInput] = useState("");
  const [cartCouponOpen, setCartCouponOpen] = useState(false);
  const [appliedCoupon, setAppliedCoupon] = useState<AppliedCoupon | null>(null);
  const [couponMessage, setCouponMessage] = useState<{ kind: "ok" | "erro"; text: string } | null>(
    null,
  );
  const [formError, setFormError] = useState("");
  const [payBusy, setPayBusy] = useState(false);
  // Dinheiro (Fernando, 26/12): "Finalizar pedido" manda direto ao painel. Se o painel não confirmar, volta o botão do WhatsApp.
  const [cashBusy, setCashBusy] = useState(false);
  const [cashFailed, setCashFailed] = useState(false);
  const [sentDirect, setSentDirect] = useState(false);
  // demorou demais (servidor sem responder): depois de 20 s o aviso oferece tentar de novo ou cancelar (supervisor 29/12);
  // enquanto espera, o Esc do computador não fecha o carrinho por trás
  const [payDemorando, setPayDemorando] = useState(false), [payVez, setPayVez] = useState(0);
  useEffect(() => {
    setPayDemorando(false);
    if (!payBusy) return;
    const t = setTimeout(() => setPayDemorando(true), 20_000);
    const esc = (e: KeyboardEvent) => { if (e.key === "Escape") { e.preventDefault(); e.stopImmediatePropagation(); } };
    addEventListener("keydown", esc, true);
    return () => { clearTimeout(t); removeEventListener("keydown", esc, true); };
  }, [payBusy, payVez]);
  // voltou da página de pagamento pelo botão do celular (a página volta da memória): tira o aviso "abrindo o pagamento"
  useEffect(() => { const f = (e: PageTransitionEvent) => { if (e.persisted) setPayBusy(false); }; addEventListener("pageshow", f); return () => removeEventListener("pageshow", f); }, []);
  // Fernando 22/12: com pagamento online, cartão presencial só na retirada (na entrega o cartão é online).
  // Depois (22/12 04h19): só "Cartão de crédito" (online), sem cartão presencial em nenhuma modalidade.
  // antes de escolher entrega ou retirada (receber nulo), o dinheiro da última compra continua valendo se servir em uma das duas
  const cashAccepted = receber ? settings.cashOn[receber] : settings.cashOn.entrega || settings.cashOn.retirada;
  useEffect(() => {
    if (PAG_ONLINE && payment === "cartao") setPayment("online");
    // Dinheiro pode valer só na retirada ou só na entrega (Fernando, 26/12): trocou o jeito de receber, volta para a primeira forma aceita.
    else if (payment === "dinheiro" && !cashAccepted) setPayment(settings.paymentMethods.pix ? "pix" : PAG_ONLINE ? "online" : settings.paymentMethods.cartao ? "cartao" : "dinheiro");
  }, [cashAccepted, payment, settings]);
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

  // Toda a conta de cupom, leve mais e Pix está em contas.ts (cartMath):
  // aqui só se escolhe o que mostrar.
  const conta = cartMath(
    items.map((i) => ({ product: i.product, flavor: i.line.flavor, qty: i.line.qty, key: i.line.key })),
    appliedCoupon,
    (cents) => avistaDiscountFor(cents, settings),
  );
  const {
    covers: couponCovers, plainTotalCents, coveredPlainCents, outsideCents, qtySavingCents, couponHasItems, couponMinMissing,
    couponOnPlainCents, couponWinsCard, couponWinsCash, couponBlocksPix, cardPayableCents, cashPayableCents,
  } = conta;
  // No carrinho a forma ainda não foi escolhida: as linhas seguem a conta do cartão e o Pix aparece à parte.
  const cashView = step !== "pedido" && hasCashDiscount(payment);
  const couponWins = cashView ? couponWinsCash : couponWinsCard;
  const couponLoses = couponOnPlainCents > 0 && !couponWins;
  const linePrice = (product: Product, flavor: string) =>
    couponWins && couponCovers(product) ? effectivePrice(product, flavor) : cartUnitPrice(product, flavor, cart);
  const subtotalCents = couponWins ? coveredPlainCents + outsideCents : totalCents;
  const discountCents = couponWins ? couponOnPlainCents : 0;
  // Desconto do cupom em cada item do resumo (Fernando 22/12).
  const couponLineOff: Map<string, { pct: number; cents: number }> =
    settings.couponPerItem && couponWins && appliedCoupon?.skus && appliedCoupon.discountType === "percent"
      ? splitCouponOff(items.filter((i) => couponCovers(i.product)).map((i) => ({ key: i.line.key, product: i.product, flavor: i.line.flavor, qty: i.line.qty })), appliedCoupon, discountCents)
      : new Map();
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
  // Crédito do clube: sai antes do Pix; não soma com cupom nem com o leve mais. O painel confere de novo.
  const leveMais = items.some((i) => !(couponWins && couponCovers(i.product)) && qtyPercentFor(i.product, productUnitsInCart(cart, i.product.id), i.line.flavor) > 0);
  const creditoPode = clube && contaClube?.estado === "ativo" ? creditoPara(clube, contaClube.saldo, totalCents) : { pontos: 0, centavos: 0 };
  const creditoMotivo = !clube || !contaClube ? "" : appliedCoupon ? "Com cupom o crédito não entra. Tire o cupom para usar."
    : leveMais ? "O crédito não soma com o desconto leve mais, pague menos."
    : phone.replace(/\D/g, "").slice(-4) !== contaClube.final ? `Vale só com o celular do seu cadastro, final ${contaClube.final}.`
    : creditoPode.centavos === 0 ? `Vale em pedidos a partir de ${brl(Math.ceil((clube.valor * 100) / clube.maxPct))} em produtos.` : "";
  const clubeCents = usaCredito && step !== "pedido" && step !== "dados" && step !== "entrega" && !creditoMotivo ? creditoPode.centavos : 0;
  const pixDiscountCents = couponBlocksPix ? 0 : avistaDiscountFor(cashPayableCents - clubeCents, settings);
  const pixFinalCents = cashPayableCents - clubeCents - pixDiscountCents;
  // Quanto o Pix/dinheiro economiza em relação ao cartão (igual ao desconto do Pix, menos quando o cupom fica de fora).
  const pixSavesCents = Math.max(0, cardPayableCents - clubeCents - pixFinalCents);
  const finalPayableCents = hasCashDiscount(payment) ? pixFinalCents : cardPayableCents - clubeCents;
  const pontosDe = (pagoCents: number) => clube && !appliedCoupon
    ? pontosDaCompra(clube, pagoCents, items.map((i) => ({ skus: [i.product.sku, ...i.product.variants.map((v) => (v as { sku?: string }).sku)], total: linePrice(i.product, i.line.flavor) * i.line.qty })))
    : 0;
  const pontosPedido = pontosDe(finalPayableCents);
  // No carrinho a forma de pagamento ainda não foi escolhida: mostra o que rende na mais barata, para não prometer a mais.
  const pontosCarrinho = pontosDe(Math.min(pixFinalCents, cardPayableCents));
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
    receber === "entrega"
      ? quoteShipping(settings, neighborhood, distanceKm, payableCents)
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

  const waitingCouponRef = useRef("");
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
          // Cupom do link ou da janela com o pedido ainda abaixo do mínimo: continua guardado e é conferido de novo quando o carrinho muda (30/12).
          if ((data as { belowMin?: boolean }).belowMin && window.localStorage.getItem(CUPOM_JANELA_KEY) === data.code) {
            setCouponInput("");
            waitingCouponRef.current = data.code;
            return;
          }
          waitingCouponRef.current = "";
          window.localStorage.removeItem("drgiga-cupom");
          if (window.localStorage.getItem(CUPOM_JANELA_KEY) === data.code) window.localStorage.removeItem(CUPOM_JANELA_KEY);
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
    waitingCouponRef.current = "";
    setAppliedCoupon(null);
    setCouponInput("");
    setCouponMessage(null);
    writeCouponInfo(null);
    try {
      window.localStorage.removeItem("drgiga-cupom");
      window.localStorage.removeItem(CUPOM_JANELA_KEY);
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
      const stored = window.localStorage.getItem("drgiga-cupom") || PARTNER?.code || window.localStorage.getItem(CUPOM_JANELA_KEY);
      if (stored && items.length > 0) applyCoupon.mutate(stored);
    } catch {
      // Sem armazenamento: segue sem cupom guardado.
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  useEffect(() => {
    if (waitingCouponRef.current && !appliedCoupon && items.length > 0) applyCoupon.mutate(waitingCouponRef.current);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [plainTotalCents]);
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
    receber === null
      ? "Depende da sua escolha"
      : receber === "retirada"
      ? "Sem custo (retirada na loja)"
      : shippingQuote?.status === "free"
        ? "Grátis"
        : shippingQuote?.status === "fee"
          ? brl(shippingFeeCents)
          : "A confirmar no WhatsApp";

  const placeOrder = useMutation({
    mutationFn: async () => {
      const data = await api.placeOrder({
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
        paymentMethod: payment === "online" ? "cartao" : payment, // cartão pelo site que falhou e foi pelo WhatsApp: sem isto o pedido local era recusado e o carrinho não esvaziava
        installments: payment === "cartao" ? chosenInstallments : payment === "online" ? maxInstallments : 1,
        changeForCents: payment === "dinheiro" ? inputToCents(changeFor) : null,
        notes: notes.trim(),
        couponCode: appliedCoupon?.code ?? "",
        clubCreditCents: clubeCents,
        shippingDistanceKm: delivery === "entrega" ? distanceKm : null,
        channel: "whatsapp",
        _message: orderMessage,
        _orderNumber: orderNumber,
        items: items.map((i) => ({ productId: i.product.id, flavor: i.line.flavor, qty: i.line.qty })),
      });
      // Grava já, sem esperar a tela: em aparelho lento o WhatsApp abre
      // antes de ela atualizar, e o pedido enviado voltava no carrinho.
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
      try {
        window.localStorage.setItem("drgiga-carrinho", "[]");
        window.localStorage.removeItem(CUPOM_JANELA_KEY);
      } catch {
        // Sem armazenamento não há carrinho guardado para limpar.
      }
      return data;
    },
    onSuccess: (data) => {
      rememberCustomer();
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
    if (receber === null) {
      return { step: "entrega", fieldId: "co-receber", message: "Escolha como quer receber: entrega ou retirada." };
    }
    if (receber !== "entrega") return null;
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
              : "Cartão de crédito (a loja manda o link de pagamento)", // cartão online fechado pelo WhatsApp (28/12)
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
    setEscolheu(false);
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

  const panelOrder = () => ({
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
    paymentMethod: payment === "online" ? "cartao" : payment,
    installments: payment === "cartao" ? chosenInstallments : payment === "online" ? maxInstallments : 1,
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
    // sem a mensagem do WhatsApp a loja só sabe destes dois pelo painel
    changeForCents: payment === "dinheiro" ? (inputToCents(changeFor) ?? 0) : null,
    freightToConfirm: delivery === "entrega" && shippingQuote?.status !== "free" && shippingQuote?.status !== "fee",
  });

  // o pedido foi pelo WhatsApp: vai a cópia para o painel, que encerra o Pix ou cartão que tenha ficado aberto no site (26/12)
  const sendToPanel = () => {
    if (orderRegisteredRef.current) return;
    orderRegisteredRef.current = true;
    enviarPedidoAoPainel({ ...panelOrder(), ...pagamentoAberto() });
    esquecerPagamento();
    placeOrder.mutate();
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
    sendToPanel();
  };

  const cashDirect = payment === "dinheiro" && settings.cashDirect !== false && !cashFailed && temPainel();
  const finishCashOrder = async () => {
    if (cashBusy || orderRegisteredRef.current) return;
    const error = checkoutError();
    if (error) {
      showFieldError(error);
      return;
    }
    setFormError("");
    setCashBusy(true);
    rememberCustomer();
    orderRegisteredRef.current = true; // a conferência do estoque para: este pedido já está a caminho
    const ok = await registrarPedidoNoPainel({ ...panelOrder(), ...pagamentoAberto(), direct: true });
    setCashBusy(false);
    if (ok?.jaPago) { // o Pix ou cartão que ele tinha aberto já estava pago
      orderRegisteredRef.current = false;
      abrirPagamentoDentro(pagamentoJaFeito(ok, orderWhatsappUrl ?? ""));
      return;
    }
    if (ok) {
      esquecerPagamento();
      setSentDirect(true);
      placeOrder.mutate();
      return;
    }
    orderRegisteredRef.current = false;
    setCashFailed(true);
    setOrderNumber(String(Date.now()).slice(-6)); // o que ele mandar agora é outro pedido, que substitui este no painel
    setFormError("Não conseguimos confirmar seu pedido agora. Toque em Enviar pedido pelo WhatsApp que a loja recebe por lá.");
  };
  const cashButton = (extraClass = "", id?: string) => (
    <button
      id={id}
      type="button"
      onClick={() => void finishCashOrder()}
      disabled={cashBusy}
      className={`flex min-h-[54px] w-full items-center justify-center gap-2 rounded-full bg-[#00a651] font-display text-base font-extrabold uppercase text-white disabled:opacity-70 ${extraClass}`}
    >
      <Check size={20} aria-hidden />
      {cashBusy ? "Enviando pedido…" : "Finalizar pedido"}
    </button>
  );

  // Fernando (18/12): quando o ENVIAR do fim da página aparece na tela,
  // a barra fixa de baixo (mesmo botão) some, pra não ficar repetido;
  // volta quando ele sai da tela.
  const [inlineSendVisible, setInlineSendVisible] = useState(false);
  // campo de e-mail na etapa Pagamento: aparece quando o pagamento online pede e-mail e ele ainda não está certo;
  // fica à vista até sair da etapa (não some no meio da digitação)
  const [emailNoPagamento, setEmailNoPagamento] = useState(false);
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
  }, [step, !!orderWhatsappUrl, cashDirect]);

  // Botão de enviar reaproveitado na barra fixa do celular e no resumo
  // do PC (varredura de compra, 17/12/2026): o cliente não precisa
  // rolar até o fim do formulário pra achar o ENVIAR.
  const payOnline = PAG_ONLINE && (payment === "pix" || payment === "online");
  // 28/12 (Fernando): aviso antes do botão quando o pagamento é na página da empresa; e o funil conta quem chegou aqui
  const [empresas, setEmpresas] = useState<EmpresasPagamento | null>(null);
  const [payFalhou, setPayFalhou] = useState(false);
  const [empresasRespondeu, setEmpresasRespondeu] = useState(false); // o botão do WhatsApp espera a resposta (ou a falha) para não piscar
  useEffect(() => {
    if (!PAG_ONLINE || step !== "pagamento") return;
    let vivo = true;
    void empresasPagamento().then((e) => {
      if (!vivo) return;
      setEmpresas(e);
      setEmpresasRespondeu(true);
      // 28/12 (Fernando: "demora muito para ir para a tela do pagamento"): já abre a conexão com a página da empresa enquanto
      // o cliente confere o pedido; ao tocar em pagar, ela carrega mais rápido
      const destino = [e?.pix, e?.cartao].includes("infinitepay") ? "https://checkout.infinitepay.io" : [e?.pix, e?.cartao].includes("asaas") ? "https://www.asaas.com" : "";
      if (destino && !document.querySelector(`link[rel=preconnect][href="${destino}"]`)) { const l = document.createElement("link"); l.rel = "preconnect"; l.href = destino; document.head.appendChild(l); }
    });
    return () => { vivo = false; };
  }, [step]);
  useEffect(() => { if (step === "pagamento" && payOnline) avisarChegadaPagamento(); }, [step, payOnline]); // só com Pix ou cartão escolhido
  const empresaFora = payOnline && empresas?.aviso !== false ? NOME_EMPRESA[(payment === "pix" ? empresas?.pix : empresas?.cartao) ?? ""] : undefined;
  const emailOnlineObr = payOnline && emailCfg.requiredOnline;
  const startOnlinePayment = async (deNovo = false) => {
    const error = checkoutError();
    if (error) {
      showFieldError(error);
      return;
    }
    if (emailOnlineObr && !isValidEmail(email)) {
      setEmailNoPagamento(true);
      setFormError(email.trim() ? "Esse e-mail parece incompleto. Confere se tem @ e o final (ex.: .com)." : "Para pagar pelo site, coloque seu e-mail: é por ele que chega a confirmação do pagamento.");
      setTimeout(() => { const el = document.getElementById("co-email-pag"); el?.scrollIntoView({ block: "center", behavior: "smooth" }); (el as HTMLInputElement | null)?.focus(); }, 50);
      return;
    }
    if (payBusy && !deNovo) return;
    setFormError("");
    setPayFalhou(false);
    setPayBusy(true);
    setPayVez((n) => n + 1);
    rememberCustomer();
    try {
      const foi = await iniciarPagamentoOnline(
        {
          name: name.trim(),
          phone: phone.trim(),
          email: emailCfg.on || emailOnlineObr ? email.trim() : "",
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
        (p) => abrirPagamentoDentro({ ...p, aoWhatsapp: sendToPanel }),
        panelOrder(),
      );
      // Mercado Pago: o pagamento abriu por cima da loja. Na InfinitePay a página dela ainda está carregando: o aviso fica
      // até a troca de página (supervisor 29/12); se o cliente voltar pelo botão do celular, o pageshow tira
      if (foi === "dentro") setPayBusy(false);
    } catch (e: any) {
      if (e instanceof PagamentoParado) return; // o cliente tocou em "Tentar de novo" ou "Cancelar": quem cuida é o botão
      setPayBusy(false);
      setPayFalhou(true); // só agora aparece a saída pelo WhatsApp (Fernando 28/12: no pagamento online, conversa só depois de pagar)
      setFormError(String(e?.message ?? "Não foi possível abrir o pagamento. Envie o pedido pelo WhatsApp."));
    }
  };
  const payButton = (extraClass = "") => (
    <div className={`flex flex-col items-stretch gap-1.5 ${extraClass}`}>
      {empresaFora && (
        <p className="flex items-start justify-center gap-1.5 px-1 text-center text-[12.5px] leading-snug text-neutral-600" data-aviso-pagina-empresa>
          <Lock size={14} className="mt-[1px] shrink-0 text-[#128c4b]" aria-hidden />
          <span>Você vai pagar na página segura {empresaFora[0]} <b className="font-semibold text-neutral-800">{empresaFora[1]}</b> e depois volta para cá.</span>
        </p>
      )}
      <button
        type="button"
        onClick={() => void startOnlinePayment()}
        disabled={payBusy}
        className="flex min-h-[54px] w-full items-center justify-center gap-2 rounded-full bg-[#00a651] font-display text-base font-extrabold uppercase text-white"
      >
        {payBusy ? <Loader2 size={19} className="animate-spin" aria-hidden /> : payment === "pix" ? <QrCode size={19} aria-hidden /> : <CreditCard size={19} aria-hidden />}
        {payBusy ? (payment === "pix" ? "Gerando o Pix…" : "Abrindo pagamento…") : payment === "pix" ? "Pagar com Pix" : "Pagar no cartão"}
      </button>
      {orderWhatsappUrl && payFalhou && (
        <a href={orderWhatsappUrl} {...whatsappLinkProps()} onClick={handleOrderLinkClick} data-whatsapp-falha className="py-1 text-center text-[13px] font-semibold text-[#128c4b] underline underline-offset-2">
          Enviar o pedido pelo WhatsApp
        </a>
      )}
      {/* Fernando 28/12 15h34: o Pagar continua o principal; embaixo, um botão menor para quem prefere fechar com a loja.
          Vai como pedido comum de WhatsApp (sem pagamento aberto, não aparece como pago); a loja manda a cobrança por lá. */}
      {orderWhatsappUrl && !payFalhou && empresasRespondeu && empresas?.zap !== false && (
        <a href={orderWhatsappUrl} {...whatsappLinkProps()} onClick={(e) => { handleOrderLinkClick(e); if (!e.defaultPrevented) avisarFinalizarWhatsapp(); }} data-finalizar-whatsapp aria-disabled={payBusy || undefined} className={`mt-0.5 flex min-h-[44px] w-full items-center justify-center gap-2 rounded-full border-2 border-[#1fa855] bg-white text-[14px] font-bold text-[#128c4b] ${payBusy ? "pointer-events-none opacity-50" : ""}`}>
          <MessageCircle size={17} aria-hidden />
          Prefiro finalizar pelo WhatsApp
        </a>
      )}
    </div>
  );
  const sendOrderLink = (extraClass = "") =>
    orderWhatsappUrl && payOnline ? payButton(extraClass) : cashDirect ? cashButton(extraClass) : orderWhatsappUrl ? (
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
      ? sentDirect ? "Pedido recebido" : "Pedido pronto"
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
          : option.key === "dinheiro"
            ? cashAccepted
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
                não soma com o desconto {settings.paymentMethods.pix ? "do Pix e do dinheiro" : "do dinheiro"}, que já te dá mais desconto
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
            placeholder="Digite o cupom"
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
          Esse cupom não soma com o desconto {settings.paymentMethods.pix ? "do Pix e do dinheiro" : "do dinheiro"}.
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

  // Cupom já no carrinho: uma linha discreta que abre o campo. Mesmo cupom e mesma conta do pagamento.
  const couponInCart = (settings as Settings & { couponInCart?: boolean }).couponInCart === true;
  const applyTyped = () => {
    const code = couponInput.trim();
    if (code) applyCoupon.mutate(code, { onSuccess: (d) => d.valid && couponPop() });
  };
  const cartCouponNote = !appliedCoupon
    ? couponMessage?.kind === "erro" ? couponMessage.text : ""
    : couponMinMissing > 0
      ? `Faltam ${brl(couponMinMissing)} em produtos para usar este cupom.`
      : couponLoses
        ? "Não soma com o desconto que você já tem, que é maior."
        : !couponHasItems
          ? "Não vale para os produtos deste pedido."
          : "";
  const cartCoupon = couponInCart && (
    <div className="mb-2 text-[13px]">
      {appliedCoupon ? (
        <div className="flex min-h-9 items-center justify-between gap-3 font-semibold text-[#128c4b]">
          <span className="flex min-w-0 items-center gap-1.5">
            <TicketPercent size={16} className="shrink-0" aria-hidden />
            <span className="truncate">Cupom {appliedCoupon.code}</span>
            <button type="button" onClick={removeCoupon} aria-label={`Remover cupom ${appliedCoupon.code}`} className="min-h-9 px-1.5 font-medium text-[var(--dim)] underline underline-offset-2">
              tirar
            </button>
          </span>
          {discountCents > 0 && <span className="shrink-0">-{brl(discountCents)}</span>}
        </div>
      ) : cartCouponOpen ? (
        <div className="flex gap-2">
          <input
            id="coupon-pedido"
            aria-label="Código do cupom"
            autoFocus
            value={couponInput}
            onChange={(e) => setCouponInput(e.target.value.toUpperCase())}
            onKeyDown={(e) => { if (e.key === "Enter") { e.preventDefault(); applyTyped(); } }}
            placeholder="Digite o cupom"
            autoCapitalize="characters"
            autoComplete="off"
            className="min-h-11 min-w-0 flex-1 rounded-xl border border-[var(--border)] px-3 text-base font-bold uppercase outline-none placeholder:font-normal placeholder:normal-case focus:border-black"
          />
          <button type="button" disabled={!couponInput.trim() || applyCoupon.isPending} onClick={applyTyped} className="min-h-11 shrink-0 rounded-xl bg-black px-4 font-bold text-white disabled:opacity-50">
            {applyCoupon.isPending ? "Conferindo…" : "Aplicar"}
          </button>
        </div>
      ) : (
        <button type="button" onClick={() => setCartCouponOpen(true)} className="flex min-h-9 items-center gap-1.5 font-semibold">
          <TicketPercent size={16} className="text-[var(--accent)]" aria-hidden />
          <span className="underline underline-offset-4">Tem cupom?</span>
        </button>
      )}
      {cartCouponNote && <p role="alert" className="mt-1 text-[12.5px] font-semibold text-[var(--accent)]">{cartCouponNote}</p>}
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
        ? quoteShipping(settings, neighborhood, distanceKm, hasCashDiscount(method) ? cashPayableCents : cardPayableCents)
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
    const pix = price - avistaDiscountFor(price, settings);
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
              {pix < price && <span className="text-[11px] font-bold text-[#128c4b]">{settings.paymentMethods.pix ? "no Pix" : "em dinheiro"}</span>}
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
          <span className="mb-0.5 flex items-center gap-2 text-base font-bold" data-como-recebe>
            {delivery === "entrega" ? <Truck size={18} className="shrink-0" aria-hidden /> : <Store size={18} className="shrink-0" aria-hidden />}
            {delivery === "entrega" ? "Entrega no seu endereço" : "Retirada na loja"}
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
            <>
              Você busca em {(settings as Settings & { pickupAddress?: string }).pickupAddress || "Candeias, Jaboatão dos Guararapes/PE"}
              <span className="block text-xs font-semibold text-[var(--dim)]">
                Sem custo{settings.openingHours.trim() ? ` · ${settings.openingHours.trim()}` : ""}
              </span>
            </>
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

  // Logo acima do botão de enviar ou pagar: a última coisa que ele lê é onde vai receber.
  const ondeRecebe = (
    <p className="mb-2 flex items-start gap-1.5 text-[13px] leading-snug" data-onde-recebe>
      {delivery === "entrega" ? <Truck size={15} className="mt-0.5 shrink-0" aria-hidden /> : <Store size={15} className="mt-0.5 shrink-0" aria-hidden />}
      <span className="min-w-0">
        {delivery === "entrega" ? (
          <><strong>Entrega</strong> em {street.trim()}, {addressNumber.trim()}, {neighborhood.trim()}</>
        ) : (
          <><strong>Retirada na loja</strong>, você vem buscar</>
        )}
      </span>
    </p>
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
                            {brl(pixFinalCents)} {settings.paymentMethods.pix ? "no Pix" : "em dinheiro"}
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
        {/* Fernando 29/12: depois de tocar em pagar, a tela parecia travada. Aviso por cima de tudo na hora do toque, que também
            impede tocar de novo ou sair sem querer enquanto o pagamento abre */}
        {payBusy && createPortal(
        <div role="status" aria-live="polite" data-abrindo-pagamento style={{ zIndex: 2147483000 }} className="fixed inset-0 flex items-center justify-center bg-black/45 px-6">
        <div className="flex w-full max-w-[320px] flex-col items-center gap-3 rounded-2xl bg-white px-6 py-7 text-center shadow-xl">
          <Loader2 size={40} className="animate-spin text-[#00a651]" aria-hidden />
          <p className="font-display text-[17px] font-extrabold text-neutral-900">{payment === "pix" ? "Gerando seu Pix…" : "Abrindo o pagamento…"}</p>
          {payDemorando ? (
            <>
              <p className="text-[13.5px] leading-snug text-neutral-600">Está demorando mais que o normal. Se tocar em tentar de novo, não sai pedido repetido.</p>
              <button type="button" data-pagar-de-novo onClick={() => { pararPagamento(); setPayDemorando(false); void startOnlinePayment(true); }} className="mt-1 min-h-12 w-full rounded-full bg-[#00a651] font-display text-[15px] font-extrabold uppercase text-white">Tentar de novo</button>
              <button type="button" onClick={() => { pararPagamento(); setPayBusy(false); setPayFalhou(true); setFormError("O pagamento não abriu. Tente de novo ou envie o pedido pelo WhatsApp."); }} className="min-h-11 w-full rounded-full border-2 border-neutral-300 text-[14px] font-bold text-neutral-700">Cancelar</button>
            </>
          ) : (
            <p className="text-[13.5px] leading-snug text-neutral-600">Leva só alguns segundos. Não feche nem saia desta tela.</p>
          )}
        </div>
        </div>,
          document.body,
        )}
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
                                  ? lessPercent(baseCents, couponPctOf(product, appliedCoupon.discountValue, appliedCoupon.pcts))
                                  : baseCents;
                              const plainCents = effectivePrice(product, line.flavor) * line.qty;
                              const linePixCents = couponBlocksPix ? lineCents : lineCents - avistaDiscountFor(lineCents, settings);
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
                                      <span className="ml-0.5 font-sans text-[10px] font-bold">{settings.paymentMethods.pix ? "Pix" : "dinheiro"}</span>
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
              <fieldset id="co-receber">
                <legend className="text-base font-bold">Como você quer receber?</legend>
                <div
                  className={`mt-2 grid gap-2 ${podeEscolher ? "grid-cols-2" : "grid-cols-1"}`}
                >
                  {([["entrega", "Entrega", "Receba em casa", Truck, settings.deliveryEnabled], ["retirada", "Retirada", "Pegue na loja", Store, settings.pickupEnabled]] as const).map(([key, label, hint, Icon, on]) => {
                    if (!on) return null;
                    const sel = receber === key;
                    return (
                      <button
                        key={key}
                        type="button"
                        onClick={() => escolherReceber(key)}
                        aria-pressed={sel}
                        className={`flex min-h-[92px] flex-col items-center justify-center gap-1 rounded-2xl border-2 px-3 py-3 font-bold ${
                          sel ? "border-black bg-black text-white" : formError && receber === null ? "border-[var(--accent)] bg-white" : "border-[var(--border)] bg-white"
                        }`}
                      >
                        <span
                          aria-hidden
                          className={`flex h-5 w-5 shrink-0 items-center justify-center rounded-full border-2 ${sel ? "border-white" : "border-[var(--dim)]"}`}
                        >
                          {sel && <span className="h-2.5 w-2.5 rounded-full bg-white" />}
                        </span>
                        <span className="flex items-center gap-2">
                          <Icon size={19} aria-hidden /> {label}
                        </span>
                        <span className={`text-xs font-medium ${sel ? "text-white/70" : "text-[var(--dim)]"}`}>{hint}</span>
                        {podeEscolher && sempreEscolhe && returning?.delivery === key && (
                          <span className={`text-[11px] font-bold ${sel ? "text-white" : "text-[#128c4b]"}`}>Sua última escolha</span>
                        )}
                      </button>
                    );
                  })}
                </div>
              </fieldset>
              {receber === "entrega" && (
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

              {receber === "retirada" && (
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

              {emailOnlineObr && (emailNoPagamento || !isValidEmail(email)) && (
                <div>
                  <label htmlFor="co-email-pag" className="text-base font-bold">Seu e-mail</label>
                  <input
                    id="co-email-pag"
                    name="email"
                    type="email"
                    inputMode="email"
                    autoComplete="email"
                    autoCapitalize="none"
                    spellCheck={false}
                    value={email}
                    onFocus={() => setEmailNoPagamento(true)}
                    onChange={(e) => { setEmailNoPagamento(true); setEmail(e.target.value.replace(/\s/g, "")); }}
                    placeholder="Ex.: maria@gmail.com"
                    className="mt-1.5 min-h-[52px] w-full rounded-2xl border-2 border-[var(--border)] px-4 py-3 text-base outline-none focus:border-black"
                  />
                  <p className="mt-1 text-xs text-[var(--dim)]">Para pagar pelo site: é por ele que chega a confirmação do pagamento.</p>
                </div>
              )}

              {couponField("pagamento")}

              <div className="lg:hidden">{summary}</div>

              {clube && noClube && pontosPedido > 0 && <RendePontos r={clube} pontos={pontosPedido} retirada={delivery === "retirada"} />}

              <div className="-mb-3">{ondeRecebe}</div>
              {orderWhatsappUrl && payOnline ? payButton() : cashDirect ? cashButton("", "co-send-whatsapp") : orderWhatsappUrl ? (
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
              {orderWhatsappUrl && !cashDirect && (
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

          {step === "pronto" && result && sentDirect && (
            // Pedido em dinheiro que já está no painel (26/12): nada mais a fazer; o WhatsApp fica só para quem quiser falar.
            <div className="py-2 text-center" id="co-recebido">
              <span className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-[#00a651] text-white">
                <Check size={32} aria-hidden />
              </span>
              <p className="mt-3 font-display text-2xl font-black uppercase">Pedido recebido!</p>
              <p className="mx-auto mt-1.5 max-w-sm text-[15px] text-[#555]">
                {result.shippingStatus === "to-confirm"
                  ? "A loja já recebeu seu pedido e vai te chamar no WhatsApp para combinar o frete."
                  : delivery === "retirada"
                    ? "A loja já recebeu seu pedido e vai te chamar no WhatsApp quando estiver pronto para retirar."
                    : "A loja já recebeu seu pedido e vai te chamar no WhatsApp para combinar a entrega."}
              </p>
              <dl className="mt-5 flex flex-col gap-2.5 rounded-2xl border-2 border-[var(--border)] p-4 text-left text-[15px]">
                {(
                  [
                    ["Pedido", `#${result.orderId}`],
                    [delivery === "retirada" ? "Retirada" : "Entrega", delivery === "retirada" ? "Na loja" : [street.trim(), addressNumber.trim()].filter(Boolean).join(", ")],
                    ["Pagamento", inputToCents(changeFor) ? `Dinheiro, troco para ${brl(inputToCents(changeFor) ?? 0)}` : "Dinheiro, sem troco"],
                    ...(result.shippingStatus === "to-confirm" ? [["Frete", "A combinar"]] : []),
                    [result.shippingStatus === "to-confirm" ? "Produtos" : "Total", brl(result.totalCents)],
                  ] as [string, string][]
                ).map(([label, value], i, all) => (
                  <div key={label} className={`flex items-baseline justify-between gap-4 ${i === all.length - 1 ? "border-t border-[var(--border)] pt-2.5" : ""}`}>
                    <dt className="shrink-0 text-[var(--dim)]">{label}</dt>
                    <dd className={`text-right font-bold ${i === all.length - 1 ? "font-display text-xl font-black" : ""}`}>{value}</dd>
                  </div>
                ))}
              </dl>
              <button
                type="button"
                onClick={onClose}
                className="mt-5 min-h-[54px] w-full rounded-full bg-black font-display text-base font-extrabold uppercase text-white"
              >
                Continuar comprando
              </button>
              {result.url && (
                <a
                  href={result.url}
                  {...whatsappLinkProps()}
                  className="mt-3 flex min-h-12 w-full items-center justify-center gap-2 rounded-full border-2 border-[#128c4b] font-display text-sm font-extrabold uppercase text-[#128c4b]"
                >
                  <MessageCircle size={18} aria-hidden /> Falar com a loja no WhatsApp
                </a>
              )}
              <div className="mt-4 rounded-xl bg-[#f2faf5] px-3 py-2">
                <p className="text-[13px] font-bold text-[#128c4b]">Gostou? Mande a lista pra um amigo</p>
                <ShareListLine items={sentItems} settings={settings} label="Enviar pra um amigo" />
              </div>
            </div>
          )}
          {step === "pronto" && result && !sentDirect && (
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
            {cartCoupon}
            {!couponInCart && appliedCoupon && discountCents > 0 && (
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
                  <span className="block text-[13px] font-bold text-[#128c4b]">{settings.paymentMethods.pix ? "À vista no Pix ou dinheiro" : "À vista em dinheiro"}</span>
                  <span className="block text-[11.5px] text-[#128c4b]">Você economiza <CountUpBrl cents={pixSavesCents} /></span>
                </span>
                <span className="font-display text-[20px] font-black text-[#128c4b]">{brl(pixFinalCents)}</span>
              </div>
            )}
            {clube && clube.carrinho !== false && pontosCarrinho > 0 && <RendeCarrinho r={clube} pontos={pontosCarrinho} />}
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
            {ondeRecebe}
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
                {step === "pagamento" && <div>{ondeRecebe}{sendOrderLink()}</div>}
              </>
            )}
            {trustBlock}
          </aside>
        )}
        </div>
    </SheetShell>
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
