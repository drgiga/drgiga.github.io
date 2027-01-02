/* Financeiro > Vendas: site e Olist (era "O que entrou" até 01/01; Fernando, 30/12): de onde veio (Total, Site, Olist) e um "Filtrar" só, os dois abrem ao tocar.
   Site = pagamento recebido, pela data do pagamento. Olist = venda feita, pela data da venda, sem cancelada nem marketplace; taxa e data em
   que o dinheiro cai ficam no Olist. A venda do Olist que é o mesmo pedido do site já vem de fora (vendasOlist, no servidor).
   Fica fora da página pelo limite de peso; a página chama por FIN {on, tela, abre, imprime, csv} e empresta as funções em FIN.p. */
(() => {
"use strict";
const FIN = window.__painel.FIN, { toast } = window.__painel, { $, I, S, brl, buscaTem, diaLocal, diaMenos, esc, fieldErr, bl, maisT, fnCts, fnCtPad, fnGrp, fnNum, fnRecs, maisBt, norm, csvR, planilha, rcDataBR, rcSaldo, render, rolTo, sheet, aReceber, fnItens, fnFiltra, fnVl } = FIN.p(), { CAL } = window.__painel;
const NOME = "O que entrou", LIM = 60, FM = { pix: "Pix", car: "Cartão", din: "Dinheiro", out: "Outras" }, IC = { pix: "qr", car: "pagamento", din: "money", out: "money" };
const PER = [["hoje", "Hoje"], ["ontem", "Ontem"], ["7", "7 dias"], ["mes", "Este mês"], ["int", "Escolher datas"]];
const novo = () => ({ or: "", op: "", q: "hoje", de: "", ate: "", fm: "", ct: "", v0: "", v1: "", mais: false });
let E = novo();
// o nome na tela (Fernando, 01/01); NOME segue por dentro. Loja sem Olist: só "Vendas"
const titulo = () => S.temOl || (S.pedOl || []).length ? "Vendas: site e Olist" : "Vendas";

function itens() {
  const site = fnRecs().filter((r) => !r.desf).map((r) => ({ r, p: (S.pedidos || []).find((x) => x.n == r.n) })).filter((x) => !x.p?.teste)
    .map(({ r, p }) => ({ o: "s", id: r.id, n: r.n, cli: p?.cli || "Cliente", v: r.v, em: r.em, dia: r.em.slice(0, 10), hora: r.em.slice(11, 16), fm: fnGrp(r.f), ct: r.conta || fnCtPad(r.f) }));
  const olist = (S.pedOl || []).filter((p) => !p.mkt && p.st !== 5 && p._em).map((p) => {
    const d = new Date(p._em), hora = d.toTimeString().slice(0, 5);
    // sem hora no Olist, o quando vem só com a data
    return { o: "o", id: p.id, n: p.n, cli: p.cli, v: p.tot, dia: diaLocal(d), em: diaLocal(d) + "T" + hora, hora: /\d{2}:\d{2}/.test(p.quando || "") ? hora : "", fm: { pix: "pix", cartao: "car", dinheiro: "din" }[p._forma] || "out", forma: p.pag, pdv: p.or === "PDV" };
  });
  return site.concat(olist).sort((a, b) => b.em.localeCompare(a.em));
}
const faixa = () => { const h = diaLocal(); if (E.q === "hoje") return [h, h]; if (E.q === "ontem") return [diaMenos(1), diaMenos(1)]; if (E.q === "7") return [diaMenos(6), h]; if (E.q === "60") return [diaMenos(LIM - 1), h]; if (E.q === "mes") return [h.slice(0, 8) + "01", h];
  const [a, b] = [E.de, E.ate]; return a && b && a > b ? [b, a] : [a || "0000-00-00", b || "9999-99-99"]; };
const val = (t) => { const v = String(t).trim().replace(/\./g, "").replace(",", "."); return /^\d+(\.\d{1,2})?$/.test(v) ? Math.round(+v * 100) : null; };
/** Baixar planilha: o que está na tela, e só isso. */
function csv() {
  const L = daOrigem(base(), E.or); if (!L.length) return toast("Nenhuma venda na tela para baixar");
  planilha("vendas", [["Data", "Hora", "Cliente", "Número", "Origem", "O que é", "Forma", "Conta", "Valor"], ...L.map((x) => [rcDataBR(x.dia), x.hora, x.cli, x.n, x.o === "s" ? "Site" : x.pdv ? "Olist PDV" : "Olist", x.o === "s" ? "Recebido" : "Vendido", x.fm === "out" ? x.forma || "Não informada" : FM[x.fm], x.ct || "", csvR(x.v)])], vendas(L) + " na planilha");
}
/** Todos os filtros, menos a origem: o menu mostra o valor de cada uma. */
function base() {
  const [a, b] = faixa(), q = norm(S.rcQ || ""), v0 = val(E.v0), v1 = val(E.v1);
  return itens().filter((x) => x.dia >= a && x.dia <= b && (!q || buscaTem(norm(x.n + " " + x.cli), q)) && (!E.fm || x.fm === E.fm) && (v0 == null || x.v >= v0) && (v1 == null || x.v <= v1));
}
const daOrigem = (L, or) => L.filter((x) => (!or || x.o === or) && (!E.ct || or !== "s" || x.ct === E.ct));
const soma = (L) => L.reduce((a, x) => a + x.v, 0);
// pedido pago em duas vezes são dois recebimentos e uma venda só
const vendas = (L) => { const n = new Set(L.map((x) => x.o + x.n)).size; return n + (n === 1 ? " venda" : " vendas"); };
const dm = (d) => rcDataBR(d).slice(0, 5);
const intTxt = () => { const [a, b] = faixa(); return CAL.tx && E.de && E.ate ? CAL.tx(a, b) : !E.de && !E.ate ? "todas as datas" : !E.de ? "até " + dm(b) : !E.ate ? "desde " + dm(a) : a === b ? dm(a) : `${dm(a)} a ${dm(b)}`; };
const quando = (tot) => ({ hoje: tot ? "de hoje" : "hoje", ontem: tot ? "de ontem" : "ontem", 7: tot ? "dos 7 dias" : "em 7 dias", 60: tot ? "dos 60 dias" : "em 60 dias", mes: tot ? "deste mês" : "neste mês" })[E.q] || (tot ? "· " : "") + intTxt();
const tags = () => [E.q !== "hoje" && ["q", E.q === "int" ? intTxt() : E.q === "60" ? "60 dias" : PER.find((x) => x[0] === E.q)[1]], E.fm && ["fm", FM[E.fm]], E.ct && ["ct", E.ct],
  (val(E.v0) != null || val(E.v1) != null) && ["v", `${brl(val(E.v0) || 0)} a ${val(E.v1) != null ? brl(val(E.v1)) : "…"}`]].filter(Boolean);
const grade = (L) => Object.keys(FM).map((k) => [k, soma(L.filter((x) => x.fm === k))]).filter(([k, v]) => k !== "out" || v);

const ORI = [["", "Total", "Site e Olist juntos"], ["s", "Site", "Pago no site ou pelo WhatsApp"], ["o", "Olist", "PDV e vendas digitadas"]];
const menu = (B) => `<div class="fem" role="group" aria-label="De onde veio">${ORI.map(([k, l, d]) => `<button data-feor="${k}" aria-pressed="${E.or === k}" class="${E.or === k ? "on" : ""}"><i></i><span><b>${l}</b><small>${d}</small></span><em>${brl(soma(daOrigem(B, k)))}</em></button>`).join("")}</div>`;
const chips = (k, A) => `<div class="chips">${A.map(([v, l]) => `<button class="chip ${E[k] === v ? "on" : ""}" data-fef="${k}|${esc(v)}" aria-pressed="${E[k] === v}">${esc(l)}</button>`).join("")}</div>`;
const painel = (L) => `<div class="fnpan"><small>Período</small>${chips("q", PER.map(([k, l]) => [k, k === "int" && E.q === k && CAL.tx ? CAL.tx(E.de, E.ate) : l]))}${E.q === "int" && !CAL.tx ? `<div class="g2"><label class="f">De<input class="in" type="date" id="feDe" value="${E.de}"></label><label class="f">Até<input class="in" type="date" id="feAte" value="${E.ate}"></label></div>` : ""}
<small>Forma de pagamento</small>${chips("fm", [["", "Todas"], ...Object.entries(FM)])}${E.or === "o" ? "" : `<small>Conta <span style="font-weight:450">· só para os pagamentos do site</span></small>${chips("ct", [["", "Todas"], ...[...new Set([...fnCts(), ...itens().map((x) => x.ct).filter(Boolean)])].map((c) => [c, c])])}`}
<small>Valor</small><div class="g2"><label class="f">De (R$)<input class="in" id="feV0" inputmode="decimal" placeholder="0,00" value="${esc(E.v0)}"></label><label class="f">Até (R$)<input class="in" id="feV1" inputmode="decimal" placeholder="Sem limite" value="${esc(E.v1)}"></label></div>
<div class="fea"><button class="btn s" data-felimpa>Limpar</button><button class="btn p" data-fever>Ver ${vendas(L)}</button></div></div>`;
const linha = (x) => `<button class="fel" ${x.o === "s" ? `data-fnr="${x.id}"` : `data-pol="${esc(x.id)}"`}><span class="rcic ${x.fm === "out" ? "cn" : x.fm}">${I(IC[x.fm], "s")}</span><span class="t"><b>${esc(x.cli)}</b><small><b class="${x.o}">${x.o === "s" ? "Site" : x.pdv ? "Olist PDV" : "Olist"}</b> · ${x.fm === "out" ? esc(x.forma || "Forma não informada") : FM[x.fm]} · ${x.o === "s" ? "recebido" : "vendido"}${E.q === "hoje" || E.q === "ontem" ? "" : " " + dm(x.dia)} ${x.hora}</small></span><span class="v">${brl(x.v)}</span></button>`;

function tela() {
  const B = base(), L = daOrigem(B, E.or), T = tags(), s = daOrigem(B, "s"), o = daOrigem(B, "o"), [de, ate] = faixa(), nome = ORI.find((x) => x[0] === E.or)[1];
  const barra = S.rcBusca || S.rcQ ? bl(`<div class="pxsearch">${I("search", "s")}<input id="rcQ" placeholder="Cliente ou nº do pedido" value="${esc(S.rcQ || "")}" autocomplete="off" aria-label="Buscar vendas"><button class="pxfb" data-rcbusca="0" aria-label="Fechar busca">${I("x", "s")}</button></div>`, maisT("fin"))
    : `<div class="feb"><button data-feop="or" class="${E.op === "or" ? "ab" : ""}" aria-expanded="${E.op === "or"}" aria-label="De onde veio: ${nome}"><span>${nome}</span>${I("chev", "s")}</button><button data-feop="fi" class="${E.op === "fi" ? "ab" : ""}" aria-expanded="${E.op === "fi"}"><span>${I("filtro", "s")}Filtrar${T.length ? `<em>${T.length}</em>` : ""}</span>${I("chev", "s")}</button><button class="l" data-rcbusca="1" aria-label="Buscar">${I("search", "s")}</button>${maisT("fin", "l")}${E.op === "or" ? menu(B) : ""}</div>`;
  const etq = T.length ? `<div class="fnfx">${T.map(([k, l]) => `<span class="fnc on"><button data-feop="fi">${esc(l)}</button><button class="fnx" data-fetira="${k}" aria-label="Tirar filtro ${esc(l)}">${I("x", "s")}</button></span>`).join("")}</div>` : "";
  const topo = `<section class="pxhero feh"><span class="pxk">${E.or ? `${nome} · ${E.or === "s" ? "recebido" : "vendido"} ${quando()}` : `Total ${quando(1)}`}</span><div class="pxbig"><b>${brl(soma(L))}</b></div><p>${vendas(L)}</p>${E.or ? "" : `<div class="fes"><div><small>Recebido no Site</small><b>${brl(soma(s))}</b></div><div><small>Vendido no Olist</small><b>${brl(soma(o))}</b></div></div>`}</section>`;
  const G = grade(L), gr = E.fm || !L.length ? "" : `<div class="feg n${G.length}">${G.map(([k, v]) => `<div><small>${FM[k]}</small><b>${brl(v)}</b></div>`).join("")}</div>`;
  const lista = L.length ? `<section class="card rclist">${(E.mais ? L : L.slice(0, 30)).map(linha).join("")}${maisBt(E.mais ? 0 : L.length, 30, "data-femais", E.mais && L.length > 30)}</section>`
    : `<section class="card"><p class="sub" style="padding:16px;margin:0">${S.rcQ ? `Nada com essa busca ${quando()}.${E.q === "60" ? "" : ' <button class="btn lk" data-fe60 style="padding:0">Procurar nos 60 dias</button>'}` : T.length || E.or ? "Nenhuma venda com esse filtro." : "Nada entrou hoje ainda."}</p></section>`;
  // pedido do site sem pagamento registrado não é dinheiro que entrou, e a venda dele no Olist também não aparece (contaria duas vezes): diz aqui
  const ab = E.or === "o" ? [] : aReceber().filter((p) => { const d = diaMenos(p.dias); return d >= de && d <= ate && (!E.fm || fnGrp(p.pag) === E.fm); }), abV = ab.reduce((a, p) => a + rcSaldo(p), 0);
  const notas = (ab.length ? `<button class="btn lk clopl fep" data-fngo="ab|Contas em aberto">${I("clock", "s")}Fora do total: ${ab.length} pedido${ab.length === 1 ? "" : "s"} do site sem pagamento registrado, ${brl(abV)}</button>` : "")
    + (E.or !== "s" && de < diaMenos(LIM) ? `<p class="tiny">As vendas do Olist aparecem só dos últimos ${LIM} dias.</p>` : "");
  return `${barra}${E.op === "fi" ? painel(L) : ""}${etq}${topo}${gr}${lista}${notas}`;
}
function imprime() {
  const L = daOrigem(base(), E.or), nome = ORI.find((x) => x[0] === E.or)[1], T = tags().filter((x) => x[0] !== "q").map((x) => x[1]).join(", ");
  sheet("Imprimir", `<div class="sbody"><div id="printArea" class="prt"><b>${titulo()} · ${nome} ${quando()}</b><small>${vendas(L)}, ${brl(soma(L))}${T ? " · " + esc(T) : ""}</small>${E.or ? "" : `<small>Recebido no Site ${brl(soma(L.filter((x) => x.o === "s")))} · Vendido no Olist ${brl(soma(L.filter((x) => x.o === "o")))}</small>`}<table>${L.map((x) => `<tr><td>${dm(x.dia)} ${x.hora}</td><td>${esc(x.cli)}</td><td>${x.o === "s" ? "Site" : x.pdv ? "PDV" : "Olist"}</td><td>${x.fm === "out" ? esc(x.forma || "Outra") : FM[x.fm]}</td><td class="num">${brl(x.v)}</td></tr>`).join("")}</table></div></div>`,
    `<span style="flex:1"></span><button class="btn s" data-close>Fechar</button><button class="btn p" data-pbprint>${I("print", "s")}Imprimir</button>`);
}
Object.assign(FIN, { on: () => !!S.fnModo && S.fnObj === NOME, tela, imprime, csv,
  abre() { E = novo(); Object.assign(S, { fnModo: 1, fnObj: NOME, fnOpen: "", fnSelOn: false, fnSel: [], rcQ: "", rcBusca: false, rcF: "todos" }); render(); rolTo(0); } });

const AC = {
  feop: (d) => { E.op = E.op === d.feop ? "" : d.feop; },
  feor: (d) => { E.or = d.feor; E.op = ""; E.mais = false; if (E.or !== "s") E.ct = ""; },
  // conta só existe no pagamento do site: escolher uma já mostra o Site
  fef: (d) => { const [k, ...v] = d.fef.split("|"); E[k] = v.join("|"); E.mais = false; if (E.ct) E.or = "s"; },
  fetira: (d) => { Object.assign(E, { q: { q: "hoje" }, fm: { fm: "" }, ct: { ct: "" }, v: { v0: "", v1: "" } }[d.fetira]); },
  felimpa: () => { E = { ...novo(), or: E.or, op: "fi" }; },
  fever: () => { const a = fnNum("#feV0"), b = fnNum("#feV1"); if (Number.isNaN(a)) return fieldErr("#feV0", "Valor inválido"); if (Number.isNaN(b)) return fieldErr("#feV1", "Valor inválido"); if (a != null && b != null && a > b) return fieldErr("#feV1", 'Tem que ser maior que o "De"'); E.op = ""; },
  femais: () => { E.mais = !E.mais; },
  fe60: () => { E.q = "60"; },
}, SEL = Object.keys(AC).map((k) => `[data-${k}]`).join(",");
document.addEventListener("click", (ev) => {
  const b = ev.target.closest?.(SEL);
  if (!b) { if (E.op === "or" && FIN.on() && !ev.target.closest?.(".feb")) { E.op = ""; render(); } return; } // tocar fora fecha o menu
  ev.preventDefault(); ev.stopImmediatePropagation();
  if (AC[Object.keys(AC).find((k) => b.dataset[k] !== undefined)](b.dataset) !== false) render();
}, true);
// janela "Escolher datas" (calendario.js): Vendas e Contas em aberto
CAL.t['[data-fef="q|int"]'] = () => ({ onde: "Financeiro · Vendas", de: E.q === "int" ? E.de : "", ate: E.q === "int" ? E.ate : "", max: diaLocal(),
  conta: (de, ate) => { const g = E; E = { ...E, q: "int", de, ate }; const t = "Ver " + vendas(daOrigem(base(), E.or)); E = g; return t; },
  // o valor mínimo e máximo da janela passa pela mesma conferência do botão "Ver N vendas"
  ok: (de, ate) => { Object.assign(E, { q: "int", de, ate, mais: false }); render(); if (AC.fever() !== false) render(); } });
// vencimento pode ser no futuro: sem data máxima
CAL.t['[data-fnq="int"]'] = () => { fnVl(); const P = S.fnPer || {}, com = (de, ate) => ({ por: "venc", ...P, q: de || ate ? "int" : "tudo", de, ate }), i = P.q === "int"; return { onde: "Contas · " + ({ emis: "Emissão", pag: "Pagamento" }[P.por] || "Vencimento"), de: i ? P.de : "", ate: i ? P.ate : "",
  conta: (de, ate) => { const g = S.fnPer; S.fnPer = com(de, ate); const { A, R, C, T } = fnItens(), s = S.fnSit || "ab", n = fnFiltra(s === "ab" ? A : s === "atr" ? A.filter((x) => x.atr) : s === "rec" ? R : s === "cn" ? C : s === "ts" ? T : [...A, ...R, ...C]).length; S.fnPer = g; return `Ver ${n} conta${n === 1 ? "" : "s"}`; },
  ok: (de, ate) => { S.fnPer = com(de, ate); $("[data-fnvok]").click();
    // valor inválido segura o painel aberto: os botões de período já mostram o escolhido, sem redesenhar (perderia o que foi digitado)
    document.querySelectorAll("[data-fnq]").forEach((b) => { const k = b.dataset.fnq; b.classList.toggle("on", k === S.fnPer.q); if (k === "int") b.textContent = S.fnPer.q === k ? CAL.tx(de, ate) : "Escolher datas"; }); } }; };
document.addEventListener("keydown", (ev) => { if (ev.key === "Escape" && E.op === "or" && FIN.on()) { E.op = ""; render(); $('[data-feop="or"]')?.focus(); } });
document.addEventListener("input", (ev) => { const k = { feV0: "v0", feV1: "v1" }[ev.target.id]; if (!k) return; E[k] = ev.target.value; const b = $("[data-fever]"); if (b) b.textContent = "Ver " + vendas(daOrigem(base(), E.or)); });
document.addEventListener("change", (ev) => { const k = { feDe: "de", feAte: "ate" }[ev.target.id]; if (k) { E[k] = ev.target.value; render(); } });

document.head.insertAdjacentHTML("beforeend", `<style>
.fem{position:absolute;z-index:6;top:52px;left:0;width:min(100%,350px);background:#fff;border-radius:16px;box-shadow:0 0 0 1px #d8d8de,0 18px 44px -10px #0005;overflow:hidden}
.fem button{display:flex;align-items:center;gap:12px;width:100%;text-align:left;border:0;border-top:1px solid var(--line2);background:#fff;padding:13px 14px;color:var(--ink);font:500 14px Inter,sans-serif;cursor:pointer}.fem button:first-child{border-top:0}.fem button.on{background:#f4f7ff}
.fem i{width:20px;height:20px;flex:none;border-radius:50%;box-shadow:0 0 0 1.5px #b9b9c2 inset}.fem .on i{box-shadow:0 0 0 6px #1d4ed8 inset}.fem span{flex:1;min-width:0}.fem b{display:block;font-size:15px}.fem small{color:var(--ink2);font-size:12.5px}.feb .fem em{font:650 14px Inter,sans-serif;background:none;color:var(--ink);white-space:nowrap}
.fea{display:flex;gap:8px;margin-top:6px}.fea .btn{height:46px;justify-content:center}.fea .p{flex:1}
.feh .pxbig{margin:4px 0}.feh p{margin:0;color:#ffffffb0;font-size:13px}.fes{display:grid;grid-template-columns:1fr 1fr;border-top:1px solid #ffffff24;padding-top:12px;margin-top:13px}.fes>div+div{border-left:1px solid #ffffff24;padding-left:16px}.fes small{display:block;color:#ffffffb0;font-size:12.5px}.fes b{font-size:17px}
.feg{display:grid;grid-template-columns:repeat(3,1fr);gap:1px;background:var(--line);border-radius:16px;box-shadow:0 0 0 1px var(--line);overflow:hidden;margin:0 0 12px}.feg.n4{grid-template-columns:repeat(2,1fr)}.feg>div{background:#fff;padding:11px 13px;min-width:0}.feg small{display:block;color:var(--ink2);font-size:12.5px}.feg b{font-size:14.5px;white-space:nowrap}
button.fep{white-space:normal;text-align:left;margin:0 0 6px}
@media(max-width:380px){.feb>button:not(.l){padding:0 10px;font-size:14px}.feb>button>span>.i{display:none}}
@media(min-width:861px){.feg.n4{grid-template-columns:repeat(4,1fr)}}
.fel{display:flex;align-items:center;gap:11px;width:100%;text-align:left;border:0;border-top:1px solid var(--line2);background:none;padding:11px 14px;color:var(--ink);font:500 14px Inter,sans-serif;cursor:pointer}.fel:first-child{border-top:0}.fel .t{flex:1;min-width:0}.fel .t>b{display:block;font-size:14.5px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}.fel small{color:var(--ink2);font-size:12.5px}.fel small .s{color:#1d4ed8}.fel small .o{color:#9a4a00}.fel .v{font-weight:650;font-size:14.5px;white-space:nowrap}
</style>`);
})();
