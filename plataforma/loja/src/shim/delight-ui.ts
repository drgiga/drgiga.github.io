// Mais quatro efeitos leves (pedido do Fernando, 19/12/2026):
// 1. cupom aplicado: caixa fica verde, dá um pulinho e um check se desenha;
//    a linha do desconto nos totais acende.
// 2. selo "-X%" dos cartões: um reflexo passa quando ele aparece na tela.
// 3. barra do frete grátis: enche com mola e tem um brilho correndo;
//    perto da meta (data-perto) ela pulsa.
// 4. sabor escolhido: só o check aparece crescendo (afundar do botão tirado a pedido do Fernando, 19/12).
// Só CSS/JS, sem imagem. Quem pede menos movimento não vê.
const CSS = `
.dl-shine{position:relative;overflow:hidden;isolation:isolate}
.dl-shine::after{content:"";position:absolute;inset:-2px;z-index:1;pointer-events:none;background:linear-gradient(105deg,transparent 25%,rgba(255,255,255,.85) 50%,transparent 75%);transform:translateX(-130%)}
.dl-shine[data-dl-seen]::after{animation:dl-shine 1.1s .15s cubic-bezier(.4,0,.2,1) 2}
@keyframes dl-shine{to{transform:translateX(130%)}}
[aria-label="Progresso pro frete grátis"]>div{transition:width .9s cubic-bezier(.25,1.25,.4,1)!important;background-image:linear-gradient(90deg,transparent 0,rgba(255,255,255,.55) 50%,transparent 100%);background-size:60px 100%;background-repeat:no-repeat;animation:dl-run 1.8s linear infinite}
[aria-label="Progresso pro frete grátis"][aria-valuenow="100"]>div{animation:none;background-image:none}
@keyframes dl-run{from{background-position:-60px 0}to{background-position:calc(100% + 60px) 0}}
[aria-label="Progresso pro frete grátis"][data-perto]{animation:dl-perto 1.2s ease-in-out infinite}
@keyframes dl-perto{50%{box-shadow:0 0 0 3px rgba(255,214,0,.55)}}
.dl-coupon-ok{animation:dl-cpop .6s cubic-bezier(.3,1.6,.5,1);border-color:#00a651!important;border-style:solid!important;background:#effaf3!important;transition:background 1.2s,border-color 1.2s}
@keyframes dl-cpop{0%{transform:scale(1)}30%{transform:scale(.97)}65%{transform:scale(1.025)}100%{transform:scale(1)}}
.dl-check{display:inline-block;vertical-align:-4px;margin-right:6px;width:20px;height:20px}
.dl-check circle{fill:#00a651;transform-origin:center;animation:dl-cin .35s cubic-bezier(.3,1.6,.5,1) both}
.dl-check path{fill:none;stroke:#fff;stroke-width:3;stroke-linecap:round;stroke-linejoin:round;stroke-dasharray:20;stroke-dashoffset:20;animation:dl-draw .35s .25s ease-out forwards}
@keyframes dl-cin{from{transform:scale(0)}}
@keyframes dl-draw{to{stroke-dashoffset:0}}
.dl-lit{animation:dl-lit 1.6s ease-out}
@keyframes dl-lit{0%,40%{background:#d6f5e1;transform:scale(1.03)}100%{background:transparent;transform:none}}
button[aria-label^="Sabor "][aria-pressed="true"][data-dl-pop] svg{animation:dl-cin .35s .05s cubic-bezier(.3,1.6,.5,1) both}
@media (prefers-reduced-motion:reduce){.dl-shine::after,[aria-label="Progresso pro frete grátis"],[aria-label="Progresso pro frete grátis"]>div,.dl-coupon-ok,.dl-check *,.dl-lit,button[data-dl-pop],button[data-dl-pop] svg{animation:none!important}.dl-check path{stroke-dashoffset:0}}
`;

let io: IntersectionObserver | null = null;
const watched = new WeakSet<Element>();
function scan() {
  if (!io) return;
  document.querySelectorAll(".dl-shine:not([data-dl-seen])").forEach((el) => {
    if (watched.has(el)) return;
    watched.add(el);
    io!.observe(el);
  });
}

export function startDelightUi() {
  if (typeof document === "undefined") return;
  const s = document.createElement("style");
  s.textContent = CSS;
  document.head.appendChild(s);
  if ("IntersectionObserver" in window) {
    io = new IntersectionObserver(
      (entries) => {
        for (const en of entries) {
          if (!en.isIntersecting) continue;
          (en.target as HTMLElement).setAttribute("data-dl-seen", "");
          io!.unobserve(en.target);
        }
      },
      { threshold: 0.9 },
    );
    let queued = false;
    new MutationObserver(() => {
      if (queued) return;
      queued = true;
      requestAnimationFrame(() => {
        queued = false;
        scan();
      });
    }).observe(document.body, { childList: true, subtree: true });
    scan();
  }
  document.addEventListener(
    "click",
    (e) => {
      const b = (e.target as Element | null)?.closest?.('button[aria-label^="Sabor "]') as HTMLElement | null;
      if (!b) return;
      b.removeAttribute("data-dl-pop");
      void b.offsetWidth;
      b.setAttribute("data-dl-pop", "");
      window.setTimeout(() => b.removeAttribute("data-dl-pop"), 700);
    },
    true,
  );
}

// Chamado só quando o cliente aplica o cupom (não ao restaurar o salvo).
export function couponPop() {
  window.setTimeout(() => {
    document.querySelectorAll<HTMLElement>('[id^="coupon-box-"]').forEach((box) => {
      if (!box.offsetParent) return;
      box.classList.remove("dl-coupon-ok");
      void box.offsetWidth;
      box.classList.add("dl-coupon-ok");
      const p = box.querySelector("p");
      if (p && !p.querySelector(".dl-check")) {
        p.insertAdjacentHTML(
          "afterbegin",
          '<svg class="dl-check" viewBox="0 0 20 20" aria-hidden="true"><circle cx="10" cy="10" r="10"/><path d="M5.5 10.5l3 3 6-6.5"/></svg>',
        );
      }
      window.setTimeout(() => box.classList.remove("dl-coupon-ok"), 2600);
    });
    document.querySelectorAll<HTMLElement>("p, div").forEach((p) => {
      if (p.childElementCount > 3) return;
      const t = (p.textContent || "").trim();
      if (p.offsetParent && /^(Desconto \(cupom |Cupom [A-Z0-9]+\s*-R\$)/.test(t)) {
        p.classList.remove("dl-lit");
        void p.offsetWidth;
        p.classList.add("dl-lit");
      }
    });
  }, 60);
}
