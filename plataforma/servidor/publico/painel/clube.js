/* Clube de pontos no painel (23/12). Carregado depois do real.js: usa o mesmo estilo (.rl-*) e as mesmas janelas.
   As regras e os pontos moram no servidor; nada daqui passa pelo botão Publicar. */
(() => {
  "use strict";
  const P = window.__painel, { S, V, render, toast, closeSheet } = P, I = P.I;
  const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);
  const API = (rota, metodo = "GET", corpo) => fetch("/api/admin/clube" + rota, { method: metodo, credentials: "same-origin", headers: { "Content-Type": "application/json" }, body: corpo ? JSON.stringify(corpo) : undefined })
    .then(async (r) => { const j = await r.json().catch(() => ({})); if (!r.ok) throw Object.assign(new Error(j.erro || "Não deu certo. Tente de novo."), { status: r.status }); return j; });
  const reais = (c) => (c / 100).toLocaleString("pt-BR", { style: "currency", currency: "BRL" }), num = (n) => Number(n || 0).toLocaleString("pt-BR"), dec = (c) => (c / 100).toFixed(2).replace(".", ",");
  const fone = (d) => (d.length === 11 ? `(${d.slice(0, 2)}) ${d.slice(2, 7)}-${d.slice(7)}` : `(${d.slice(0, 2)}) ${d.slice(2, 6)}-${d.slice(6)}`);
  const dia = (iso) => new Date(iso).toLocaleDateString("pt-BR", { day: "2-digit", month: "2-digit" });
  const val = (id) => document.getElementById(id)?.value.trim() ?? "";
  const MODO = { desligado: ["Desligado", "Nenhum cliente vê o clube"], teste: ["Em teste", "Só quem você cadastrou como teste vê"], ligado: ["Aberto ao público", "Todos os clientes podem entrar"] };
  const ESTADO = { pendente: "Esperando a primeira compra", ativo: "", bloqueado: "Bloqueado", saiu: "Saiu do clube" };
  const TIPO = { compra: "Compra", dobro: "Pontos em dobro", entrada: "Boas-vindas", aniversario: "Aniversário", indicacao: "Amigo indicado", uso: "Crédito usado", estorno: "Cancelamento", expira: "Pontos vencidos", ajuste: "Ajuste da loja" };
  const DIAS = ["Dom", "Seg", "Ter", "Qua", "Qui", "Sex", "Sáb"];
  let D = null, falha = "", ocupado = false, busca = "";
  const aqui = () => location.hash === "#clube";
  async function carregar() {
    try { D = await API(""); falha = ""; } catch (e) { if (e.status === 401) return location.reload(); falha = e.message; }
    if (aqui()) render();
  }
  { const st = document.createElement("style"); st.textContent = `.cb-op{display:flex;gap:12px;align-items:flex-start;width:100%;text-align:left;background:#fff;border:1px solid var(--line);border-radius:14px;padding:14px;margin:0 0 8px;cursor:pointer;font:inherit;color:inherit}.cb-op.on{border:2px solid #128c4b;padding:13px}.cb-op b{display:block;font-size:15px}.cb-op small{display:block;color:var(--ink2);font-size:13px;line-height:1.4;margin-top:2px}.cb-op i{width:20px;height:20px;border-radius:50%;border:2px solid #b8b8bf;flex:none;margin-top:1px}.cb-op.on i{border:6px solid #128c4b}
.cb-ck{display:flex;gap:10px;align-items:flex-start;font-size:14px;line-height:1.45;margin:0 0 12px;cursor:pointer}.cb-ck input{width:22px;height:22px;flex:none;accent-color:#128c4b}
.cb-ds{display:grid;grid-template-columns:repeat(7,1fr);gap:6px;margin:0 0 12px}.cb-ds label{position:relative;cursor:pointer}.cb-ds input{position:absolute;opacity:0;inset:0}.cb-ds span{display:grid;place-items:center;min-height:46px;border-radius:12px;background:#f4f4f5;font-size:13px;font-weight:600}.cb-ds input:checked+span{background:#128c4b;color:#fff}.cb-ds input:focus-visible+span{outline:2px solid #1d4ed8}
.rl-ls .clgo .rl-ft{font-size:14px}`; document.head.append(st); }

  const vazio = (t) => P.card("", `<p class="sub" style="padding:18px 16px;margin:0">${t}</p>`);
  const linha = (m) => `<button class="clgo" data-cbver="${m.id}"><span class="rl-ft">${esc(m.nome.split(/\s+/).slice(0, 2).map((x) => x[0]).join("").toUpperCase())}</span><span class="t"><b>${esc(m.nome)}</b><small>${fone(m.telefone)}${ESTADO[m.estado] ? " · " + ESTADO[m.estado] : ""}</small>${m.teste ? '<span class="bd">Teste</span>' : ""}</span><span class="num"><b>${num(m.saldo)}</b><small>${m.credito ? reais(m.credito) : "pontos"}</small></span>${I("chev")}</button>`;
  const achou = () => { const q = busca.toLowerCase(), d = q.replace(/\D/g, ""); return D.itens.filter((m) => !q || m.nome.toLowerCase().includes(q) || (d && m.telefone.includes(d))); };
  const lista = () => { const L = achou(); return L.length ? `<div class="rl-ls">${L.slice(0, 100).map(linha).join("")}</div>${L.length > 100 ? '<p class="tiny">Mostrando 100. Use a busca para achar os outros.</p>' : ""}` : vazio(D.itens.length ? "Ninguém com esse nome ou celular." : "Ninguém no clube ainda."); };
  V.clube = () => {
    const topo = P.ph("Clube") + P.pseg("clube");
    if (falha) return topo + vazio("Não consegui carregar: " + esc(falha) + ' <button class="btn s" data-cbrec style="margin-top:10px">Tentar de novo</button>');
    if (!D) { if (!ocupado) { ocupado = true; carregar().finally(() => { ocupado = false; }); } return topo + vazio("Carregando..."); }
    const r = D.regras, t = D.total, go = (d, cor, ic, a, b) => `<button class="clgo ${cor}" ${d}><span class="pxi">${I(ic)}</span><span class="t"><b>${a}</b><small>${b}</small></span>${I("chev")}</button>`;
    const nd = r.dobro.skus.length || r.dobro.dias.length;
    return topo + `<section class="pxhero"><div class="pxtop"><span class="pxk">${esc(r.nome)} · crédito que os clientes têm juntado</span></div><div class="pxbig"><b>${reais(t.devendo)}</b></div><div class="pxmeta"><span><b>${num(t.membros)}</b> participante${t.membros === 1 ? "" : "s"}</span><span><b>${reais(t.usado)}</b> já usados</span><span><b>${reais(D.extras.gasto)}</b> de ${reais(D.extras.teto)} em extras no mês</span></div></section>`
      + (D.extras.aberto ? "" : `<div class="rl-av"><span>Os extras deste mês chegaram ao limite. A loja parou de oferecer novos; os já prometidos serão pagos.</span><button data-cbregras>Mudar limite</button></div>`)
      + D.avisos.map((a) => `<div class="rl-av"><span><b>Pedido ${esc(a.pedido_id)}</b><br>${esc(a.aviso)}</span></div>`).join("")
      + `<div class="rl-go">${go("data-cbmodo", r.modo === "ligado" ? "ok" : "az", r.modo === "desligado" ? "eye" : "check", MODO[r.modo][0], MODO[r.modo][1])}${go("data-cbregras", "inf", "filtro", "Regras", `${num(r.meta)} pontos = ${reais(r.valor)}`)}${go("data-cbdobro", "inf", "gift", "Pontos em dobro", nd ? "Ligado em produtos ou dias" : "Nenhum produto ou dia")}${go("data-cbbanner", "inf", "eye", "Banner e carrinho", r.banner.ativo ? "Banner ligado na página inicial" : "Banner escondido")}${go("data-cbnovo", "inf", "plus", "Cadastrar participante", "No balcão ou para teste")}${go('data-cbapurar style="grid-column:1/-1"', "inf", "olist", "Atualizar pontos", "Confere pedidos e vendas agora")}</div>`
      + `<b class="rl-pt">Participantes</b>${D.itens.length > 6 ? `<label class="pre" style="margin:0 0 10px">${I("search", "s")}<input id="cbQ" placeholder="Nome ou celular" autocomplete="off" aria-label="Buscar participante" value="${esc(busca)}"></label>` : ""}<div id="cbL">${lista()}</div>`;
  };
  document.addEventListener("input", (e) => { if (e.target.id === "cbQ") { busca = e.target.value; document.getElementById("cbL").innerHTML = lista(); } if (e.target.id === "cbP") filtrarDobro(e.target.value); });

  const pe = (attr, txt) => `<span style="flex:1"></span><button class="btn s" data-close>Cancelar</button><button class="btn p" ${attr}>${txt}</button>`;
  const campo = (id, rot, v, dica = "", extra = 'inputmode="numeric"') => `<label class="f">${rot}<input class="in" id="${id}" ${extra} value="${esc(v)}">${dica ? `<small class="tiny" style="margin:0">${dica}</small>` : ""}</label>`;
  const inteiro = (id, rot) => { const v = val(id).replace(/\./g, ""); if (!/^\d+$/.test(v)) { document.getElementById(id).focus(); throw new Error(`${rot}: digite só números.`); } return Number(v); };
  const dinheiro = (id, rot) => { const v = val(id).replace(/[R$\s.]/g, "").replace(",", "."); if (!/^\d+(\.\d{1,2})?$/.test(v)) { document.getElementById(id).focus(); throw new Error(`${rot}: digite um valor em reais.`); } return Math.round(Number(v) * 100); };
  const salvar = async (mud, msg) => { D.regras = (await API("/regras", "PUT", { ...D.regras, ...mud })).regras; closeSheet(true); await carregar(); toast(msg); };
  const m1 = (id) => D.itens.find((m) => m.id === Number(id));
  const textoLink = (m) => `Oi, ${m.nome.split(/\s+/)[0]}! Você está no ${D.regras.nome}. Neste link, que é só seu, você vê seus pontos e usa seu crédito: ${m.link}`;

  async function ficha(id) {
    const m = m1(id); if (!m) return;
    const { itens } = await API("/membros/" + id), ac = (d, ic, t, cl = "") => `<button ${d} class="${cl}"><i>${I(ic)}</i>${t}</button>`;
    P.sheet("Participante", `<div class="sbody"><section class="rl-pg"><div class="rl-cb"><div><b>${esc(m.nome)}</b><small>${fone(m.telefone)} · desde ${dia(m.desde)}${m.teste ? " · teste" : ""}</small>${m.nascimento || m.email ? `<small>${[m.nascimento && "Nasceu em " + m.nascimento, m.email && esc(m.email)].filter(Boolean).join(" · ")}</small>` : ""}${m.site ? `<small>${m.promo ? "Aceitou" : "Não aceitou"} receber promoções no WhatsApp</small>` : ""}</div></div>
${m.conferir ? `<div class="rl-av"><span><b>Confira o CPF deste cliente.</b><br>Houve compra na loja com esse CPF, mas o celular no Olist é outro. Os pontos dela só entram depois que você conferir o documento.</span><button data-cbac="${id}/cpf">CPF conferido</button></div>` : ""}${ESTADO[m.estado] ? `<div class="rl-st wa">${ESTADO[m.estado]}</div>` : ""}${m.link && m.estado !== "bloqueado" ? `<div class="rl-ac" style="grid-template-columns:repeat(3,minmax(0,1fr))">${ac(`data-cbzap="${id}"`, "zap", "Mandar link", "wa")}${ac(`data-cbcop="${id}"`, "copy", "Copiar link")}${ac(`data-cbaj="${id}"`, "edit", "Ajustar pontos")}</div><p style="margin:12px 0 0">Quem abre o link vê os pontos e pode usar o crédito. Mande só para o celular do cadastro.</p>` : ""}</section>
<div class="rl-pn"><div><b>${num(m.saldo)}</b><small>pontos para usar</small></div><div><b>${reais(m.credito)}</b><small>de crédito</small></div><div><b>${num(m.presos)}</b><small>esperando liberar</small></div><div><b>${reais(m.usado)}</b><small>já usado</small></div></div>
<b class="rl-pt">Extrato</b>${itens.length ? `<div class="rows">${itens.map((x) => `<div class="r"><div class="t"><b>${esc(x.nota || TIPO[x.tipo] || x.tipo)}</b><small>${dia(x.em)}${/^(DG|pdv:)\d+/.test(x.ref) ? " · " + esc(x.ref.replace(/^pdv:/, "venda na loja ").replace(/:pontos$/, "")) : ""}${x.libera_em > new Date().toISOString() ? " · libera em " + dia(x.libera_em) : ""}${x.por.includes("@") ? " · " + esc(x.por) : ""}</small></div><b class="num">${x.pontos > 0 ? "+" : "−"}${num(Math.abs(x.pontos))}</b></div>`).join("")}</div>` : '<p class="sub">Nenhum ponto ainda.</p>'}
${m.estado === "saiu" ? "" : `<details class="rl-dt" style="margin-top:14px"><summary><span><b>Outras opções</b></span>${I("chev")}</summary><div class="am" style="padding-bottom:10px">${m.estado === "ativo" ? `<button class="r" data-cbac="${id}/link">Trocar o link (o antigo para de funcionar)</button><button class="r" data-cbac="${id}/bloquear">Bloquear no clube</button>` : `<button class="r" data-cbac="${id}/liberar">${m.estado === "pendente" ? "Confirmar cadastro sem esperar a compra" : "Liberar no clube"}</button>`}<button class="r" data-cbac="${id}/sair">Tirar do clube e apagar os pontos</button></div></details>`}</div>`,
      '<span style="flex:1"></span><button class="btn s" data-close>Fechar</button>');
  }
  function telaModo(m = D.regras.modo) {
    P.sheet("Situação do clube", `<div class="sbody">${Object.entries(MODO).map(([k, [a, b]]) => `<button class="cb-op ${k === m ? "on" : ""}" data-cbescolhe="${k}" aria-pressed="${k === m}"><i></i><span><b>${a}</b><small>${b}</small></span></button>`).join("")}
${m === "ligado" && D.regras.modo !== "ligado" ? '<div style="margin-top:14px">' + campo("cbUrl", "Endereço da política de privacidade", D.regras.politica, "Aparece no cadastro do clube", 'inputmode="url" placeholder="https://" autocomplete="off"') + '</div><label class="cb-ck"><input type="checkbox" id="cbPol"><span>A política de privacidade já está publicada no site e eu quero abrir o clube para todos os clientes.</span></label>' : ""}${m === "teste" && D.previa ? `<div class="rl-av" style="margin-top:12px"><span><b>Ver como um cliente novo</b><br>Abra este link no aparelho em que quer testar. O banner e o cadastro aparecem só nele.</span><button data-cbprev>Copiar link</button></div>` : ""}${m === "desligado" && D.total.membros ? `<p class="tiny">Os pontos ficam guardados, mas ninguém ganha nem usa enquanto estiver desligado. O prazo de validade continua correndo.</p>` : ""}</div>`, pe(`data-cbmodook="${m}"`, "Salvar"));
  }
  function telaRegras() {
    const r = D.regras, e = r.extras, bx = (ic, t, s, c) => `<section class="rl-bx"><h3><i>${I(ic)}</i><span>${t}<small>${s}</small></span></h3>${c}</section>`;
    P.sheet("Regras do clube", `<div class="sbody">${bx("gift", "Pontos e crédito", "R$ 1,00 em produtos vale 1 ponto", campo("cbNome", "Nome do clube", r.nome, "", 'maxlength="40"') + `<div class="g2">${campo("cbMeta", "Pontos para ganhar crédito", r.meta)}${campo("cbValor", "Crédito (R$)", dec(r.valor), "", 'inputmode="decimal"')}</div><p class="tiny" id="cbPct">Devolve ${String(+(r.valor / r.meta).toFixed(2)).replace(".", ",")}% do que o cliente paga.</p><div class="g2">${campo("cbCar", "Libera depois de (dias)", r.carencia, "Contados da entrega")}${campo("cbVal", "Validade (dias)", r.validade, "Renova a cada compra")}</div>${campo("cbMax", "Quanto do pedido o crédito paga (%)", r.maxPct, "Do valor dos produtos")}`)}
${bx("plus", "Extras", "Ponha 0 no que não quiser oferecer", `<div class="g2">${campo("cbEnt", "Entrar no clube", e.entrada)}${campo("cbAni", "Aniversário", e.aniversario)}</div><div class="g2">${campo("cbInd", "Indicar um amigo", e.indicacao)}${campo("cbIme", "Amigos por mês", e.indicacaoMes)}</div>${campo("cbImi", "Compra mínima do amigo (R$)", dec(e.indicacaoMin), "", 'inputmode="decimal"')}${campo("cbTeto", "Limite de extras por mês (R$)", dec(e.teto), "Ao chegar nele, a loja para de oferecer extras novos", 'inputmode="decimal"')}`)}</div>`, pe("data-cbregok", "Salvar"));
  }
  const produtos = () => (S.produtos || []).filter((p) => p.sku);
  let marc = new Set();
  const skusDe = (p) => [p.sku, ...(p.vsku || [])].filter(Boolean);
  function filtrarDobro(q) {
    const t = q.toLowerCase(), L = produtos().filter((p) => (t ? p.n.toLowerCase().includes(t) || p.sku.toLowerCase().includes(t) : marc.has(p.sku))).slice(0, 40);
    document.getElementById("cbPL").innerHTML = L.length ? L.map((p) => `<div class="rl-pi"><label><input type="checkbox" data-cbsku="${esc(p.sku)}" ${marc.has(p.sku) ? "checked" : ""}><span>${esc(p.n)}</span></label></div>`).join("") : `<p class="sub" style="margin:10px 0">${t ? "Nenhum produto com esse nome." : "Nenhum produto escolhido. Busque pelo nome para marcar."}</p>`;
  }
  function telaDobro() {
    const d = D.regras.dobro; marc = new Set(produtos().filter((p) => d.skus.includes(p.sku)).map((p) => p.sku));
    P.sheet("Pontos em dobro", `<div class="sbody"><p class="sub" style="margin-top:0">Vale 2 pontos por R$ 1,00. Os pontos a mais contam no limite de extras do mês.</p><b class="rl-pt">Dias em que tudo vale em dobro</b><div class="cb-ds">${DIAS.map((x, i) => `<label><input type="checkbox" data-cbdia="${i}" ${d.dias.includes(i) ? "checked" : ""}><span>${x}</span></label>`).join("")}</div><b class="rl-pt">Só alguns produtos</b><label class="pre" style="margin:0 0 8px">${I("search", "s")}<input id="cbP" placeholder="Buscar produto" autocomplete="off" aria-label="Buscar produto"></label><div class="rl-pl" id="cbPL"></div></div>`, pe("data-cbdobrook", "Salvar"));
    filtrarDobro("");
  }
  document.addEventListener("change", (e) => { const k = e.target.dataset?.cbsku; if (k) e.target.checked ? marc.add(k) : marc.delete(k); });

  const AC = {
    cbrec: () => { falha = ""; D = null; render(); },
    cbver: ficha, cbmodo: () => telaModo(), cbescolhe: (k) => telaModo(k), cbregras: telaRegras, cbdobro: telaDobro,
    cbmodook: (k) => {
      const abre = k === "ligado" && D.regras.modo !== "ligado";
      if (abre && !/^https:\/\/\S+\.\S+/.test(val("cbUrl"))) throw new Error("Coloque o endereço da política de privacidade.");
      if (abre && !document.getElementById("cbPol").checked) throw new Error("Marque a confirmação para abrir o clube.");
      return salvar({ modo: k, ...(abre ? { politica: val("cbUrl") } : {}) }, k === "ligado" ? "Clube aberto. Aparece na loja em até 1 minuto." : k === "teste" ? "Clube em teste." : "Clube desligado.");
    },
    cbregok: () => salvar({ nome: val("cbNome"), meta: inteiro("cbMeta", "Pontos"), valor: dinheiro("cbValor", "Crédito"), carencia: inteiro("cbCar", "Dias para liberar"), validade: inteiro("cbVal", "Validade"), maxPct: inteiro("cbMax", "Quanto do pedido"),
      extras: { entrada: inteiro("cbEnt", "Entrar no clube"), aniversario: inteiro("cbAni", "Aniversário"), indicacao: inteiro("cbInd", "Indicar um amigo"), indicacaoMes: inteiro("cbIme", "Amigos por mês"), indicacaoMin: dinheiro("cbImi", "Compra mínima"), teto: dinheiro("cbTeto", "Limite de extras") } }, "Regras salvas. Valem para os próximos pontos."),
    cbdobrook: () => salvar({ dobro: { dias: [...document.querySelectorAll("[data-cbdia]:checked")].map((x) => Number(x.dataset.cbdia)), skus: produtos().filter((p) => marc.has(p.sku)).flatMap(skusDe) } }, "Pontos em dobro salvos."),
    cbnovo: () => P.sheet("Cadastrar participante", `<div class="sbody">${campo("cbN", "Nome", "", "", 'maxlength="80" autocomplete="off"')}<div class="g2">${campo("cbT", "Celular com DDD", "", "", 'inputmode="tel" autocomplete="off"')}${campo("cbC", "CPF", "", "", 'inputmode="numeric" autocomplete="off"')}</div><label class="cb-ck"><input type="checkbox" id="cbA"><span>O cliente leu as regras e aceitou participar.</span></label><label class="cb-ck"><input type="checkbox" id="cbX"><span>É para teste: participa com o clube em teste, os pontos liberam na hora e os pedidos ficam fora das vendas.</span></label></div>`, pe("data-cbnovook", "Cadastrar")),
    cbnovook: async () => { const r = await API("/membros", "POST", { nome: val("cbN"), telefone: val("cbT"), cpf: val("cbC"), aceitou: document.getElementById("cbA").checked, teste: document.getElementById("cbX").checked }); await carregar(); await ficha(r.id); toast("Cadastrado. Agora mande o link."); },
    cbapurar: async () => { D = await API("/apurar", "POST", {}); render(); toast(D.regras.modo === "desligado" ? "O clube está desligado: nada para atualizar." : "Pontos atualizados."); },
    cbprev: async () => { try { await navigator.clipboard.writeText(D.previa); toast("Link copiado."); } catch { prompt("Copie:", D.previa); } },
    cbbanok: () => salvar({ banner: { ativo: document.getElementById("cbBA").checked, titulo: val("cbBT"), numeros: document.getElementById("cbBN").checked }, carrinho: document.getElementById("cbBC").checked }, "Salvo."),
    cbbanner: () => P.sheet("Banner e carrinho", `<div class="sbody"><p class="sub" style="margin-top:0">O banner fica na página inicial, no fim, junto dos banners de parceria. Some para quem já participa.</p><label class="cb-ck"><input type="checkbox" id="cbBA" ${D.regras.banner.ativo ? "checked" : ""}><span>Mostrar o banner na loja</span></label><label class="cb-ck"><input type="checkbox" id="cbBN" ${D.regras.banner.numeros ? "checked" : ""}><span>Mostrar os números no banner (${num(D.regras.meta)} pontos, ${reais(D.regras.valor)})</span></label>${campo("cbBT", "Frase", D.regras.banner.titulo, "Também é o título da página de cadastro", 'maxlength="50"')}<label class="cb-ck"><input type="checkbox" id="cbBC" ${D.regras.carrinho ? "checked" : ""}><span>Mostrar no carrinho quanto a compra rende em pontos</span></label></div>`, pe("data-cbbanok", "Salvar")),
    cbzap: (id) => { const m = m1(id); location.href = `https://wa.me/55${m.telefone}?text=${encodeURIComponent(textoLink(m))}`; },
    cbcop: async (id) => { const l = m1(id).link; try { await navigator.clipboard.writeText(l); toast("Link copiado."); } catch { prompt("Copie:", l); } },
    cbaj: (id) => P.sheet("Ajustar pontos", `<div class="sbody"><p class="sub" style="margin-top:0">${esc(m1(id).nome)} tem <b>${num(m1(id).saldo)} pontos</b>.</p><div class="g2"><label class="f">O que fazer<select class="in" id="cbS"><option value="1">Somar pontos</option><option value="-1">Tirar pontos</option></select></label>${campo("cbV", "Quantos pontos", "")}</div>${campo("cbO", "Motivo", "", "O cliente vê este texto no extrato", 'maxlength="120"')}</div>`, `<button class="btn s" data-cbver="${id}">Voltar</button><span style="flex:1"></span><button class="btn p" data-cbajok="${id}">Salvar</button>`),
    cbajok: async (id) => { await API("/membros/" + id, "POST", { acao: "ajuste", pontos: inteiro("cbV", "Pontos") * Number(val("cbS")), nota: val("cbO") }); await carregar(); await ficha(id); toast("Pontos ajustados."); },
    cbac: async (v) => {
      const [id, acao] = v.split("/");
      if (acao === "sair" && !confirm("Tirar do clube? Os pontos são apagados e não voltam.")) return;
      if (acao === "link" && !confirm("Trocar o link? Quem tem o antigo deixa de ver os pontos, e você precisa mandar o novo.")) return;
      await API("/membros/" + id, "POST", { acao }); await carregar(); await ficha(id); toast(acao === "link" ? "Link trocado. Mande o novo." : "Pronto.");
    },
  };
  const SEL = Object.keys(AC).map((k) => `[data-${k}]`).join(",");
  document.addEventListener("click", async (ev) => {
    const b = ev.target.closest?.(SEL);
    if (!b) { if (ev.target.closest?.('[data-go="clube"],[data-tab="clube"]')) D = null; return; }
    ev.preventDefault(); ev.stopImmediatePropagation();
    const k = Object.keys(AC).find((x) => b.dataset[x] !== undefined);
    if (b.disabled) return; b.disabled = true;
    try { await AC[k](b.dataset[k]); } catch (e) { if (e.status === 401) return location.reload(); toast(e.message); } finally { b.disabled = false; }
  }, true);
  if (aqui()) render();
})();
