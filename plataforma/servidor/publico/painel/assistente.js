/* Claude no Olist (27/12): Configurar > Claude no Olist. Só o dono. Liga e desliga o que o Claude pode gravar no Olist e cria a chave de acesso. */
(() => {
  "use strict";
  const P = window.__painel, { V, render, toast } = P, I = P.I;
  const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);
  const API = (metodo = "GET", corpo, fim = "") => fetch("/api/admin/assistente" + fim, { method: metodo, credentials: "same-origin", headers: { "Content-Type": "application/json" }, body: corpo ? JSON.stringify(corpo) : undefined })
    .then(async (r) => { const j = await r.json().catch(() => ({})); if (!r.ok) throw Object.assign(new Error(j.erro || "Não deu certo. Tente de novo."), { status: r.status }); return j; });
  const quando = (iso) => new Date(iso).toLocaleString("pt-BR", { timeZone: "America/Recife", day: "2-digit", month: "2-digit", hour: "2-digit", minute: "2-digit" }).replace(", ", " às ");
  const NOME = { desligado: "Desligado", teste: "Em teste", ligado: "Ligado" }, EST = { feita: ["ok", "Feito"], divergente: ["er", "Conferir"], incerto: ["wa", "Sem resposta"], enviando: ["wa", "Enviando"], recusada: ["er", "Não gravou"], cancelada: ["wa", "Cancelado"] };
  let D = null, chave = "";
  const resumo = () => !D ? "" : `Contatos: ${NOME[D.contatos].toLowerCase()} · Pedidos: ${NOME[D.pedidos].toLowerCase()}`;
  const menuMostra = () => { const e = document.querySelector("[data-asabrir] small"); if (e) e.textContent = resumo(); };
  const menu = V.menu;
  // só aparece para o dono, e só depois que o servidor respondeu
  V.menu = () => menu() + (D ? P.card("", `<div class="rows"><div class="r click" data-asabrir role="button" tabindex="0"><span class="ib">${I("check", "s")}</span><div class="t"><b>Claude no Olist</b><small>${esc(resumo())}</small></div>${I("chev", "s")}</div></div>`) : "");
  const escolha = (k, t, d) => `<div style="margin:0 0 16px"><b class="rl-pt">${t}</b><p class="tiny" style="margin:2px 0 8px">${d}</p><div role="group" aria-label="${t}" style="display:flex;gap:6px">${Object.keys(NOME).map((m) => `<button class="btn ${D[k] === m ? "p" : "s"}" style="flex:1;padding-left:4px;padding-right:4px" data-asmodo="${k}:${m}" aria-pressed="${D[k] === m}">${NOME[m]}</button>`).join("")}</div></div>`;
  function tela() {
    const l = D.ultimas.map((u) => { const [c, t] = EST[u.estado] ?? ["wa", u.estado], r = u.resumo; return `<div class="r"><div class="t"><b>${esc(u.olist_numero ? `Pedido ${u.olist_numero}` : r.acao[0].toUpperCase() + r.acao.slice(1))}</b><small>${esc([r.cliente ?? r.nome, r.total, u.olist_numero ? r.acao : "", quando(u.criado_em)].filter(Boolean).join(" · "))}${u.erro ? `<br>${esc(u.erro)}` : ""}</small></div><span class="bd ${c}">${t}</span></div>`; }).join("");
    P.sheet("Claude no Olist", `<div class="sbody"><p class="sub">Deixa o Claude corrigir cadastros e lançar pedidos no Olist sem o computador da loja. Ele mostra o resumo na conversa e só grava depois do seu ok. Nada disso muda a loja.</p>
${escolha("contatos", "Corrigir contatos", "Celular, nome e endereço. Procura o celular antes, para não repetir cadastro.")}
${escolha("pedidos", "Lançar pedidos", "Pedido de verdade: mexe no estoque e nas contas a receber do Olist.")}
<p class="tiny">Desligado, o Claude não lê nem grava. Em teste, ele consulta os cadastros, mas só grava nos que têm o nome começando por TESTE.</p>${D.servidorEscreve ? "" : `<p class="tiny" style="color:#8a5a00">O servidor ainda não está liberado para gravar no Olist. Até lá, em teste e ligado só consultam.</p>`}
<b class="rl-pt">Chave de acesso</b>${chave ? `<p class="tiny" style="margin:2px 0 8px">Copie agora: ela não aparece de novo. Cole só nas configurações do projeto, nunca na conversa.</p><button class="btn p" data-ascopiar>Copiar chave</button>`
  : D.chave ? `<p class="tiny" style="margin:2px 0 8px">Criada em ${quando(D.chave.criadaEm)}. ${D.chave.usadaEm ? "Último uso em " + quando(D.chave.usadaEm) + "." : "Ainda não foi usada."}</p><button class="btn s" data-aschave>Trocar chave</button> <button class="btn t" data-asapagar>Apagar chave</button>`
    : `<p class="tiny" style="margin:2px 0 8px">Ainda não existe. Sem ela, o Claude não entra.</p><button class="btn s" data-aschave>Criar chave</button>`}
${l ? `<b class="rl-pt" style="display:block;margin-top:18px">Últimos envios</b><div class="rows">${l}</div>` : ""}</div>`, '<span style="flex:1"></span><button class="btn s" data-close>Fechar</button>');
  }
  const AC = {
    asabrir: async () => { chave = ""; D = await API(); menuMostra(); tela(); },
    asmodo: async (b) => {
      const [k, m] = b.dataset.asmodo.split(":"); if (D[k] === m) return;
      if (m === "ligado" && !confirm(k === "pedidos" ? "Ligar o lançamento de pedidos? O Claude vai poder lançar pedidos de verdade no Olist, sempre depois do seu ok na conversa." : "Ligar a correção de contatos? O Claude vai poder mudar qualquer cadastro do Olist, sempre depois do seu ok na conversa.")) return;
      D = await API("PUT", { [k]: m }); menuMostra(); tela(); toast(`${k === "pedidos" ? "Pedidos" : "Contatos"}: ${NOME[m].toLowerCase()}.`);
    },
    aschave: async () => { if (D.chave && !confirm("Trocar a chave? A atual para de funcionar na hora.")) return; D = await API("POST", {}, "/chave"); chave = D.nova; tela(); },
    ascopiar: async () => { try { await navigator.clipboard.writeText(chave); toast("Chave copiada."); } catch { prompt("Copie:", chave); } },
    asapagar: async () => { if (!confirm("Apagar a chave? O Claude deixa de entrar na hora.")) return; D = await API("DELETE", undefined, "/chave"); tela(); },
  };
  const SEL = Object.keys(AC).map((k) => `[data-${k}]`).join(",");
  document.addEventListener("click", async (ev) => {
    const b = ev.target.closest?.(SEL); if (!b) return;
    ev.preventDefault(); ev.stopImmediatePropagation();
    if (b.disabled) return; b.disabled = true;
    try { await AC[Object.keys(AC).find((x) => b.dataset[x] !== undefined)](b); } catch (e) { if (e.status === 401) return location.reload(); toast(e.message); } finally { b.disabled = false; }
  }, true);
  document.addEventListener("keydown", (e) => { if ((e.key === "Enter" || e.key === " ") && e.target.matches?.("div[data-asabrir]")) { e.preventDefault(); e.target.click(); } });
  API().then((d) => { if (!NOME[d.contatos] || !NOME[d.pedidos]) return; D = d; if (location.hash.startsWith("#mais")) render(); }).catch(() => {});
})();
