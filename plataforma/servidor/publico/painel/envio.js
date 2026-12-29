/* Pedidos do site no Olist (28/12). Só aparece quando o servidor libera (PEDIDOS_OLIST). Configurar > Pedidos do site no Olist liga e
   desliga; no pedido, mostra a venda criada lá ou o que a loja precisa decidir (cliente em dúvida, venda repetida, produto sem par). */
(() => {
  "use strict";
  const P = window.__painel, { S, V, render, toast, closeSheet } = P, I = P.I;
  const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);
  const API = (c, m = "GET", b) => fetch("/api/admin/" + c, { method: m, credentials: "same-origin", headers: { "Content-Type": "application/json" }, ...(b ? { body: JSON.stringify(b) } : {}) })
    .then(async (r) => { const j = await r.json().catch(() => ({})); if (!r.ok) throw Object.assign(new Error(j.erro || "Não deu certo. Tente de novo."), { status: r.status }); return j; });
  const NOME = { desligado: "Desligado", teste: "Em teste", ligado: "Ligado" }, FORMA = { pix: "Pix", cartao: "Cartão", dinheiro: "Dinheiro" };
  let D = null, O = null, lendo = false, quem = null; // O: opções do Olist, lidas uma vez por visita

  // ---------- no pedido ----------
  const para = (e) => e.estado === "parado" || e.estado === "divergente";
  const txt = (e) => e.estado === "conferido" ? (e.numero ? `Venda ${e.numero} no Olist` : "Já está no Olist") : e.estado === "divergente" ? (e.duvida === "cancelado" ? "Cancele a venda no Olist" : "Confira a venda no Olist") : e.estado === "parado" ? (e.duvida === "cliente" ? "Escolha o cliente no Olist" : e.duvida === "repetido" ? "Pode já estar no Olist" : e.duvida === "frete" ? "Frete a confirmar" : "Não foi para o Olist") : "Indo para o Olist";
  // pedido cancelado só pede atenção quando a venda está, ou pode estar, viva no Olist
  const viva = (e) => e.estado === "divergente" || !!e.tentou;
  const apPara = (e) => e.ap === "parado" || e.ap === "desfeito"; // venda paga: aprovar e dar baixa no Olist (29/12)
  S.envTxt = (p) => apPara(p.envio) && !para(p.envio) ? "Confira o pagamento no Olist" : para(p.envio) && (p.st != 5 || viva(p.envio)) ? (p.st == 5 && p.envio.estado === "parado" ? "Pode estar no Olist: confira" : txt(p.envio)) : "";
  const recusado = (e) => e.estado === "fila" && !!e.erro; // o Olist recusou e o servidor vai tentar de novo sozinho
  const botoes = (id, e) => {
    const b = (acao, t, k = "s") => `<button class="btn ${k}" style="margin:0 6px 6px 0" data-${acao === "ver" ? `encli="${id}"` : `enac="${id}|${acao}"`}>${t}</button>`, ja = b("ja_lancado", "Já está no Olist");
    return e.estado === "divergente" ? b("ja_lancado", e.duvida === "cancelado" ? "Já cancelei no Olist" : "Já conferi") : recusado(e) ? b("tentar", "Tentar agora") : e.estado !== "parado" ? "" : e.duvida === "cliente" ? b("ver", "Escolher cliente", "p") + ja : e.duvida === "repetido" ? b("ja_lancado", "É o mesmo pedido", "p") + b("enviar", "É outra compra") : e.duvida === "frete" ? b("sem_frete", "Enviar sem o frete", "p") + ja : b("tentar", "Tentar de novo", "p") + ja;
  };
  const apBotoes = (id, e) => (e.ap === "parado" ? `<button class="btn p" style="margin:0 6px 6px 0" data-enap="${id}|tentar">Tentar de novo</button>` : "") + `<button class="btn s" style="margin:0 6px 6px 0" data-enap="${id}|resolvido">Já acertei no Olist</button>`;
  const FIM = { recebida: "aprovada e recebida", sem_conta: "aprovada, sem conta a receber", loja: "acertada por vocês" };
  const pronta = (e) => txt(e) + (e.ap === "feito" ? `, ${FIM[e.apFim] || "aprovada"}.` : e.ap ? ". Aprovando." : ".");
  S.envCard = (p) => { const e = p.envio; if (apPara(e) && !para(e)) return `<div class="cb" style="padding-top:4px"><p class="sub" style="margin:0 0 10px">${esc(txt(e))}. ${esc(e.apErro)}</p>${apBotoes(p.id, e)}</div>`; return `<div class="cb" style="padding-top:4px"><p class="sub" style="margin:0 0 10px">${para(e) ? esc(e.erro) : recusado(e) ? "O Olist ainda não aceitou. Tento de novo sozinho. " + esc(e.erro) : e.estado === "conferido" ? pronta(e) : "O pedido está indo para o Olist. Leva alguns minutos."}</p>${botoes(p.id, e)}</div>`; };

  // ---------- escolher o cliente ----------
  function telaCliente() {
    P.sheet("Quem é o cliente?", `<div class="sbody"><p class="sub">No pedido: <b>${esc(quem.nome)}</b>, ${esc(quem.celular)}</p>
<div class="rows">${quem.itens.map((x) => `<div class="r" style="flex-wrap:wrap"><div class="t"><b>${esc(x.nome || "Sem nome")}</b><small>${esc([x.celular, x.motivos.join(", ")].filter(Boolean).join(" · "))}</small></div><button class="btn p" data-enusar="${x.id}">É este</button></div>`).join("") || '<div class="r"><div class="t"><small>Nenhum cadastro parecido agora. Pode criar um novo.</small></div></div>'}</div>
<button class="btn s" style="margin-top:14px" data-ennovo>Nenhum destes: criar cadastro novo</button></div>`, '<span style="flex:1"></span><button class="btn s" data-close>Voltar</button>');
  }
  const decidir = async (id, acao, contatoId) => { await API(`pedidos/${id}/envio-olist`, "POST", { acao, contatoId }); D = await API("pedidos-olist"); await S.recarregarPedidos(); closeSheet(); toast(acao === "ja_lancado" ? "Anotado." : "Vai para o Olist em alguns minutos."); };

  // ---------- Configurar ----------
  const menu = V.menu, parados = () => D.itens.filter((x) => (para(x) && (x.situacao !== "cancelado" || viva(x))) || apPara({ ap: x.ap_estado })).length, linha = () => `Envio: ${NOME[D.modo].toLowerCase()}${parados() ? ` · ${parados()} para resolver` : ""}`;
  V.menu = () => menu() + (D ? P.card("", `<div class="rows"><div class="r click" data-enabrir role="button" tabindex="0"><span class="ib">${I("check", "s")}</span><div class="t"><b>Pedidos do site no Olist</b><small>${linha()}</small></div>${I("chev", "s")}</div></div>`) : "");
  const lista = (rot, campo, l, atual) => `<label class="f">${rot}<select class="in" data-encampo="${campo}"><option value="">Escolha</option>${l.map((x) => `<option value="${Number(x.id)}" ${Number(x.id) === atual ? "selected" : ""}>${esc(x.nome || x.id)}</option>`).join("")}</select></label>`;
  function tela() {
    const p = O?.palpite, v = (k) => D[k] ?? p?.[k] ?? null, f = (k) => D.formas[k] ?? p?.formas?.[k] ?? null;
    const l = D.itens.map((x) => { const ap = { ap: x.ap_estado }, ruim = apPara(ap) && !para(x); return `<div class="r" style="flex-wrap:wrap"><div class="t" style="min-width:0"><b>Pedido #${x.numero} · ${esc(x.nome || "Cliente")}</b><small style="overflow-wrap:anywhere">${x.erro ? esc(x.erro) : ruim ? esc(x.ap_erro) : x.ap_estado === "feito" ? `No Olist: ${FIM[x.ap_fim] || "aprovada"}` : x.contato_criado ? "Cliente cadastrado agora" : ""}</small></div><span class="bd ${ruim ? "er" : x.estado === "conferido" ? "ok" : para(x) ? "er" : "wa"}">${x.estado === "cancelado" ? "Cancelado" : esc(txt({ ...x, numero: x.olist_numero }))}</span>${para(x) || recusado(x) ? `<div style="width:100%;margin-top:8px">${botoes(x.pedido_id, x)}</div>` : ruim ? `<div style="width:100%;margin-top:8px">${apBotoes(x.pedido_id, ap)}</div>` : ""}</div>`; }).join("");
    P.sheet("Pedidos do site no Olist", `<div class="sbody"><p class="sub">O pedido pago pelo site, ou que você passar para Separando, vira uma venda no Olist, com cliente, produtos, desconto, frete e pagamento. Vale para os pedidos feitos depois de ligar.</p>
<div role="group" aria-label="Pedidos do site no Olist" style="display:flex;gap:6px">${Object.keys(NOME).map((m) => `<button class="btn ${D.modo === m ? "p" : "s"}" style="flex:1;padding-left:4px;padding-right:4px" data-enmodo="${m}" aria-pressed="${D.modo === m}">${NOME[m]}</button>`).join("")}</div>
<p class="tiny" style="margin:8px 0 16px">Em teste, só vai pedido de cliente com o nome começando por TESTE. ${D.provado && D.aprovar === "pago" && !D.provadoAprovar ? "Falta um teste de venda paga, no Pix ou no cartão, para poder ligar." : D.provado ? "O teste já foi feito e a venda chegou certa." : "Só dá para ligar depois de um teste que deu certo."}</p>
<b class="rl-pt" style="display:block">Cliente</b><p class="tiny" style="margin:2px 0 16px">Procuro no Olist pelo CPF, celular e e-mail. Se existe, uso o cadastro. Se não existe, crio. Na dúvida, o pedido para e você escolhe.</p>
<b class="rl-pt" style="display:block;margin-bottom:6px">Como a venda entra no Olist</b>${O ? lista("Vendedor", "vendedor", O.vendedores, v("vendedor")) + lista("Depósito de onde sai", "deposito", O.depositos, v("deposito")) + (O.falhaDepositos ? `<p class="tiny" style="margin:-6px 0 14px">Não consegui ler os depósitos do Olist agora. Feche e abra de novo. Motivo: ${esc(O.falhaDepositos)}.</p>` : "") + Object.keys(FORMA).map((k) => lista(FORMA[k], "formas." + k, O.formas, f(k))).join("") + `<label class="f">Aprovar a venda no Olist<select class="in" data-enaprovar><option value="pago" ${D.aprovar === "pago" ? "selected" : ""}>Quando o dinheiro entrar</option><option value="manual" ${D.aprovar === "manual" ? "selected" : ""}>Eu aprovo no Olist</option></select></label><p class="tiny" style="margin:-6px 0 14px">Paga no site: aprova em seguida. Dinheiro ou WhatsApp: aprova quando você registrar o pagamento no pedido. A conta a receber já fica como recebida, pelo valor cheio, sem a taxa do cartão.</p>` + '<button class="btn s" data-ensalvar>Salvar</button>' : `<p class="tiny" data-enopc>${lendo ? "Buscando as opções no Olist. Leva alguns segundos." : "Não consegui ler as opções do Olist agora. Feche e abra de novo."}</p>`}
${l ? `<b class="rl-pt" style="display:block;margin-top:18px">Últimos pedidos</b><div class="rows">${l}</div>` : ""}</div>`, '<span style="flex:1"></span><button class="btn s" data-close>Fechar</button>');
  }
  function campos() {
    const b = { formas: {} };
    for (const s of document.querySelectorAll("[data-encampo]")) { const [a, k] = s.dataset.encampo.split("."); if (!s.value) throw new Error("Escolha o vendedor, o depósito e as formas de pagamento."); if (k) b.formas[k] = +s.value; else b[a] = +s.value; }
    const a = document.querySelector("[data-enaprovar]"); if (a) b.aprovar = a.value;
    return b;
  }
  const AC = {
    // abre na hora com o que é nosso; as listas do Olist, mais lentas, entram em seguida
    enabrir: async () => {
      D = await API("pedidos-olist"); if (O?.falhaDepositos) O = null; const ler = !O && !lendo; if (ler) lendo = true; tela(); if (!ler) return;
      try { O = await API("pedidos-olist/opcoes"); } catch { O = null; } finally { lendo = false; }
      if (document.querySelector("[data-enopc]")) { const y = document.querySelector(".sbody").scrollTop; tela(); document.querySelector(".sbody").scrollTop = y; }
    },
    ensalvar: async () => { D = await API("pedidos-olist", "PUT", campos()); tela(); toast("Salvo."); },
    enmodo: async (b) => {
      const m = b.dataset.enmodo; if (m === D.modo) return;
      if (m === "ligado" && !confirm("Ligar? A partir de agora, todo pedido do site pago ou em separação vira uma venda de verdade no Olist. Não lance mais esses pedidos à mão.")) return;
      D = await API("pedidos-olist", "PUT", { ...(m === "desligado" ? {} : campos()), modo: m }); await S.recarregarPedidos(); tela(); toast(linha() + ".");
    },
    encli: async (b) => { quem = { id: b.dataset.encli, ...(await API(`pedidos/${b.dataset.encli}/envio-olist`)) }; telaCliente(); },
    enusar: async (b) => { await decidir(quem.id, "cliente", +b.dataset.enusar); },
    ennovo: async () => { if (quem.itens.length && !confirm("Criar um cadastro novo? O Olist vai ficar com mais de um cadastro com estes dados.")) return; await decidir(quem.id, "cliente_novo"); },
    enap: async (b) => {
      const [id, acao] = b.dataset.enap.split("|");
      if (acao === "resolvido" && !confirm("A venda e a conta deste pedido já estão certas no Olist?")) return;
      await API(`pedidos/${id}/aprovacao-olist`, "POST", { acao }); D = await API("pedidos-olist"); await S.recarregarPedidos(); closeSheet(); toast(acao === "tentar" ? "Vou tentar de novo." : "Anotado.");
    },
    enac: async (b) => {
      const [id, acao] = b.dataset.enac.split("|");
      if (acao === "ja_lancado" && !/cancelei/.test(b.textContent) && !confirm("A venda deste pedido já está certa no Olist? O painel não vai mais enviar.")) return;
      if (acao === "enviar" && !confirm("É outra compra do mesmo cliente? Vou criar mais uma venda no Olist.")) return;
      await decidir(id, acao);
    },
  };
  const SEL = Object.keys(AC).map((k) => `[data-${k}]`).join(",");
  document.addEventListener("click", async (ev) => {
    const b = ev.target.closest?.(SEL); if (!b) return;
    ev.preventDefault(); ev.stopImmediatePropagation();
    if (b.disabled) return; b.disabled = true;
    try { await AC[Object.keys(AC).find((x) => b.dataset[x] !== undefined)](b); } catch (e) { if (e.status === 401) return location.reload(); toast(e.message); } finally { b.disabled = false; }
  }, true);
  document.addEventListener("keydown", (e) => { if ((e.key === "Enter" || e.key === " ") && e.target.matches?.("div[data-enabrir]")) { e.preventDefault(); e.target.click(); } });
  API("pedidos-olist").then((d) => { if (!d.existe) return; D = d; if (location.hash.startsWith("#mais")) render(); }).catch(() => {});
})();
