// Janela de desconto por objetivo (Fernando, 28/12): objetivo > WhatsApp > cupom, e o cupom fica guardado para o carrinho.
// Controles no painel: Loja > Janela de desconto (config.janelaDesconto; sem a chave = desligada). O contato vai para o servidor (servidor/src/janela.ts).
import { useEffect, useRef, useState, type FormEvent } from "react";
import { Check, X } from "lucide-react";
import { brl, formatPhoneBR, PARTNER, readDeviceOrders, sheetHistory, useBackLayer, veioPorCupom, type Settings } from "./comum";
import { GOALS } from "./navegacao";
import { POLITICA_HASH } from "./Rodape";
import { CUPOM_JANELA_KEY, chamarJanela, previaJanela } from "./shim/janela";

const VISTA_KEY = "drgiga-janela", TEMPO_KEY = "drgiga-janela-tempo", FITA_KEY = "drgiga-janela-fita";
type Config = NonNullable<Settings["discountWindow"]>;
type Goal = (typeof GOALS)[number];
const ler = (s: "localStorage" | "sessionStorage", k: string) => { try { return window[s].getItem(k); } catch { return null; } };
const gravar = (s: "localStorage" | "sessionStorage", k: string, v: string) => { try { window[s].setItem(k, v); } catch { /* sem armazenamento: vale só nesta página */ } };

/** Pode aparecer para este visitante? Nunca para quem já comprou no aparelho, veio por parceiro ou por link de cupom, ou já pegou o cupom. */
const publico = (c: Config) => {
  if (!c.active || PARTNER || veioPorCupom() || readDeviceOrders().length > 0) return false;
  try {
    const v = JSON.parse(ler("localStorage", VISTA_KEY) || "null");
    return !v || (!v.pegou && Date.now() - Number(v.em) >= c.againDays * 86_400_000);
  } catch { return true; }
};
const abriveis = new Set<() => void>();
/** Toque na frase do letreiro: abre a janela na hora. */
export const abrirJanelaDesconto = () => abriveis.forEach((f) => f());
/** Frase do letreiro no lugar da que mostra o código, enquanto a janela está ligada. "" = tira a frase (visita de parceiro). */
export function letreiroDaJanela(c: Settings["discountWindow"], mensagem: string): string {
  if (!c?.active || !mensagem.toUpperCase().includes(c.code)) return mensagem;
  return PARTNER ? "" : c.marquee.replaceAll("{desconto}", c.label);
}

const CSS = `
.jd{position:fixed;inset:0;z-index:70;display:flex;align-items:flex-end;justify-content:center;background:rgba(0,0,0,.6);animation:jdf .2s}
.jd *{box-sizing:border-box}
.jd-w{position:relative;width:100%;max-width:520px;max-height:94vh;max-height:94dvh;overflow:auto;overscroll-behavior:contain;background:#fff;color:#0b0b0b;border-radius:24px 24px 0 0;animation:jds .28s cubic-bezier(.2,.8,.2,1);outline:none}
.jd-f{position:relative;height:236px;background:#0b0b0b no-repeat right -52px top -22px/430px auto;color:#fff}
.jd-f.p{height:150px;background-size:330px auto;background-position:right -20px top -20px}
.jd-f:before{content:"";position:absolute;inset:0;background:linear-gradient(90deg,rgba(8,8,8,.93) 12%,rgba(8,8,8,.45) 48%,rgba(8,8,8,0) 68%)}
.jd-h{position:absolute;left:20px;bottom:20px;width:200px}
.jd-h b{display:block;font-size:62px;line-height:.86;font-weight:900;letter-spacing:-2.5px;white-space:nowrap}
.jd-h b.r{font-size:44px;letter-spacing:-1.5px}
.jd-h i{font-style:normal;font-size:30px;letter-spacing:-.5px;margin-left:5px}
.jd-h p{margin:11px 0 0;font-size:17px;font-weight:700;line-height:1.2}
.jd-f.p b{font-size:44px;letter-spacing:-1.5px}.jd-f.p b.r{font-size:36px}.jd-f.p i{font-size:23px}.jd-f.p p{font-size:15px;margin-top:7px}
.jd-x{position:absolute;top:12px;right:12px;width:44px;height:44px;border-radius:50%;background:#fff;color:#0b0b0b;display:grid;place-items:center;z-index:3}
.jd-c{padding:20px 20px calc(22px + var(--twsa-safe-area-inset-bottom,0px))}
.jd-c h2{font-size:23px;font-weight:900;margin:0 0 14px;line-height:1.12;letter-spacing:-.4px}
.jd-o{display:grid;grid-template-columns:1fr 1fr;gap:10px}
.jd-o button{min-height:84px;border:2px solid #e2e2df;border-radius:16px;padding:13px 14px;font-weight:800;font-size:16px;line-height:1.15;display:flex;flex-direction:column;justify-content:space-between;gap:9px;text-align:left;transition:border-color .15s,transform .1s}
.jd-o button:hover{border-color:#0b0b0b}.jd-o button:active{transform:scale(.97);border-color:var(--accent)}
.jd-o svg{color:var(--accent)}
.jd-no{display:block;margin:8px auto -8px;min-height:44px;padding:0 16px;font-size:15px;font-weight:600;color:#5b5b61;text-decoration:underline;text-underline-offset:3px}
.jd-l{display:block;font-weight:800;font-size:15px;margin:0 0 6px}.jd-l span{font-weight:500;color:#66666c}
.jd-in{width:100%;height:52px;border:2px solid #d4d4d1;border-radius:14px;padding:0 14px;font-size:17px;font-weight:600;margin-bottom:13px;background:#fff;color:#0b0b0b}
.jd-in:focus{border-color:#0b0b0b;outline:none}.jd-in[aria-invalid=true]{border-color:#d90429}
.jd-e{margin:-7px 0 12px;font-size:14px;font-weight:700;color:#b80322}
.jd-k{display:flex;gap:11px;font-size:14.5px;line-height:1.35;align-items:flex-start;cursor:pointer;padding:2px 0}
.jd-k input{flex:none;width:24px;height:24px;margin:0;accent-color:#0b0b0b}
.jd-b{width:100%;margin-top:16px;min-height:54px;padding:8px 14px;border-radius:14px;background:var(--button);color:#fff;font-weight:900;font-size:17px}
.jd-b:active{transform:scale(.98)}.jd-b:disabled{opacity:.65}
/* teclado aberto: a janela cabe na parte visível e o botão fica preso acima do teclado */
.jd-tec{inset:auto 0 auto 0;animation:none;box-shadow:0 0 0 100vmax rgba(0,0,0,.6)}.jd-tec .jd-w{max-height:100%}.jd-tec .jd-b{position:sticky;bottom:10px;z-index:2;box-shadow:0 0 0 10px #fff}
.jd-t{font-size:13px;line-height:1.4;color:#5b5b61;text-align:center;margin:11px 0 0}.jd-t a{text-decoration:underline;display:inline-block;padding:6px 8px}
.jd-cp{width:100%;border:2px dashed #0b0b0b;border-radius:16px;padding:15px 16px;display:flex;align-items:center;justify-content:space-between;gap:10px}
.jd-cp b{font-size:27px;font-weight:900;letter-spacing:.3px;overflow-wrap:anywhere;text-align:left;user-select:text}.jd-cp span{flex:none;font-weight:800;font-size:15px;text-decoration:underline;text-underline-offset:3px}
.jd-ls{margin:14px 0 0;padding:0;list-style:none;font-size:15px;line-height:1.35}.jd-ls li{display:flex;gap:9px;margin-top:8px}.jd-ls svg{color:#00a651;flex:none}
.jd-fita{position:fixed;left:12px;right:12px;bottom:calc(74px + var(--twsa-safe-area-inset-bottom,0px));z-index:38;max-width:460px;margin:0 auto;background:#0b0b0b;color:#fff;border-radius:14px;padding:13px 16px;font-weight:600;font-size:15px;line-height:1.3;display:flex;justify-content:space-between;gap:10px;box-shadow:0 8px 24px rgba(0,0,0,.27);animation:jds .28s}
.jd-fita b{white-space:nowrap}
@media(max-height:640px) and (max-width:639px){.jd-f{height:170px}.jd-f.p{height:118px}}
@media(min-width:640px){.jd{align-items:center;padding:20px}.jd-w{border-radius:24px}.jd-fita{bottom:24px}}
@media(min-width:900px){.jd-w{width:860px;max-width:860px;min-height:500px;display:grid;grid-template-columns:410px 1fr;overflow:hidden auto}
.jd-f,.jd-f.p{height:100%;min-height:500px;background-size:auto 540px;background-position:right -50px top}
.jd-f:before{background:linear-gradient(0deg,rgba(8,8,8,.92) 6%,rgba(8,8,8,.25) 45%,rgba(8,8,8,0) 60%)}
.jd-h{width:350px;left:28px;bottom:28px}.jd-h b,.jd-f.p b{font-size:76px;letter-spacing:-2.5px}.jd-h b.r,.jd-f.p b.r{font-size:60px}.jd-f.p i,.jd-h i{font-size:30px}.jd-h p,.jd-f.p p{font-size:20px;margin-top:11px}
.jd-c{padding:20px 34px;align-self:center}.jd-c h2{font-size:28px;padding-right:44px}.jd-o button{min-height:104px;font-size:17px}}
@keyframes jdf{from{opacity:0}}@keyframes jds{from{transform:translateY(40px);opacity:0}}
@media(prefers-reduced-motion:reduce){.jd,.jd-w,.jd-fita{animation:none}}`;

/** livre = a tela não tem carrinho, menu nem busca abertos. */
export function JanelaDesconto({ settings, livre, cartCount, naProduto, onObjetivo }: { settings: Settings; livre: boolean; cartCount: number; naProduto: boolean; onObjetivo: (g: Goal["key"]) => void }) {
  const c = settings.discountWindow;
  const [aberta, setAberta] = useState(false);
  const [fita, setFita] = useState(() => ler("sessionStorage", FITA_KEY) === "1");
  const previa = !!c && previaJanela();
  // o relógio só anda com a loja na tela; ao completar o tempo, espera um momento livre (sem nada aberto nem campo em uso)
  const estado = useRef({ livre, cartCount }); estado.current = { livre, cartCount };
  useEffect(() => {
    if (!c) return;
    if (previa) { const t = window.setTimeout(() => setAberta(true), 400); return () => window.clearTimeout(t); }
    if (!publico(c)) return;
    let seg = Number(ler("sessionStorage", TEMPO_KEY)) || 0;
    const t = window.setInterval(() => {
      if (document.hidden) return;
      seg += 1; gravar("sessionStorage", TEMPO_KEY, String(seg));
      if (seg < c.seconds) return;
      const e = estado.current;
      if (!e.livre || e.cartCount > 0 || sheetHistory.stack.length > 0 || document.querySelector('[role="dialog"],[aria-modal="true"],.nx-sheet') || document.activeElement?.matches("input,textarea,select")) return;
      window.clearInterval(t);
      if (!publico(c)) return; // comprou ou pegou o cupom em outra aba
      gravar("localStorage", VISTA_KEY, JSON.stringify({ em: Date.now() })); // recarregar a página não mostra de novo
      chamarJanela("viu").catch(() => {});
      setAberta(true);
    }, 1000);
    return () => window.clearInterval(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [!!c, c?.active, c?.seconds, c?.againDays]);
  useEffect(() => {
    if (!c?.active) return;
    const f = () => { if (!PARTNER && readDeviceOrders().length === 0) setAberta(true); };
    abriveis.add(f); return () => { abriveis.delete(f); };
  }, [c?.active]);
  if (!c) return null;
  const guardado = fita && livre && !naProduto && cartCount === 0 && !aberta && ler("localStorage", CUPOM_JANELA_KEY) === c.code;
  return (
    <>
      {(aberta || guardado) && <style>{CSS}</style>}
      {aberta && <Janela c={c} goals={GOALS.filter((g) => !settings.goalCuration.hiddenGoals.includes(g.key))} onFechar={() => setAberta(false)} onPegou={() => { gravar("sessionStorage", FITA_KEY, "1"); setFita(true); }} onObjetivo={onObjetivo} />}
      {guardado && <div className="jd-fita" role="status"><span>Cupom <b>{c.code}</b> guardado</span><b>{c.label}</b></div>}
    </>
  );
}

function Janela({ c, goals, onFechar, onPegou, onObjetivo }: { c: Config; goals: Goal[]; onFechar: () => void; onPegou: () => void; onObjetivo: (g: Goal["key"]) => void }) {
  const [goal, setGoal] = useState<Goal | null>(null), [pronto, setPronto] = useState(false);
  const [fone, setFone] = useState(""), [email, setEmail] = useState(""), [aceite, setAceite] = useState(false);
  const [erro, setErro] = useState<{ campo: string; txt: string } | null>(null), [enviando, setEnviando] = useState(false), [copiado, setCopiado] = useState(false);
  const caixa = useRef<HTMLDivElement | null>(null), codigo = useRef<HTMLElement | null>(null);
  useBackLayer(() => { onFechar(); return false; });
  useEffect(() => {
    const antes = document.activeElement as HTMLElement | null, rolagem = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const tecla = (e: KeyboardEvent) => {
      if (e.key === "Escape") return onFechar();
      if (e.key !== "Tab" || !caixa.current) return;
      const f = [...caixa.current.querySelectorAll<HTMLElement>("button,a[href],input")], p = f[0], u = f[f.length - 1], a = document.activeElement;
      if (e.shiftKey ? a === p || a === caixa.current : a === u) { e.preventDefault(); (e.shiftKey ? u : p)?.focus(); }
    };
    window.addEventListener("keydown", tecla);
    return () => { window.removeEventListener("keydown", tecla); document.body.style.overflow = rolagem; antes?.focus?.({ preventScroll: true }); };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  useEffect(() => { caixa.current?.focus({ preventScroll: true }); caixa.current?.scrollTo(0, 0); }, [goal, pronto]);
  // Teclado do celular (Fernando no iPhone, 29/12): ele cobre a tela sem encolher a página, e o botão do cupom sumia atrás.
  // A janela passa a ocupar só a parte visível (visualViewport), com o campo em uso no alto. Fechou o teclado: tudo volta ao normal.
  useEffect(() => {
    const vv = window.visualViewport, w = caixa.current, fundo = w?.parentElement;
    if (!vv || !w || !fundo) return;
    let quadro = 0;
    const ajustar = () => {
      const campo = document.activeElement, digita = campo instanceof HTMLInputElement && campo.type !== "checkbox" && w.contains(campo);
      const aberto = (digita || fundo.classList.contains("jd-tec")) && vv.scale < 1.05 && vv.height < document.documentElement.clientHeight - 120;
      fundo.classList.toggle("jd-tec", aberto);
      fundo.style.top = aberto ? `${vv.offsetTop}px` : ""; fundo.style.height = aberto ? `${vv.height}px` : "";
      return aberto && digita ? campo : null;
    };
    const mudou = () => { cancelAnimationFrame(quadro); quadro = requestAnimationFrame(() => {
      const campo = ajustar(), alto = campo?.labels?.[0] ?? campo;
      if (alto) w.scrollTop += alto.getBoundingClientRect().top - w.getBoundingClientRect().top - 14;
    }); };
    const rolou = () => { ajustar(); }; // rolagem do dedo: acompanha a tela sem puxar o campo de volta
    vv.addEventListener("resize", mudou); vv.addEventListener("scroll", rolou); w.addEventListener("focusin", mudou); w.addEventListener("focusout", mudou);
    return () => { cancelAnimationFrame(quadro); vv.removeEventListener("resize", mudou); vv.removeEventListener("scroll", rolou); w.removeEventListener("focusin", mudou); w.removeEventListener("focusout", mudou); };
  }, []);

  const enviar = async (e: FormEvent) => {
    e.preventDefault();
    if (enviando || !goal) return;
    const d = fone.replace(/\D/g, ""), m = email.trim();
    if (!/^[1-9]\d9\d{8}$/.test(d)) { setErro({ campo: "telefone", txt: "Confira o WhatsApp, com DDD." }); document.getElementById("jd-fone")?.focus(); return; }
    if (m && !/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(m)) { setErro({ campo: "email", txt: "Confira o e-mail, ou deixe em branco." }); document.getElementById("jd-email")?.focus(); return; }
    setErro(null); setEnviando(true);
    // na prévia com a janela desligada nada é enviado; sem internet ou servidor fora, o cliente não perde o cupom
    if (c.active) try { await chamarJanela("contato", { telefone: d, email: m, objetivo: goal.key, aceite }); }
    catch (x) { const campo = (x as { campo?: string }).campo; if (campo) { setErro({ campo, txt: (x as Error).message }); setEnviando(false); return; } }
    gravar("localStorage", CUPOM_JANELA_KEY, c.code);
    gravar("localStorage", VISTA_KEY, JSON.stringify({ em: Date.now(), pegou: true }));
    setEnviando(false); setPronto(true); onPegou();
  };
  const copiar = async () => {
    try { await navigator.clipboard.writeText(c.code); setCopiado(true); window.setTimeout(() => setCopiado(false), 2500); }
    catch { const r = document.createRange(); if (codigo.current) { r.selectNodeContents(codigo.current); const s = window.getSelection(); s?.removeAllRanges(); s?.addRange(r); } }
  };
  const [num, off] = c.percent !== null ? [`${String(c.percent).replace(".", ",")}%`, "OFF"] : [brl(c.cents).replace(/,00$/, ""), "OFF"];
  return (
    <div className="jd" onClick={(e) => { if (e.target === e.currentTarget && !goal) onFechar(); }}>
      <div className="jd-w" ref={caixa} role="dialog" aria-modal="true" aria-label={`${c.label} ${c.phrase}`} tabIndex={-1}>
        <button type="button" className="jd-x" aria-label="Fechar" onClick={onFechar}><X size={22} aria-hidden /></button>
        <div className={`jd-f ${goal ? "p" : ""}`} style={{ backgroundImage: `url("${c.photo}")` }}>
          <div className="jd-h"><b className={c.percent === null ? "r" : ""}>{num}<i>{off}</i></b><p>{c.phrase}</p></div>
        </div>
        {!goal ? (
          <div className="jd-c">
            <h2>Qual é o seu objetivo?</h2>
            <div className="jd-o">
              {goals.map((g) => <button type="button" key={g.key} onClick={() => setGoal(g)}><g.icon size={24} aria-hidden />{g.label}</button>)}
            </div>
            <button type="button" className="jd-no" onClick={onFechar}>Agora não</button>
          </div>
        ) : !pronto ? (
          <form className="jd-c" onSubmit={enviar} noValidate>
            <h2>Falta só o seu WhatsApp</h2>
            <label className="jd-l" htmlFor="jd-fone">Seu WhatsApp</label>
            <input id="jd-fone" className="jd-in" type="tel" inputMode="numeric" autoComplete="tel-national" placeholder="(81) 90000-0000" value={fone} aria-invalid={erro?.campo === "telefone"} onChange={(e) => { setFone(formatPhoneBR(e.target.value)); setErro(null); }} />
            {erro?.campo === "telefone" && <p className="jd-e" role="alert">{erro.txt}</p>}
            {c.askEmail && <>
              <label className="jd-l" htmlFor="jd-email">Seu e-mail <span>(se quiser)</span></label>
              <input id="jd-email" className="jd-in" type="email" inputMode="email" autoComplete="email" autoCapitalize="none" placeholder="nome@exemplo.com" maxLength={120} value={email} aria-invalid={erro?.campo === "email"} onChange={(e) => { setEmail(e.target.value); setErro(null); }} />
              {erro?.campo === "email" && <p className="jd-e" role="alert">{erro.txt}</p>}
            </>}
            {erro?.campo === "objetivo" && <p className="jd-e" role="alert">{erro.txt}</p>}
            <label className="jd-k"><input type="checkbox" checked={aceite} onChange={(e) => setAceite(e.target.checked)} /><span>{c.consent}</span></label>
            <button type="submit" className="jd-b" disabled={enviando}>{enviando ? "Liberando..." : "Liberar meu cupom"}</button>
            <p className="jd-t">O cupom é seu mesmo sem marcar a opção acima.{c.policy && <><br /><a href={"/" + POLITICA_HASH}>Política de privacidade</a></>}</p>
          </form>
        ) : (
          <div className="jd-c">
            <h2>Pronto, o cupom é seu!</h2>
            <button type="button" className="jd-cp" onClick={copiar} aria-label={`Copiar o cupom ${c.code}`}><b ref={codigo}>{c.code}</b><span aria-live="polite">{copiado ? "Copiado" : "Copiar"}</span></button>
            <ul className="jd-ls">
              {["Já fica guardado: entra sozinho no carrinho.", ...c.facts].map((t) => <li key={t}><Check size={20} strokeWidth={2.6} aria-hidden /><span>{t}</span></li>)}
            </ul>
            <button type="button" className="jd-b" onClick={() => { onFechar(); window.setTimeout(() => onObjetivo(goal.key), 60); }}>Ver produtos de {goal.label}</button>
            {c.notWithQty && <p className="jd-t">Não soma com "Leve mais, pague menos": vale o maior desconto.</p>}
          </div>
        )}
      </div>
    </div>
  );
}
