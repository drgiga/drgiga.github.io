// Foto voando até o carrinho (pedido do Fernando, 19/12/2026): ao
// adicionar um produto, uma cópia redonda da foto sai de onde o
// cliente tocou, faz um arco até o botão do carrinho do topo e some;
// o carrinho dá um pulinho e o número pisca. Só CSS/JS, sem imagem
// nova. Quem pede menos movimento só vê o pulinho do número.
const CSS = `
.cfly{position:fixed;z-index:9999;left:0;top:0;width:64px;height:64px;margin:-32px 0 0 -32px;border-radius:50%;background:#fff center/contain no-repeat;box-shadow:0 10px 24px -6px rgba(0,0,0,.45),0 0 0 3px #fff;pointer-events:none;will-change:transform,opacity}
[data-cfly-bump]{animation:cfly-bump .55s cubic-bezier(.3,1.8,.5,1)}
@keyframes cfly-bump{0%{transform:scale(1)}30%{transform:scale(1.28) rotate(-8deg)}60%{transform:scale(.92) rotate(4deg)}100%{transform:scale(1)}}
[data-cfly-bump] > span{animation:cfly-badge .55s ease}
@keyframes cfly-badge{0%{transform:scale(1)}40%{transform:scale(1.5);background:#00a651}100%{transform:scale(1)}}
`;
let lastX = -1;
let lastY = -1;
let installed = false;

function install() {
  if (installed || typeof document === "undefined") return;
  installed = true;
  const style = document.createElement("style");
  style.textContent = CSS;
  document.head.appendChild(style);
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

function visibleCartButton(): HTMLElement | null {
  const all = Array.from(
    document.querySelectorAll<HTMLElement>('button[aria-label^="Abrir pedido"]'),
  );
  for (const el of all) {
    const r = el.getBoundingClientRect();
    if (r.width > 0 && r.height > 0 && r.bottom > 0 && r.top < window.innerHeight) return el;
  }
  return null;
}

function bump(el: HTMLElement) {
  el.removeAttribute("data-cfly-bump");
  void el.offsetWidth;
  el.setAttribute("data-cfly-bump", "");
  window.setTimeout(() => el.removeAttribute("data-cfly-bump"), 600);
}

export function flyToCart(imageUrl: string | null) {
  install();
  // espera o React desenhar o número novo no carrinho
  window.setTimeout(() => {
    const cart = visibleCartButton();
    if (!cart) return;
    const reduce = window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
    const to = cart.getBoundingClientRect();
    const tx = to.left + to.width / 2;
    const ty = to.top + to.height / 2;
    const sx = lastX >= 0 ? lastX : window.innerWidth / 2;
    const sy = lastY >= 0 ? lastY : window.innerHeight / 2;
    if (reduce || !imageUrl || !("animate" in HTMLElement.prototype)) {
      bump(cart);
      return;
    }
    const dot = document.createElement("div");
    dot.className = "cfly";
    dot.setAttribute("aria-hidden", "true");
    dot.style.backgroundImage = `url("${imageUrl}")`;
    document.body.appendChild(dot);
    // arco: sobe primeiro, depois desce/curva até o carrinho
    const midX = sx + (tx - sx) * 0.5;
    const midY = Math.min(sy, ty) - 90;
    const anim = dot.animate(
      [
        { transform: `translate(${sx}px,${sy}px) scale(.4)`, opacity: 0 },
        { transform: `translate(${sx}px,${sy - 20}px) scale(1.15)`, opacity: 1, offset: 0.15 },
        { transform: `translate(${midX}px,${midY}px) scale(.85)`, opacity: 1, offset: 0.55 },
        { transform: `translate(${tx}px,${ty}px) scale(.2)`, opacity: 0.6 },
      ],
      { duration: 750, easing: "cubic-bezier(.5,0,.6,1)" },
    );
    anim.onfinish = () => {
      dot.remove();
      bump(cart);
    };
  }, 30);
}
