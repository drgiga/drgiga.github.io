// Efeito leve nos banners (pedido do Fernando, 19/12/2026): ao tocar,
// o banner afunda e volta (Fernando tirou o brilho e o zoom em
// 19/12, ficou só o afundar); depois segue o clique normal (abre categoria,
// produto, objetivo...). No PC, ao passar o mouse, a arte sobe um
// pouquinho e cresce de leve. Vale para quem tem data-bfx no App.tsx
// (carrossel do topo = "flat", sem subir; os outros = "lift").
// Arrastar o carrossel não dispara. Quem pede menos movimento não vê.
const FX_MS = 320;
const CSS = `
[data-bfx]{position:relative;-webkit-tap-highlight-color:transparent}
[data-bfx] img{transition:transform .45s cubic-bezier(.2,.8,.3,1)}
[data-bfx][data-bfx-on]{animation:bfx-press .42s cubic-bezier(.3,1.5,.5,1) both}
@keyframes bfx-press{0%{transform:scale(1)}35%{transform:scale(.965)}75%{transform:scale(1.008)}100%{transform:scale(1)}}
@media (hover:hover) and (pointer:fine){
[data-bfx="lift"]{transition:transform .25s ease,filter .25s ease}
[data-bfx="lift"]:hover{transform:translateY(-4px);filter:drop-shadow(0 14px 18px rgba(0,0,0,.18))}
[data-bfx]:hover img{transform:scale(1.03)}
}
@media (prefers-reduced-motion:reduce){[data-bfx],[data-bfx] img{animation:none!important;transition:none!important;transform:none!important}}
`;

export function startBannerFx() {
  if (typeof document === "undefined") return;
  const style = document.createElement("style");
  style.textContent = CSS;
  document.head.appendChild(style);
  const reduce = window.matchMedia?.("(prefers-reduced-motion: reduce)");
  let downX = 0;
  let downY = 0;
  let moved = false;
  document.addEventListener(
    "pointerdown",
    (e) => {
      downX = e.clientX;
      downY = e.clientY;
      moved = false;
    },
    true,
  );
  document.addEventListener(
    "pointermove",
    (e) => {
      if (Math.abs(e.clientX - downX) > 10 || Math.abs(e.clientY - downY) > 10) moved = true;
    },
    true,
  );
  document.addEventListener(
    "click",
    (e) => {
      const el = (e.target as Element | null)?.closest?.("[data-bfx]") as HTMLElement | null;
      if (!el) return;
      if (el.dataset.bfxPass) {
        delete el.dataset.bfxPass;
        return;
      }
      if (reduce?.matches || moved || e.detail === 0) return; // teclado/arrasto: segue direto
      if (el.hasAttribute("data-bfx-on")) {
        e.preventDefault();
        e.stopPropagation();
        return;
      }
      e.preventDefault();
      e.stopPropagation();
      el.setAttribute("data-bfx-on", "");
      window.setTimeout(() => {
        el.dataset.bfxPass = "1";
        el.click();
        window.setTimeout(() => {
          el.removeAttribute("data-bfx-on");
        }, 260);
      }, FX_MS);
    },
    true,
  );
}
