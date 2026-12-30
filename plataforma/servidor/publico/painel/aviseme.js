/* Avise-me no painel (27/12, imagem aprovada por Fernando): Gerenciar > Avise-me. Mostra quem espera cada produto, quem falta avisar
   e os ajustes. O e-mail sai sozinho pelo servidor; daqui a loja só avisa quem deixou apenas o WhatsApp. */
(() => {
  "use strict";
  const P = window.__painel, { S, render, toast, closeSheet, go } = P, I = P.I;
  const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);
  const API = (c = "", m = "GET", b) => fetch("/api/admin/avise" + c, { method: m, credentials: "same-origin", keepalive: m !== "GET", headers: { "Content-Type": "application/json" }, ...(b ? { body: JSON.stringify(b) } : {}) })
    .then(async (r) => { const j = await r.json().catch(() => ({})); if (!r.ok) throw Object.assign(new Error(j.erro || "Não deu certo. Tente de novo."), { status: r.status }); return j; });
  const fone = (d) => (d.length === 11 ? `(${d.slice(0, 2)}) ${d.slice(2, 7)}-${d.slice(7)}` : d);
  const dia = (iso) => new Date(iso).toLocaleDateString("pt-BR", { day: "2-digit", month: "2-digit" });
  let D = null, falha = "", lendo = false, lidoEm = 0;
  const aqui = () => S.pview === "interessados" && /^#produtos/.test(location.hash);
  async function carregar() {
    if (lendo) return; lendo = true;
    try { D = await API(); falha = ""; S.avFaltam = D.faltam.length; } catch (e) { if (e.status === 401) return location.reload(); falha = e.message; }
    finally { lendo = false; lidoEm = Date.now(); }
    if (aqui() || location.hash === "#inicio" || !location.hash) render();
  }
  { const st = document.createElement("style"); st.textContent = `.av3{display:grid;grid-template-columns:repeat(3,1fr);padding:16px 6px;text-align:center}.av3 b{display:block;font-size:25px;line-height:1.2;font-variant-numeric:tabular-nums}.av3 span{font-size:13px;color:var(--mut,#5f5f66);line-height:1.3;display:block}
.avr{align-items:center}.avr img,.avr .avi{width:46px;height:46px;flex:none;object-fit:contain;border-radius:10px;border:1px solid #e8e8e6;background:#fff}.avr .t{min-width:0}.avr .t small{overflow-wrap:anywhere}.avr .avn{font-size:19px;font-variant-numeric:tabular-nums}.avr .btn{white-space:nowrap}
.avx{width:36px;height:44px;flex:none;border:0;background:none;color:#5f5f66;font-size:22px;line-height:1;cursor:pointer}`; document.head.append(st); }

  const foto = (x) => { const u = x.img ? (/^https?:/.test(x.img) ? x.img : (window.__loja || "") + x.img) : ""; return u ? `<img src="${esc(u)}" alt="" loading="lazy">` : '<span class="avi"></span>'; };
  const vazio = (t) => P.card("", `<p class="sub" style="padding:18px 16px;margin:0">${t}</p>`);
  const canais = (x) => { const z = x.n - x.e; return !z ? `${x.n} por e-mail` : !x.e ? `${x.n} por WhatsApp` : `${x.e} por e-mail, ${z} só WhatsApp`; };
  const item = (x) => `<div class="r avr">${foto(x)}<div class="t"><b>${esc(x.nome)}</b><small>${x.rotulo ? esc(x.rotulo) + " · " : ""}${canais(x)}</small></div><b class="avn">${x.n}</b></div>`;
  const falta = (x) => {
    const zap = x.telefone, href = zap ? `https://wa.me/55${zap}?text=${encodeURIComponent(x.texto)}` : `mailto:${encodeURIComponent(x.email)}?subject=${encodeURIComponent("Chegou! " + x.nome)}&body=${encodeURIComponent(x.texto)}`;
    return `<div class="r avr">${foto(x)}<div class="t"><b>${zap ? fone(zap) : esc(x.email)}</b><small>${esc(x.nome)}${x.rotulo ? ", " + esc(x.rotulo) : ""} · voltou em ${dia(x.chegou_em)}</small></div><a class="btn go" data-avmok="${x.id}" href="${esc(href)}">${zap ? I("zap", "s") : ""}Avisar</a><button class="avx" data-avmtirar="${x.id}" aria-label="Tirar da lista">×</button></div>`;
  };
  const quando = (iso) => dia(iso) + ", " + new Date(iso).toLocaleTimeString("pt-BR", { hour: "2-digit", minute: "2-digit" }).replace(":", "h");
  // por onde foi: o e-mail sai sozinho; o resto a loja mandou à mão
  const feito = (x) => { const m = x.canal === "email", zap = !m && x.telefone; return `<div class="r avr">${foto(x)}<div class="t"><b>${zap ? fone(zap) : esc(x.email)}</b><small>${esc(x.nome)}${x.rotulo ? ", " + esc(x.rotulo) : ""}</small><small>${m ? "E-mail automático" : zap ? "WhatsApp" : "E-mail da loja"} · ${quando(x.em)}</small></div></div>`; };
  let todos = false;
  const jaForam = () => { const l = D.feitos ?? [], v = todos ? l : l.slice(0, 5); return l.length ? P.card("Voltou ao estoque: já avisados", `<div class="rows">${v.map(feito).join("")}</div>${l.length > v.length ? `<button class="btn t" data-avmtodos style="width:100%;min-height:48px">Ver todos (${l.length})</button>` : ""}`) : ""; };
  S.aviseTela = (seg) => {
    const topo = P.ph("Gerenciar", D ? `<button class="btn s" data-avmaj>${I("filtro", "s")}Ajustar</button>` : "") + seg;
    if (!D || Date.now() - lidoEm > 5000) { if (!falha || D) carregar(); }
    if (falha && !D) return topo + vazio(`Não consegui carregar: ${esc(falha)} <button class="btn s" data-avmrec style="margin-top:10px">Tentar de novo</button>`);
    if (!D) return topo + vazio("Carregando...");
    return topo + (D.ajuste.ativo ? "" : '<div class="rl-av"><span>O Avise-me está desligado na loja.</span><button data-avmaj>Ajustar</button></div>')
      + P.card("", `<div class="av3"><div><b>${D.total}</b><span>esperando</span></div><div><b>${D.avisados}</b><span>avisados em 30 dias</span></div><div><b>${D.compraram}</b><span>compraram depois</span></div></div>`)
      + (D.faltam.length ? P.card("Voltou ao estoque: falta avisar", `<div class="rows">${D.faltam.map(falta).join("")}</div>`) : "")
      + jaForam()
      + (D.esperando.length ? P.card("Mais esperados", `<div class="rows">${D.esperando.map(item).join("")}</div>`) : vazio("Ninguém esperando agora. Quando um cliente tocar em Avise-me na loja, ele aparece aqui."));
  };
  const chave = (k, on, rot, trava) => `<label class="sw"><input type="checkbox" data-avm="${k}" ${on ? "checked" : ""} ${trava ? "disabled" : ""} aria-label="${esc(rot)}"><i></i></label>`;
  const linha = (t, d, x) => `<div class="r"><div class="t"><b>${t}</b><small>${d}</small></div>${x}</div>`;
  function ajustar() {
    const a = D.ajuste;
    P.sheet("Ajustar o Avise-me", `<div class="sbody"><div class="card" style="margin:0 0 16px"><div class="rows">
${linha("Avise-me na loja", "Botão no sabor e no produto esgotado", chave("ativo", a.ativo, "Avise-me na loja"))}
${linha("Avise-me na lista de produtos", "No lugar do botão Esgotado", chave("lista", a.lista, "Avise-me na lista de produtos"))}
${linha("Avisar por e-mail sozinho", D.emailLigado ? "Sai quando o estoque volta" : "Falta ligar o domínio da loja. Até lá, a loja pede só o WhatsApp", chave("email", D.emailLigado && a.email, "Avisar por e-mail sozinho", !D.emailLigado))}
${D.emailLigado ? linha("Ver como chega", "Manda um aviso de teste para o e-mail do seu login", '<button class="btn s" data-avmtst>Mandar teste</button>') : ""}
${linha("Avisar por WhatsApp sozinho", "Depende do WhatsApp oficial", chave("zap", false, "Avisar por WhatsApp sozinho", true))}
${linha("Me avisar no celular", "Quando voltar ao estoque com gente esperando", chave("celular", a.celular, "Me avisar no celular"))}</div></div>
<label class="f">Texto do aviso<textarea class="in" id="avmT" rows="4" maxlength="400">${esc(a.texto)}</textarea><small class="tiny" style="margin:0">{produto} vira o nome do produto com o sabor. {sabor} vira só o sabor.</small></label></div>`,
      `<button class="btn t" data-avmpad>Texto original</button><span style="flex:1"></span><button class="btn s" data-close>Fechar</button><button class="btn p" data-avmtx>Salvar texto</button>`);
  }
  const falhou = (e) => { if (e.status === 401) return location.reload(); toast(e.message); };
  document.addEventListener("change", (ev) => {
    const k = ev.target?.dataset?.avm; if (!k) return;
    ev.stopImmediatePropagation(); const on = ev.target.checked;
    API("", "PUT", { [k]: on }).then((j) => { D.ajuste = j.ajuste; toast(k === "ativo" ? (on ? "Avise-me ligado na loja" : "Avise-me desligado na loja") : "Salvo"); render(); }).catch((e) => { ev.target.checked = !on; falhou(e); });
  }, true);
  document.addEventListener("click", (ev) => {
    const t = ev.target.closest?.("[data-avmaj],[data-avmrec],[data-avmok],[data-avmtirar],[data-avmtx],[data-avmpad],[data-avmtst],[data-avmtodos]"); if (!t) return;
    const d = t.dataset; ev.stopImmediatePropagation();
    if (d.avmok === undefined) ev.preventDefault(); // "Avisar" segue o link e, junto, sai da lista
    const sair = (id, tirar) => { D.faltam = D.faltam.filter((x) => x.id !== +id); S.avFaltam = D.faltam.length; API("/avisado", "POST", { id: +id, tirar }).then(() => { toast(tirar ? "Tirado da lista" : "Marcado como avisado"); carregar(); }, (e) => { falhou(e); carregar(); }); };
    if (d.avmok) return sair(d.avmok, false); // manda antes de a página sair para o WhatsApp (keepalive termina o envio)
    if (d.avmtirar) { if (d.certeza) return sair(d.avmtirar, true); d.certeza = "1"; t.textContent = "Tirar?"; t.style.cssText = "width:auto;font-size:14px;font-weight:700"; return; }
    if (d.avmtodos !== undefined) { todos = true; return render(); }
    if (d.avmaj !== undefined) return ajustar();
    if (d.avmrec !== undefined) { falha = ""; return void carregar().then(render); }
    if (d.avmtst !== undefined) {
      if (t.disabled) return; t.disabled = true; t.textContent = "Mandando...";
      return void API("/teste", "POST").then((j) => toast("Teste enviado para " + j.para), falhou).finally(() => { t.disabled = false; t.textContent = "Mandar teste"; });
    }
    if (d.avmpad !== undefined) { document.getElementById("avmT").value = D.padrao; return; }
    API("", "PUT", { texto: document.getElementById("avmT").value }).then((j) => { D.ajuste = j.ajuste; closeSheet(true); toast("Texto salvo"); carregar(); }).catch(falhou);
  }, true);

  // tela parada aberta: a lista se atualiza sozinha (o estoque volta sem ninguém tocar em nada aqui)
  setInterval(() => { if (D && aqui() && !document.hidden && !document.querySelector("#layer")?.childElementCount && !document.querySelector("[data-certeza]")) carregar(); }, 30_000);
  const abrir = () => { closeSheet(true); S.pview = "interessados"; D = null; go("produtos"); };
  navigator.serviceWorker?.addEventListener("message", (e) => { if (e.data?.aviso === "abrir" && e.data.avise) abrir(); });
  window.__avisePronto = () => {
    if (new URLSearchParams(location.search).get("avise")) { history.replaceState(null, "", location.pathname + location.hash); abrir(); }
    carregar();
  };
  if (window.__avisosPode) window.__avisePronto(); // este arquivo chegou depois do painel pronto
})();
