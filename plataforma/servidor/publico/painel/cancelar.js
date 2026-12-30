/* Cancelar também no Olist (28/12, pedido do Fernando). Só aparece quando o servidor libera (CANCELAR_OLIST). Ligado, o botão de cancelar
   mostra antes a venda do Olist que será cancelada junto e, se o produto já saiu da loja, pergunta se ele voltou. */
(() => {
  "use strict";
  const P = window.__painel, { S, V, render, toast, closeSheet } = P, I = P.I;
  const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);
  const brl = (c) => (c / 100).toLocaleString("pt-BR", { style: "currency", currency: "BRL" });
  const API = (c, m = "GET", b) => fetch("/api/admin/" + c, { method: m, credentials: "same-origin", headers: { "Content-Type": "application/json" }, ...(b ? { body: JSON.stringify(b) } : {}) })
    .then(async (r) => { const j = await r.json().catch(() => ({})); if (!r.ok) throw Object.assign(new Error(j.erro || "Não deu certo. Tente de novo."), { status: r.status }); return j; });
  const NOME = { desligado: "Desligado", teste: "Em teste", ligado: "Ligado" };
  let D = null, L = [], volta = {}, passar = false;

  // ---------- o que falta resolver ----------
  const txt = (c) => c.estado === "espera" ? "Espera o produto voltar" : c.estado === "parado" ? "Confira o cancelamento no Olist" : "Cancelando no Olist";
  S.cancModo = () => D?.modo; // a janela de cancelar do painel muda o texto quando o Olist é cancelado junto
  S.cancTxt = (p) => txt(p.canc);
  const botoes = (id, c) => c.estado === "espera" ? `<button class="btn p" data-cor="${id}|voltou">O produto voltou</button> <button class="btn s" data-cor="${id}|resolvido">Já resolvi no Olist</button>`
    : c.estado === "parado" ? `${c.mexeu ? "" : `<button class="btn s" data-cor="${id}|tentar">Tentar de novo</button> `}<button class="btn s" data-cor="${id}|resolvido">Já resolvi no Olist</button>` : "";
  S.cancCard = (p) => `<div class="cb" style="padding-top:4px"><p class="sub" style="margin:0 0 10px">${p.canc.estado === "espera" ? `A venda ${esc(p.canc.numero)} continua no Olist até o produto chegar na loja.` : p.canc.estado === "parado" ? esc(p.canc.erro) : `A venda ${esc(p.canc.numero)} está sendo cancelada no Olist. Leva alguns minutos.`}</p>${botoes(p.id, p.canc)}</div>`;

  // ---------- conferir antes de cancelar ----------
  const pal = (s) => String(s ?? "").normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().split(/[^a-z0-9]+/).filter(Boolean);
  const outroNome = (a, b) => { const [m, M] = [pal(a), pal(b)].sort((x, y) => x.length - y.length); return !m.length || !m.every((w) => M.includes(w)); };
  const dia = (d) => String(d ?? "").slice(0, 10).split("-").reverse().join("/");
  const vai = () => L.filter((x) => !x.recebido); // com recebimento registrado fica de fora: o dinheiro vem antes
  const linha3 = (ic, t, d) => `<div class="am-i" style="cursor:default"><span class="ai">${I(ic, "s")}</span><span>${t}<small>${d}</small></span></div>`;
  /** Um só: o que vai mudar no Olist, com os números de agora. */
  const acontece = (x) => !x.agora || x.agora.impede ? "" : volta[x.id] === false ? `<p class="sub" style="margin:0 0 12px">Nada muda no Olist agora. A venda será cancelada quando você tocar em "O produto voltou".</p>`
    : `<p style="margin:0 0 8px;font-weight:650">O que vai acontecer no Olist</p><div class="am" style="margin-bottom:12px">${linha3("x", "A venda fica como cancelada", "O histórico continua lá")}${x.agora.itens.length ? linha3("estoque", "O estoque volta", x.agora.itens.map((i) => `${i.q}x ${esc(i.nome)}: de ${i.saldo} para ${i.saldo + i.q}`).join("<br>")) : ""}${x.agora.contas.length ? linha3("money", "A conta a receber sai", `${brl(x.agora.contas.reduce((a, c) => a + c.valor, 0))}, ainda em aberto`) : ""}</div>`;
  function conferir() {
    const n = vai().length, trava = L.length === 1 && L[0].agora?.impede, falta = !n || trava || vai().some((x) => x.fora && volta[x.id] === undefined), dir = L[0]?.direta;
    P.sheet(dir ? "Cancelar esta venda?" : L.length === 1 ? "Cancelar pedido?" : `Cancelar ${n || ""} pedidos?`.replace("  ", " "), `<div class="sbody">${L.map((x) => `<div class="am" style="margin-bottom:12px"><div class="pvr"><span><b>#${x.numero} · ${esc(x.nome || "Cliente")}</b><small>${
      x.recebido ? `Fica de fora: tem ${brl(x.recebido)} de recebimento registrado. Devolva o dinheiro e desfaça o recebimento no Financeiro antes de cancelar.`
      : !x.olist ? "Não achei a venda no Olist. Se ela foi lançada lá, cancele lá também."
      : x.olist.cancelada ? `A venda ${esc(x.olist.numero)} já está cancelada no Olist.`
      : x.direta ? `Venda do Olist de ${dia(x.olist.data)}, ${brl(x.olist.valor)}`
      : `No Olist: venda ${esc(x.olist.numero)} de ${dia(x.olist.data)}, ${esc(x.olist.nome || "sem nome")}, ${brl(x.olist.valor)}. ${outroNome(x.nome, x.olist.nome) ? `<b style="color:var(--ert)">O nome é diferente: confira se é a venda certa.</b> ` : ""}${L.length === 1 ? "" : x.fora && volta[x.id] === false ? "Só será cancelada quando o produto voltar." : "Será cancelada, com o estoque e a conta a receber."}`}</small></span></div>${
      x.fora && !x.recebido && !x.agora?.impede ? `<div class="pvr"><span>O produto voltou para a loja?</span></div><div role="group" aria-label="O produto do pedido ${x.numero} já voltou?" style="display:flex;gap:6px;padding:0 14px 12px">${[[true, "Já voltou"], [false, "Ainda não"]].map(([v, t]) => `<button class="btn ${volta[x.id] === v ? "p" : "s"}" style="flex:1" data-cov="${x.id}|${v ? 1 : 0}" aria-pressed="${volta[x.id] === v}">${t}</button>`).join("")}</div>${
        volta[x.id] === false && x.olist ? `<p class="tiny" style="margin:0;padding:0 14px 12px">Quando ele chegar, abra ${x.direta ? "esta venda" : "este pedido"} e toque em "O produto voltou".</p>` : ""}` : ""}</div>${x.agora?.impede ? `<p class="palert er" style="margin:0 0 12px;white-space:normal;align-items:flex-start">${I("alert", "s")}${esc(x.agora.impede)}</p>` : L.length === 1 ? acontece(x) : ""}`).join("")}
${L.some((x) => x.fora) && !trava ? `<p class="sub" style="background:#fff8ea;border-radius:12px;padding:12px 14px;margin:0 0 12px">Se o cliente ficou com o produto, não cancele: a venda continua no Olist, a receber.</p>` : ""}<p class="tiny">O dinheiro não é devolvido por aqui: faça o estorno no app de pagamento. O cliente não é avisado sozinho.</p></div>`,
    `<button class="btn s" ${dir ? `data-pol="${L[0].olist.id}"` : "data-close"}>Voltar</button><span style="flex:1"></span>${trava ? "" : `<button class="btn dg" data-cogo ${falta ? "disabled" : ""}>Cancelar ${dir ? "venda" : n > 1 ? n : "pedido"}</button>`}`);
  }
  // venda feita direto no Olist (29/12)
  async function abrirVenda(id, alvo) {
    let r; try { r = await API("cancelar-olist/prever?ids=OL" + id); } catch (e) { return toast(e.message); }
    if (!r.itens.length) return toast("Esta venda mudou. Atualize a tela.");
    if (!r.itens[0].auto) { passar = true; alvo.click(); passar = false; return; } // em teste, só cliente TESTE
    L = r.itens; volta = {}; conferir();
  }
  async function abrir(ns, alvo) {
    const ids = ns.map((n) => S.pedidos.find((p) => p.n === n)?.id).filter(Boolean);
    let r; try { r = await API("cancelar-olist/prever?ids=" + ids.join(",")); } catch (e) { return toast(e.message); }
    if (r.itens.some((x) => x.auto) && !r.itens.every((x) => x.auto)) return toast("Em teste: cancele os pedidos de cliente TESTE separados dos outros.");
    // em teste, só venda de cliente TESTE entra aqui; o resto segue o cancelamento de sempre
    if (!r.itens.length || !r.itens.every((x) => x.auto)) { passar = true; alvo.click(); passar = false; return; }
    L = r.itens; volta = {}; conferir();
  }
  async function cancelar() {
    const erros = []; let ok = 0;
    for (const x of vai()) try { await API(`pedidos/${x.id}/cancelar-olist`, "POST", { olistId: x.olist?.id ?? null, ...(x.fora ? { voltou: volta[x.id] } : {}) }); ok++; } catch (e) { if (e.status === 401) return location.reload(); erros.push(`#${x.numero}: ${e.message}`); }
    S.psel = {}; S._pbok = null; await S.recarregarPedidos(); closeSheet();
    if (erros.length) alert([ok ? `${ok} cancelado${ok === 1 ? "" : "s"}.` : "", ...erros].filter(Boolean).join("\n")); else toast(ok === 1 && L[0].direta ? "Cancelamento pedido. O Olist atualiza em alguns minutos." : ok === 1 ? "Pedido cancelado." : `${ok} pedidos cancelados.`);
  }
  // na janela (window), antes do real.js: ele pega o mesmo toque no documento
  window.addEventListener("click", (ev) => {
    if (passar || !D || D.modo === "desligado") return;
    const t = ev.target.closest?.("[data-dost],[data-pbgo],[data-olcanc]"); if (!t) return;
    if (t.dataset.olcanc) { ev.preventDefault(); ev.stopImmediatePropagation(); return abrirVenda(t.dataset.olcanc, t); }
    const ns = t.dataset.dost ? (t.dataset.dost.endsWith("|5") ? [+t.dataset.dost.split("|")[0]] : []) : (S._pbok || []).every(([, to]) => to === 5) ? (S._pbok || []).map(([n]) => +n) : [];
    if (!ns.length) return;
    ev.preventDefault(); ev.stopImmediatePropagation(); abrir(ns, t);
  }, true);

  // ---------- Configurar ----------
  const menu = V.menu, linha = () => `Cancelamento: ${NOME[D.modo].toLowerCase()}`;
  V.menu = () => menu() + (D ? P.card("", `<div class="rows"><div class="r click" data-coabrir role="button" tabindex="0"><span class="ib">${I("undo", "s")}</span><div class="t"><b>Cancelar também no Olist</b><small>${linha()}</small></div>${I("chev", "s")}</div></div>`) : "");
  function tela() {
    const l = D.itens.map((x) => `<div class="r" style="flex-wrap:wrap"><div class="t"><b>${x.numero ? `Pedido #${x.numero} · venda` : "Venda do Olist"} ${esc(x.olist_numero)}</b><small>${brl(x.valor)}${x.erro ? `<br>${esc(x.erro)}` : ""}</small></div><span class="bd ${x.estado === "feito" ? "ok" : x.estado === "parado" ? "er" : "wa"}">${x.estado === "feito" ? "Feito" : txt(x)}</span>${botoes(x.pedido_id, x) ? `<div style="width:100%;margin-top:8px">${botoes(x.pedido_id, x)}</div>` : ""}</div>`).join("");
    P.sheet("Cancelar também no Olist", `<div class="sbody"><p class="sub">Ao cancelar um pedido no painel, a venda do Olist é cancelada junto, com o estoque e a conta a receber. Vale também para a venda feita direto no Olist. Se o produto já saiu da loja, o painel pergunta antes se ele voltou.</p>
<div role="group" aria-label="Cancelar também no Olist" style="display:flex;gap:6px">${Object.keys(NOME).map((m) => `<button class="btn ${D.modo === m ? "p" : "s"}" style="flex:1;padding-left:4px;padding-right:4px" data-como="${m}" aria-pressed="${D.modo === m}">${NOME[m]}</button>`).join("")}</div>
<p class="tiny" style="margin:8px 0 16px">Em teste, só mexe em venda de cliente com o nome começando por TESTE. ${D.volta && D.contas ? "Os testes já foram feitos: o estoque e a conta voltaram certo." : D.volta ? "O estoque já foi testado e voltou certo. Falta testar com uma venda APROVADA, para ver a conta a receber sair." : "Só dá para ligar depois de um teste que deu certo, com uma venda aprovada. Faça com a loja fechada: outra venda do mesmo produto na hora atrapalha a conta do estoque."}</p>
${l ? `<b class="rl-pt" style="display:block">Últimos cancelamentos</b><div class="rows">${l}</div>` : ""}</div>`, '<span style="flex:1"></span><button class="btn s" data-close>Fechar</button>');
  }
  const AC = {
    coabrir: async () => { D = await API("cancelar-olist"); tela(); },
    como: async (b) => {
      const m = b.dataset.como; if (m === D.modo) return;
      if (m === "ligado" && !confirm("Ligar? A partir de agora, cancelar um pedido no painel cancela a venda de verdade no Olist e devolve o estoque.")) return;
      D = await API("cancelar-olist", "PUT", { modo: m }); await S.recarregarPedidos(); tela(); toast(linha() + ".");
    },
    cov: async (b) => { const [id, v] = b.dataset.cov.split("|"); volta[id] = v === "1"; conferir(); },
    cogo: async (b) => { b.textContent = "Cancelando..."; await cancelar(); },
    cor: async (b) => {
      const [id, acao] = b.dataset.cor.split("|"), PERG = { voltou: "O produto já está na loja? A venda será cancelada no Olist e o estoque volta.", resolvido: "Você já cancelou a venda e acertou o estoque no Olist? O painel não vai mais mexer nela." };
      if (PERG[acao] && !confirm(PERG[acao])) return;
      D = await API(`pedidos/${id}/cancelar-olist/resolver`, "POST", { acao }); await S.recarregarPedidos(); closeSheet(); toast(acao === "resolvido" ? "Anotado." : "O Olist atualiza em alguns minutos.");
    },
  };
  const SEL = Object.keys(AC).map((k) => `[data-${k}]`).join(",");
  document.addEventListener("click", async (ev) => {
    const b = ev.target.closest?.(SEL); if (!b) return;
    ev.preventDefault(); ev.stopImmediatePropagation();
    if (b.disabled) return; b.disabled = true;
    try { await AC[Object.keys(AC).find((x) => b.dataset[x] !== undefined)](b); } catch (e) { if (e.status === 401) return location.reload(); toast(e.message); } finally { b.disabled = false; }
  }, true);
  document.addEventListener("keydown", (e) => { if ((e.key === "Enter" || e.key === " ") && e.target.matches?.("div[data-coabrir]")) { e.preventDefault(); e.target.click(); } });
  API("cancelar-olist").then((d) => { if (!d.existe) return; D = d; if (location.hash.startsWith("#mais")) render(); }).catch(() => {});
})();
