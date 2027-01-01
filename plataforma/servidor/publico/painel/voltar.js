/* Dentro do pedido (Fernando, 30/12): voltar uma etapa, histórico de quem fez o quê, e duplicar o pedido cancelado.
   A página só chama S.vtBt, S.vtHi e S.vtDup; o resto fica aqui para ela não passar do limite de peso. */
(() => {
  "use strict";
  const P = window.__painel, { S, STAT, sheet, closeSheet, pedSheet, toast, I } = P;
  const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);
  const brl = (c) => (c / 100).toLocaleString("pt-BR", { style: "currency", currency: "BRL" });
  const API = (c, b) => fetch("/api/admin/pedidos/" + c, { method: b ? "POST" : "GET", credentials: "same-origin", headers: { "Content-Type": "application/json" }, ...(b ? { body: JSON.stringify(b) } : {}) })
    .then(async (r) => { if (r.status === 401) location.reload(); const j = await r.json().catch(() => ({})); if (!r.ok) throw new Error(j.erro || "Não deu certo. Tente de novo."); return j; });
  const ped = (n) => S.pedidos.find((p) => p.n === +n);
  const VOLTA = { separando: [0, "Novos"], pronto_retirada: [1, "Separando"], saiu_entrega: [1, "Separando"] };
  document.head.insertAdjacentHTML("beforeend", `<style>.vt-b{display:flex;align-items:center;gap:6px;margin:4px 0 0 auto;border:0;background:none;color:var(--ink2);font:600 13px/1.2 Inter,sans-serif;padding:12px 4px;min-height:44px}.vt-b .i{width:16px;height:16px}
.vt-h{padding:12px 14px 6px;margin-top:12px}.vt-h h4{margin:0 0 8px;font:700 14px/1.3 Inter,sans-serif}.vt-h ol{list-style:none;margin:0;padding:0}.vt-h li{position:relative;padding:0 0 12px 20px;font:500 13.5px/1.35 Inter,sans-serif;overflow-wrap:anywhere}.vt-h li:before{content:"";position:absolute;left:2px;top:6px;width:7px;height:7px;border-radius:50%;background:#9a9aa2}.vt-h li.az:before{background:#2563eb}.vt-h li.ok:before{background:#15803d}.vt-h li small{display:block;color:var(--ink2);font-size:12px;margin-top:1px}.vt-h .btn.lk{min-height:44px}</style>`);

  // ---------- voltar etapa ----------
  S.vtBt = (p) => { const v = p.real && VOLTA[p.sitS]; return v ? `<button class="vt-b" data-vt="${p.n}">${I("undo", "s")}Voltar para ${v[1]}</button>` : ""; };
  function perguntar(n) {
    const p = ped(n), v = p && VOLTA[p.sitS]; if (!v) return;
    const cur = P.stOf(p), bd = (s) => `<span class="bd ${STAT[s][1]}"><i></i>${STAT[s][0]}</span>`;
    sheet("Voltar etapa?", `<div class="sbody"><div class="cfm">${bd(cur)}${I("chev", "s")}${bd(v[0])}</div><p class="sub" style="margin:12px 0 0">Pedido <b>#${p.n}</b> de ${esc(p.cli)} · ${brl(p.tot)}</p>
      <p class="sub" style="margin:8px 0 0">${v[0] === 1 ? "O pedido volta para a separação." : p.semEst ? "Este pedido não mexe no estoque do site." : "Os produtos voltam para o estoque do site e ficam guardados para este pedido."}</p>
      <p class="tiny" style="margin:10px 0 0">O cliente não é avisado.${S.temOl ? " A venda no Olist não muda." : ""}</p></div>`,
    `<button class="btn s" data-ped="${p.n}">Fechar</button><span style="flex:1"></span><button class="btn p" data-vtok="${p.n}|${p.sitS}">Voltar para ${v[1]}</button>`);
  }
  async function voltar(n, de) {
    const p = ped(n), v = VOLTA[de];
    await window.__painelReal?.conferirMudancas?.(); // pagamento lançado agora há pouco grava antes de a lista ser relida
    await API(`${p.id}/voltar`, { de });
    if (v[0] === 0 && S.pedConf?.[n]) { delete S.pedConf[n]; window.__painelReal?.conferirMudancas?.(); } // a próxima separação confere tudo de novo
    await fim(n, `#${n} voltou para ${v[1]}.`);
  }
  async function fim(n, msg) { await S.recarregarPedidos(); if (ped(n)) pedSheet(+n); else closeSheet(); toast(msg); }

  // ---------- duplicar o cancelado ----------
  S.vtDup = (p) => p.real && p.st === 5 ? `<button class="btn p" style="flex:1.3" data-vtdup="${p.n}">Duplicar pedido</button>` : "";
  function perguntarDup(n) {
    const p = ped(n); if (!p) return;
    const clube = (p.vals || []).some(([l]) => l === "Crédito do clube");
    sheet("Duplicar pedido?", `<div class="sbody"><p style="margin:0 0 8px">Cria um pedido novo para <b>${esc(p.cli)}</b>, igual ao <b>#${p.n}</b>:</p><div class="nv-bx">${p.itens.map(([nm, q]) => `<div class="nv-ln"><div>${q}x ${esc(nm)}</div></div>`).join("")}</div>
      <p class="sub" style="margin:12px 0 0">Mesmos preços, descontos e entrega. Ele entra em Novos, sem pagamento, e o #${p.n} continua cancelado.${clube ? " O crédito do clube não entra: ele já voltou para o cliente." : ""}${p.semEst ? "" : " Os produtos ficam guardados no estoque do site."}</p>
      <p class="tiny" style="margin:10px 0 0">O cliente não é avisado.</p></div>`,
    `<button class="btn s" data-ped="${p.n}">Fechar</button><span style="flex:1"></span><button class="btn p" data-vtdok="${p.n}">Duplicar pedido</button>`);
  }
  async function duplicar(n) {
    await window.__painelReal?.conferirMudancas?.();
    const r = await API(`${ped(n).id}/duplicar`, {});
    await fim(r.numero, r.repetido ? `Já existe a cópia: pedido #${r.numero}.` : `Pedido #${r.numero} criado.`);
  }

  // ---------- histórico ----------
  const FEZ = { separando: ["começou a separar", "Começou a separar", "az"], saiu_entrega: ["marcou que saiu para entrega", "Saiu para entrega", "az"], pronto_retirada: ["marcou como pronto para retirar", "Pronto para retirar", "az"],
    postado: ["marcou como postado", "Postado nos Correios", "az"], em_transito: ["marcou em trânsito", "Em trânsito", "az"], entregue: ["marcou como entregue", "Entregue", "ok"], retirado: ["marcou como retirado", "Retirado", "ok"],
    nao_entregue: ["marcou que a entrega não deu certo", "A entrega não deu certo", ""], cancelado: ["cancelou o pedido", "Pedido cancelado", ""], expirado: ["", "Venceu sem pagamento", ""], pago: ["", "Pagamento confirmado", "ok"], novo: ["", "Pedido chegou", ""] };
  const DE = { olist: "Olist", mercadopago: "Mercado Pago", infinitepay: "InfinitePay", asaas: "Asaas", sistema: "Automático" };
  function hora(iso) {
    const d = new Date(iso), h = d.toLocaleTimeString("pt-BR", { hour: "2-digit", minute: "2-digit" }), dia = (x) => new Date(x.getFullYear(), x.getMonth(), x.getDate()).getTime(), df = Math.round((dia(new Date()) - dia(d)) / 864e5);
    return (df === 0 ? "Hoje" : df === 1 ? "Ontem" : d.toLocaleDateString("pt-BR", { day: "2-digit", month: "2-digit" })) + ", " + h;
  }
  function linha(e) {
    const q = e.quem || (/^entregador:/.test(e.origem || "") ? "Entregador " + e.origem.slice(11).replace("sem nome", "") : "").trim(), nota = String(e.nota || "").replace(/^ATENÇÃO: */, "").replace(/^./, (c) => c.toUpperCase());
    let t, c = "", junto = "";
    if (e.rec) { t = `${e.desfeito ? "Pagamento desfeito" : "Pagamento registrado"}: ${brl(e.rec)} · ${e.forma}`; c = e.desfeito ? "" : "ok"; junto = q; }
    else if (e.de === e.para || !e.de) { t = nota || FEZ[e.para]?.[1] || e.para; junto = q || DE[e.origem] || ""; }
    else {
      const f = FEZ[e.para] || ["", e.para, ""]; c = f[2];
      if (nota === "Voltou uma etapa") { const v = "para " + (e.para === "separando" ? "Separando" : "Novos"); t = q ? `${q} voltou ${v}` : `Voltou ${v}`; c = ""; }
      else { t = q && f[0] ? `${q} ${f[0]}` : f[1]; junto = [q && f[0] ? "" : q || DE[e.origem], nota].filter(Boolean).join(" · "); }
    }
    return `<li class="${c}">${esc(t)}<small>${esc([hora(e.em), junto].filter(Boolean).join(" · "))}</small></li>`;
  }
  const guardado = {}, abertos = new Set(), CURTO = 5; // {id: {em, sit, L}}
  const miolo = (id) => {
    const g = guardado[id], L = g?.L;
    return `<h4>Histórico</h4>${!L ? g?.erro ? `<p class="sub" style="margin:0 0 4px">Não carregou.</p><button class="btn lk" data-vth="${id}">Tentar de novo</button>` : '<p class="sub" style="margin:0 0 8px">Carregando...</p>'
      : `<ol>${(abertos.has(id) ? L : L.slice(0, CURTO)).map(linha).join("")}</ol>${L.length > CURTO && !abertos.has(id) ? `<button class="btn lk" data-vtmais="${id}">Ver tudo (${L.length})</button>` : ""}`}`;
  };
  const pinta = (id) => { const e = document.getElementById("vth"); if (e?.dataset.id === id) e.innerHTML = miolo(id); };
  async function ler(id, chave) {
    const g = guardado[id] = { ...guardado[id], em: Date.now(), chave, erro: false };
    try { const r = await API(id + "/historico"); g.L = r.itens; } catch { g.erro = true; g.em = 0; }
    pinta(id);
  }
  S.vtHi = (p) => {
    if (!p.real) return "";
    const g = guardado[p.id], chave = p.sitS + p.pg + (S.recs || []).filter((r) => r.n === p.n).map((r) => r.desf ? 0 : 1).join("");
    if (!g || g.chave !== chave || Date.now() - g.em > 15000) setTimeout(() => ler(p.id, chave)); // conferir produto redesenha a ficha: não relê a cada toque
    return `<div class="nv-bx vt-h" id="vth" data-id="${p.id}">${miolo(p.id)}</div>`;
  };

  let indo = false;
  document.addEventListener("click", async (ev) => {
    const t = ev.target.closest?.("[data-vt],[data-vtok],[data-vtdup],[data-vtdok],[data-vtmais],[data-vth]"); if (!t) return;
    const d = t.dataset;
    if (d.vt) return perguntar(d.vt);
    if (d.vtdup) return perguntarDup(d.vtdup);
    if (d.vtmais) { abertos.add(d.vtmais); return pinta(d.vtmais); }
    if (d.vth) { guardado[d.vth].erro = false; pinta(d.vth); return ler(d.vth, guardado[d.vth].chave); }
    if (indo) return; indo = true; t.disabled = true;
    try { if (d.vtok) await voltar(...d.vtok.split("|")); else await duplicar(d.vtdok); }
    catch (e) { toast(e.message); t.disabled = false; S.recarregarPedidos(); }
    finally { indo = false; }
  });
})();
