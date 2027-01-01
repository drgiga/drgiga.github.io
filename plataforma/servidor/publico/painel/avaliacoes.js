/* Avaliações no painel (27/12, desenho aprovado pelo Fernando): CRM > Avaliações. Aprovar, responder, recusar, pedir ao cliente
   e os ajustes. Tudo mora no servidor e vale na loja em até 1 minuto; nada daqui passa pelo botão Publicar. */
(() => {
  "use strict";
  const P = window.__painel, { S, V, render, toast, closeSheet, IMG } = P, I = P.I;
  const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);
  const API = (rota = "", metodo = "GET", corpo) => fetch("/api/admin/avaliacoes" + rota, { method: metodo, credentials: "same-origin", headers: { "Content-Type": "application/json" }, body: corpo ? JSON.stringify(corpo) : undefined })
    .then(async (r) => { const j = await r.json().catch(() => ({})); if (!r.ok) throw Object.assign(new Error(j.erro || "Não deu certo. Tente de novo."), { status: r.status }); return j; });
  const dia = (iso) => new Date(iso).toLocaleDateString("pt-BR", { day: "2-digit", month: "2-digit" });
  const val = (id) => document.getElementById(id)?.value.trim() ?? "", lig = (id) => !!document.getElementById(id)?.checked;
  const curto = (n) => String(n).split(" / ")[0], primeiro = (n) => String(n).trim().split(/\s+/)[0], um = (n, a, b) => `${n} ${n === 1 ? a : b}`;
  const foto = (id) => `/api/admin/avaliacoes/foto/${id}`;
  const thumb = (id) => { const p = (S.produtos || []).find((x) => x.id === id), u = p && IMG[p.k]; return u ? `<img class="thumb" src="${esc(u)}" alt="" loading="lazy">` : `<span class="thumb av-sf">${I("photo", "s")}</span>`; };
  const estrelas = (n, c = "") => `<span class="av-es ${c}" role="img" aria-label="${um(n, "estrela", "estrelas")}">${[1, 2, 3, 4, 5].map((i) => I("star", i <= n ? "on" : "")).join("")}</span>`;
  let D = null, falha = "", ocupado = false, aba = "", mostra = 30;
  const aqui = () => location.hash === "#avaliacoes", de = (s) => D.itens.filter((a) => a.situacao === s), uma = (id) => D.itens.find((a) => a.id === Number(id));
  const semMsg = (tel) => { const d = String(tel).replace(/\D/g, "").slice(-8); return d.length === 8 && (S.cl || []).some((c) => c.optout && String(c.cel || "").replace(/\D/g, "").slice(-8) === d); };
  async function carregar() {
    try { D = await API(); falha = ""; S.aval = de("pendente"); } catch (e) { if (e.status === 401 && aqui()) return location.reload(); falha = e.message; }
    if (aqui() || location.hash === "#crm") render();
  }
  { const st = document.createElement("style"); st.textContent = `.av-es{display:inline-flex;gap:1px;color:#d8d2c9;flex:none}.av-es svg{width:15px;height:15px;fill:none;stroke:currentColor}.av-es svg.on{color:#f5a623;fill:#f5a623}.av-es.g{gap:4px}.av-es.g svg{width:26px;height:26px}
.rows>.r.av-l{align-items:flex-start;padding:14px 16px}.av-l .thumb{width:44px;height:44px}.av-sf{display:grid;place-items:center;color:var(--ink3)}.av-l .t{min-width:0;flex:1}.av-h{display:flex;justify-content:space-between;align-items:center;gap:8px}.av-h b{overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.av-tx{margin:6px 0 0;font-size:13.5px;line-height:1.45;white-space:pre-line;overflow-wrap:anywhere}.av-l .av-tx{display:-webkit-box;-webkit-line-clamp:5;-webkit-box-orient:vertical;overflow:hidden}.av-fs{display:flex;flex-wrap:wrap;gap:7px;margin-top:9px}.av-fs a,.av-fs img{display:block;width:48px;height:48px;border-radius:9px;object-fit:cover;background:#f1eee9}.av-fs.g a,.av-fs.g img{width:88px;height:88px}
.av-bt{display:flex;gap:8px;margin-top:11px;max-width:420px}.av-bt .btn{flex:1;min-height:40px;justify-content:center}.av-re{margin-top:9px;padding:9px 11px;border-radius:10px;background:#f6f4f0;font-size:13px;line-height:1.4;overflow-wrap:anywhere}.av-re b{display:block;font-size:12px}
.av-aj .r{padding:12px 0!important}.av-aj .r[hidden]{display:none!important}.av-aj h3{font:750 14px Archivo,Inter,sans-serif;margin:18px 0 2px}.av-aj h3:first-child{margin-top:0}.av-aj .in{margin:0}`; document.head.append(st); }

  const vazio = (t) => P.card("", `<p class="sub" style="padding:18px 16px;margin:0">${t}</p>`);
  const onde = (a) => [curto(a.produto), a.sabor, "pedido " + a.pedido].filter(Boolean).join(" · ");
  const fotos = (a, c = "") => (a.fotos.length ? `<div class="av-fs ${c}">${a.fotos.map((f) => (c ? `<a href="${foto(f)}" target="_blank" rel="noopener" aria-label="Abrir foto">` : "") + `<img src="${foto(f)}" alt="Foto do cliente" loading="lazy">` + (c ? "</a>" : "")).join("")}</div>` : "");
  const linha = (a) => `<div class="r av-l">${thumb(a.produtoId)}<div class="t"><div class="av-h"><b>${esc(a.cliente)}</b>${estrelas(a.nota)}</div><small>${esc(onde(a))}</small>${a.texto ? `<p class="av-tx">${esc(a.texto)}</p>` : ""}${a.nota <= 3 && !a.resposta && a.situacao !== "recusada" ? '<span class="bd er" style="margin-top:7px">Nota baixa: vale responder</span>' : ""}${fotos(a)}${a.resposta ? `<div class="av-re"><b>Sua resposta</b>${esc(a.resposta)}</div>` : ""}
<div class="av-bt"><button class="btn s" data-avver="${a.id}">${a.situacao === "pendente" ? "Ver e responder" : "Abrir"}</button>${a.situacao === "aprovada" ? "" : `<button class="btn go" data-avok="${a.id}">${I("check", "s")}Aprovar</button>`}</div></div></div>`;
  const convite = (p) => { const nao = semMsg(p.telefone); return `<div class="r av-l">${thumb(p.produtoId)}<div class="t"><div class="av-h"><b>${esc(p.cliente)}</b><small>${dia(p.chegou)}</small></div><small>${esc(curto(p.produto))}${p.quantos > 1 ? ` e mais ${p.quantos - 1}` : ""} · pedido ${p.numero}</small>${nao ? '<span class="bd wa" style="margin-top:7px">Pediu para não receber mensagem</span>' : ""}<div class="av-bt"><button class="btn s" data-avtira="${p.id}">Tirar da lista</button>${nao ? "" : `<button class="btn go" data-avpede="${p.id}" aria-label="Pedir no WhatsApp">${I("zap", "s")}Pedir</button>`}</div></div></div>`; };
  V.avaliacoes = () => {
    const topo = P.ph("Avaliações", "", innerWidth <= 860 ? ["crm", "CRM"] : null) + P.pseg("crm");
    if (falha && !D) return topo + vazio("Não consegui carregar: " + esc(falha) + ' <button class="btn s" data-avrec style="margin-top:10px">Tentar de novo</button>');
    if (!D) { if (!ocupado) { ocupado = true; carregar().finally(() => { ocupado = false; }); } return topo + vazio("Carregando..."); }
    const pub = de("aprovada"), L = { pendente: de("pendente"), pedir: D.pedir, aprovada: pub, recusada: de("recusada") };
    if (!aba) aba = !L.pendente.length && L.pedir.length ? "pedir" : "pendente";
    const itens = L[aba], AB = [["pendente", "Para aprovar"], ["pedir", "Para pedir"], ["aprovada", "Na loja"], ["recusada", "Recusadas"]];
    const NADA = { pendente: "Nenhuma avaliação esperando você. Peça a quem já recebeu, em Para pedir.", pedir: `Ninguém para pedir agora. Aqui entra quem recebeu o pedido há ${um(D.regras.dias, "dia", "dias")} ou mais e ainda não avaliou.`, aprovada: "Nenhuma avaliação na loja ainda.", recusada: "Nenhuma avaliação recusada." };
    return topo + `<div class="clmh"><div><b>${pub.length ? "Nota média " + D.media.toFixed(1).replace(".", ",") : "Avaliações dos clientes"}</b><small>${pub.length ? um(pub.length, "publicada", "publicadas") : "Nenhuma publicada ainda"}</small></div><button class="btn s ic" data-avaj aria-label="Ajustar avaliações" style="width:40px;height:40px">${I("filtro", "s")}</button></div>
<div class="carf" role="tablist">${AB.filter(([k]) => k !== "recusada" || L[k].length || aba === k).map(([k, l]) => `<button class="chip ${k === aba ? "on" : ""}" role="tab" aria-selected="${k === aba}" data-avaba="${k}">${l} <em>${L[k].length}</em></button>`).join("")}</div>`
      + (itens.length ? P.card("", `<div class="rows">${itens.slice(0, mostra).map(aba === "pedir" ? convite : linha).join("")}</div>`) + (itens.length > mostra ? `<button class="btn s" data-avmais style="width:100%;min-height:44px;justify-content:center;margin-top:10px">Mostrar mais</button>` : "") : vazio(NADA[aba]))
      + (aba === "pedir" && itens.length ? `<p class="tiny">O WhatsApp abre com a mensagem e o link prontos, e a pessoa sai desta lista. ${D.regras.email ? "Quem deixou e-mail recebe o pedido sozinho e também sai daqui." : ""}</p>` : "");
  };

  const pe = (a, b) => `${a}<span style="flex:1"></span>${b}`;
  function ficha(id) {
    const a = uma(id); if (!a) return;
    const tel = a.telefone.replace(/\D/g, "").length >= 10;
    P.sheet(`Avaliação de ${a.cliente}`, `<div class="sbody"><div style="display:flex;gap:12px;align-items:center;margin-bottom:12px">${thumb(a.produtoId)}<div style="min-width:0"><b style="font-size:14.5px">${esc(curto(a.produto))}</b><div class="sub">${esc([a.sabor, "Pedido " + a.pedido, "avaliou em " + dia(a.em)].filter(Boolean).join(" · "))}</div></div></div>
${estrelas(a.nota, "g")}${a.texto ? `<p class="av-tx" style="font-size:15px;margin:10px 0 0">${esc(a.texto)}</p>` : '<p class="sub" style="margin:10px 0 0">Só deu a nota, sem escrever.</p>'}${fotos(a, "g")}
<p class="tiny" style="margin:12px 0 14px">Na loja aparece como <b>${esc(a.nome)}</b></p>
<label class="f">Resposta da loja (opcional)<textarea class="in" id="avR" rows="3" maxlength="600">${esc(a.resposta)}</textarea></label><p class="tiny" style="margin:0 0 10px">Aparece embaixo da avaliação, na página do produto.</p>
${tel ? `<div class="rows av-aj"><button class="r" data-avfala="${a.id}" style="width:100%;border:0;background:none;font:inherit;color:inherit;text-align:left;cursor:pointer"><div class="t"><b>Falar com o cliente</b><small>Abre o WhatsApp de ${esc(primeiro(a.cliente))}</small></div>${I("zap", "s")}</button></div>` : ""}</div>`,
    a.situacao === "aprovada" ? pe(`<button class="btn t" data-avnao="${a.id}" style="color:var(--ert)">Tirar da loja</button>`, `<button class="btn p" data-avresp="${a.id}">Salvar resposta</button>`)
      : pe(a.situacao === "recusada" ? "" : `<button class="btn t" data-avnao="${a.id}" style="color:var(--ert)">Recusar</button>`, `<button class="btn go" data-avok="${a.id}">${I("check", "s")}Aprovar</button>`));
  }
  function ajustes() {
    const r = D.regras, sw = (id, t, d, on) => `<div class="r"><div class="t"><b>${t}</b>${d ? `<small>${d}</small>` : ""}</div><label class="sw"><input type="checkbox" id="${id}" aria-label="${t}" ${on ? "checked" : ""}><i></i></label></div>`;
    const info = (t, d) => `<div class="r"><div class="t"><b>${t}</b><small>${d}</small></div><span class="bd">Ainda não</span></div>`;
    const dias = [...new Set([0, 1, 2, 3, 5, 7, 10, 15, 20, 30, r.dias])].sort((a, b) => a - b), cups = (S.cupons || []).filter((c) => c.on);
    P.sheet("Ajustar avaliações", `<div class="sbody av-aj"><h3>Pedir ao cliente</h3><div class="rows"><div class="r"><div class="t"><b>Quando pedir</b><small>Depois da entrega ou retirada</small></div><select class="in" id="avD" aria-label="Quando pedir" style="width:122px">${dias.map((d) => `<option value="${d}" ${d === r.dias ? "selected" : ""}>${d ? um(d, "dia", "dias") : "Na hora"}</option>`).join("")}</select></div>
${sw("avF", "Aceitar foto", "Até 3 por avaliação", r.foto)}<div class="r"><div class="t"><b>Cupom de agradecimento</b><small>Aparece depois de avaliar, com qualquer nota</small></div><select class="in" id="avC" aria-label="Cupom de agradecimento" style="width:132px"><option value="">Sem cupom</option>${cups.map((c) => `<option ${c.c === r.cupom ? "selected" : ""}>${esc(c.c)}</option>`).join("")}${r.cupom && !cups.some((c) => c.c === r.cupom) ? `<option selected>${esc(r.cupom)}</option>` : ""}</select></div>
${D.emailPronto ? sw("avE", "Pedir por e-mail, sozinho", "Para quem deixou e-mail, no máximo um por semana a cada pessoa, a partir de quando você ligar", r.email) + '<div class="r"><div class="t"><b>Ver como chega</b><small>Manda um exemplo para o e-mail do seu login</small></div><button class="btn s" data-avtst>Mandar teste</button></div>' : info("E-mail automático", "Falta ligar o e-mail da loja")}${info("WhatsApp automático", "Precisa do WhatsApp oficial")}</div>
<label class="f" style="margin-top:12px">Mensagem do WhatsApp<textarea class="in" id="avM" rows="7" maxlength="700">${esc(r.mensagem)}</textarea></label><p class="tiny" style="margin:0">{nome}, {numero}, {produto} e {link} são trocados pelos dados do pedido. <button class="btn lk" data-avpad>Voltar ao texto original</button></p>
${D.emailPronto ? `<label class="f" style="margin-top:12px">Texto do e-mail<textarea class="in" id="avX" rows="4" maxlength="400">${esc(r.emailTexto)}</textarea></label><p class="tiny" style="margin:0">Vai com os produtos da compra e o botão de avaliar. Não ponha oferta nem cupom aqui: este e-mail é só para avisos da compra.</p>` : ""}
<h3>Onde aparece na loja</h3><div class="rows">${sw("avP", "Página do produto", "", r.produto)}${sw("avK", "Estrelas nos cartões", "", r.cartoes)}${sw("avI", "Página inicial", "Notas 4 e 5 com comentário", r.inicio)}</div>
<label class="f" style="margin-top:12px">Título na página inicial<input class="in" id="avT" maxlength="50" value="${esc(r.titulo)}"></label></div>`, pe("", '<button class="btn p" data-avajok>Salvar</button>'));
  }
  const decidir = async (id, acao, msg) => { const el = document.getElementById("avR"); await API("/" + id, "POST", { acao, ...(el ? { resposta: el.value } : {}) }); if (el) closeSheet(); await carregar(); toast(msg); };
  const abrirZap = async (id) => { const r = await API("/convite/" + id, "POST", { marcar: true, enviou: true }); if (!r.whatsapp) throw new Error("Esse pedido não tem um WhatsApp válido."); D = null; location.href = `https://wa.me/${r.whatsapp}?text=${encodeURIComponent(r.mensagem)}`; };
  const copiar = async (t) => { try { await navigator.clipboard.writeText(t); toast("Link copiado."); } catch { prompt("Copie:", t); } };

  // linha no fim do CRM, em Atender: o caminho até aqui no celular (no computador há também o menu do lado)
  S.avCrm = () => { const a = D ? de("pendente").length : 0, p = D ? D.pedir.length : 0;
    return `<button class="am-i" data-go="avaliacoes"><span class="ai">${I("avaliacoes", "s")}</span><span>Avaliações de clientes<small>${a ? um(a, "para aprovar", "para aprovar") : p ? um(p, "pessoa para pedir", "pessoas para pedir") : "Pedir, aprovar e responder"}</small></span>${I("chev", "s")}</button>`; };

  // pedido entregue ou retirado: pedir a opinião dali mesmo
  S.avPed = (p) => {
    if (!p.real || p.ol || !/^(entregue|retirado)$/.test(p.sitS || "")) return "";
    const L = (D?.itens || []).filter((a) => a.pedido === p.n), id = "DG" + p.n;
    return P.card("Avaliação", `<div class="cb" style="padding-top:4px">${L.length ? L.map((a) => `<button class="btn t" data-avver="${a.id}" style="padding-left:0;gap:8px;max-width:100%">${estrelas(a.nota)}<span style="overflow:hidden;text-overflow:ellipsis">${esc(curto(a.produto))}</span></button>`).join("") : `<p class="sub" style="margin:0">Peça a opinião de ${esc(primeiro(p.cli))} sobre a compra. A avaliação só vai para a loja depois que você aprovar.</p>`}</div>`,
      "", L.length ? "" : `<button class="btn s" data-avlink="${id}">${I("copy", "s")}Copiar link</button><button class="btn s" data-avpede="${id}">${I("zap", "s")}Pedir no WhatsApp</button>`);
  };

  const AC = {
    avrec: () => { falha = ""; D = null; render(); }, avaba: (k) => { aba = k; mostra = 30; render(); }, avmais: () => { mostra += 30; render(); },
    avver: ficha, avaj: ajustes,
    avok: (id) => decidir(id, "aprovar", document.getElementById("avR")?.value.trim() ? "Aprovada, com a sua resposta. Aparece na loja em até 1 minuto." : "Aprovada. Aparece na loja em até 1 minuto."),
    avnao: (id) => { const pub = uma(id).situacao === "aprovada"; if (pub && !confirm("Tirar esta avaliação da loja? Você pode aprovar de novo depois, em Recusadas.")) return; return decidir(id, "recusar", pub ? "Saiu da loja." : "Recusada. Fica guardada em Recusadas."); },
    avresp: (id) => decidir(id, "responder", "Resposta salva."),
    avfala: (id) => { const a = uma(id), d = a.telefone.replace(/\D/g, ""); location.href = `https://wa.me/${d.length >= 12 ? d : "55" + d}?text=${encodeURIComponent(`Oi, ${primeiro(a.cliente)}! Vi sua avaliação do pedido #${a.pedido}. `)}`; },
    avpede: abrirZap,
    avlink: async (id) => copiar((await API("/convite/" + id, "POST", { marcar: false })).link),
    avtira: async (id) => { await API("/convite/" + id, "POST", { marcar: true }); await carregar(); toast("Saiu da lista. O pedido continua podendo avaliar pelo link."); },
    avtst: async () => { const r = await API("/teste", "POST", { emailTexto: val("avX") }); toast("Teste enviado para " + r.para); },
    avpad: () => { document.getElementById("avM").value = D.padrao.mensagem; },
    avajok: async () => { D.regras = await API("/regras", "PUT", { dias: Number(val("avD")), foto: lig("avF"), cupom: val("avC"), mensagem: val("avM"), produto: lig("avP"), cartoes: lig("avK"), inicio: lig("avI"), titulo: val("avT"), ...(D.emailPronto ? { email: lig("avE"), emailTexto: val("avX") } : {}) }).then((r) => r.regras ?? r); closeSheet(); await carregar(); toast("Ajustes salvos. Valem na loja em até 1 minuto."); },
  };
  const SEL = Object.keys(AC).map((k) => `[data-${k}]`).join(",");
  document.addEventListener("click", async (ev) => {
    const b = ev.target.closest?.(SEL);
    if (!b) { if (ev.target.closest?.('[data-go="avaliacoes"],[data-sub="avaliacoes"]')) { D = null; aba = ""; mostra = 30; } return; }
    ev.preventDefault(); ev.stopImmediatePropagation();
    const k = Object.keys(AC).find((x) => b.dataset[x] !== undefined);
    if (b.disabled) return; b.disabled = true;
    try { await AC[k](b.dataset[k]); } catch (e) { if (e.status === 401) return location.reload(); toast(e.message); } finally { b.disabled = false; }
  }, true);
  window.addEventListener("pageshow", (e) => { if (e.persisted && aqui()) { D = null; render(); } }); // voltou do WhatsApp
  window.__avalPronto = carregar; // o Início mostra quantas esperam aprovação
  if (window.__avisosPode) carregar();
})();
