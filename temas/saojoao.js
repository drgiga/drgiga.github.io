// Tema de São João da loja (24/12/2026, ideia do Fernando: foguetinho cruzando o topo; painel: Configurar > Temas da loja).
// Mesmo jeito do Carnaval: só enfeite, sem receber toque; quem pede menos movimento vê só o que é parado (bandeirinhas e chapéu).
// ligar({ efeitos }) -> função que tira tudo.
let voou = false; // vale enquanto a página está aberta: voltar da página do parceiro religa o tema
export function ligar({ efeitos = {} } = {}) {
  const quer = (k) => efeitos[k] !== false;
  let ligado = true;
  const CORES = ["#ff2d46", "#ffd21f", "#1f7bff", "#16b85c", "#ff7a1a"];
  const FOGO = ["#fff3b0", "#ffd21f", "#ff9a1f", "#ff5a1f"];
  const calmo = () => matchMedia("(prefers-reduced-motion: reduce)").matches;

  const css = document.createElement("style");
  css.textContent = `
.cv-varal{position:absolute;z-index:-1;top:0;left:50%;width:100vw;height:44px;transform:translateX(-50%);pointer-events:none;overflow:hidden}
.cv-chapeu{position:absolute;z-index:1;max-width:none;left:-27px;top:0;width:52px;pointer-events:none;overflow:visible}
.cv-voo{position:fixed;left:0;top:0;z-index:31;pointer-events:none;will-change:transform}
.cv-bit{position:fixed;left:0;top:0;z-index:31;pointer-events:none;border-radius:50%;will-change:transform,opacity}
@media(min-width:640px){.cv-chapeu{left:-36px;top:0;width:62px}}`;

  /* ---------- varal de bandeirinhas embaixo do letreiro ---------- */
  function varal(largura) {
    const cel = largura < 640, vaos = Math.max(3, Math.round(largura / (cel ? 130 : 195))), L = largura / vaos, cai = cel ? 7 : 11;
    const lb = cel ? 11 : 15, ab = cel ? 13 : 18, n = Math.floor(L / (lb + 3.5));
    let s = "", k = 0;
    for (let v = 0; v < vaos; v++) {
      const y = (t) => 1 + 4 * cai * t * (1 - t);
      for (let i = 0; i < n; i++, k++) {
        const t = (i + 0.5) / n, x = (v + t) * L, g = Math.atan((4 * cai * (1 - 2 * t)) / L) * 57.3, m = lb / 2;
        s += `<g transform="translate(${x.toFixed(1)} ${y(t).toFixed(1)}) rotate(${g.toFixed(1)})"><path d="M${-m} 0h${lb}v${ab}l${-m} ${-m * 0.9}l${-m} ${m * 0.9}z" fill="${CORES[k % 5]}"/><path d="M${-m} 0h${lb}v2.5h${-lb}z" fill="#000" opacity=".18"/></g>`;
      }
      s += `<path d="M${v * L} 1q${L / 2} ${cai * 2} ${L} 0" fill="none" stroke="#f3e3c0" stroke-width="1.3"/>`;
    }
    return `<svg width="${largura}" height="44" aria-hidden="true">${s}</svg>`;
  }

  /* ---------- chapéu de palha, na ponta da logo ---------- */
  const CHAPEU = `<svg class="cv-chapeu" viewBox="0 0 100 64" aria-hidden="true"><g transform="rotate(-13 50 40)">
<path d="M3 47C2 38 22 33 50 33S98 38 97 47C96 56 76 60 50 60S4 56 3 47Z" fill="#e2a93b" stroke="#a86f17" stroke-width="2.4"/>
<path d="M10 47C22 53 78 53 90 47M18 54C34 58 66 58 82 54M16 40C28 36 72 36 84 40" fill="none" stroke="#b97f20" stroke-width="1.6"/>
<path d="M3 47l-4 5M8 53l-4 6M19 57l-2 6M97 47l4 5M92 53l4 6M81 57l2 6" stroke="#e2a93b" stroke-width="2.4" stroke-linecap="round"/>
<path d="M24 44C24 20 30 6 40 8C46 9 54 9 60 8C70 6 76 20 76 44C62 50 38 50 24 44Z" fill="#f2c257" stroke="#a86f17" stroke-width="2.4"/>
<path d="M31 24C44 28 56 28 69 24M34 15C44 19 56 19 66 15M40 10L37 34M50 11V36M60 10L63 34" fill="none" stroke="#c98f2b" stroke-width="1.5"/>
<path d="M24.5 34C38 40 62 40 75.5 34L76 44C62 50 38 50 24 44Z" fill="#d90429"/><path d="M30 40l3 3 3-2M44 42.500l3 2.5 3-2.5 3 2.5 3-2.500M66 41l3 2 3-3" fill="none" stroke="#ffd21f" stroke-width="1.8"/></g></svg>`;

  /* ---------- foguetinho ---------- */
  const FOGUETE = `<svg width="100%" height="100%" viewBox="0 0 120 40" style="overflow:visible"><path d="M2 27H78" stroke="#c98f2b" stroke-width="3.4" stroke-linecap="round"/>
<path d="M44 9H88V29H44Z" fill="#d90429"/><path d="M52 9h9l-8 20h-9zM70 9h9l-8 20h-9z" fill="#ffd21f"/><path d="M44 9H88V14H44Z" fill="#fff" opacity=".28"/>
<path d="M86 4C100 7 110 13 116 19C110 25 100 31 86 34Z" fill="#1f7bff"/><path d="M86 4C100 7 110 13 116 19C104 16 96 14 86 13Z" fill="#fff" opacity=".3"/><path d="M44 8h5v22h-5z" fill="#16b85c"/>
<g class="cv-fogo"><path d="M45 10C30 10 22 15 8 19C22 23 30 28 45 28Z" fill="#ff7a1a"/><path d="M45 13C34 14 28 17 20 19C28 21 34 24 45 25Z" fill="#ffe27a"/></g></svg>`;
  function voar() {
    if (calmo() || !ligado || !quer("foguete")) return;
    const W = innerWidth, larg = W < 640 ? 78 : 108, alt = larg / 3, dur = W < 640 ? 2900 : 3800, N = 40, fimX = W * 0.86;
    const c = document.createElement("div");
    c.className = "cv-voo"; c.setAttribute("aria-hidden", "true");
    c.style.cssText = `width:${larg}px;height:${alt}px;transform:translateX(-999px)`;
    c.innerHTML = FOGUETE;
    document.body.appendChild(c);
    // sobe num arco, com um balanço leve, e estoura perto do carrinho
    const em = (p) => [-larg + p * (fimX), 150 - Math.sin(p * Math.PI * 0.62) * 86 + Math.sin(p * 22) * 3], pos = [];
    for (let i = 0; i <= N; i++) {
      const p = i / N, [x, y] = em(p), [x2, y2] = em(p + 0.02), g = Math.atan2(y2 - y, x2 - x);
      pos.push({ transform: `translate3d(${x}px,${y}px,0) rotate(${g}rad)` });
      if (i < N && i % 2) faisca(x + larg * 0.12, y + alt / 2, -20 - Math.random() * 40, 14 + Math.random() * 46, 500 + Math.random() * 400, p * dur);
    }
    c.querySelector(".cv-fogo").animate([{ transform: "scaleX(1)" }, { transform: "scaleX(.6)" }], { duration: 90, iterations: Infinity, direction: "alternate" }).effect.target.style.transformOrigin = "45px 19px";
    c.animate(pos, { duration: dur, easing: "cubic-bezier(.35,.1,.75,.9)" }).onfinish = () => {
      c.remove();
      if (!ligado) return;
      const [x, y] = em(1), n = 26;
      for (let i = 0; i < n; i++) { const a = (i / n) * 6.283, r = (i % 2 ? 78 : 46) + Math.random() * 14; faisca(x + larg * 0.8, y + alt / 2, Math.cos(a) * r, Math.sin(a) * r + 16, 800 + Math.random() * 350, 0, CORES[i % 5], i % 2 ? 8 : 6); }
    };
  }

  /* ---------- faíscas ---------- */
  let nBit = 0;
  function faisca(x, y, dx, dy, dur, espera = 0, cor = FOGO[nBit % 4], tam = 3.5 + (nBit % 3) * 1.8) {
    nBit++;
    const b = document.createElement("i");
    b.className = "cv-bit";
    b.style.cssText = `width:${tam}px;height:${tam}px;margin:-20px 0 0 -20px;background:${cor}`;
    document.body.appendChild(b);
    const t = (k, e) => `translate(${20 + x + dx * k}px,${20 + y + dy * k}px) scale(${e})`;
    b.animate([{ transform: t(0, 1.2), opacity: 1, easing: "cubic-bezier(.1,.7,.4,1)" }, { transform: t(0.85, 1), opacity: 1, offset: 0.55 }, { transform: t(1, 0.2), opacity: 0 }],
      { duration: dur, delay: espera, fill: "forwards" }).onfinish = () => b.remove();
  }
  // Solta no botão tocado, quando a foto do produto sai voando (.cfly): o carrinho abre logo depois, por cima, e continua limpo.
  let px = 0, py = 0;
  const toque = (e) => { px = e.clientX; py = e.clientY; };
  document.addEventListener("pointerdown", toque, true);
  const olhaFoto = new MutationObserver((ms) => {
    if (calmo() || !ms.some((m) => [...m.addedNodes].some((n) => n.classList?.contains("cfly")))) return;
    for (let i = 0; i < 38; i++) faisca(px, py, (Math.random() - 0.5) * 190, -60 - Math.random() * 190, 600 + Math.random() * 700, Math.random() * 180);
  });
  if (quer("faiscas")) olhaFoto.observe(document.body, { childList: true });

  /* ---------- prende no topo da loja ---------- */
  // Ficam dentro do cabeçalho para andar com ele. São os últimos filhos, então o React da loja não esbarra neles.
  const logo = document.querySelector("header button > img[src*='358']")?.parentElement, linha = logo?.parentElement;
  document.head.appendChild(css);
  let larg = 0;
  const f = document.createElement("div");
  f.className = "cv-varal";
  const medir = () => {
    const w = document.documentElement.clientWidth;
    if (!linha.offsetWidth || w === larg) return; // cabeçalho encolhido: mede quando voltar
    larg = w;
    f.innerHTML = varal(w);
  };
  const olhaLinha = new ResizeObserver(() => medir());
  if (linha) {
    linha.style.position = logo.style.position = "relative";
    if (quer("chapeu")) logo.insertAdjacentHTML("beforeend", CHAPEU);
    if (quer("bandeirinhas")) { linha.appendChild(f); medir(); olhaLinha.observe(linha); }
  }
  // o foguetinho passa toda vez que a página abre ou é atualizada (Fernando, 24/12); não repete ao navegar pela loja
  if (!voou) { voou = true; voar(); }

  return () => {
    ligado = false;
    olhaLinha.disconnect(); olhaFoto.disconnect();
    document.removeEventListener("pointerdown", toque, true);
    document.querySelectorAll(".cv-varal,.cv-chapeu,.cv-voo,.cv-bit").forEach((e) => e.remove());
    if (linha) linha.style.position = logo.style.position = "";
    css.remove();
  };
}
