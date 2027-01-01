import { janelaDaConfig } from "./janela";
import { abrirCupomReservado, codigosDoAparelho } from "./selo";
import { definirRegrasClube } from "./clube";
import { definirAvise } from "./aviseme";
import { temaDeHoje } from "../temas";
import { reservaPropria, servidorPagamento } from "./pagamento-online";
import { cartMath, cashDiscountOf, couponOffFor, effectivePrice, hasCashDiscount, haversineKm, quoteShipping, setQtyDiscountConfig, skuCovered, type CupomConta } from "../contas";
// "Servidor" do Muse rodando dentro do próprio site: lê dados.json e
// descricoes.json (publicados junto do site) e refaz no navegador as
// contas que o servidor fazia (cupom, Pix, frete por faixas, pedido).
// Nada é gravado fora do aparelho do cliente: o pedido vai inteiro
// pela mensagem do WhatsApp, como no Muse.

type Raw = any;

const WA_TARGET_NOTE = "same-tab";
void WA_TARGET_NOTE;

// Estoque ao vivo (22/12): quando o painel da loja é o dono do estoque, o servidor responde o estoque
// do momento e ele vale por cima do dados.json (que só muda quando o painel publica). Se o servidor
// demorar mais de 1,5 s, falhar ou não for o dono, fica o estoque do dados.json, como sempre foi.
function estoqueAoVivo(prazo = 1500, cache: RequestCache = "default"): Promise<Raw | null> {
  try {
    const base = document.querySelector('meta[name="painel-servidor"]')?.getAttribute("content")?.trim();
    if (!base || typeof fetch !== "function") return Promise.resolve(null);
    const ctl = typeof AbortController === "function" ? new AbortController() : null;
    const t = setTimeout(() => ctl?.abort(), prazo);
    return fetch(base.replace(/\/+$/, "") + "/api/estoque", { signal: ctl?.signal, cache, mode: "cors", credentials: "omit" })
      .then((r) => (r.ok ? r.json() : null))
      .catch(() => null)
      .finally(() => clearTimeout(t));
  } catch {
    return Promise.resolve(null);
  }
}
// O estoque ao vivo já desconta o que o próprio cliente reservou num pagamento online ainda aberto. Soma de volta,
// senão quem volta da página de pagamento sem pagar vê "Acabou" por causa do próprio pedido (25/12).
function semReservaPropria(vivo: Raw): Raw {
  const minha = reservaPropria();
  if (!minha.size || !vivo?.p) return vivo;
  const p: Raw = {};
  for (const k of Object.keys(vivo.p)) p[k] = { ...vivo.p[k], ...(vivo.p[k]?.v ? { v: { ...vivo.p[k].v } } : {}) };
  for (const [chave, qtd] of minha) {
    const i = chave.indexOf("|"), id = chave.slice(0, i), sabor = chave.slice(i + 1), x = p[id];
    if (!x) continue;
    if (sabor && x.v && typeof x.v[sabor] === "number") x.v[sabor] += qtd;
    else if (!sabor && typeof x.st === "number") x.st += qtd;
  }
  return { ...vivo, p };
}
function aplicarEstoqueAoVivo(d: Raw, vivo0: Raw): Raw {
  if (!vivo0 || vivo0.ativo !== true || !vivo0.p || !Array.isArray(d?.produtos)) return d;
  const vivo = semReservaPropria(vivo0);
  for (const p of d.produtos) {
    const x = vivo.p[p.id];
    if (!x) continue;
    if (Array.isArray(p.v) && x.v) {
      for (const v of p.v) if (typeof x.v[v.l] === "number") v.st = x.v[v.l];
      // 23/12: com sabores, o total do produto é a soma deles (o selo "Últimas N unidades" do cartão usa p.st)
      if (p.v.length && p.v.every((v: Raw) => typeof v.st === "number")) p.st = p.v.reduce((s: number, v: Raw) => s + v.st, 0);
    } else if (typeof x.st === "number") p.st = x.st;
  }
  return d;
}

// Estoque de agora, para conferir o pedido antes do envio (24/12). null = o painel não respondeu ou não cuida do estoque:
// aí o pedido segue como sempre. Item ausente ou sem controle de estoque também não trava nada.
export async function estoqueDeAgora(): Promise<((id: number, sabor: string) => number | null) | null> {
  const vivo0 = await estoqueAoVivo(4000, "no-store");
  if (!vivo0 || vivo0.ativo !== true || !vivo0.p) return null;
  const vivo = semReservaPropria(vivo0);
  return (id, sabor) => {
    const x = vivo.p[id], n = sabor ? x?.v?.[sabor] : x?.v ? null : x?.st;
    return typeof n === "number" ? n : null;
  };
}

let dataPromise: Promise<Raw> | null = null;
function loadData(): Promise<Raw> {
  if (!dataPromise) {
    // O index.html já pediu o catálogo enquanto o app.js baixava (28/12); se falhou lá ou é uma nova tentativa, pede aqui.
    const w = globalThis as any, cedo: Promise<Raw | null> | undefined = w.__dados;
    w.__dados = undefined;
    dataPromise = Promise.all([
      Promise.resolve(cedo).then((d) => d || fetch("dados.json", { cache: "no-cache" }).then((r) => {
        if (!r.ok) throw new Error("Não foi possível carregar o catálogo.");
        return r.json();
      })),
      estoqueAoVivo(),
    ])
      .then(([d, vivo]) => {
        definirRegrasClube(vivo?.clube);
        definirAvise(vivo?.avise);
        // o que os clientes mais compram juntos (27/12), junto do estoque; sem resposta, vale a regra por categoria
        if (d?.config && vivo?.juntos) d.config.juntosDasVendas = vivo.juntos;
        return aplicarEstoqueAoVivo(d, vivo);
      })
      .then(async (d) => {
        for (const codigo of codigosDoAparelho()) await abrirCupomReservado(d.config?.cupons, codigo);
        return d;
      })
      .catch((e) => {
        dataPromise = null;
        throw e;
      });
  }
  return dataPromise;
}
let descPromise: Promise<Record<string, string>> | null = null;
function loadDescriptions(): Promise<Record<string, string>> {
  if (!descPromise) {
    descPromise = fetch("descricoes.json")
      .then((r) => (r.ok ? r.json() : {}))
      .catch(() => {
        descPromise = null;
        return {};
      });
  }
  return descPromise;
}

const brl = (cents: number) =>
  (cents / 100).toLocaleString("pt-BR", { style: "currency", currency: "BRL" });

function toProduct(p: Raw) {
  return {
    id: p.id,
    sku: p.sku ?? "",
    name: p.n,
    brand: p.b ?? "",
    category: p.c,
    flavor: p.fl ?? "",
    priceCents: p.pr,
    promoPriceCents: p.pp ?? null,
    bestSeller: !!p.mv,
    onOffer: p.pr > 0 && p.pp != null && (p.pr - p.pp) / p.pr > 0.15,
    newLaunch: !!p.la,
    imageUrl: p.img ?? null,
    galleryUrls: Array.isArray(p.g) ? p.g : [],
    hasDescription: !!p.d,
    stock: p.st ?? null,
    variants: (p.v ?? []).map((v: Raw) => ({
      label: v.l,
      sku: v.sku ?? "",
      stock: v.st ?? null,
      priceCents: v.pr ?? null,
      promoPriceCents: v.pp ?? null,
      imageUrl: v.img ?? null,
    })),
    weightGrams: null,
    needsCategory: !!p.pc,
    olistCategory: "",
    source: "olist" as const,
    active: p.at !== false,
    reviewCount: 0,
    reviewAverage: null as number | null,
  };
}

// Marcas principais enquanto config.marcas não existe (mesma lista do painel, MARCAS_PADRAO no real.js). Marca sem produto não aparece.
const MARCAS_PADRAO: Raw[] = [
  ["Byopure", "byopure", "#ffffff"],
  ["Under Labz", "under-labz", "#111111"],
  ["Max Titanium", "max-titanium", "#ffffff"],
  ["Atlhetica", "atlhetica", "#111111"],
  ["Vindix", "vindix", "#1b1717"],
  ["Nutrata", "nutrata", "#ffffff"],
  ["Dynamo Labz", "dynamo-labz", "#000000"],
  ["Adaptogen", "adaptogen", "#ffffff"],
  ["GNC", "gnc", "#161616"],
  ["Now Foods", "now-foods", "#ffffff"],
].map(([marca, arq, fundo]) => ({ marca, logo: `banners/marca-${arq}.webp`, fundo }));

/** Onde a loja aceita dinheiro (Fernando, 26/12; painel: Configurar > Pagamento). Sem a escolha gravada: retirada sempre;
 *  entrega só enquanto não há pagamento pelo site. A mesma regra está no servidor (dinheiroOnde, em preco.ts). */
function dinheiroOnde(pag: Raw): { entrega: boolean; retirada: boolean } {
  const m = pag.metodosAceitos ?? {};
  return { entrega: !!m.dinheiro && (pag.dinheiroEntrega ?? (!servidorPagamento() || !(m.pix || m.cartao))), retirada: !!m.dinheiro && pag.dinheiroRetirada !== false };
}

function toSettings(c: Raw) {
  const loja = c.loja ?? {};
  const frete = c.frete ?? {};
  const pag = c.pagamento ?? {};
  const cur = c.curadoriaObjetivos ?? {};
  const empty = () => ({ "massa-muscular": [], emagrecimento: [], energia: [], "qualidade-de-vida": [] });
  const categoryImages: Record<string, string> = {};
  for (const m of c.categorias ?? []) if (m.fotoBolinhaTopo) categoryImages[m.chave] = m.fotoBolinhaTopo;
  return {
    // Desconto progressivo por quantidade (prévia 18/12/2026).
    qtyDiscount: c.descontoQuantidade ?? null,
    // Compre junto na página do produto (27/12/2026): sem a chave = ligado, com os textos padrão e a regra por categoria.
    buyTogether: { ...c.compreJunto, juntos: c.juntosDasVendas },
    // Busca por necessidade (28/12/2026): "insônia", "dor nas juntas". Sem a chave = ligada.
    searchNeeds: c.busca?.necessidades !== false,
    // Botão flutuante do WhatsApp (28/12/2026). Sem a chave = escondido (Fernando, 28/12). Os outros links de WhatsApp não dependem dele.
    whatsappButton: c.botaoWhatsapp?.visivel === true,
    // Janela de desconto por objetivo (28/12/2026). Sem a chave = desligada.
    discountWindow: janelaDaConfig(c, hojeRecife()),
    // E-mail no checkout e aviso "Seu carrinho está te esperando" (21/12/2026).
    checkoutEmail: c.checkoutEmail ?? null,
    // CPF opcional (23/12/2026): sem a chave = desligado.
    checkoutCpf: c.checkoutCpf ?? null,
    // Desconto do cupom em cada item do resumo (painel: Configurar > Pedidos; sem a chave = ligado).
    couponPerItem: c.pagamento?.descontoPorItem !== false,
    // Conferir o estoque antes do envio (painel: Configurar > Pedido e checkout; sem a chave = ligado).
    stockCheck: c.pagamento?.conferirEstoque !== false,
    // Pedido em dinheiro vai direto ao painel, sem passar pelo WhatsApp (painel: Configurar > Pedido e checkout; sem a chave = ligado).
    cashDirect: c.pagamento?.dinheiroDireto !== false,
    cartReminder: c.carrinhoEspera ?? null,
    // Rodapé (config.rodape) e campo de cupom no carrinho (config.pagamento.cupomNoCarrinho): sem a chave = ligados (aprovado em 28/12).
    footer: c.rodape ?? {},
    couponInCart: c.pagamento?.cupomNoCarrinho !== false,
    whatsappNumber: loja.whatsappNumero ?? "",
    asaasPaymentLink: loja.asaasLinkPagamento ?? "",
    publicStoreUrl: loja.urlPublicaLoja ?? "",
    freeShippingThresholdCents: frete.freteGratisAPartirDeCentavos ?? 10000,
    freeShippingAreas: frete.bairrosFreteGratisTexto ?? "",
    openingHours: loja.horarioFuncionamento ?? "",
    // Endereço da retirada (auditoria 17/12/2026): config.loja.enderecoRetirada, senão a rua do CEP da loja.
    pickupAddress: loja.enderecoRetirada || "Rua Antônio Ferreira Campos, Candeias, Jaboatão dos Guararapes/PE, CEP 54430-050",
    bannerText: loja.avisoTopo ?? "",
    storeName: loja.nome ?? "", // h1 escondido da página inicial (auditoria 21/12)
    paymentMethods: {
      pix: !!pag.metodosAceitos?.pix,
      cartao: !!pag.metodosAceitos?.cartao,
      dinheiro: !!pag.metodosAceitos?.dinheiro,
      // "Pagar online" (Asaas) ainda não existe: sem link de
      // pagamento configurado, a opção fica escondida pra não
      // levar o cliente a um beco sem saída.
      online: !!pag.metodosAceitos?.online && !!(loja.asaasLinkPagamento ?? "").trim(),
    },
    cashOn: dinheiroOnde(pag),
    deliveryEnabled: loja.entregaAtiva !== false,
    pickupEnabled: loja.retiradaAtiva !== false,
    // Entrega ou retirada sem nada marcado (Fernando, 30/12). Painel: Entrega e retirada. Sem a chave = o cliente sempre escolhe.
    alwaysChooseDelivery: loja.escolherEntrega !== false,
    hiddenCategories: c.categoriasOcultas ?? [],
    categoryOrder: c.ordemCategoriasPrincipais ?? [],
    goalCuration: {
      hiddenGoals: cur.objetivosOcultos ?? [],
      includes: { ...empty(), ...(cur.incluirManual ?? {}) },
      excludes: { ...empty(), ...(cur.excluirManual ?? {}) },
    },
    campaignBanners: (c.bannersCampanha?.banners ?? []).map((b: Raw) => ({
      id: b.id,
      visible: !!b.visible,
      title: b.title ?? "",
      subtitle: b.subtitle ?? "",
      buttonText: b.buttonText ?? "",
      destinationType: b.destinationType,
      destinationValue: String(b.destinationValue ?? ""),
      imageArt: b.imageArt ?? "nenhuma",
      showText: !!b.showText,
      // Imagem escolhida no painel (vazio = arte fixa do imageArt) e sabor que o banner já abre escolhido.
      artDesktop: b.arteDesktop ? String(b.arteDesktop) : "",
      artMobile: b.arteMobile ? String(b.arteMobile) : "",
      destinationFlavor: b.destinationType === "produto" ? String(b.destinationFlavor ?? "") : "",
    })),
    // Banners grandes no meio do "Continue explorando", um embaixo do outro (sem a chave = o Whey 2W de sempre).
    midBanners: (c.bannersMeio ?? [
      { id: "meio-whey-2w", visible: true, title: "Conheça o Whey 2W da Byopure: fórmula clínica com enzima lactase, 12 sabores", destinationType: "produto", destinationValue: "7", arteDesktop: "c/380.webp" },
    ]).map((b: Raw) => ({
      id: String(b.id),
      visible: b.visible !== false,
      title: b.title ?? "",
      subtitle: "",
      buttonText: "",
      destinationType: b.destinationType,
      destinationValue: String(b.destinationValue ?? ""),
      imageArt: "arte-pronta",
      showText: false,
      artDesktop: String(b.arteDesktop ?? ""),
      artMobile: b.arteMobile && b.arteMobile !== b.arteDesktop ? String(b.arteMobile) : "",
      destinationFlavor: b.destinationType === "produto" ? String(b.destinationFlavor ?? "") : "",
    })),
    // Marcas (24/12/2026): carrossel da página inicial e lista do menu (painel: Loja > Marcas).
    brands: {
      carousel: c.marcas?.carrossel !== false,
      menu: c.marcas?.menu !== false,
      speed: Math.min(120, Math.max(10, Number(c.marcas?.velocidadePxPorSegundo) || 45)),
      title: String(c.marcas?.titulo ?? "").trim() || "Compre por marca",
      hidden: (c.marcas?.esconder ?? ["Genérica"]).map(String) as string[],
      items: (c.marcas?.itens ?? MARCAS_PADRAO).map((m: Raw) => ({
        name: String(m.marca ?? ""),
        visible: m.visivel !== false,
        logo: String(m.logo ?? ""),
        background: /^#[0-9a-f]{6}$/i.test(m.fundo ?? "") ? String(m.fundo) : "#ffffff",
      })),
    },
    // Tema de data (Carnaval...), null = nenhum hoje.
    theme: temaDeHoje(c.temas),
    campaignRotationSeconds: c.bannersCampanha?.rotacaoSegundos ?? 5,
    benefits: {
      visible: c.faixaBeneficios?.visivel !== false,
      shippingText: c.faixaBeneficios?.textoEntrega ?? "",
      paymentText: c.faixaBeneficios?.textoPagamento ?? "",
      pickupText: c.faixaBeneficios?.textoRetirada ?? "",
    },
    marquee: {
      visible: c.letreiroTopo?.visivel !== false,
      messages: c.letreiroTopo?.mensagens ?? [],
      speed: c.letreiroTopo?.velocidadePxPorSegundo ?? 55,
    },
    partnerBanners: (c.bannersParceria ?? []).map((b: Raw) => ({
      id: b.id,
      visible: b.visivel !== false,
      eyebrow: b.eyebrow ?? "",
      title: b.titulo ?? "",
      buttonText: b.botao ?? "",
      whatsappMessage: b.mensagemWhatsapp ?? "",
    })),
    appearance: {
      buttonColor: c.aparencia?.corBotaoComprar ?? "#00a651",
      accentColor: c.aparencia?.corDestaque ?? "#d90429",
      headerBg: c.aparencia?.corFundoTopo ?? "#000000",
      benefitsBg: c.aparencia?.corFundoBeneficios ?? "#f7f5f2",
      marqueeBg: c.aparencia?.corFundoLetreiro ?? "#ffffff",
    },
    paymentConditions: {
      visible: pag.condicoes?.visivel !== false,
      pixDiscountPercent: pag.condicoes?.descontoPixPercentual ?? 5,
      maxInstallments: pag.condicoes?.parcelasSemJurosMaximas ?? 3,
    },
    shipping: {
      originCep: frete.origemCep ?? "",
      originAddress: frete.origemEndereco ?? "",
      originLat: frete.origemLat ?? null,
      originLng: frete.origemLng ?? null,
      freeAreas: frete.bairrosFreteGratis ?? [],
      bands: (frete.faixasKm ?? []).map((b: Raw) => ({
        id: b.id,
        maxKm: b.ateKm,
        feeCents: b.taxaCentavos ?? null,
        freeAboveCents: b.freteGratisAPartirDeCentavos ?? null,
        etaText: b.prazoTexto ?? "",
        regionText: b.regiaoTexto ?? "",
        visible: b.visivel !== false,
      })),
      integrations: {
        superfrete: { enabled: false, hasToken: false },
        melhorEnvio: { enabled: false, hasToken: false },
      },
    },
    // Páginas de parceiro: cupons ativos com página, já no formato da loja (só o que ela precisa).
    partnerCoupons: (c.cupons ?? [])
      .filter((x: Raw) => x.ativo && x.tipo === "percent" && Array.isArray(x.skus) && x.pagina?.nome && x.pagina?.marca && x.somaComPix !== false && x.min == null && !(x.validade && hojeRecife() > x.validade) && !(x.primeira && deviceHasOrder()))
      .map((x: Raw) => ({ code: String(x.codigo).toUpperCase(), pct: x.valor, skus: x.skus, pcts: x.pcts ?? null, name: x.pagina.nome, title: x.pagina.titulo || "Indicação de", brand: x.pagina.marca, kind: x.pagina.tipo ?? "nutri", photo: x.pagina.foto ?? null })),
    categoryImages,
    categoryImageChoices: {},
  };
}

// ---------------- cupom ----------------
const DEVICE_ORDERS_KEY = "drgiga-pedidos";
function deviceHasOrder(): boolean {
  try {
    const raw = localStorage.getItem(DEVICE_ORDERS_KEY);
    const list = raw ? JSON.parse(raw) : [];
    return Array.isArray(list) && list.length > 0;
  } catch {
    return false;
  }
}
const hojeRecife = () => new Intl.DateTimeFormat("en-CA", { timeZone: "America/Recife" }).format(new Date());
// Confere se o cupom vale (existe, prazo, primeira compra, mínimo) e quanto ele dá sobre os itens que cobre.
async function checkCoupon(rawCode: string, itens: { product: ReturnType<typeof toProduct>; cents: number }[]) {
  const code = rawCode.trim().toUpperCase().replace(/\s+/g, "");
  if (!code) return { valid: false as const, message: "Digite o código do cupom." };
  const d = await loadData();
  await abrirCupomReservado(d.config.cupons, code);
  const c = (d.config.cupons ?? []).find((x: Raw) => String(x.codigo).toUpperCase() === code);
  if (!c || !c.ativo)
    return { valid: false as const, message: "Esse cupom não existe ou não está ativo. Confira o código e tente de novo." };
  if (c.validade && hojeRecife() > c.validade)
    return { valid: false as const, message: "Esse cupom já venceu. Mas seu pedido segue normal, sem desconto." };
  if (c.primeira && deviceHasOrder())
    return {
      valid: false as const,
      message: `O cupom ${c.codigo} é só pra primeira compra e este aparelho já fez pedido na loja. Remove o cupom e fecha o pedido sem desconto.`,
    };
  // Só "percent" e "fixed" têm regra definida (cupom de frete grátis ainda sem regra; igual ao servidor, auditoria 21/12).
  if (c.tipo !== "percent" && c.tipo !== "fixed")
    return { valid: false as const, message: "Esse cupom ainda não vale no site. Fecha o pedido sem ele e fala com a loja no WhatsApp." };
  const coupon = {
    code: String(c.codigo).toUpperCase(),
    discountType: c.tipo as CupomConta["discountType"],
    discountValue: c.valor as number,
    minSubtotalCents: (c.min ?? null) as number | null,
    firstPurchaseOnly: !!c.primeira,
    stacksWithPix: c.somaComPix !== false,
    skus: Array.isArray(c.skus) ? (c.skus as string[]) : null,
    pcts: (c.pcts ?? null) as Record<string, number> | null,
  };
  const covered = itens.filter((i) => skuCovered(i.product, coupon.skus));
  const subtotalCents = covered.reduce((n, i) => n + i.cents, 0);
  if (c.min != null && subtotalCents < c.min && !(Array.isArray(c.skus) && subtotalCents <= 0))
    return {
      valid: false as const,
      belowMin: true,
      message: `Esse cupom vale em compras a partir de ${brl(c.min)}. Faltam ${brl(c.min - subtotalCents)} no seu pedido.`,
    };
  return { valid: true as const, coupon, discountCents: couponOffFor(coupon, covered) };
}

async function fetchJson(url: string, ms: number): Promise<any> {
  const ctl = new AbortController();
  const t = setTimeout(() => ctl.abort(), ms);
  try {
    const r = await fetch(url, { signal: ctl.signal });
    if (!r.ok) throw Object.assign(new Error("http"), { status: r.status });
    return await r.json();
  } finally {
    clearTimeout(t);
  }
}

// ---------------- CEP: base local + API ----------------
// Dentro do Claude o navegador não pode chamar ViaCEP/BrasilAPI (CSP),
// então o site leva junto uma base própria dos CEPs da Região
// Metropolitana do Recife (50000-000 a 54999-999: Recife, Jaboatão,
// Olinda, Paulista, Camaragibe, Cabo, São Lourenço, Abreu e Lima,
// Igarassu), em cep/<2 dígitos><a|b>.json (a = 3º dígito 0-4, b = 5-9).
// Formato: {b:[bairros], m:[cidades], uf, r:{"<6 últimos dígitos>":
// [rua, iBairro, iCidade, lat*1e4?, lng*1e4?]}}. Fonte: OpenCEP +
// coordenadas do banco-ceps (MIT); coordenada duvidosa virou a do bairro.
// Em hospedagem própria (sem CSP) as APIs funcionam sozinhas; para usar
// a API antes da base, ponha config.cep.apiPrimeiro = true no dados.json.
const CEP_BASE_MIN = 50000000;
const CEP_BASE_MAX = 54999999;
const cepFiles: Record<string, Promise<Raw | null>> = {};
function cepFileName(cep: string) {
  return `${cep.slice(0, 2)}${Number(cep[2]) < 5 ? "a" : "b"}`;
}
function loadCepFile(cep: string): Promise<Raw | null> | null {
  if (cep.length < 3 || !/^\d+$/.test(cep)) return null;
  const n = Number(cep.padEnd(8, "0"));
  const hi = Number(cep.padEnd(8, "9"));
  if (hi < CEP_BASE_MIN || n > CEP_BASE_MAX) return null;
  const name = cepFileName(cep);
  return (cepFiles[name] ??= fetch(`cep/${name}.json`)
    .then((r) => (r.ok ? r.json() : r.status === 404 ? { b: [], m: [], r: {} } : Promise.reject(new Error("cep"))))
    .catch(() => {
      delete cepFiles[name];
      return null;
    }));
}
async function localCepLookup(cep: string) {
  const file = loadCepFile(cep);
  if (!file) return { covered: false as const };
  const d = await file;
  if (!d) return { covered: false as const };
  const row = d.r?.[cep.slice(2)];
  if (!row) return { covered: true as const, hit: null };
  const [street, bi, mi, lat, lng] = row;
  return {
    covered: true as const,
    hit: {
      street: street ?? "",
      neighborhood: d.b?.[bi] ?? "",
      city: d.m?.[mi] ?? "",
      state: d.uf ?? "PE",
      lat: typeof lat === "number" ? lat / 1e4 : null,
      lng: typeof lng === "number" ? lng / 1e4 : null,
    },
  };
}

async function lookupCepAddress(cep: string) {
  const empty = { street: "", neighborhood: "", city: "", state: "", lat: null as number | null, lng: null as number | null };
  if (cep.length !== 8) return { status: "notfound" as const, ...empty };
  let apiFirst = false;
  try {
    apiFirst = (await loadData())?.config?.cep?.apiPrimeiro === true;
  } catch {
    /* segue com a base */
  }
  const local = apiFirst ? null : await localCepLookup(cep);
  if (local?.covered && local.hit) return { status: "found" as const, ...local.hit };
  const online = await lookupCepOnline(cep);
  if (online.status === "found") return online;
  if (apiFirst) {
    const l2 = await localCepLookup(cep);
    if (l2.covered && l2.hit) return { status: "found" as const, ...l2.hit };
    if (l2.covered && online.status === "error") return { status: "notfound" as const, ...empty };
  }
  // A base cobre a faixa e não tem esse CEP: "não achei" (e não "erro").
  if (local?.covered && online.status === "error") return { status: "notfound" as const, ...empty };
  return online;
}

async function lookupCepOnline(cep: string) {
  const empty = { street: "", neighborhood: "", city: "", state: "", lat: null as number | null, lng: null as number | null };
  let out: typeof empty | null = null;
  let notFound = false;
  try {
    const j = await fetchJson(`https://viacep.com.br/ws/${cep}/json/`, 6000);
    if (j?.erro) notFound = true;
    else out = { street: j.logradouro ?? "", neighborhood: j.bairro ?? "", city: j.localidade ?? "", state: j.uf ?? "", lat: null, lng: null };
  } catch {
    /* tenta a BrasilAPI */
  }
  try {
    const j = await fetchJson(`https://brasilapi.com.br/api/cep/v2/${cep}`, 6000);
    const lat = Number(j?.location?.coordinates?.latitude);
    const lng = Number(j?.location?.coordinates?.longitude);
    if (!out) out = { street: j.street ?? "", neighborhood: j.neighborhood ?? "", city: j.city ?? "", state: j.state ?? "", lat: null, lng: null };
    if (Number.isFinite(lat) && Number.isFinite(lng) && lat !== 0) {
      out.lat = lat;
      out.lng = lng;
    }
    notFound = false;
  } catch (e: any) {
    if (e?.status === 404 && !out) notFound = true;
  }
  if (out) return { status: "found" as const, ...out };
  return { status: notFound ? ("notfound" as const) : ("error" as const), ...empty };
}

// Abre um link fora do iframe da página (mesma aba), como o
// target="_top" dos links de WhatsApp do Muse.
export function openTop(url: string) {
  try {
    (window.top ?? window).location.href = url;
  } catch {
    window.location.href = url;
  }
}

const actions: Record<string, (args: any) => Promise<any>> = {
  // "Monte seu combo": combos.json só diz QUAIS produtos (por SKU,
  // a chave do Olist) andam juntos. Preço e estoque vêm sempre dos
  // produtos do catálogo, então o combo acompanha o Olist sozinho.
  async listCombos() {
    try {
      const r = await fetch("combos.json", { cache: "no-cache" });
      if (!r.ok) return { visible: false, title: "", subtitle: "", comboDiscount: { active: false, percent: 0 }, combos: [] };
      const c = await r.json();
      return {
        visible: c.visivel !== false,
        title: c.titulo ?? "Monte seu combo",
        subtitle: c.subtitulo ?? "",
        comboDiscount: { active: !!c.descontoCombo?.ativo, percent: Number(c.descontoCombo?.percentual ?? 0) },
        combos: (c.combos ?? [])
          .filter((x: Raw) => x && x.ativo !== false)
          .map((x: Raw) => ({
            id: String(x.id),
            title: x.titulo ?? "",
            description: x.descricao ?? "",
            slots: (x.itens ?? []).map((i: Raw) => ({
              label: i.rotulo ?? "",
              qty: Math.max(1, Number(i.qtd ?? 1)),
              skus: (i.skus ?? []).map((k: Raw) => String(k)),
              categories: (i.categorias ?? []).map((k: Raw) => String(k)),
              excludeTerms: (i.excluirSeNomeTiver ?? []).map((k: Raw) => String(k)),
            })),
          })),
      };
    } catch {
      return { visible: false, title: "", subtitle: "", comboDiscount: { active: false, percent: 0 }, combos: [] };
    }
  },
  async listCatalog() {
    const d = await loadData();
    const reviews: Raw[] = Array.isArray(d.avaliacoes) ? d.avaliacoes : [];
    // Produto que cabe em mais de um tipo (ex.: proteína da carne
    // que também é zero lactose): tipos extras por SKU no dados.json,
    // config.subcategoriasExtrasPorSku = { "SKU": ["chave-do-tipo"] }.
    const extrasPorSku: Record<string, unknown> = d.config?.subcategoriasExtrasPorSku ?? {};
    // Selo "Fórmula limpa" por SKU: config.seloFormulaLimpa = { skus, texto }.
    const selo = d.config?.seloFormulaLimpa;
    const seloSkus: string[] = selo && selo.ativo !== false && Array.isArray(selo.skus) ? selo.skus.map((k: unknown) => String(k)) : [];
    const seloTexto = String(selo?.texto ?? "Fórmula limpa");
    const products = d.produtos.map((p: Raw) => {
      const out: ReturnType<typeof toProduct> & { extraCategories?: string[] } = toProduct(p);
      const extras = extrasPorSku[String(p.sku ?? "")];
      out.extraCategories = Array.isArray(extras) ? extras.map((k) => String(k)) : [];
      if (seloSkus.includes(String(p.sku ?? ""))) (out as Raw).cleanFormula = seloTexto;
      const mine = reviews.filter((r) => r.produtoId === p.id && r.aprovada !== false);
      if (mine.length) {
        out.reviewCount = mine.length;
        out.reviewAverage = Math.round((mine.reduce((s, r) => s + Number(r.nota || 0), 0) / mine.length) * 10) / 10;
      }
      return out;
    });
    return { products, settings: toSettings(d.config) };
  },
  async getProductDetails({ id }) {
    const d = await loadData();
    const p = d.produtos.find((x: Raw) => x.id === id);
    if (!p) throw new Error("Produto não encontrado.");
    const desc = await loadDescriptions();
    return { id, description: desc[String(id)] ?? "", galleryUrls: p.g ?? [], imageUrls: [] };
  },
  async listProductReviews({ productId }) {
    const d = await loadData();
    const rows = (Array.isArray(d.avaliacoes) ? d.avaliacoes : []).filter(
      (r: Raw) => r.produtoId === productId && r.aprovada !== false,
    );
    const average = rows.length ? Math.round((rows.reduce((s: number, r: Raw) => s + Number(r.nota || 0), 0) / rows.length) * 10) / 10 : null;
    return {
      reviews: rows.map((r: Raw, i: number) => ({
        id: i + 1, customerName: r.nome ?? "", rating: Number(r.nota || 0), comment: r.comentario ?? "", createdAt: r.data ?? new Date().toISOString(),
      })),
      count: rows.length,
      average,
    };
  },
  // Sem servidor pra guardar a avaliação: ela vai pro WhatsApp da
  // loja, que confere e manda publicar (aparece depois de aprovada,
  // como no Muse).
  async submitReview({ productId, customerName, rating, comment }) {
    const d = await loadData();
    const p = d.produtos.find((x: Raw) => x.id === productId);
    if (!p || p.at === false) throw new Error("Esse produto não está mais na vitrine.");
    const number = String(d.config.loja.whatsappNumero ?? "").replace(/\D/g, "");
    const text = [
      `Avaliação de produto — Dr. Giga Suplementos`,
      `Produto: ${p.n}`,
      `Nota: ${"★".repeat(rating)}${"☆".repeat(5 - rating)} (${rating}/5)`,
      `Nome: ${customerName}`,
      ...(comment ? [`Comentário: ${comment}`] : []),
    ].join("\n");
    return { ok: true, status: "pending", url: number ? `https://wa.me/${number}?text=${encodeURIComponent(text)}` : null };
  },
  async validateCoupon({ code, items }) {
    const produtos = (await loadData()).produtos;
    const itens = (items ?? []).flatMap((i: Raw) => {
      const p = produtos.find((x: Raw) => x.id === i.productId);
      return p ? [{ product: toProduct(p), cents: i.cents }] : [];
    });
    const check = await checkCoupon(code, itens);
    if (!check.valid)
      return { valid: false, belowMin: "belowMin" in check, message: check.message, code: code.trim().toUpperCase(), discountType: null, discountValue: null, discountCents: 0, minSubtotalCents: null, firstPurchaseOnly: false };
    return {
      valid: true,
      message: check.coupon.skus && check.discountCents === 0
        ? "Esse cupom não vale para os produtos deste pedido. Ele entra sozinho quando tiver um produto dele."
        : check.coupon.firstPurchaseOnly
        ? `Cupom de primeira compra aplicado! Você ganhou ${brl(check.discountCents)} de desconto — ele vale só no primeiro pedido.`
        : `Cupom aplicado! Você ganhou ${brl(check.discountCents)} de desconto.`,
      ...check.coupon,
      discountCents: check.discountCents,
    };
  },
  async lookupCep({ cep }) {
    return lookupCepAddress(String(cep).replace(/\D/g, ""));
  },
  // Começa a baixar o pedaço da base de CEP assim que o cliente digita
  // os 3 primeiros números: quando ele termina, o endereço já aparece.
  async prefetchCep({ cep }) {
    void loadCepFile(String(cep).replace(/\D/g, "").slice(0, 3));
    return null;
  },
  async placeOrder(args) {
    const d = await loadData();
    const settings = toSettings(d.config);
    if (args.delivery === "entrega" && !settings.deliveryEnabled) throw new Error("A loja está só com retirada no momento. Escolha retirada pra fechar o pedido.");
    if (args.delivery === "retirada" && !settings.pickupEnabled) throw new Error("A loja está só com entrega no momento. Escolha entrega pra fechar o pedido.");
    const method = args.paymentMethod ?? "pix";
    if (!(settings.paymentMethods as Raw)[method] || (method === "dinheiro" && !settings.cashOn[args.delivery === "entrega" ? "entrega" : "retirada"])) throw new Error("Essa forma de pagamento não está aceita no momento. Escolha outra pra fechar o pedido.");
    setQtyDiscountConfig(d.config.descontoQuantidade);
    const lines: { product: ReturnType<typeof toProduct>; flavor: string; qty: number }[] = [];
    for (const item of args.items) {
      const p = d.produtos.find((x: Raw) => x.id === item.productId);
      if (!p || p.at === false || p.pc) throw new Error("Um dos produtos do carrinho não está mais disponível.");
      const v = (p.v ?? []).find((x: Raw) => x.l === item.flavor);
      const st = v ? v.st : p.st;
      if (st != null && st <= 0) throw new Error(`${p.n}${item.flavor ? ` (${item.flavor})` : ""} esgotou. Remove do pedido pra continuar.`);
      if (st != null && item.qty > st) throw new Error(`Só restam ${st} un. de ${p.n}${item.flavor ? ` (${item.flavor})` : ""}. Ajusta a quantidade pra fechar o pedido.`);
      lines.push({ product: toProduct(p), flavor: item.flavor ?? "", qty: item.qty });
    }
    const cond = settings.paymentConditions;
    // Desconto do Pix/dinheiro sobre um valor (0% = desligado).
    const cashDiscount = (v: number) => (hasCashDiscount(method) ? cashDiscountOf(v, cond) : 0);
    let coupon: (CupomConta & { code: string }) | null = null;
    if (String(args.couponCode ?? "").trim()) {
      const check = await checkCoupon(args.couponCode, lines.map((l) => ({ product: l.product, cents: effectivePrice(l.product, l.flavor) * l.qty })));
      if (!check.valid) throw new Error(check.message);
      coupon = check.coupon;
    }
    const m = cartMath(lines, coupon, cashDiscount);
    const subtotalCents = m.couponFitsCash ? m.coveredPlainCents + m.outsideCents : m.totalCents;
    const discountCents = m.couponFitsCash ? m.couponOnPlainCents : 0;
    const couponCode = m.couponFitsCash ? coupon!.code : "";
    const after = Math.max(0, subtotalCents - discountCents);
    // crédito do clube: conferido na tela e, de novo, no painel; sai antes do Pix e não muda o frete grátis
    const pay = Math.max(0, after - Math.max(0, args.clubCreditCents ?? 0));
    const pixDiscountCents = m.couponBlocksPix ? 0 : cashDiscount(pay);
    const installments = method === "cartao" ? Math.min(Math.max(1, args.installments ?? 1), cond.visible ? cond.maxInstallments : 1) : 1;
    let totalCents = pay - pixDiscountCents;
    const isDelivery = args.delivery === "entrega";
    let dist: number | null = isDelivery ? (args.shippingDistanceKm ?? null) : null;
    // O checkout já manda a distância que mostrou ao cliente (null = não deu para calcular): não consulta o CEP de novo,
    // senão o fechamento espera a internet e pode dar um frete diferente do da mensagem.
    if (isDelivery && args.shippingDistanceKm === undefined && String(args.cep ?? "").replace(/\D/g, "").length === 8 && settings.shipping.originLat !== null) {
      const r = await lookupCepAddress(String(args.cep).replace(/\D/g, ""));
      if (r.lat !== null && r.lng !== null) dist = haversineKm(settings.shipping.originLat, settings.shipping.originLng!, r.lat, r.lng);
    }
    const q = isDelivery ? quoteShipping(settings, args.neighborhood ?? "", dist, after /* frete grátis: produtos após cupom, Pix não conta (Fernando 17/12/2026) */) : null;
    const shippingFeeCents = q?.status === "fee" ? (q.feeCents ?? 0) : 0;
    totalCents += shippingFeeCents;
    return {
      orderId: Number(args._orderNumber) || Number(String(Date.now()).slice(-6)),
      subtotalCents,
      discountCents,
      couponCode,
      pixDiscountCents,
      pixDiscountPercent: pixDiscountCents > 0 ? cond.pixDiscountPercent : 0,
      installments,
      installmentCents: installments > 1 ? Math.round(totalCents / installments) : totalCents,
      shippingFeeCents,
      shippingStatus: isDelivery ? (q?.status ?? "to-confirm") : "pickup",
      shippingLabel: isDelivery ? (q?.label ?? "") : "Retirada na loja",
      shippingDistanceKm: q?.distanceKm ?? null,
      totalCents,
      // O link do WhatsApp com a mensagem completa já é montado pelo
      // próprio checkout (o mesmo texto do servidor do Muse).
      url: settings.whatsappNumber && args._message ? `https://wa.me/${settings.whatsappNumber.replace(/\D/g, "")}?text=${encodeURIComponent(args._message)}` : null,
      notConfigured: !settings.whatsappNumber,
    };
  },
};

export const api: any = new Proxy(
  {},
  {
    get: (_t, name: string) => async (args: any) => {
      const fn = actions[name];
      if (!fn) throw new Error(`Função desconhecida na loja: ${name}`);
      return fn(args ?? {});
    },
  },
);

// Fotos extras guardadas em pacotes (g/N.json#i, base64): troca o
// endereço pela foto de verdade assim que a imagem aparece na tela.
const packs: Record<string, Promise<string[]>> = {};
function pack(file: string) {
  return (packs[file] ??= fetch(file)
    .then((r) => {
      if (!r.ok) throw new Error("pack");
      return r.json();
    })
    .catch((e) => {
      delete packs[file];
      throw e;
    }));
}
export function resolvePackedUrl(url: string): Promise<string> | null {
  const m = /^(g\/\d+\.json)#(\d+)$/.exec(url);
  if (!m) return null;
  return pack(m[1]!).then((a) => {
    const b64 = a[Number(m[2])];
    if (!b64) throw new Error("missing");
    return "data:image/webp;base64," + b64;
  });
}
function fixImg(img: HTMLImageElement) {
  const src = img.getAttribute("src") ?? "";
  if (!/^g\/\d+\.json#\d+$/.test(src)) return;
  const p = resolvePackedUrl(src);
  p?.then((u) => {
    if (img.getAttribute("src") === src) img.setAttribute("src", u);
  }).catch(() => {});
}
export function startPackedImageResolver() {
  const scan = (root: ParentNode) => root.querySelectorAll?.('img[src*=".json#"]').forEach((n) => fixImg(n as HTMLImageElement));
  new MutationObserver((muts) => {
    for (const m of muts) {
      if (m.type === "attributes" && m.target instanceof HTMLImageElement) fixImg(m.target);
      m.addedNodes.forEach((n) => {
        if (n instanceof HTMLImageElement) fixImg(n);
        else if (n instanceof Element) scan(n);
      });
    }
  }).observe(document.documentElement, { subtree: true, childList: true, attributes: true, attributeFilter: ["src"] });
  scan(document);
}
