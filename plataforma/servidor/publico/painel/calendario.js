/* "Escolher datas" dos filtros por data do painel (Fernando, 02/01/2027: "esse filtro por data tá meio bugado"; desenho e "Construir nos quatro filtros" no mesmo dia).
   Uma janela só para Pedidos, Vendas, Contas em aberto e Clientes, aberta por cima do que estiver na tela: nada muda até tocar em "Ver".
   Cada tela se inscreve em CAL.t["seletor do botão Escolher datas"] = () => ({onde, de, ate, max, conta(de,ate) => texto do botão, ok(de,ate)}).
   Este arquivo põe CAL.tx (o período curto, para o botão e as etiquetas) e CAL.volta (voltar do aparelho). Sem ele, CAL.tx não existe e as telas seguem com os dois campos de data antigos. */
(() => {
"use strict";
const { CAL, I } = window.__painel, MN = ["janeiro", "fevereiro", "março", "abril", "maio", "junho", "julho", "agosto", "setembro", "outubro", "novembro", "dezembro"];
const iso = (d) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`, dt = (s) => new Date(...s.split("-").map((x, i) => i === 1 ? x - 1 : +x), 12);
const hoje = () => iso(new Date()), mais = (s, n) => { const d = dt(s); d.setDate(d.getDate() + n); return iso(d); }, mesDe = (s) => s.slice(0, 7), mesMais = (m, n) => { const [a, b] = m.split("-"); return mesDe(iso(new Date(+a, b - 1 + n, 1, 12))); };
const fimMes = (m) => mais(mesMais(m, 1) + "-01", -1), dias = (a, b) => Math.round((dt(b) - dt(a)) / 864e5) + 1;
// o ano só aparece em data distante: "28/12 a 02/01" não deixa dúvida
const cu = (s) => s.slice(8) + "/" + s.slice(5, 7) + (Math.abs(dias(s, hoje())) < 300 ? "" : "/" + s.slice(2, 4)), ext = (s) => `${+s.slice(8)} ${MN[s.slice(5, 7) - 1].slice(0, 3)} ${s.slice(0, 4)}`;
CAL.tx = (a, b) => !a && !b ? "Escolher datas" : !a ? "até " + cu(b) : !b ? "desde " + cu(a) : a === b ? cu(a) : `${cu(a)} a ${cu(b)}`;

let C = null, cx = null, pulo = false; // C: a janela aberta {c: dados da tela, sel, a, b, f: qual ponta o próximo toque põe, m: mês à vista}
const largo = () => innerWidth > 860, vira = (m) => C.c.max && m > mesDe(C.c.max) ? mesDe(C.c.max) : m;
function atalhos() {
  const h = hoje(), m = mesDe(h), p = mesMais(m, -1);
  return [["7 dias", mais(h, -6), h], ["30 dias", mais(h, -29), h], ["Este mês", m + "-01", C.c.max ? h : fimMes(m)], ["Mês passado", p + "-01", fimMes(p)]];
}
function mes(m, esq, dir) {
  const h = hoje(), { a, b } = C, z = b || a, [an, ms] = m.split("-"), n = +fimMes(m).slice(8), fora = C.c.max && m >= mesDe(C.c.max);
  let g = "<span></span>".repeat(dt(m + "-01").getDay());
  for (let d = 1; d <= n; d++) {
    const k = m + "-" + String(d).padStart(2, "0"), ini = k === a, fim = k === z && a, c = ini && fim ? "i s" : ini ? "i" : fim ? "e" : a && k > a && k < z ? "m" : "";
    g += `<span class="${c}"><button data-cd="${k}" class="${k === h ? "h" : ""}" ${C.c.max && k > C.c.max ? "disabled" : ""} aria-label="${d} de ${MN[ms - 1]} de ${an}${k === h ? ", hoje" : ""}" aria-pressed="${!!c}">${d}</button></span>`;
  }
  // o nome do mês é uma lista: chegar num mês distante sem tocar muitas vezes na seta
  let op = ""; const ult = C.c.max ? mesDe(C.c.max) : mesMais(mesDe(h), 12); let pri = mesMais(mesDe(h), -60); if (m < pri) pri = m; for (let x = ult < m ? m : ult; x >= pri; x = mesMais(x, -1)) op += `<option value="${x}" ${x === m ? "selected" : ""}>${MN[x.slice(5) - 1]} de ${x.slice(0, 4)}</option>`;
  return `<div><div class="calm">${esq ? `<button class="r" data-cm="-1" aria-label="Mês anterior">${I("chev")}</button>` : "<i></i>"}<label><b>${MN[ms - 1]} de ${an}</b>${I("chev")}<select data-cs="${dir && !esq ? 1 : 0}" aria-label="Escolher o mês">${op}</select></label>${dir ? `<button data-cm="1" aria-label="Próximo mês" ${fora ? "disabled" : ""}>${I("chev")}</button>` : "<i></i>"}</div><div class="calg">${["D", "S", "T", "Q", "Q", "S", "S"].map((x) => `<small aria-hidden="true">${x}</small>`).join("")}${g}</div></div>`;
}
function desenha(foco) {
  const { a, b, f, c } = C, d2 = largo(), at = atalhos(), n = a ? dias(a, b || a) : 0;
  const ponta = (k, l, v, vz) => `<button data-cf="${k}" class="${f === k && (k === "ate" || !a || C.fx) ? "a" : ""} ${v ? "" : "v"}"><small>${l}</small><b>${v ? ext(v) : vz}</b></button>`;
  cx.querySelector(".cal").innerHTML = `<div class="calat">${at.map(([l, x, y], i) => `<button data-ca="${i}" class="${x === a && y === b ? "on" : ""}" aria-pressed="${x === a && y === b}">${l}</button>`).join("")}</div>
<div class="calp">${ponta("de", "De", a, "Toque no dia")}${ponta("ate", "Até", b, a ? "Toque no último dia" : "—")}</div>
<div class="calms">${d2 ? mes(mesMais(C.m, -1), 1, 0) + mes(C.m, 0, 1) : mes(C.m, 1, 1)}</div>
<p class="cald" role="status">${!a ? "Toque no primeiro dia." : !b ? "Só esse dia? Já pode tocar em Ver." : `<b>${n} dia${n === 1 ? "" : "s"}</b> escolhido${n === 1 ? "" : "s"}`}</p>`;
  cx.querySelector(".pdz").hidden = !a; cx.querySelector("[data-cok]").textContent = c.conta(a, b || a);
  if (foco) cx.querySelector(foco)?.focus({ preventScroll: true });
}
function abre(c, sel) {
  const de = c.de || (c.ate ? c.ate : ""), ate = c.ate || (c.de ? c.max || c.de : ""); // período só com uma ponta, feito nos campos antigos
  C = { c, sel, a: de, b: ate, f: "de" }; C.m = vira(mesDe(ate || hoje()));
  cx = document.createElement("div"); cx.className = "sheet calx";
  cx.innerHTML = `<div role="dialog" aria-modal="true" aria-label="Escolher datas"><button class="grab" data-cv aria-label="Fechar"></button><div class="sh"><button class="cjb" data-cv aria-label="Voltar">${I("back")}</button><div class="cjh"><h2>Escolher datas</h2><small></small></div><button class="pdz" data-cl>Limpar</button></div><div class="sbody cal"></div><div class="sfoot"><button class="cjo" data-cv>Voltar</button><button class="cjo a" data-cok></button></div></div>`;
  cx.querySelector(".cjh small").textContent = c.onde; document.body.append(cx); arrasta(cx); desenha();
  // voltar do aparelho fecha só esta janela: um passo a mais no histórico, tirado ao fechar
  history.pushState({ ...history.state, cal: 1 }, ""); cx.querySelector("[data-cv]").focus({ preventScroll: true });
}
// puxar pela barrinha ou pelo título fecha, como nas outras janelas. O gesto não chega à página, que fecharia a janela de baixo
function arrasta(x) {
  const box = x.firstChild; let g = null;
  x.addEventListener("pointerdown", (e) => { e.stopPropagation(); if (largo() || !e.target.closest(".grab,.sh") || e.target.closest("button:not(.grab)")) return; g = { y: e.clientY, id: e.pointerId, d: 0 }; e.target.setPointerCapture?.(e.pointerId); box.style.transition = "none"; });
  x.addEventListener("pointermove", (e) => { if (!g || e.pointerId !== g.id) return; g.d = Math.max(0, e.clientY - g.y); box.style.transform = `translateY(${g.d}px)`; });
  const fim = () => { if (!g) return; const d = g.d; g = null; box.style.transition = ""; if (d <= 90) { box.style.transform = ""; return; } box.style.transform = "translateY(100%)"; setTimeout(() => { if (cx === x) fecha(); }, 180); };
  x.addEventListener("pointerup", fim); x.addEventListener("pointercancel", fim);
}
function fecha(peloVoltar) {
  const s = C.sel; cx.remove(); C = cx = null;
  if (!peloVoltar && history.state?.cal) { pulo = true; history.back(); }
  document.querySelector(s)?.focus({ preventScroll: true });
}
function toca(k) {
  const { a, b, f } = C;
  if (f === "ate" && a) { if (k < a) { C.a = k; C.b = a; } else C.b = k; C.f = "de"; }
  else { C.a = k; C.b = C.fx && b && k <= b ? b : ""; C.f = C.b ? "de" : "ate"; }
  C.fx = false; desenha(`[data-cd="${k}"]`);
}
// na janela (antes de document): as telas têm os próprios ouvintes, e o botão "Escolher datas" não pode chegar neles
addEventListener("click", (e) => {
  const t = e.target.closest?.("button"), d = t?.dataset;
  if (!C) { const sel = t && Object.keys(CAL.t).find((s) => t.matches(s)), c = sel && CAL.t[sel](); if (c) { e.preventDefault(); e.stopImmediatePropagation(); abre(c, sel); } return; }
  if (e.target === cx) { e.stopImmediatePropagation(); return fecha(); }
  if (!cx.contains(e.target)) return;
  e.stopImmediatePropagation(); if (!d) return;
  if (d.cv !== undefined) return fecha();
  if (d.cl !== undefined) { C.a = C.b = ""; C.f = "de"; C.fx = false; return desenha('[data-cf="de"]'); }
  if (d.ca) { const [, a, b] = atalhos()[d.ca]; Object.assign(C, { a, b, f: "de", fx: false, m: vira(mesDe(b)) }); return desenha(`[data-ca="${d.ca}"]`); }
  if (d.cf) { if (d.cf === "ate" && !C.a) return; C.f = d.cf; C.fx = true; const v = d.cf === "ate" ? C.b : C.a; if (v && !largo()) C.m = mesDe(v); return desenha(`[data-cf="${d.cf}"]`); }
  if (d.cm) { C.m = vira(mesMais(C.m, +d.cm)); return desenha(`[data-cm="${d.cm}"]`); }
  if (d.cd) return toca(d.cd);
  if (d.cok !== undefined) { const { c, a, b } = C; fecha(); c.ok(a, b || a); }
}, true);
addEventListener("change", (e) => { if (!C || !cx.contains(e.target)) return; e.stopImmediatePropagation(); const s = e.target.dataset.cs; if (s === undefined) return; C.m = vira(largo() && !+s ? mesMais(e.target.value, 1) : e.target.value); desenha(`[data-cs="${s}"]`); }, true);
addEventListener("keydown", (e) => {
  if (!C) return;
  if (e.key === "Escape") { e.preventDefault(); e.stopImmediatePropagation(); return fecha(); }
  const k = document.activeElement?.dataset?.cd, n = { ArrowLeft: -1, ArrowRight: 1, ArrowUp: -7, ArrowDown: 7 }[e.key];
  if (k && n) { e.preventDefault(); e.stopImmediatePropagation(); const x = mais(k, n); if (C.c.max && x > C.c.max) return; if (!cx.querySelector(`[data-cd="${x}"]`)) C.m = vira(mesMais(C.m, n < 0 ? -1 : 1)); return desenha(`[data-cd="${x}"]`); }
  if (e.key === "Tab") { const L = [...cx.querySelectorAll("button:not([disabled]):not([hidden]),select")], i = L.indexOf(document.activeElement); if (i < 0 || (e.shiftKey ? i === 0 : i === L.length - 1)) { e.preventDefault(); L[e.shiftKey ? L.length - 1 : 0].focus(); } }
}, true);
// a página pergunta antes de tratar o voltar do aparelho: true = era desta janela
CAL.volta = () => { if (pulo) { pulo = false; return true; } if (C) { fecha(true); return true; } return false; };
let lg = largo(); addEventListener("resize", () => { if (lg !== largo()) { lg = largo(); if (C) desenha(); } });

document.head.insertAdjacentHTML("beforeend", `<style>
.calx{z-index:70}.calx .sh{touch-action:none}.calx>div{background:#fff}.calx .sh .cjh{flex:1;min-width:0}.calx .pdz{flex:none;min-height:44px;padding:0 4px 0 10px;border:0;background:none;font:600 15.5px Inter,sans-serif;color:#1d4ed8;cursor:pointer}.calx .pdz[hidden]{display:none}.cal button{cursor:pointer}.sheet .sbody.cal{padding:14px 16px 6px}
.calat{display:flex;gap:8px;overflow-x:auto;scrollbar-width:none;margin:0 -16px 14px;padding:0 16px}.calat::-webkit-scrollbar{display:none}.calat button{flex:1 0 auto;min-height:44px;padding:0 12px;border:0;border-radius:22px;background:#fff;box-shadow:0 0 0 1px #dcdce2 inset;font:600 14px Inter,sans-serif;color:#16161a}.calat .on{background:#16161a;color:#fff;box-shadow:none}
.calp{display:grid;grid-template-columns:1fr 1fr;border-radius:14px;box-shadow:0 0 0 1px #dcdce2 inset;margin:0 0 12px}.calp button{padding:9px 14px;min-width:0;min-height:58px;border:0;background:none;text-align:left}.calp small{display:block;font:500 12.5px Inter,sans-serif;color:#5b5b64}.calp b{font:650 16px Inter,sans-serif;color:#16161a}.calp .v b{color:#6d6d77;font-weight:500;font-size:15px}.calp .a{box-shadow:0 0 0 2px #1d4ed8 inset;border-radius:14px}
.calms{display:grid;gap:28px}.calm{display:flex;align-items:center;justify-content:space-between;height:48px}.calm b{font:700 17px Inter,sans-serif;color:#16161a}.calm>button,.calm>i{width:44px;height:44px;border:0;border-radius:13px;background:#f1f3f8;color:#1d4ed8;display:grid;place-items:center}.calm>i{background:none}.calm .r{transform:rotate(180deg)}.calm button:disabled{color:#c3c3cb;cursor:default}.calm button svg{width:20px;height:20px;stroke-width:2.3}
.calm label{position:relative;display:flex;align-items:center;gap:5px;height:44px;padding:0 8px;border-radius:10px}.calm label>svg{width:15px;height:15px;transform:rotate(90deg);color:#5b5b64;stroke-width:2.4}.calm select{position:absolute;inset:0;width:100%;height:100%;opacity:0;font-size:16px;cursor:pointer}.calm label:focus-within{box-shadow:0 0 0 2px #1d4ed8}
.calg{min-height:308px;align-content:start;display:grid;grid-template-columns:repeat(7,1fr);row-gap:3px;text-align:center}.calg small{font:600 12.5px/26px Inter,sans-serif;color:#5b5b64}.calg span{height:44px;display:grid;place-items:center;min-width:0}.calg button{width:44px;max-width:100%;height:44px;padding:0;border:0;background:none;border-radius:50%;font:500 16.5px Inter,sans-serif;color:#16161a}.calg button:disabled{color:#b9b9c2;cursor:default}.calg .h{box-shadow:0 0 0 1.5px #1d4ed8 inset;color:#1d4ed8;font-weight:700}
.calg .m{background:#e3ecff}.calg .i{background:linear-gradient(90deg,transparent 50%,#e3ecff 50%)}.calg .e{background:linear-gradient(90deg,#e3ecff 50%,transparent 50%)}.calg .s{background:none}.calg :is(.i,.e) button{background:#1d4ed8;color:#fff;font-weight:700;box-shadow:none}.calg .m:nth-child(7n+1){border-radius:22px 0 0 22px}.calg .m:nth-child(7n){border-radius:0 22px 22px 0}
.cald{text-align:center;font:500 14px/20px Inter,sans-serif;color:#5b5b64;margin:10px 0 4px}.cald b{color:#16161a}
@media(hover:hover){.calg button:not(:disabled):hover{background:#f1f3f8}.calg .m button:hover{background:#cfdcff}.calg :is(.i,.e) button:hover{background:#1d4ed8}}
@media(min-width:861px){.sheet.calx>div{width:min(100%,760px);max-height:96vh}.calms{grid-template-columns:1fr 1fr}.calat button{flex:none;padding:0 18px}}
@supports(-webkit-touch-callout:none){input.in:is([type=date],[type=time],[type=datetime-local]){-webkit-appearance:none;appearance:none;min-width:0;max-width:100%}input.in::-webkit-date-and-time-value{text-align:left;margin:0}label.f{min-width:0}.g2:has(>label>input[type=datetime-local]){grid-template-columns:minmax(0,1fr);gap:0}}</style>`);
// .calg tem sempre a altura de seis semanas: as setas não saem do lugar ao trocar de mês.
// O @supports acima é só iPhone e iPad: lá o campo de data tem largura própria e passava do espaço ao lado do outro.
})();
