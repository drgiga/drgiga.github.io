// "Puxar para atualizar" próprio, só quando o site roda dentro de um
// iframe (artifact do Claude): ali o gesto nativo do navegador não
// chega à página. No site público (drgiga.github.io) quem faz é o
// próprio Safari/Chrome, por isso aqui não faz nada.
export function startPullToRefresh() {
  let inFrame = false;
  try {
    inFrame = window.self !== window.top;
  } catch {
    inFrame = true;
  }
  if (!inFrame || !("ontouchstart" in window)) return;

  const TRIGGER = 75;
  const ind = document.createElement("div");
  ind.id = "drgiga-ptr";
  ind.setAttribute("aria-hidden", "true");
  ind.innerHTML =
    '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><path d="M21 12a9 9 0 1 1-2.64-6.36"/><path d="M21 3v6h-6"/></svg>';
  document.body.appendChild(ind);

  let startY = 0;
  let startX = 0;
  let pulling = false;
  let dist = 0;
  let busy = false;

  const scroller = () => document.scrollingElement || document.documentElement;
  // Gaveta, busca ou modal aberto trava a rolagem da página.
  const locked = () =>
    document.documentElement.style.overflow === "hidden" ||
    document.body.style.overflow === "hidden";
  // Dedo dentro de algo que rola por conta própria e não está no topo
  // (lista da gaveta, carrinho): deixa esse elemento rolar.
  const innerScrolled = (el: EventTarget | null) => {
    let n = el as HTMLElement | null;
    while (n && n !== document.body && n !== document.documentElement) {
      if (n.scrollTop > 0) return true;
      const st = getComputedStyle(n);
      if (st.position === "fixed") return true;
      n = n.parentElement;
    }
    return false;
  };

  const paint = (d: number, anim: boolean) => {
    const p = Math.min(d / TRIGGER, 1);
    ind.style.transition = anim ? "transform .2s, opacity .2s" : "none";
    ind.style.transform = `translateY(${Math.min(d, TRIGGER + 20) - 50}px) rotate(${p * 270}deg)`;
    ind.style.opacity = String(d > 4 ? Math.max(p, 0.3) : 0);
  };

  window.addEventListener(
    "touchstart",
    (e) => {
      if (busy || e.touches.length !== 1) return;
      if (scroller().scrollTop > 0 || locked() || innerScrolled(e.target)) return;
      startY = e.touches[0].clientY;
      startX = e.touches[0].clientX;
      pulling = true;
      dist = 0;
    },
    { passive: true },
  );
  window.addEventListener(
    "touchmove",
    (e) => {
      if (!pulling) return;
      const dy = e.touches[0].clientY - startY;
      const dx = e.touches[0].clientX - startX;
      if (dy <= 0 || Math.abs(dx) > Math.abs(dy) || scroller().scrollTop > 0) {
        if (dist === 0) pulling = false;
        dist = 0;
        paint(0, false);
        return;
      }
      dist = dy * 0.5;
      if (e.cancelable) e.preventDefault();
      paint(dist, false);
    },
    { passive: false },
  );
  const end = () => {
    if (!pulling) return;
    pulling = false;
    if (dist >= TRIGGER) {
      busy = true;
      paint(TRIGGER, true);
      ind.classList.add("ptr-spin");
      setTimeout(() => location.reload(), 250);
    } else {
      paint(0, true);
    }
    dist = 0;
  };
  window.addEventListener("touchend", end, { passive: true });
  window.addEventListener("touchcancel", end, { passive: true });
}
