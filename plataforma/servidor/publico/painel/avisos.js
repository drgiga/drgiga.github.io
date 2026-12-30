/* Sino e aviso no celular (Fernando, 26/12). O sino conta os pedidos que esperam a loja: pago no site, em dinheiro e, se ligado,
   pelo WhatsApp. Pedido esperando pagamento não conta. Os controles ficam na própria janela do sino. */
(() => {
  "use strict";
  const { S, sheet, closeSheet, pedSheet, stOf, toast } = window.__painel;
  const $ = (q) => document.querySelector(q);
  const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);
  const API = (c, m = "GET", b) => fetch("/api/admin/avisos" + c, { method: m, credentials: "same-origin", headers: { "Content-Type": "application/json" }, ...(b ? { body: JSON.stringify(b) } : {}) })
    .then(async (r) => { const j = await r.json().catch(() => ({})); if (!r.ok) throw Object.assign(new Error(j.erro || "Não deu certo. Tente de novo."), { status: r.status }); return j; });
  let sit = null, reg = null, sub = null, falhou = "", ocupado = false, pronto = false;

  // ---------- sino ----------
  const tipoDe = (p) => (p.pg === "pago" ? "pago" : p._forma === "dinheiro" ? "dinheiro" : "whatsapp");
  S.avisa = (p) => p.sitS !== "aguardando_pagamento" && (sit?.tipos?.[tipoDe(p)] ?? true);
  window.__sino = () => {
    const n = pronto ? (S.pedidos || []).filter((p) => p.real && !p.teste && stOf(p) === 0 && S.avisa(p)).length : 0, e = $("#bellN");
    if (e) { const t = n ? String(n) : ""; if (e.textContent !== t) e.textContent = t; e.style.display = n ? "" : "none"; }
    if (pronto && navigator.setAppBadge) (n ? navigator.setAppBadge(n) : navigator.clearAppBadge()).catch(() => {});
  };

  S.avAparelhos = () => (sit ? sit.aparelhos.filter((a) => a.de === S.eu?.id).length : null); // lembrete do CRM vai só para os aparelhos de quem criou

  // ---------- este aparelho ----------
  const iphone = /iPhone|iPad|iPod/.test(navigator.userAgent) || (/Mac/.test(navigator.platform) && navigator.maxTouchPoints > 1);
  const noIcone = navigator.standalone === true || matchMedia("(display-mode: standalone)").matches;
  const aceita = "serviceWorker" in navigator && "PushManager" in window && "Notification" in window;
  const nomeAparelho = () => (iphone ? "iPhone" : /Android/.test(navigator.userAgent) ? "Android" : "Computador");
  const meu = () => (sub && sit ? sit.aparelhos.find((a) => sub.endpoint.endsWith(a.fim)) : null);
  const bytes = (s) => Uint8Array.from(atob(s.replace(/-/g, "+").replace(/_/g, "/")), (c) => c.charCodeAt(0));
  async function preparar() {
    try { sit = await API(""); falhou = ""; } catch (e) { falhou = e.message; }
    if (!aceita) return;
    // registrado antes do toque: o iPhone só aceita o pedido de permissão logo depois dele
    try { reg = await navigator.serviceWorker.register("/painel/sw.js", { scope: "/painel/" }); sub = await reg.pushManager.getSubscription(); } catch (e) { console.log("avisos", e); }
    // entrou de novo no painel: o aviso deste aparelho volta a trazer os dados do pedido
    if (meu()?.religar) try { sit = await API("/aparelho", "POST", { sub: sub.toJSON(), nome: nomeAparelho(), religar: true }); } catch (e) { console.log("avisos", e.message); }
  }
  async function ligar() {
    if (Notification.permission !== "granted" && (await Notification.requestPermission()) !== "granted") throw new Error("O aparelho não deixou mostrar avisos.");
    const chave = bytes(sit.chave), atual = sub?.options?.applicationServerKey && new Uint8Array(sub.options.applicationServerKey);
    if (sub && atual && atual.join() !== chave.join()) { await sub.unsubscribe(); sub = null; }
    sub ||= await reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: chave });
    sit = await API("/aparelho", "POST", { sub: sub.toJSON(), nome: nomeAparelho() });
  }
  async function desligar() {
    if (!sub) return;
    await API("/remover", "POST", { endpoint: sub.endpoint });
    await sub.unsubscribe().catch(() => {}); sub = null;
  }
  // saiu do painel: este aparelho para de receber dado de pedido (sem segurar a saída se a internet falhar)
  window.__avisosSair = async () => { try { await Promise.race([desligar(), new Promise((r) => setTimeout(r, 4000))]); navigator.clearAppBadge?.().catch(() => {}); } catch { /* sai do mesmo jeito */ } };

  // ---------- controles na janela do sino ----------
  const chave = (id, on, rotulo, travado) => `<label class="sw"><input type="checkbox" data-avz="${id}" ${on ? "checked" : ""} ${travado ? "disabled" : ""} aria-label="${esc(rotulo)}"><i></i></label>`;
  const linha = (t, d, extra) => `<div class="r"><div class="t"><b>${t}</b><small>${d}</small></div>${extra}</div>`;
  function desenhar() {
    const cx = $("#avz"); if (!cx) return;
    if (!sit) { cx.innerHTML = `<p class="tiny" style="margin:18px 0 0">${falhou ? "Os avisos não carregaram: " + esc(falhou) : "Carregando os avisos..."}</p>`; return; }
    const eu = meu(), T = sit.tipos;
    const impede = !aceita ? (iphone && !noIcone ? "No iPhone, o aviso só funciona pelo ícone do painel. No Safari, toque em Compartilhar, depois em Adicionar à Tela de Início, e abra por lá." : iphone ? "Atualize o iPhone para o iOS 16.4 ou mais novo." : "Este navegador não mostra avisos. Use o Chrome, o Edge ou o Safari.")
      : Notification.permission === "denied" ? (iphone ? "Os avisos estão bloqueados. No iPhone, abra Ajustes, Notificações, Painel e ligue Permitir Notificações." : "Os avisos deste site estão bloqueados no navegador. Libere nas permissões do site e volte aqui.")
      : pronto && !reg ? "O aparelho não preparou os avisos. Feche o painel, abra de novo e volte aqui." : "";
    const outros = sit.aparelhos.filter((a) => a !== eu), dia = (i) => new Date(i).toLocaleDateString("pt-BR", { day: "2-digit", month: "2-digit" });
    cx.innerHTML = `<b class="shlbl" style="margin:20px 0 8px">Aviso no celular</b><div class="card" style="margin:0"><div class="rows">
${linha("Avisar neste aparelho", impede ? esc(impede) : eu ? (eu.erro ? "O último aviso não chegou. Desligue e ligue de novo." : "Ligado, mesmo com o painel fechado") : "Mesmo com o painel fechado", chave("eu", !!eu, "Avisar neste aparelho", ocupado || (!!impede && !eu) || (!eu && !reg)))}
${eu ? linha("Testar", "Chega em alguns segundos", `<button class="btn s" data-avzt ${ocupado ? "disabled" : ""}>Mandar teste</button>`) : ""}
${outros.map((a) => linha(`${esc(a.nome)} de ${esc(a.dono)}`, a.fora ? "Saiu do painel: recebe o aviso sem nome nem valor" : `Recebe avisos desde ${dia(a.desde)}`, `<button class="btn t" data-avzx="${a.id}">Remover</button>`)).join("")}</div></div>
<b class="shlbl" style="margin:18px 0 8px">O que avisa, no sino e no celular</b><div class="card" style="margin:0"><div class="rows">
${linha("Pedido pago no site", "Pix ou cartão confirmado", chave("pago", T.pago, "Pedido pago no site"))}
${linha("Pedido em dinheiro", "Pago na entrega ou na retirada", chave("dinheiro", T.dinheiro, "Pedido em dinheiro"))}
${linha("Pedido pelo WhatsApp", "Pix ou cartão combinado na conversa, ainda não pago", chave("whatsapp", T.whatsapp, "Pedido pelo WhatsApp"))}</div></div>
<p class="tiny" style="margin:8px 0 0">Quem ainda não pagou no site não aparece no sino. O pedido fica em Vendas, esperando o pagamento.</p>`;
  }
  new MutationObserver(() => { const c = $("#avz"); if (c && !c.firstChild) desenhar(); }).observe(document.body, { childList: true, subtree: true });
  const fazer = async (f, ok) => {
    if (ocupado) return desenhar();
    ocupado = true;
    try { await f(); if (ok) toast(ok); } catch (e) { if (e.status === 401) return location.reload(); toast(e.message); }
    finally { ocupado = false; desenhar(); window.__sino(); }
  };
  document.addEventListener("change", (ev) => {
    const t = ev.target, k = t?.dataset?.avz; if (!k) return;
    ev.stopImmediatePropagation();
    if (k === "eu") fazer(t.checked ? ligar : async () => { await desligar(); sit = await API(""); }, t.checked ? "Aviso ligado neste aparelho" : "Aviso desligado neste aparelho");
    else fazer(async () => { sit.tipos = (await API("", "PUT", { [k]: t.checked })).tipos; }, "Salvo");
  }, true);
  document.addEventListener("click", (ev) => {
    const t = ev.target.closest?.("[data-avzt],[data-avzx]"); if (!t) return;
    ev.preventDefault(); ev.stopImmediatePropagation();
    if (t.dataset.avzx) fazer(async () => { await API("/remover", "POST", { id: +t.dataset.avzx }); sit = await API(""); }, "Aparelho removido");
    else fazer(() => API("/teste", "POST", { endpoint: sub.endpoint }), "Aviso de teste enviado");
  }, true);

  // ---------- pedido novo com o painel aberto ----------
  let marca = null, mexeu = 0, lendo = false;
  for (const e of ["pointerdown", "keydown", "input"]) addEventListener(e, () => { mexeu = Date.now(); }, { capture: true, passive: true });
  async function conferir() {
    if (!pronto || lendo || document.visibilityState !== "visible") return;
    lendo = true;
    try {
      const m = (await API("/marca")).marca;
      if (marca === null) marca = m;
      // com a pessoa no meio de algo, espera: reler troca a tela e o que ela acabou de lançar pode ainda estar sendo gravado
      else if (m !== marca && Date.now() - mexeu > 5000 && !document.activeElement?.matches?.("#main input,#main textarea,#main select")) { await window.__relerPedidos(); marca = m; window.__sino(); }
    } catch (e) { console.log("avisos", e.message); } finally { lendo = false; }
  }
  async function abrirPedido(n) {
    n = Number(n); if (!n) return;
    if (!S.pedidos.some((p) => p.n === n)) await window.__relerPedidos().catch(() => {});
    if (S.pedidos.some((p) => p.n === n)) { closeSheet(); pedSheet(n); } else toast(`Não achei o pedido nº ${n}.`);
  }
  navigator.serviceWorker?.addEventListener("message", (e) => { if (e.data?.aviso === "abrir") e.data.lembrete ? window.__painel.crmAbrir(e.data.lembrete) : abrirPedido(e.data.pedido); else if (e.data?.aviso === "novo") conferir(); });
  document.addEventListener("visibilitychange", conferir);
  setInterval(conferir, 20_000); // pedido do site aparece rápido (Fernando, 30/12); a pergunta é leve: só os 50 últimos

  window.__avisosPronto = async () => {
    const u = new URLSearchParams(location.search), q = u.get("pedido"), lemb = u.get("lembrete");
    if (lemb) { history.replaceState(null, "", location.pathname + location.hash); window.__painel.crmAbrir(lemb); }
    if (q) { history.replaceState(null, "", location.pathname + location.hash); abrirPedido(q); }
    await preparar(); pronto = true; window.__sino(); desenhar(); conferir();
  };
  if (window.__avisosPode) window.__avisosPronto(); // este arquivo chegou depois do painel pronto
})();
