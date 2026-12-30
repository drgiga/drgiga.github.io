// Parcerias: a página do parceiro (link com cupom), os banners "seja parceiro" e o formulário deles.
import { useEffect, useState, type CSSProperties, type MouseEvent as ReactMouseEvent, type ReactNode } from "react";
import {
  ArrowRight, Check, ClipboardCheck, Dumbbell, Flame, Gift, Handshake, HeartPulse, Leaf, LayoutGrid, MessageCircle, ShoppingBag, Trophy, Users, Wallet, X, Zap,
} from "lucide-react";
import { couponPctOf, productUnitsInCart, skuCovered } from "./contas";
import {
  type CartLine, inStorefront, inSubcategory, isOutOfStock, type LineIcon, PARTNER_ON, type PartnerLink, pctLabel, type Product, type Settings, whatsappLinkProps,
  whatsappUrl,
} from "./comum";
import { ProductCard } from "./cartao";
import {
  NutriAppleIcon, WhatsAppGlyph,
} from "./navegacao";
import { useConviteClube } from "./Clube";
import { abrirClube } from "./shim/clube";

type PartnerBanner = Settings["partnerBanners"][number];

// Estilos que só esta página usa vão junto dela.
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
  { key: "peso", label: "Emagrecimento", icon: Flame, test: (p) => /^peso-/.test(p.category) || inSubcategory(p, "proteinas-zero-lactose") },
  { key: "energia", label: "Energia", icon: Zap, test: (p) => /^energia-|cafeina/.test(p.category) },
  { key: "saude", label: "Saúde e sono", icon: HeartPulse, test: (p) => /^saude-/.test(p.category) },
];
export function PartnerPage({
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
              {mixed && <span className="block text-[13px] font-extrabold">ATÉ</span>}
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

const PARTNER_BANNER_ART: Record<
  PartnerBanner["id"] | "clube",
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
  // Convite do clube de pontos, com a mesma cara dos outros dois (Fernando, 28/12)
  clube: {
    mark: "CLUBE",
    light: true,
    main: ({ className }) => (
      <span className={`${className ?? ""} grid place-items-center`}>
        <Wallet strokeWidth={1.7} aria-hidden className="pfx-beat h-[86%] w-[86%]" />
      </span>
    ),
    chips: [ShoppingBag, Users, Gift],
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

export function PartnerBanners({
  banners,
  whatsappNumber,
}: {
  banners: PartnerBanner[];
  whatsappNumber: string;
}) {
  const clube = useConviteClube();
  const visible: { banner: Pick<PartnerBanner, "eyebrow" | "title" | "buttonText"> & { id: PartnerBanner["id"] | "clube" }; href: string }[] = banners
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
  if (clube) visible.push({ banner: { id: "clube", eyebrow: clube.conta || clube.nome, title: clube.titulo, buttonText: "Quero participar" }, href: "#clube" });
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
    const hasForm = id === "clube" || !!PARTNER_FORMS[id];
    const openForm = () => (id === "clube" ? abrirClube() : setFormFor(id));
    if (window.matchMedia?.("(prefers-reduced-motion: reduce)").matches) {
      if (hasForm) {
        e.preventDefault();
        openForm();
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
        openForm();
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
              data-banner={banner.id === "clube" ? "clube" : undefined}
              aria-label={`${banner.title} — ${banner.id === "clube" ? "participar do clube" : PARTNER_FORMS[banner.id] ? "preencher cadastro rápido" : "chamar a loja no WhatsApp"}`}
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
                <span key={fx.n} aria-hidden className="pointer-events-none absolute inset-0 overflow-hidden">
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
                    {banner.id === "clube" ? <Wallet size={16} aria-hidden /> : PARTNER_FORMS[banner.id] ? <ClipboardCheck size={16} aria-hidden /> : <MessageCircle size={16} aria-hidden />}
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
