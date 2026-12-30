// Janela do "Avise-me quando chegar" (imagem aprovada por Fernando em 27/12): deixa e-mail ou WhatsApp sem sair da loja.
import { useCallback, useEffect, useRef, useState, type FormEvent } from "react";
import { createPortal } from "react-dom";
import { Bell, Check } from "lucide-react";
import { formatPhoneBR, flavorImage, type Product, productImage, SheetShell, useBackLayer, useSheetDismiss } from "./comum";
import { avisoLigado, cancelarAviso, conferirAvisos, configAvise, contatoSalvo, pedirAviso } from "./shim/aviseme";
import { getWatches, onWatchesChange } from "./shim/novidades";

// O app.css publicado não é gerado de novo a cada versão, por isso o estilo vai junto daqui.
const CSS = `
.avm{padding:6px 20px 24px;overflow-y:auto}.avm-g{padding:10px 0 8px;touch-action:none;cursor:grab}.avm-g i{display:block;width:44px;height:5px;border-radius:9px;background:#d8d8d8;margin:0 auto}
.avm-x{position:absolute;top:14px;right:14px;width:44px;height:44px;border-radius:50%;background:#f1f1f0;font-size:24px;line-height:1;display:grid;place-items:center;z-index:1}
.avm-p{display:flex;gap:14px;align-items:center;padding-right:48px}.avm-p img{width:72px;height:72px;object-fit:contain;border:1px solid #e6e6e4;border-radius:14px;flex:none}
.avm h3{font-size:21px;font-weight:900;line-height:1.12;margin:0;text-wrap:balance}.avm-s{font-size:14.5px;line-height:1.35;color:#55555c;margin:5px 0 0}
.avm label{display:block;font-weight:800;font-size:14.5px;margin-top:15px}.avm input{display:block;width:100%;height:52px;margin-top:6px;border:2px solid #cfcfcc;border-radius:14px;padding:0 14px;font-size:16px;font-weight:600;background:#fff;color:#111}
.avm input:focus{outline:none;border-color:#111}.avm input[aria-invalid=true]{border-color:#d90429}.avm-e{margin:10px 0 0;font-size:14.5px;font-weight:700;color:#b00020}
.avm-b{margin-top:18px;min-height:54px;width:100%;border-radius:14px;background:#00a651;color:#fff;font-weight:900;font-size:17px;text-transform:uppercase}.avm-b.k{background:#111}.avm-b:disabled{opacity:.6}
.avm-m{font-size:13px;line-height:1.4;color:#5f5f66;text-align:center;margin:11px 0 0}.avm-c{display:block;margin:6px auto 0;min-height:44px;padding:0 12px;font-size:14.5px;font-weight:700;text-decoration:underline;color:#44444a}
.avm-ok{width:66px;height:66px;border-radius:50%;background:#00a651;color:#fff;display:grid;place-items:center;margin:4px auto 14px;animation:avm-pop .45s cubic-bezier(.2,1.5,.4,1) both}.avm-f{text-align:center}.avm-f .avm-s{font-size:16px;overflow-wrap:anywhere}
/* teclado aberto: a janela cabe na parte visível e o botão fica preso acima do teclado */
.avm-tec .avm-x{top:4px;right:12px;width:36px;height:36px;font-size:20px}.avm-tec{bottom:auto!important;box-shadow:0 0 0 100vmax rgba(0,0,0,.55)}.avm-tec .sheet-up{max-height:100%!important;animation:none}.avm-tec .avm-b{position:sticky;bottom:10px;z-index:2;box-shadow:0 0 0 10px #fff}
@keyframes avm-pop{from{transform:scale(0)}}@media(prefers-reduced-motion:reduce){.avm-ok{animation:none}}
`;

/** Na lista de produtos (Fernando, 27/12), no lugar do botão "Esgotado". Um sabor só ou nenhum: abre a janela ali mesmo; vários: abre o produto para escolher o sabor. */
export function AvisemeNoCartao({ product, sabores, onOpen }: { product: Product; sabores: number; onOpen: () => void }) {
  const sabor = product.variants.length === 1 ? product.variants[0]!.label : ""; // um sabor só: o mesmo pedido que a página do produto mostra
  const [aberto, setAberto] = useState(false), [, muda] = useState(0);
  useEffect(() => onWatchesChange(() => muda((n) => n + 1)), []);
  useEffect(() => { void conferirAvisos(product.id, [sabor]); }, [product]);
  const ligado = avisoLigado(product.id, sabor);
  return (
    <>
      <p className="mt-1 text-[12px] font-bold text-[var(--dim)]">Esgotado</p>
      <button type="button" className="mt-2.5 flex min-h-12 w-full items-center justify-center gap-1.5 rounded-xl font-display text-[15px] font-extrabold uppercase tracking-wide active:brightness-90"
        style={ligado ? { background: "#fff", border: "2px solid #00a651", color: "#0b7a3e", fontSize: 13 } : { background: "#fff", border: "2px solid #d90429", color: "#d90429" }}
        aria-label={`${ligado ? "Aviso ligado" : "Avise-me quando chegar"}: ${product.name}`} onClick={() => (sabores > 1 && !ligado ? onOpen() : setAberto(true))}>
        {ligado ? <Check size={18} strokeWidth={2.8} aria-hidden /> : <Bell size={17} strokeWidth={2.6} aria-hidden />}{ligado ? "Aviso ligado" : "Avise-me"}
      </button>
      {aberto && createPortal(<AvisemeSheet product={product} flavor={sabor} onClose={() => setAberto(false)} />, document.body)}
    </>
  );
}

export function AvisemeSheet({ product, flavor, onClose }: { product: Product; flavor: string; onClose: () => void }) {
  const fechar = useCallback(onClose, []);
  const { dragHandlers, sheetStyle } = useSheetDismiss(fechar);
  useBackLayer(() => { onClose(); return false; });
  const comEmail = configAvise()?.email === true;
  const watch = getWatches().find((w) => w.id === product.id && w.flavor === flavor && w.token);
  const [feito, setFeito] = useState(!!watch), [para, setPara] = useState(watch?.para ?? "");
  const [email, setEmail] = useState(() => contatoSalvo().email), [fone, setFone] = useState(() => formatPhoneBR(contatoSalvo().telefone));
  const [erro, setErro] = useState<{ t: string; campo?: string } | null>(null), [indo, setIndo] = useState(false);
  // o "Aviso ligado" guardado no aparelho ainda vale no painel? Se já foi avisado, mostra o formulário de novo
  useEffect(() => { if (watch) void conferirAvisos(product.id, [flavor]).then(() => { if (!avisoLigado(product.id, flavor)) setFeito(false); }); }, []);
  // Teclado do iPhone (o mesmo caso da janela de desconto, 29/12): ele cobre a tela sem encolher a página, e o botão sumia atrás.
  const caixa = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const vv = window.visualViewport, w = caixa.current, fundo = w?.closest<HTMLElement>("[role=dialog]");
    if (!vv || !w || !fundo) return;
    let quadro = 0;
    const ajustar = () => {
      const campo = document.activeElement, digita = campo instanceof HTMLInputElement && w.contains(campo);
      const aberto = (digita || fundo.classList.contains("avm-tec")) && vv.scale < 1.05 && vv.height < document.documentElement.clientHeight - 120;
      fundo.classList.toggle("avm-tec", aberto);
      fundo.style.top = aberto ? `${vv.offsetTop}px` : ""; fundo.style.height = aberto ? `${vv.height}px` : "";
      return aberto && digita ? campo : null;
    };
    const mudou = () => { cancelAnimationFrame(quadro); quadro = requestAnimationFrame(() => {
      const campo = ajustar(), alto = campo?.labels?.[0] ?? campo, rola = campo?.closest(".avm");
      if (alto && rola) rola.scrollTop += alto.getBoundingClientRect().top - rola.getBoundingClientRect().top - 4;
    }); };
    const rolou = () => { ajustar(); }; // rolagem do dedo: acompanha a tela sem puxar o campo de volta
    vv.addEventListener("resize", mudou); vv.addEventListener("scroll", rolou); w.addEventListener("focusin", mudou); w.addEventListener("focusout", mudou);
    return () => { cancelAnimationFrame(quadro); vv.removeEventListener("resize", mudou); vv.removeEventListener("scroll", rolou); w.removeEventListener("focusin", mudou); w.removeEventListener("focusout", mudou); };
  }, []);
  const nome = product.name.split(" / ")[0], foto = (flavor && flavorImage(product, flavor)) || productImage(product);

  const enviar = async (e: FormEvent) => {
    e.preventDefault();
    if (indo) return;
    const m = comEmail ? email.trim() : "", d = fone.replace(/\D/g, "");
    const falha = !m && !d ? { t: comEmail ? "Deixe seu e-mail ou seu WhatsApp." : "Deixe seu WhatsApp.", campo: comEmail ? "email" : "telefone" }
      : m && !/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(m) ? { t: "Confira o e-mail.", campo: "email" }
      : d && d.length !== 11 ? { t: "Confira o WhatsApp, com DDD.", campo: "telefone" } : null;
    setErro(falha);
    if (falha) return document.getElementById("avm-" + falha.campo)?.focus();
    setIndo(true);
    try { await pedirAviso(product.id, flavor, m, d); setPara(m || d); setFeito(true); }
    catch (x: any) { setErro({ t: x.message, campo: x.campo }); }
    setIndo(false);
  };
  const cancelar = async () => {
    if (indo) return;
    setIndo(true); setErro(null);
    try { await cancelarAviso(product.id, flavor); onClose(); } catch (x: any) { setErro({ t: x.message }); setIndo(false); }
  };
  return (
    <SheetShell label="Avise-me quando chegar" onClose={onClose} sheetStyle={sheetStyle}>
      <style>{CSS}</style>
      <div ref={caixa} style={{ position: "relative", display: "flex", flexDirection: "column", minHeight: 0 }}>
        <div className="avm-g" {...dragHandlers}><i /></div>
        <button type="button" className="avm-x" aria-label="Fechar" onClick={onClose}>×</button>
        {feito ? (
          <div className="avm avm-f">
            <div className="avm-ok"><Check size={36} strokeWidth={3.4} aria-hidden /></div>
            <h3 role="status" style={{ fontSize: 24 }}>Pronto, aviso ligado!</h3>
            <p className="avm-s">Quando {flavor ? <>o sabor <b>{flavor}</b></> : <b>{nome}</b>} chegar, {para.includes("@") ? <>você recebe um e-mail em <b>{para}</b>.</> : <>a loja te avisa no WhatsApp <b>{formatPhoneBR(para)}</b>.</>}</p>
            {erro && <p className="avm-e" role="alert">{erro.t}</p>}
            <button type="button" className="avm-b k" onClick={onClose}>{flavor ? "Ver outros sabores" : "Continuar na loja"}</button>
            <button type="button" className="avm-c" disabled={indo} onClick={cancelar}>Cancelar aviso</button>
          </div>
        ) : (
          <form className="avm" noValidate onSubmit={enviar}>
            <div className="avm-p">{foto && <img src={foto} alt="" />}<div><h3>Te avisamos quando chegar</h3><p className="avm-s">{nome}{flavor && <> · sabor <b>{flavor}</b></>}</p></div></div>
            {comEmail && <label htmlFor="avm-email">Seu e-mail<input id="avm-email" type="email" inputMode="email" autoComplete="email" maxLength={120} value={email} aria-invalid={erro?.campo === "email"} onChange={(e) => setEmail(e.target.value)} /></label>}
            <label htmlFor="avm-telefone">Seu WhatsApp<input id="avm-telefone" type="tel" inputMode="tel" autoComplete="tel-national" placeholder="(81) 90000-0000" value={fone} aria-invalid={erro?.campo === "telefone"} onChange={(e) => setFone(formatPhoneBR(e.target.value))} /></label>
            {erro && <p className="avm-e" role="alert">{erro.t}</p>}
            <button type="submit" className="avm-b" disabled={indo}>{indo ? "Enviando..." : "Quero ser avisado"}</button>
            <p className="avm-m">{comEmail ? "Preencha um dos dois. " : ""}Usamos só para avisar deste produto.</p>
          </form>
        )}
      </div>
    </SheetShell>
  );
}
