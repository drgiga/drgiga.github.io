/* Cópia de segurança no painel (24/12): Configurar > Cópia de segurança. Carregado depois do real.js.
   Quem guarda é o Google Drive da loja: aqui o dono gera o código que ele cola no Google e vê se a cópia está em dia. */
(() => {
  "use strict";
  const P = window.__painel, { V, render, toast } = P, I = P.I;
  const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);
  const API = (metodo = "GET", corpo) => fetch("/api/admin/copia", { method: metodo, credentials: "same-origin", headers: { "Content-Type": "application/json" }, body: corpo ? JSON.stringify(corpo) : undefined })
    .then(async (r) => { const j = await r.json().catch(() => ({})); if (!r.ok) throw Object.assign(new Error(j.erro || "Não deu certo. Tente de novo."), { status: r.status }); return j; });
  const quando = (iso) => new Date(iso).toLocaleString("pt-BR", { timeZone: "America/Recife", day: "2-digit", month: "2-digit", hour: "2-digit", minute: "2-digit" }).replace(", ", " às ");
  const tam = (b) => (b >= 1e6 ? (b / 1e6).toFixed(1).replace(".", ",") + " MB" : Math.max(1, Math.round(b / 1e3)) + " KB");
  let D = null, codigo = "", antesDeLigar; // última cópia que havia ao gerar o código
  const resumo = () => !D ? "Pedidos, clientes e configurações" : !D.ligada ? "Desligada" : D.atrasada ? "Atrasada: abra para ver" : D.ultima ? "Última: " + quando(D.ultima.em) : "Esperando a primeira cópia";

  function alerta(vez = 0) {
    const alvo = document.getElementById("rl-atualizar"); let a = document.getElementById("rl-copia-alerta");
    if (!D?.atrasada) { a?.remove(); return; }
    if (!alvo) { if (vez < 30) setTimeout(() => alerta(vez + 1), 1000); return; } // a faixa do topo aparece depois
    if (a) return;
    a = document.createElement("button"); a.id = "rl-copia-alerta"; a.dataset.cpabrir = ""; a.style.cssText = "background:#8a0018;color:#fff;border-radius:8px;padding:3px 8px;font-weight:600;border:0;white-space:nowrap";
    a.textContent = "Cópia atrasada"; alvo.before(a);
  }
  const menuMostra = () => { const e = document.querySelector("[data-cpabrir] small"); if (e) { e.textContent = resumo(); e.className = D?.atrasada ? "hot" : ""; } };
  async function carregar() { D = await API(); alerta(); menuMostra(); }

  const menu = V.menu;
  V.menu = () => menu() + P.card("", `<div class="rows"><div class="r click" data-cpabrir role="button" tabindex="0"><span class="ib">${I("check", "s")}</span><div class="t"><b>Cópia de segurança</b><small class="${D?.atrasada ? "hot" : ""}">${esc(resumo())}</small></div>${I("chev", "s")}</div></div>`);

  const PASSOS = ["Copie o código no botão abaixo.", "No computador, abra <b>script.google.com</b> com a conta do Google da loja e clique em <b>Novo projeto</b>.", "Apague o que estiver escrito, cole o código e clique no disquete para salvar.", "Clique em <b>Executar</b> e autorize com a mesma conta. O Google vai pedir acesso a todo o Drive dela (ver, criar e apagar); este código só mexe na pasta da cópia. Se ele disser que não verificou o app, é porque o código é seu: toque em <b>Avançado</b> e depois em <b>Acessar</b>.", "Quando aparecer “Pronto!”, volte aqui e toque em <b>Conferir</b>."];
  function tela() {
    const st = !D.ligada ? ["wa", "Desligada", "Nenhuma cópia está sendo guardada fora do servidor."] : D.atrasada ? ["er", "Atrasada", `Faz mais de 2 dias que nenhuma cópia chega ao Google Drive.${D.ultima ? " A última foi em " + quando(D.ultima.em) + "." : ""}`]
      : D.ultima ? ["ok", "Em dia", `Última cópia em ${quando(D.ultima.em)} (${tam(D.ultima.bytes)}).`] : ["wa", "Esperando a primeira cópia", "Falta colar o código no Google."];
    P.sheet("Cópia de segurança", `<div class="sbody"><div class="cb-op" style="cursor:default"><span><span class="bd ${st[0]}">${st[1]}</span><small style="display:block;margin-top:6px">${st[2]}</small></span></div>
<p class="sub">Todo dia, de madrugada, o Google Drive da loja guarda uma cópia dos pedidos, clientes e configurações. Senhas não vão na cópia. Não compartilhe essa pasta com ninguém.</p>
${codigo ? `<b class="rl-pt">Como ligar</b><ol style="margin:0 0 14px;padding-left:20px;line-height:1.6">${PASSOS.map((x) => `<li>${x}</li>`).join("")}</ol><p class="tiny">O código tem a chave dos seus dados. Não mande para ninguém.</p><button class="btn p" data-cpcopiar>Copiar código</button> <button class="btn s" data-cpconferir>Conferir</button>`
  : `<button class="btn ${D.ligada ? "s" : "p"}" data-cpligar>${D.ligada ? "Gerar código novo" : "Ligar a cópia"}</button>${D.ligada ? ' <button class="btn t" data-cpdesligar>Desligar</button>' : ""}`}</div>`, '<span style="flex:1"></span><button class="btn s" data-close>Fechar</button>');
  }
  const AC = {
    cpabrir: async () => { await carregar(); tela(); },
    cpligar: async () => {
      if (D.ligada && !confirm("Gerar um código novo? O que está no Google para de funcionar até você colar o novo.")) return;
      const r = await API("POST", { ligar: true }); codigo = r.codigo; antesDeLigar = r.ultima?.em; D = r; menuMostra(); tela();
    },
    cpcopiar: async () => { try { await navigator.clipboard.writeText(codigo); toast("Código copiado."); } catch { prompt("Copie:", codigo); } },
    cpconferir: async () => { await carregar(); if (D.ultima && D.ultima.em !== antesDeLigar) { codigo = ""; toast("A cópia chegou ao Google Drive."); } else toast("Ainda não chegou nenhuma cópia nova."); tela(); },
    cpdesligar: async () => { if (!confirm("Desligar a cópia de segurança? As cópias já guardadas continuam no Google Drive.")) return; D = await API("POST", { ligar: false }); codigo = ""; alerta(); menuMostra(); tela(); },
  };
  const SEL = Object.keys(AC).map((k) => `[data-${k}]`).join(",");
  document.addEventListener("click", async (ev) => {
    const b = ev.target.closest?.(SEL); if (!b) return;
    ev.preventDefault(); ev.stopImmediatePropagation();
    if (b.disabled) return; b.disabled = true;
    try { await AC[Object.keys(AC).find((x) => b.dataset[x] !== undefined)](); } catch (e) { if (e.status === 401) return location.reload(); toast(e.message); } finally { b.disabled = false; }
  }, true);
  document.addEventListener("keydown", (e) => { if ((e.key === "Enter" || e.key === " ") && e.target.matches?.("div[data-cpabrir]")) { e.preventDefault(); e.target.click(); } });
  const ver = () => carregar().catch(() => {});
  ver(); setInterval(ver, 600_000); window.__copiaVer = ver;
  if (location.hash.startsWith("#mais")) render();
})();
