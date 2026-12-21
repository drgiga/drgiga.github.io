// Pequenos prazeres na compra (pedido do Fernando, 19/12/2026):
// confete (frete grátis atingido e pedido enviado), coração do
// favorito soltando coraçõezinhos e vibração curta (Android) ao
// adicionar. Só CSS/JS, sem imagem. Quem pede menos movimento não vê.
const CSS = `
.dl-conf{position:fixed;inset:0;z-index:9998;pointer-events:none;overflow:hidden}
.dl-bit{position:absolute;top:-16px;width:9px;height:14px;border-radius:2px;will-change:transform,opacity}
.dl-toast{position:fixed;left:50%;top:22%;z-index:9999;transform:translate(-50%,0);background:#0b0b0b;color:#fff;font:900 17px/1.2 Archivo,system-ui,sans-serif;text-transform:uppercase;letter-spacing:.02em;padding:14px 20px;border-radius:16px;box-shadow:0 18px 40px -12px rgba(0,0,0,.55),0 0 0 3px #00a651;pointer-events:none;white-space:nowrap;animation:dl-toast 1.9s cubic-bezier(.3,1.5,.5,1) forwards}
@keyframes dl-toast{0%{opacity:0;transform:translate(-50%,16px) scale(.8)}12%{opacity:1;transform:translate(-50%,0) scale(1.06)}20%{transform:translate(-50%,0) scale(1)}82%{opacity:1}100%{opacity:0;transform:translate(-50%,-10px) scale(.96)}}
.dl-heart{position:fixed;z-index:9999;pointer-events:none;width:16px;height:16px;margin:-8px 0 0 -8px;color:#d90429;will-change:transform,opacity}
`;
let installed = false;
let lastX = -1;
let lastY = -1;
function install() {
  if (installed || typeof document === "undefined") return;
  installed = true;
  const s = document.createElement("style");
  s.textContent = CSS;
  document.head.appendChild(s);
  document.addEventListener(
    "pointerdown",
    (e) => {
      lastX = e.clientX;
      lastY = e.clientY;
    },
    true,
  );
}
install();

const reduced = () => !!window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
const COLORS = ["#d90429", "#0b0b0b", "#00a651", "#ffe14d", "#ff5c74"];

function runConfetti(text?: string) {
  if (!("animate" in HTMLElement.prototype)) return;
  const box = document.createElement("div");
  box.className = "dl-conf";
  box.setAttribute("aria-hidden", "true");
  const w = window.innerWidth;
  const h = window.innerHeight;
  const n = w < 640 ? 70 : 110;
  for (let i = 0; i < n; i++) {
    const b = document.createElement("span");
    b.className = "dl-bit";
    b.style.left = `${Math.random() * 100}%`;
    b.style.background = COLORS[i % COLORS.length];
    if (i % 3 === 0) b.style.borderRadius = "50%";
    box.appendChild(b);
    const drift = (Math.random() - 0.5) * 160;
    const rot = (Math.random() - 0.5) * 900;
    b.animate(
      [
        { transform: `translate(0,0) rotate(0)`, opacity: 1 },
        { transform: `translate(${drift}px,${h * (0.75 + Math.random() * 0.35)}px) rotate(${rot}deg)`, opacity: 0.9, offset: 0.85 },
        { transform: `translate(${drift * 1.1}px,${h + 40}px) rotate(${rot * 1.1}deg)`, opacity: 0 },
      ],
      { duration: 1300 + Math.random() * 700, delay: Math.random() * 250, easing: "cubic-bezier(.2,.6,.4,1)", fill: "forwards" },
    );
  }
  document.body.appendChild(box);
  if (text) {
    const t = document.createElement("div");
    t.className = "dl-toast";
    t.setAttribute("role", "status");
    t.textContent = text;
    document.body.appendChild(t);
    window.setTimeout(() => t.remove(), 2000);
  }
  window.setTimeout(() => box.remove(), 2400);
}

export function confetti(text?: string) {
  install();
  if (reduced()) {
    if (text) runToastOnly(text);
    return;
  }
  // saiu pro WhatsApp: solta quando o cliente voltar pra página
  if (document.hidden) {
    const onVis = () => {
      if (document.hidden) return;
      document.removeEventListener("visibilitychange", onVis);
      window.setTimeout(() => runConfetti(text), 250);
    };
    document.addEventListener("visibilitychange", onVis);
    return;
  }
  runConfetti(text);
}

function runToastOnly(text: string) {
  const t = document.createElement("div");
  t.className = "dl-toast";
  t.style.animation = "none";
  t.setAttribute("role", "status");
  t.textContent = text;
  document.body.appendChild(t);
  window.setTimeout(() => t.remove(), 1800);
}

const HEART =
  '<svg viewBox="0 0 24 24" width="16" height="16" fill="currentColor"><path d="M12 21s-7.5-4.6-9.6-9.1C.9 8.6 2.9 4.5 6.8 4.5c2.1 0 3.6 1.2 4.4 2.5.8-1.3 2.3-2.5 4.4-2.5 3.9 0 5.9 4.1 4.4 7.4C19.5 16.4 12 21 12 21z"/></svg>';

export function heartBurst() {
  install();
  if (reduced() || lastX < 0 || !("animate" in HTMLElement.prototype)) return;
  const x = lastX;
  const y = lastY;
  for (let i = 0; i < 7; i++) {
    const hEl = document.createElement("span");
    hEl.className = "dl-heart";
    hEl.setAttribute("aria-hidden", "true");
    hEl.innerHTML = HEART;
    hEl.style.left = `${x}px`;
    hEl.style.top = `${y}px`;
    if (i % 3 === 1) hEl.style.color = "#ff5c74";
    document.body.appendChild(hEl);
    const ang = -Math.PI / 2 + (i - 3) * 0.42;
    const dist = 38 + Math.random() * 26;
    const s = 0.6 + Math.random() * 0.6;
    hEl.animate(
      [
        { transform: "translate(0,0) scale(.2)", opacity: 1 },
        { transform: `translate(${Math.cos(ang) * dist * 0.7}px,${Math.sin(ang) * dist * 0.7}px) scale(${s + 0.2})`, opacity: 1, offset: 0.45 },
        { transform: `translate(${Math.cos(ang) * dist}px,${Math.sin(ang) * dist - 22}px) scale(${s})`, opacity: 0 },
      ],
      { duration: 700, easing: "cubic-bezier(.2,.8,.3,1)", fill: "forwards" },
    ).onfinish = () => hEl.remove();
  }
}

export function buzz() {
  try {
    navigator.vibrate?.(14);
  } catch {
    /* iPhone não vibra por site */
  }
}

// Valor contando de 0 até o número (economia no carrinho).
export function countTo(
  from: number,
  to: number,
  onFrame: (v: number) => void,
  ms = 650,
): () => void {
  if (reduced() || from === to) {
    onFrame(to);
    return () => {};
  }
  let raf = 0;
  const t0 = performance.now();
  const step = (now: number) => {
    const p = Math.min(1, (now - t0) / ms);
    const e = 1 - Math.pow(1 - p, 3);
    onFrame(Math.round(from + (to - from) * e));
    if (p < 1) raf = requestAnimationFrame(step);
  };
  raf = requestAnimationFrame(step);
  return () => cancelAnimationFrame(raf);
}
