// Painel do parceiro: só leitura. Tudo que aparece aqui veio pronto de /api/parceiro/conta (src/parceiro-acesso.ts).
(() => {
  "use strict";
  const app = document.getElementById("app"), CH = "dg-parceiro";
  const guardar = (k, v) => { try { localStorage.setItem(k, v); } catch { /* aba anônima */ } }, ler = (k) => { try { return localStorage.getItem(k); } catch { return null; } };
  let token = location.hash.slice(1); // no # o código do link não vai para o registro de acessos do servidor
  if (/^[\w-]{40,50}$/.test(token)) guardar(CH, token); else token = ler(CH) || "";
  let porta = null, C = null, aba = "inicio", filtro = "todas", mes = null, pin = "", ocupado = false, erro = "", lidoEm = 0, novoCredito = 0, contar = true;

  const esc = (t) => String(t ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);
  const num = (c) => (c / 100).toLocaleString("pt-BR", { minimumFractionDigits: 2, maximumFractionDigits: 2 }), rs = (c) => "R$\u00a0" + num(c), pct = (n) => String(n).replace(".", ",") + "%";
  const dia = (d) => d.slice(8, 10) + "/" + d.slice(5, 7) + (d.slice(0, 4) === new Date().toLocaleDateString("en-CA").slice(0, 4) ? "" : "/" + d.slice(2, 4));
  const MES = ["Jan", "Fev", "Mar", "Abr", "Mai", "Jun", "Jul", "Ago", "Set", "Out", "Nov", "Dez"], MESL = ["janeiro", "fevereiro", "março", "abril", "maio", "junho", "julho", "agosto", "setembro", "outubro", "novembro", "dezembro"];
  const QUEM = { nutri: "paciente", acad: "aluno", pers: "aluno", infl: "seguidor" };
  const zap = (n, t) => `https://wa.me/${n}?text=${encodeURIComponent(t)}`;

  const P = { clock: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>', bag: '<path d="M6 8h12l1 12H5L6 8Z"/><path d="M9 8V6a3 3 0 0 1 6 0v2"/>', check: '<path d="m5 12.5 4.500 4.500L19 7.500"/>', home: '<path d="m3 11 9-7 9 7v8a1 1 0 0 1-1 1h-5v-6H9v6H4a1 1 0 0 1-1-1Z"/>', list: '<path d="M9 6h11M9 12h11M9 18h11M4 6h.01M4 12h.01M4 18h.01"/>', share: '<path d="M21 3 10 14M21 3l-7 18-4-7-7-4Z"/>', fecha: '<path d="M6 6l12 12M18 6 6 18"/>', abre: '<path d="m6 9 6 6 6-6"/>', copy: '<rect x="9" y="9" width="12" height="12" rx="3"/><path d="M5 15H4a1 1 0 0 1-1-1V4a1 1 0 0 1 1-1h10a1 1 0 0 1 1 1v1"/>', colar: '<path d="M9 4H7a2 2 0 0 0-2 2v13a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V6a2 2 0 0 0-2-2h-2"/><rect x="9" y="2.500" width="6" height="4" rx="1.200"/><path d="M12 10.500v6m-2.500-2.500 2.500 2.500 2.500-2.500"/>', volta: '<path d="M9 14 4 9l5-5"/><path d="M4 9h10a6 6 0 0 1 0 12h-3"/>', regras: '<path d="M6 3h9l4 4v14H6Z"/><path d="M10 11h5M10 15h5"/>', info: '<circle cx="12" cy="12" r="9"/><path d="M12 11v5M12 8h.01"/>', back: '<path d="M9 5h11a1 1 0 0 1 1 1v12a1 1 0 0 1-1 1H9l-6-7Z"/><path d="m12 9.500 5 5m0-5-5 5"/>' };
  const I = (n, s = 22, w = 2.4) => `<svg aria-hidden="true" width="${s}" height="${s}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round">${P[n]}</svg>`;
  const Z = (s = 24) => `<svg aria-hidden="true" width="${s}" height="${s}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.100" stroke-linejoin="round" stroke-linecap="round"><path d="M3 21l1.600-4.800A9 9 0 1 1 8 19.600Z"/><path fill="currentColor" stroke="none" d="M9.300 7.400c.5-.2.8 0 1 .4l.6 1.400c.1.300 0 .6-.7 1.300.7 1.400 1.700 2.300 3.200 2.900.6-.8.9-1 1.200-.9l1.500.8c.4.2.5.4.3 1-.4 1.200-1.500 1.700-2.700 1.500-3-.6-5.300-2.700-6-5.300-.300-1.300.4-2.700 1.600-3.100Z"/></svg>`;
  const GR = (id, a) => `<linearGradient id="${id}" ${a ? 'x1="1" x2="0"' : 'x1="0" x2="1"'}><stop offset="0" stop-color="#e4042f" stop-opacity="0"/><stop offset=".55" stop-color="#e4042f"/><stop offset="1" stop-color="#ff2f55"/></linearGradient>`;
  const RAIO = `<svg class="sh" aria-hidden="true" preserveAspectRatio="none" viewBox="0 0 400 300"><defs>${GR("q")}</defs><path class="so-cel" fill="url(#q)" d="M150 128 400 0v84Z"/><path class="so-cel" fill="#0b0b0d" d="m258 98 80-34-10 14 72-34v10l-88 40 10-14Z"/><path class="so-pc" fill="url(#q)" d="M190 300 330 0h70v300Z"/><path class="so-pc" fill="#0b0b0d" d="m300 300 62-130-22 6L400 40v18l-36 88 22-6-66 160Z"/></svg>`;
  const dot = (c, i, s) => `<div class="dot ${c}">${I(i, s || 22, s === 18 ? 3.2 : 2.4)}</div>`;
  const logo = (l) => (l?.logo ? `<img class="lg" src="${esc(l.logo)}" alt="${esc(l.nome)}">` : `<b class="lg x">${esc(l?.nome)}</b>`);
  const avatar = (d, n) => `<div class="av">${d.foto ? `<img src="${esc(d.foto)}" alt="">` : esc(String(n)[0])}</div>`;
  // quem recebe em Pix vê "comissão"; quem recebe crédito continua com "crédito na loja"
  const pix = () => C.recebe === "pix", nota = () => `<div class="nota">${I("info", 20)}${pix() ? "É a sua comissão. A loja paga em Pix." : `É crédito para usar ${C.linha ? `na linha ${esc(C.linha)}` : "na loja"}, não é dinheiro.`}</div>`;
  const ganho = () => (pix() ? "de comissão" : "em crédito");

  let relogio = 0;
  function avisar(t) { const a = document.getElementById("aviso"); a.textContent = t; a.classList.add("on"); clearTimeout(relogio); relogio = setTimeout(() => a.classList.remove("on"), 2600); }
  async function api(c, b = {}) {
    let r;
    try { r = await fetch("/api/parceiro/" + c, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ a: token, ...b }) }); }
    catch { throw Object.assign(new Error("Sem conexão. Confira a internet e tente de novo."), { rede: true }); }
    const j = await r.json().catch(() => ({}));
    if (!r.ok) throw Object.assign(new Error(j.erro || "Não consegui abrir agora. Tente de novo."), { status: r.status });
    return j;
  }

  // ----- entrada -----
  const fechado = (t, tentar) => { app.innerHTML = `<div class="pin" style="justify-content:center"><h1 class="x">Painel do parceiro</h1><p style="margin:8px 0 18px">${esc(t)}</p>${tentar ? '<button class="bt" data-tentar style="max-width:300px">Tentar de novo</button>' : ""}</div>`; };
  function telaPin() {
    app.innerHTML = `<div class="pin"><svg class="sh" aria-hidden="true" viewBox="0 0 390 380" preserveAspectRatio="none"><defs>${GR("w")}${GR("z", 1)}</defs><path fill="url(#w)" d="M225 216 390 108v78Z"/><path fill="url(#z)" d="M165 186 0 230v64Z"/></svg>
${logo(porta.loja)}${avatar(porta, porta.nome)}<h1 class="x">Olá, ${esc(porta.nome)}!</h1><p id="pt" role="alert"></p><div class="cs" aria-hidden="true">${"<div></div>".repeat(6)}</div>
<div class="tc">${[1, 2, 3, 4, 5, 6, 7, 8, 9].map((n) => `<button data-n="${n}">${n}</button>`).join("")}${navigator.clipboard?.readText ? `<button class="n col" data-colar>${I("colar", 24)}Colar PIN</button>` : "<span></span>"}<button data-n="0">0</button><button class="n" data-n="x" aria-label="Apagar">${I("back", 28)}</button></div>
${porta.loja.whatsapp ? `<a class="esq" href="${zap(porta.loja.whatsapp, `Oi! Sou ${porta.nome}, da parceria com a loja. Esqueci o PIN do meu painel. Pode me mandar um novo?`)}">${Z(21)}Esqueci meu PIN</a>` : ""}</div>`;
    pintarPin();
  }
  function pintarPin() {
    const t = document.getElementById("pt"); if (!t) return;
    t.textContent = erro || (ocupado ? "Conferindo..." : "Digite seu PIN de 6 números"); t.className = erro ? "er" : "";
    document.querySelectorAll(".cs div").forEach((d, i) => { d.className = i < pin.length ? "c" : i === pin.length ? "a" : ""; });
    document.querySelector(".tc").classList.toggle("oc", ocupado);
  }
  async function digitar(n) {
    if (ocupado) return;
    erro = ""; pin = n === "x" ? pin.slice(0, -1) : (pin + n).slice(0, 6); pintarPin();
    if (pin.length === 6) await entrar();
  }
  // aceita só o PIN ou a mensagem inteira da loja; o link sai antes, porque o código dele também tem números
  function acharPin(t) {
    const s = String(t).replace(/https?:\/\/\S+/g, " "), m = /\bPIN\b\D{0,12}(\d{6})(?!\d)/i.exec(s);
    if (m) return m[1];
    const n = [...new Set((s.match(/\d+/g) || []).filter((x) => x.length === 6))]; // sem "lookbehind": iPhone antigo não abre a página com ele
    return n.length === 1 ? n[0] : /^\s*(?:\d[\s-]*){6}$/.test(s) ? s.replace(/\D/g, "") : "";
  }
  async function colar(t) {
    if (ocupado) return;
    const p = acharPin(t);
    if (!p) { erro = "Não achei um PIN de 6 números no que você copiou."; pin = ""; return pintarPin(); }
    erro = ""; pin = p; await entrar();
  }
  async function entrar() {
    ocupado = true; pintarPin();
    try { await api("entrar", { pin }); await carregar(); }
    catch (e) { if (e.status === 404) return fechado(e.message); erro = e.message; const c = document.querySelector(".cs"); c?.classList.add("er"); setTimeout(() => c?.classList.remove("er"), 450); }
    finally { ocupado = false; pin = ""; pintarPin(); }
  }

  // ----- telas -----
  const venda = (v) => v.proprio || (v.devolvido && !v.compra) ? `<div class="v">${dot("n", v.proprio ? "bag" : "volta")}<div><b>${v.proprio ? "Compra sua" : "Compra devolvida"}</b><span>${dia(v.dia)}</span></div><div class="e"><b>${rs(0)}</b><span>${v.proprio ? "Não gera crédito" : "Descontada"}</span></div></div>`
    : `<div class="v">${v.liberado ? dot("g", "check") : dot("y", "clock")}<div><b>Compra de ${rs(v.compra)}</b><span>${dia(v.dia)}${v.devolvido ? ` · ${rs(v.devolvido)} devolvidos` : ""}</span></div><div class="e"><b>+ ${rs(v.credito)}</b><span>${v.liberado ? "Liberado" : "A liberar"}</span></div></div>`;
  const uso = (u) => `<div class="v">${dot("b", "bag")}<div><b>${u.forma === "pix" ? "Você recebeu em Pix" : "Você usou o crédito"}</b><span>${dia(u.dia)}</span></div><div class="e"><b>− ${rs(u.valor)}</b><span>${u.forma === "pix" ? "Pago" : "Usado"}</span></div></div>`;
  const quem = () => QUEM[C.tipo] || "cliente";
  const texto = () => `Oi! Consegui para você ${C.indicar.ate ? "até " : ""}${pct(C.indicar.desconto)} de desconto ${C.indicar.marca ? `na linha ${C.indicar.marca} da ${C.loja.nome}` : `na ${C.loja.nome}`}. ${C.indicar.pagina ? "O cupom já entra sozinho neste link:" : `Digite o cupom ${C.indicar.cupom} ao finalizar o pedido:`}`;
  const aponta = () => `O ${quem()} aponta a câmera e abre a loja${C.indicar.pagina ? " com o desconto" : `. Depois é só digitar o cupom ${C.indicar.cupom} ao finalizar o pedido`}.`;
  const mandar = () => `<a class="bt" href="https://wa.me/?text=${encodeURIComponent(texto() + "\n" + C.indicar.link)}">${Z()}Mandar no WhatsApp</a>`;
  const qr = () => { const q = qrcode(0, "M"); q.addData(C.indicar.link); q.make(); const n = q.getModuleCount(); let d = ""; for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) if (q.isDark(y, x)) d += `M${x} ${y}h1v1h-1z`; return `<svg class="qrc" role="img" aria-label="QR code do seu link" viewBox="0 0 ${n} ${n}" shape-rendering="crispEdges"><path d="${d}"/></svg>`; };
  const copiar = () => [["Seu cupom", C.indicar.cupom], [C.indicar.pagina ? "Seu link" : "Link da loja", C.indicar.link]].map(([t, v]) => `<div class="f"><div><span>${t}</span><b>${esc(v.replace("https://", ""))}</b></div><button class="cp" data-copiar="${esc(v)}">${I("copy", 18)}<i style="font-style:normal">Copiar</i></button></div>`).join("");
  const pausado = () => `<div class="card"><div class="h2">${pix() ? "Seu cupom está pausado" : "Seu link está pausado"}</div><p class="sub">Fale com a loja para voltar a indicar. ${pix() ? "Sua comissão" : "Seu crédito"} continua valendo.</p></div>`;
  function hero() {
    const s = Math.max(0, C.saldo), t = num(s);
    const falta = C.saldo < 0 ? `<div class="nota">${I("info", 20)}Uma venda foi devolvida ou cancelada depois ${pix() ? "do pagamento" : "que o crédito foi usado"}. ${rs(-C.saldo)} saem das próximas vendas.</div>` : "";
    return `<div class="hero">${RAIO}<div class="oi">Olá, <b>${esc(C.primeiro)}</b></div><div class="lab">${dot("g", "check", 18)}${pix() ? "Comissão a receber" : "Crédito disponível"}</div><div class="big x${t.length > 7 ? " m" : ""}"><small>R$</small><span id="saldo" data-v="${s}">${t}</span></div>
${s > 0 && C.loja.whatsapp ? `<a class="bt" href="${zap(C.loja.whatsapp, `Oi! Sou ${C.nome}, da parceria com a loja. ${pix() ? `Quero receber minha comissão de ${rs(s)} em Pix.` : `Quero usar meu crédito de ${rs(s)}.`}`)}">${Z()}${pix() ? "Pedir meu Pix" : "Usar meu crédito"}</a>` : ""}${nota()}${falta}</div>`;
  }
  const quadros = () => `<div class="duo"><div class="tile y">${dot("", "clock")}<div class="h">A liberar</div><div class="n x">${rs(C.aLiberar)}</div><div class="s">Entra quando o pedido for entregue</div></div><div class="tile b">${dot("", "bag")}<div class="h">${pix() ? "Já recebido" : "Já usado"}</div><div class="n x">${rs(C.usado)}</div><div class="s">${pix() ? "Pago em Pix" : C.linha ? `Em produtos ${esc(C.linha)}` : "Em produtos da loja"}</div></div></div>`;
  const produtos = () => (C.produtos.length ? `<div class="card"><div class="h2">Seu crédito já paga</div><div class="ps">${C.produtos.map((p) => `<div><img src="${esc(p.foto)}" alt="" loading="lazy"><b>${esc(p.nome)}</b><i>${rs(p.preco)}</i></div>`).join("")}</div></div>` : "");
  const passos = () => `<div class="card"><div class="h2" style="font-size:21px;margin-bottom:6px">Sua primeira venda começa aqui</div>
<div class="st">${dot("r", "share", 24)}<div><b>Mande seu ${C.indicar?.pagina === false ? "cupom" : "link"}</b><span>${C.indicar?.pagina === false ? "O desconto entra ao digitar no site." : "O desconto já vai junto."}</span></div></div><div class="st">${dot("y", "clock", 24)}<div><b>O ${quem()} compra</b><span>A venda aparece aqui como “A liberar”.</span></div></div><div class="st">${dot("g", "check", 24)}<div><b>Pedido entregue, ${pix() ? "comissão liberada" : "crédito liberado"}</b><span>Você ganha ${pct(C.pct)} do valor dos produtos.</span></div></div>${C.indicar ? `<div style="height:10px"></div>${mandar()}` : ""}</div>`;
  const ultimas = () => `<div class="card"><div class="row" style="margin-bottom:4px"><div class="h2">Últimas vendas</div><button class="lk" data-aba="vendas">Ver todas</button></div><div>${C.vendas.slice(0, 4).map(venda).join("")}</div></div>`;
  function seisMeses() { // os últimos 6 meses com o começo na primeira venda; mês sem venda aparece zerado
    const f = new Date(), l = []; for (let i = 5; i >= 0; i--) { const d = new Date(f.getFullYear(), f.getMonth() - i, 1), k = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`; l.push(C.meses.find((m) => m.mes === k) || { mes: k, vendas: 0, compras: 0, credito: 0 }); }
    const p = l.findIndex((m) => m.vendas); return p < 0 ? l.slice(-3) : l.slice(Math.min(p, 3));
  }
  function grafico(clica) {
    const l = seisMeses(), mx = Math.max(1, ...l.map((m) => m.credito)), at = clica ? mes : l[l.length - 1].mes;
    const r = mes ? C.meses.find((m) => m.mes === mes) || { vendas: 0, compras: 0, credito: 0 } : C.meses.reduce((a, m) => ({ vendas: a.vendas + m.vendas, compras: a.compras + m.compras, credito: a.credito + m.credito }), { vendas: 0, compras: 0, credito: 0 });
    return `<div class="card"><div class="h2">Quanto você ganhou por mês</div>${clica ? `<p class="sub">${mes ? `Mostrando ${MESL[+mes.slice(5) - 1]}. Toque de novo para ver tudo.` : "Toque em um mês para ver só ele."}</p>` : ""}
<div class="ch">${l.map((m) => `<button ${clica ? `data-mes="${m.mes}" aria-pressed="${m.mes === mes}"` : 'data-aba="vendas"'} class="${m.mes === at || (!at && m === l[l.length - 1]) ? "on" : ""}">${rs(m.credito)}<s style="height:${m.credito ? Math.max(4, Math.round((m.credito / mx) * 118)) : 0}px"></s><em>${MES[+m.mes.slice(5) - 1]}</em></button>`).join("")}</div>
${clica ? `<div class="res"><div><b>${r.vendas}</b><span>venda${r.vendas === 1 ? "" : "s"}</span></div><div><b>${rs(r.compras)}</b><span>em compras</span></div><div><b>${rs(r.credito)}</b><span>${pix() ? "de comissão" : "de crédito"}</span></div></div>` : ""}</div>`;
  }
  // ----- regras da parceria: só abre quem quer ver (Fernando, 28/12). Por enquanto, só nutricionista. -----
  const temRegras = () => C.tipo === "nutri" && !pix();
  const btRegras = (cl = "") => (temRegras() ? `<button class="rg-b ${cl}" data-regras>${I("regras", 22)}<span>Regras da parceria</span></button>` : "");
  function regras() {
    const m = C.linha, linha = m ? `da linha ${esc(m)} que participam do cupom` : "que participam do cupom", p = pct(C.pct);
    const R = [
      ["Como você ganha", [`Você ganha ${p} do valor pago nos produtos ${linha}. O frete não conta.`, "O valor já vem com o desconto do cupom e do Pix.", "Conta a compra feita no site pelo seu link ou com o seu cupom. Outras compras não podem ser incluídas depois.", `Exemplo: R$ 200,00 em produtos e R$ 10,00 de frete dão ${rs(Math.round(200 * C.pct))} de crédito.`]],
      ["Entrega e cancelamento", ["O crédito fica “A liberar” até o pedido ser entregue ou retirado.", "Pedido cancelado ou não pago não gera crédito."]],
      ["Devolução e troca", ["Se o cliente devolver tudo, o crédito dessa venda é descontado.", "Se devolver uma parte, sai só o crédito dos produtos devolvidos.", "Na troca por produto de mesmo valor, nada muda.", "Se você já usou o crédito, o valor sai das próximas vendas."]],
      ["Como usar o crédito", [`Vale só para comprar produtos ${m ? `da linha ${esc(m)}${m === "Byopure" ? " (com Crazyness e Dowmith)" : ""}` : "na loja"}. Não é dinheiro e não vira Pix, saque nem transferência.`, "Para usar, fale com a loja pelo WhatsApp.", "Se o crédito não cobrir tudo, você completa com Pix, cartão ou dinheiro.", "Não soma com cupom de desconto na mesma compra.", "Não vence enquanto a parceria estiver ativa."]],
      ["O desconto do cliente", [C.indicar ? `É de ${C.indicar.ate ? "até " : ""}${pct(C.indicar.desconto)} nos produtos ${linha} e soma com o desconto do Pix.` : "Vale nos produtos que participam do cupom e soma com o desconto do Pix.", "Não soma com outro cupom nem com o “Leve mais, pague menos”.", "Preços, descontos e produtos podem mudar. Vale o que estiver no site na hora da compra."]],
      ["O que combinamos", ["Compra para você mesmo pode ter o desconto, mas não gera crédito.", "Não publique o cupom em sites de cupons nem em anúncios pagos com o nome da loja.", "Não prometa resultado, cura ou tratamento, nem preço ou prazo diferente do site.", "O link do painel e o PIN são só seus.", "Quem comprou e o que comprou não aparecem aqui, para proteger o cliente."]],
      ["Mudanças e fim da parceria", ["A loja avisa antes de mudar o seu percentual. O novo vale só para vendas novas.", "Você ou a loja podem encerrar quando quiserem, avisando pelo WhatsApp.", "No fim, você tem 90 dias para usar o crédito liberado. Pedidos em andamento ainda contam.", "Uso indevido do cupom pode cancelar o crédito da venda. A loja explica o motivo.", "Achou um valor errado? Avise a loja em até 30 dias."]],
    ];
    const d = document.createElement("dialog"); d.className = "rg"; d.setAttribute("aria-labelledby", "rgT");
    d.innerHTML = `<div class="rg-t"><h2 class="x" id="rgT">Regras da parceria</h2><button data-fechar aria-label="Fechar">${I("fecha", 24)}</button></div><div class="rg-c">${R.map(([t, l], i) => `<details ${i ? "" : "open"}><summary>${t}${I("abre", 20)}</summary><ul>${l.map((x) => `<li>${x}</li>`).join("")}</ul></details>`).join("")}</div>`;
    const some = () => { document.documentElement.style.overflow = ""; d.remove(); };
    d.addEventListener("close", some); d.addEventListener("click", (e) => { if (e.target === d || e.target.closest("[data-fechar]")) { e.stopPropagation(); d.close(); } });
    document.body.append(d); document.documentElement.style.overflow = "hidden"; d.showModal();
  }
  const T = {
    inicio() {
      const lib = novoCredito > 0 ? `<div class="novo">${I("check", 24, 3)}${rs(novoCredito)} liberados desde a sua última visita</div>` : "";
      const ind = C.indicar ? `<div class="card so-pc"><div class="h2">Indique e ganhe ${pct(C.pct)} ${ganho()}</div><div style="display:flex;gap:16px;align-items:center;margin:16px 0 14px">${qr()}<p class="sub">${aponta()}</p></div>${C.vendas.length ? mandar() : ""}</div>` : `<div class="so-pc">${pausado()}</div>`;
      const corpo = C.vendas.length || C.usos.length ? quadros() + produtos() + (C.vendas.length ? ultimas() : "") : passos() + quadros();
      return `<div class="tit x so-pc" style="margin-bottom:20px">Olá, ${esc(C.primeiro)}!</div><div class="gr"><div class="col">${hero()}<div class="main">${lib}${corpo}${btRegras("so-cel")}<button class="sair so-cel" data-sair>Sair</button></div></div><div class="col so-pc"><div class="col">${ind}${C.vendas.length ? grafico(false) : ""}</div></div></div>`;
    },
    vendas() {
      const no = (x) => !mes || x.dia.startsWith(mes);
      const l = [...(filtro === "usado" ? [] : C.vendas.filter((v) => filtro === "todas" || v.liberado === (filtro === "liberadas")).map((v) => [v.dia, venda(v)])), ...(filtro === "todas" || filtro === "usado" ? C.usos.map((u) => [u.dia, uso(u)]) : [])].filter(([d]) => no({ dia: d })).sort((a, b) => (a[0] < b[0] ? 1 : a[0] > b[0] ? -1 : 0));
      const ch = (k, t, c) => `<button data-filtro="${k}" aria-pressed="${filtro === k}" class="${filtro === k ? "on" : ""}">${c ? `<i style="background:var(--${c})"></i>` : ""}${t}</button>`;
      return `<div class="main"><h1 class="tit x">Suas vendas</h1>${C.vendas.length || C.usos.length ? grafico(true) + `<div class="chips">${ch("todas", "Todas")}${ch("aliberar", "A liberar", "y")}${ch("liberadas", "Liberadas", "g")}${ch("usado", pix() ? "Recebido" : "Usado", "b")}</div>` : ""}<div class="card" style="padding-block:6px">${l.length ? l.map((x) => x[1]).join("") : `<p style="padding:18px 0;color:var(--m)">${C.vendas.length ? "Nada por aqui neste filtro." : `Suas vendas aparecem aqui assim que alguém comprar ${C.indicar?.pagina === false ? "com o seu cupom" : "pelo seu link"}.`}</p>`}</div><p class="sub">${pix() ? "A comissão" : "O crédito"} é ${pct(C.pct)} do valor pago nos produtos, sem o frete. Pedido cancelado sai da conta.</p>${btRegras("so-cel")}</div>`;
    },
    indicar() {
      if (!C.indicar) return `<div class="main"><h1 class="tit x">Indicar</h1>${pausado()}</div>`;
      return `<div class="gr"><div class="col"><div class="hero ind">${RAIO}<h1 class="tit x" style="max-width:260px;padding-top:6px">Indique e ganhe ${pct(C.pct)} ${ganho()}</h1><div class="qr">${qr()}<div><div class="h2">${C.tipo === "nutri" ? "Mostre no consultório" : "Mostre o QR code"}</div><p class="sub">${aponta()}</p></div></div></div></div>
<div class="main"><div class="card"><div class="h2">Mensagem pronta</div><div class="zap">${esc(texto())}<br><u>${esc(C.indicar.link.replace("https://", ""))}</u></div>${mandar()}</div><div class="card"><div class="h2">Seu link e cupom</div>${copiar()}</div></div></div>`;
    },
  };
  const ABAS = [["inicio", "home", "Início"], ["vendas", "list", "Vendas"], ["indicar", "share", "Indicar"]];
  function desenhar(topo) {
    const menu = (cl) => ABAS.map(([k, i, t]) => `<button data-aba="${k}" ${aba === k ? 'aria-current="page"' : ""} class="${cl}${aba === k ? " on" : ""}">${I(i, 24)}${t}</button>`).join("");
    app.innerHTML = `<div class="app"><aside class="side">${logo(C.loja)}${menu("i")}${btRegras("i")}<div class="me">${avatar(C, C.nome)}<div>${esc(C.nome)}<br><button data-sair>Sair</button></div></div></aside><header class="top">${logo(C.loja)}${avatar(C, C.nome)}</header><main class="ct" style="flex:1">${T[aba]()}</main><nav class="nav">${menu("")}</nav></div>`;
    if (topo) scrollTo(0, 0);
    if (contar && aba === "inicio") { contar = false; subirNumero(); }
  }
  function subirNumero() {
    const e = document.getElementById("saldo"), v = Number(e?.dataset.v); if (!v || matchMedia("(prefers-reduced-motion:reduce)").matches) return;
    const t0 = performance.now(), f = (t) => { if (!e.isConnected) return; const k = Math.min(1, (t - t0) / 900); e.textContent = num(Math.round(v * (1 - Math.pow(1 - k, 3)))); if (k < 1) requestAnimationFrame(f); }; requestAnimationFrame(f);
  }
  async function carregar() {
    C = await api("conta"); lidoEm = Date.now();
    const k = `${CH}:lib:${token.slice(0, 8)}`, lib = C.saldo + C.usado, antes = ler(k);
    if (antes !== null && lib > Number(antes)) novoCredito = lib - Number(antes);
    guardar(k, String(lib)); desenhar();
  }
  async function abrir() {
    if (!token) return fechado("Abra pelo link que a loja mandou para você.");
    app.innerHTML = '<div class="pin"><div class="gira"></div></div>';
    try { await carregar(); }
    catch (e) {
      if (e.status !== 401) return fechado(e.message, e.rede || e.status >= 500);
      try { porta = await api("porta"); telaPin(); } catch (x) { fechado(x.message, x.rede || x.status >= 500); }
    }
  }

  document.addEventListener("click", async (ev) => {
    const b = ev.target.closest("button"); if (!b) return; const d = b.dataset;
    if (d.n) return digitar(d.n);
    if ("colar" in d) {
      let t; try { t = await navigator.clipboard.readText(); } catch { erro = "Não consegui colar. Digite o PIN."; return pintarPin(); }
      return colar(t);
    }
    if ("regras" in d) return regras();
    if ("tentar" in d) return abrir();
    if (d.aba) { if (d.aba !== "inicio") novoCredito = 0; aba = d.aba; return desenhar(true); }
    if (d.filtro) { filtro = d.filtro; return desenhar(); }
    if (d.mes) { mes = mes === d.mes ? null : d.mes; return desenhar(); }
    if (d.copiar) { try { await navigator.clipboard.writeText(d.copiar); b.classList.add("ok"); b.lastElementChild.textContent = "Copiado"; setTimeout(() => { b.classList.remove("ok"); b.lastElementChild.textContent = "Copiar"; }, 1800); } catch { avisar("Não consegui copiar. Segure o texto para copiar."); } return; }
    if ("sair" in d) { try { await api("sair"); } catch (e) { return avisar(e.message); } C = null; aba = "inicio"; mes = null; filtro = "todas"; contar = true; abrir(); }
  });
  document.addEventListener("keydown", (e) => { if (!document.querySelector(".tc") || e.metaKey || e.ctrlKey) return; if (/^\d$/.test(e.key)) digitar(e.key); else if (e.key === "Backspace") digitar("x"); });
  document.addEventListener("paste", (e) => { if (!document.querySelector(".tc")) return; e.preventDefault(); colar(e.clipboardData?.getData("text") || ""); });
  document.addEventListener("error", (e) => { if (e.target.closest?.(".av")) e.target.replaceWith(String((C || porta)?.nome || "?")[0]); }, true);
  addEventListener("hashchange", () => location.reload());
  // voltou para a aba: números novos, sem piscar a tela
  document.addEventListener("visibilitychange", async () => { if (document.hidden || !C || Date.now() - lidoEm < 60_000) return; try { await carregar(); } catch (e) { if (e.status === 401 || e.status === 404) { C = null; abrir(); } } });
  abrir();
})();
