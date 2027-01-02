/* Painel ligado ao servidor (22/12). Carregado depois da prévia (painel.tpl.html) quando o painel é servido pelo próprio servidor.
   O que é REAL nesta etapa: login/sair, importar o catálogo da loja, lista de Produtos e os botões − e + do estoque.
   O resto continua prévia (dados de exemplo, não salva) e a faixa do topo diz isso. */
(() => {
  "use strict";
  const { S, TEMAS, IMG, toast, closeSheet, pedSheet, FLOW, stOf, olSt, rorOk } = window.__painel;
  // Configurar > Pagamento: o que só existe com o servidor. Fica aqui, e não na página, por causa do limite de 1 MB (30/12)
  window.pgReal = () => { const { card, sw } = window.__painel; return (S.pag.dinheiro||S.pag.dinEnt?card('Pedido em dinheiro',`<div class="rows"><div class="r"><div class="t"><b>Receber direto no painel</b><small>${S.ped.dinDir?'O cliente toca em Finalizar pedido e pronto. O WhatsApp fica opcional':'Desligado: o cliente manda o pedido pelo WhatsApp'}</small></div>${sw('ck_dinDir',S.ped.dinDir,'Receber direto no painel')}</div></div>`):'')+card('Empresa que recebe o pagamento online',`<div class="cb" style="padding-top:6px">${S.ped.empOk?'':'<p class="tiny" style="margin:0 0 8px;color:#d90429"><b>Não carregou.</b> Atualize o painel para ver e mudar a empresa.</p>'}${[['empPix','Pix'],['empCartao','Cartão de crédito']].map(([k,l])=>`<label class="f">${l}<select class="in" data-pedc="${k}" ${S.ped.empOk?'':'disabled'}>${[['infinitepay','InfinitePay'],['mercadopago','Mercado Pago'],['asaas','Asaas']].map(([v,t])=>{const pr=!S.ped.empOk||S.ped.empProntas?.[v]||S.ped[k]==v;return `<option value="${v}" ${S.ped[k]==v?'selected':''} ${pr?'':'disabled'}>${t}${S.ped.empOk&&!S.ped.empProntas?.[v]?' (não configurada)':''}</option>`}).join('')}</select></label>`).join('')}<p class="tiny" style="margin:-4px 0 0">O dinheiro cai na conta da empresa escolhida. No Mercado Pago, o cliente paga sem sair da loja (Pix com QR Code na tela e cartão até as parcelas sem juros). Na InfinitePay e no Asaas, ele vai para a página da empresa; na InfinitePay o cartão vai até 12x, e a loja paga a taxa só até as parcelas sem juros.</p></div><div class="rows"><div class="r"><div class="t"><b>Aviso antes de pagar</b><small>${S.ped.empAviso!==false?'Acima do botão: "Você vai pagar na página segura da InfinitePay e depois volta para cá" (com o nome da empresa escolhida; no Mercado Pago não aparece)':'Desligado: o botão de pagar aparece sem o aviso'}</small></div>${sw('ck_empAviso',S.ped.empAviso!==false,'Aviso antes de pagar')}</div><div class="r"><div class="t"><b>Finalizar pelo WhatsApp</b><small>${S.ped.empZap!==false?'Embaixo do botão de pagar: "Prefiro finalizar pelo WhatsApp". O pedido chega com os itens e o total, sem pagamento, e a loja manda a cobrança por lá':'Desligado: no pagamento online, o WhatsApp só aparece depois de pagar ou se o pagamento der erro'}</small></div>${sw('ck_empZap',S.ped.empZap!==false,'Finalizar pelo WhatsApp')}</div></div>`); };
  // O servidor responde quando quer, e redesenhar troca o campo que a pessoa está preenchendo. O Safari não avisa a mudança nesse caso
  // (24/12): sai do campo antes, para o que foi digitado valer. Busca fica de fora: a tela já devolve o cursor para ela.
  const BUSCA = '[id$="Q"],[data-pq],[data-prq],[data-estq],[data-catq],[data-shq]';
  const render = () => { const a = document.activeElement; if (a?.matches?.("#main input,#main textarea,#main select") && !a.matches(BUSCA)) a.blur();
    // uma tela com erro mostra o aviso no lugar dela e não derruba o resto (na abertura, prendia o painel inteiro na capa)
    try { window.__painel.render(); } catch (x) { console.error(x); document.getElementById("main").innerHTML = '<p class="sub" style="padding:18px 16px">Esta tela não abriu. Escolha outra no menu ou toque em Atualizar.</p>'; } };
  const pedir = (caminho, opc = {}) => fetch(caminho, { credentials: "same-origin", ...opc, headers: { "Content-Type": "application/json", ...(opc.headers || {}) } });
  // Abertura (28/12): os dados da tela são pedidos todos juntos, e não um depois do outro. Cada resposta vale só para a abertura, pelo número
  // de vezes indicado; quando a capa sai, o que sobrou é descartado e tudo volta a ser lido na hora.
  const adiantado = new Map([["eu", 1], ["estado", 2], ["produtos?completo=1", 1], ["pedidos?completo=1", 1], ["recebimentos", 1], ["crm", 1], ["loja/manutencao", 1], ["config", 1],
    ["ajustes/reserva", 1], ["integracoes", 1], ["olist2", 1], ["ajustes/limites-pedido", 1], ["ajustes/empresas-pagamento", 1]]
    .map(([c, vezes]) => { const r = pedir("/api/admin/" + c); r.catch(() => {}); return ["/api/admin/" + c, { r, vezes }]; }));
  const buscar = (caminho, opc) => {
    const a = opc.method ? null : adiantado.get(caminho); if (!a) return pedir(caminho, opc);
    if (!--a.vezes) adiantado.delete(caminho);
    const largar = () => { if (adiantado.get(caminho) === a) adiantado.delete(caminho); }; // falhou: a próxima leitura pede de novo ao servidor
    return a.r.then((r) => { if (r.status >= 500) largar(); return r.clone(); }, (e) => { largar(); throw e; }); // cópia: quem usa a mesma resposta não mexe no objeto do outro
  };
  const API = (caminho, opc = {}) => buscar(caminho, opc)
    .then(async (r) => { const j = await r.json().catch(() => ({})); if (!r.ok) { const e = new Error(j.erro || "Não deu certo. Tente de novo."); e.status = r.status; e.campo = j.campo; throw e; } return j; });
  const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);
  const LOJA = "https://drgiga.github.io/"; // arquivos publicados da loja (fotos, listas)
  window.__loja = LOJA; // para as telas que moram em outros arquivos
  const LINK = "https://drgigasuplementos.com.br/"; // endereço que o cliente abre (links para mandar)
  const PDV_OLIST = "https://erp.olist.com/pdv";
  try { if (localStorage.getItem("rl-pdv")) S.pdvLink = PDV_OLIST; } catch { /* sem guardar */ }
  S.real = true; // as telas da prévia usam para não mostrar exemplo nem botão que só existe na prévia
  const css = document.createElement("style");
  css.textContent = `#rl-faixa{position:sticky;top:0;z-index:9999;background:#111;color:#fff;font:12px/1.3 Inter,system-ui,sans-serif;padding:5px 10px;display:flex;gap:8px;align-items:center}
/* o topo e as barras presas param embaixo da faixa, nunca atrás dela (25/12); --fx = altura da faixa */
body:has(#rl-faixa) .top{top:var(--fx,39px)}body:has(#rl-faixa) nav.side{top:calc(var(--fx,39px) + 58px);height:calc(100vh - var(--fx,39px) - 58px)}
@media(min-width:861px){body:has(#rl-faixa) .clselb{top:calc(var(--fx,39px) + 66px)}}body:has(#rl-faixa) .vt-live{top:calc(var(--fx,39px) + 74px)}
@media(max-width:860px){body:has(#rl-faixa) .top{position:relative;top:0}}
body:has(#layer .sheet) #rl-faixa{z-index:55}/* janela alta no celular: a faixa cobria o título e o X (22/12) */
#rl-faixa button{font:600 12px Inter,system-ui,sans-serif;border:0;background:#ffffff1a;color:#fff;border-radius:99px;padding:7px 13px;cursor:pointer;white-space:nowrap}#rl-faixa button:active{background:#ffffff33}
#rl-faixa:has(#rl-nova,#rl-ol2-alerta,#rl-ol2-sumiu,#rl-site-alerta){flex-wrap:wrap}#rl-faixa:has(#rl-nova,#rl-ol2-alerta,#rl-ol2-sumiu,#rl-site-alerta) .st{display:none!important}
#rl-faixa .st{display:flex;align-items:center;gap:7px;color:#ffffffc8;white-space:nowrap}#rl-faixa .st i{width:8px;height:8px;border-radius:50%;background:#22c55e;box-shadow:0 0 0 3px #22c55e33}
#rl-faixa .mn{position:absolute;right:10px;top:calc(100% + 6px);width:min(290px,calc(100vw - 20px));background:#fff;color:#17171a;border-radius:16px;padding:8px;box-shadow:0 18px 44px -10px #0007,0 0 0 1px #0000000f}#rl-faixa .mn[hidden]{display:none}
#rl-faixa .mn p{margin:4px 0 0;padding:10px 12px 6px;border-top:1px solid #eee;font-size:12px;line-height:1.4;color:#5f5f66}#rl-faixa .mn button{display:block;width:100%;text-align:left;background:none;color:#17171a;border-radius:10px;padding:12px;font-size:14px;white-space:normal}#rl-faixa .mn button:hover{background:#f5f5f6}#rl-faixa .mn #rl-sair{color:#b42324}
#rl-login{position:fixed;inset:0;z-index:10000;background:#f4f4f2;display:flex;align-items:center;justify-content:center;font:16px/1.45 Inter,system-ui,sans-serif}
#rl-login form{width:min(380px,92vw);background:#fff;border-radius:16px;padding:26px 22px;box-shadow:0 10px 40px rgba(0,0,0,.08)}
#rl-login h1{font-size:21px;margin:0 0 4px}#rl-login p{color:#666;margin:0 0 16px;font-size:14px}#rl-login label{display:block;font-weight:600;margin:12px 0 6px;font-size:14px}
#rl-login input{width:100%;box-sizing:border-box;font-size:16px;padding:12px;border:1px solid #ccc;border-radius:10px}
#rl-login button{margin-top:18px;width:100%;padding:13px;font-size:16px;font-weight:700;border:0;border-radius:10px;background:#111;color:#fff}
#rl-login .erro{margin-top:12px;color:#8a0018;background:#fde8eb;border-radius:8px;padding:10px;display:none}#rl-login a{color:#555;font-size:14px}
#rl-ol2-jan{position:fixed;inset:0;z-index:10001;background:rgba(0,0,0,.45);display:flex;align-items:flex-end;justify-content:center;font:15px/1.45 Inter,system-ui,sans-serif}
@media(min-width:700px){#rl-ol2-jan{align-items:center}}
.rl-ol2-cx{background:#fff;width:min(560px,100vw);max-height:88vh;overflow:auto;border-radius:16px 16px 0 0;padding:16px 18px 22px;box-sizing:border-box}
@media(min-width:700px){.rl-ol2-cx{border-radius:16px}}
.rl-ol2-top{display:flex;justify-content:space-between;align-items:center;font-size:18px;margin-bottom:6px}
.rl-ol2-cx p{margin:8px 0;color:#333}.rl-ol2-er{color:#8a0018!important}
.rl-ol2-res{display:flex;gap:8px;margin:10px 0}.rl-ol2-res span{flex:1;background:#f4f4f2;border-radius:10px;padding:8px;text-align:center;font-size:13px}.rl-ol2-res b{display:block;font-size:20px}
.rl-ol2-cx details{margin:10px 0}.rl-ol2-cx summary{font-weight:600;cursor:pointer;padding:6px 0}
.rl-ol2-cx ul{list-style:none;margin:0;padding:0;max-height:40vh;overflow:auto}.rl-ol2-cx li{display:flex;justify-content:space-between;gap:10px;padding:7px 0;border-bottom:1px solid #eee;font-size:14px}.rl-ol2-cx small{color:#777}
.rl-ol2-cx button{display:block;width:100%;margin-top:10px;padding:12px;font:600 15px Inter,system-ui,sans-serif;border:1px solid #ccc;background:#fff;border-radius:10px}
.rl-ol2-cx .rl-ol2-pri{background:#111;color:#fff;border-color:#111}.rl-ol2-cx button:disabled{opacity:.6}
.rl-ol2-cx .rl-ol2-top button{width:auto;margin:0;border:0;background:none;font-size:20px;padding:4px 8px}
.rl-ol2-nota{margin-top:14px!important;padding-top:10px;border-top:1px solid #eee;font-size:13px;color:#555!important}
.rl-ol2-auto{display:flex;gap:8px;align-items:center;margin-top:12px;font-size:14px}
/* publicar (24/12): faixa só quando há o que publicar ou algo a caminho da loja, resumo antes de publicar e envio até chegar ao ar */
body.haspub .ljver{display:none!important}/* com a faixa, o Ver fica nela */
.pub #pubTxt i{flex:none;width:22px;height:22px;border-radius:50%;display:grid;place-items:center;font:700 13px/1 Inter,sans-serif;background:#22c55e;color:#fff}
.pub #pubTxt i.pd{background:#f59e0b}.pub #pubTxt i.ev{background:none;border:3px solid #ffffff40;border-top-color:#fff;box-sizing:border-box;animation:rlgira .9s linear infinite}
@keyframes rlgira{to{transform:rotate(1turn)}}@media(prefers-reduced-motion:reduce){.pub #pubTxt i.ev{animation-duration:4s}}
.pub #pubTxt>span{min-width:0}.pub #pubTxt small{overflow:hidden;display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical}
/* 30/12: Descartar à vista na faixa; no celular o "!" sai para caber texto e três botões */
.pub #pubDis{background:none;box-shadow:none;color:#ffb4b4;padding-left:6px;padding-right:6px}.pub .btn{flex:none;white-space:nowrap}.pub #pubTxt{min-width:0}
@media(max-width:480px){.pub>div{gap:6px;padding-left:12px}.pub #pubTxt i.pd{display:none}.pub #pubTxt small{-webkit-line-clamp:1}}
.pub #pubGo:not([disabled]){background:linear-gradient(180deg,#3b82f6,#1d4ed8);color:#fff}
.rl-some{background:#fdecee;border:1px solid #f3b6bf;border-radius:12px;padding:12px 14px;margin:0 0 14px;color:#7a0016}.rl-some b{display:block;font-size:15px;margin-bottom:4px}.rl-some ul{margin:0;padding-left:18px}.rl-some li{margin:3px 0}
.rl-mud{border-top:1px solid #e6e6e6;padding:11px 0}.rl-mud:first-of-type{border-top:0}.rl-mud h3{margin:0 0 6px;font-size:14px}
.rl-mud p{margin:5px 0;font-size:14px;line-height:1.4;overflow-wrap:anywhere}.rl-mud p small{display:block;color:#6b6b72;font-size:12px}.rl-mud del{color:#8a8a90}.rl-mud ins{text-decoration:none;font-weight:600}
.rl-fora{background:#fff7e0;border-radius:12px;padding:10px 14px;margin-top:12px;font-size:13px;color:#5b4300}`;
  document.head.appendChild(css);

  // Sem zoom nenhum, como aplicativo (pedido do Fernando, só no painel): o Safari do iPhone ignora user-scalable=no,
  // então os gestos de pinça são barrados aqui; o toque duplo já é barrado por touch-action no CSS.
  const semZoom = document.createElement("style");
  semZoom.textContent = "html,body,#rol{touch-action:pan-x pan-y}";
  document.head.appendChild(semZoom);
  for (const g of ["gesturestart", "gesturechange", "gestureend"]) document.addEventListener(g, (e) => e.preventDefault(), { passive: false });
  document.addEventListener("touchmove", (e) => { if (e.touches.length > 1 || (e.scale && e.scale !== 1)) e.preventDefault(); }, { passive: false });

  function telaLogin(msg) {
    const d = document.createElement("div"); d.id = "rl-login";
    d.innerHTML = `<form><h1>Entrar no painel</h1><p>Use o e-mail e a senha que você criou.</p>
<label for="rl-e">E-mail</label><input id="rl-e" type="email" autocomplete="username" required>
<label for="rl-s">Senha</label><input id="rl-s" type="password" autocomplete="current-password" required>
<button>Entrar</button><div class="erro" role="alert"></div><p style="margin:16px 0 0"><a href="/instalar#esqueci">Esqueci minha senha</a></p></form>`;
    document.body.appendChild(d);
    { // olhinho: mostrar/esconder a senha (começa escondida)
      const i = d.querySelector("#rl-s"), w = document.createElement("div"); w.style.cssText = "position:relative"; i.before(w); w.append(i); i.style.paddingRight = "48px";
      const b = document.createElement("button"); b.type = "button"; b.id = "rl-olho"; b.setAttribute("aria-label", "Mostrar senha"); b.textContent = "👁";
      b.style.cssText = "position:absolute;right:4px;top:50%;transform:translateY(-50%);width:42px;height:38px;border:0;background:none;font-size:18px;cursor:pointer;padding:0;margin:0;opacity:.6;color:#111";
      b.onclick = () => { const m = i.type === "password"; i.type = m ? "text" : "password"; b.style.opacity = m ? "1" : ".6"; b.setAttribute("aria-label", m ? "Esconder senha" : "Mostrar senha"); };
      w.append(b);
    }
    const er = d.querySelector(".erro"); if (msg) { er.textContent = msg; er.style.display = "block"; }
    d.querySelector("form").onsubmit = async (e) => {
      e.preventDefault(); er.style.display = "none"; const bt = d.querySelector("form > button"); bt.disabled = true; bt.textContent = "Entrando...";
      try { await API("/api/admin/entrar", { method: "POST", body: JSON.stringify({ email: d.querySelector("#rl-e").value, senha: d.querySelector("#rl-s").value }) }); location.reload(); }
      catch (x) { er.textContent = x.message; er.style.display = "block"; bt.disabled = false; bt.textContent = "Entrar"; }
    };
  }

  function faixa(eu, vazio) {
    const f = document.createElement("div"); f.id = "rl-faixa";
    // faixa fina (Fernando, 22/12: painel mais organizado): na barra só o Atualizar; o resto fica no Mais
    f.innerHTML = `<span class="st"><i></i>Ligado à loja</span><span style="flex:1"></span><button id="rl-atualizar">↻ Atualizar</button><button id="rl-mais" aria-expanded="false">⋯ Mais</button>
<div class="mn" hidden>${vazio ? '<button id="rl-imp">Importar catálogo da loja</button>' : ""}<button id="rl-sair">Sair</button><p><b>Dados de verdade.</b> O que você muda na aparência da loja, nos cupons e nas promoções só vai para o site quando toca em Publicar.</p></div>`;
    f.querySelector("#rl-atualizar").onclick = () => atualizarPainel();
    { const mn = f.querySelector(".mn"), mais = f.querySelector("#rl-mais"), abrir = (v) => { mn.hidden = !v; mais.setAttribute("aria-expanded", v); };
      mais.onclick = () => abrir(mn.hidden);
      document.addEventListener("click", (e) => { if (!mn.hidden && !mais.contains(e.target) && !mn.contains(e.target)) abrir(false); }, true);
      mn.addEventListener("click", (e) => { if (e.target.closest("button")) abrir(false); }); }
    document.getElementById("rol").prepend(f);
    new ResizeObserver(() => document.documentElement.style.setProperty("--fx", f.offsetHeight + "px")).observe(f);
    // A última publicação não chegou à loja (trava ou GitHub): avisa em vermelho até resolver
    { const alerta = (i) => {
        let a = f.querySelector("#rl-site-alerta");
        if (!i?.site?.atrasadoDesde) { a?.remove(); return; }
        if (!a) { a = document.createElement("span"); a.id = "rl-site-alerta"; a.setAttribute("role", "alert"); a.style.cssText = "background:#8a0018;color:#fff;border-radius:8px;padding:3px 8px;font-weight:600"; f.querySelector("#rl-atualizar").before(a); }
        a.textContent = `A última publicação não foi ao ar (desde ${hora(i.site.atrasadoDesde)}). A loja segue na versão anterior. Avise no chat.`;
      }, ver = () => API("/api/admin/integracoes").then(alerta).catch(() => {});
      ver(); setInterval(ver, 120_000); }
    // Loja de teste (24/12, Fernando): atalho só para o dono (o servidor só manda o endereço a ele), com o que está em teste agora
    API("/api/admin/integracoes").then((i) => {
      if (!/^https?:\/\//.test(i?.teste || "")) return;
      const b = document.createElement("button"), sm = document.createElement("small"); b.id = "rl-lojateste"; b.textContent = "Abrir loja de teste"; sm.style.cssText = "display:block;margin-top:3px;font-weight:450;color:#6b6b72"; b.append(sm);
      sm.textContent = "Nada do que fizer lá chega à loja";
      f.querySelector("#rl-sair").before(b); b.onclick = () => window.open(i.teste + "/teste/", "_blank", "noopener");
      const ver = () => fetch(i.teste + "/teste/agora.json", { cache: "no-store" }).then((r) => r.json()).then((v) => { const t = String(v.titulo || "").replace(/\s*\[teste\]\s*/gi, " ").trim(); if (t) sm.textContent = "Em teste agora: " + t.slice(0, 120); }).catch(() => {});
      ver(); f.querySelector("#rl-mais").addEventListener("click", ver);
    }).catch(() => {});
    // Olist: botão para conectar (aparece quando as chaves do aplicativo já estão no servidor e ainda não conectou)
    API("/api/admin/integracoes").then((i) => {
      if (!i?.olist?.app || i.olist.conectado) return;
      const b = document.createElement("button"); b.id = "rl-olist"; b.textContent = "Conectar Olist";
      f.querySelector("#rl-sair").before(b);
      b.onclick = async () => { b.disabled = true; b.textContent = "Abrindo o Olist..."; try { location.href = (await API("/api/admin/olist/conectar")).url; } catch (x) { alert(x.message); b.disabled = false; b.textContent = "Conectar Olist"; } };
    }).catch(() => {});
    { const bt = document.createElement("button"); bt.id = "rl-teste"; bt.textContent = "Pedido de teste"; f.querySelector("#rl-sair").before(bt); bt.onclick = () => testeAbrir(); }
    // Estoque do Olist pelo token (API v2): botão abre a conferência
    API("/api/admin/olist2").then((o) => {
      // "Vender no balcão" (28/12): com o Olist ligado, abre o PDV dele. A venda e a baixa do estoque ficam só lá.
      // Fica guardado no aparelho para já aparecer na próxima abertura, sem esperar a internet nem empurrar a tela.
      const link = o?.token ? PDV_OLIST : "";
      try { link ? localStorage.setItem("rl-pdv", "1") : localStorage.removeItem("rl-pdv"); } catch { /* sem guardar */ }
      if ((S.pdvLink || "") !== link) {
        S.pdvLink = link;
        // janela aberta ou campo em uso: espera terminar para redesenhar
        const mostrar = () => (document.querySelector("#layer .sheet") || /^(INPUT|TEXTAREA|SELECT)$/.test(document.activeElement?.tagName || "") ? setTimeout(mostrar, 400) : window.__painel.render());
        mostrar();
      }
      if (!o?.token) return;
      const b = document.createElement("button"); b.id = "rl-ol2"; b.textContent = "Estoque do Olist";
      f.querySelector("#rl-sair").before(b);
      b.onclick = () => olist2Abrir();
      // alerta: Olist sem responder ou leitura velha (mais de 10 min) — fica vermelho na faixa
      const alerta = (x) => {
        // item que a loja vende e que não vem mais do Olist: o saldo dele parou no tempo. Só avisa; quem decide é o lojista
        let su = f.querySelector("#rl-ol2-sumiu"); const ns = (x.sumidos || []).length;
        if (!ns) su?.remove();
        else {
          if (!su) { su = document.createElement("button"); su.id = "rl-ol2-sumiu"; su.style.cssText = "background:#ffd34d;color:#17171a;border:0;border-radius:8px;padding:3px 8px;font-weight:600"; su.onclick = () => olist2Abrir(); f.querySelector("#rl-atualizar").before(su); }
          su.textContent = ns === 1 ? "1 item sumiu do Olist" : `${ns} itens sumiram do Olist`;
        }
        const velho = x.lidoEm && Date.now() - Date.parse(x.lidoEm) > 10 * 60_000;
        let a = f.querySelector("#rl-ol2-alerta");
        if (!x.erro && !velho) { a?.remove(); b.style.borderColor = ""; return; }
        if (!a) { a = document.createElement("span"); a.id = "rl-ol2-alerta"; a.style.cssText = "background:#8a0018;color:#fff;border-radius:8px;padding:3px 8px;font-weight:600"; f.querySelector("#rl-atualizar").before(a); }
        a.textContent = `Olist sem atualizar desde ${hora(x.lidoEm)}${x.erro ? ": " + x.erro : ""}`;
        b.style.borderColor = "#e01837";
      };
      alerta(o);
      setInterval(() => API("/api/admin/olist2").then(alerta).catch(() => {}), 120_000);
      // entrada pelo leitor: com o Olist mandando no estoque, cada leitura seria recusada; avisa antes de ler tudo
      if (o.donoEstoque === "plataforma" && o.auto) API("/api/admin/olist2/escrita").then((w) => { S.entradaBloq = w.modo === "ligado" ? "" : "O estoque vem do Olist e o painel ainda não envia entradas para lá. O que você lançar no Olist aparece aqui e na loja em poucos minutos."; }).catch(() => {});
      if (o.donoEstoque === "plataforma" && o.auto) f.querySelector(".mn p b").nextSibling.textContent = " Início, Produtos, Pedidos, Financeiro, Clientes, Parceiros, Clube, Relatórios e Estoque (vem do Olist na hora; ajuste no Olist). As outras telas ainda usam dados de exemplo e não salvam.";
    }).catch(() => {});
    const q = new URLSearchParams(location.search);
    if (q.get("olist")) {
      setTimeout(() => q.get("olist") === "ok" ? toast("Olist conectado.") : q.get("olist") === "teste" ? toast("Olist autorizado (em teste, só leitura). A loja continua como está.") : alert("O Olist não conectou: " + (q.get("m") || "tente de novo.")), 300);
      history.replaceState(null, "", location.pathname);
    }
    f.querySelector("#rl-sair").onclick = async () => { localStorage.removeItem("rl-rascunho-parceiro"); limparRascunho(); try { await gravarCrm().catch(() => {}); await window.__avisosSair?.(); await API("/api/admin/sair", { method: "POST" }); } finally { location.reload(); } };
    if (vazio) f.querySelector("#rl-imp").onclick = async (e) => {
      const b = e.target; b.disabled = true; b.textContent = "Importando...";
      try { const r = await API("/api/admin/importar", { method: "POST" }); toast(`${r.produtos} produtos importados da loja.`); await carregar(); b.remove(); }
      catch (x) { alert(x.message); b.textContent = "Importar catálogo da loja"; b.disabled = false; }
    };
  }

  // ---------- Atualizar o painel (22/12): no app da Tela de Início do iPhone não há botão de recarregar ----------
  // Botão "↻ Atualizar" na faixa, puxar a tela para baixo no topo, e versão nova baixada sozinha ao abrir o app.
  // Só recarrega sozinho se ninguém mexeu na tela desde que ela abriu; depois disso, mostra o botão "Nova versão" (24/12: olhava se o botão
  // Publicar existia, e ele existe sempre: nunca recarregava, e o Atualizar perguntava mesmo sem nada a perder).
  let mexeu = false;
  for (const ev of ["pointerdown", "keydown", "input"]) addEventListener(ev, () => { mexeu = true; }, { capture: true, passive: true });
  const VERSAO = document.querySelector('meta[name="painel-versao"]')?.content || "";
  function temAlteracao() {
    if ([...document.querySelectorAll("#rl-login input")].some((i) => i.value)) return true;
    return (S.pend.length > 0 && !guardarRascunho()) || !!document.querySelector("#layer [role=dialog], #rl-ol2-jan") || Object.keys(pend).length > 0 || publicando
      || crmPendente() || !!S.nf?.cur || Object.keys(S.share?.sel || {}).length > 0; // nota aberta na entrada e lista montada em Compartilhar também se perdem
  }
  function atualizarPainel() {
    if (temAlteracao() && !confirm("Tem uma janela aberta ou mudança não publicada. Atualizar mesmo assim? O que não foi publicado se perde.")) return;
    location.reload();
  }
  async function conferirVersao() {
    try {
      const r = await fetch("/painel/versao.json?t=" + Date.now(), { cache: "no-store" });
      const v = (await r.json()).v;
      if (!VERSAO || !v || v === VERSAO) return;
      const tentou = sessionStorage.getItem("painel-versao-tentou");
      if (!mexeu && !temAlteracao() && tentou !== v) { sessionStorage.setItem("painel-versao-tentou", v); location.reload(); return; }
      if (!document.getElementById("rl-nova")) {
        const a = document.createElement("button"); a.id = "rl-nova"; a.textContent = "Nova versão do painel: toque para atualizar";
        a.style.cssText = "background:#e01837!important;border-color:#e01837!important;color:#fff";
        a.onclick = () => atualizarPainel();
        document.getElementById("rl-faixa")?.prepend(a);
      }
    } catch {}
  }
  document.addEventListener("visibilitychange", () => { if (document.visibilityState === "visible") conferirVersao(); });
  setInterval(conferirVersao, 5 * 60_000);
  setTimeout(conferirVersao, 3000);
  // puxar para baixo no topo da tela (só sem janela aberta e com a página no topo)
  (() => {
    let y0 = null, dica = null;
    const noTopo = (el) => { for (let e = el; e && e !== document.body; e = e.parentElement) if (e.scrollTop > 0) return false; return (window.scrollY || document.documentElement.scrollTop) <= 0; };
    document.addEventListener("touchstart", (e) => { y0 = e.touches.length === 1 && !document.querySelector("#layer [role=dialog]") && !document.getElementById("rl-ol2-jan") && noTopo(e.target) ? e.touches[0].clientY : null; }, { passive: true });
    document.addEventListener("touchmove", (e) => {
      if (y0 == null) return;
      const d = e.touches[0].clientY - y0;
      if (d > 30 && !dica) { dica = document.createElement("div"); dica.id = "rl-puxar"; dica.style.cssText = "position:fixed;top:8px;left:50%;transform:translateX(-50%);z-index:10002;background:#111;color:#fff;font:600 13px Inter,system-ui,sans-serif;padding:8px 14px;border-radius:20px;box-shadow:0 4px 14px rgba(0,0,0,.25)"; document.body.append(dica); }
      if (dica) dica.textContent = d > 110 ? "Solte para atualizar" : "Puxe para atualizar";
      if (dica) dica.dataset.ok = d > 110 ? "1" : "";
    }, { passive: true });
    document.addEventListener("touchend", () => { const ok = dica?.dataset.ok === "1"; dica?.remove(); dica = null; y0 = null; if (ok) atualizarPainel(); }, { passive: true });
  })();

  // ---------- Pedido de teste (22/12): testar o ambiente sem contar como venda ----------
  function testeAbrir() {
    let d = document.getElementById("rl-ol2-jan"); d?.remove();
    d = document.createElement("div"); d.id = "rl-ol2-jan";
    const L = (S.pedidos || []).filter((p) => p.real && p.teste);
    d.innerHTML = `<div class="rl-ol2-cx" role="dialog" aria-label="Pedido de teste"><div class="rl-ol2-top"><b>Pedido de teste</b><button id="rl-ol2-x" aria-label="Fechar">✕</button></div>
<p>Pedido de teste aparece em Pedidos com "TESTE", fica fora das vendas, dos relatórios e dos clientes, não mexe no estoque e não vai ao Olist. Depois é só apagar.</p>
<button id="rl-t-novo" class="rl-ol2-pri">Criar pedido de teste agora</button>
<p id="rl-t-asaas" class="rl-ol2-nota" style="border:0;padding:0;margin:4px 0!important">Asaas: conferindo...</p>
<p>Testar o pagamento online (Asaas em modo de teste, cartão e Pix de mentira; os clientes não veem):</p>
<div style="display:flex;gap:8px"><button data-tasaas="pix" style="margin:0">Pix de teste</button><button data-tasaas="cartao" style="margin:0">Cartão de teste</button></div>
<p>Fez uma compra de teste pela loja? Marque o pedido como teste:</p>
<div style="display:flex;gap:8px"><input id="rl-t-num" inputmode="numeric" placeholder="nº do pedido no painel" style="flex:1;padding:10px;font-size:15px;border:1px solid #ccc;border-radius:10px"><button id="rl-t-marca" style="width:auto;margin:0">Marcar</button></div>
${L.length ? `<details open><summary>Pedidos de teste (${L.length})</summary><ul>${L.map((p) => `<li><span>nº ${p.n} · ${esc(p.quando)}</span><a href="#" data-tdel="${p.n}">apagar</a></li>`).join("")}</ul></details>` : ""}</div>`;
    document.body.append(d);
    d.querySelector("#rl-ol2-x").onclick = () => d.remove();
    d.onclick = (e) => { if (e.target === d) d.remove(); };
    const pronto = async (msg) => { toast(msg); await carregarPedidos(); testeAbrir(); };
    d.querySelector("#rl-t-novo").onclick = async (e) => { e.target.disabled = true; try { const r = await API("/api/admin/pedidos/teste", { method: "POST" }); await pronto(`Pedido de teste nº ${r.numero} criado. Veja em Pedidos.`); } catch (x) { alert(x.message); e.target.disabled = false; } };
    API("/api/admin/integracoes").then((i) => {
      const a = i?.asaas || {}, el = d.querySelector("#rl-t-asaas"); if (!el) return;
      el.innerHTML = `<b>Asaas:</b> ${a.ambiente === "producao" ? "modo real" : "modo de teste (sandbox)"} · chave ${a.chave ? "salva" : "não salva"} · aviso de pagamento ${a.webhook ? "configurado" : "não configurado"} · pagamento online para clientes <b>${a.ligado ? "LIGADO" : "desligado"}</b>`;
    }).catch(() => {});
    d.querySelectorAll("[data-tasaas]").forEach((bt) => bt.onclick = async () => {
      bt.disabled = true;
      // abre a aba já no toque (o iPhone bloqueia abrir depois da espera) e depois leva ao pagamento de teste
      const aba = window.open("", "_blank");
      try { const r = await API("/api/admin/asaas/teste", { method: "POST", body: JSON.stringify({ forma: bt.dataset.tasaas }) }); if (aba) aba.location.href = r.link; else location.href = r.link; await pronto(`Pedido de teste nº ${r.numero}: pague no Asaas de teste e veja virar "pago" aqui.`); }
      catch (x) { aba?.close(); alert(x.message); bt.disabled = false; }
    });
    d.querySelector("#rl-t-marca").onclick = async () => {
      const n = +d.querySelector("#rl-t-num").value, id = pedReal[n];
      if (!id) return alert("Não achei esse número em Pedidos.");
      if (!confirm(`Marcar o pedido nº ${n} como teste? Ele sai das vendas, relatórios e clientes.`)) return;
      try { await API(`/api/admin/pedidos/${id}/teste`, { method: "POST", body: JSON.stringify({ teste: true }) }); await pronto(`Pedido nº ${n} marcado como teste.`); } catch (x) { alert(x.message); }
    };
    d.querySelectorAll("[data-tdel]").forEach((a) => a.onclick = async (e) => {
      e.preventDefault(); const n = +a.dataset.tdel;
      if (!confirm(`Apagar o pedido de teste nº ${n}? Não dá para desfazer.`)) return;
      const apagar = (q = "") => API(`/api/admin/pedidos/${pedReal[n]}${q}`, { method: "DELETE" });
      try { await apagar(); await pronto(`Pedido de teste nº ${n} apagado.`); }
      catch (x) {
        // pago de verdade (teste real do Pix ou do cartão): pergunta se o valor já foi devolvido
        if (x.campo !== "estorno" && !/estorno/.test(x.message || "")) return alert(x.message);
        if (!confirm(`O pedido nº ${n} foi pago de verdade. Você já fez o estorno no app da empresa de pagamento? Se sim, toque em OK para apagar.`)) return;
        try { await apagar("?estornado=1"); await pronto(`Pedido de teste nº ${n} apagado.`); } catch (y) { alert(y.message); }
      }
    });
  }

  // ---------- Estoque do Olist (API v2, 22/12): ler, conferir o que muda, aplicar com confirmação ----------
  const hora = (iso) => iso ? new Date(iso).toLocaleString("pt-BR", { day: "2-digit", month: "2-digit", hour: "2-digit", minute: "2-digit" }) : "nunca";
  let ol2Lendo = false;
  async function olist2Abrir() {
    let d = document.getElementById("rl-ol2-jan");
    if (!d) {
      d = document.createElement("div"); d.id = "rl-ol2-jan";
      d.innerHTML = `<div class="rl-ol2-cx" role="dialog" aria-label="Estoque do Olist"><div class="rl-ol2-top"><b>Estoque do Olist</b><button id="rl-ol2-x" aria-label="Fechar">✕</button></div><div id="rl-ol2-c">Carregando...</div></div>`;
      document.body.append(d);
      d.querySelector("#rl-ol2-x").onclick = () => d.remove();
      d.onclick = (e) => { if (e.target === d) d.remove(); };
    }
    const c = d.querySelector("#rl-ol2-c");
    // clientes e compras do Olist (CRM): só mostra o andamento; entram sozinhos em Clientes
    API("/api/admin/olist2/clientes").then((k) => {
      let el = d.querySelector("#rl-ol2-cli"); if (!el) { el = document.createElement("p"); el.id = "rl-ol2-cli"; el.className = "rl-ol2-nota"; d.querySelector(".rl-ol2-cx").append(el); }
      el.innerHTML = k.fase === "pronto"
        ? `<b>Clientes e compras do Olist:</b> ${k.contatos} clientes e ${k.pedidos} pedidos, já em Clientes. Atualiza sozinho.`
        : `<b>Clientes e compras do Olist:</b> lendo (${k.contatos} clientes, ${k.comItens} de ${k.pedidos} pedidos com itens, ${k.fichas} fichas). Continua sozinho; aparecem em Clientes ao recarregar.${k.erro ? ` <span class="rl-ol2-er">Erro: ${esc(k.erro)}</span>` : ""}`;
    }).catch(() => {});
    try {
      const o = await API("/api/admin/olist2");
      if (o.fase !== "pronto") {
        const pct = o.vendem ? Math.round((o.comSaldo / o.vendem) * 100) : 0;
        const etapa = { lista: "Lendo a lista de produtos", detalhe: "Lendo as variações de cada produto", saldo: `Lendo o saldo de cada item (${o.comSaldo} de ${o.vendem}, ${pct}%)` }[o.fase] || o.fase;
        c.innerHTML = `<p>O painel lê o Olist aos poucos, porque o Olist limita as consultas por minuto. Nada muda na loja nesta etapa.</p>
<p><b>${esc(etapa)}</b>. ${o.itens} itens do Olist lidos até agora.</p>${o.erro ? `<p class="rl-ol2-er">Último erro: ${esc(o.erro)}</p>` : ""}
<p>Continua sozinho a cada minuto. Com esta janela aberta vai mais rápido.</p><button id="rl-ol2-ler" class="rl-ol2-pri">${ol2Lendo ? "Lendo..." : "Ler agora"}</button>`;
        const bl = c.querySelector("#rl-ol2-ler");
        bl.disabled = ol2Lendo;
        bl.onclick = async () => {
          ol2Lendo = true; bl.disabled = true; bl.textContent = "Lendo...";
          try {
            for (let i = 0; i < 60 && document.getElementById("rl-ol2-jan"); i++) {
              const r = await API("/api/admin/olist2/ler", { method: "POST" });
              if (r.pronto) break;
              await olist2Abrir();
              await new Promise((ok) => setTimeout(ok, r.espera ? 20000 : 1500));
            }
          } catch (x) { alert(x.message); }
          finally { ol2Lendo = false; if (document.getElementById("rl-ol2-jan")) olist2Abrir(); }
        };
        return;
      }
      const k = await API("/api/admin/olist2/conferir");
      const linha = (m) => `<li><span>${esc(m.nome)}${m.rotulo ? ` · <i>${esc(m.rotulo)}</i>` : ""}${m.noSite ? "" : ' <small>(fora do site)</small>'}</span><b>${m.antes ?? "–"} → ${m.depois}</b></li>`;
      const sem = (m) => `<li><span>${esc(m.nome)}${m.rotulo ? ` · <i>${esc(m.rotulo)}</i>` : ""} <small>${esc(m.sku)}</small></span><small>${esc(m.motivo)}</small></li>`;
      const dono = o.donoEstoque === "plataforma";
      c.innerHTML = `<p>Lido do Olist: <b>${hora(k.lidoEm)}</b>. ${dono ? (o.auto ? "A loja segue o Olist sozinha: na hora, pelo aviso do Olist, e a cada minuto de reserva." : "Seguir sozinho está desligado.") : "A loja ainda usa o estoque do outro projeto."}</p>
${o.sumidos?.length ? `<details open class="rl-ol2-sum"><summary>Sumiram do Olist (${o.sumidos.length}) e continuam à venda</summary><p>O Olist parou de mandar o saldo destes itens. A loja segue com o último número lido e nada foi zerado. Veja no Olist se o item foi apagado, desativado ou recriado com outro código. Se não vende mais, esconda em Produtos.</p><ul>${o.sumidos.map((m) => `<li><span>${esc(m.nome)}${m.rotulo ? ` · <i>${esc(m.rotulo)}</i>` : ""} <small>${esc(m.sku)}</small></span><b>${m.estoque} un.</b></li>`).join("")}</ul></details>` : ""}
<div class="rl-ol2-res"><span><b>${k.mudancas.length}</b> mudam</span><span><b>${k.iguais}</b> iguais</span><span><b>${k.semPar.length}</b> sem par no Olist</span></div>
${k.mudancas.length ? `<details open><summary>O que muda na loja</summary><ul>${k.mudancas.map(linha).join("")}</ul></details>` : "<p>Nada a mudar: o painel está igual ao Olist.</p>"}
${k.separados.length || k.fora.length ? `<details class="rl-ol2-sep"><summary>Fora do Aplicar (${k.separados.length}): ${esc(k.fora.join(", "))}</summary><p>Estas categorias ficam como a loja mostra hoje até você incluir.</p><ul>${k.separados.map(linha).join("")}</ul>${k.fora.map((f) => `<button data-ol2inc="${esc(f)}">Incluir ${esc(f)} no Aplicar</button>`).join("")}</details>` : ""}
${(() => { const cats = [...new Set(k.mudancas.map((m) => m.categoria).filter(Boolean))].sort(); return cats.length ? `<p class="rl-ol2-nota" style="border:0;margin:6px 0!important;padding:0">Separar uma categoria: <select id="rl-ol2-cat">${cats.map((x) => `<option>${esc(x)}</option>`).join("")}</select> <a href="#" id="rl-ol2-sepgo">separar</a></p>` : ""; })()}
${k.semPar.length ? `<details><summary>Sem par no Olist (${k.semPar.length}): ficam como estão</summary><ul>${k.semPar.map(sem).join("")}</ul></details>` : ""}
${k.mudancas.length || !dono ? `<button id="rl-ol2-ap" class="rl-ol2-pri">${dono ? "Aplicar estas mudanças" : "Aplicar e a loja passar a seguir o Olist"}</button>` : ""}
${dono ? `<label class="rl-ol2-auto"><input type="checkbox" id="rl-ol2-auto" ${o.auto ? "checked" : ""}> Seguir o Olist sozinho (confere a cada minuto)</label>` : ""}
${dono ? `<details id="rl-ol2-rt"><summary>Aviso na hora do Olist ${o.avisoEm ? `(último aviso: ${hora(o.avisoEm)})` : "(opcional, depende do plano do Olist)"}</summary>
<p>Hoje o painel confere o Olist a cada minuto, e a loja acompanha. Isso já funciona sozinho, sem fazer nada.</p>
<p>Se um dia o plano do Olist tiver a extensão <b>Webhooks</b> (planos Evoluir e Potencializar), dá para o Olist avisar na hora: em <b>Configurações &gt; Integrações &gt; Webhooks &gt; Novo webhook</b>, tipo <b>Atualização de estoque</b>, cole o endereço abaixo. Não mande este endereço para ninguém.</p>
<button id="rl-ol2-url">Copiar endereço do aviso</button></details>` : ""}
${dono ? `<details id="rl-ol2-env"><summary>Ajuste no painel vai para o Olist: <span id="rl-ol2-envm">...</span></summary><div id="rl-ol2-envc"></div></details>` : ""}
<button id="rl-ol2-ler">Ler de novo agora</button>`;
      const envc = c.querySelector("#rl-ol2-envc");
      if (envc) API("/api/admin/olist2/escrita").then((w) => {
        const nome = { desligado: "desligado", teste: "em teste", ligado: "ligado" }[w.modo] || w.modo;
        c.querySelector("#rl-ol2-envm").textContent = nome;
        envc.innerHTML = w.modo === "ligado" ? `<p>O + e o − do estoque no painel mudam a loja e lançam entrada ou saída no Olist na hora. Se o Olist não responder, tenta de novo no minuto seguinte sem lançar duas vezes.</p>`
          : w.modo === "teste" ? `<p>Só os códigos abaixo vão para o Olist (um por linha, o código do produto ou do sabor no Olist). Os outros continuam: ajuste no Olist, ou "Só no site".</p><textarea id="rl-ol2-envt" rows="3" style="width:100%;box-sizing:border-box;font:14px monospace;padding:8px;border:1px solid #ccc;border-radius:8px">${esc(w.teste.join("\n"))}</textarea><button id="rl-ol2-envs">Salvar códigos do teste</button>`
          : `<p>Por enquanto o + e o − do estoque no painel não vão para o Olist: o painel pede para ajustar no Olist (a loja acompanha em até 1 minuto) ou marcar "Só no site". O envio entra primeiro em teste com 1 produto que você confere no Olist, e só depois para todos.</p>`;
        const sv = envc.querySelector("#rl-ol2-envs");
        if (sv) sv.onclick = async () => { try { await API("/api/admin/olist2/escrita", { method: "POST", body: JSON.stringify({ codigos: envc.querySelector("#rl-ol2-envt").value.split(/[\s,;]+/) }) }); toast("Códigos do teste salvos."); } catch (x) { alert(x.message); } };
      }).catch(() => {});
      c.querySelector("#rl-ol2-ler").onclick = async (e) => { e.target.disabled = true; try { await API("/api/admin/olist2/ler", { method: "POST" }); } catch (x) { alert(x.message); } olist2Abrir(); };
      const bu = c.querySelector("#rl-ol2-url");
      if (bu) bu.onclick = async () => {
        let url;
        try { url = (await API("/api/admin/olist2/aviso")).url; } catch (x) { return alert(x.message); }
        // iPhone pode recusar copiar depois da espera: mostra o endereço num campo para tocar e copiar
        const cx = document.createElement("input"); cx.readOnly = true; cx.value = url; cx.id = "rl-ol2-urlv";
        cx.style.cssText = "width:100%;box-sizing:border-box;margin-top:8px;padding:10px;font-size:14px;border:1px solid #ccc;border-radius:8px";
        c.querySelector("#rl-ol2-urlv")?.remove(); bu.after(cx); cx.onclick = () => cx.select();
        try { await navigator.clipboard.writeText(url); toast("Endereço copiado. Cole no Olist."); } catch { cx.select(); toast("Toque no endereço e copie."); }
      };
      const salvarFora = async (l) => { try { await API("/api/admin/olist2/fora", { method: "POST", body: JSON.stringify({ categorias: l }) }); } catch (x) { alert(x.message); } olist2Abrir(); };
      c.querySelectorAll("[data-ol2inc]").forEach((x) => x.onclick = () => salvarFora(k.fora.filter((f) => f !== x.dataset.ol2inc)));
      const sg = c.querySelector("#rl-ol2-sepgo");
      if (sg) sg.onclick = (e) => { e.preventDefault(); salvarFora([...new Set([...k.fora, c.querySelector("#rl-ol2-cat").value])]); };
      const au = c.querySelector("#rl-ol2-auto");
      if (au) au.onchange = async () => { try { await API("/api/admin/olist2/auto", { method: "POST", body: JSON.stringify({ ligado: au.checked }) }); toast(au.checked ? "A loja segue o Olist sozinha." : "Seguir sozinho desligado."); } catch (x) { alert(x.message); au.checked = !au.checked; } };
      const ap = c.querySelector("#rl-ol2-ap");
      if (ap) ap.onclick = async () => {
        const txt = dono
          ? `Aplicar ${k.mudancas.length} mudanças de estoque na loja agora?`
          : `Aplicar ${k.mudancas.length} mudanças e a loja passar a seguir o Olist?${k.separados.length ? `\n\nFicam de fora (como estão hoje): ${k.separados.length} itens de ${k.fora.join(", ")}.` : ""}\n\nA partir daqui o estoque da loja vem do Olist na hora (e a cada minuto, de reserva), pelo painel. Os ${k.semPar.length} itens sem par ficam como estão. O outro projeto pode parar de gravar o estoque no site.`;
        if (!confirm(txt)) return;
        ap.disabled = true; ap.textContent = "Aplicando...";
        try { const r = await API("/api/admin/olist2/aplicar", { method: "POST", body: JSON.stringify({ confirmo: true }) }); toast(`${r.aplicadas} itens atualizados do Olist.`); await carregar(); }
        catch (x) { alert(x.message); }
        olist2Abrir();
      };
    } catch (x) { c.textContent = x.message; }
  }

  // produto do servidor -> formato da prévia
  const real = {}; // sku -> { id, rotulos[] }
  let prodExtra = {}, fotoProdEx = "{}";
  // kits de Compartilhar (24/12): antes só existiam na tela e sumiam ao recarregar
  const mapaKits = () => Object.fromEntries((S.share?.kits || []).filter((k) => k.id).map((k) => [k.id, { nome: k.nome, cup: k.cup || "", itens: k.itens.map((i) => ({ sku: i.p.sku, sab: i.sab || "", q: i.q })) }]));
  S.share.kits = []; // o kit da prévia é exemplo
  // entrada por nota: as notas que já entraram (para não somar duas vezes) e o que você ligou a cada código do fornecedor
  const limpo = (o) => Object.fromEntries(Object.entries(o).filter(([k]) => k && k.length <= 80 && !/["\\]/.test(k)));
  const POR_ITEM = { kits: mapaKits, nfNotas: () => limpo(Object.fromEntries((S.nf?.nfs || []).map((n) => [n.chave, n]))), nfMapa: () => limpo(S.nf?.map || {}), recompra: () => { const { fila, ...o } = S.rec || {}; return limpo(o); } /* a fila de envio grava por conta própria (fila.js) */, pedConf: () => limpo(S.pedConf || {}), pedBip: () => limpo(S.pedBip || {}) };
  let fotoItens = null; // como estão no servidor; null = ainda não carregou, então não grava
  /** Produtos já conferidos em cada pedido: o que veio do servidor, mais o que foi tocado nesta tela e ainda não gravou.
   *  Pedido que já saiu da bancada perde a conferência (some do servidor na gravação seguinte). */
  function juntarConferidos(conf) {
    for (const k of ["pedConf", "pedBip"]) { // pedBip (02/01): quantas unidades de cada produto, e se foi bipe, SKU ou à mão
      const meu = fotoItens ? diferenca(fotoItens[k], POR_ITEM[k]()) : {}, la = conf[k] || {};
      if (fotoItens) fotoItens[k] = JSON.parse(JSON.stringify(la));
      S[k] = { ...la };
      for (const [n, v] of Object.entries(meu)) if (v) S[k][n] = v; else delete S[k][n];
      for (const p of S.pedidos || []) if (p.real && ![0, 1].includes(p.st)) delete S[k][p.n];
    }
  }
  let baseProd = {}; // como cada produto está no site (para publicar só o que mudou)
  function converter(p) {
    const k = "r" + p.id;
    if (IMG) p.img ? (IMG[k] = arteDe(p.img)) : delete IMG[k]; // sem foto: não deixa a que foi descartada
    real[p.sku] = { id: p.id, rotulos: p.variacoes.map((v) => v.rotulo) };
    const base = { k, id: p.id, sku: p.sku, cat: p.cat, sub: p.semCat ? "" : p.sub, ex: p.extras || [], marca: p.marca || "", n: p.nome, pr: p.preco, pp: p.preco_promo ?? 0, site: !!p.ativo, dest: p.destaque, desc: p.descricao, real: true };
    if (p.variacoes.length) { base.vh = p.variacoes.filter((v) => !v.ativo).map((v) => v.rotulo); base.v = p.variacoes.map((v) => [v.rotulo, v.estoque ?? 0]); base.ean = p.variacoes.map((v) => v.ean || ""); base.vsku = p.variacoes.map((v) => v.sku || ""); }
    else { base.st = p.estoque ?? 0; base.ean = p.ean || ""; }
    // custo do Olist (28/12). Sempre preenchido, nem que seja com null: vazio, a prévia punha um custo de exemplo
    base.custo = p.custo?.custo ?? null; base.cmed = p.custo?.medio ?? null;
    base.pl = !!p.precoAqui; base.prOl = p.precoOlist ?? null; base.cl = !!p.custo?.aqui; base.custoOl = p.custo?.olist ?? null; // preço e custo: seguem o Olist ou são daqui (28/12)
    if (base.v) base.vpr = p.variacoes.map((v) => v.preco ?? null);
    if (base.v) { base.vc = p.variacoes.map((v) => v.custo?.custo ?? null); const c = base.vc.filter((x) => x != null); if (c.length) { base.custo = Math.max(...c); base.cmed = null; } const o = p.variacoes.map((v) => v.custo?.olist).filter((x) => x != null); if (o.length) { base.custoOl = Math.max(...o); base.custoOlV = new Set(o).size > 1; base.custoOlF = p.variacoes.length - o.length; } }
    // fotos: a primeira é a capa (nos 7 produtos em que a página abria em outra foto, a capa vem para a frente na tela)
    base.fg = [...new Set([p.img, ...(p.fotos || []), ...p.variacoes.map((v) => v.img)].filter(Boolean))];
    base.fs = Object.fromEntries(p.variacoes.filter((v) => v.img).map((v) => [v.rotulo, v.img]));
    const ex = prodExtra[p.sku]; if (ex) { if (ex.f) base.f = ex.f; if (ex.chs) base.chs = ex.chs; if (ex.vt) base.vtM = ex.vt; } // ficha do produto (peso, medidas, vídeo...) gravada no painel
    if (base.v) { base.vtAuto = p.tipo || "Sabor"; base.vt = base.vtM || base.vtAuto; }
    return base;
  }
  // avisos da prévia que não valem mais nas partes reais
  function limparAvisos() {
    const b = document.querySelector("#bellN"); if (window.__sino) window.__sino(); else if (b) { b.textContent = ""; b.style.display = "none"; } // número do sino: avisos.js
    for (const el of document.querySelectorAll("#main p.tiny")) if (el.textContent.startsWith("Pedidos de exemplo")) el.remove();
  }
  new MutationObserver(() => limparAvisos()).observe(document.getElementById("main"), { childList: true, subtree: true });
  const lePrecos = (x) => { S.prCentral = x?.central || "olist"; S.prLido = x?.lidoEm ? new Date(x.lidoEm).toLocaleString("pt-BR", { timeZone: "America/Recife", day: "2-digit", month: "2-digit", hour: "2-digit", minute: "2-digit" }).replace(", ", " às ") : ""; };
  const releCustos = async (L) => { const it = (await API("/api/admin/produtos?completo=1")).itens; for (const p of L) { const n = it.find((x) => x.id === p.id); if (!n) continue; const c = converter(n); for (const k of ["custo", "cmed", "vc", "cl", "custoOl", "custoOlV", "custoOlF"]) p[k] = c[k]; } };
  S.salvarCusto = async (p, custo) => {
    await API(`/api/admin/produtos/${p.id}/custo`, { method: "PUT", body: JSON.stringify({ custo }) });
    await releCustos([p]);
  };
  /** Vários produtos voltam ao custo do Olist; o servidor deixa de fora quem não tem custo lá. */
  S.custosOlist = async (L) => {
    const r = await API("/api/admin/custos/olist", { method: "POST", body: JSON.stringify({ produtos: L.map((p) => ({ id: p.id, custoVisto: p.custo })) }) });
    await releCustos(S.produtos.filter((p) => p.cl)); return r;
  };
  S.salvarCentral = async (central) => { S.prCentral = (await API("/api/admin/precos/central", { method: "PUT", body: JSON.stringify({ central }) })).central; };
  /** Relê os preços no Olist e atualiza só o preço de lá em cada produto: o que ainda não foi publicado fica como está. */
  S.lerPrecos = async (aberta) => {
    const ate = Date.now() + 120_000; let r = {}, erro = "";
    try { do { r = await API("/api/admin/precos/ler", { method: "POST", body: JSON.stringify({ inicio: r.inicio || "" }) }); if (r.espera) await new Promise((k) => setTimeout(k, 8000)); } while (!r.pronto && aberta() && Date.now() < ate); if (!r.pronto) erro = "O Olist está demorando para responder."; }
    catch (e) { erro = e.message || "Não consegui ler o Olist agora."; }
    if (!aberta()) return;
    const x = await API("/api/admin/produtos?completo=1"), de = new Map(x.itens.map((i) => [i.id, i.precoOlist ?? null])); lePrecos(x.precos);
    for (const p of S.produtos) if (de.has(p.id)) p.prOl = de.get(p.id);
    if (erro) throw new Error(erro);
  };
  async function carregar() {
    let est = null;
    try { const e = await API("/api/admin/estado"); prodExtra = e.prodExtra || {}; est = e; } catch {}
    const r = await API("/api/admin/produtos?completo=1");
    // a lista relida (mudou um pedido, falhou um estoque) não pode apagar da tela o que ainda não foi publicado
    const meus = S.pend.length && CFG ? montarProdutos().produtos.map((x) => { const p = S.produtos.find((y) => real[y.sku]?.id === x.id); return { ...x, sku: p.sku, base: baseProd[p.sku] }; }) : [];
    S.produtos = r.itens.map(converter); lePrecos(r.precos);
    { const cs = r.categorias || []; S.catsLoja = cs.filter((c) => !c.pai).map((c) => { const f = cs.filter((s) => s.pai === c.chave && s.chave !== c.chave), nu = (l) => l.map((s) => [s.chave, s.nome]); return [c.chave, c.nome, f.filter((s) => !s.grupo && !s.marca).map((s) => [s.chave, s.nome, nu(f.filter((t) => t.grupo === s.chave)), s.textoTipos || ""]), nu(f.filter((s) => s.marca))]; }); S.estFora = r.estoqueFora || []; }
    fotoEst = mapaEstoque(); fotoCod = mapaCodigos(); fotoProdEx = JSON.stringify(mapaProdEx());
    baseProd = Object.fromEntries(S.produtos.map((p) => [p.sku, { site: p.site, pp: p.pp, pr: p.pr, pl: p.pl, sub: p.sub, ex: p.ex, fdesc: p.f?.desc, fotos: FOTOS_DE(p), ordem: (p.v || []).map((v) => v[0]), vh: [...(p.vh || [])].sort() }]));
    if (meus.length) { const { fora } = porProdutos(meus); if (fora.length) toast(`Mudou na loja enquanto você editava: ${fora.join(", ")}. Vale o que está na loja.`); }
    if (est) { S.share.kits = Object.entries(est.kits || {}).sort(([a], [b]) => (a < b ? -1 : 1)).map(([id, k]) => ({ id, nome: k.nome, cup: k.cup || "", itens: (k.itens || []).map((i) => ({ p: S.produtos.find((x) => x.sku === i.sku), sab: i.sab, q: i.q })).filter((i) => i.p) })).filter((k) => k.itens.length); 
      S.nf = { cur: S.nf?.cur || null, nfs: Object.values(est.nfNotas || {}).sort((a, b) => (a.em < b.em ? 1 : -1)), map: est.nfMapa || {} };
      juntarConferidos(est); S.bipCfg = est.pedBipCfg || null;
      S.rec = { ...(est.recompra || {}) }; // aviso de recompra: quem já foi chamado, duração corrigida à mão e a mensagem
      fotoItens = JSON.parse(JSON.stringify(Object.fromEntries(Object.entries(POR_ITEM).map(([k, f]) => [k, f()]))));
      for (const k of ["pedConf", "pedBip"]) fotoItens[k] = JSON.parse(JSON.stringify(est[k] || {}));
      { const velho = new Date(Date.now() - 400 * 86400e3).toISOString(); for (const [k, v] of Object.entries(S.rec)) if (k.startsWith("c:") && v?.em < velho) delete S.rec[k]; } } // chamado de mais de um ano sai na próxima gravação
    S.notif = []; // avisos de exemplo não valem no modo real
    render();
    return r.itens.length;
  }

  // ===== Pedidos (22/12): lista, detalhes e mudança de situação vêm do servidor =====
  // situação do servidor -> número da prévia (STAT): 0 Novo, 1 Separando, 2 Saiu p/ entrega (ou Pronto p/ retirar se for retirada),
  // 3 Entregue, 4 Retirado, 5 Cancelado, 7 Postado, 8 Em trânsito
  const SIT_ST = { aguardando_pagamento: 0, novo: 0, pago: 0, separando: 1, saiu_entrega: 2, nao_entregue: 2, pronto_retirada: 2, entregue: 3, retirado: 4, cancelado: 5, expirado: 5, postado: 7, em_transito: 8 };
  const pedReal = {}; // número -> id no servidor (ex.: DG1001)
  const FORMA = { pix: "Pix", cartao: "Cartão", dinheiro: "Dinheiro" };
  function quando(iso) {
    const d = new Date(iso), h = new Date(), hm = d.toLocaleTimeString("pt-BR", { hour: "2-digit", minute: "2-digit" });
    const ontem = new Date(h); ontem.setDate(h.getDate() - 1);
    if (d.toDateString() === h.toDateString()) return "Hoje, " + hm;
    if (d.toDateString() === ontem.toDateString()) return "Ontem, " + hm;
    return d.toLocaleDateString("pt-BR", { day: "2-digit", month: "2-digit" }) + ", " + hm;
  }
  // dias de calendário no fuso do aparelho: pedido de ontem às 23h é "ontem", mesmo com menos de 24 h (24/12)
  const meiaNoite = (ms) => { const d = new Date(ms); return Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()); };
  const diasDe = (ms, agoraMs) => Math.max(0, Math.round((meiaNoite(agoraMs) - meiaNoite(ms)) / 86400e3));
  // só oferece as mudanças de situação que o servidor aceita
  let situacoes = {};
  S.podeIr = (p, st) => { if (p.ol) return false; const v = situacoes[p.sitS]?.vai; if (!v) return true; const para = paraServidor(p, st); return !!para && v.includes(para); };
  S.salvaPrev = (p, data) => API(`/api/admin/pedidos/${pedReal[p.n]}/prevista`, { method: "PUT", body: JSON.stringify({ data }) }).catch((e) => { if (e.status === 401) location.reload(); throw e; });
  function converterPedido(p, agoraMs) {
    pedReal[p.numero] = p.id;
    const min = Math.max(0, Math.round((agoraMs - Date.parse(p.criado_em)) / 60000));
    const parado = Math.max(0, Math.round((agoraMs - Date.parse(p.atualizado_em)) / 60000));
    const end = p.endereco || {};
    const correios = p.entrega !== "retirada" && (p.rastreio || p.situacao === "postado" || p.situacao === "em_transito");
    const ent = p.entrega === "retirada" ? "Retirada" : (correios ? "Transportadora" : "Entrega") + (end.neighborhood || end.bairro ? " · " + (end.neighborhood || end.bairro) : "");
    const forma = (FORMA[p.pagamento_forma] || p.pagamento_forma) + (p.pagamento_forma === "cartao" && p.parcelas > 1 ? ` ${p.parcelas}x` : "");
    const o = {
      n: p.numero, real: true, sitS: p.situacao, id: p.id, cli: p.nome || "Cliente", tel: p.telefone || "—", quando: quando(p.criado_em), tot: p.total,
      // pedido do site: o número que o cliente viu na mensagem do WhatsApp aparece junto (o nº do painel é sequencial)
      pag: forma + (p.ref_site ? ` · ${p.direto ? "direto do site, nº" : "WhatsApp nº"} ${p.ref_site}` : p.situacao === "novo" ? " (pedido pelo WhatsApp)" : ""), ent, st: SIT_ST[p.situacao] ?? 0,
      pg: p.pagamento_status === "pago" ? "pago" : p.pagamento_status === "estornado" ? "estornado" : "aguardando", dias: diasDe(Date.parse(p.criado_em), agoraMs), min, parado,
      itens: p.itens.map((i) => [i.nome + (i.variacao ? " · " + i.variacao : ""), i.quantidade, i.unitario, { id: i.produto_id, vr: i.variacao || "" }]),
    };
    if (p.reserva_ativa && p.reserva_expira_em) o.resH = Math.max(0, Math.round((Date.parse(p.reserva_expira_em) - agoraMs) / 3600000));
    if (p.rastreio) o.rastreio = p.rastreio;
    if (p.cupom) o.cup = p.cupom;
    { const av = [...String(p.aviso || "").split("\n"), p.clube_aviso && "Confira o clube: " + p.clube_aviso].filter(Boolean); if (av.length) o.avisos = av; }
    if (p.situacao === "nao_entregue") { o.falhou = p.sit_nota || ""; o.falta = "A entrega não deu certo" + (p.sit_nota ? ": " + p.sit_nota : ""); }
    // para a ficha por situação (28/12): há quanto tempo está na etapa, quando pagou e quando o dinheiro voltou
    if (p.controla_estoque === 0) o.semEst = true; // chegou pelo WhatsApp: o estoque não é mexido por este pedido
    if (p.sit_em) { o.sitMin = Math.max(0, Math.round((agoraMs - Date.parse(p.sit_em)) / 60000)); o.sitQ = quando(p.sit_em); if (p.sit_por && !/@/.test(p.sit_por)) o.sitPor = String(p.sit_por).trim().split(/\s+/)[0]; }
    const haMin = (d) => Math.max(0, Math.round((agoraMs - Date.parse(d)) / 60000)); // para o tempo de espera no Início
    if (o.pg === "pago") { // Financeiro: quando e em que conta caiu o que foi pago pelo site (sem recebimento lançado)
      const d = new Date(p.pago_em || p.criado_em), ct = p.pago_empresa || "", chave = (x) => x.toLowerCase().replace(/\s/g, "");
      o.pagoEm = new Date(+d - d.getTimezoneOffset() * 6e4).toISOString().slice(0, 16); o.pagoCt = (S.fnContas || ["Infinite Pay"]).find((x) => chave(x) === chave(ct)) || ct;
    }
    if (p.pago_em) { o.pagoQ = quando(p.pago_em); o.pagoMin = haMin(p.pago_em); }
    if (p.devolvido_em) { o.devQ = quando(p.devolvido_em); o.devMin = haMin(p.devolvido_em); o.devE = p.devolvido_empresa || ""; o.devP = p.devolvido_por || ""; }
    if (p.atencao) o.atencao = p.atencao;
    if (p.trocas) o.trocas = p.trocas; // sabor trocado na separação (bipar.js)
    if (p.troca_olist) o.trocaOl = p.troca_olist;
    if (p.situacao === "aguardando_pagamento") o.falta = "Esperando o pagamento no site";
    if (p.observacao) o.obs = p.observacao;
    // janela do pedido completa (22/12): endereço inteiro e os valores (subtotal, desconto, cupom, Pix, frete)
    if (p.entrega !== "retirada" && (end.street || end.rua || end.cep)) o.endTxt = [[end.street || end.rua, end.number || end.numero].filter(Boolean).join(", "), end.complement || end.complemento, end.neighborhood || end.bairro, [end.city || end.cidade, end.state || end.uf].filter(Boolean).join("/"), end.cep ? "CEP " + end.cep : "", end.reference ? "Ref.: " + end.reference : ""].filter(Boolean).join(" · ");
    if (o.endTxt) o.mapa = [[end.street || end.rua, end.number || end.numero].filter(Boolean).join(", "), end.neighborhood || end.bairro, [end.city || end.cidade, end.state || end.uf].filter(Boolean).join(" "), end.cep].filter(Boolean).join(", ");
    const r$ = (c) => (c / 100).toLocaleString("pt-BR", { style: "currency", currency: "BRL" });
    o.vals = [["Subtotal", r$(p.subtotal || 0)]];
    if (p.desconto) o.vals.push([p.cupom ? `Desconto (cupom ${p.cupom})` : "Desconto", "− " + r$(p.desconto)]);
    if (p.credito_clube) o.vals.push(["Crédito do clube", "− " + r$(p.credito_clube)]);
    if (p.desconto_pix) o.vals.push(["Desconto Pix/dinheiro", "− " + r$(p.desconto_pix)]);
    o.vals.push(["Frete", p.entrega === "retirada" ? "Retirada" : p.frete ? r$(p.frete) : p.frete_a_confirmar ? "A confirmar" : "Grátis"]);
    if (p.frete_a_confirmar && !p.frete) o.freteConf = true;
    if (p.pagamento_forma === "dinheiro" && p.troco_para != null) o.troco = p.troco_para;
    if (p.ref_site) o.ref = p.ref_site;
    if (p.direto) o.dir = true; // em dinheiro, direto do site: não houve mensagem no WhatsApp
    // para a impressão: data completa e o endereço em linhas
    o.data = new Date(p.criado_em).toLocaleString("pt-BR", { day: "2-digit", month: "2-digit", year: "numeric", hour: "2-digit", minute: "2-digit" }).replace(",", "");
    if (o.endTxt) o.endL = [[end.street || end.rua, end.number || end.numero].filter(Boolean).join(", "), end.complement || end.complemento, end.neighborhood || end.bairro, [end.city || end.cidade, end.state || end.uf].filter(Boolean).join("/"), end.cep ? "CEP " + end.cep : "", end.reference ? "Ref.: " + end.reference : ""].filter(Boolean);
    if (notasPed[p.numero]) o.nota = notasPed[p.numero];
    if (p.vence_em) o.vence = p.vence_em;
    if (p.prevista_em) o.prev = p.prevista_em;
    if (p.canc) o.canc = p.canc; // cancelado aqui, falta resolver no Olist (cancelar.js)
    if (p.envio) o.envio = p.envio; // envio do pedido ao Olist (envio.js)
    if (p.teste) { o.teste = true; o.cli = "TESTE · " + o.cli; } // fora de vendas e relatórios
    // para Início e Relatórios
    o._em = Date.parse(p.criado_em); o._forma = p.pagamento_forma; o._retira = p.entrega === "retirada"; o._bairro = end.neighborhood || end.bairro || "";
    o._itens = p.itens.map((i) => ({ nome: i.nome, sab: i.variacao || "", q: i.quantidade, sku: i.sku || "" }));
    return o;
  }
  function converterOlist(o, agoraMs) {
    // sem hora (só a data), a venda fica ao meio-dia de Recife, para não sumir do relatório (24/12, verificação)
    const c = String(o.criado || ""), comHora = /\d{2}:\d{2}/.test(c);
    let em = comHora ? Date.parse(c.replace(" ", "T").slice(0, 19) + "-03:00") : NaN;
    if (!Number.isFinite(em)) em = Date.parse(String(c.slice(0, 10) || o.data).slice(0, 10) + "T12:00:00-03:00");
    const min = Math.max(0, Math.round((agoraMs - em) / 60000));
    return {
      ol: true, id: o.olist_id, n: String(o.numero ?? o.olist_id), or: o.origem === "PDV" ? "PDV" : "Olist", mkt: o.mkt || "", cli: o.nome || "Consumidor final", tel: o.telefone || "—",
      quando: comHora ? quando(new Date(em).toISOString()) : new Date(em).toLocaleDateString("pt-BR", { day: "2-digit", month: "2-digit" }),
      tot: Number(o.total || 0), pag: o.forma || "", ent: o.origem === "PDV" ? "PDV Olist" : "Olist", sit: o.situacao || "", st: olSt(o.situacao, o.mkt),
      dias: diasDe(em, agoraMs), min, _em: em, canc: o.canc, itens: (o.itens || []).map((i) => [i.nome || i.sku || "Item", Number(i.q || 0), Number(i.v || 0)]),
      // para Início e Relatórios
      _forma: /pix/i.test(o.forma || "") ? "pix" : /cart|cr[ée]d|d[ée]b/i.test(o.forma || "") ? "cartao" : /dinheiro/i.test(o.forma || "") ? "dinheiro" : "", _retira: o.origem === "PDV", _bairro: "",
      _itens: (o.itens || []).map((i) => ({ nome: i.nome || i.sku || "Item", sab: "", q: Number(i.q || 0), sku: i.sku || "" })),
    };
  }
  // anotações como estão no servidor. Só mudam junto com S.pedidos: comparar nota nova com tela velha parecia "apagou" e
  // mandava apagar a nota escrita em outro aparelho (24/12, achado do supervisor)
  let notasPed = {}, seqNota = 0;
  const notaSalva = {}; // nº -> { v, seq }: gravada por esta tela enquanto uma leitura estava no meio do caminho
  async function carregarPedidos() {
    const r = await API("/api/admin/pedidos?completo=1"), seq = ++seqNota;
    let notas = notasPed, conf = null;
    try { const e = await API("/api/admin/estado"); notas = e.pedNotas || {}; conf = e; S.bipCfg = e.pedBipCfg || null; prodExtra = e.prodExtra || {}; } catch {}
    // daqui até trocar S.pedidos não há espera: as duas coisas mudam juntas
    for (const [n, x] of Object.entries(notaSalva)) if (x.seq > seq) { if (x.v) notas[n] = x.v; else delete notas[n]; }
    const digitando = (S.pedidos || []).filter((p) => p.real && (p.nota || "") !== (notasPed[p.n] || "")).map((p) => [p.n, p.nota]);
    notasPed = notas;
    situacoes = r.situacoes || {};
    const agoraMs = Date.parse(r.agora) || Date.now();
    S.pedidos = r.itens.map((p) => converterPedido(p, agoraMs)); S.pedLido = true;
    if (conf && fotoItens) juntarConferidos(conf); // conferido em outro aparelho aparece aqui
    for (const [n, v] of digitando) { const p = S.pedidos.find((x) => x.n === n); if (p) p.nota = v; } // o que ainda não gravou continua na tela
    // vendas do Olist e do PDV (23/12): só para ver; a venda do site já lançada no Olist não repete (o servidor tira)
    // venda de marketplace não aparece no painel, ele vê no Olist (Fernando, 30/12). O servidor segue marcando (o.mkt) e contando o estoque
    const vendas = (r.olist || []).map((o) => converterOlist(o, agoraMs));
    S.pedOl = vendas.filter((p) => !p.mkt);
    // só os códigos do que saiu em marketplace nos últimos 30 dias: o aviso de estoque acabando continua valendo para eles (vendeu30)
    S.skuMkt = [...new Set(vendas.filter((p) => p.mkt && p.st !== 5 && p.dias < 30).flatMap((p) => p._itens.map((i) => i.sku)).filter(Boolean))];
    await carregarRecebimentos(); // o "a receber" de exemplo não vale no modo real
    render(); adiantarMapas();
  }
  window.__relerPedidos = carregarPedidos; // avisos.js relê quando entra pedido
  // número da prévia -> situação do servidor
  function paraServidor(p, st) {
    const ret = p.ent.startsWith("Retirada");
    if (ret && (st === 3 || st === 7)) return undefined;
    return { 1: "separando", 2: ret ? "pronto_retirada" : "saiu_entrega", 6: "pronto_retirada", 3: "entregue", 4: "retirado", 5: "cancelado", 7: "postado", 8: "em_transito", 9: ret ? undefined : "nao_entregue" }[st];
  }
  // o ponto certo da rua vem da base de CEP do servidor; enquanto não chega (ou se falhar), vale a busca pelo texto
  const mapas = {};
  S.buscaMapa = async (p) => {
    const id = pedReal[p.n]; if (!id) return;
    try { const u = (mapas[id + p.mapa] ||= await API(`/api/admin/pedidos/${id}/mapa`)).url; if (!u) return; p.mapaUrl = u; document.querySelectorAll(`[data-pmapa="${p.n}"]`).forEach((a) => { a.href = u; }); } catch { /* fica a busca pelo texto */ }
  };
  // quem está para sair já vem com o ponto pronto: o primeiro toque acerta mesmo com internet lenta
  const adiantarMapas = async () => { for (const p of S.pedidos.filter((x) => x.mapa && !x.mapaUrl && [1, 2, 9].includes(x.st)).slice(0, 40)) await S.buscaMapa(p); };
  S.recarregarPedidos = async () => { await carregarPedidos().catch(() => {}); await carregar().catch(() => {}); render(); };
  async function mudarSituacao(n, st, extra = {}) {
    const p = S.pedidos.find((x) => x.n === n), para = paraServidor(p, st);
    if (!para) throw new Error("Situação desconhecida.");
    return await API(`/api/admin/pedidos/${pedReal[n]}/situacao`, { method: "POST", body: JSON.stringify({ para, ...extra }) });
  }
  async function aplicar(lista, depois) {
    await conferirMudancas(); // pagamento lançado agora há pouco grava antes: a leitura do fim troca a lista inteira
    // lista: [[número, st, extra]]; grava um de cada vez e recarrega do servidor (estoque e reserva mudam junto)
    let ok = 0; const erros = [], ja = [];
    for (const [n, st, extra] of lista) {
      // outra pessoa já tinha feito: não conta como feito agora. O próprio toque repetido (menos de 20 s) passa sem aviso.
      try { const r = await mudarSituacao(n, st, extra); if (r?.igual && !(r.eu && Date.now() - Date.parse(r.em) < 20000)) ja.push([n, st, r]); else ok++; } catch (e) { if (e.status === 401) return location.reload(); erros.push(`#${n}: ${e.message}`); }
    }
    await carregarPedidos().catch(() => {});
    await carregar().catch(() => {}); // estoque pode ter mudado (separar baixa, cancelar devolve)
    depois?.();
    if (ja.length) return avisarJa(ja, erros, ok);
    if (erros.length) toast(erros.join(" · ")); else toast(ok === 1 ? `#${lista[0][0]}: ${window.__painel.STAT[lista[0][1]][0]}.` : `${ok} pedidos atualizados.`);
  }
  // dois aparelhos no mesmo pedido (30/12): o segundo fica sabendo quem já está com ele
  function avisarJa(ja, erros, ok) {
    const P = window.__painel, um = ja.length === 1, sep = ja.every(([, st]) => st === 1), desde = (r) => r.em ? ", desde " + quando(r.em).replace("Hoje, ", "hoje às ").replace("Ontem, ", "ontem às ") : "";
    const linha = ([n, st, r]) => `<p style="margin:0 0 10px;font-size:15px;line-height:1.45"><b>#${n}</b>: ${st === 1
      ? r.eu ? `já estava em separação com o seu nome${desde(r)}. Pode ter sido em outro aparelho.` : `${esc(r.quem || "outra pessoa")} já está separando${desde(r)}.`
      : `já estava como "${esc(P.STAT[st][0])}"${r.quem ? `, por ${r.eu ? "você" : esc(r.quem)}` : ""}${desde(r)}.`}</p>`;
    P.sheet(um && sep ? "Este pedido já está sendo separado" : um ? "Este pedido já tinha mudado" : "Alguns pedidos já tinham mudado",
      `<div class="sbody" data-jasep>${ja.map(linha).join("")}${sep ? '<p class="sub" style="margin:0">Combine quem termina, para o pedido não ser separado duas vezes.</p>' : ""}${ok ? `<p class="sub">${ok === 1 ? "O outro pedido foi atualizado." : `Os outros ${ok} pedidos foram atualizados.`}</p>` : ""}${erros.length ? `<p class="ljwarn">${esc(erros.join(" · "))}</p>` : ""}</div>`,
      `<span style="flex:1"></span>${um ? `<button class="btn s" data-ped="${ja[0][0]}">Ver o pedido</button>` : ""}<button class="btn p" data-close>Entendi</button>`);
  }
  // marcar vários como teste, ou voltar um para a fila (28/12); o que o servidor recusar continua como estava e é dito
  async function marcarTestes(L, teste) {
    const erros = []; let ok = 0;
    for (const n of L) try { await API(`/api/admin/pedidos/${pedReal[n]}/teste`, { method: "POST", body: JSON.stringify({ teste }) }); ok++; } catch (e) { if (e.status === 401) return location.reload(); erros.push(`#${n}: ${e.message}`); }
    if (teste) S.psel = {};
    await carregarPedidos().catch(() => {}); closeSheet(); render();
    if (erros.length) alert([`${ok} de ${L.length} feitos.`, ...erros].join("\n")); else toast(!teste ? "Voltou para a fila." : ok === 1 ? "1 pedido foi para Testes." : `${ok} pedidos foram para Testes.`);
  }
  // vários pedidos de teste de uma vez (28/12): em partes de 40; o servidor confere cada um e diz por que algum ficou
  async function excluirTestes(L) {
    let saiu = 0, erro = ""; const ficou = [];
    for (let i = 0; i < L.length && !erro; i += 40) {
      try {
        const r = await API("/api/admin/pedidos/apagar-testes", { method: "POST", body: JSON.stringify({ ids: L.slice(i, i + 40).map((n) => pedReal[n]) }) });
        saiu += r.apagados.length; ficou.push(...r.ficaram);
      } catch (e) { if (e.status === 401) return location.reload(); erro = e.message; }
    }
    S.psel = {}; S._pbdel = null;
    await carregarPedidos().catch(() => {});
    await carregar().catch(() => {}); // a reserva solta muda o estoque livre
    closeSheet(); render();
    const feito = saiu === 1 ? "1 pedido de teste excluído." : `${saiu} pedidos de teste excluídos.`;
    if (!ficou.length && !erro) return toast(feito);
    alert([feito, ...ficou.map((f) => `${f.numero ? "#" + f.numero : f.id}: ${f.motivo}`), erro && `Parou antes do fim: ${erro}`].filter(Boolean).join("\n"));
  }
  document.addEventListener("click", (ev) => {
    const t = ev.target.closest && ev.target.closest("[data-dost],[data-adv],[data-pbgo],[data-clsync],[data-pbmark],[data-pbdelgo],[data-pbtsgo],[data-tsnao],[data-pdok],[data-pavok],[data-precok],[data-pndok]");
    if (!t) return;
    const d = t.dataset;
    if (d.dost) {
      const [n, st] = d.dost.split("|").map(Number);
      if (!pedReal[n]) return;
      const extra = {};
      if (st === 7) {
        const c = (document.querySelector("#rastr")?.value || "").trim().toUpperCase();
        if (!/^[A-Z]{2}\d{9}[A-Z]{2}$/.test(c)) return; // a prévia mostra o erro do campo
        extra.rastreio = c;
      }
      if (st === 5 && typeof S._pvol === "boolean") extra.voltou = S._pvol; // já tinha saído da loja: o produto voltou?
      ev.preventDefault(); ev.stopImmediatePropagation();
      t.disabled = true;
      const daFicha = S._stFrom === "sheet";
      aplicar([[n, st, extra]], () => { closeSheet(); if (daFicha) pedSheet(n); });
    } else if (d.pdok) { // devolvi o dinheiro / cobrar de novo
      const [n, q] = d.pdok.split("|"); if (!pedReal[n]) return;
      ev.preventDefault(); ev.stopImmediatePropagation(); t.disabled = true;
      conferirMudancas().then(() => API(`/api/admin/pedidos/${pedReal[n]}/${q === "dev" ? "devolvido" : "cobrar-de-novo"}`, { method: "POST" }))
        .then(() => toast(q === "dev" ? "Anotado: dinheiro devolvido." : "Voltou para a cobrança.")).catch((x) => { if (x.status === 401) return location.reload(); toast(x.message); })
        .then(() => carregarPedidos().catch(() => {})).then(() => { closeSheet(); render(); pedSheet(+n); });
    } else if (d.pavok) { // "Já resolvi" num aviso de pagamento: vale só para o aviso que está na tela
      const n = +d.pavok, p = S.pedidos.find((x) => x.n === n); if (!pedReal[n] || !p) return;
      ev.preventDefault(); ev.stopImmediatePropagation(); t.disabled = true;
      API(`/api/admin/pedidos/${pedReal[n]}/aviso-conferido`, { method: "POST", body: JSON.stringify({ aviso: p.atencao }) })
        .then(() => toast("Aviso resolvido. Ele continua no histórico do pedido.")).catch((x) => { if (x.status === 401) return location.reload(); toast(x.message); })
        .then(() => carregarPedidos().catch(() => {})).then(() => { closeSheet(); render(); pedSheet(n); });
    } else if (d.precok) { // recebi e entreguei: primeiro grava o dinheiro, só depois conclui
      const n = +d.precok, p = S.pedidos.find((x) => x.n === n); if (!pedReal[n] || !p) return;
      ev.preventDefault(); ev.stopImmediatePropagation(); t.disabled = true;
      const x = window.__painel.precRec(p), chave = (tentativa[n] ||= "p" + x.id); // tocar de novo manda a mesma chave: o servidor não lança outra vez
      conferirMudancas().then(() => API("/api/admin/recebimentos", { method: "POST", body: JSON.stringify({ chave, pedidoId: pedReal[n], valor: x.v, forma: x.f, conta: x.conta, em: x.em, obs: x.obs, liquido: x.liq }) }))
        .then(() => aplicar([[n, window.__painel.nextSt(p), {}]], closeSheet)).catch(async (e) => {
          if (e.status === 401) return location.reload();
          // sem resposta não quer dizer que não gravou: lê o pedido antes de deixar tocar de novo
          const leu = await carregarPedidos().then(() => true, () => false), q = S.pedidos.find((y) => y.n === n);
          if (leu && q?.pg === "pago") return aplicar([[n, window.__painel.nextSt(q), {}]], closeSheet);
          t.disabled = false; toast(leu ? "Não gravou: " + e.message : "Sem resposta do servidor. Confira a internet e toque de novo: o valor não entra duas vezes.");
        });
    } else if (d.pndok) {
      const n = +d.pndok; if (!pedReal[n]) return;
      const nota = window.__painel.pndMotivo(); if (!nota) return; // a prévia mostra o erro do campo
      ev.preventDefault(); ev.stopImmediatePropagation(); t.disabled = true;
      const daFicha = S._stFrom === "sheet";
      aplicar([[n, 9, { nota }]], () => { closeSheet(); if (daFicha) pedSheet(n); });
    } else if (d.clsync !== undefined && S.cl && S.cl.some((c) => c.real)) {
      ev.preventDefault(); ev.stopImmediatePropagation();
      carregarClientes().then(() => { render(); toast("Clientes atualizados."); }).catch((x) => toast("Não atualizou: " + x.message));
    } else if (d.adv) {
      const n = +d.adv; if (!pedReal[n]) return;
      ev.preventDefault(); ev.stopImmediatePropagation();
      const p = S.pedidos.find((x) => x.n === n), f = FLOW(p), i = f.indexOf(stOf(p));
      if (i < 0 || i >= f.length - 1) return;
      aplicar([[n, f[i + 1], {}]], () => pedSheet(n));
    } else if (d.pbgo !== undefined) {
      const L = S._pbok || [];
      if (!L.length || !L.every(([n]) => pedReal[n])) return;
      ev.preventDefault(); ev.stopImmediatePropagation();
      S.psel = {}; S._pbok = null;
      aplicar(L.map(([n, to]) => [n, to, {}]), () => closeSheet());
    } else if (d.pbmark && pedReal[d.pbmark]) {
      ev.preventDefault(); ev.stopImmediatePropagation();
      const n = +d.pbmark, p = S.pedidos.find((x) => x.n === n);
      if (!p || !confirm(`O pedido #${n}, de ${p.cli}, foi mesmo um teste seu? Ele sai das vendas, dos relatórios e dos clientes.`)) return;
      t.disabled = true;
      API(`/api/admin/pedidos/${pedReal[n]}/teste`, { method: "POST", body: JSON.stringify({ teste: true }) })
        .then(carregarPedidos).then(() => { render(); S.pbDel(); }).catch((x) => { t.disabled = false; alert(x.message); });
    } else if (d.pbtsgo !== undefined || (d.tsnao && pedReal[d.tsnao])) {
      ev.preventDefault(); ev.stopImmediatePropagation();
      const nao = +d.tsnao || 0, L = nao ? [nao] : (S._pbts || []).filter((n) => pedReal[n]); if (!L.length) return;
      t.disabled = true; t.textContent = nao ? "Voltando..." : "Marcando...";
      marcarTestes(L, !nao);
    } else if (d.pbdelgo !== undefined) {
      const L = (S._pbdel || []).filter((n) => pedReal[n]);
      ev.preventDefault(); ev.stopImmediatePropagation();
      if (!L.length) return;
      t.disabled = true; t.textContent = "Excluindo...";
      excluirTestes(L);
    }
  }, true);

  // − e + do estoque: a tela muda na hora (a própria prévia faz isso); aqui só gravamos no servidor por trás.
  // Toques seguidos no mesmo item viram UMA gravação (espera 600 ms sem toque). Se der erro, a tela volta ao número do servidor.
  const pend = {}, filas = {};
  const valor = (p, idx) => (p.v ? p.v[idx][1] : p.st);
  // Qualquer mudança de estoque feita na tela (− / +, digitar a quantidade, Chegou mercadoria, Saída, Balanço, ações em
  // massa) é gravada aqui: depois de cada toque comparamos o estoque da tela com o último gravado e mandamos a diferença
  // como entrada/saída (22/12; antes só − e + gravavam). Se o servidor recusar, a tela volta ao número gravado e avisa.
  let fotoEst = {};
  function mapaEstoque() {
    const m = {};
    for (const p of S.produtos || []) {
      if (!real[p.sku]) continue;
      if (p.v) p.v.forEach((v, i) => { m[p.sku + "|" + v[0]] = { sku: p.sku, rotulo: v[0], st: Number(v[1]) || 0 }; });
      else m[p.sku + "|"] = { sku: p.sku, rotulo: null, st: Number(p.st) || 0 };
    }
    return m;
  }
  const mapaProdEx = () => { const m = {}; for (const p of S.produtos || []) if (real[p.sku] && (p.f || p.chs?.length || p.vtM)) m[p.sku] = { f: p.f || null, chs: p.chs || [], ...(p.vtM ? { vt: p.vtM } : {}) }; return m; };
  async function mudarItens(chave, itens) {
    const L = Object.entries(itens);
    for (let i = 0; i < L.length; i += 200) await API("/api/admin/estado/" + chave, { method: "PATCH", body: JSON.stringify({ itens: Object.fromEntries(L.slice(i, i + 200)) }) });
  }
  const diferenca = (a, b) => { const m = {}; for (const k of new Set([...Object.keys(a), ...Object.keys(b)])) if (JSON.stringify(a[k]) !== JSON.stringify(b[k])) m[k] = b[k] ?? null; return m; };
  async function gravarFichas() {
    // manda só o que mudou: o que não está carregado nesta tela (ou foi escrito em outro aparelho) fica como está (24/12)
    const ex = JSON.stringify(mapaProdEx());
    if (ex !== fotoProdEx) { await mudarItens("prodExtra", diferenca(JSON.parse(fotoProdEx || "{}"), JSON.parse(ex))); fotoProdEx = ex; }
  }
  async function gravarNotas() {
    const nt = {}; for (const p of S.pedidos || []) if (p.real && (p.nota || "") !== (notasPed[p.n] || "")) nt[p.n] = p.nota || null;
    if (!Object.keys(nt).length) return;
    await mudarItens("pedNotas", nt);
    for (const [n, v] of Object.entries(nt)) {
      const p = (S.pedidos || []).find((x) => String(x.n) === n);
      if (p && (p.nota || "") === (notasPed[n] || "")) p.nota = v || ""; // a lista foi trocada durante a gravação
      if (v) notasPed[n] = v; else delete notasPed[n];
      notaSalva[n] = { v, seq: ++seqNota };
    }
  }
  // motivo escolhido em "Chegou mercadoria", "Saída ou perda" e "Balanço": guardado ao confirmar e enviado com a mudança
  const motivoPend = {};
  document.addEventListener("click", (ev) => {
    if (!ev.target.closest?.("[data-qmok]")) return;
    const Q = S._qm; if (!Q?.ch) return;
    const p = (S.produtos || []).find((x) => x.sku === Q.sku); if (!p) return;
    const txt = (Q.mot || "") + (Q.obs ? " · " + Q.obs : "");
    for (const [i] of Q.ch) motivoPend[Q.sku + "|" + (p.v ? p.v[i][0] : "")] = txt.slice(0, 120);
  }, true);
  async function gravarEstoqueDaTela() {
    const agora = mapaEstoque(); let erro = null;
    for (const [k, x] of Object.entries(agora)) {
      const antes = fotoEst[k]; if (!antes || antes.st === x.st) continue;
      const delta = x.st - antes.st;
      try {
        await API("/api/admin/estoque", { method: "POST", body: JSON.stringify({ produtoId: real[x.sku].id, rotulo: x.rotulo, modo: delta > 0 ? "E" : "S", quantidade: Math.abs(delta), antes: antes.st, motivo: motivoPend[k] || "Painel" }) });
        fotoEst[k] = { ...antes, st: x.st }; delete motivoPend[k];
      } catch (e) { if (e.status === 401) throw e; erro = e; }
    }
    if (erro) { toast("Não salvou o estoque: " + erro.message); await carregar().catch(() => {}); }
  }
  // Código de barras (23/12): antes "Salvar" mudava só a tela e sumia ao recarregar. Agora grava no servidor, por cima do Olist.
  let fotoCod = {};
  function mapaCodigos() {
    const m = {};
    for (const p of S.produtos || []) if (real[p.sku]) { const c = {}; if (p.v) p.v.forEach((v, i) => { c[v[0]] = String((p.ean || [])[i] || ""); }); else c[""] = String(p.ean || ""); m[p.sku] = c; }
    return m;
  }
  async function gravarCodigosDaTela() {
    let erro = null;
    for (const [sku, c] of Object.entries(mapaCodigos())) {
      const antes = fotoCod[sku]; if (!antes) continue;
      const mud = Object.fromEntries(Object.entries(c).filter(([r, x]) => r in antes && antes[r] !== x));
      if (!Object.keys(mud).length) continue;
      try {
        const r = await API(`/api/admin/produtos/${real[sku].id}/codigos`, { method: "PUT", body: JSON.stringify({ codigos: mud }) });
        const p = S.produtos.find((x) => x.sku === sku);
        for (const [rot, x] of Object.entries(r.codigos)) { fotoCod[sku][rot] = x; if (p.v) p.ean[p.v.findIndex((v) => v[0] === rot)] = x; else p.ean = x; }
      } catch (e) { if (e.status === 401) throw e; erro = e; }
    }
    if (erro) { toast("Não salvou o código: " + erro.message); await carregar().catch(() => {}); }
  }
  // não deixa fechar a página com alteração ainda não enviada
  addEventListener("beforeunload", (e) => { if (Object.keys(pend).length) { e.preventDefault(); e.returnValue = ""; } });


  // ===== Cupons, frete, pagamento, letreiro, dados da loja e cores (22/12) =====
  // O painel mostra o que está no site (config do dados.json). "Publicar" grava no servidor e publica no site na mesma hora.
  let CFG = null, podePublicar = false, baseCfg = "";
  const reais = (c) => (c / 100).toLocaleString("pt-BR", { style: "currency", currency: "BRL" });
  const ddmm = (iso) => (iso ? iso.slice(8, 10) + "/" + iso.slice(5, 7) : "");
  const VEL = { Devagar: 35, Normal: 55, "Rápido": 80 };
  const velLabel = (px) => Object.entries(VEL).sort((a, b) => Math.abs(a[1] - px) - Math.abs(b[1] - px))[0][0];
  const foneLoja = (n) => { const d = String(n || "").replace(/^55/, ""); return d.length === 11 ? `(${d.slice(0, 2)}) ${d.slice(2, 7)}-${d.slice(7)}` : d; };
  const fatias = () => JSON.stringify({ email: [S.ped?.email, S.ped?.emailObr, S.ped?.emailOnl], cpf: [!!S.ped?.cpf, S.ped?.cpfDica || ""], item: S.ped?.item, estq: S.ped?.estq, dinDir: S.ped?.dinDir, cupC: S.ped?.cupC, cupons: S.cupons, faixas: S.faixas, retirada: S.retirada, pix: S.pix, parc: S.parc, pag: S.pag,
    letreiro: S.letreiro && { on: S.letreiro.on, vel: S.letreiro.vel, msgs: (S.letreiro.msgs || []).map((m) => (typeof m === "string" ? m : m.t)) }, loja: S.loja, cores: S.cores && { destaque: S.cores.destaque, comprar: S.cores.comprar, topo: S.cores.topo }, temas: S.temas, junto: S.junto, janela: S.janela, busca: S.busca });
  const TEMAS_PADRAO = JSON.parse(JSON.stringify(S.temas.itens)); // temas que existem, desligados (sem config.temas no site)
  /** Onde aceita dinheiro: a mesma regra do servidor (dinheiroOnde em preco.ts). Sem escolha gravada, na entrega só enquanto não há pagamento online. */
  const dinOnde = (p) => { const m = p.metodosAceitos || {}; return { ent: !!m.dinheiro && (p.dinheiroEntrega ?? (!S.pgOnline || !(m.pix || m.cartao))), ret: !!m.dinheiro && p.dinheiroRetirada !== false }; };
  const JANELA_PADRAO = { ...S.janela }; S.lojaUrl = LINK;
  function aplicarConfig(c) {
    if (c.cupons) c.cupons = c.cupons.filter((x) => !x.pessoal); // presente de aniversário: é de um cliente só, não entra na tela de Cupons (o servidor mantém ao publicar)
    CFG = c;
    // objetivo e "aparece também em" da ficha do produto: a mesma conta da loja (categorias do objetivo + ajuste na mão)
    { const cur = c.curadoriaObjetivos || {}, ids = (m, k) => (cur[m]?.[k] || []).map(Number); S.objsLoja = (c.objetivos || []).filter((o) => !(cur.objetivosOcultos || []).includes(o.chave)).map((o) => ({ k: o.chave, l: o.rotulo, c: o.categorias || [], inc: ids("incluirManual", o.chave), exc: ids("excluirManual", o.chave) })); }
    if (c.cupons) S.cupons = c.cupons.map((x) => ({ c: x.codigo, tipo: x.tipo === "percent" ? String(x.valor).replace(".", ",") + "% de desconto" : x.tipo === "fixed" ? reais(x.valor) + " de desconto" : "Frete grátis",
      regra: x.primeira ? "Só na primeira compra" : x.min ? "Pedido mínimo " + reais(x.min) : Array.isArray(x.skus) ? `Só em ${x.skus.length} produto${x.skus.length === 1 ? "" : "s"}` : "Todos os clientes", ate: ddmm(x.validade), lim: x.limite ? String(x.limite) : "", on: x.ativo !== false, px: x.somaComPix !== false, usos: "—", _cfg: x }));
    if (c.frete?.faixasKm) S.faixas = c.frete.faixasKm.map((f) => ({ km: f.ateKm, tx: (f.taxaCentavos ?? 0) / 100, gr: (f.freteGratisAPartirDeCentavos ?? 0) / 100, reg: f.regiaoTexto || "", _cfg: f }));
    if (c.loja) { S.retirada = c.loja.retiradaAtiva !== false; S.loja = { ...S.loja, nome: c.loja.nome, zap: foneLoja(c.loja.whatsappNumero), hor: c.loja.horarioFuncionamento || "", escolhe: c.loja.escolherEntrega === false ? false : undefined, end: String(c.loja.enderecoRetirada || "").replace(/,?\s*CEP\s*[\d-]+\s*$/i, ""), cep: c.frete?.origemCep || S.loja.cep }; }
    if (c.pagamento) { const m = c.pagamento.metodosAceitos || {}, k = c.pagamento.condicoes || {}; const din = dinOnde(c.pagamento); S.pag = { pix: !!m.pix, cartao: !!m.cartao, dinheiro: din.ret, dinEnt: din.ent }; S.dinAuto = c.pagamento.dinheiroEntrega === undefined; S.pix = k.descontoPixPercentual; S.parc = k.parcelasSemJurosMaximas; }
    if (c.letreiroTopo) S.letreiro = { on: c.letreiroTopo.visivel !== false, vel: velLabel(c.letreiroTopo.velocidadePxPorSegundo || 55), msgs: [...(c.letreiroTopo.mensagens || [])] };
    S.ped = { ...S.ped, email: c.checkoutEmail?.ativo ?? true, emailObr: !!(c.checkoutEmail?.ativo ?? true) && !!c.checkoutEmail?.obrigatorio, emailOnl: c.checkoutEmail?.obrigatorioOnline !== false, cpf: c.checkoutCpf?.ativo === true, cpfDica: c.checkoutCpf?.dica || "", item: c.pagamento?.descontoPorItem !== false, estq: c.pagamento?.conferirEstoque !== false, dinDir: c.pagamento?.dinheiroDireto !== false, cupC: c.pagamento?.cupomNoCarrinho !== false }; // CPF: sem a chave = desligado. E-mail: sem a chave no site = ligado e opcional
    if (c.aparencia) S.cores = { ...S.cores, destaque: c.aparencia.corDestaque, comprar: c.aparencia.corBotaoComprar, topo: c.aparencia.corFundoTopo };
    { const de = c.temas?.itens || []; S.temas = { itens: TEMAS_PADRAO.map((p) => { const x = de.find((y) => y.id === p.id); return x ? { ...p, ...x, efeitos: { ...p.efeitos, ...x.efeitos } } : JSON.parse(JSON.stringify(p)); }) }; }
    { const j = c.compreJunto || {}; S.junto = { ativo: j.ativo !== false, vendas: j.vendas === true, titulos: { treino: "", definicao: "", saude: "", ...j.titulos }, kits: (j.kits || []).map((k) => ({ skus: [...k.skus], ativo: k.ativo !== false })) }; } // sem a chave = ligado, sem kit
    { const j = c.janelaDesconto || {}, prim = (c.cupons || []).find((x) => x.primeira && x.ativo !== false); // sem a chave = desligada, com o cupom de primeira compra da loja
      S.janela = { ...JANELA_PADRAO, cupom: prim?.codigo || "", ...j, ativo: j.ativo === true, foto: j.foto || "" }; }
    S.busca = { necessidades: c.busca?.necessidades !== false }; // sem a chave = ligada
    S.polTxt = CFG.rodape?.privacidade || ""; // o texto do ar, enquanto o editor da loja não abriu
    S.lj = undefined; baseLj = ""; // o editor da loja reabre com o que está no site
    baseCfg = fatias(); baseOutros = outros();
  }
  // partes que o painel ainda não publica: se mudarem, avisamos em vez de fingir que foram para o site
  // (banners saíram daqui em 24/12: já publicam por montarLoja, e só abrir o editor trocava S.banners e dava aviso falso)
  const OUTROS = { secoes: "seções da página inicial", ofertas: "ofertas", trans: "transportadoras", ped: "pedido e checkout (fora o e-mail, o CPF, o desconto por item, a conferência do estoque, o cupom no carrinho e o dinheiro)", msgE: "mensagens de entrega" };
  const outros = () => JSON.stringify(Object.keys(OUTROS).map((k) => (k === "ped" && S.ped ? { ...S.ped, email: 0, emailObr: 0, emailOnl: 0, cpf: 0, cpfDica: 0, item: 0, estq: 0, dinDir: 0, cupC: 0, resh: 0, limIp: 0, limTel: 0, limAb: 0, empPix: 0, empCartao: 0, empAviso: 0, empZap: 0, limOk: 0, empOk: 0, empProntas: 0 } : S[k] ?? null)));
  let baseOutros = "", fotoResh = "", fotoLim = "", fotoEmp = "", situInt = {};
  const empTela = () => JSON.stringify({ pix: S.ped.empPix, cartao: S.ped.empCartao, aviso: S.ped.empAviso !== false, zap: S.ped.empZap !== false });
  const limTela = () => JSON.stringify({ ipHora: +S.ped.limIp, telefoneHora: +S.ped.limTel, telefoneAbertos: +S.ped.limAb });
  async function carregarConfig() {
    const nada = () => null;
    const [r, res, int, ol2, lim, emp] = await Promise.all([API("/api/admin/config"), API("/api/admin/ajustes/reserva").catch(nada), API("/api/admin/integracoes").catch(nada), API("/api/admin/olist2").catch(nada), API("/api/admin/ajustes/limites-pedido").catch(nada), API("/api/admin/ajustes/empresas-pagamento").catch(nada)]);
    API("/api/admin/funil-pagamento").then((f) => { S.funil = f; if (!document.activeElement?.matches?.("input,textarea,select")) render(); }).catch(() => {}); // não segura a abertura nem tira o dedo de um campo
    podePublicar = r.publicar;
    S.pgOnline = !!int?.asaas?.ligado; // antes do aplicarConfig: muda onde o dinheiro vale quando ninguém escolheu
    aplicarConfig(r.config);
    if (res) S.ped.resh = fotoResh = String(res.horas);
    S.ped.limOk = !!lim; S.ped.empOk = !!emp; S.ped.empProntas = emp?.prontas || {};
    if (lim) { S.ped.limIp = String(lim.ipHora); S.ped.limTel = String(lim.telefoneHora); S.ped.limAb = String(lim.telefoneAbertos); fotoLim = limTela(); }
    if (emp) { S.ped.empPix = emp.pix; S.ped.empCartao = emp.cartao; S.ped.empAviso = emp.aviso !== false; S.ped.empZap = emp.zap !== false; fotoEmp = empTela(); }
    situInt = { int, ol2 };
    S.temOl = !!(ol2?.token || int?.olist?.conectado); S.olEsc = !!int?.olist?.escrita;
  }
  // produtos: mostrar/esconder, preço, promoção e categoria vão para o site; produto novo e cópia ainda não (o painel avisa)
  const FOTOS_DE = (p) => JSON.stringify([p.fg || [], Object.entries(p.fs || {}).sort(([a], [b]) => (a < b ? -1 : 1))]);
  function montarProdutos() {
    const out = [], naoVao = new Set();
    for (const p of S.produtos || []) {
      const b = baseProd[p.sku], info = real[p.sku];
      if (!b || !info) { naoVao.add("produto novo ou cópia"); continue; }
      const x = { id: info.id };
      if (p.site !== b.site) x.ativo = !!p.site;
      const promo = (v, pr) => (v > 0 && v < pr ? v : null);
      if (promo(p.pp, p.pr) !== promo(b.pp, b.pr)) x.preco_promo = promo(p.pp, p.pr);
      if (p.v) {
        const ordem = p.v.map((v) => v[0]), vh = [...(p.vh || [])].sort();
        if (JSON.stringify(ordem) !== JSON.stringify(b.ordem)) x.ordem = ordem;
        if (JSON.stringify(vh) !== JSON.stringify(b.vh)) x.ocultos = vh;
      }
      if (p.pr !== b.pr) x.preco = p.pr;
      if (p.pr !== b.pr || p.pl !== b.pl) { x.precoDe = p.pl || S.prCentral === "aqui" ? "aqui" : "olist"; x.precoVisto = b.pr; }
      if (p.sub && p.sub !== b.sub) x.categoria = p.sub;
      if (JSON.stringify([...p.ex].sort()) !== JSON.stringify([...b.ex].sort())) x.extras = p.ex; // zero lactose e parecidos
      if ((p.f?.desc || "").trim() && p.f.desc !== b.fdesc) naoVao.add("descrição (ainda não vai para o site pelo painel)");
      if (FOTOS_DE(p) !== b.fotos) x.fotos = { vistas: b.fotos, g: [...p.fg], sabores: Object.fromEntries((p.v || []).map((v) => [v[0], p.fs[v[0]] || null])) };
      if (Object.keys(x).length > 1) out.push(x);
    }
    return { produtos: out, naoVao: [...naoVao] };
  }
  function montarConfig(naoVao = []) {
    const c = CFG, out = {}, erro = (m) => { throw Object.assign(new Error(m), { usuario: true }); };
    const b = JSON.parse(baseCfg), agora = JSON.parse(fatias());
    const mudou = (k) => JSON.stringify(agora[k]) !== JSON.stringify(b[k]);
    if (mudou("cupons")) out.cupons = S.cupons.map((x) => {
      if (x._cfg) { const { somaComPix, ...resto } = x._cfg; return { ...resto, ativo: !!x.on, ...(x.px === false ? { somaComPix: false } : {}) }; }
      const r = x._raw || erro(`Cupom ${x.c}: crie de novo pelo botão Novo cupom.`);
      if (r.t === "frete") erro(`Cupom ${x.c}: cupom de frete grátis ainda não existe no site (regra a definir). Tire esse cupom para publicar.`);
      if (r.lim) erro(`Cupom ${x.c}: o site ainda não controla limite de usos. Tire o limite para publicar.`);
      const o = { codigo: x.c, tipo: r.t === "rs" ? "fixed" : "percent", valor: r.t === "rs" ? Math.round(r.v * 100) : r.v, min: r.r === "min" ? Math.round(r.mn * 100) : null, primeira: r.r === "1a", ativo: !!x.on };
      if (r.ate) o.validade = r.ate;
      if (x.px === false) o.somaComPix = false; // sem o campo = soma com o Pix
      return o;
    });
    if (mudou("faixas") || mudou("loja") || mudou("retirada")) {
      if (mudou("faixas")) out.frete = { ...c.frete, faixasKm: S.faixas.map((f, i) => ({ ...(f._cfg || { id: "faixa-" + (i + 1), prazoTexto: "", visivel: true }), ateKm: +f.km, taxaCentavos: Math.round(f.tx * 100), freteGratisAPartirDeCentavos: f.gr ? Math.round(f.gr * 100) : null, regiaoTexto: f.reg || "" })) };
      if (mudou("loja") || mudou("retirada")) {
        const zap = String(S.loja.zap || "").replace(/\D/g, "");
        out.loja = { ...c.loja, nome: S.loja.nome, whatsappNumero: zap.length >= 12 ? zap : "55" + zap, horarioFuncionamento: S.loja.hor, retiradaAtiva: !!S.retirada };
        if (S.loja.escolhe === false) out.loja.escolherEntrega = false; else delete out.loja.escolherEntrega; // sem a chave = o cliente sempre escolhe
        if (S.loja.end !== b.loja.end || S.loja.cep !== b.loja.cep) out.loja.enderecoRetirada = `${S.loja.end}, CEP ${S.loja.cep}`;
      }
    }
    if (mudou("pag") || mudou("pix") || mudou("parc") || S.ped?.item !== b.item || S.ped?.estq !== b.estq || S.ped?.dinDir !== b.dinDir || S.ped?.cupC !== b.cupC) { out.pagamento = { ...c.pagamento, ...(S.ped?.item !== b.item ? { descontoPorItem: !!S.ped.item } : {}), ...(S.ped?.estq !== b.estq ? { conferirEstoque: !!S.ped.estq } : {}), ...(S.ped?.dinDir !== b.dinDir ? { dinheiroDireto: !!S.ped.dinDir } : {}), ...(S.ped?.cupC !== b.cupC ? { cupomNoCarrinho: !!S.ped.cupC } : {}), metodosAceitos: { ...c.pagamento.metodosAceitos, pix: !!S.pag.pix, cartao: !!S.pag.cartao, dinheiro: !!(S.pag.dinheiro || S.pag.dinEnt) }, condicoes: { ...c.pagamento.condicoes, descontoPixPercentual: +S.pix, parcelasSemJurosMaximas: +S.parc } };
      // só grava a escolha que muda o que já valeria sozinho (senão "entrega" ficaria ligada para sempre ao mexer no Pix)
      const g = out.pagamento, vale = dinOnde(g);
      if (g.metodosAceitos.dinheiro && vale.ret !== !!S.pag.dinheiro) g.dinheiroRetirada = !!S.pag.dinheiro;
      if (g.metodosAceitos.dinheiro && vale.ent !== !!S.pag.dinEnt) g.dinheiroEntrega = !!S.pag.dinEnt;
    }
    if (mudou("letreiro")) out.letreiroTopo = { ...c.letreiroTopo, visivel: !!S.letreiro.on, mensagens: S.letreiro.msgs.map((m) => (typeof m === "string" ? m : m.t)), velocidadePxPorSegundo: S.letreiro.vel === b.letreiro.vel ? c.letreiroTopo.velocidadePxPorSegundo : VEL[S.letreiro.vel] };
    if (JSON.stringify([S.ped?.email, S.ped?.emailObr, S.ped?.emailOnl]) !== JSON.stringify(b.email)) out.checkoutEmail = { ...(c.checkoutEmail || {}), ativo: !!S.ped.email, obrigatorio: !!S.ped.email && !!S.ped.emailObr, obrigatorioOnline: S.ped.emailOnl !== false };
    if (mudou("cpf")) out.checkoutCpf = { ativo: !!S.ped.cpf, ...(String(S.ped.cpfDica || "").trim() ? { dica: String(S.ped.cpfDica).trim() } : {}) };
    if (mudou("cores")) out.aparencia = { ...c.aparencia, corDestaque: S.cores.destaque, corBotaoComprar: S.cores.comprar, corFundoTopo: S.cores.topo };
    if (mudou("temas")) {
      for (const x of S.temas.itens) if (x.modo === "datas" && !(x.de && x.ate && x.de <= x.ate)) erro("Tema por data: confira o começo e o fim.");
      out.temas = S.temas;
    }
    if (mudou("junto")) out.compreJunto = { ativo: !!S.junto.ativo, vendas: !!S.junto.vendas, titulos: { ...S.junto.titulos }, kits: S.junto.kits.map((k) => ({ skus: [...k.skus], ativo: !!k.ativo })) };
    if (S.janela.ativo && (mudou("janela") || S.polTxt) && !String((S.lj ? S.lj.rod.rodape.priv : S.polTxt) || "").trim()) erro("Para mostrar a janela de desconto, escreva a política de privacidade em Aparência > Rodapé."); // também se apagar o texto com ela ligada
    if (mudou("janela")) {
      const j = S.janela, cp = S.cupons.find((x) => x.c === j.cupom);
      if (j.ativo && !j.frase) erro("Janela de desconto: escreva a frase.");
      if (j.ativo && (!cp || !cp.on)) erro("Janela de desconto: escolha um cupom ligado.");
      out.janelaDesconto = { ativo: !!j.ativo, segundos: +j.segundos, voltaDias: +j.voltaDias, cupom: j.cupom, frase: j.frase, letreiro: j.letreiro, email: j.email !== false, ...(j.foto ? { foto: j.foto } : {}) };
    }
    if (mudou("busca")) out.busca = { necessidades: !!S.busca.necessidades };
    montarLoja(out, naoVao, erro);
    return out;
  }
  let publicando = false;
  // enquanto publica, não deixa mexer (o que mudasse agora seria trocado pelo que acabou de ir para o site)
  // Toque era recusado, mas campo de texto e lista ainda aceitavam: o que se digitava sumia sem aviso quando a loja era relida (28/12).
  // inert = nada dentro recebe foco, letra nem toque; não muda a aparência. O toque cai fora dele e mostra o aviso abaixo.
  let travas = 0;
  const travar = (n) => { travas += n; for (const id of ["main", "layer"]) document.getElementById(id).inert = travas > 0; };
  const comTrava = async (f) => { travar(1); try { return await f(); } finally { travar(-1); } };
  document.addEventListener("click", (ev) => { if (travas && ev.target.closest && !ev.target.closest("#rl-faixa")) { ev.preventDefault(); ev.stopImmediatePropagation(); toast("Aguarde: publicando no site..."); } }, true);
  // ===== Publicar (24/12, Fernando: "uma forma melhor de fazer isso"): faixa com o estado, rascunho no aparelho, resumo e aviso de "já está no ar" =====
  const PN = window.__painel;
  const ROT = { cupons: "Cupons", frete: "Frete", loja: "Dados da loja", pagamento: "Formas de pagamento", letreiroTopo: "Letreiro", aparencia: "Cores", checkoutEmail: "E-mail no checkout", checkoutCpf: "CPF no checkout", bannersCampanha: "Banners do topo", bannersMeio: "Banners do meio da página", marcas: "Marcas", temas: "Temas da loja", compreJunto: "Compre junto", janelaDesconto: "Janela de desconto", busca: "Busca", botaoWhatsapp: "Botão do WhatsApp", rodape: "Rodapé", faixaBeneficios: "Faixa de benefícios", bannersParceria: "Parcerias", objetivos: "Objetivos" };
  const hm = (ms) => { const d = new Date(ms), h = d.toLocaleTimeString("pt-BR", { hour: "2-digit", minute: "2-digit" }); return d.toDateString() === new Date().toDateString() ? h : d.toLocaleDateString("pt-BR", { day: "2-digit", month: "2-digit" }) + " às " + h; };
  const guarda = (k, v) => { try { v === undefined ? localStorage.removeItem(k) : localStorage.setItem(k, JSON.stringify(v)); return true; } catch { return false; } };
  const le = (k) => { try { return JSON.parse(localStorage.getItem(k)); } catch { return null; } };

  // ---------- resumo: o que muda na loja, em português, com o que some em destaque ----------
  function resumir(config, produtos) {
    const some = [], forte = [], partes = [];
    const parte = (t) => { const L = []; partes.push({ t, L }); return { de: (r, a, d) => L.push({ r, a, d }), txt: (d) => L.push({ d }), n: () => L.length }; };
    const sn = (v) => (v ? "ligado" : "desligado");
    const campos = (P, a, d, lista) => { for (const [k, r, f = (x) => x || "(vazio)"] of lista) if (JSON.stringify(a?.[k]) !== JSON.stringify(d?.[k]) && f(a?.[k]) !== f(d?.[k])) P.de(r, f(a?.[k]), f(d?.[k])); };
    // liga e desliga: o que some vai para o destaque
    const olho = (P, a, d, nome) => { if (!!a === !!d) return; if (d) P.txt(`${nome}: volta a aparecer na loja`); else some.push(nome); }; // o que some aparece só no destaque, sem repetir embaixo
    const lista = (P, a, d, { id, nome, on, ver }) => {
      const A = new Map(a.map((x) => [id(x), x])), D = new Map(d.map((x) => [id(x), x]));
      for (const x of d) { const y = A.get(id(x)); if (!y) P.txt(`Novo: ${nome(x)}${on(x) ? "" : " (desligado, não aparece na loja)"}`); else { olho(P, on(y), on(x), nome(x)); ver?.(y, x); } }
      for (const y of a) if (!D.has(id(y))) { if (on(y)) some.push(`${nome(y)} (excluído)`); else P.txt(`Excluído: ${nome(y)}`); }
      const oa = a.map(id).filter((k) => D.has(k)), od = d.map(id).filter((k) => A.has(k));
      if (oa.join("|") !== od.join("|")) P.txt("Ordem alterada");
    };
    for (const [k, d] of Object.entries(config)) {
      const P = parte(ROT[k] || k), antesSome = some.length, a = CFG[k] || { bannersMeio: MEIO_PADRAO, marcas: MARCAS_PADRAO, temas: { itens: TEMAS_PADRAO }, cupons: [] }[k] || {};
      if (k === "letreiroTopo") {
        olho(P, a.visivel !== false, d.visivel, "O letreiro do topo");
        const x = a.mensagens || [], y = d.mensagens;
        if (x.length === y.length && [...x].sort().join("\n") === [...y].sort().join("\n")) { if (x.join("\n") !== y.join("\n")) P.txt("Ordem das mensagens alterada"); }
        else if (x.length === y.length) y.forEach((m, i) => m !== x[i] && P.de(`Mensagem ${i + 1}`, x[i], m));
        else { for (const m of y) if (!x.includes(m)) P.txt(`Mensagem nova: ${m}`); for (const m of x) if (!y.includes(m)) P.txt(`Mensagem tirada: ${m}`); }
        campos(P, a, d, [["velocidadePxPorSegundo", "Velocidade", (v) => velLabel(v || 55)]]);
      } else if (k === "cupons") lista(P, a, d, { id: (x) => x.codigo, nome: (x) => `cupom ${x.codigo}`, on: (x) => x.ativo !== false, ver: (y, x) => campos(P, y, x, [["somaComPix", `Cupom ${x.codigo}`, (v) => (v === false ? "não soma com o Pix" : "soma com o Pix")]]) });
      else if (k === "frete") {
        const f = (x) => `até ${String(x.ateKm).replace(".", ",")} km: ${reais(x.taxaCentavos ?? 0)}${x.freteGratisAPartirDeCentavos ? ", grátis a partir de " + reais(x.freteGratisAPartirDeCentavos) : ""}${x.regiaoTexto ? " (" + x.regiaoTexto + ")" : ""}`;
        lista(P, a.faixasKm || [], d.faixasKm, { id: (x) => x.id, nome: (x) => "faixa de frete " + f(x), on: () => true, ver: (y, x) => f(y) !== f(x) && P.de("Faixa", f(y), f(x)) });
      } else if (k === "loja") { campos(P, a, d, [["nome", "Nome"], ["whatsappNumero", "WhatsApp dos pedidos", foneLoja], ["horarioFuncionamento", "Horário"], ["enderecoRetirada", "Endereço"]]); olho(P, a.retiradaAtiva !== false, d.retiradaAtiva, "Retirada na loja"); const es = (x) => (x?.escolherEntrega === false ? "já vem marcada" : "o cliente sempre escolhe"); if (es(a) !== es(d)) P.de("Entrega ou retirada", es(a), es(d)); }
      else if (k === "pagamento") {
        for (const [m, n] of [["pix", "Pix"], ["cartao", "Cartão"]]) olho(P, a.metodosAceitos?.[m], d.metodosAceitos[m], `Pagamento em ${n}`);
        { const x = dinOnde(a), y = dinOnde(d); olho(P, x.ret, y.ret, "Dinheiro na retirada"); olho(P, x.ent, y.ent, "Dinheiro na entrega"); }
        campos(P, a.condicoes, d.condicoes, [["descontoPixPercentual", "Desconto no Pix e no dinheiro", (v) => (+v ? v + "%" : "sem desconto")], ["parcelasSemJurosMaximas", "Parcelas sem juros", (v) => v + "x"]]);
        campos(P, a, d, [["descontoPorItem", "Desconto por item no pedido", (v) => sn(v !== false)], ["conferirEstoque", "Conferir estoque ao enviar", (v) => sn(v !== false)], ["dinheiroDireto", "Pedido em dinheiro direto para o painel", (v) => sn(v !== false)], ["cupomNoCarrinho", "Cupom no carrinho", (v) => sn(v !== false)]]);
      } else if (k === "aparencia") campos(P, a, d, [["corDestaque", "Cor de destaque"], ["corBotaoComprar", "Cor do botão Comprar"], ["corFundoTopo", "Cor do topo"]]);
      else if (k === "checkoutEmail") { olho(P, a.ativo ?? true, d.ativo, "Campo de e-mail"); campos(P, a, d, [["obrigatorio", "E-mail obrigatório", sn], ["obrigatorioOnline", "E-mail obrigatório no pagamento online", sn]]); }
      else if (k === "checkoutCpf") { olho(P, a.ativo, d.ativo, "Campo de CPF"); campos(P, a, d, [["dica", "Texto de ajuda"]]); }
      else if (k === "bannersCampanha" || k === "bannersMeio") {
        lista(P, a.banners || (Array.isArray(a) ? a : []), d.banners || d, { id: (x) => x.id, nome: (x) => `banner "${x.title}"`, on: (x) => x.visible !== false, ver: (y, x) => {
          campos(P, y, x, [["title", "Nome do banner"], ["subtitle", `Texto de "${x.title}"`], ["buttonText", `Botão de "${x.title}"`]]);
          if (y.arteDesktop !== x.arteDesktop || (y.arteMobile || "") !== (x.arteMobile || "")) P.txt(`Imagem nova em "${x.title}"`);
          if (!!y.showText !== !!x.showText) P.txt(`"${x.title}": texto por cima ${sn(x.showText)}`);
          if ([y.destinationType, y.destinationValue || "", y.destinationFlavor || ""].join("|") !== [x.destinationType, x.destinationValue || "", x.destinationFlavor || ""].join("|")) P.txt(`"${x.title}" passa a abrir ${x.destinationType === "produto" ? S.produtos.find((p) => p.sku === skuDeId(x.destinationValue))?.n || "outro produto" : "outra página"}`);
        } });
        if (k === "bannersCampanha") campos(P, a, d, [["rotacaoSegundos", "Troca de banner", (v) => (v || 5) + " segundos"]]);
      } else if (k === "marcas") {
        olho(P, a.carrossel !== false, d.carrossel, "Faixa de marcas"); olho(P, a.menu !== false, d.menu, "Marcas no menu"); campos(P, a, d, [["velocidadePxPorSegundo", "Velocidade", velMarca], ["titulo", "Título"], ["esconder", "Marcas escondidas", (v) => (v || []).join(", ") || "nenhuma"]]);
        lista(P, a.itens || [], d.itens || [], { id: (x) => x.marca, nome: (x) => `marca ${x.marca}`, on: (x) => x.visivel !== false, ver: (y, x) => (y.logo !== x.logo || y.fundo !== x.fundo) && P.txt(`Logo ou cor nova em ${x.marca}`) });
      } else if (k === "temas") {
        const quando = (x) => (x.modo === "agora" ? "ligado agora" : x.modo === "datas" ? `de ${ddmm(x.de)} a ${ddmm(x.ate)}` : "desligado");
        for (const x of d.itens) {
          const y = (a.itens || []).find((z) => z.id === x.id) || TEMAS_PADRAO.find((z) => z.id === x.id), n = TEMAS[x.id].n;
          if (quando(y) !== quando(x)) P.de(`Tema ${n}`, quando(y), quando(x));
          campos(P, y, x, [["frase", `Frase do tema ${n}`]]);
          for (const [e, l] of TEMAS[x.id].ef) if ((y.efeitos?.[e] !== false) !== (x.efeitos[e] !== false)) P.txt(`${n}, ${l.toLowerCase()}: ${sn(x.efeitos[e])}`);
        }
      } else if (k === "busca") P.txt(`Busca por necessidade: ${sn(d.necessidades)}`);
      else if (k === "janelaDesconto") {
        olho(P, a.ativo === true, d.ativo, "A janela de desconto");
        const y = { ...JANELA_PADRAO, cupom: "", ...a };
        campos(P, y, d, [["segundos", "Tempo navegando", (v) => v + " segundos"], ["voltaDias", "Quem fechou vê de novo", (v) => `depois de ${v} dias`], ["cupom", "Cupom da janela"], ["frase", "Frase da janela"], ["letreiro", "Frase do letreiro com a janela ligada"], ["email", "Pedir o e-mail", sn]]);
        if ((a.foto || "") !== (d.foto || "")) P.txt("Foto nova na janela");
      }
      else if (k === "rodape") {
        olho(P, a.visivel !== false, d.visivel, "O rodapé");
        campos(P, a, d, [["cnpj", "CNPJ"], ["razaoSocial", "Razão social"], ["instagram", "Instagram"], ["sobre", "Frase sobre a loja"], ["trocas", "Trocas e devoluções"], ["privacidade", "Política de privacidade"],
          ["mostrarEndereco", "Endereço no rodapé", (v) => sn(v !== false)], ["mostrarHorario", "Horário no rodapé", (v) => sn(v !== false)], ["mostrarPagamento", "Formas de pagamento no rodapé", (v) => sn(v !== false)]]);
      } else if (k === "botaoWhatsapp") olho(P, a.visivel === true, d.visivel, "O botão flutuante do WhatsApp");
      else if (k === "compreJunto") {
        olho(P, a.ativo !== false, d.ativo, "Compre junto na página do produto");
        if ((a.vendas === true) !== d.vendas) P.txt(`Sugerir pelo que os clientes compram juntos: ${sn(d.vendas)}`);
        campos(P, a.titulos || {}, d.titulos, [["treino", "Título de treino", (v) => v || "padrão"], ["definicao", "Título de definição", (v) => v || "padrão"], ["saude", "Título de saúde", (v) => v || "padrão"]]);
        const nomeKit = (x) => "kit " + x.skus.map((s) => S.produtos.find((p) => p.sku === s)?.n || s).join(" + ");
        lista(P, a.kits || [], d.kits, { id: (x) => x.skus.join("|"), nome: nomeKit, on: (x) => x.ativo !== false, ver: () => {} });
      } else if (k === "faixaBeneficios") { olho(P, a.visivel !== false, d.visivel, "Faixa de benefícios"); campos(P, a, d, [["textoEntrega", "Entrega"], ["textoPagamento", "Pagamento"], ["textoRetirada", "Retirada"]]); }
      else if (k === "bannersParceria") lista(P, a, d, { id: (x) => x.id, nome: (x) => `parceria "${x.titulo}"`, on: (x) => x.visivel !== false, ver: (y, x) => campos(P, y, x, [["eyebrow", "Texto de cima"], ["titulo", "Título"], ["botao", "Botão"], ["mensagemWhatsapp", "Mensagem do WhatsApp"]]) });
      else if (k === "objetivos") lista(P, a, d, { id: (x) => x.chave, nome: (x) => `objetivo "${x.rotulo}"`, on: () => true, ver: (y, x) => campos(P, y, x, [["rotulo", "Nome"], ["descricao", `Texto de ${x.rotulo}`]]) });
      if (!P.n() && some.length === antesSome) P.txt("Alterado");
    }
    if (produtos.length) {
      const P = parte(produtos.length === 1 ? "Produto" : `Produtos (${produtos.length})`);
      for (const x of produtos) {
        const p = S.produtos.find((y) => real[y.sku]?.id === x.id), b = baseProd[p.sku], n = p.n;
        if ("ativo" in x) olho(P, b.site, x.ativo, n);
        if ("preco" in x) {
          P.de(`Preço · ${n}`, reais(b.pr), reais(x.preco));
          const m = Math.round(((x.preco - b.pr) / b.pr) * 100); // 12,99 no lugar de 119,99
          if (Math.abs(m) >= 30) forte.push(`${n}: de ${reais(b.pr)} para ${reais(x.preco)} (${m > 0 ? "+" : "−"}${Math.abs(m)}%)`);
        }
        if ("precoDe" in x && (x.precoDe === "aqui") !== b.pl) P.txt(x.precoDe === "aqui" ? `${n}: preço definido aqui, o Olist não troca` : `${n}: preço volta a seguir o Olist`);
        if ("preco_promo" in x) P.de(`Promoção · ${n}`, b.pp > 0 && b.pp < b.pr ? reais(b.pp) : "sem promoção", x.preco_promo ? reais(x.preco_promo) : "sem promoção");
        if ("categoria" in x) P.txt(`${n}: mudou de categoria`);
        if ("extras" in x) for (const [k, l] of (S.catsLoja || []).flatMap((c) => c[3] || [])) if (x.extras.includes(k) !== b.ex.includes(k)) P.txt(x.extras.includes(k) ? `${n}: marcado como ${l}` : `${n}: deixa de ser ${l}`);
        if ("fotos" in x) {
          const [ag, as] = JSON.parse(b.fotos), g = x.fotos.g, A = Object.fromEntries(as), nov = g.filter((f) => !ag.includes(f)).length, tir = ag.filter((f) => !g.includes(f)).length, fts = (q, a, d) => `${q} ${q > 1 ? a : d}`;
          const L = nov ? [fts(nov, "fotos novas", "foto nova")] : [];
          if (tir) some.push(`${fts(tir, "fotos", "foto")} de ${n}`);
          if (!ag.length) L.push(`ganha a primeira foto${x.ativo ?? b.site ? " e pode passar a aparecer na loja" : ""}`);
          else if (ag[0] !== g[0]) L.push("capa nova");
          if (ag.length && ag.filter((f) => g.includes(f)).join("|") !== g.filter((f) => ag.includes(f)).join("|")) L.push("ordem das fotos");
          const sb = Object.keys(x.fotos.sabores).filter((s) => (A[s] || null) !== x.fotos.sabores[s]);
          if (sb.length) L.push(`foto de ${sb.join(", ")}`);
          if (L.length) P.txt(`${n}: ${L.join("; ")}`);
        }
        if ("ordem" in x) P.txt(`${n}: ordem dos sabores`);
        for (const s of (x.ocultos || []).filter((s) => !b.vh.includes(s))) some.push(`${n}, sabor ${s}`);
        for (const s of x.ocultos ? b.vh.filter((s) => !x.ocultos.includes(s)) : []) P.txt(`${n}: sabor ${s} volta a aparecer`);
      }
    }
    return { some, forte, partes: partes.filter((x) => x.L.length) };
  }
  const maiusc = (s) => s.charAt(0).toUpperCase() + s.slice(1);
  function telaResumo({ some, forte, partes }, naoVao) {
    const aviso = (t, L) => (L.length ? `<div class="rl-some" role="alert"><b>${t}</b><ul>${L.slice(0, 12).map((s) => `<li>${esc(maiusc(s))}</li>`).join("")}${L.length > 12 ? `<li>e mais ${L.length - 12}</li>` : ""}</ul></div>` : "");
    const MAX = 60; let n = 0;
    const linha = (l) => (n++ >= MAX ? "" : l.r ? `<p><small>${esc(maiusc(l.r))}</small><del>${esc(l.a)}</del><br><ins>${esc(l.d)}</ins></p>` : `<p>${esc(maiusc(l.d))}</p>`);
    const corpo = partes.map((x) => `<div class="rl-mud"><h3>${esc(x.t)}</h3>${x.L.map(linha).join("")}</div>`).join("");
    PN.sheet("Conferir e publicar", `<div class="sbody">${aviso("Atenção: vai sumir da loja", some)}${aviso("Confira: preço mudou muito", forte)}${corpo}${n > MAX ? `<p class="sub">E mais ${n - MAX} mudanças.</p>` : ""}${naoVao.length ? `<div class="rl-fora"><b>Não vai para o site pelo painel:</b> ${esc(naoVao.join(", "))}.</div>` : ""}</div>`,
      `<button class="btn t" data-pubdesc>Descartar</button><span style="flex:1"></span><button class="btn s" data-close>Voltar</button><button class="btn p" data-pubok>${some.length || forte.length ? "Publicar mesmo assim" : "Publicar"}</button>`);
  }

  /** Não dá para publicar assim: diz o motivo e deixa descartar. */
  const telaImpede = (m) => PN.sheet("Ainda não dá para publicar", `<div class="sbody"><p style="margin:0">${esc(m)}</p></div>`, '<button class="btn t" data-pubdesc>Descartar</button><span style="flex:1"></span><button class="btn p" data-close>Entendi</button>');

  /** Pergunta antes de descartar, dizendo o que se perde. Vale para o Descartar da faixa e o das janelas (30/12, Fernando: "se eu quiser cancelar, como é que eu faço?"). */
  function telaDescartar() {
    const L = [...new Set(S.pend.map((x) => maiusc(String(x).replace(/^Loja: /, ""))))].reverse();
    PN.sheet("Descartar as mudanças?", `<div class="sbody"><p style="margin:0 0 10px">A loja continua como está. Isto ainda não foi publicado e vai se perder:</p><ul style="margin:0;padding-left:18px">${L.slice(0, 8).map((x) => `<li style="margin:4px 0">${esc(x)}</li>`).join("")}${L.length > 8 ? `<li>e mais ${L.length - 8}</li>` : ""}</ul></div>`,
      '<button class="btn s" data-close>Continuar editando</button><span style="flex:1"></span><button class="btn p" style="background:#b42324" data-pubdescok>Descartar tudo</button>');
  }

  // ---------- rascunho: a mudança não publicada fica guardada neste aparelho (recarregar ou fechar não perde) ----------
  const RASCUNHO = "rl-rascunho-loja"; let quem = "", tRasc = 0;
  const PARTES_RASC = { email: "e-mail no checkout", cpf: "CPF no checkout", item: "desconto por item", estq: "conferência do estoque", dinDir: "pedido em dinheiro direto", cupC: "cupom no carrinho", cupons: "cupons", faixas: "frete", retirada: "retirada", pix: "desconto do Pix", parc: "parcelas", pag: "formas de pagamento", letreiro: "letreiro", loja: "dados da loja", cores: "cores", temas: "temas da loja", junto: "Compre junto", janela: "Janela de desconto", busca: "busca por necessidade" };
  /** true = tudo que está na tela para publicar ficou guardado. */
  function guardarRascunho() {
    clearTimeout(tRasc);
    if (!CFG || !quem || publicando || !S.pend.length) return false;
    const mp = montarProdutos();
    const r = { v: 1, quem, em: Date.now(), pend: S.pend.slice(-20), baseCfg, agora: fatias(), est: { cupons: S.cupons, faixas: S.faixas, retirada: S.retirada, pix: S.pix, parc: S.parc, pag: S.pag, letreiro: S.letreiro, loja: S.loja, cores: S.cores, temas: S.temas, junto: S.junto, janela: S.janela, busca: S.busca },
      ped: { email: S.ped.email, emailObr: S.ped.emailObr, emailOnl: S.ped.emailOnl, cpf: S.ped.cpf, cpfDica: S.ped.cpfDica, item: S.ped.item, estq: S.ped.estq, dinDir: S.ped.dinDir, cupC: S.ped.cupC },
      ...(S.lj && baseLj && (MAPA_LJ(S.lj) !== baseLj || RESTO_LJ(S.lj) !== baseLjResto) ? { lj: S.lj, baseLj, baseLjResto } : {}),
      prods: mp.produtos.map((x) => { const p = S.produtos.find((y) => real[y.sku]?.id === x.id); return { ...x, sku: p.sku, base: baseProd[p.sku] }; }) };
    if (guarda(RASCUNHO, r)) return !mp.naoVao.length && outros() === baseOutros;
    // não coube no aparelho (imagem grande): guarda sem as imagens; se nem assim, apaga, para nunca voltar um rascunho mais velho que a tela
    const semImg = JSON.parse(JSON.stringify(r, (k, v) => (typeof v === "string" && v.startsWith("data:") ? "" : v)));
    if (!guarda(RASCUNHO, { ...semImg, semImagem: true })) guarda(RASCUNHO);
    return false;
  }
  const limparRascunho = () => { clearTimeout(tRasc); guarda(RASCUNHO); };
  for (const ev of ["input", "change", "click"]) document.addEventListener(ev, () => { if (S.pend.length) { clearTimeout(tRasc); tRasc = setTimeout(guardarRascunho, 300); } });
  addEventListener("pagehide", () => guardarRascunho());
  document.addEventListener("visibilitychange", () => { if (document.visibilityState === "hidden") guardarRascunho(); });
  /** Põe de volta na lista de produtos as mudanças que ainda não foram publicadas (rascunho, ou lista relida do servidor no meio da edição). */
  function porProdutos(lista) {
    const fora = [], igual = (a, b) => JSON.stringify(a) === JSON.stringify(b); let voltou = 0;
    for (const x of lista) {
      const p = S.produtos.find((y) => y.sku === x.sku), b = baseProd[x.sku];
      if (!p || !b || !igual({ ...b, ...(x.base.fotos === undefined ? { fotos: undefined } : {}), ...(x.base.pl === undefined ? { pl: undefined } : {}) }, x.base)) { fora.push(p?.n || x.sku); continue; }
      if (x.fotos?.g.includes("") && Object.keys(x).every((k) => ["id", "sku", "base", "fotos"].includes(k))) continue; // só as fotos, e elas não couberam: nada voltou
      if ("ativo" in x) p.site = x.ativo;
      if ("preco" in x) p.pr = x.preco;
      if ("precoDe" in x) p.pl = x.precoDe === "aqui";
      if ("preco_promo" in x) p.pp = x.preco_promo ?? 0;
      if ("categoria" in x) p.sub = x.categoria;
      if ("extras" in x) p.ex = x.extras;
      if ("ocultos" in x) p.vh = x.ocultos;
      if ("fotos" in x) { // rascunho que não coube no aparelho volta sem as imagens: aí as fotos ficam como estão na loja
        if (!x.fotos.g.includes("")) { p.fg = x.fotos.g; p.fs = Object.fromEntries(Object.entries(x.fotos.sabores).filter(([, f]) => f)); S.ftCapa(p); }
      }
      if ("ordem" in x) { const de = x.ordem.map((n) => p.v.findIndex((v) => v[0] === n)); for (const k of ["v", "ean", "vsku"]) if (Array.isArray(p[k])) p[k] = de.map((i) => p[k][i]); }
      voltou++;
    }
    return { voltou, fora };
  }
  /** Ao abrir: volta só o que não mudou na loja nesse meio tempo (o que alguém publicou depois vale mais que o rascunho). */
  function voltarRascunho() {
    const r = le(RASCUNHO); if (!r) return;
    if (r.v !== 1 || r.quem !== quem || Date.now() - r.em > 7 * 864e5) return limparRascunho();
    const antes = JSON.parse(r.baseCfg), feito = JSON.parse(r.agora), hoje = JSON.parse(baseCfg), fora = []; let voltou = 0;
    const igual = (a, b) => JSON.stringify(a) === JSON.stringify(b);
    const vai = Object.keys(PARTES_RASC).filter((k) => { if (igual(antes[k], feito[k])) return false; if (igual(antes[k], hoje[k])) return true; if (!igual(feito[k], hoje[k])) fora.push(PARTES_RASC[k]); return false; });
    if (r.lj) {
      PN.V.vitrine(); // monta o editor com o que está no site, para comparar com o de quando o rascunho foi feito
      if (baseLj === r.baseLj && baseLjResto === r.baseLjResto) {
        const L = vai.includes("letreiro") ? r.lj.cab.letreiro : S.lj.cab.letreiro, C = vai.includes("cores") ? r.lj.tema.cores : S.lj.tema.cores;
        S.lj = r.lj; S.lj.cab.letreiro = L; S.lj.tema.cores = C; S.letreiro = L; S.cores = C; voltou++;
        const b = S.lj.home.find((s) => s.tipo === "banners"); if (b) S.banners = b.cfg.itens;
      } else { fora.push("editor da loja"); S.lj = undefined; baseLj = ""; }
    }
    for (const k of vai) {
      if (k === "email") Object.assign(S.ped, { email: r.ped.email, emailObr: r.ped.emailObr, emailOnl: r.ped.emailOnl !== false });
      else if (k === "cpf") Object.assign(S.ped, { cpf: r.ped.cpf, cpfDica: r.ped.cpfDica });
      else if (k === "item" || k === "estq" || k === "dinDir" || k === "cupC") S.ped[k] = r.ped[k];
      else if (!(S.lj && (k === "letreiro" || k === "cores"))) S[k] = r.est[k];
      voltou++;
    }
    { const v = porProdutos(r.prods || []); voltou += v.voltou; fora.push(...v.fora); }
    if (voltou) { S.pend = r.pend; toast(`Suas mudanças de ${hm(r.em)} voltaram. Falta publicar.`); } else limparRascunho();
    if (r.semImagem) alert(`As imagens novas eram grandes demais para ficar guardadas neste aparelho. ${voltou ? "As outras mudanças voltaram; escolha" : "Escolha"} as imagens de novo antes de publicar.`);
    if (fora.length) alert(`Mudou na loja depois do seu rascunho de ${hm(r.em)}, então vale o que está na loja: ${[...new Set(fora)].join(", ")}. ${voltou ? "O resto do rascunho voltou." : ""}`);
  }

  /** Rascunho com defeito (ou de uma versão antiga) não pode travar o painel: apaga, avisa uma vez e volta ao que está na loja. */
  async function abrirRascunho() {
    try { voltarRascunho(); } catch {
      limparRascunho(); S.pend = []; await carregarConfig(); await carregar();
      alert("Não consegui recuperar as mudanças que estavam guardadas neste aparelho. O painel está igual à loja.");
    }
  }

  // ---------- depois de publicar: acompanha até chegar à loja que o cliente abre ----------
  const ENVIO = "rl-envio-loja", LIMITE = 20 * 60_000; let envio = le(ENVIO), tEnvio = 0;
  // zero lactose e parecidos moram na configuração da loja, não no produto: confere essa parte também
  const comecarEnvio = (config, produtos) => { envio = { em: Date.now(), config: [...Object.keys(config), ...(produtos.some((x) => "extras" in x) ? ["subcategoriasExtrasPorSku"] : [])], produtos: produtos.map((x) => x.id) }; guarda(ENVIO, envio); acompanhar(); };
  async function acompanhar() {
    clearTimeout(tEnvio); if (!envio) return;
    if (envio.chegou ? Date.now() - envio.chegou > 60_000 : Date.now() - envio.em > 12 * 36e5) { envio = null; guarda(ENVIO); return desenharBarra(); }
    if (!envio.chegou && document.visibilityState === "visible") {
      const este = envio, r = await API(`/api/admin/site/chegou?config=${este.config.join(",")}&produtos=${este.produtos.join(",")}`).catch(() => null);
      if (envio !== este) return; // publicou de novo enquanto conferia
      if (r?.chegou) { envio.chegou = Date.now(); guarda(ENVIO, envio); toast("Já está no ar. Os clientes já veem a mudança."); }
    }
    desenharBarra(); tEnvio = setTimeout(acompanhar, envio.chegou ? 61_000 : Date.now() - envio.em > LIMITE ? 120_000 : 15_000);
  }
  document.addEventListener("visibilitychange", () => { if (document.visibilityState === "visible" && envio) acompanhar(); });

  // ---------- a faixa ----------
  const LOJA_TELAS = ["vitrine", "cadastrar", "vendas", "produtos", "mais"]; // onde o envio aparece. Sem nada para publicar nem a caminho, a faixa some (Fernando, 24/12)
  let ondeBarra = [0, 0, ""];
  const desenharBarra = () => window.__pubBarra(S.pend.length, ondeBarra[1], ondeBarra[2]);
  window.__pubBarra = (n, bad, tela) => {
    ondeBarra = [n, bad, tela];
    const el = document.getElementById("pub"), tx = document.getElementById("pubTxt"), go = document.getElementById("pubGo"), ver = document.getElementById("pubPrev"), dis = document.getElementById("pubDis"); if (!el || !CFG) return false;
    const mostra = publicando || n || bad || (envio && LOJA_TELAS.includes(tela));
    el.classList.toggle("hide", !mostra); document.body.classList.toggle("haspub", !!mostra);
    const diz = (i, t, s) => { const h = `${i}<span>${esc(t)}<small>${esc(s)}</small></span>`; if (tx._h !== h) { tx._h = h; tx.innerHTML = h; } };
    if (publicando) diz('<i class="ev"></i>', "Publicando...", "Não feche o painel");
    else if (bad) diz('<i class="pd">!</i>', "Corrija o campo destacado", "Nada que quebre a compra é publicado");
    else if (n) diz('<i class="pd">!</i>', "Falta publicar", String(S.pend.at(-1) || "").replace(/^Loja: /, "").replace(/^./, (c) => c.toUpperCase()));
    else if (envio?.chegou) diz("<i>✓</i>", "Já está no ar", `Publicado às ${hm(envio.em)}`);
    else if (envio) Date.now() - envio.em > LIMITE ? diz('<i class="pd">!</i>', "Demorando mais que o normal", `Publicado às ${hm(envio.em)}. A loja segue na versão anterior`) : diz('<i class="ev"></i>', "Enviando para a loja", "Leva alguns minutos");
    ver.textContent = "Ver"; ver.setAttribute("aria-label", "Ver como fica na loja");
    if (!publicando) { go.disabled = !!bad || !n; go.textContent = "Publicar"; go.style.display = n || bad ? "" : "none"; }
    dis.style.display = !publicando && n ? "" : "none";
    return true;
  };

  function preparar() {
    const atuais = JSON.parse(outros()), naoVao = Object.keys(OUTROS).filter((k, i) => JSON.stringify(atuais[i]) !== JSON.stringify(JSON.parse(baseOutros)[i])).map((k) => OUTROS[k]);
    let config;
    try { config = montarConfig(naoVao); } catch (e) { telaImpede(e.message); return null; }
    const mp = montarProdutos(); naoVao.push(...mp.naoVao);
    return { config, produtos: mp.produtos, naoVao };
  }
  document.addEventListener("click", async (ev) => {
    const b = ev.target.closest?.("#pubGo,#pubDis,[data-pubdesc],[data-pubdescok],[data-pubok]");
    if (!b || !CFG) return;
    ev.preventDefault(); ev.stopImmediatePropagation();
    if (b.id === "pubDis" || b.dataset.pubdesc !== undefined) { document.activeElement?.blur?.(); return telaDescartar(); }
    if (b.dataset.pubdescok !== undefined) { // descartar: volta ao que está no site (a prévia voltaria para os exemplos)
      PN.closeSheet();
      aplicarConfig(CFG); S.pend = []; limparRascunho(); await carregar().catch(() => {}); render(); toast("Alterações descartadas"); return;
    }
    // no iPhone, tocar no botão não tira o cursor do campo: fecha o campo antes, para o que foi digitado entrar nesta publicação
    if (b.id === "pubGo") { document.activeElement?.blur?.(); if (b.disabled) return; }
    const x = preparar(); if (!x) return;
    const { config, produtos, naoVao } = x;
    if (!Object.keys(config).length && !produtos.length) {
      if (naoVao.length) return telaImpede(`Estas mudanças ainda não vão para o site pelo painel: ${naoVao.join(", ")}. Use Descartar para voltar ao que está na loja.`);
      PN.closeSheet(); S.pend = []; limparRascunho(); render(); return toast("Nada para publicar: está igual à loja."); // mudou e voltou ao que era
    }
    if (b.id === "pubGo") return telaResumo(resumir(config, produtos), naoVao);
    if (!podePublicar) return alert("Para publicar no site falta a chave do GitHub (passo a passo no chat). Suas mudanças continuam aqui até você publicar ou descartar.");
    PN.closeSheet(); publicando = true; travar(1); const bt = document.getElementById("pubGo"); bt.disabled = true; bt.textContent = "Publicando..."; desenharBarra();
    try {
      await enviarArtes(config); await enviarFotos(produtos);
      const r = await API("/api/admin/config/publicar", { method: "POST", body: JSON.stringify({ config, produtos, ...(config.cupons ? { cuponsVistos: CFG.cupons || [] } : {}) }) });
      S.pend = []; limparRascunho(); // já foi: se a releitura abaixo falhar, não volta como pendente
      if (r.publicado) comecarEnvio(config, produtos);
      await carregarConfig().then(carregar).catch(() => toast("Publicado, mas a tela não recarregou. Toque em Atualizar."));
      S.hist.unshift({ o: "Publicado no site: " + [...Object.keys(config).map((k) => (ROT[k] || k).toLowerCase()), ...(produtos.length ? [produtos.length + " produto(s)"] : [])].join(", "), q: "agora", por: "Você" });
      toast(r.publicado ? "Publicado. Enviando para a loja." : "Já estava assim no site.");
    } catch (e) {
      if (e.status === 401) return location.reload();
      // sem status = a internet caiu no meio: pode ter publicado ou não. A mudança continua aqui; tocar de novo não publica duas vezes
      alert(e.status ? "Não publicou: " + e.message : "A internet falhou e não sei se publicou. Sua mudança está guardada: toque em Publicar de novo.");
    } finally { publicando = false; travar(-1); render(); }
  }, true);

  // ===== Editor da loja (22/12): banners, faixa de benefícios, parcerias e objetivos vêm do site e publicam =====
  // O resto do editor (tema, efeitos, seções, páginas) ainda é prévia: o painel avisa se mudar.
  const idDeSku = (sku) => real[sku]?.id;
  const skuDeId = (id) => (S.produtos || []).find((p) => real[p.sku]?.id === Number(id))?.sku || "";
  // imagem de banner: a recém-enviada aparece na hora (o GitHub leva alguns minutos para servir o arquivo)
  const artesEnviadas = {};
  const arteDe = (c) => (c ? artesEnviadas[c] || LOJA + c : "");
  // imagem nova entra na configuração como data:; sobe antes de publicar e vira o caminho do arquivo no site
  async function enviarArtes(config) {
    const subiu = {};
    for (const b of [...(config.bannersCampanha?.banners ?? []), ...(config.bannersMeio ?? [])]) for (const k of ["arteDesktop", "arteMobile"]) {
      const d = b[k]; if (!String(d).startsWith("data:")) continue;
      if (subiu[d]) { b[k] = subiu[d]; continue; }
      const { foto } = await API("/api/admin/banners/foto", { method: "POST", body: JSON.stringify({ foto: d }) });
      artesEnviadas[foto] = d; subiu[d] = b[k] = foto;
    }
    { const j = config.janelaDesconto, d = j?.foto; if (String(d).startsWith("data:")) { const { foto } = await API("/api/admin/banners/foto", { method: "POST", body: JSON.stringify({ foto: d }) }); artesEnviadas[foto] = d; j.foto = foto; } }
    for (const m of config.marcas?.itens ?? []) if (String(m.logo).startsWith("data:")) {
      const d = m.logo, { foto } = await API("/api/admin/banners/foto", { method: "POST", body: JSON.stringify({ foto: d }) });
      artesEnviadas[foto] = d; m.logo = foto;
    }
  }
  // ===== Fotos dos produtos (27/12): a tela fica em painel.tpl.html (fotosSheet). Foto nova é data: até publicar =====
  // Foto antiga pode estar num pacote (g/N.json#i): o endereço não abre sozinho, precisa baixar o pacote.
  const pacotes = {}, abertas = {}; // abertas: foto de pacote já baixada, para aparecer na hora
  S.fotoUrl = (f) => (!f ? "" : f.startsWith("data:") ? f : f.includes("#") ? abertas[f] || "" : arteDe(f));
  S.fotoPacote = async (f) => {
    const [arq, i] = f.split("#");
    const l = await (pacotes[arq] ??= fetch(LOJA + arq).then((r) => { if (!r.ok) throw new Error(); return r.json(); }).catch((e) => { delete pacotes[arq]; throw e; }));
    if (!l[i]) throw new Error();
    return (abertas[f] = "data:image/webp;base64," + l[i]);
  };
  async function enviarFotos(produtos) {
    const L = produtos.filter((x) => x.fotos), conta = L.reduce((n, x) => n + x.fotos.g.filter((f) => f.startsWith("data:")).length, 0), bt = document.getElementById("pubGo"); let feitas = 0;
    for (const x of L) {
      const { g, sabores } = x.fotos, troca = {};
      for (const [i, f] of g.entries()) {
        const nova = f.startsWith("data:");
        if (!nova && !(f.includes("#") && (!i || Object.values(sabores).includes(f)))) continue; // capa e foto de sabor precisam ser um arquivo
        if (nova && bt) bt.textContent = `Foto ${++feitas} de ${conta}`;
        const d = nova ? f : await S.fotoPacote(f).catch(() => { throw Object.assign(new Error("não consegui abrir uma das fotos. Confira a internet e tente de novo."), { status: 1 }); });
        const { foto } = await API(`/api/admin/produtos/${x.id}/foto`, { method: "POST", body: JSON.stringify({ foto: d }) });
        artesEnviadas[foto] = d; troca[f] = foto;
      }
      x.fotos = { ...x.fotos, g: [...new Set(g.map((f) => troca[f] || f))], sabores: Object.fromEntries(Object.entries(sabores).map(([s, f]) => [s, troca[f] || f])) };
    }
  }
  const lerBanner = (b) => ({ id: b.id, t: b.title || "", sub: b.subtitle || "", btn: b.buttonText || "", txt: !!b.showText, dt: b.destinationType || "ofertas",
        dv: b.destinationType === "produto" ? skuDeId(b.destinationValue) : b.destinationValue || "", sab: b.destinationFlavor || "", ini: "", fim: "", on: b.visible !== false, img: "", imgCel: "", _cfg: b });
  // banners do meio da página (23/12). Sem a chave no site, a loja mostra só o Whey 2W: o painel mostra o mesmo.
  const MEIO_PADRAO = [{ id: "meio-whey-2w", visible: true, title: "Conheça o Whey 2W da Byopure: fórmula clínica com enzima lactase, 12 sabores", destinationType: "produto", destinationValue: "7", arteDesktop: "c/380.webp", arteMobile: "c/380.webp" }];
  // marcas (24/12). Sem a chave no site, a loja usa esta mesma lista (MARCAS_PADRAO do local-api.ts); teste em marcas.test.ts.
  const VEL_MARCA = { Devagar: 28, Normal: 45, Rápida: 75 }, velMarca = (v) => (!v ? "Normal" : v < 36 ? "Devagar" : v < 60 ? "Normal" : "Rápida");
  const MARCAS_PADRAO = { carrossel: true, menu: true, titulo: "Compre por marca", esconder: ["Genérica"], itens: [
    ["Byopure", "byopure", "#ffffff"], ["Under Labz", "under-labz", "#111111"], ["Max Titanium", "max-titanium", "#ffffff"], ["Atlhetica", "atlhetica", "#111111"], ["Vindix", "vindix", "#1b1717"],
    ["Nutrata", "nutrata", "#ffffff"], ["Dynamo Labz", "dynamo-labz", "#000000"], ["Adaptogen", "adaptogen", "#ffffff"], ["GNC", "gnc", "#161616"], ["Now Foods", "now-foods", "#ffffff"],
  ].map(([marca, arq, fundo]) => ({ marca, visivel: true, logo: `banners/marca-${arq}.webp`, fundo })) };
  const MAPA_LJ = (lj) => {
    const sec = (t) => lj.home.find((x) => x.tipo === t);
    return JSON.stringify({ m: (sec("explorar")?.cfg.itens || []).map(({ id, t, dt, dv, sab, on, img }) => ({ id, t, dt, dv, sab, on, img })), b: sec("banners") && [sec("banners").cfg.rot, sec("banners").cfg.itens.map(({ id, t, sub, btn, txt, dt, dv, sab, on, ini, fim, img, imgCel }) => ({ id, t, sub, btn, txt, dt, dv, sab, on, ini, fim, img, imgCel }))],
      z: lj.rod.zap.on, rd: lj.rod.rodape,
      mk: sec("marcas") && [sec("marcas").on, sec("marcas").cfg],
      f: sec("beneficios") && [sec("beneficios").on, sec("beneficios").cfg.ent, sec("beneficios").cfg.pag, sec("beneficios").cfg.ret],
      p: sec("parcerias")?.cfg.itens.map(({ id, eb, tit, btn, msg, on, img }) => ({ id, eb, tit, btn, msg, on, img })),
      o: sec("objetivos")?.cfg.itens.map(({ l, d, on, img }) => ({ l, d, on, img })) });
  };
  // o resto do editor, sem as partes que publicam (para saber se mudou algo que ainda não vai)
  const RESTO_LJ = (lj) => { const c = JSON.parse(JSON.stringify(lj)); delete c.pag; c.cab.letreiro = null; c.tema.cores = null; delete c.rod.zap.on; delete c.rod.rodape; for (const s of c.home) if (["banners", "beneficios", "parcerias", "objetivos"].includes(s.tipo)) s.cfg = null; else if (s.tipo === "explorar") delete s.cfg.itens; else if (s.tipo === "marcas") { s.on = 0; s.cfg = null; } return JSON.stringify(c); };
  let baseLj = "", baseLjResto = "";
  window.__ljReal = (lj) => {
    if (!CFG) return;
    const sec = (t) => lj.home.find((x) => x.tipo === t);
    const bc = CFG.bannersCampanha, fb = CFG.faixaBeneficios, bp = CFG.bannersParceria, ob = CFG.objetivos;
    if (bc && sec("banners")) {
      sec("banners").cfg.rot = bc.rotacaoSegundos || 5;
      sec("banners").cfg.itens = bc.banners.map(lerBanner);
    }
    const rd = CFG.rodape || {}; // sem a chave no site = ligado, só com o que já está em Dados da loja
    lj.rod.rodape = { on: rd.visivel !== false, sobre: rd.sobre || "", cnpj: rd.cnpj || "", razao: rd.razaoSocial || "", insta: rd.instagram ? "@" + rd.instagram : "", trocas: rd.trocas || "", priv: rd.privacidade || "", end: rd.mostrarEndereco !== false, hor: rd.mostrarHorario !== false, pag: rd.mostrarPagamento !== false };
    lj.rod.zap.on = CFG.botaoWhatsapp?.visivel === true; // sem a chave no site = escondido
    const meio = CFG.bannersMeio || MEIO_PADRAO;
    if (sec("explorar")) sec("explorar").cfg.itens = meio.map(lerBanner);
    if (sec("marcas")) {
      const m = CFG.marcas || MARCAS_PADRAO, s = sec("marcas");
      s.on = m.carrossel !== false;
      s.cfg = { vel: velMarca(m.velocidadePxPorSegundo), tit: m.titulo || "Compre por marca", menu: m.menu !== false, esc: (m.esconder || []).join(", "), itens: (m.itens || []).map((x) => ({ n: x.marca, logo: "", atual: x.logo || "", fundo: x.fundo || "#ffffff", on: x.visivel !== false })) };
      // logo e cor de cada marca (o que está no site; senão, o padrão): marca tirada do carrossel e posta de novo volta igual
      const site = (window.__ljMarcasSite = {});
      for (const x of [...MARCAS_PADRAO.itens, ...(m.itens || [])]) site[x.marca] = { atual: x.logo || "", fundo: x.fundo || "#ffffff" };
      if (IMG) for (const n in site) IMG["marca-" + n] = arteDe(site[n].atual);
    }
    if (IMG) for (const b of [...(bc?.banners || []), ...meio]) { IMG[b.id] = arteDe(b.arteDesktop); IMG[b.id + "-cel"] = arteDe(b.arteMobile); } // a imagem que está no site
    if (fb && sec("beneficios")) { const s = sec("beneficios"); s.on = fb.visivel !== false; Object.assign(s.cfg, { ent: fb.textoEntrega || "", pag: fb.textoPagamento || "", ret: fb.textoRetirada || "" }); }
    if (bp && sec("parcerias")) sec("parcerias").cfg.itens = bp.map((x) => ({ id: x.id, eb: x.eyebrow || "", tit: x.titulo || "", btn: x.botao || "", msg: x.mensagemWhatsapp || "", img: "", on: x.visivel !== false, _cfg: x }));
    if (ob && sec("objetivos")) sec("objetivos").cfg.itens = ob.map((x) => ({ l: x.rotulo, d: x.descricao || "", img: "", on: true, _cfg: x }));
    baseLj = MAPA_LJ(lj); baseLjResto = RESTO_LJ(lj);
  };
  function montarLoja(out, naoVao, erro) {
    const lj = S.lj; if (!lj || !baseLj) return;
    if (RESTO_LJ(lj) !== baseLjResto) naoVao.push("outras partes do editor da loja (tema, seções, páginas)");
    const atual = JSON.parse(MAPA_LJ(lj)), base = JSON.parse(baseLj), sec = (t) => lj.home.find((x) => x.tipo === t);
    const gravarBanner = (b) => {
        if (!b._cfg && !b.img) erro(`Banner "${b.t}": escolha a imagem do computador.`);
        if (b.ini || b.fim) erro(`Banner "${b.t}": o site ainda não agenda banner por data. Tire as datas para publicar.`);
        if (!["produto", "categoria", "ofertas", "objetivo", "objetivos"].includes(b.dt)) erro(`Banner "${b.t}": esse destino ainda não existe no site. Escolha produto, categoria ou ofertas.`);
        const dv = b.dt === "produto" ? String(idDeSku(b.dv) ?? "") : b.dv || "";
        if (b.dt === "produto" && !dv) erro(`Banner "${b.t}": escolha o produto.`);
        const { destinationFlavor, ...antes } = b._cfg || {};
        const sab = b.dt === "produto" && b.sab && (S.produtos.find((p) => p.sku === b.dv)?.v || []).some((x) => x[0] === b.sab) ? { destinationFlavor: b.sab } : {};
        const art = { arteDesktop: b.img || antes.arteDesktop, arteMobile: b.imgCel || antes.arteMobile || b.img };
        // imagem do painel: com texto por cima ("campanha") ou já com o texto desenhado ("arte-pronta")
        const propria = b.img || ["arte-pronta", "campanha"].includes(antes.imageArt) || !antes.imageArt;
        return { ...antes, id: b.id, visible: !!b.on, title: b.t, subtitle: b.sub, buttonText: b.btn, showText: !!b.txt, destinationType: b.dt, destinationValue: dv, ...sab, imageArt: propria ? (b.txt ? "campanha" : "arte-pronta") : antes.imageArt, ...art };
      };
    if (JSON.stringify(atual.m) !== JSON.stringify(base.m)) out.bannersMeio = sec("explorar").cfg.itens.map((b) => {
      const { id, visible, title, destinationType, destinationValue, destinationFlavor, arteDesktop } = gravarBanner(b);
      return { id, visible, title, destinationType, destinationValue, ...(destinationFlavor ? { destinationFlavor } : {}), arteDesktop, arteMobile: arteDesktop }; // uma imagem só
    });
    if (JSON.stringify(atual.b) !== JSON.stringify(base.b)) {
      const s = sec("banners");
      out.bannersCampanha = { ...CFG.bannersCampanha, rotacaoSegundos: +s.cfg.rot, banners: s.cfg.itens.map(gravarBanner) };
    }
    if (JSON.stringify(atual.rd) !== JSON.stringify(base.rd)) {
      const r = lj.rod.rodape, t = (x) => String(x || "").trim();
      out.rodape = { visivel: !!r.on, sobre: t(r.sobre), cnpj: t(r.cnpj), razaoSocial: t(r.razao), instagram: t(r.insta).replace(/^(https?:\/\/)?(www\.)?instagram\.com\//i, "").replace(/^@/, "").replace(/[/?#].*$/, ""), trocas: t(r.trocas), privacidade: t(r.priv), mostrarEndereco: !!r.end, mostrarHorario: !!r.hor, mostrarPagamento: !!r.pag };
    }
    if (atual.z !== base.z) out.botaoWhatsapp = { visivel: !!lj.rod.zap.on };
    if (JSON.stringify(atual.mk) !== JSON.stringify(base.mk)) {
      const s = sec("marcas"); // seção excluída = carrossel desligado, com a lista guardada
      out.marcas = !s ? { ...(CFG.marcas || MARCAS_PADRAO), carrossel: false } : { carrossel: !!s.on, menu: !!s.cfg.menu, velocidadePxPorSegundo: VEL_MARCA[s.cfg.vel] ?? 45, titulo: s.cfg.tit.trim(), esconder: s.cfg.esc.split(",").map((x) => x.trim()).filter(Boolean),
        itens: s.cfg.itens.map((x) => ({ marca: x.n, visivel: !!x.on, logo: x.logo || x.atual || "", fundo: x.fundo })) };
    }
    if (JSON.stringify(atual.f) !== JSON.stringify(base.f)) { const s = sec("beneficios"); out.faixaBeneficios = { ...CFG.faixaBeneficios, visivel: !!s.on, textoEntrega: s.cfg.ent, textoPagamento: s.cfg.pag, textoRetirada: s.cfg.ret }; }
    if (JSON.stringify(atual.p) !== JSON.stringify(base.p)) out.bannersParceria = sec("parcerias").cfg.itens.map((x) => {
      if (!x._cfg) erro(`Parceria "${x.tit}": parceria nova precisa de foto, que o painel ainda não envia.`);
      if (x.img) erro(`Parceria "${x.tit}": trocar a foto pelo painel ainda não está ligado.`);
      return { ...x._cfg, visivel: !!x.on, eyebrow: x.eb, titulo: x.tit, botao: x.btn, mensagemWhatsapp: x.msg };
    });
    if (JSON.stringify(atual.o) !== JSON.stringify(base.o)) out.objetivos = sec("objetivos").cfg.itens.map((x) => {
      if (!x._cfg) erro(`Objetivo "${x.l}": objetivo novo ainda não pode ser criado pelo painel.`);
      if (!x.on) erro(`Objetivo "${x.l}": o site ainda não esconde objetivo. Deixe ligado para publicar.`);
      if (x.img) erro(`Objetivo "${x.l}": trocar a foto pelo painel ainda não está ligado.`);
      return { ...x._cfg, rotulo: x.l, descricao: x.d };
    });
  }

  // ===== Início e Relatórios (22/12): números dos pedidos reais (cancelados não entram; visitas ainda não são medidas) =====
  const MESES = ["jan", "fev", "mar", "abr", "mai", "jun", "jul", "ago", "set", "out", "nov", "dez"];
  const FORMA_REL = { pix: ["Pix", "com o desconto do Pix"], cartao: ["Cartão", "até 3x sem juros"], dinheiro: ["Dinheiro", "na entrega ou retirada"] };
  function relatorioReal(per) {
    // 24/12 (Fernando): somam também Olist e PDV, com o filtro de origem (Todas / Site / Olist; PDV e digitadas juntos desde 02/01/2027); 28/12: marketplace fora de tudo desde 30/12
    const agoraD = new Date(), validos = (S.pedidos || []).filter((p) => p.real && !p.teste).concat(S.pedOl || []).filter((p) => p.st !== 5 && p._em && rorOk(p));
    const dia0 = (d) => new Date(d.getFullYear(), d.getMonth(), d.getDate());
    let buckets = [], prevB = [], lbl, cmp;
    if (per === "hoje") {
      lbl = "Hoje"; cmp = "vs. ontem no mesmo horário";
      const ini = dia0(agoraD).getTime(), H = ["8h", "10h", "12h", "14h", "16h", "18h", "20h", "22h"];
      const faixa = (base) => H.map((lb, i) => ({ lb, de: base + (i ? (8 + 2 * i) : 0) * 3600e3, ate: base + (i === 7 ? 24 : 10 + 2 * i) * 3600e3 }));
      const ontemAte = agoraD.getTime() - 86400e3;
      buckets = faixa(ini); prevB = faixa(ini - 86400e3).map((b) => ({ ...b, ate: Math.min(b.ate, ontemAte) }));
    } else {
      const n = per === "30" ? 30 : per === "mes" ? agoraD.getDate() : 7;
      lbl = per === "30" ? "Últimos 30 dias" : per === "mes" ? "Este mês" : "Últimos 7 dias";
      cmp = per === "mes" ? "vs. mesmo período do mês passado" : `vs. ${n} dias anteriores`;
      const hoje = dia0(agoraD);
      for (let i = n - 1; i >= 0; i--) { const d = new Date(hoje); d.setDate(d.getDate() - i); buckets.push({ d, lb: d.getDate() + " " + MESES[d.getMonth()], de: d.getTime(), ate: d.getTime() + 86400e3 }); }
      if (per === "mes") { for (const b of buckets) { const d = new Date(b.d.getFullYear(), b.d.getMonth() - 1, b.d.getDate()); if (d.getDate() !== b.d.getDate()) { prevB.push({ lb: b.lb, de: 0, ate: 0 }); continue; } /* dia 31 num mês de 30 */ prevB.push({ lb: b.lb, de: d.getTime(), ate: d.getTime() + 86400e3 }); } }
      else prevB = buckets.map((b) => ({ lb: b.lb, de: b.de - n * 86400e3, ate: b.ate - n * 86400e3 }));
    }
    const linha = (b) => { const ps = validos.filter((p) => p._em >= b.de && p._em < b.ate), v = ps.reduce((a, p) => a + p.tot, 0); return { d: b.d, lb: b.lb, vendas: v, pedidos: ps.length, vis: 0, ticket: ps.length ? Math.round(v / ps.length) : 0, conv: 0, _ps: ps }; };
    const cur = buckets.map(linha), prev = prevB.map(linha);
    const tot = (a) => { const v = a.reduce((x, r) => x + r.vendas, 0), p = a.reduce((x, r) => x + r.pedidos, 0); return { vendas: v, pedidos: p, vis: 0, ticket: p ? Math.round(v / p) : 0, conv: 0 }; };
    const doPeriodo = cur.flatMap((r) => r._ps);
    const somar = (pares) => { const m = new Map(); for (const [k, v] of pares) if (k) m.set(k, (m.get(k) || 0) + v); return [...m.entries()].sort((a, b) => b[1] - a[1]); };
    const imgDe = (sku) => { const pr = (S.produtos || []).find((x) => x.sku === sku || (sku && sku.startsWith(x.sku))); return pr && IMG ? IMG[pr.k] : undefined; };
    const top = somar(doPeriodo.flatMap((p) => p._itens.map((i) => [i.nome, i.q]))).slice(0, 6).map(([n, v]) => [n, v, imgDe(doPeriodo.flatMap((p) => p._itens).find((i) => i.nome === n)?.sku)]);
    const sab = somar(doPeriodo.flatMap((p) => p._itens.map((i) => [i.sab, i.q]))).slice(0, 5);
    const reg = somar(doPeriodo.map((p) => [p.ol ? (p.or === "PDV" ? "PDV Olist" : "Pedido digitado no Olist") : p._retira ? "Retirada na loja" : p._bairro || "Entrega (sem bairro)", p.tot])).slice(0, 6);
    const pag = Object.entries(FORMA_REL).map(([k, [n, d]]) => [n, doPeriodo.filter((p) => p._forma === k).reduce((a, p) => a + p.tot, 0), d]);
    const outras = doPeriodo.filter((p) => !FORMA_REL[p._forma]).reduce((a, p) => a + p.tot, 0); // forma vazia ou "múltiplas" no Olist
    if (outras) pag.push(["Outras / não informada", outras, "forma não informada no Olist"]);
    const heat = Array.from({ length: 7 }, () => Array(12).fill(0));
    for (const p of doPeriodo) { const d = new Date(p._em); heat[(d.getDay() + 6) % 7][Math.floor(d.getHours() / 2)]++; }
    return { lbl, n: cur.length, cmp, cur, prev, T: tot(cur), TP: tot(prev), real: { top, sab, reg, pag, heat } };
  }

  // ===== Financeiro e Clientes (22/12) =====
  // A prévia continua cuidando das telas; aqui só trocamos os dados de exemplo pelos do servidor e, depois de cada toque,
  // comparamos o que mudou (recebimentos, data combinada, listas e fichas de clientes) e gravamos no servidor.
  const tentativa = {}; // nº do pedido -> chave do "Recebi e entreguei" que ainda não teve resposta
  const recSrv = new Set(); // ids de recebimentos que já estão no servidor
  const numeroDe = {}; // id do pedido no servidor -> número no painel
  async function carregarRecebimentos() {
    for (const [n, id] of Object.entries(pedReal)) numeroDe[id] = +n;
    const r = await API("/api/admin/recebimentos");
    recSrv.clear(); for (const n of Object.keys(tentativa)) delete tentativa[n]; // a lista lida já mostra o que gravou
    S.recs = r.itens.filter((x) => numeroDe[x.pedido_id]).map((x) => {
      recSrv.add(x.id);
      return { id: x.id, n: numeroDe[x.pedido_id], v: x.valor, f: x.forma, parc: x.parcelas || undefined, em: String(x.recebido_em).slice(0, 16), por: x.por, obs: x.obs || "", conta: x.conta || undefined, liq: x.liquido ?? x.valor, desf: !!x.desfeito_em };
    }).reverse();
    S.rcTaxa = S.rcTaxa || { deb: 1.99, cred1: 3.49, credN: 4.99 }; // a prévia só põe isso quando monta os exemplos
    fotoFin = fotoFinanceiro();
  }
  const fotoFinanceiro = () => JSON.stringify({ d: (S.recs || []).filter((r) => r.desf).map((r) => r.id), v: (S.pedidos || []).filter((p) => p.real).map((p) => [p.n, p.vence || null]) });
  let fotoFin = "";
  const fone = (t) => { const d = String(t || "").replace(/\D/g, "").replace(/^55(?=\d{10,11}$)/, ""); return d.length === 11 ? `(${d.slice(0, 2)}) ${d.slice(2, 7)}-${d.slice(7)}` : d.length === 10 ? `(${d.slice(0, 2)}) ${d.slice(2, 6)}-${d.slice(6)}` : d; };
  const EXTRA_CL = ["tipo", "doc", "ie", "rg", "fant", "fone", "nasc", "sexo", "obs", "vend", "sit", "limite", "marc", "optout", "cad", "email", "cep", "end", "num", "comp", "bairro", "cidade", "uf"];
  let estado = {};
  // cadastro todo em maiúsculas (ou minúsculas) vira nome escrito certo, na tela e na mensagem: "Oi, NATÁLIA!" parecia robô (28/12). Só a leitura: nada muda no Olist.
  const semGrito = (t) => {
    const x = String(t || "").replace(/\s+/g, " ").trim();
    if (!x || (x !== x.toUpperCase() && x !== x.toLowerCase())) return x;
    return x.toLowerCase().replace(/(^|[\s'’\-(/.])(\p{L}+)/gu, (m, a, p, i) => a + (i && a === " " && /^(d[aeo]s?|e)$/.test(p) ? p : p[0].toUpperCase() + p.slice(1)));
  };
  function converterCliente(c, agoraMs) {
    const dia = (ms) => Math.floor((ms - 3 * 3600000) / 86400000), dias = (iso) => Math.max(0, dia(agoraMs) - dia(Date.parse(iso))); // dias do calendário, no horário da loja (antes, de manhã, a compra de ontem aparecia como de hoje)
    const e = c.endereco || {};
    // compra em marketplace não conta como compra da loja (Fernando, 28/12); quem só tem dessas vai para o grupo à parte, com elas
    const diretas = c.pedidos.filter((p) => !p.mkt), conta = diretas.length ? diretas : c.pedidos;
    const ult = conta[conta.length - 1];
    const clubeVale = !!c.clube && !(c.janela?.aceite > c.clube.em); // caixinha de promoções do cadastro do clube; vale a resposta mais nova
    const o = {
      id: c.id, nome: c.olist?.tipo === "Jurídica" ? c.nome : semGrito(c.nome), fant: "", tipo: "Física", doc: "", ie: "", rg: "", cel: fone(c.telefone), fone: "", email: c.email || "",
      cep: e.cep || "", end: e.street || "", num: e.number || "", comp: e.complement || "", bairro: semGrito(e.neighborhood), cidade: semGrito(e.city), uf: e.state || "",
      nasc: "", sexo: "", obs: "", vend: "", sit: "Ativo", criado: String(c.criado_em).slice(0, 10), limite: 0, marc: [], cad: "",
      ped: conta.length, dias: ult ? dias(ult.em) : null, tot: conta.reduce((a, p) => a + p.total, 0),
      compras: c.pedidos.flatMap((p) => p.itens.map((i) => ({ sku: i.sku || "", n: i.nome, q: i.q, v: i.v, d: dias(p.em), em: String(p.em || "").slice(0, 10), m: p.mkt || "" }))),
      peds: c.pedidos.filter((p) => p.em).map((p) => ({ id: String(p.id), num: p.numero || "", em: p.em, tot: p.total, m: p.mkt || "", site: /^DG/.test(String(p.id)), it: p.itens.map((i) => (i.q > 1 ? i.q + "x " : "") + i.nome) })), // histórico da ficha (28/12)
      semItens: conta.filter((p) => !p.itens.length).length, // venda ainda sem itens lidos: não dá para dizer que marca foi
      soMkt: c.pedidos.length && c.pedidos.every((p) => p.mkt) ? ult.mkt : "",
      lendo: c.pedidos.some((p) => p.lendo) && c.pedidos.every((p) => p.mkt || p.lendo), // canal ainda não lido no Olist: espera para saber se é marketplace
      site: c.site, idO: c.idOlist, optout: clubeVale ? !c.clube.promo : !!c.janela && !c.janela.aceite && String(c.criado_em) >= c.janela.em /* chegou pela janela da loja sem marcar a caixinha: não recebe promoção */, clubeNao: clubeVale && !c.clube.promo, janela: c.janela || null, env: null, orig: c.site ? "Site" : c.olist ? "Balcão" : "WhatsApp", real: true,
    };
    if (c.olist) Object.assign(o, { // ficha do Olist (22/12)
      doc: c.olist.doc || "", tipo: c.olist.tipo || "Física", fant: c.olist.fant || "", fone: c.olist.fone ? fone(c.olist.fone) : "",
      nasc: c.olist.nasc || "", sexo: c.olist.sexo || "", vend: c.olist.vend || "", obs: c.olist.obs || "",
    });
    if (!o.nasc && c.nascClube) o.nasc = c.nascClube; // aniversário informado no clube (30/12); sem o ano vem 0000-MM-DD
    const docBr = (d) => (d ? String(d).replace(/^(\d{3})(\d{3})(\d{3})(\d{2})$/, "$1.$2.$3-$4") : "");
    if (!o.doc) o.doc = docBr(c.cpf); // CPF opcional informado no site (23/12)
    o.docOutro = docBr(c.cpfOutro);
    Object.assign(o, (c.janela && (estado.clExtra || {})[-c.janela.id]) || {}, (c.idOlist && (estado.clExtra || {})[c.idOlist]) || {}, (estado.clExtra || {})[c.id] || {}); // quem veio do Olist e depois comprou no site muda de número: o que você editou na ficha fica por cima
    return o;
  }
  const fotoClientes = () => JSON.stringify(Object.fromEntries([...(S.cl || []), ...(S.clFora || []), ...(S.clMkt || [])].filter((c) => c.real).map((c) => [c.id, Object.fromEntries(EXTRA_CL.map((k) => [k, c[k]]))])));
  let idAntigo = {}, baseCl = "", fotoCl = "", fotoListas = "";
  let pedindoPor = false;
  // Histórico do CRM (28/12): anotações, lembretes e mensagens. fotoCrm = o que o servidor já tem; o resto ainda precisa ir.
  // O que ainda não foi fica guardado no aparelho (uma chave por pessoa): entrada vencida, queda da internet ou página fechada não perdem nada.
  const CAMPOS_CRM = { txt: "texto", quando: "quando", avisar: "avisar", feito: "feito", etapa: "etapa", etapaEm: "etapaEm", valor: "valor", motivo: "motivo" };
  let fotoCrm = new Map(), crmLido = false, crmIndo = null, crmVoltou = false, crmMudarGuardado = [], crmUmPorVez = false, crmEm = 0;
  const crmMortos = new Set(), crmRecusa = new Map(); // apagados nesta abertura; e o que o servidor recusou, para não travar o resto
  const crmLinha = (r) => ({ id: r.id, tipo: r.tipo, cl: r.cliente, fone: r.fone || "", nome: r.nome, txt: r.texto, quando: r.quando || "", avisar: r.avisar_em || "", feito: r.feito_em || "", em: r.criado_em, ...(r.tipo === "neg" ? { etapa: r.etapa, etapaEm: r.etapa_em, valor: r.valor, motivo: r.motivo || "" } : {}), ...(r.por ? { por: r.por } : {}) });
  const crmDif = (r) => { const v = JSON.parse(fotoCrm.get(r.id)); return Object.fromEntries(Object.keys(CAMPOS_CRM).filter((k) => r[k] !== v[k]).map((k) => [k, r[k]])); };
  const crmResumo = (r) => JSON.stringify(Object.keys(CAMPOS_CRM).map((k) => r[k] ?? null));
  const crmFalta = (recusados) => {
    const itens = [], mudar = [];
    for (const r of S.crm || []) {
      const j = JSON.stringify(r), f = fotoCrm.get(r.id); if (f === j || !recusados && crmRecusa.get(r.id) === crmResumo(r)) continue;
      if (f === undefined) { itens.push(r); continue; }
      const d = crmDif(r); if (Object.keys(d).length) mudar.push({ id: r.id, d }); // só os campos mexidos: o outro aparelho pode ter mudado o resto
    }
    return { itens, mudar, apagar: S.crmApagar || [] };
  };
  const crmPendente = () => { const f = crmFalta(); return f.itens.length + f.mudar.length + f.apagar.length > 0; };
  const chaveCrm = () => "rl-crm:" + (S.eu?.id ?? "");
  function guardarCrm() {
    const f = crmFalta(true), mudar = [...crmMudarGuardado, ...f.mudar]; // o recusado também fica no aparelho, marcado para não ser mandado de novo
    try { if (f.itens.length || mudar.length || f.apagar.length) localStorage.setItem(chaveCrm(), JSON.stringify({ ...f, mudar, recusados: [...crmRecusa] })); else localStorage.removeItem(chaveCrm()); } catch {}
  }
  function voltarCrm() {
    if (crmVoltou) return; crmVoltou = true;
    let g; try { g = JSON.parse(localStorage.getItem(chaveCrm()) || "null"); } catch {}
    if (!g) return;
    (g.recusados || []).forEach(([id, x]) => crmRecusa.set(id, x));
    const tem = new Set((S.crm || []).map((r) => r.id));
    S.crm = [...(g.itens || []).filter((r) => r?.id && !tem.has(r.id)), ...(S.crm || [])]; crmMudarGuardado = g.mudar || []; S.crmApagar = [...(S.crmApagar || []), ...(g.apagar || [])];
    window.__painel.crmMexeu();
  }
  /** Relê do servidor sem perder o que a pessoa fez enquanto a resposta vinha: tudo é comparado na chegada, não na saída. */
  async function carregarCrm() {
    voltarCrm();
    const saida = new Map(fotoCrm), etapas = () => JSON.stringify(fotoItens?.recompra?.etapas ?? null), etSaida = etapas(), FI = window.__painel.FILA, fiSaida = FI?.v;
    let r; const falhava = S.crmFalhou; try { r = await API("/api/admin/crm"); } catch (e) { if (e.status === 401) throw e; if (!crmLido) S.crmFalhou = true; return false; } finally { S.crmLendo = false; } // já leu uma vez: segue com o que tem
    const morto = (id) => crmMortos.has(id) || (S.crmApagar || []).includes(id);
    const L = new Map(r.itens.map(crmLinha).filter((x) => !morto(x.id)).map((x) => [x.id, x])), foto = new Map([...L].map(([id, x]) => [id, JSON.stringify(x)])), fica = new Map(L);
    for (const m of crmMudarGuardado) if (L.has(m.id)) fica.set(m.id, { ...L.get(m.id), ...m.d });
    for (const x of S.crm || []) {
      const f = fotoCrm.get(x.id), dela = Object.fromEntries(Object.keys(CAMPOS_CRM).map((k) => [k, x[k]]));
      if (f === undefined) { fica.set(x.id, L.has(x.id) ? { ...L.get(x.id), ...dela } : x); continue; } // criado aqui e ainda não confirmado
      const d = crmDif(x), novo = f !== saida.get(x.id); // gravado enquanto a leitura vinha: a resposta é mais velha que ele
      if (novo) foto.set(x.id, f);
      const base = novo ? JSON.parse(f) : L.get(x.id);
      if (base) fica.set(x.id, { ...(crmMudarGuardado.some((m) => m.id === x.id) ? fica.get(x.id) : base), ...d });
    }
    // etapas mudadas no outro aparelho: entram aqui, menos quando esta tela mexeu nelas enquanto a resposta vinha
    const etNovo = JSON.stringify(r.etapas ?? null), etMudou = !!fotoItens && etapas() === etSaida && JSON.stringify(S.rec?.etapas ?? null) === etSaida && etNovo !== etSaida;
    if (etMudou) { for (const o of [S.rec, fotoItens.recompra]) if (r.etapas) o.etapas = JSON.parse(etNovo); else delete o.etapas; }
    // envio aberto: vale o do servidor, menos quando esta tela gravou enquanto a resposta vinha
    const fiMudou = !!FI?.livre?.() && FI.v === fiSaida && JSON.stringify(S.rec?.fila ?? null) !== JSON.stringify(r.fila ?? null);
    if (fiMudou) { S.rec = { ...(S.rec || {}) }; if (r.fila) S.rec.fila = r.fila; else delete S.rec.fila; }
    const mudou = etMudou || fiMudou || foto.size !== fotoCrm.size || [...foto].some(([id, j]) => fotoCrm.get(id) !== j);
    fotoCrm = foto; crmMudarGuardado = []; S.crm = [...fica.values()].sort((a, b) => (a.em < b.em ? 1 : -1)); crmLido = true; crmEm = Date.now(); S.crmFalhou = false;
    window.__painel.crmMexeu(); guardarCrm(); return mudou || falhava;
  }
  /** Vai na hora do toque e com keepalive: o WhatsApp abre por cima e o celular pode congelar o painel. Um envio por vez, em pacotes de até 40 KB (o keepalive aceita 64). */
  function gravarCrm() {
    if (!logado) return Promise.resolve();
    voltarCrm(); guardarCrm();
    if (crmIndo) return crmIndo.catch(() => {}).then(gravarCrm);
    const f = crmFalta(), corpo = { itens: [], mudar: [], apagar: [] }, feito = []; let peso = 0;
    const cabe = (onde, o, ok, recusa) => { const n = new TextEncoder().encode(JSON.stringify(o)).length; if (feito.length && (crmUmPorVez || feito.length >= 100 || peso + n > 40_000)) return; peso += n; corpo[onde].push(o); feito.push({ ok, recusa }); };
    for (const x of f.itens) { const j = JSON.stringify(x); cabe("itens", { id: x.id, tipo: x.tipo, cliente: String(x.cl), fone: x.fone, nome: x.nome, texto: x.txt, quando: x.quando, avisar: x.avisar, feito: x.feito, em: x.em, ...(x.tipo === "neg" ? { etapa: x.etapa, etapaEm: x.etapaEm, valor: x.valor, motivo: x.motivo } : {}) }, () => fotoCrm.set(x.id, j), () => { crmRecusa.set(x.id, crmResumo(x)); return x.nome; }); }
    for (const { id, d } of f.mudar) { const x = S.crm.find((r) => r.id === id), j = crmResumo(x); cabe("mudar", { id, ...Object.fromEntries(Object.entries(d).map(([k, v]) => [CAMPOS_CRM[k], v])) }, () => { if (fotoCrm.has(id)) fotoCrm.set(id, JSON.stringify({ ...JSON.parse(fotoCrm.get(id)), ...d })); }, () => { crmRecusa.set(id, j); return x.nome; }); }
    const tira = (id) => { crmMortos.add(id); fotoCrm.delete(id); S.crmApagar = (S.crmApagar || []).filter((x) => x !== id); };
    for (const id of f.apagar) cabe("apagar", id, () => tira(id), () => { tira(id); return ""; });
    if (!feito.length) { crmUmPorVez = false; return Promise.resolve(); }
    crmIndo = API("/api/admin/crm", { method: "PUT", keepalive: true, body: JSON.stringify(corpo) })
      .then(() => feito.forEach((x) => x.ok()), (e) => {
        if (e.status !== 400) throw e;
        if (feito.length > 1) { crmUmPorVez = true; return; } // um deles tem defeito: manda um a um para os outros não ficarem presos
        toast(`Não salvou o registro de ${feito[0].recusa() || "um cliente"}: ${e.message}`);
      }).finally(() => { crmIndo = null; guardarCrm(); });
    return crmIndo.then(gravarCrm);
  }
  // Painel aberto o dia todo, ou de volta do WhatsApp: relê o que o outro aparelho mudou. Só redesenha quando não atrapalha.
  async function relerCrm(ja) {
    if (!crmLido && !S.crmFalhou || ja !== true && (document.visibilityState !== "visible" || Date.now() - crmEm < 60_000)) return;
    crmEm = Date.now();
    const livre = () => !document.querySelector("#layer .sheet") && !/^(INPUT|TEXTAREA|SELECT)$/.test(document.activeElement?.tagName || "");
    try { if ((await carregarCrm()) && livre() && /^#(crm|clientes|inicio)?$/.test(location.hash)) render(); } catch (e) { if (e.status === 401 && livre()) location.reload(); } // escrevendo: não recarrega por cima; ao salvar, fica guardado e o painel pede a entrada
  }
  document.addEventListener("visibilitychange", relerCrm); setInterval(relerCrm, 120_000);
  // primeira carga: enquanto não chega, a tela diz que está carregando; se falhar, avisa e deixa tentar de novo
  async function abrirClientes(denovo) {
    try { await carregarClientes(); } catch (x) { if (denovo && x.status === 401) return location.reload(); if (S.clEst) S.clEst = "erro"; toast("Não consegui carregar os clientes: " + x.message); }
    render();
  }
  document.addEventListener("click", (ev) => { if (ev.target.closest?.("[data-cltenta]") && S.clEst === "erro") { S.clEst = "abrindo"; S.crmLendo = true; render(); abrirClientes(true); } });
  async function carregarClientes() {
    const crm = carregarCrm(); crm.catch(() => {});
    estado = await API("/api/admin/estado");
    // porções das embalagens: chegam por fora, sem segurar a lista de clientes. Sem elas, a duração é estimada pelo nome.
    if (!S.recPor && !pedindoPor) {
      pedindoPor = true;
      API("/api/admin/recompra/porcoes").then((x) => { S.recPor = x.itens || {}; if (S.cl?.length && !document.querySelector("#layer .sheet") && !document.activeElement?.matches?.("input,textarea,select")) render(); }).catch(() => {}).finally(() => { pedindoPor = false; });
    }
    const r = await API("/api/admin/clientes");
    const agoraMs = Date.parse(r.agora) || Date.now();
    // sem fichas editadas, o "original" de cada cliente serve para guardar só o que mudou
    const extra = estado.clExtra; estado.clExtra = {};
    const orig = r.itens.map((c) => converterCliente(c, agoraMs));
    baseCl = JSON.parse(JSON.stringify(Object.fromEntries(orig.map((c) => [c.id, Object.fromEntries(EXTRA_CL.map((k) => [k, c[k]]))]))));
    estado.clExtra = extra || {};
    const todos = r.itens.map((c) => converterCliente(c, agoraMs)).sort((a, b) => (a.dias ?? 9999) - (b.dias ?? 9999));
    S.clEst = ""; S.clReparte(todos); // clientes, cadastros separados (fornecedor e outros) e só marketplace
    idAntigo = Object.fromEntries(r.itens.filter((c) => c.idOlist && (extra || {})[c.idOlist]).map((c) => [c.id, c.idOlist]));
    const novoId = new Map(r.itens.filter((c) => c.idOlist).map((c) => [c.idOlist, c.id]));
    S.clListas = (Array.isArray(estado.clListas) ? estado.clListas : []).map((l) => (Array.isArray(l.ids) ? { ...l, ids: [...new Set(l.ids.map((i) => novoId.get(i) ?? i))] } : l));
    S.clSync = { quando: quando(r.agora), n: S.cl.length, fonte: r.fonte || "Pedidos" }; // com o token do Olist: clientes e compras do Olist + pedidos do site
    await crm; gravarCrm().catch(() => {}); // o que ficou guardado da outra vez vai agora, sem esperar um toque
    if (estado.rcTaxa) S.rcTaxa = estado.rcTaxa;
    if (estado.fnContas) S.fnContas = estado.fnContas;
    fotoCl = fotoClientes(); fotoListas = JSON.stringify([S.clListas, S.rcTaxa || null, S.fnContas || null]);
  }
  let gravando = Promise.resolve();
  let logado = false; // sem login não há o que gravar (antes: tocar no campo de e-mail gravava, dava 401 e recarregava em loop)
  function conferirMudancas() {
    if (!logado) return Promise.resolve();
    gravando = gravando.then(async () => {
      // cada gravação por conta própria: uma recusada não segura as outras (um kit com defeito não pode travar um recebimento)
      let falha = null;
      const passo = async (f) => { try { await f(); } catch (e) { if (e.status === 401) throw e; falha ||= e; } };
      try {
        await passo(gravarEstoqueDaTela);
        await passo(gravarCodigosDaTela);
        await passo(async () => { await gravarCrm(); if (S.crmFalhou) await carregarCrm(); });
        await passo(gravarFichas);
        await passo(gravarNotas);
        if (fotoItens) for (const [chave, f] of Object.entries(POR_ITEM)) await passo(async () => {
          const m = JSON.parse(JSON.stringify(f())), d = diferenca(fotoItens[chave], m);
          if (Object.keys(d).length) { await mudarItens(chave, d); fotoItens[chave] = m; }
        });
        await passo(async () => {
          if (!fotoEmp || empTela() === fotoEmp) return;
          const antes = fotoEmp; fotoEmp = empTela();
          try { await API("/api/admin/ajustes/empresas-pagamento", { method: "PUT", body: fotoEmp }); toast("Salvo: empresa do pagamento online"); }
          catch (e) { fotoEmp = antes; const a = JSON.parse(antes); S.ped.empPix = a.pix; S.ped.empCartao = a.cartao; S.ped.empAviso = a.aviso !== false; S.ped.empZap = a.zap !== false; render(); throw e; }
        });
        await passo(async () => {
          if (!fotoLim || limTela() === fotoLim) return;
          const antes = fotoLim; fotoLim = limTela();
          try { await API("/api/admin/ajustes/limites-pedido", { method: "PUT", body: fotoLim }); toast("Salvo: limites do pedido com pagamento no site"); }
          catch (e) { fotoLim = antes; const a = JSON.parse(antes); S.ped.limIp = String(a.ipHora); S.ped.limTel = String(a.telefoneHora); S.ped.limAb = String(a.telefoneAbertos); render(); throw e; }
        });
        await passo(async () => {
          if (!fotoResh || S.ped?.resh === fotoResh) return;
          const antes = fotoResh; fotoResh = S.ped.resh;
          try { await API("/api/admin/ajustes/reserva", { method: "PUT", body: JSON.stringify({ horas: +S.ped.resh }) }); toast(`Salvo: pedido pelo WhatsApp segura o estoque por ${S.ped.resh} h`); }
          catch (e) { fotoResh = S.ped.resh = antes; render(); throw e; }
        });
        await passo(async () => {
        // recebimentos novos
        for (const r of (S.recs || []).filter((r) => !recSrv.has(r.id) && pedReal[r.n])) {
          const x = await API("/api/admin/recebimentos", { method: "POST", body: JSON.stringify({ chave: "r" + r.id, pedidoId: pedReal[r.n], valor: r.v, forma: r.f, parcelas: r.parc, conta: r.conta, em: r.em, obs: r.obs, liquido: r.liq }) });
          recSrv.add(x.id); r.id = x.id;
          if (r.desf) await API(`/api/admin/recebimentos/${x.id}/desfazer`, { method: "POST" });
        }
        const f = fotoFinanceiro();
        if (f !== fotoFin) {
          const antes = JSON.parse(fotoFin || '{"d":[],"v":[]}'), agora = JSON.parse(f);
          for (const id of agora.d.filter((id) => !antes.d.includes(id) && recSrv.has(id))) await API(`/api/admin/recebimentos/${id}/desfazer`, { method: "POST" });
          const va = Object.fromEntries(antes.v);
          for (const [n, v] of agora.v) if ((va[n] ?? null) !== v && pedReal[n]) await API(`/api/admin/pedidos/${pedReal[n]}/vencimento`, { method: "POST", body: JSON.stringify({ vence: v }) });
          fotoFin = f;
        }
        });
        await passo(async () => {
        const c = fotoClientes();
        if (c !== fotoCl) {
          const atual = JSON.parse(c), antes = JSON.parse(fotoCl || "{}"), mud = {};
          for (const [id, campos] of Object.entries(atual)) {
            if (JSON.stringify(campos) === JSON.stringify(antes[id])) continue;
            const d = {}; for (const k of EXTRA_CL) if (JSON.stringify(campos[k]) !== JSON.stringify(baseCl[id]?.[k])) d[k] = campos[k];
            mud[id] = Object.keys(d).length ? d : null;
            if (idAntigo[id]) mud[idAntigo[id]] = null; // o que estava no número antigo já veio junto
          }
          await mudarItens("clExtra", mud);
          fotoCl = c;
        }
        });
        await passo(async () => {
        const l = JSON.stringify([S.clListas || [], S.rcTaxa || null, S.fnContas || null]);
        if (l !== fotoListas) {
          const [a, b, cc] = JSON.parse(l), [a0, b0, c0] = JSON.parse(fotoListas || "[[],null,null]");
          if (JSON.stringify(a) !== JSON.stringify(a0)) await API("/api/admin/estado/clListas", { method: "PUT", body: JSON.stringify({ valor: a }) });
          if (JSON.stringify(b) !== JSON.stringify(b0)) await API("/api/admin/estado/rcTaxa", { method: "PUT", body: JSON.stringify({ valor: b }) });
          if (JSON.stringify(cc) !== JSON.stringify(c0)) await API("/api/admin/estado/fnContas", { method: "PUT", body: JSON.stringify({ valor: cc }) });
          fotoListas = l;
        }
        });
        if (falha) throw falha;
      } catch (e) {
        if (e.status === 401) return location.reload();
        toast("Não salvou: " + e.message);
        try { await carregarPedidos(); await carregarClientes(); render(); } catch {}
      }
    });
    return gravando;
  }
  // depois de cada toque ou digitação, a prévia já mudou a tela; conferimos o que mudou e gravamos
  let tConf = 0;
  const agendar = () => { clearTimeout(tConf); tConf = setTimeout(conferirMudancas, 400); };
  document.addEventListener("click", agendar);
  document.addEventListener("change", agendar);
  document.addEventListener("input", (e) => { if (e.target.closest?.("[data-pnota]")) { clearTimeout(tConf); tConf = setTimeout(conferirMudancas, 1200); } });
  window.__painelReal = { conferirMudancas, carregar, relerCrm, gravarCrm: () => gravarCrm().catch(() => {}), // o que falhar vai de novo na próxima conferência
     espera: () => gravando };

  // ===== O que ainda não é de verdade fica escondido (22/12, Fernando: "conserte tudo"). As telas fora do menu estão em NAO_PRONTAS, na prévia =====
  {
    const P = window.__painel, V = P.V;
    const breve = (titulo, txt) => P.ph(titulo, "", ["mais", "Configurar"]) + P.card("", `<div class="cb" style="padding:18px 16px"><b>Ainda não ligado aos dados reais</b><p class="sub" style="margin:6px 0 0">${txt}</p></div>`);
    // Janela de desconto: os números do mês vêm do servidor quando a tela abre
    { const antes = V.janela; let quando = 0;
      V.janela = () => {
        if (Date.now() - quando > 60_000) {
          quando = Date.now();
          API("/api/admin/janela").then((x) => { S.jnRes = x; S.jnErro = false; }).catch(() => { S.jnErro = true; quando = Date.now() - 55_000; }).finally(() => { if (document.querySelector("[data-jnver]") && !document.querySelector("#layer .sheet") && !document.activeElement?.matches?.("input,textarea,select")) P.render(); });
        }
        return antes();
      }; }
    // Compre junto > Das vendas: os pares vêm do servidor quando a aba abre; produto que não está mais no catálogo não aparece
    { const antes = V.junto; let pedindo = false; S.juV = null;
      V.junto = () => {
        if (S._juAba === "vendas" && !S.juV && !pedindo) {
          pedindo = true;
          API("/api/admin/juntos").then((x) => {
            const sku = Object.fromEntries(Object.entries(real).map(([k, r]) => [r.id, k]));
            S.juV = { vendas: x.vendas, pares: x.pares.map(([a, b, n]) => [sku[a], sku[b], n]).filter(([a, b]) => a && b).slice(0, 30) };
          }).catch(() => { S.juV = { erro: true, pares: [] }; setTimeout(() => { S.juV = null; }, 3000); }).finally(() => { pedindo = false; if (S._juAba === "vendas" && !document.querySelector("#layer .sheet")) P.render(); });
        }
        return antes();
      }; }
    // Venda no balcão (PDV): baixa o estoque mas ainda não cria o pedido, o que deixaria caixa e relatórios errados. Fica guardada.
    if (V.pdv) V.pdv = () => breve("Venda no balcão", "A venda no balcão volta quando passar a registrar o pedido junto com a baixa do estoque. Até lá, lance a venda no Olist.");
    { const st = document.createElement("style"); st.textContent = '[data-go="pdv"],[data-act="scanSim"]{display:none!important}'; document.head.append(st); }
    // botões que ainda não fazem nada de verdade: escondidos até ficarem prontos (24/12). Exportar: só gera arquivo na prévia.
    { const st = document.createElement("style"); st.textContent = '[data-act="soon"],[data-act="novoProd"],[data-act="novaOferta"],[data-act="exportar"],[data-act="printQR"],[data-exp1],[data-exprep]{display:none!important}'; document.head.append(st); }
    // Estoque e integração: a situação de verdade (antes: "Olist ainda não conectado" e uma troca de central que não trocava nada)
    V.estoque = () => {
      const { int, ol2 } = situInt, linha = (t, d, b = "") => `<div class="r"><div class="t"><b>${t}</b><small>${d}</small></div>${b}</div>`, sel = (on, a, b) => `<span class="bd ${on ? "ok" : ""}">${on ? a : b}</span>`;
      const topo = P.ph("Estoque e integração", "", ["mais", "Configurar"]);
      if (!int) return topo + P.card("", '<div class="cb" style="padding:18px 16px"><p class="sub" style="margin:0">Não consegui ler a situação agora. Toque em Atualizar no alto da tela.</p></div>');
      const temOlist = !!(ol2?.token || int.olist?.conectado), dono = int.site?.donoEstoque === "plataforma";
      return topo + P.card("Central do estoque", `<div class="rows">${linha(temOlist ? "Olist" : "Este sistema", temOlist ? "Código e estoque vêm do Olist." : "O estoque e as entradas ficam aqui no painel.", sel(true, "Em uso"))}${temOlist ? linha("Última leitura do Olist", ol2 ? `${hora(ol2.lidoEm)}${ol2.erro ? " · " + esc(ol2.erro) : ""}` : "Sem informação", ol2?.token ? '<button class="btn s" data-rl-ol2>Conferir estoque</button>' : "") : ""}${temOlist ? linha("Mandar mudanças do painel ao Olist", int.olist?.escrita ? "O que você muda aqui também vai para o Olist." : "O que você muda aqui vale no painel e no site. No Olist, mude lá também.", sel(int.olist?.escrita, "Ligado", "Desligado")) : ""}${linha("Estoque no site", dono ? "A loja mostra o estoque deste painel." : "A loja ainda usa o estoque publicado por fora do painel.", sel(dono, "Ligado", "Desligado"))}</div>`)
        + (window.__painel.precoCentral?.() ?? "") + '<p class="tiny">Variação sem estoque aparece como esgotada na loja. Para esconder uma, abra o produto e toque em Ordem e esconder.</p>';
    };
    document.addEventListener("click", (e) => { if (e.target.closest?.("[data-rl-ol2]")) olist2Abrir(); });
    // Início: avaliações ainda não existem no site, então não há nada aguardando
    P.S.aval = [];
  }
  // ===== Parceiros (22/12): vendas pelo cupom e CRÉDITO NA LOJA, contado em reais; quem indica a loja recebe COMISSÃO EM PIX =====
  // O percentual do parceiro fica no servidor; o do cliente é o do cupom e vai para o site ao salvar.
  {
    const P = window.__painel, V = P.V;
    const TIPOS = { nutri: "Nutricionista", infl: "Influenciador", acad: "Academia", pers: "Personal", cli: "Clientes antigos" };
    let lista = null, padroes = {}, falha = "", ocupado = false;
    const pct = (n) => String(n).replace(".", ",") + "%";
    const nPct = (v) => { const x = String(v || "").replace(/[%\s]/g, "").replace(",", "."); return /^\d+(\.\d{1,2})?$/.test(x) ? +x : NaN; };
    const I = P.I || (() => ""), semSinal = (t) => String(t || "").normalize("NFD").replace(/[\u0300-\u036f]/g, ""), limpaCodigo = (t) => semSinal(t).toUpperCase().replace(/[^A-Z0-9]/g, "").slice(0, 20);
    const fone = (v) => { const d = String(v || "").replace(/\D/g, "").replace(/^0+/, ""); return d.length > 11 && d.startsWith("55") ? d.slice(2) : d; };
    const foneBonito = (v) => { const d = fone(v); return d.length === 11 ? `(${d.slice(0, 2)}) ${d.slice(2, 7)}-${d.slice(7)}` : d.length === 10 ? `(${d.slice(0, 2)}) ${d.slice(2, 6)}-${d.slice(6)}` : String(v || ""); };
    // erro no próprio campo, com a frase embaixo, até ele ser corrigido
    function erro(campo, msg) {
      const e = typeof campo === "string" ? document.getElementById(campo) : campo; toast(msg); if (!e) return false;
      const d = e.closest("details"); if (d) d.open = true;
      if (e.closest(".rl-pi")?.hidden) { document.getElementById("rpBusca").value = ""; filtrarProds(); }
      e.classList.add("err"); const cx = e.closest("label.f") || e.parentElement; cx.querySelector(".rl-er")?.remove(); cx.insertAdjacentHTML("beforeend", `<small class="rl-er">${esc(msg)}</small>`);
      e.scrollIntoView({ block: "center" }); e.focus({ preventScroll: true });
      const tirar = () => { e.classList.remove("err"); cx.querySelector(".rl-er")?.remove(); }; for (const n of ["input", "change"]) e.addEventListener(n, tirar, { once: true });
      return false;
    }
    const iniciais = (n) => n.split(/\s+/).filter(Boolean).slice(0, 2).map((x) => x[0]).join("").toUpperCase();
    const cupomDe = (c) => (CFG?.cupons || []).find((x) => String(x.codigo).toUpperCase() === c);
    // Onde o cupom desconta (22/12): "skus" = só nesses produtos; "pagina" = página que o link do parceiro abre, com a linha da marca.
    // Escolher os produtos vale para o crédito também: ele conta só o que o cupom cobre.
    const daMarca = (m) => (S.produtos || []).filter((p) => p.marca === m);
    const marcas = () => [...new Set((S.produtos || []).map((p) => p.marca).filter(Boolean))].sort((a, b) => a.localeCompare(b, "pt-BR"));
    const cobertos = (c, m) => { const ks = new Set(c.skus); return daMarca(m).filter((p) => ks.has(p.sku) || (p.vsku || []).some((k) => ks.has(k))); };
    const onde = (c) => {
      if (!Array.isArray(c.skus)) return ", na loja toda";
      const px = Object.keys(c.pcts || {}).length, prop = px ? `, ${px} com desconto próprio` : "";
      const m = c.pagina?.marca; if (!m) return `, só em ${c.skus.length} produtos${prop}`;
      const n = cobertos(c, m).length, t = daMarca(m).length;
      return (n === t ? `, só na linha ${m}` : `, em ${n} dos ${t} produtos da linha ${m}`) + prop;
    };
    // cli = link único para clientes antigos (Fernando, 22/12): mesma página e desconto, sem crédito para ninguém
    const linkDe = (cod) => LINK + (cupomDe(cod)?.pagina?.tipo === "cli" ? "?cliente=" : "?nutri=") + encodeURIComponent(cod);
    // código difícil de adivinhar: quem não recebeu o link não acerta digitando no carrinho
    const codigoNovo = () => "PARCEIRO" + [...crypto.getRandomValues(new Uint8Array(4))].map((n) => "ABCDEFGHJKLMNPQRSTUVWXYZ23456789"[n % 32]).join("");
    const maiorPct = (c) => { const v = c.skus.map((k) => c.pcts?.[k] ?? c.valor), m = Math.max(...v); return (Math.min(...v) < m ? "até " : "") + pct(m); };
    const TITULO = { nutri: "Indicação do nutricionista", infl: "Indicação de", acad: "Indicação da academia", pers: "Indicação do personal", cli: "Desconto especial para" };
    const txtCupom = (c) => (!c ? "ainda não está no site" : (c.tipo === "percent" ? pct(c.valor) : reais(c.valor)) + " para o cliente" + onde(c) + (c.ativo === false ? " · desligado" : ""));
    const ehPix = (p) => p.recebe === "pix", INDICAM = ["infl", "acad", "pers"];
    const quadroPix = `<div class="rl-pcred"><b>Comissão em Pix</b><span>Aqui fica só o registro. Você faz o Pix no seu banco e depois anota o valor pago.</span></div>`;
    const quadro = `<div class="rl-pcred"><b>É crédito na loja, não é dinheiro</b><span>O valor em reais serve só para controlar quanto o parceiro pode gastar em produtos da loja.</span></div>`;
    { const st = document.createElement("style"); st.textContent = `.rl-pcred{border:1px solid #bfdbfe;background:#eff6ff;color:#1e3a8a;border-radius:12px;padding:11px 13px;margin:0 0 12px;font-size:13px;line-height:1.4}.rl-pcred b{display:block;font-size:14px}
.rl-pn{display:grid;grid-template-columns:1fr 1fr;gap:8px;margin:0 0 12px}.rl-pn div{background:#fff;border-radius:12px;padding:10px 12px}.rl-pn b{display:block;font-size:17px}.rl-pn small{color:#55555c;font-size:12px}
.rl-pt{display:block;margin:14px 0 4px;font-size:14px}
.rl-pg{background:#fff;border-radius:16px;padding:16px;margin:0 0 12px}.rl-pg h3{margin:0;font-size:16px}.rl-pg p{margin:3px 0 12px;font-size:13px;color:#55555c;line-height:1.4}.rl-pg .lk{background:#f4f4f5;border-radius:10px;padding:11px 12px;font-size:13px;font-weight:600;margin-bottom:10px;overflow:hidden;white-space:nowrap;text-overflow:ellipsis;user-select:all;-webkit-user-select:all}

.rl-pl{background:#fff;border-radius:12px;padding:4px 12px;margin:0 0 12px;max-height:340px;overflow:auto;-webkit-overflow-scrolling:touch}.rl-pi{display:flex;align-items:center;gap:10px;border-bottom:1px solid #f0f0f1}.rl-pi:last-child{border:0}.rl-pi label{display:flex;align-items:center;gap:10px;min-height:52px;padding:7px 0;flex:1;min-width:0;font-size:14px;line-height:1.3;cursor:pointer}.rl-pi label input{width:20px;height:20px;flex:none;accent-color:#128c4b}.rl-pi label span{flex:1;min-width:0}.rl-pi small{display:block;color:#6b6b72;font-size:12.5px;margin-top:2px}.rl-pq{display:flex;align-items:center;gap:4px;flex:none;font-size:14px;color:#6b6b72}.rl-pq .in{width:56px;min-height:40px;margin:0;padding:6px;text-align:center}.rl-pq .in:disabled{opacity:.35}.rl-pq .in.own{border-color:#128c4b;font-weight:700}
.rl-pi{flex-wrap:wrap;column-gap:10px;row-gap:0}.rl-pi[hidden]{display:none}.rl-pv{flex:0 0 100%;display:flex;gap:6px;margin:0 0 10px;padding-left:30px}.rl-pv span{flex:1;min-width:0;border-radius:9px;background:#f4f4f5;padding:6px 7px;font-size:11.5px;line-height:1.3;color:#6b6b72}.rl-pv b{display:block;font-size:14px;color:#111;white-space:nowrap}.rl-pv .vista{flex-grow:1.3;background:#e9f7ef;color:#0d6b39}.rl-pv .vista b{color:#0d6b39}.rl-pi.fora .rl-pv b,.rl-pi.fora .rl-pv span{color:#6b6b72;background:#f4f4f5;font-weight:500}@media(max-width:480px){.rl-pv{padding-left:0}}.rl-pvz{padding:18px 0;margin:0;text-align:center;font-size:14px;color:#6b6b72}
.rl-pf{display:flex;align-items:center;gap:14px;margin:0 0 14px}.rl-pf canvas,.rl-pf .sem{width:112px;height:112px;border-radius:50%;flex:none;background:#fff;border:4px solid #fff;box-shadow:0 0 0 1px #dcdce0,0 6px 16px -6px rgba(0,0,0,.35)}.rl-pf canvas{touch-action:none;cursor:grab}.rl-pf .sem{display:grid;place-items:center;color:#8a8a92;font-size:12.5px}.rl-pf .cx{flex:1;min-width:0}.rl-pf .cx b{display:block;font-size:14px}.rl-pf .cx small{display:block;color:#6b6b72;font-size:12.5px;line-height:1.35;margin:2px 0 8px}.rl-pf .cx .bt{display:flex;flex-wrap:wrap;gap:8px}.rl-pf input[type=range]{width:100%;margin:0 0 8px;accent-color:#128c4b}
.rl-er{display:block;color:#b42318;font-weight:600;font-size:12.5px;line-height:1.35;margin-top:5px}
#rpForm .in:focus:not(.err){border-color:#1d4ed8;box-shadow:0 0 0 3px #1d4ed822}
.rl-bx{background:#fff;border-radius:16px;padding:15px 15px 3px;margin:0 0 12px;box-shadow:0 0 0 1px var(--line) inset}.rl-bx>h3{display:flex;align-items:center;gap:10px;margin:0 0 13px;font:700 15px Inter,sans-serif}.rl-bx>h3 i{width:32px;height:32px;border-radius:10px;display:grid;place-items:center;background:#eaf0ff;color:#1d4ed8;flex:none}.rl-bx>h3 i .i{width:17px;height:17px}.rl-bx>h3 small{display:block;font:400 12.5px/1.35 Inter,sans-serif;color:var(--ink2);margin-top:1px}
.rl-bx .rl-dt .pxsearch{margin:0 0 10px}.rl-bx .rl-pl{max-height:420px;padding:0;margin:0 0 10px;border-radius:0}.rl-dt{margin:0 0 13px;border:1px solid var(--line);border-radius:12px;padding:0 12px}.rl-dt summary{display:flex;align-items:center;gap:10px;min-height:54px;cursor:pointer;list-style:none;font-size:14px}.rl-dt summary::-webkit-details-marker{display:none}.rl-dt summary span{flex:1}.rl-dt summary b{display:block}.rl-dt summary small{color:var(--ink2);font-size:12.5px}.rl-dt summary>.i{width:16px;height:16px;color:var(--ink3);transition:transform .15s;transform:rotate(90deg)}.rl-dt[open] summary>.i{transform:rotate(-90deg)}
.rl-av{display:flex;align-items:center;gap:10px;background:#fff7e6;color:#7a4a00;border-radius:12px;padding:10px 12px;margin:0 0 12px;font-size:13px;line-height:1.4}.rl-av span{flex:1}.rl-av button{border:0;background:none;color:inherit;font:700 13px Inter,sans-serif;text-decoration:underline;padding:8px 0;cursor:pointer;white-space:nowrap}
.rl-go{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:10px;margin:0 0 14px}.rl-go .clgo.az{grid-column:auto}@media(max-width:860px){.rl-go{grid-template-columns:1fr 1fr;gap:8px}.rl-go .clgo.az{grid-column:1/-1}.rl-go .clgo:nth-child(even):last-child{grid-column:1/-1;flex-direction:row;align-items:center}}
.rl-ls{display:grid;gap:8px;margin:0 0 14px}@media(min-width:861px){.rl-ls{grid-template-columns:repeat(auto-fill,minmax(340px,1fr))}}.rl-ls .clgo{flex-direction:row;align-items:center;width:100%;padding:12px 14px}.rl-ls .clgo>.i:last-child{display:block}.rl-ls .clgo small{overflow:hidden;text-overflow:ellipsis}.rl-ls .num{text-align:right;flex:none}.rl-ls .num b{font-variant-numeric:tabular-nums}
.rl-ft{position:relative;width:46px;height:46px;flex:none;border-radius:50%;background:#eef2ff;color:#3446b5;display:grid;place-items:center;font:700 15px Inter,sans-serif;overflow:hidden}.rl-ft img{position:absolute;inset:0;width:100%;height:100%;object-fit:cover;background:#fff}.rl-ft .i{width:21px;height:21px}.rl-ft.g{width:62px;height:62px;font-size:20px}
.rl-cb{display:flex;align-items:center;gap:13px;margin:0 0 13px}.rl-cb>div{flex:1;min-width:0}.rl-cb b{display:block;font:750 17px/1.25 Archivo,Inter,sans-serif}.rl-cb small{display:block;color:var(--ink2);font-size:13px;margin-top:2px}
.rl-ac{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:8px}.rl-ac button{display:flex;flex-direction:column;align-items:center;gap:7px;border:0;background:#f7f7f8;border-radius:14px;padding:12px 2px 10px;font:600 12.5px Inter,sans-serif;color:var(--ink);cursor:pointer;transition:transform .1s}.rl-ac button:active{transform:scale(.96)}.rl-ac i{width:40px;height:40px;border-radius:12px;display:grid;place-items:center;background:#fff;box-shadow:0 0 0 1px var(--line) inset}.rl-ac i .i{width:20px;height:20px}.rl-ac .wa i{background:#128c4b;color:#fff;box-shadow:none}
.rl-pn div{box-shadow:0 0 0 1px var(--line) inset}.rl-st{display:flex;align-items:flex-start;gap:8px;border-radius:12px;padding:10px 12px;margin:0 0 12px;font-size:13px;line-height:1.4;background:#f4f4f5;color:#55555c}.rl-st:before{content:"";width:8px;height:8px;border-radius:50%;background:currentColor;flex:none;margin-top:5px}.rl-st.ok{background:#e7f6ed;color:#146c37}.rl-st.wa{background:#fff3d6;color:#8a5a00}
.rl-salva #layer .sheet{pointer-events:none}.rl-salva #layer .sbody{opacity:.55}
.rl-pc{display:flex;align-items:center;justify-content:space-between;gap:8px;margin:0 0 8px;font-size:13px}`; document.head.append(st); }
    async function carregarParceiros() {
      try { const r = await API("/api/admin/parceiros"); lista = r.itens; padroes = r.padroes || {}; falha = ""; } catch (e) { if (e.status === 401) return location.reload(); falha = e.message; }
      if (location.hash === "#parceiros") render();
    }
    const vazio = (t) => P.card("", `<p class="sub" style="padding:18px 16px;margin:0">${t}</p>`);
    const foto = (p, g) => { const c = cupomDe(p.cupom), f = c?.pagina?.foto; return `<span class="rl-ft${g ? " g" : ""}">${p.tipo === "cli" ? I("clientes") : esc(iniciais(p.nome))}${f ? `<img alt="" src="${esc(enviadas[f]?.toDataURL() || LOJA + f)}">` : ""}</span>`; };
    // foto que ainda não chegou ao site: some a imagem e ficam as iniciais
    document.addEventListener("error", (e) => { if (e.target.parentElement?.classList?.contains("rl-ft")) e.target.remove(); }, true);
    const selo = (c) => (!c ? '<span class="bd er">Falta o cupom no site</span>' : c.ativo === false ? '<span class="bd">Desligado</span>' : "");
    const vendasTxt = (n) => `${n} venda${n === 1 ? "" : "s"}`;
    V.parceiros = () => {
      const topo = P.ph("Parceiros") + P.pseg("parceiros");
      if (falha) return topo + vazio("Não consegui carregar: " + esc(falha) + ' <button class="btn s" data-rprec style="margin-top:10px">Tentar de novo</button>');
      if (!lista) { if (!ocupado) { ocupado = true; carregarParceiros().finally(() => { ocupado = false; }); } return topo + vazio("Carregando..."); }
      const parc = lista.filter((p) => p.tipo !== "cli"), clis = lista.filter((p) => p.tipo === "cli"), semLink = !clis.some((p) => cupomDe(p.cupom)?.ativo !== false);
      const s = (k) => parc.reduce((a, p) => a + p[k], 0), pixPagar = parc.reduce((a, p) => a + (ehPix(p) ? Math.max(0, p.saldo) : 0), 0), n = parc.reduce((a, p) => a + p.vendas.length, 0), R = lerRascunho("novo"), Rc = lerRascunho("cli");
      const go = (d, cor, ic, t, sub) => `<button class="clgo ${cor}" ${d}><span class="pxi">${I(ic)}</span><span class="t"><b>${t}</b><small>${sub}</small></span>${I("chev")}</button>`;
      const linha = (p, val, leg) => `<button class="clgo" data-rpver="${p.id}">${foto(p)}<span class="t"><b>${esc(p.nome)}</b><small>${p.tipo === "cli" ? esc(p.cupom) : TIPOS[p.tipo] || ""} · ${vendasTxt(p.vendas.length)}</small>${selo(cupomDe(p.cupom))}</span><span class="num"><b>${reais(val)}</b><small>${leg}</small></span>${I("chev")}</button>`;
      return topo + `<section class="pxhero"><div class="pxtop"><span class="pxk">Crédito na loja, não é dinheiro</span></div><div class="pxbig"><b>${reais(parc.reduce((a, p) => a + (ehPix(p) ? 0 : p.saldo), 0))}</b></div><div class="pxmeta">${parc.some((p) => ehPix(p)) ? `<span><b>${reais(pixPagar)}</b> em Pix a pagar</span>` : ""}<span><b>${reais(s("vendido"))}</b> vendidos</span><span><b>${n}</b> pedido${n === 1 ? "" : "s"}</span><span><b>${reais(s("aLiberar"))}</b> a liberar</span></div></section>`
        + `<div class="rl-go">${R ? go("data-rpnovo", "az", "edit", "Continuar cadastro", esc(R.c.rpN || "Você tinha começado um")) : go("data-rpnovo", "az", "plus", "Novo parceiro", "Cupom, página e link prontos")}`
        + (semLink ? go("data-rpcli", "ok", "compartilhar", Rc ? "Continuar link dos clientes" : "Link para clientes antigos", "Um link só, sem gerar crédito") : "")
        + go('data-rppad="nutri"', "inf", "filtro", "Padrão dos nutricionistas", esc(txtPadrao(padroes.nutri))) + go('data-rppad="indica"', "inf", "filtro", "Padrão de quem indica", esc(txtPadrao(padroes.infl, 1))) + "</div>"
        + '<b class="rl-pt">Parceiros</b>' + (parc.length ? `<div class="rl-ls">${parc.map((p) => linha(p, p.saldo, ehPix(p) ? "a pagar em Pix" : "de crédito")).join("")}</div>` : vazio("Nenhum parceiro ainda. Toque em Novo parceiro para cadastrar o primeiro."))
        + (clis.length ? `<b class="rl-pt">Clientes antigos</b><div class="rl-ls">${clis.map((p) => linha(p, p.vendido, "vendidos")).join("")}</div>` : "");
    };
    const txtPadrao = (d, com) => (!d ? "Ainda não definido. Preenche sozinho os próximos cadastros." : `${pct(d.desconto)} para o cliente${d.marca ? "" : ", na loja toda"} · ${pct(d.credito)} de ${com ? "comissão" : "crédito"}`);
    // Painel do parceiro (Fernando, 22/12): link particular + PIN, só leitura. O PIN aparece uma vez, ao criar ou trocar.
    const blocoAcesso = (p) => {
      const a = p.acesso, d = (iso) => new Date(iso).toLocaleString("pt-BR", { day: "2-digit", month: "2-digit", hour: "2-digit", minute: "2-digit" });
      const b = (acao, ic, t) => `<button data-rpac="${p.id}/${acao}"><i>${I(ic)}</i>${t}</button>`;
      return `<section class="rl-pg" id="rpAc"><h3>Painel do parceiro</h3><p>Página só dele, com PIN, para acompanhar as vendas e ${ehPix(p) ? "a comissão" : "o crédito"}. Não mostra dados dos clientes, o que foi comprado, custo nem lucro.</p>`
        + (!a ? `<button class="btn p" data-rpac="${p.id}/criar">Criar acesso</button>`
          : `<div class="rl-st ${a.ativo && !a.travado ? "ok" : "wa"}">${!a.ativo ? "Bloqueado. Ele não consegue entrar." : a.travado ? "Travado por muitas tentativas erradas. Toque em Trocar PIN." : a.ultimo ? "Liberado. Última entrada: " + d(a.ultimo) + "." : "Liberado. Ainda não entrou."}</div>
<div class="rl-ac" style="grid-template-columns:repeat(3,minmax(0,1fr))">${b("copiar", "copy", "Copiar link")}${b("pin", "edit", "Trocar PIN")}${a.ativo ? b("bloquear", "x", "Bloquear") : b("liberar", "eye", "Liberar")}</div>`) + "</section>";
    };
    let entrega = null; // { id, link, pin } mostrado uma vez
    const telaPinNovo = (p, r) => { entrega = { id: p.id, ...r }; P.sheet("Acesso do parceiro", `<div class="sbody"><section class="rl-pg"><h3>PIN de ${esc(p.nome.split(/\s+/)[0])}</h3><p>Anote ou mande agora: por segurança, o PIN não aparece de novo. Se perder, é só trocar.</p><div id="rpPin" style="font:800 38px/1.2 Archivo,Inter,sans-serif;letter-spacing:.12em;text-align:center;background:#f4f4f5;border-radius:14px;padding:14px;margin:0 0 12px;user-select:all;-webkit-user-select:all">${esc(r.pin)}</div><div class="lk">${esc(r.link.replace(/^https:\/\//, ""))}</div></section></div>`, `<button class="btn s" data-rpver="${p.id}">Fechar</button><span style="flex:1"></span><button class="btn p" data-rpac="${p.id}/mandar">Mandar no WhatsApp</button>`); };
    const achar = (id) => (lista || []).find((p) => p.id === Number(id));
    function ficha(id) {
      const p = achar(id); if (!p) return;
      const cp = cupomDe(p.cupom), dia = (iso) => new Date(iso).toLocaleDateString("pt-BR", { day: "2-digit", month: "2-digit" });
      const pg = cp?.ativo !== false && cp?.pagina, soCupom = cp && !cp.pagina && cp.ativo !== false, prim = p.nome.split(/\s+/)[0], cli = p.tipo === "cli";
      const ac = (d, ic, t, cl = "") => `<button ${d} class="${cl}"><i>${I(ic)}</i>${t}</button>`;
      const pagina = `<section class="rl-pg"><div class="rl-cb">${foto(p, 1)}<div><b>${esc(p.nome)}</b><small>${cli ? "Cupom" : (TIPOS[p.tipo] || "") + " · cupom"} ${esc(p.cupom)}</small></div></div>
${pg ? `<div class="rl-st" id="rpNoAr" data-cupom="${esc(p.cupom)}">Conferindo se já está no site...</div><div class="lk">${esc(linkDe(p.cupom).replace(/^https:\/\//, ""))}</div>`
        : soCupom ? `<div class="rl-st" id="rpNoAr" data-cupom="${esc(p.cupom)}" data-so="cupom">Conferindo se já está no site...</div>`
        : `<div class="rl-st wa">${!cp ? "O cupom ainda não está no site, então não dá desconto. Toque em Editar e depois em Salvar." : cp.pagina ? "O cupom está desligado, então o link não abre a página. Toque em Ligar link." : "O cupom está desligado, então não dá desconto. Toque em Ligar cupom."}</div>`}
<div class="rl-ac"${pg ? "" : ` style="grid-template-columns:${soCupom ? "repeat(3,minmax(0,1fr))" : "1fr"}"`}>${soCupom ? ac(`data-rpzap="${p.id}"`, "zap", "WhatsApp", "wa") + ac(`data-rpcop="${p.id}"`, "copy", "Copiar cupom") : pg ? ac(`data-rpzap="${p.id}"`, "zap", "WhatsApp", "wa") + ac(`data-rpcop="${p.id}"`, "copy", "Copiar link") + ac(`data-rppag="${p.id}"`, "eye", "Ver página") : ""}${ac(`data-rpedit="${p.id}"`, "edit", "Editar")}</div>
${pg ? `<p style="margin:12px 0 0">${cli ? "Mande o mesmo link para todos." : `Você e ${esc(prim)} mandam o mesmo link.`} Ele abre a linha ${esc(pg.marca)} com o cupom já aplicado.</p>` : soCupom ? `<p style="margin:12px 0 0">${esc(prim)} divulga o cupom e o cliente digita no site${Array.isArray(cp.skus) ? "" : ". Vale na loja toda"}.</p>` : ""}</section>`;
      const item = (t, sub, num = "") => `<div class="r"><div class="t"><b>${t}</b><small>${sub}</small></div>${num}</div>`;
      const vendas = (f) => `<b class="rl-pt">Vendas</b>${p.vendas.length ? `<div class="rows">${p.vendas.slice(0, 50).map(f).join("")}</div>${p.vendas.length > 50 ? '<p class="tiny">Mostrando as 50 mais recentes. Os totais contam todas.</p>' : ""}` : '<p class="sub">Nenhuma venda com esse cupom ainda.</p>'}`;
      const pe = `${cp ? `<button class="btn t" data-rplig="${p.id}/${cp.ativo === false ? 1 : 0}">${cp.ativo === false ? "Ligar" : "Desligar"} ${cp.pagina ? "link" : "cupom"}</button>` : ""}<span style="flex:1"></span>${!cli && p.saldo > 0 ? `<button class="btn p" data-rpuso="${p.id}">${ehPix(p) ? "Registrar Pix pago" : "Registrar crédito usado"}</button>` : '<button class="btn s" data-close>Fechar</button>'}`;
      if (cli) P.sheet("Link dos clientes", `<div class="sbody">${pagina}
<div class="rl-pn"><div><b>${reais(p.vendido)}</b><small>vendido em produtos</small></div><div><b>${p.vendas.length}</b><small>pedido${p.vendas.length === 1 ? "" : "s"}</small></div></div>
<div class="rows">${item("Desconto do cliente", esc(txtCupom(cp)))}</div>
<p class="tiny">Quem recebe o link pode repassar. Se ele se espalhar, toque em Desligar link e crie outro.</p>
${vendas((v) => item(`#${v.numero} · ${esc(v.cliente || "Cliente")}`, dia(v.em), `<b class="num">${reais(v.base)}</b>`))}</div>`, pe);
      else P.sheet("Parceiro", `<div class="sbody">${pagina}
<div class="rl-pn"><div><b>${reais(p.saldo)}</b><small>${ehPix(p) ? "comissão a pagar" : "crédito disponível"}</small></div><div><b>${reais(p.aLiberar)}</b><small>a liberar na entrega</small></div><div><b>${reais(p.vendido)}</b><small>vendido em produtos</small></div><div><b>${reais(p.usado)}</b><small>${ehPix(p) ? "já pago" : "crédito já usado"}</small></div></div>${ehPix(p) ? quadroPix : quadro}
${blocoAcesso(p)}
<div class="rows">${item("Desconto do cliente", esc(txtCupom(cp)))}${item(`O parceiro ganha ${pct(p.pct)}`, `${ehPix(p) ? "de comissão em Pix" : "em crédito na loja"}, sobre os produtos${Array.isArray(cp?.skus) ? " do cupom" : ""} pagos, sem frete`)}</div>
${vendas((v) => item(`#${v.numero} · ${esc(v.cliente || "Cliente")}`, `${dia(v.em)} · ${reais(v.base)} · ${pct(v.pct)} · ${v.liberado ? "liberado" : "libera na entrega"}`, `<b class="num">${reais(v.credito)}</b>`))}
${p.usos.length ? `<b class="rl-pt">${ehPix(p) ? "Pagamentos" : "Crédito usado"}</b><div class="rows">${p.usos.map((u) => item(reais(u.valor) + (u.desfeito ? " (desfeito)" : ""), `${u.forma === "pix" ? "Pix" : "Crédito na loja"} · ${dia(u.em)}${u.nota ? " · " + esc(u.nota) : ""}`, u.desfeito ? "" : `<button class="btn s" data-rpdesf="${p.id}/${u.id}">Desfazer</button>`)).join("")}</div>` : ""}</div>`, pe);
      if (pg || soCupom) verNoAr();
    }
    // o site leva alguns minutos para receber o cupom: a ficha confere e avisa quando o link já funciona
    let relogio = 0;
    async function verNoAr() {
      clearTimeout(relogio); const el = document.getElementById("rpNoAr"); if (!el) return;
      const r = await API("/api/admin/parceiros/no-ar?cupom=" + encodeURIComponent(el.dataset.cupom)).catch(() => ({ noAr: null }));
      if (!el.isConnected) return;
      el.className = "rl-st " + (r.noAr ? "ok" : r.noAr === false ? "wa" : "");
      if (el.dataset.so) el.textContent = r.noAr ? "No ar. O cupom já pode ser divulgado." : r.noAr === false ? "Chegando ao site, leva até 10 minutos. Espere ficar verde para divulgar." : "Não consegui conferir se o site já recebeu o cupom. Teste no site antes de divulgar.";
      else el.textContent = r.noAr ? "No ar. O link já pode ser enviado." : r.noAr === false ? "Chegando ao site, leva até 10 minutos. Espere ficar verde para mandar o link." : "Não consegui conferir se o site já recebeu. Abra em Ver página antes de mandar.";
      if (!r.noAr) relogio = setTimeout(verNoAr, 20_000);
    }
    // Figurinha do parceiro (Fernando, 22/12): recorte redondo, arrasta para posicionar e aproxima; sem foto fica o desenho.
    // F = { atual: caminho no site | null, img: foto escolhida agora, x, y, z } ; vai para o servidor só ao salvar.
    let F = null;
    const enviadas = {}; // as desta sessão: o site leva alguns minutos para mostrar a foto nova
    const blocoFoto = () => `<div class="rl-pf" id="rpF">${F.img || F.atual ? '<canvas id="rpFc" width="320" height="320"></canvas>' : '<span class="sem">Sem foto</span>'}<div class="cx"><b>Foto na página (opcional)</b><small>${F.img ? "Arraste para posicionar e use a barra para aproximar." : F.atual ? "Aparece no topo da página." : "Vira uma figurinha redonda no topo. Sem foto, fica o desenho."}</small>${F.img ? `<input type="range" id="rpFz" min="1" max="4" step="0.02" value="${F.z}" aria-label="Aproximar">` : ""}<div class="bt"><button type="button" class="btn s" data-rpfoto="1">${F.img || F.atual ? "Trocar" : "Escolher foto"}</button>${F.img || F.atual ? '<button type="button" class="btn t" data-rpfotox="1">Tirar</button>' : ""}</div></div><input type="file" id="rpFi" accept="image/*" hidden></div>`;
    function desenharFoto() {
      const c = document.getElementById("rpFc"); if (!c) return;
      const x = c.getContext("2d"), im = F.img || F.site; x.fillStyle = "#fff"; x.fillRect(0, 0, 320, 320);
      if (!im) return;
      if (!F.img) return x.drawImage(im, 0, 0, 320, 320);
      const e = (320 / Math.min(im.width, im.height)) * F.z, w = im.width * e, h = im.height * e;
      F.x = Math.min(0, Math.max(320 - w, F.x)); F.y = Math.min(0, Math.max(320 - h, F.y));
      x.imageSmoothingQuality = "high"; x.drawImage(im, F.x, F.y, w, h);
    }
    const redesenharBloco = () => { document.getElementById("rpF").outerHTML = blocoFoto(); desenharFoto(); };
    function abrirFoto(atual) {
      F = { atual: atual || null, img: null, site: null, x: 0, y: 0, z: 1 };
      if (enviadas[F.atual]) F.site = enviadas[F.atual];
      else if (F.atual) { const im = new Image(), f = F; im.crossOrigin = "anonymous"; im.onload = () => { f.site = im; if (F === f) desenharFoto(); }; im.src = LOJA + F.atual; }
    }
    async function lerFoto(arq) {
      if (!arq) return;
      const url = URL.createObjectURL(arq);
      try {
        const orig = new Image(), dono = F; orig.src = url; await orig.decode();
        if (!orig.width || !orig.height) throw 0;
        if (F !== dono || !document.getElementById("rpF")) return; // fechou a janela enquanto a foto abria
        // foto de celular tem até 48 megapixels: trabalha com uma cópia menor para não travar ao arrastar
        const im = document.createElement("canvas"), k = Math.min(1, 1000 / Math.min(orig.width, orig.height)); im.width = Math.max(1, Math.round(orig.width * k)); im.height = Math.max(1, Math.round(orig.height * k));
        const x2 = im.getContext("2d"); x2.fillStyle = "#fff"; x2.fillRect(0, 0, im.width, im.height); x2.drawImage(orig, 0, 0, im.width, im.height);
        const e = 320 / Math.min(im.width, im.height);
        Object.assign(F, { img: im, txt: null, z: 1, x: (320 - im.width * e) / 2, y: im.height > im.width ? (320 - im.height * e) / 4 : 0 }); // retrato: o rosto costuma estar mais em cima
        redesenharBloco(); guardarRascunho();
      } catch { const i = document.getElementById("rpFi"); if (i) i.value = ""; toast("Não consegui abrir essa foto. Tente outra, em JPG ou PNG."); }
      finally { URL.revokeObjectURL(url); }
    }
    // caminho da foto para o cupom: envia a nova, mantém a atual ou null
    async function enviarFoto() {
      if (!F.img) return F.atual;
      const c = document.getElementById("rpFc"); let d = c.toDataURL("image/webp", 0.9);
      if (!d.startsWith("data:image/webp")) d = c.toDataURL("image/jpeg", 0.9); // iPhone não grava webp
      const { foto } = await API("/api/admin/parceiros/foto", { method: "POST", body: JSON.stringify({ foto: d }) });
      enviadas[foto] = c;
      return foto;
    }
    {
      let ult = null;
      document.addEventListener("pointerdown", (ev) => { if (ev.target.id === "rpFc" && F?.img) { ult = [ev.clientX, ev.clientY]; ev.target.setPointerCapture(ev.pointerId); } });
      document.addEventListener("pointermove", (ev) => { if (!ult) return; const k = 320 / ev.target.clientWidth || 1; F.x += (ev.clientX - ult[0]) * k; F.y += (ev.clientY - ult[1]) * k; ult = [ev.clientX, ev.clientY]; desenharFoto(); });
      for (const n of ["pointerup", "pointercancel"]) document.addEventListener(n, () => { ult = null; });
      document.addEventListener("input", (ev) => { if (ev.target.id !== "rpFz") return; const z = +ev.target.value, r = z / F.z; F.x = 160 - (160 - F.x) * r; F.y = 160 - (160 - F.y) * r; F.z = z; desenharFoto(); });
    }
    // onde o cupom vale + produtos + frase da página: o mesmo bloco no cadastro e no padrão
    const caixa = (ic, t, sub, corpo, id = "") => `<section class="rl-bx"${id}><h3><i>${I(ic)}</i><span>${t}${sub ? `<small>${sub}</small>` : ""}</span></h3>${corpo}</section>`;
    const blocoLinha = (linha, marca, base, titulo, nome) => caixa("produtos", "Onde o cupom vale", "", `<label class="f"><select class="in" id="rpO1" aria-label="Onde o cupom vale"><option value="linha"${linha ? " selected" : ""}>Só em uma linha, com página e link</option><option value="loja"${linha ? "" : " selected"}>Na loja toda, sem página</option></select></label>
<div data-rplinha${linha ? "" : " hidden"}><label class="f">Marca<select class="in" id="rpM"><option value="">Escolha a marca</option>${marcas().map((m) => `<option${m === marca ? " selected" : ""}>${esc(m)}</option>`).join("")}</select></label>
<div id="rpProds">${marca ? listaProds(marca, base) : ""}</div></div>`)
      + caixa("photo", "Página do link", "", `${nome === null ? "" : blocoFoto()}<div><label class="f">Frase em cima do nome<input class="in" id="rpPt" maxlength="40" value="${esc(titulo)}"></label>${nome === null ? "" : `<label class="f">Nome na página<input class="in" id="rpPn" maxlength="40" value="${esc(nome)}" placeholder="Igual ao nome"></label>`}</div>`, ` data-rplinha${linha ? "" : " hidden"}`);
    // lê o bloco acima; false = falta algo (já avisou)
    function lerLinha() {
      const g = (s) => document.getElementById(s);
      if (g("rpO1")?.value !== "linha") return null;
      const marca = g("rpM").value, skus = [...document.querySelectorAll("[data-rpsku]")].filter((x) => x.checked).map((x) => x.dataset.rpsku);
      if (!marca) return erro("rpM", "Escolha a marca da linha em que o cupom vale.");
      if (!skus.length) return erro(document.querySelector("[data-rpsku]") || "rpM", "Marque pelo menos um produto para o cupom.");
      const pcts = {};
      for (const x of document.querySelectorAll("[data-rppct]")) {
        if (x.disabled || !x.value.trim()) continue;
        const v = nPct(x.value);
        if (!(v > 0 && v <= 90)) return erro(x, "Use um número maior que 0 e até 90, ou deixe em branco.");
        if (v !== nPct(g("rpD").value)) pcts[x.dataset.rppct] = v;
      }
      return { skus, pcts, marca, titulo: g("rpPt").value.trim() };
    }
    const doPadrao = (d) => (d?.marca ? { skus: d.skus, pcts: d.pcts, pagina: { marca: d.marca } } : null);
    // Padrão do tipo: preenche o cadastro novo; quem já está cadastrado não muda
    function formPadrao(tipo) {
      const ind = tipo === "indica", d0 = padroes[ind ? "infl" : tipo], d = d0 || { desconto: "", credito: ind ? 5 : 8, marca: "", titulo: TITULO[tipo] || "" };
      P.sheet(ind ? "Padrão de quem indica" : "Padrão dos nutricionistas", `<div class="sbody" id="rpForm"><p class="sub">${ind ? "Vale para influenciador, academia e personal, que recebem em Pix. O cadastro novo" : "Todo nutricionista novo"} já vem preenchido assim, e você ainda pode mudar em cada um. Quem já está cadastrado não muda.</p>
${caixa("pct", ind ? "Desconto e comissão" : "Desconto e crédito", "", `<div class="g2"><label class="f">Desconto do cliente (%)<input class="in" id="rpD" inputmode="decimal" maxlength="6" value="${String(d.desconto).replace(".", ",")}" placeholder="Ex.: 5"></label><label class="f">${ind ? "Comissão dele (%)" : "Crédito do parceiro (%)"}<input class="in" id="rpP" inputmode="decimal" maxlength="6" value="${String(d.credito).replace(".", ",")}"></label></div>`)}
${blocoLinha(d0 ? !!d.marca : !ind, d.marca, doPadrao(d), d.titulo, null)}
<p class="tiny">O cupom do parceiro soma com o desconto do Pix e não soma com outro cupom nem com o "leve mais, pague menos".</p></div>`,
        `<span style="flex:1"></span><button class="btn s" data-close>Cancelar</button><button class="btn p" data-rppadok="${tipo}">Salvar padrão</button>`);
      contar();
    }
    async function salvarPadraoTipo(tipo) {
      const g = (s) => document.getElementById(s), desconto = nPct(g("rpD").value), credito = nPct(g("rpP").value);
      if (!(desconto > 0 && desconto <= 90)) return erro("rpD", "Use um número maior que 0 e até 90.");
      if (!(credito > 0 && credito <= 40)) return erro("rpP", "Use um número maior que 0 e até 40.");
      const l = lerLinha();
      if (l === false) return;
      await API("/api/admin/parceiros/padrao/" + tipo, { method: "PUT", body: JSON.stringify({ desconto, credito, ...(l || { marca: "", titulo: "", skus: [], pcts: {} }) }) });
      closeSheet(true); await carregarParceiros(); toast("Padrão salvo. Vale para os próximos cadastros.");
    }
    // novo = o que já foi digitado, quando o tipo muda no meio do cadastro
    function formulario(id, novo) {
      const tipo0 = id ? achar(id).tipo : novo?.tipo || "nutri", cli = tipo0 === "cli";
      // clientes antigos começam com o desconto dos nutricionistas; depois de criado, um não mexe no outro
      const semCupom = !id || !cupomDe(achar(id).cupom); // cadastrado, mas o cupom não chegou ao site: também vem com o padrão
      const pad0 = !semCupom ? null : padroes[cli ? "nutri" : tipo0], pad = cli && pad0 ? { ...pad0, titulo: padroes.cli?.titulo || TITULO.cli } : pad0;
      const p = id ? achar(id) : { nome: "", telefone: "", cupom: "", ...novo, tipo: tipo0, recebe: INDICAM.includes(tipo0) ? "pix" : "credito", chavePix: novo?.chavePix || "", pct: pad?.credito ?? (INDICAM.includes(tipo0) ? 5 : 8) }, cp = id ? cupomDe(p.cupom) : null;
      const fixo = cp && cp.tipo !== "percent";
      // parceiro novo: vem com o padrão do tipo (Fernando, 22/12); nutricionista sem padrão começa em "uma linha", sem marca
      const linha = cp ? Array.isArray(cp.skus) : pad ? !!pad.marca : semCupom && p.tipo === "nutri", marca = cp ? cp.pagina?.marca || "" : pad?.marca || "";
      if (id && !CFG) return toast("As configurações da loja não carregaram. Atualize a página e tente de novo.");
      if (!novo?.manter) abrirFoto(cp?.pagina?.foto);
      const chave = id ? "e" + id : cli ? "cli" : "novo", R = novo?.manter ? null : lerRascunho(chave);
      P.sheet(cli ? (id ? "Editar link dos clientes" : "Link para clientes antigos") : id ? "Editar parceiro" : "Novo parceiro", `<div class="sbody" id="rpForm" data-chave="${chave}">${R ? '<div class="rl-av"><span>Voltou como você deixou.</span><button type="button" data-rpzero>Começar do zero</button></div>' : ""}${(S.pend || []).length ? '<div class="rl-av"><span>Há mudanças da loja esperando publicação. Publique ou descarte antes de salvar aqui.</span></div>' : ""}
${caixa("clientes", cli ? "Clientes antigos" : "Quem é", cli ? "Esse link não gera crédito para ninguém." : "", `<label class="f">Nome<input class="in" id="rpN" maxlength="60" autocomplete="off" value="${esc(p.nome)}"></label>
<div class="g2"${cli ? ' style="display:none"' : ""}><label class="f">Tipo<select class="in" id="rpT">${Object.entries(TIPOS).filter(([k]) => (k === "cli") === cli).map(([k, l]) => `<option value="${k}"${p.tipo === k ? " selected" : ""}>${l}</option>`).join("")}</select></label><label class="f">WhatsApp (opcional)<input class="in" id="rpW" inputmode="tel" maxlength="20" autocomplete="off" placeholder="(81) 99999-9999" value="${esc(foneBonito(p.telefone))}"></label></div>`)}
${caixa("gift", "Cupom e desconto", "", `<label class="f">Cupom<input class="in" id="rpC" maxlength="30" autocomplete="off" autocapitalize="characters" autocorrect="off" spellcheck="false" value="${esc(p.cupom)}"${id && p.temPedido ? " disabled" : ' placeholder="Ex.: SAMUELNUTRI"'}></label>${id && p.temPedido ? '<p class="tiny">O código não muda mais porque já tem pedido com ele. O desconto e os produtos você muda quando quiser.</p>' : ""}
<div class="g2"><label class="f">Desconto do cliente (%)<input class="in" id="rpD" inputmode="decimal" maxlength="6" value="${fixo ? "" : String(cp ? cp.valor : pad?.desconto ?? "").replace(".", ",")}" placeholder="Ex.: 5"${fixo ? " disabled" : ""}></label>${cli ? "" : `<label class="f"><span id="rpPl">${ehPix(p) ? "Comissão dele (%)" : "Crédito do parceiro (%)"}</span><input class="in" id="rpP" inputmode="decimal" maxlength="6" value="${String(p.pct || (pad?.credito ?? 8)).replace(".", ",")}"></label>`}</div>${fixo ? '<p class="tiny">Esse cupom dá desconto em reais: o valor muda em Cupons.</p>' : ""}`)}
${cli ? "" : caixa("money", "Como o parceiro recebe", "", `<label class="f"><select class="in" id="rpR" aria-label="Como o parceiro recebe"><option value="pix"${ehPix(p) ? " selected" : ""}>Comissão em Pix</option><option value="credito"${ehPix(p) ? "" : " selected"}>Crédito na loja</option></select></label><label class="f" id="rpKl"${ehPix(p) ? "" : ` style="display:none"`}>Chave Pix (opcional)<input class="in" id="rpK" maxlength="100" autocomplete="off" autocapitalize="none" spellcheck="false" value="${esc(p.chavePix || "")}"></label>`)}
${fixo ? "" : blocoLinha(linha, marca, cp?.skus ? cp : doPadrao(pad), cp?.pagina?.titulo || pad?.titulo || TITULO[p.tipo] || "", cp?.pagina?.nome || (cli ? padroes.cli?.nome || "Cliente Parceiro" : p.nome))}
<p class="tiny">O cupom soma com o desconto do Pix e não soma com outro cupom.${cli ? "" : " Mudar o ganho do parceiro vale para as próximas vendas; as anteriores não mudam."}</p></div>`,
        `${id && !p.vendas.length && !p.usos.length ? `<button class="btn t" style="color:#b42324" data-rpexc="${id}">Excluir</button>` : ""}<span style="flex:1"></span><button class="btn s" data-rpcanc>Cancelar</button><button class="btn p" data-rpok="${id || 0}">Salvar</button>`);
      mexeu = !!novo?.mexeu; codigoAuto = !id && !cli && !p.cupom;
      if (R) porRascunho(R);
      contar(); desenharFoto();
    }
    // Rascunho (Fernando, 22/12: "erros quando atualizar a página"): o que foi preenchido fica guardado neste aparelho até salvar
    // ou cancelar. Atualizar a página, cair a internet ou a sessão vencer não perde o cadastro. Vale por 3 dias.
    const RASC = "rl-rascunho-parceiro", CAMPOS = ["rpN", "rpT", "rpW", "rpC", "rpD", "rpP", "rpR", "rpK", "rpO1", "rpM", "rpPt", "rpPn"];
    let mexeu = false, codigoAuto = false, esperaR = 0;
    function mudouRecebe() { const r = document.getElementById("rpR"); if (!r) return; const x = r.value === "pix"; document.getElementById("rpPl").textContent = x ? "Comissão dele (%)" : "Crédito do parceiro (%)"; document.getElementById("rpKl").style.display = x ? "" : "none"; }
    const rascunhos = () => { try { const r = JSON.parse(localStorage.getItem(RASC)) || {}; for (const k in r) if (!(Date.now() - r[k].em < 3 * 864e5)) delete r[k]; return r; } catch { return {}; } };
    const lerRascunho = (k) => rascunhos()[k];
    function gravarRascunhos(r) { try { Object.keys(r).length ? localStorage.setItem(RASC, JSON.stringify(r)) : localStorage.removeItem(RASC); return true; } catch { return false; } }
    function esquecer(k) { clearTimeout(esperaR); const r = rascunhos(); delete r[k]; gravarRascunhos(r); }
    function guardarRascunho() {
      clearTimeout(esperaR); const f = document.getElementById("rpForm"), k = f?.dataset.chave; if (!k) return;
      const d = { em: Date.now(), c: {}, skus: [...f.querySelectorAll("[data-rpsku]")].filter((x) => x.checked).map((x) => x.dataset.rpsku), pcts: {}, foto: { atual: F?.atual || null } };
      for (const i of CAMPOS) { const e = document.getElementById(i); if (e && !e.disabled) d.c[i] = e.value; }
      for (const x of f.querySelectorAll("[data-rppct]")) if (x.value.trim()) d.pcts[x.dataset.rppct] = x.value;
      if (F?.img) { F.txt ||= F.img.toDataURL("image/jpeg", 0.85); Object.assign(d.foto, { txt: F.txt, x: F.x, y: F.y, z: F.z }); }
      const r = { ...rascunhos(), [k]: d };
      if (!gravarRascunhos(r)) { delete d.foto.txt; gravarRascunhos(r); } // sem espaço no aparelho: guarda ao menos os textos
    }
    function porRascunho(R) {
      const g = (i) => document.getElementById(i);
      const marca = R.c.rpM; if (marca != null && g("rpM") && [...g("rpM").options].some((o) => o.value === marca)) { g("rpM").value = marca; g("rpProds").innerHTML = marca ? listaProds(marca, { skus: R.skus, pcts: {}, pagina: { marca } }) : ""; }
      for (const i of CAMPOS) if (i !== "rpM" && R.c[i] != null && g(i) && !g(i).disabled) g(i).value = R.c[i];
      for (const x of document.querySelectorAll("[data-rppct]")) x.value = R.pcts[x.dataset.rppct] || "";
      if (g("rpO1")) for (const x of document.querySelectorAll("[data-rplinha]")) x.hidden = g("rpO1").value !== "linha";
      mudouRecebe(); mexeu = true; codigoAuto = codigoAuto && !R.c.rpC;
      if (R.foto.txt) { const im = new Image(), f = F; im.onload = () => { if (F !== f || F.img) return; Object.assign(F, { img: im, txt: R.foto.txt, x: R.foto.x, y: R.foto.y, z: R.foto.z }); if (g("rpF")) redesenharBloco(); }; im.src = R.foto.txt; }
      else if (!R.foto.atual && F.atual) { Object.assign(F, { atual: null, site: null }); if (g("rpF")) redesenharBloco(); }
    }
    for (const n of ["input", "change"]) document.addEventListener(n, (ev) => {
      const t = ev.target; if (!t.closest?.("#rpForm[data-chave]") || t.id === "rpBusca") return; // buscar não é preencher
      if (t.id === "rpC") { codigoAuto = !t.value; const v = limpaCodigo(t.value); if (v !== t.value) { const fim = t.value.length - (t.selectionStart ?? t.value.length); t.value = v; t.setSelectionRange?.(v.length - fim, v.length - fim); } }
      else if (t.id === "rpN" && codigoAuto) { const c = document.getElementById("rpC"); if (c && !c.disabled) c.value = limpaCodigo(t.value.trim().split(/\s+/).slice(0, 2).join("")); }
      else if (["rpD", "rpP", "rpR", "rpO1", "rpM"].includes(t.id) || t.dataset.rpsku !== undefined || t.dataset.rppct !== undefined) mexeu = true;
      if (t.id === "rpW" && n === "change") t.value = foneBonito(t.value);
      clearTimeout(esperaR); esperaR = setTimeout(guardarRascunho, 250);
    });
    addEventListener("pagehide", guardarSeMexeu); document.addEventListener("visibilitychange", () => { if (document.hidden) guardarSeMexeu(); });
    function guardarSeMexeu() { if (esperaR) guardarRascunho(); }
    // produtos da marca, marcados os que entram no cupom (sem escolha anterior = todos)
    function listaProds(m, c) {
      const ps = daMarca(m), dentro = c?.skus && c.pagina?.marca === m ? new Set(cobertos(c, m)) : new Set(ps);
      return `<details class="rl-dt"><summary><span><b id="rpQt">${dentro.size} de ${ps.length} no cupom</b><small>Toque para ver e mudar produto por produto</small></span>${I("chev")}</summary><div class="pxsearch">${I("search", "s")}<input id="rpBusca" placeholder="Buscar produto ou SKU" autocomplete="off" autocorrect="off" spellcheck="false" enterkeyhint="search" aria-label="Buscar produto"></div><div class="rl-pc"><span></span><button type="button" class="btn s" data-rptodos="1">Marcar ou desmarcar todos</button></div><p class="tiny" style="margin:0 0 4px">${avisoAVista()}</p><div class="rl-pl">${ps.map((p) => {
        const v = dentro.has(p) && c?.pcts ? [p.sku, ...(p.vsku || [])].map((k) => c.pcts[k]).find((x) => x != null) : null;
        return `<div class="rl-pi" data-txt="${esc(paraBusca([p.n, p.sku, ...(p.vsku || [])].join(" ")))}"><label><input type="checkbox" data-rpsku="${esc(p.sku)}"${dentro.has(p) ? " checked" : ""}><span>${esc(p.n)}</span></label><span class="rl-pq"><input class="in" data-rppct="${esc(p.sku)}" inputmode="decimal" maxlength="5" aria-label="Desconto de ${esc(p.n)} em %" value="${v == null ? "" : String(v).replace(".", ",")}">%</span><div class="rl-pv" data-preco="${p.pp || p.pr}"></div></div>`;
      }).join("")}<p class="rl-pvz" id="rpNada" hidden>Nenhum produto com esse nome nesta marca.</p></div><p class="tiny" style="margin:0 0 12px">O campo % é o desconto só daquele produto. Em branco, vale o desconto do cliente lá de cima. Os desmarcados continuam na página, com o preço normal e o aviso "Não entra no cupom". Produto novo da marca começa fora do cupom.</p></details>`;
    }
    const paraBusca = (t) => semSinal(t).toLowerCase();
    // Busca na lista (Fernando, 24/12): só esconde as linhas; o que está escondido continua marcado e é salvo.
    // A altura da lista fica parada enquanto há busca, para o campo não andar na tela.
    function filtrarProds() {
      const c = document.getElementById("rpBusca"); if (!c) return;
      const ws = paraBusca(c.value).split(/\s+/).filter(Boolean), pl = c.closest("details").querySelector(".rl-pl"), b = document.querySelector("[data-rptodos]");
      if (ws.length && !pl.style.minHeight) pl.style.minHeight = pl.offsetHeight + "px";
      let n = 0;
      for (const l of pl.querySelectorAll(".rl-pi")) { l.hidden = !ws.every((w) => l.dataset.txt.includes(w)); if (!l.hidden) n++; }
      if (!ws.length) pl.style.minHeight = "";
      pl.scrollTop = 0; document.getElementById("rpNada").hidden = n > 0;
      b.textContent = ws.length ? "Marcar ou desmarcar só estes" : "Marcar ou desmarcar todos"; b.disabled = !n;
    }
    // Desconto do Pix e do dinheiro que está valendo no site (CFG); 0 = desligado ou nenhum dos dois aceito.
    const aVista = () => {
      const g = CFG?.pagamento || {}, k = g.condicoes || {}, m = g.metodosAceitos || {}, nome = m.pix && m.dinheiro ? "Pix ou dinheiro" : m.pix ? "Pix" : m.dinheiro ? "Dinheiro" : "";
      return { nome, pct: nome && k.visivel !== false ? k.descontoPixPercentual ?? 5 : 0, cartao: !!m.cartao };
    };
    const avisoAVista = () => { const v = aVista(); return v.pct > 0 ? `${v.nome} já com ${pct(v.pct)} de desconto. Preço de 1 unidade, sem frete.` : "Preço de 1 unidade, sem frete."; };
    // Preço de 1 unidade em cada forma de pagamento. Mesma conta de src/preco.ts (parceiros.test.ts compara as duas):
    // o Pix desconta do que sobra depois do cupom; cupom que não soma com o Pix fica com o que for menor.
    function precosDe(preco, d, soma) {
      const v = aVista(), pix = (x) => x - Math.round((x * v.pct) / 100), cartao = preco - Math.round((preco * d) / 100);
      return { cartao, avista: d > 0 && !soma ? Math.min(cartao, pix(preco)) : pix(cartao) };
    }
    // contagem, desconto que vale em cada produto e preços, conforme digita
    const contar = () => {
      const linhas = [...document.querySelectorAll(".rl-pi")], q = document.getElementById("rpQt"), geral = nPct(document.getElementById("rpD")?.value), av = aVista(), soma = cupomDe(document.getElementById("rpC")?.value)?.somaComPix !== false;
      let n = 0;
      for (const l of linhas) {
        const on = l.querySelector("[data-rpsku]").checked, i = l.querySelector("[data-rppct]"), m = l.querySelector("[data-preco]"), preco = +m.dataset.preco, d = i.value.trim() ? nPct(i.value) : geral;
        if (on) n++;
        i.disabled = !on; i.placeholder = on && geral > 0 ? String(geral).replace(".", ",") : ""; i.classList.toggle("own", on && !!i.value.trim());
        const tem = on && d > 0 && d <= 90, x = precosDe(preco, tem ? d : 0, soma), col = (t, v, c = "") => `<span${c}>${t}<b>${reais(v)}</b></span>`;
        l.classList.toggle("fora", !on);
        m.innerHTML = col(on ? "Sem cupom" : "Fora do cupom", preco) + (av.pct > 0 ? (av.cartao ? col("Cartão", x.cartao) : "") + col(av.nome, x.avista, ' class="vista"') : tem ? col("Com o cupom", x.cartao, ' class="vista"') : "");
      }
      if (q) q.textContent = `${n} de ${linhas.length} no cupom`;
    };
    document.addEventListener("input", (ev) => { if (ev.target.id === "rpD" || ev.target.dataset?.rppct !== undefined) contar(); else if (ev.target.id === "rpBusca") filtrarProds(); });
    document.addEventListener("change", (ev) => {
      const t = ev.target, g = (s) => document.getElementById(s);
      if (t.id === "rpO1") for (const x of document.querySelectorAll("[data-rplinha]")) x.hidden = t.value !== "linha";
      else if (t.id === "rpR") mudouRecebe();
      else if (t.id === "rpFi") lerFoto(t.files[0]);
      else if (t.id === "rpM") g("rpProds").innerHTML = t.value ? listaProds(t.value, doPadrao(padroes[g("rpT")?.value || "nutri"])) : "", contar();
      else if (t.id === "rpT" && !mexeu && document.querySelector('[data-rpok="0"]')) formulario(0, { manter: true, tipo: t.value, nome: g("rpN").value, telefone: g("rpW").value, chavePix: g("rpK").value, cupom: codigoAuto ? "" : g("rpC").value }), codigoAuto && g("rpN").dispatchEvent(new Event("input", { bubbles: true }));
      else if (t.id === "rpT" && g("rpPt") && (!g("rpPt").value || Object.values(TITULO).includes(g("rpPt").value))) g("rpPt").value = TITULO[t.value] || "", tipoMudou(t.value);
      else if (t.id === "rpT") tipoMudou(t.value);
      else if (t.dataset?.rpsku !== undefined) contar();
    });
    // o desconto já foi mexido (ou é edição): o tipo novo acerta só a forma de receber, o resto fica como ele deixou
    function tipoMudou(tipo) { const r = document.getElementById("rpR"), ind = INDICAM.includes(tipo); if (r && document.querySelector('[data-rpok="0"]')) { r.value = ind ? "pix" : "credito"; mudouRecebe(); } }
    // Salvar: o servidor confere tudo, publica o cupom e grava o parceiro de uma vez. Se algo falha, nada fica pela metade e a tela continua preenchida.
    let salvando = false;
    async function salvar(id) {
      if (salvando) return;
      const g = (s) => document.getElementById(s), velho = id ? achar(id).cupom : "", codigo = g("rpC").disabled ? velho : limpaCodigo(g("rpC").value), cli = g("rpD").disabled ? null : nPct(g("rpD").value), par = g("rpP") ? nPct(g("rpP").value) : null;
      const nome = g("rpN").value.trim(), tel = fone(g("rpW").value);
      if (nome.length < 3) return erro("rpN", "Escreva o nome, com pelo menos 3 letras.");
      if (g("rpW").value.trim() && tel.length !== 10 && tel.length !== 11) return erro("rpW", "Coloque o DDD e o número, ou deixe em branco.");
      if (codigo.length < 3) return erro("rpC", "O cupom precisa de 3 a 20 letras ou números.");
      const dono = (lista || []).find((x) => x.cupom === codigo && x.id !== Number(id));
      if (dono && !id && confirm(`${dono.nome} já está cadastrado com o cupom ${codigo}. Abrir o cadastro dele para editar?`)) { esquecer(g("rpForm").dataset.chave); return formulario(dono.id); }
      if (dono) return erro("rpC", `Esse cupom já é de ${dono.nome}. Escolha outro.`);
      if (id && codigo !== velho && cupomDe(codigo)) return erro("rpC", "Esse cupom já existe na loja. Escolha outro.");
      if (cli !== null && !(cli > 0 && cli <= 90)) return erro("rpD", "Use um número maior que 0 e até 90.");
      if (par !== null && !(par > 0 && par <= 40)) return erro("rpP", "Use um número maior que 0 e até 40.");
      let escopo = null;
      const l = lerLinha();
      if (l === false) return;
      if (l) escopo = { skus: l.skus, ...(Object.keys(l.pcts).length ? { pcts: l.pcts } : {}), pagina: { nome: g("rpPn").value.trim() || nome, titulo: l.titulo, marca: l.marca, ...(g("rpT").value === "nutri" ? {} : { tipo: g("rpT").value }) } };
      const cp = cupomDe(velho || codigo), igual = (c) => JSON.stringify([c?.skus ? [...c.skus].sort() : null, Object.entries(c?.pcts || {}).sort(), c?.pagina ? [c.pagina.nome, c.pagina.titulo || "", c.pagina.marca, c.pagina.tipo || "nutri", c.pagina.foto || ""] : null]);
      if (escopo && cp && (cp.min != null || cp.somaComPix === false)) return erro("rpC", `O cupom ${codigo} tem ${cp.min != null ? "pedido mínimo" : "a opção de não somar com o Pix"}. Tire isso em Cupons antes de criar a página.`);
      const fotoNova = !!(escopo && F.img);
      if (escopo && F.atual) escopo.pagina.foto = F.atual;
      const mudaCupom = cli !== null && (!cp || (id && codigo !== velho) || cp.valor !== cli || fotoNova || igual(cp) !== igual(escopo));
      if (mudaCupom && !CFG) return toast("As configurações da loja não carregaram. Atualize a página e tente de novo.");
      if (mudaCupom && !podePublicar) return toast("Para publicar o cupom no site falta a chave do GitHub.");
      if (mudaCupom && (S.pend || []).length) return toast("Há mudanças esperando publicação. Publique ou descarte antes de mudar o cupom.");
      if (!id && cp && !confirm(`O cupom ${codigo} já existe na loja${cp.tipo === "percent" ? ` com ${pct(cp.valor)}${onde(cp)}` : ""}. Usar para este parceiro e mudar para ${pct(cli)}${escopo ? onde(escopo) : ", na loja toda"}?`)) return erro("rpC", "Esse cupom já existe na loja. Escolha outro.");
      if (id && cp && codigo !== velho && !confirm(`Trocar o cupom ${velho} por ${codigo}? O link muda junto, e o link antigo para de dar desconto.`)) return;
      const chave = g("rpForm").dataset.chave, bt = document.querySelector("[data-rpok]");
      guardarRascunho(); salvando = true; document.body.classList.add("rl-salva"); bt.textContent = "Salvando...";
      let r;
      try {
        if (fotoNova) escopo.pagina.foto = await enviarFoto();
        const corpo = { nome, tipo: g("rpT").value, telefone: tel, cupom: codigo, pct: par, ...(g("rpR") ? { recebe: g("rpR").value, chavePix: g("rpK").value.trim() } : {}), ...(mudaCupom ? { cupomSite: { valor: cli, ...(escopo || {}), substituir: !!cp } } : {}) };
        try { r = await API("/api/admin/parceiros" + (id ? "/" + id : ""), { method: id ? "PATCH" : "POST", body: JSON.stringify(corpo), signal: AbortSignal.timeout(60_000) }); }
        catch (e) {
          if (e.status) throw e;
          // a internet caiu no meio: pode ter salvado mesmo assim. Confere antes de dizer que falhou, para não cadastrar duas vezes
          const l2 = await API("/api/admin/parceiros").catch(() => null), ja = !id && l2?.itens.find((x) => x.cupom === codigo);
          if (!ja) throw new Error(l2 && !id ? "A internet falhou e o cadastro não foi salvo. Toque em Salvar de novo." : "Sem internet. O que você preencheu está guardado: toque em Salvar de novo quando voltar.");
          r = { id: ja.id, publicado: mudaCupom };
        }
      } catch (e) {
        if (e.status === 401) { alert("Sua entrada venceu. Entre de novo: o que você preencheu está guardado."); return location.reload(); }
        const campo = { nome: "rpN", telefone: "rpW", cupom: "rpC", cupom_existe: "rpC", pct: "rpP", valor: "rpD", skus: "rpM" }[e.campo];
        const msg = e.name === "TypeError" ? "Sem internet. O que você preencheu está guardado: toque em Salvar de novo quando voltar." : e.message;
        if (campo && g(campo)) erro(campo, msg); else alert("Nada foi salvo: " + msg);
        return;
      } finally { salvando = false; document.body.classList.remove("rl-salva"); if (bt.isConnected) bt.textContent = "Salvar"; }
      esquecer(chave); closeSheet(true);
      await comTrava(async () => { if (r.publicado) await carregarConfig().catch(() => {}); await carregarParceiros(); }); render(); ficha(id || r.id); toast(r.publicado ? "Salvo. O cupom chega ao site em até 10 minutos." : "Salvo.");
    }
    const AC = {
      rppad: (v) => formPadrao(v), rppadok: (v) => salvarPadraoTipo(v),
      rplig: async (v) => {
        const [id, on] = v.split("/");
        if ((S.pend || []).length) return toast("Há mudanças esperando publicação. Publique ou descarte antes.");
        const comPg = !!cupomDe(achar(id).cupom)?.pagina, oq = comPg ? "Link" : "Cupom";
        if (on === "0" && !confirm(!comPg ? "Desligar o cupom? Quem digitar no site fica sem o desconto. Dá para ligar de novo quando quiser." : "Desligar o link? Quem abrir vai ver a loja com o preço normal, sem o desconto. Dá para ligar de novo quando quiser.")) return;
        await comTrava(async () => {
          await API(`/api/admin/parceiros/${id}/link`, { method: "POST", body: JSON.stringify({ ligar: on === "1" }) });
          await carregarConfig(); await carregarParceiros();
        });
        render(); ficha(id); toast(on === "1" ? oq + " ligado. Volta a funcionar em até 10 minutos." : oq + " desligado. O desconto para em até 10 minutos.");
      },
      rprec: () => { lista = null; falha = ""; render(); },
      rpcanc: () => { esquecer(document.getElementById("rpForm").dataset.chave); closeSheet(true); if (location.hash === "#parceiros") render(); },
      rpzero: () => { const k = document.getElementById("rpForm").dataset.chave; esquecer(k); if (k[0] === "e") formulario(Number(k.slice(1))); else AC[k === "cli" ? "rpcli" : "rpnovo"](); },
      rptodos: () => { const cx = [...document.querySelectorAll(".rl-pi:not([hidden]) [data-rpsku]")], on = cx.some((x) => !x.checked); for (const x of cx) x.checked = on; mexeu = true; contar(); guardarRascunho(); },
      rpfoto: () => document.getElementById("rpFi").click(), rpfotox: () => { Object.assign(F, { atual: null, img: null, site: null, txt: null }); redesenharBloco(); guardarRascunho(); },
      rpzap: (v) => { const p = achar(v), c = cupomDe(p.cupom); location.href = "https://wa.me/?text=" + encodeURIComponent(!c.pagina ? `Oi! Use o cupom ${p.cupom} e ganhe ${c.tipo === "percent" ? pct(c.valor) : reais(c.valor)} de desconto em ${LINK}` : `Oi! Esta é a página da linha ${c.pagina.marca} com o seu desconto de ${maiorPct(c)} já aplicado: ${linkDe(p.cupom)}`); },
      rpac: async (v) => {
        const [id, acao] = v.split("/"), p = achar(id), prim = p.nome.split(/\s+/)[0];
        if (acao === "mandar") {
          const t = `Oi, ${prim}! Este é o seu painel para acompanhar as vendas e ${ehPix(p) ? "a sua comissão" : "o seu crédito na loja"}:\n${entrega.link}\n\nSeu PIN: ${entrega.pin}\n\nO link e o PIN são só seus, não repasse. Para os clientes, mande o ${cupomDe(p.cupom)?.pagina ? "link" : "cupom"} que está em Indicar.`;
          location.href = `https://wa.me/${p.telefone ? "55" + fone(p.telefone) : ""}?text=${encodeURIComponent(t)}`; return;
        }
        if (acao === "copiar") { try { await navigator.clipboard.writeText(p.acesso.link); toast("Link do painel copiado."); } catch { prompt("Copie o link:", p.acesso.link); } return; }
        if (acao === "pin" && !confirm(`Trocar o PIN de ${prim}? O PIN atual para de funcionar e ele precisa entrar de novo.`)) return;
        if (acao === "bloquear" && !confirm(`Bloquear o painel de ${prim}? Ele sai na hora e não consegue mais entrar. As vendas e ${ehPix(p) ? "a comissão" : "o crédito"} continuam contando.`)) return;
        const r = await API(`/api/admin/parceiros/${id}/acesso`, { method: "POST", body: JSON.stringify({ acao }) });
        await carregarParceiros(); r.pin ? telaPinNovo(achar(id), r) : (ficha(id), toast(acao === "bloquear" ? "Painel bloqueado." : "Painel liberado."));
      },
      rpcop: async (v) => { const cod = achar(v).cupom, pg = cupomDe(cod)?.pagina, l = pg ? linkDe(cod) : cod; try { await navigator.clipboard.writeText(l); toast(pg ? "Link copiado." : "Cupom copiado."); } catch { prompt("Copie:", l); } },
      rppag: (v) => { location.href = linkDe(achar(v).cupom); },
      rpnovo: () => formulario(0), rpcli: () => formulario(0, { tipo: "cli", nome: "Clientes antigos", cupom: codigoNovo() }), rpver: (v) => ficha(v), rpedit: (v) => formulario(Number(v)), rpok: (v) => salvar(Number(v)),
      rpuso: (v) => { const p = achar(v); if (ehPix(p)) return P.sheet("Pix pago", `<div class="sbody">${quadroPix}<p class="sub">${esc(p.nome)} tem <b>${reais(p.saldo)}</b> de comissão a receber.</p>${p.chavePix ? `<div class="rl-cb"><div><small>Chave Pix</small><b style="overflow-wrap:anywhere">${esc(p.chavePix)}</b></div><button class="btn s" data-rpchave="${p.id}">Copiar</button></div>` : ""}<label class="f">Quanto você pagou (R$)<input class="in" id="rpV" inputmode="decimal" value="${(p.saldo / 100).toFixed(2).replace(".", ",")}"></label><label class="f">Observação (opcional)<input class="in" id="rpO" maxlength="120" placeholder="Ex.: comissão de dezembro"></label></div>`, `<span style="flex:1"></span><button class="btn s" data-close>Cancelar</button><button class="btn p" data-rpusook="${p.id}">Já paguei, registrar</button>`); P.sheet("Crédito usado", `<div class="sbody">${quadro}<p class="sub">${esc(p.nome)} tem <b>${reais(p.saldo)}</b> para gastar na loja.</p><label class="f">Quanto usou (R$)<input class="in" id="rpV" inputmode="decimal" placeholder="0,00"></label><label class="f">Em quê (opcional)<input class="in" id="rpO" maxlength="120" placeholder="Ex.: 1 creatina"></label></div>`, `<span style="flex:1"></span><button class="btn s" data-close>Cancelar</button><button class="btn p" data-rpusook="${p.id}">Registrar</button>`); },
      rpchave: async (v) => { const k = achar(v).chavePix; try { await navigator.clipboard.writeText(k); toast("Chave Pix copiada."); } catch { prompt("Copie a chave:", k); } },
      rpusook: async (v) => {
        const x = ehPix(achar(v));
        const valor = Math.round(window.__qa.num(document.getElementById("rpV").value) * 100);
        if (!(valor > 0)) return toast(x ? "Digite o valor que você pagou." : "Digite o valor do crédito usado.");
        await API(`/api/admin/parceiros/${v}/usos`, { method: "POST", body: JSON.stringify({ valor, nota: document.getElementById("rpO").value }) });
        await carregarParceiros(); ficha(v); toast(x ? "Pagamento registrado." : "Crédito usado registrado.");
      },
      rpdesf: async (v) => { if (!confirm("Desfazer esse registro? O valor volta para o saldo do parceiro.")) return; const [id, u] = v.split("/"); await API(`/api/admin/parceiros/${id}/usos/${u}/desfazer`, { method: "POST", body: "{}" }); await carregarParceiros(); ficha(id); },
      rpexc: async (v) => { const p = achar(v); if ((S.pend || []).length) return toast("Há mudanças esperando publicação. Publique ou descarte antes."); if (!confirm(cupomDe(p.cupom)?.pagina ? `Excluir ${p.nome}? A página e o cupom dele saem do site em até 10 minutos.` : `Excluir ${p.nome}? O cupom ${p.cupom} continua na loja. Para tirar também, use Cupons.`)) return; await comTrava(async () => { await API("/api/admin/parceiros/" + v, { method: "DELETE" }); esquecer("e" + v); closeSheet(true); await carregarConfig().catch(() => {}); await carregarParceiros(); }); toast("Parceiro excluído."); },
    };
    document.addEventListener("click", async (ev) => {
      const b = ev.target.closest?.("[data-rpac],[data-rpchave],[data-rplig],[data-rprec],[data-rpcanc],[data-rpzero],[data-rppad],[data-rppadok],[data-rptodos],[data-rpfoto],[data-rpfotox],[data-rpzap],[data-rpcop],[data-rppag],[data-rpnovo],[data-rpcli],[data-rpver],[data-rpedit],[data-rpok],[data-rpuso],[data-rpusook],[data-rpdesf],[data-rpexc]");
      if (!b) {
        // ao voltar para a aba, busca de novo: a situação dos pedidos pode ter mudado o crédito
        if (ev.target.closest?.('[data-go="parceiros"],[data-tab="parceiros"]')) lista = null;
        return;
      }
      ev.preventDefault(); ev.stopImmediatePropagation();
      const k = Object.keys(AC).find((x) => b.dataset[x] !== undefined);
      if (b.disabled) return; b.disabled = true;
      try { await AC[k](b.dataset[k]); } catch (e) { if (e.status === 401) return location.reload(); toast(e.message); } finally { b.disabled = false; }
    }, true);
  }
  // ===== Site no ar / em manutenção (aprovado pelo Fernando, 22/12): grava no servidor; a loja segue em até 1 minuto =====
  async function carregarManutencao() {
    const r = await API("/api/admin/loja/manutencao");
    S.lojaSt = r.ligada ? "manut" : "aberta"; S.lojaVer = LINK + "?ver=" + encodeURIComponent(r.ver);
  }
  document.addEventListener("click", async (ev) => {
    const b = ev.target.closest?.("[data-lstok]"); if (!b) return;
    ev.preventDefault(); ev.stopImmediatePropagation();
    const ligar = b.dataset.lstok === "manut", conf = (document.getElementById("lstConf")?.value || "").trim();
    if (ligar && conf.toUpperCase() !== "MANUTENÇÃO") { toast("Digite MANUTENÇÃO para confirmar"); document.getElementById("lstConf")?.focus(); return; }
    b.disabled = true;
    try {
      const r = await API("/api/admin/loja/manutencao", { method: "POST", body: JSON.stringify({ ligar, confirmacao: conf }) });
      S.lojaSt = r.ligada ? "manut" : "aberta"; S.lojaVer = LINK + "?ver=" + encodeURIComponent(r.ver);
      window.__painel.closeSheet(); render();
      toast(r.ligada ? "Site em manutenção. Sai do ar em até 1 minuto." : "Site no ar de novo. Volta em até 1 minuto.");
    } catch (e) { if (e.status === 401) return location.reload(); b.disabled = false; toast("Não mudou: " + e.message); }
  }, true);

  // controle de estoque e histórico de movimentação: o controle é do Olist; o histórico vem do servidor
  document.addEventListener("click", async (ev) => {
    const b = ev.target.closest?.("[data-ea]"); if (!b) return;
    const [a, sku] = b.dataset.ea.split("|"); const info = real[sku]; if (!info) return;
    if (a === "ctl") { ev.stopPropagation(); ev.preventDefault(); toast("O controle de estoque deste produto é o do Olist: mude lá, se precisar."); return; }
    if (a !== "hist") return;
    ev.stopPropagation(); ev.preventDefault();
    const p = S.produtos.find((x) => x.sku === sku);
    const sabores = p.v ? p.v.map((v) => v[0]) : [null];
    try {
      const listas = await Promise.all(sabores.map((s) => API(`/api/admin/estoque/${info.id}/historico${s ? "?sabor=" + encodeURIComponent(s) : ""}`).then((r) => r.itens.map((x) => ({ ...x, sabor: s })))));
      const L = listas.flat().sort((x, y) => (y.em > x.em ? 1 : -1)).slice(0, 60);
      const quando = (iso) => new Date(iso).toLocaleString("pt-BR", { day: "2-digit", month: "2-digit", hour: "2-digit", minute: "2-digit" });
      const linha = (m) => `<div class="mvi"><div class="t"><b>${esc((m.motivo || (m.tipo === "O" ? "Atualizado do Olist" : "Ajuste")) + (m.sabor ? " · " + m.sabor : ""))}</b><small>${quando(m.em)} · ${esc(m.por || "")}</small></div><em class="${m.delta > 0 ? "up" : m.delta < 0 ? "dn" : "eq"}">${m.delta > 0 ? "+" + m.delta : m.delta < 0 ? "−" + Math.abs(m.delta) : "= " + m.depois}</em></div>`;
      window.__painel.sheet("Histórico de movimentação", `<div class="sbody">${L.length ? `<div class="am">${L.map(linha).join("")}</div>` : '<p class="sub">Nenhuma movimentação registrada ainda.</p>'}</div>`, `<span style="flex:1"></span><button class="btn s" data-close>Fechar</button>`);
    } catch (e) { toast("Não abriu o histórico: " + e.message); }
  }, true);

  document.addEventListener("click", (e) => { if (e.target.closest?.("[data-cfgdenovo]")) location.reload(); });
  // sem as configurações, cupom e oferta não teriam como ser publicados: avisa no toque, antes de a pessoa preencher (25/12)
  document.addEventListener("click", (ev) => { if (S.cfgFalhou && ev.target.closest?.('[data-act="novoCupom"],[data-act="novaOferta"]')) { ev.preventDefault(); ev.stopImmediatePropagation(); toast("As configurações da loja não carregaram. Toque em Atualizar e tente de novo."); } }, true);

  // Capa de abertura (25/12, vídeo do Fernando): até os dados reais chegarem, a tela de exemplo aparecia como se fosse a loja dele.
  const abriu = () => { adiantado.clear(); document.body.classList.remove("rl-abrindo"); document.getElementById("rl-abrindo")?.remove(); };
  const naoAbriu = (msg) => window.__naoAbriu?.(msg);

  (async () => {
    let eu;
    try { eu = await API("/api/admin/eu"); }
    catch (x) { telaLogin(x.status === 401 ? "" : x.message); return abriu(); }
    logado = true;
    S.pedidos = []; S.pedOl = []; S.recs = []; S.cl = []; S.clFora = []; S.clMkt = []; S.clEst = "abrindo"; S.crm = []; S.carr = []; S.clSync = null; S.crmLendo = true; // se o servidor falhar, a tela fica vazia: pedido ou cliente de exemplo nunca aparece como real (24/12)
    S.eu = eu; window.__painel.euSou(eu.nome || eu.email);
    S.verCusto = eu.verCusto === true; // o servidor só manda o custo a quem pode ver
    S.souDono = !eu.papel || eu.papel === "dono"; // botão do site no Início: só o dono liga e desliga
    // leitor de código de barras do iPhone já carregado antes de abrir a câmera (Fernando, 22/12: "muito lento")
    if (!("BarcodeDetector" in window)) setTimeout(() => window.__leitorPrep?.().catch(() => {}), 3000);
    let n = 0;
    try { n = await carregar(); } catch (x) { return naoAbriu("Não consegui carregar os produtos: " + x.message); } // sem eles, só haveria produto de exemplo na tela
    S.relReal = relatorioReal; // Início e Relatórios passam a contar os pedidos reais
    try { await carregarPedidos(); } catch (x) { toast("Não consegui carregar os pedidos: " + x.message); }
    try { await carregarManutencao(); } catch {}
    try { await carregarConfig().catch((x) => { S.cfgFalhou = true; throw x; }); quem = eu.email || ""; await abrirRascunho(); render(); acompanhar(); } catch (x) { toast("Não consegui carregar as configurações da loja: " + x.message); }
    render(); abriu(); // só a lista de clientes, que demora mais, chega com a tela já aberta
    await abrirClientes();
    faixa(eu, n === 0);
    window.__avisosPode = true; window.__avisosPronto?.(); window.__avisePronto?.(); // se o avisos.js ainda não chegou, ele começa sozinho quando chegar
    limparAvisos();
  })();
})();
