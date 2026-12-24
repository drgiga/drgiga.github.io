// Mais quatro efeitos (prévia pedida pelo Fernando, 19/12/2026):
// 1. fotos surgem suaves (esmaecer) em vez de pipocar ao carregar;
// (reflexo no COMPRAR foi recusado pelo Fernando em 19/12/2026)
// 3. etapas do pedido: o ✓ verde se desenha e a linha enche ao concluir;
// 4. deslizar o item do carrinho pro lado pra tirar, com "Desfazer".
// Só CSS/JS, sem imagem. Quem pede menos movimento não vê animação.
const CSS = `
img[data-nx-fade]{opacity:0}
img[data-nx-fade="in"]{opacity:1;transition:opacity .45s ease-out}
.nx-stepdone{animation:nx-spop .45s cubic-bezier(.3,1.6,.5,1)}
.nx-stepdone svg path,.nx-stepdone svg polyline{stroke-dasharray:24;stroke-dashoffset:24;animation:nx-sdraw .4s .18s ease-out forwards}
@keyframes nx-spop{0%{transform:scale(.6)}100%{transform:scale(1)}}
@keyframes nx-sdraw{to{stroke-dashoffset:0}}
.nx-stepline{transform-origin:left;animation:nx-sline .5s ease-out}
@keyframes nx-sline{from{transform:scaleX(0)}}
.nx-swipe{position:relative;overflow:hidden;border-radius:12px;margin-bottom:10px}
.nx-swipe>.nx-swipe-bg{position:absolute;inset:2px;border-radius:10px;display:flex;align-items:center;justify-content:flex-end;gap:6px;padding-right:22px;background:#d90429;color:#fff;font:900 13px Archivo,system-ui,sans-serif;text-transform:uppercase;letter-spacing:.03em}
.nx-swipe>.nx-swipe-fg{position:relative;touch-action:pan-y;will-change:transform}
.nx-swipe>.nx-swipe-fg>*{margin-bottom:0!important}
.nx-swipe[data-hint]>.nx-swipe-fg{animation:nx-hint 1.3s .5s ease-in-out}
@keyframes nx-hint{30%{transform:translateX(-70px)}55%{transform:translateX(-70px)}100%{transform:none}}
.nx-undo{position:fixed;left:50%;bottom:calc(var(--twsa-safe-area-inset-bottom,0px) + 104px);z-index:80;transform:translateX(-50%);display:flex;align-items:center;gap:14px;background:#0b0b0b;color:#fff;padding:10px 10px 10px 16px;border-radius:14px;font-size:14px;font-weight:700;box-shadow:0 12px 30px -8px rgba(0,0,0,.5);white-space:nowrap;animation:nx-uin .35s cubic-bezier(.3,1.5,.5,1)}
.nx-undo button{min-height:40px;padding:0 12px;border-radius:10px;background:#ffe14d;color:#000;font:900 13px Archivo,system-ui,sans-serif;text-transform:uppercase}
@keyframes nx-uin{from{opacity:0;transform:translate(-50%,20px)}}
@media (prefers-reduced-motion:reduce){img[data-nx-fade]{opacity:1!important;transition:none!important}.nx-stepdone,.nx-stepdone svg *,.nx-stepline,.nx-swipe[data-hint]>.nx-swipe-fg,.nx-undo{animation:none!important}.nx-stepdone svg *{stroke-dashoffset:0}}
`;
const reduced = () => !!window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
function fade(img: HTMLImageElement) {
  if (img.dataset.nxFade || img.complete) return;
  img.dataset.nxFade = "1";
  const done = () => requestAnimationFrame(() => (img.dataset.nxFade = "in"));
  img.addEventListener("load", done, { once: true });
  img.addEventListener("error", done, { once: true });
  window.setTimeout(done, 4000);
}
export function startNovidades2() {
  if (typeof document === "undefined") return;
  const s = document.createElement("style");
  s.textContent = CSS;
  document.head.appendChild(s);
  if (reduced()) return;
  document.querySelectorAll("img").forEach((i) => fade(i as HTMLImageElement));
  new MutationObserver((muts) => {
    for (const m of muts) {
      m.addedNodes.forEach((n) => {
        if (n instanceof HTMLImageElement) fade(n);
        else if (n instanceof HTMLElement) n.querySelectorAll("img").forEach((i) => fade(i));
      });
    }
  }).observe(document.body, { childList: true, subtree: true });
}
