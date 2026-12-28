// Rodapé da loja: quem somos, onde estamos, horário, contato e regras. Só mostra o que está preenchido em config.rodape e config.loja.
import { useEffect, useState } from "react";
import { ChevronDown, Clock, MapPin, X } from "lucide-react";
import { type Settings, sheetHistory, SheetShell, useBackLayer, whatsappLinkProps } from "./comum";
import { logoDrGiga, WhatsAppGlyph } from "./navegacao";

export type FooterConfig = {
  visivel?: boolean; mostrarEndereco?: boolean; mostrarHorario?: boolean; mostrarPagamento?: boolean; sobre?: string; razaoSocial?: string; cnpj?: string; instagram?: string; trocas?: string; privacidade?: string;
};

const InstagramGlyph = ({ className = "" }: { className?: string }) => (
  <svg viewBox="0 0 24 24" className={className} aria-hidden fill="none" stroke="currentColor" strokeWidth="2">
    <rect x="3" y="3" width="18" height="18" rx="5.5" />
    <circle cx="12" cy="12" r="4.2" />
    <circle cx="17.3" cy="6.7" r="0.6" fill="currentColor" />
  </svg>
);

const Regra = ({ titulo, texto }: { titulo: string; texto: string }) => (
  <details className="group border-t border-white/12">
    <summary className="flex min-h-12 cursor-pointer list-none items-center justify-between gap-3 text-[14px] font-semibold [&::-webkit-details-marker]:hidden">
      {titulo}
      <ChevronDown size={17} className="shrink-0 text-white/60 transition-transform group-open:rotate-180" aria-hidden />
    </summary>
    <p className="whitespace-pre-line pb-4 text-[13px] leading-relaxed text-white/75">{texto}</p>
  </details>
);

export function Rodape({ settings }: { settings: Settings }) {
  const s = settings as Settings & { footer?: FooterConfig | null; pickupAddress?: string; storeName?: string };
  const f = s.footer;
  if (!f || f.visivel === false) return null;
  const endereco = f.mostrarEndereco === false ? "" : s.pickupAddress ?? "";
  const zap = settings.whatsappNumber.replace(/\D/g, "");
  const local = zap.replace(/^55/, "");
  const zapTexto = local.length === 11 ? `(${local.slice(0, 2)}) ${local.slice(2, 7)}-${local.slice(7)}` : local;
  const insta = (f.instagram ?? "").trim().replace(/^@/, "");
  const pm = settings.paymentMethods, pc = settings.paymentConditions;
  const formas = f.mostrarPagamento === false ? [] : [
    pm.pix && "Pix",
    pm.cartao && (pc.maxInstallments > 1 ? `Cartão em até ${pc.maxInstallments}x sem juros` : "Cartão"),
    pm.dinheiro && "Dinheiro",
  ].filter(Boolean) as string[];
  const titulo = "font-display text-[12px] font-extrabold uppercase tracking-[0.12em] text-white/55";
  const botao = "inline-flex min-h-11 items-center gap-2 rounded-full border border-white/25 px-4 text-[14px] font-bold active:bg-white/10";
  return (
    <footer aria-label="Informações da loja" className="border-t-2 border-[var(--accent)] bg-black pb-44 text-white sm:pb-28">
      <div className="mx-auto max-w-5xl px-5 pt-9 sm:px-4">
        <div className="grid gap-8 sm:grid-cols-[1.1fr_1.3fr_1fr]">
          <div>
            <img src={logoDrGiga} alt={s.storeName || "Loja"} width={150} loading="lazy" className="-ml-1 block h-auto w-[150px]" />
            {f.sobre && <p className="mt-3 max-w-xs text-[13.5px] leading-relaxed text-white/75">{f.sobre}</p>}
            <div className="mt-4 flex flex-wrap gap-2">
              {zap && (
                <a href={`https://wa.me/${zap}`} {...whatsappLinkProps()} className={botao}>
                  <WhatsAppGlyph className="h-[18px] w-[18px] text-[#25d366]" /> {zapTexto}
                </a>
              )}
              {insta && (
                <a href={`https://www.instagram.com/${encodeURIComponent(insta)}/`} className={botao}>
                  <InstagramGlyph className="h-[18px] w-[18px]" /> @{insta}
                </a>
              )}
            </div>
          </div>
          <div className="flex flex-col gap-5">
            {endereco && (
              <div>
                <p className={titulo}>Loja física</p>
                <p className="mt-2 flex gap-2 text-[14px] leading-relaxed">
                  <MapPin size={17} className="mt-0.5 shrink-0 text-[var(--accent)]" aria-hidden />
                  <span>
                    {endereco}
                    <a href={`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(endereco)}`} className="mt-1 block w-fit py-1 font-bold underline underline-offset-4">
                      Como chegar
                    </a>
                  </span>
                </p>
              </div>
            )}
            {f.mostrarHorario !== false && settings.openingHours && (
              <div>
                <p className={titulo}>Horário</p>
                <p className="mt-2 flex gap-2 text-[14px] leading-relaxed">
                  <Clock size={17} className="mt-0.5 shrink-0 text-[var(--accent)]" aria-hidden />
                  <span>{settings.openingHours.split(" · ").map((h) => <span key={h} className="block">{h}</span>)}</span>
                </p>
              </div>
            )}
          </div>
          <div>
            {formas.length > 0 && (
              <>
                <p className={titulo}>Formas de pagamento</p>
                <p className="mt-2 text-[14px] leading-relaxed">{formas.join(" · ")}</p>
              </>
            )}
            {(f.trocas || f.privacidade) && <div className="mt-5 border-b border-white/12">
              {f.trocas && <Regra titulo="Trocas e devoluções" texto={f.trocas} />}
              {f.privacidade && <Regra titulo="Política de privacidade" texto={f.privacidade} />}
            </div>}
          </div>
        </div>
        <p className="mt-7 text-[12px] leading-relaxed text-white/55">
          {[f.razaoSocial || s.storeName, f.cnpj && `CNPJ ${f.cnpj}`].filter(Boolean).join(" · ")}
        </p>
      </div>
    </footer>
  );
}

// Endereço direto da política: vale em qualquer página da loja, também com o rodapé desligado.
// O texto mora só em config.rodape.privacidade; sem texto, nada abre.
export const POLITICA_HASH = "#politica-de-privacidade";

export function PoliticaPrivacidade({ settings }: { settings: Settings }) {
  const texto = ((settings as Settings & { footer?: FooterConfig | null }).footer?.privacidade ?? "").trim();
  const [aberta, setAberta] = useState(() => window.location.hash === POLITICA_HASH);
  useEffect(() => {
    const onHash = (e: Event) => {
      if (window.location.hash !== POLITICA_HASH || !texto) return;
      sheetHistory.handled = e; // não é troca de página: a rota da loja ignora
      setAberta(true);
    };
    // Link tocado dentro da loja abre por cima: a página e o pedido atrás ficam onde estavam.
    const onClick = (e: MouseEvent) => {
      if (e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey) return;
      const a = (e.target as Element | null)?.closest?.("a");
      if (!a || a.hash !== POLITICA_HASH || a.origin !== window.location.origin || !texto) return;
      e.preventDefault();
      setAberta(true);
    };
    window.addEventListener("hashchange", onHash);
    document.addEventListener("click", onClick, true);
    return () => {
      window.removeEventListener("hashchange", onHash);
      document.removeEventListener("click", onClick, true);
    };
  }, [texto]);
  return aberta && texto ? <PoliticaAberta texto={texto} onClose={() => setAberta(false)} /> : null;
}

function PoliticaAberta({ texto, onClose }: { texto: string; onClose: () => void }) {
  // Tira o # antes de entrar no histórico: ao fechar, sobra o endereço da página de trás.
  useEffect(() => {
    if (window.location.hash === POLITICA_HASH)
      window.history.replaceState(window.history.state, "", window.location.pathname + window.location.search);
  }, []);
  // Voltar do celular fecha só a política.
  useBackLayer(() => {
    onClose();
    return false;
  });
  useEffect(() => {
    // Esc fecha só a política, não o que estiver embaixo.
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== "Escape") return;
      e.stopPropagation();
      onClose();
    };
    window.addEventListener("keydown", onKey, true);
    return () => window.removeEventListener("keydown", onKey, true);
  }, [onClose]);
  return (
    <div className="relative z-[90]">
      <SheetShell label="Política de privacidade" onClose={onClose} sheetStyle={{}}>
        <div className="flex items-center justify-between gap-3 border-b border-black/10 px-5 py-3">
          <h2 className="font-display text-[18px] font-extrabold">Política de privacidade</h2>
          <button type="button" aria-label="Fechar" onClick={onClose} className="grid h-11 w-11 place-items-center rounded-full bg-black/5">
            <X size={20} aria-hidden />
          </button>
        </div>
        <p className="min-h-0 overflow-y-auto overscroll-contain whitespace-pre-line px-5 py-4 text-[14.5px] leading-relaxed">{texto}</p>
      </SheetShell>
    </div>
  );
}
