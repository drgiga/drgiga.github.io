// Tema de Carnaval da loja (24/12/2026, pedido do Fernando; painel: Configurar > Temas da loja).
// Só enfeite: nada aqui recebe toque nem muda produto, preço, carrinho ou pedido. A loja só baixa este arquivo com o tema ligado
// (src/temas.ts), depois de já ter aberto. Quem pede menos movimento no aparelho vê só o que é parado (fitas e máscara).
// ligar({ efeitos }) -> função que tira tudo.
let voou = false; // vale enquanto a página está aberta: voltar da página do parceiro religa o tema
export function ligar({ efeitos = {} } = {}) {
  const quer = (k) => efeitos[k] !== false;
  let ligado = true;
  const CORES = ["#ff2d46", "#ffd21f", "#1f7bff", "#16b85c"];
  const calmo = () => matchMedia("(prefers-reduced-motion: reduce)").matches;
  const css = document.createElement("style");
  css.textContent = `
.cv-fitas{position:absolute;z-index:-1;top:0;left:50%;width:100vw;height:74px;transform:translateX(-50%);pointer-events:none;overflow:hidden}
.cv-mascara{position:absolute;z-index:1;max-width:none;left:-31px;top:-6px;width:48px;pointer-events:none;overflow:visible}
.cv-voo{position:fixed;left:0;top:0;z-index:31;pointer-events:none;will-change:transform}
.cv-bit{position:fixed;left:0;top:0;z-index:31;pointer-events:none;will-change:transform,opacity}
@media(min-width:640px){.cv-mascara{left:-41px;top:-6px;width:59px}}`;

  /* ---------- fitas penduradas embaixo do letreiro ---------- */
  // Em cima dos botões do topo a fita é curta, para não passar por trás do desenho deles.
  function fitas(largura, linha) {
    const topo = linha.getBoundingClientRect().top;
    const bts = [...linha.querySelectorAll("button")].map((b) => b.getBoundingClientRect());
    const meio = largura / 2, livre = largura < 640 ? 74 : 100;
    const passo = largura < 640 ? 15 : 21;
    let s = "", i = 0;
    for (let x = 7; x < largura; x += passo, i++) {
      const d = Math.abs(x - meio);
      if (d < livre) continue;
      const b = bts.find((q) => x > q.left - 7 && x < q.right + 7), max = b ? b.top - topo - 3 : 99;
      const cor = CORES[i % 4], h = Math.min([30, 18, 38, 24, 13.5, 33][i % 6], max);
      if (i % 3 === 2) {
        // serpentina: espiral vista de lado
        let p = `M${x} 0`;
        for (let y = 0, l = 1; y + 5 <= Math.min(h + 12, max); y += 5, l = -l) p += `q${l * 5} 2.5 0 5`;
        s += `<path d="${p}" fill="none" stroke="${cor}" stroke-width="2.8" stroke-linecap="round"/>`;
      } else {
        // fita de cetim com a ponta em bico
        s += `<path d="M${x - 3.5} 0q-2.5 ${h / 3} 0 ${h * 0.6}t0 ${h * 0.4}l3.5-4 3.5 4q2.5-${h * 0.2} 0-${h * 0.4}t0-${h * 0.6}z" fill="${cor}"/>`;
      }
    }
    return `<svg width="${largura}" height="74" aria-hidden="true">${s}</svg>`;
  }

  /* ---------- máscara com penas, na ponta da logo ---------- */
  const pena = (ang, cor, alt) =>
    `<g transform="rotate(${ang} 50 62)"><path d="M50 62C${39} ${62 - alt * 0.45} 42 ${62 - alt * 0.9} 50 ${62 - alt}C58 ${62 - alt * 0.9} 61 ${62 - alt * 0.45} 50 62Z" fill="${cor}"/><path d="M50 60V${70 - alt}" stroke="#fff" stroke-opacity=".55" stroke-width="1.4"/></g>`;
  const MASCARA = `<svg class="cv-mascara" viewBox="0 0 100 100" aria-hidden="true"><g transform="rotate(-14 50 60)">
${pena(-52, CORES[2], 50)}${pena(52, CORES[2], 50)}${pena(-35, CORES[3], 57)}${pena(35, CORES[3], 57)}${pena(-17, CORES[1], 61)}${pena(17, CORES[1], 61)}${pena(0, CORES[0], 66)}
<path d="M50 60C40 50 20 48 3 55C5 78 16 90 30 88C41 87 45 78 50 77C55 78 59 87 70 88C84 90 95 78 97 55C80 48 60 50 50 60Z" fill="#8b1fd1" stroke="#ffd21f" stroke-width="4" stroke-linejoin="round"/>
<path d="M16 69C22 60 36 61 41 71C34 78 22 78 16 69ZM84 69C78 60 64 61 59 71C66 78 78 78 84 69Z" fill="#000" stroke="#ffd21f" stroke-width="2.2"/>
<circle cx="50" cy="62" r="5" fill="#ffd21f"/></g></svg>`;

  /* ---------- sombrinha de frevo: cúpula de 8 gomos girando ---------- */
  function desenhar(c, R, giro) {
    const N = 8, inc = 0.5, se = Math.sin(inc), ce = Math.cos(inc), ab = 1.28;
    const P = (u, a) => {
      const r = Math.sin(u * ab) * R, z = Math.cos(u * ab) * R;
      return [r * Math.cos(a), -z * ce + r * Math.sin(a) * se];
    };
    const base = P(0, 0)[1];
    // cabo
    c.lineCap = "round";
    c.strokeStyle = "#e9e9ee"; c.lineWidth = R * 0.06;
    c.beginPath(); c.moveTo(0, base); c.lineTo(0, R * 0.72); c.stroke();
    c.strokeStyle = "#ff2d46"; c.lineWidth = R * 0.12;
    c.beginPath(); c.moveTo(0, R * 0.52); c.lineTo(0, R * 0.74); c.stroke();
    const gomos = [];
    for (let i = 0; i < N; i++) gomos.push([i, giro + (i * 2 * Math.PI) / N]);
    const prof = (a) => Math.sin(a + Math.PI / N);
    gomos.sort((a, b) => prof(a[1]) - prof(b[1]));
    for (const [i, a] of gomos) {
      const L = (2 * Math.PI) / N, m = a + L / 2;
      c.beginPath();
      c.moveTo(...P(0, a));
      for (let k = 1; k <= 6; k++) c.lineTo(...P(k / 6, a));
      for (let k = 1; k <= 6; k++) c.lineTo(...P(1 - 0.12 * Math.sin((k / 6) * Math.PI), a + (L * k) / 6));
      for (let k = 5; k >= 0; k--) c.lineTo(...P(k / 6, a + L));
      c.closePath();
      c.fillStyle = CORES[i % 4]; c.fill();
      // luz vinda de cima, à esquerda
      const luz = Math.cos(m - 2.5);
      c.fillStyle = luz > 0 ? `rgba(255,255,255,${luz * 0.24})` : `rgba(0,0,0,${-luz * 0.32})`;
      c.fill();
      c.strokeStyle = "rgba(255,255,255,.75)"; c.lineWidth = Math.max(0.8, R * 0.018); c.stroke();
      // fitinha na ponta da vareta
      if (Math.sin(a) > -0.35) {
        const [x, y] = P(1, a);
        c.strokeStyle = CORES[(i + 1) % 4]; c.lineWidth = R * 0.05;
        c.beginPath(); c.moveTo(x, y); c.quadraticCurveTo(x - R * 0.1, y + R * 0.1, x - R * 0.04, y + R * 0.22); c.stroke();
      }
    }
    c.fillStyle = "#ffd21f";
    c.beginPath(); c.arc(0, base - R * 0.05, R * 0.07, 0, 7); c.fill();
  }

  // O giro é desenhado uma vez, em 24 quadros lado a lado, um por vez para não travar. Depois quem move tudo é a placa de vídeo:
  // nada de conta por quadro. Meia volta basta, porque as 4 cores se repetem.
  function voar() {
    if (calmo() || !ligado || !quer("sombrinha")) return;
    const W = innerWidth, R = W < 640 ? 44 : 62, lado = R * 3, Q = 24, dpr = Math.min(devicePixelRatio || 1, 2);
    const caixa = document.createElement("div"), tira = document.createElement("canvas"), tela = document.createElement("canvas");
    caixa.className = "cv-voo"; caixa.setAttribute("aria-hidden", "true");
    caixa.style.cssText = `width:${lado}px;height:${lado}px;overflow:hidden;transform:translateX(-999px)`;
    tira.width = lado * Q * dpr; tira.height = lado * dpr;
    const c = tira.getContext("2d");
    let q = 0;
    const quadro = () => {
      if (!ligado) return;
      c.setTransform(dpr, 0, 0, dpr, (q * lado + lado / 2) * dpr, (lado / 2 + R * 0.25) * dpr);
      desenhar(c, R, (q / Q) * Math.PI);
      ++q < Q ? requestAnimationFrame(quadro) : partir();
    };
    // Na tela vai só um quadro pequeno, copiado da tira a cada troca: a tira inteira na tela pesava no celular simples (24/12).
    tela.width = tela.height = lado * dpr;
    tela.style.cssText = `display:block;width:${lado}px;height:${lado}px`;
    const t = tela.getContext("2d");
    let k = 0;
    const girar = () => { t.clearRect(0, 0, tela.width, tela.height); t.drawImage(tira, -(k++ % Q) * lado * dpr, 0); };
    const partir = () => {
      girar();
      const giro = setInterval(() => (caixa.isConnected ? girar() : clearInterval(giro)), 880 / Q);
      caixa.appendChild(tela); document.body.appendChild(caixa);
      const dur = W < 640 ? 4200 : 5600, pos = [], N = 40;
      for (let i = 0; i <= N; i++) {
        const p = i / N, r = p * Math.PI * 5;
        const x = -lado + p * (W + lado), y = 70 - Math.abs(Math.sin(r)) * 34 + Math.sin(p * Math.PI) * 10;
        pos.push({ transform: `translate3d(${x}px,${y}px,0) rotate(${0.12 + Math.sin(r) * 0.24}rad)` });
        if (i % 4 === 2) papel(x + lado / 2, y + lado * 0.6, (Math.random() - 0.7) * 40, 90 + Math.random() * 50, 1300, 0, p * dur);
      }
      caixa.animate(pos, { duration: dur }).onfinish = () => caixa.remove();
    };
    quadro();
  }

  /* ---------- confete ---------- */
  let nBit = 0;
  function papel(x, y, dx, dy, dur, sobe = 0, espera = 0) {
    const b = document.createElement("i"), tipo = nBit++ % 3;
    b.className = "cv-bit";
    b.style.cssText = `width:${tipo ? 7 : 5}px;height:${tipo ? 7 : 13}px;margin:-20px 0 0 -20px;background:${CORES[nBit % 4]};border-radius:${tipo === 1 ? "50%" : "1.5px"}`;
    document.body.appendChild(b);
    const g = (Math.random() - 0.5) * 900;
    b.animate([
      { transform: `translate(${16 + x}px,${16 + y}px) scale(.4)`, opacity: 1, easing: "cubic-bezier(.1,.7,.4,1)" },
      { transform: `translate(${16 + x + dx * 0.7}px,${16 + y - sobe}px) rotate(${g * 0.5}deg)`, opacity: 1, offset: 0.35, easing: "cubic-bezier(.5,0,.8,.6)" },
      { transform: `translate(${16 + x + dx}px,${16 + y + dy}px) rotate(${g}deg)`, opacity: 0 },
    ], { duration: dur, delay: espera, fill: "forwards" }).onfinish = () => b.remove();
  }
  // Solta no botão tocado, quando a foto do produto sai voando (.cfly): o carrinho abre logo depois, por cima, e continua limpo.
  let px = 0, py = 0;
  const toque = (e) => { px = e.clientX; py = e.clientY; };
  document.addEventListener("pointerdown", toque, true);
  const olhaFoto = new MutationObserver((ms) => {
    if (calmo() || !ms.some((m) => [...m.addedNodes].some((n) => n.classList?.contains("cfly")))) return;
    for (let i = 0; i < 32; i++) papel(px, py, (Math.random() - 0.5) * 300, 40 + Math.random() * 120, 700 + Math.random() * 400, 40 + Math.random() * 150);
  });
  if (quer("confete")) olhaFoto.observe(document.body, { childList: true });

  /* ---------- prende no topo da loja ---------- */
  // Ficam dentro do cabeçalho para andar com ele. São os últimos filhos, então o React da loja não esbarra neles.
  const logo = document.querySelector("header button > img[src*='358']")?.parentElement, linha = logo?.parentElement;
  document.head.appendChild(css);
  let larg = 0;
  const f = document.createElement("div");
  f.className = "cv-fitas";
  const medir = () => {
    const w = document.documentElement.clientWidth;
    if (!linha.offsetWidth || w === larg) return; // cabeçalho encolhido: mede quando voltar
    larg = w;
    f.innerHTML = fitas(w, linha);
  };
  const olhaLinha = new ResizeObserver(() => medir());
  if (linha) {
    linha.style.position = logo.style.position = "relative";
    if (quer("mascara")) logo.insertAdjacentHTML("beforeend", MASCARA);
    if (quer("fitas")) { linha.appendChild(f); medir(); olhaLinha.observe(linha); }
  }
  // a sombrinha passa toda vez que a página abre ou é atualizada (Fernando, 24/12); não repete ao navegar pela loja
  if (!voou) { voou = true; voar(); }

  return () => {
    ligado = false;
    olhaLinha.disconnect(); olhaFoto.disconnect();
    document.removeEventListener("pointerdown", toque, true);
    document.querySelectorAll(".cv-fitas,.cv-mascara,.cv-voo,.cv-bit").forEach((e) => e.remove());
    if (linha) linha.style.position = logo.style.position = "";
    css.remove();
  };
}
