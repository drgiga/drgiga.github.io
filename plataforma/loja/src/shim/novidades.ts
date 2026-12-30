// Três efeitos novos (prévia pedida pelo Fernando, 19/12/2026):
// 1. "Últimas unidades": sabor com 3 ou menos ganha um selinho que
//    pulsa no botão e a frase do estoque ganha um pontinho pulsando.
// 2. Busca em cascata: sugestões e resultados surgem um a um.
// 3. "Chegou!": no sabor esgotado o cliente liga um aviso que fica
//    salvo no aparelho (sem sair do site); quando o sabor volta, o
//    site mostra "Chegou!" ao abrir e o botão do sabor brilha.
// Só CSS/JS, sem imagem. Quem pede menos movimento não vê animação.
const CSS = `
.nx-low{display:inline-flex;align-items:center;gap:4px;margin-top:2px;font-size:11px;font-weight:900;text-transform:uppercase;letter-spacing:.03em;color:#d90429}
button[aria-pressed="true"] .nx-low{color:#ffb3bf}
.nx-dot{position:relative;display:inline-block;width:7px;height:7px;border-radius:50%;background:currentColor;flex-shrink:0}
.nx-dot::after{content:"";position:absolute;inset:0;border-radius:50%;background:currentColor;animation:nx-ping 1.4s cubic-bezier(0,0,.2,1) infinite}
@keyframes nx-ping{75%,100%{transform:scale(2.6);opacity:0}}
.nx-lowline{display:flex;align-items:center;gap:8px}
.nx-lowline .nx-dot{width:9px;height:9px}
.nx-sx>*{animation:nx-in .42s cubic-bezier(.2,.9,.3,1.15) both}
.nx-sx>*:nth-child(2){animation-delay:.05s}.nx-sx>*:nth-child(3){animation-delay:.1s}.nx-sx>*:nth-child(4){animation-delay:.15s}
.nx-sx>*:nth-child(5){animation-delay:.2s}.nx-sx>*:nth-child(6){animation-delay:.25s}.nx-sx>*:nth-child(7){animation-delay:.3s}
.nx-sx>*:nth-child(8){animation-delay:.35s}.nx-sx>*:nth-child(n+9){animation-delay:.4s}
@keyframes nx-in{from{opacity:0;transform:translateY(14px) scale(.96)}}
.nx-bell{display:inline-flex;align-items:center;gap:4px;margin-top:3px;padding:3px 8px;border-radius:999px;background:#fff;border:1.5px solid #d90429;color:#d90429;font-size:11px;font-weight:900;text-transform:uppercase;letter-spacing:.02em;opacity:1}
.nx-bell[data-on]{background:#00a651;border-color:#00a651;color:#fff}
.nx-bell svg{width:13px;height:13px}
.nx-bell[data-ring] svg{animation:nx-ring .7s ease-in-out;transform-origin:50% 10%}
@keyframes nx-ring{15%{transform:rotate(22deg)}35%{transform:rotate(-18deg)}55%{transform:rotate(12deg)}75%{transform:rotate(-6deg)}}
.nx-out{cursor:pointer}
.nx-out .nx-name{opacity:.55}
.nx-arrived{position:relative}
.nx-arrived::before{content:"CHEGOU!";position:absolute;top:-1px;right:-1px;padding:2px 7px;border-radius:0 14px 0 10px;background:#00a651;color:#fff;font-size:10px;font-weight:900;letter-spacing:.04em;animation:nx-glow 1.6s ease-in-out infinite}
.nx-arrived{box-shadow:0 0 0 3px rgba(0,166,81,.35)}
@keyframes nx-glow{50%{box-shadow:0 0 0 4px rgba(0,166,81,.3)}}
.nx-note{margin-top:8px;font-size:13px;font-weight:600;color:#0b7a3e;animation:nx-in .35s both}
.nx-sheet{position:fixed;left:12px;right:12px;bottom:calc(var(--twsa-safe-area-inset-bottom,0px) + 84px);z-index:60;max-width:440px;margin:0 auto;background:#0b0b0b;color:#fff;border-radius:20px;padding:14px 14px 14px 16px;display:flex;gap:12px;align-items:center;box-shadow:0 18px 40px -10px rgba(0,0,0,.55),0 0 0 3px #00a651;animation:nx-up .6s cubic-bezier(.3,1.5,.5,1) both}
@media (min-width:640px){.nx-sheet{bottom:24px}}
.nx-sheet img{width:56px;height:56px;border-radius:12px;background:#fff;object-fit:contain;flex-shrink:0}
.nx-sheet b{display:block;font:900 18px/1 Archivo,system-ui,sans-serif;text-transform:uppercase;color:#4ade80;letter-spacing:.02em}
.nx-sheet p{margin:4px 0 0;font-size:13.5px;line-height:1.25;font-weight:600}
.nx-sheet .nx-go{flex-shrink:0;min-height:44px;padding:0 14px;border-radius:12px;background:#00a651;color:#fff;font:900 13px Archivo,system-ui,sans-serif;text-transform:uppercase}
.nx-sheet .nx-x{position:absolute;top:-10px;right:-6px;width:30px;height:30px;border-radius:50%;background:#fff;color:#000;font-weight:900;box-shadow:0 2px 8px rgba(0,0,0,.3)}
@keyframes nx-up{from{opacity:0;transform:translateY(40px) scale(.9)}}
@media (prefers-reduced-motion:reduce){.nx-dot::after,.nx-sx>*,.nx-bell svg,.nx-arrived::before,.nx-note,.nx-sheet{animation:none!important}}
`;
let installed = false;
export function startNovidades() {
  if (installed || typeof document === "undefined") return;
  installed = true;
  const s = document.createElement("style");
  s.textContent = CSS;
  document.head.appendChild(s);
}

// ---- Aviso "Chegou!" (salvo só no aparelho) ----
// token e para: o pedido também está no painel da loja (shim/aviseme.ts); sem eles, o aviso é só deste aparelho
export type Watch = { id: number; flavor: string; at: number; token?: string; para?: string };
const KEY = "drgiga-avise";
const EVT = "drgiga-avise";
export function getWatches(): Watch[] {
  try {
    const v = JSON.parse(localStorage.getItem(KEY) || "[]");
    return Array.isArray(v) ? v : [];
  } catch {
    return [];
  }
}
function save(list: Watch[]) {
  try {
    localStorage.setItem(KEY, JSON.stringify(list));
  } catch {
    /* sem espaço / modo privado */
  }
  window.dispatchEvent(new Event(EVT));
}
export function isWatching(id: number, flavor: string) {
  return getWatches().some((w) => w.id === id && w.flavor === flavor);
}
export function toggleWatch(id: number, flavor: string): boolean {
  const list = getWatches();
  const i = list.findIndex((w) => w.id === id && w.flavor === flavor);
  if (i >= 0) {
    list.splice(i, 1);
    save(list);
    return false;
  }
  list.push({ id, flavor, at: Date.now() });
  save(list);
  return true;
}
export function marcarWatch(w: Watch) {
  save([...getWatches().filter((x) => !(x.id === w.id && x.flavor === w.flavor)), w]);
}
export function removeWatch(id: number, flavor: string) {
  save(getWatches().filter((w) => !(w.id === id && w.flavor === flavor)));
}
export function onWatchesChange(fn: () => void) {
  window.addEventListener(EVT, fn);
  window.addEventListener("storage", fn);
  return () => {
    window.removeEventListener(EVT, fn);
    window.removeEventListener("storage", fn);
  };
}
// Sabor que o cliente pediu pra abrir já escolhido (tocou "Ver" no Chegou!).
export function takePreselect(id: number): string | null {
  try {
    const raw = sessionStorage.getItem("drgiga-avise-abrir");
    if (!raw) return null;
    const v = JSON.parse(raw);
    if (v.id !== id) return null;
    sessionStorage.removeItem("drgiga-avise-abrir");
    return String(v.flavor ?? "");
  } catch {
    return null;
  }
}
export function setPreselect(id: number, flavor: string) {
  try {
    sessionStorage.setItem("drgiga-avise-abrir", JSON.stringify({ id, flavor }));
  } catch {
    /* ok */
  }
}
export function ringBell(el: HTMLElement | null) {
  if (!el) return;
  el.removeAttribute("data-ring");
  void el.offsetWidth;
  el.setAttribute("data-ring", "");
}
