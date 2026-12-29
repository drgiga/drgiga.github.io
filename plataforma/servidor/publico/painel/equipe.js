/* Equipe e login no painel (28/12): Configurar > Equipe e login. Carregado depois do real.js.
   O dono convida, a pessoa cria a própria senha pelo link. Nenhuma senha passa por esta tela. */
(() => {
  "use strict";
  const P = window.__painel, { S, V, render, toast, I } = P;
  const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);
  const API = (caminho = "", corpo) => fetch("/api/admin/equipe" + caminho, { method: corpo ? "POST" : "GET", credentials: "same-origin", headers: { "Content-Type": "application/json" }, body: corpo ? JSON.stringify(corpo) : undefined })
    .then(async (r) => { const j = await r.json().catch(() => ({})); if (!r.ok) throw Object.assign(new Error(j.erro || "Não deu certo. Tente de novo."), { status: r.status, campo: j.campo }); return j; });
  const quando = (iso) => new Date(iso).toLocaleString("pt-BR", { day: "2-digit", month: "2-digit", hour: "2-digit", minute: "2-digit" }).replace(", ", " às ");
  const letra = (n) => esc(String(n || "?").trim()[0]?.toUpperCase());
  let L = null, erro = "", lendo = false, link = null;

  const situ = (x) => x.papel === "dono" ? "Dono, acesso completo"
    : !x.ativo ? (x.convite ? `Convite aberto até ${quando(x.convite)}` : "O convite venceu. Mande um link novo.")
      : "Acesso completo" + (x.entrou ? `. Entrou em ${quando(x.entrou)}` : "");
  const linha = (x) => `<div class="r"><span class="av">${letra(x.nome)}</span><div class="t"><b>${esc(x.nome)}</b><small>${esc(x.email)}</small><small>${esc(situ(x))}</small></div>${x.id === S.eu?.id ? '<span class="bd">Você</span>' : x.papel === "dono" ? "" : `<button class="btn s" data-eqver="${x.id}">Mudar</button>`}</div>`;
  V.acesso = () => {
    const topo = P.ph("Equipe e login", "", ["mais", "Configurar"]);
    if (S.souDono === false) return topo + P.card("Seu login", `<div class="rows">${linha({ ...S.eu, ativo: true })}</div>`) + '<p class="tiny">Para trocar a senha ou mudar a equipe, peça ao dono da loja.</p>';
    if (S.eu && !L && !lendo) carregar(); // antes do login não pede nada
    return topo + (erro ? P.card("", `<div class="cb"><p class="sub" style="margin:0 0 10px">${esc(erro)}</p><button class="btn s" data-eqler>Tentar de novo</button></div>`)
      : !L ? P.card("", '<div class="cb"><p class="sub" style="margin:0">Carregando a equipe...</p></div>')
        : P.card("", `<div class="rows">${L.map(linha).join("")}</div>`) + `<p style="margin:0 0 16px"><button class="btn p" data-eqnova>${I("plus", "s")}Convidar pessoa</button></p>`
        + P.card("Como a pessoa entra", '<div class="cb"><p class="sub" style="margin:0;line-height:1.6">Você digita o nome e o e-mail e o painel cria um link, que vale 24 horas e uma vez só. A pessoa abre o link e cria a própria senha. Você não vê a senha dela, e ela não vê a sua.</p></div>')
        + '<p class="tiny">Acesso completo é o painel inteiro, com preços, estoque, vendas e clientes. O preço de custo só aparece para quem você liberar. Só o dono muda o WhatsApp da loja e mexe na equipe, na cópia de segurança, em tirar o site do ar, nas regras do clube, nas chaves, na ligação com o Olist e na empresa que recebe o pagamento online.</p>');
  };
  async function carregar() { lendo = true; erro = ""; try { L = (await API()).pessoas; } catch (e) { if (e.status === 401) return location.reload(); erro = e.message; } finally { lendo = false; } if (location.hash.includes("acesso")) render(); }

  const acha = (id) => L.find((x) => x.id === Number(id));
  const chave = (attr, on) => `<div style="display:flex;align-items:center;gap:12px;padding:4px 0 16px"><div style="flex:1"><b>Ver o preço de custo</b><small class="sub" style="display:block">Custo e margem no cadastro dos produtos</small></div><label class="sw"><input type="checkbox" ${attr} ${on ? "checked" : ""} aria-label="Ver o preço de custo"><i></i></label></div>`;
  const nova = () => { P.sheet("Convidar pessoa", `<div class="sbody"><label class="f">Nome<input class="in" id="eqN" maxlength="60" autocomplete="off"></label><label class="f">E-mail<input class="in" id="eqE" type="email" inputmode="email" autocapitalize="none" maxlength="120" autocomplete="off"></label>${chave('id="eqC"', false)}<p class="tiny" id="eqX" role="alert" style="color:#b42324"></p></div>`,
    '<span style="flex:1"></span><button class="btn s" data-close>Cancelar</button><button class="btn p" data-eqcriar>Criar link</button>'); document.getElementById("eqN").focus(); };
  const mostraLink = (nome) => P.sheet("Link para " + nome, `<div class="sbody"><p class="sub" style="margin-top:0">Mande só para ${esc(nome)}. Quem tiver o link pode criar a senha. Vale ${link.horas} horas e uma vez só.</p><input class="in" id="eqL" readonly value="${esc(link.link)}" aria-label="Link do convite"></div>`,
    `<a class="btn s" href="https://wa.me/?text=${encodeURIComponent(`Oi, ${nome}! Crie sua senha do painel da loja por este link. Ele vale ${link.horas} horas: ${link.link}`)}" target="_blank" rel="noopener">${I("zap", "s")}WhatsApp</a><span style="flex:1"></span><button class="btn p" data-eqcopiar>Copiar link</button>`);
  const AC = {
    eqler: carregar,
    eqnova: nova,
    eqcriar: async () => {
      const nome = document.getElementById("eqN").value.trim();
      try { link = await API("", { nome, email: document.getElementById("eqE").value, verCusto: document.getElementById("eqC").checked }); }
      catch (e) { if (e.status === 401) throw e; document.getElementById("eqX").textContent = e.message; document.getElementById(e.campo === "email" ? "eqE" : "eqN")?.focus(); return; }
      mostraLink(nome.split(/\s+/)[0]); carregar();
    },
    eqcopiar: async () => { try { await navigator.clipboard.writeText(link.link); toast("Link copiado."); } catch { document.getElementById("eqL").select(); toast("Segure no link para copiar."); } },
    eqver: async (id) => { const x = acha(id); P.sheet(x.nome, `<div class="sbody"><p class="sub" style="margin-top:0">${esc(x.email)}<br>${esc(situ(x))}</p>${chave(`data-eqcusto="${x.id}"`, x.verCusto)}<div class="am"><button class="am-i" data-eqlink="${x.id}"><span class="ai">${I("acesso", "s")}</span><span>${x.ativo ? "Criar link para trocar a senha" : "Criar link novo"}<small>${x.ativo ? "A senha atual vale até a pessoa criar a outra" : "O link anterior deixa de valer"}</small></span></button><button class="am-i" data-eqtirar="${x.id}"><span class="ai">${I("trash", "s")}</span><span style="color:#b42324">${x.ativo ? "Tirar o acesso" : "Cancelar o convite"}</span></button></div></div>`); },
    eqlink: async (id) => { link = await API("/link", { id }); mostraLink(acha(id).nome.split(/\s+/)[0]); carregar(); },
    eqtirar: async (id) => { const x = acha(id); P.sheet(x.ativo ? "Tirar o acesso?" : "Cancelar o convite?", `<div class="sbody"><p style="margin-top:0">${x.ativo ? `${esc(x.nome)} sai do painel agora, em todos os aparelhos. O que já registrou continua no histórico.` : `O link que ${esc(x.nome)} recebeu deixa de valer.`}</p></div>`, `<span style="flex:1"></span><button class="btn s" data-close>Voltar</button><button class="btn p" data-eqtirarok="${x.id}">${x.ativo ? "Tirar o acesso" : "Cancelar o convite"}</button>`); },
    eqtirarok: async (id) => { L = (await API("/tirar", { id })).pessoas; P.closeSheet(); toast("Pronto."); render(); },
  };
  const SEL = Object.keys(AC).map((k) => `[data-${k}]`).join(",");
  document.addEventListener("click", async (ev) => {
    const b = ev.target.closest?.(SEL); if (!b) return;
    ev.preventDefault(); ev.stopImmediatePropagation();
    if (b.disabled) return; b.disabled = true;
    const k = Object.keys(AC).find((x) => b.dataset[x] !== undefined);
    try { await AC[k](b.dataset[k]); } catch (e) { if (e.status === 401) return location.reload(); toast(e.message); } finally { b.disabled = false; }
  }, true);
  document.addEventListener("change", async (ev) => {
    const c = ev.target.closest?.("[data-eqcusto]"); if (!c) return;
    ev.stopImmediatePropagation(); const ver = c.checked; c.disabled = true;
    try { L = (await API("/custo", { id: c.dataset.eqcusto, ver })).pessoas; toast(ver ? "Custo liberado. Aparece quando a pessoa atualizar o painel." : "Custo escondido. Some da tela quando a pessoa atualizar o painel."); render(); }
    catch (e) { if (e.status === 401) return location.reload(); c.checked = !ver; toast(e.message); } finally { c.disabled = false; }
  }, true);
  if (location.hash.includes("acesso")) render();
})();
