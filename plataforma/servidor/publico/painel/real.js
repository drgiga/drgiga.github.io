/* Painel ligado ao servidor (22/12). Carregado depois da prévia (painel.tpl.html) quando o painel é servido pelo próprio servidor.
   O que é REAL nesta etapa: login/sair, importar o catálogo da loja, lista de Produtos e os botões − e + do estoque.
   O resto continua prévia (dados de exemplo, não salva) e a faixa do topo diz isso. */
(() => {
  "use strict";
  const { S, render, IMG, toast } = window.__painel;
  const API = (caminho, opc = {}) => fetch(caminho, { credentials: "same-origin", ...opc, headers: { "Content-Type": "application/json", ...(opc.headers || {}) } })
    .then(async (r) => { const j = await r.json().catch(() => ({})); if (!r.ok) { const e = new Error(j.erro || "Não deu certo. Tente de novo."); e.status = r.status; throw e; } return j; });
  const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);
  const LOJA = "https://drgiga.github.io/";
  const css = document.createElement("style");
  css.textContent = `#rl-faixa{position:sticky;top:0;z-index:9999;background:#111;color:#fff;font:12px/1.3 Inter,system-ui,sans-serif;padding:6px 10px;display:flex;gap:8px;align-items:center;flex-wrap:wrap}
#rl-faixa b{color:#7ee2a1}#rl-faixa button{font:600 12px Inter,system-ui,sans-serif;border:1px solid #555;background:#222;color:#fff;border-radius:8px;padding:4px 9px}
#rl-login{position:fixed;inset:0;z-index:10000;background:#f4f4f2;display:flex;align-items:center;justify-content:center;font:16px/1.45 Inter,system-ui,sans-serif}
#rl-login form{width:min(380px,92vw);background:#fff;border-radius:16px;padding:26px 22px;box-shadow:0 10px 40px rgba(0,0,0,.08)}
#rl-login h1{font-size:21px;margin:0 0 4px}#rl-login p{color:#666;margin:0 0 16px;font-size:14px}#rl-login label{display:block;font-weight:600;margin:12px 0 6px;font-size:14px}
#rl-login input{width:100%;box-sizing:border-box;font-size:16px;padding:12px;border:1px solid #ccc;border-radius:10px}
#rl-login button{margin-top:18px;width:100%;padding:13px;font-size:16px;font-weight:700;border:0;border-radius:10px;background:#111;color:#fff}
#rl-login .erro{margin-top:12px;color:#8a0018;background:#fde8eb;border-radius:8px;padding:10px;display:none}#rl-login a{color:#555;font-size:14px}`;
  document.head.appendChild(css);

  function telaLogin(msg) {
    const d = document.createElement("div"); d.id = "rl-login";
    d.innerHTML = `<form><h1>Entrar no painel</h1><p>Use o e-mail e a senha que você criou.</p>
<label for="rl-e">E-mail</label><input id="rl-e" type="email" autocomplete="username" required>
<label for="rl-s">Senha</label><input id="rl-s" type="password" autocomplete="current-password" required>
<button>Entrar</button><div class="erro" role="alert"></div><p style="margin:16px 0 0"><a href="/instalar#esqueci">Esqueci minha senha</a></p></form>`;
    document.body.appendChild(d);
    const er = d.querySelector(".erro"); if (msg) { er.textContent = msg; er.style.display = "block"; }
    d.querySelector("form").onsubmit = async (e) => {
      e.preventDefault(); er.style.display = "none"; const bt = d.querySelector("button"); bt.disabled = true; bt.textContent = "Entrando...";
      try { await API("/api/admin/entrar", { method: "POST", body: JSON.stringify({ email: d.querySelector("#rl-e").value, senha: d.querySelector("#rl-s").value }) }); location.reload(); }
      catch (x) { er.textContent = x.message; er.style.display = "block"; bt.disabled = false; bt.textContent = "Entrar"; }
    };
  }

  function faixa(eu, vazio) {
    const f = document.createElement("div"); f.id = "rl-faixa";
    f.innerHTML = `<span><b>Real:</b> Produtos e − / + do estoque. <span title="As outras telas ainda usam dados de exemplo e não salvam.">Resto: prévia.</span></span>
<span style="flex:1"></span>${vazio ? '<button id="rl-imp">Importar catálogo da loja</button>' : '<button id="rl-imp">Atualizar catálogo</button>'}<button id="rl-sair">Sair</button>`;
    document.body.prepend(f);
    f.querySelector("#rl-sair").onclick = async () => { try { await API("/api/admin/sair", { method: "POST" }); } finally { location.reload(); } };
    f.querySelector("#rl-imp").onclick = async (e) => {
      if (!vazio && !confirm("Trazer de novo o catálogo da loja (dados.json publicado)? Os produtos do painel ficam iguais aos da loja agora.")) return;
      const b = e.target; b.disabled = true; b.textContent = "Importando...";
      try { const r = await API("/api/admin/importar", { method: "POST" }); toast(`${r.produtos} produtos importados da loja.`); await carregar(); b.textContent = "Atualizar catálogo"; }
      catch (x) { alert(x.message); b.textContent = vazio ? "Importar catálogo da loja" : "Atualizar catálogo"; }
      finally { b.disabled = false; }
    };
  }

  // produto do servidor -> formato da prévia
  const real = {}; // sku -> { id, rotulos[] }
  function converter(p) {
    const k = "r" + p.id;
    if (p.img && IMG) IMG[k] = LOJA + p.img;
    real[p.sku] = { id: p.id, rotulos: p.variacoes.map((v) => v.rotulo) };
    const base = { k, sku: p.sku, cat: p.cat, sub: p.sub, n: p.nome, pr: p.preco, pp: p.preco_promo ?? p.preco, site: !!p.ativo, dest: p.destaque, desc: p.descricao, real: true };
    if (p.variacoes.length) base.v = p.variacoes.map((v) => [v.rotulo, v.estoque ?? 0]); else base.st = p.estoque ?? 0;
    return base;
  }
  async function carregar() {
    const r = await API("/api/admin/produtos?completo=1");
    S.produtos = r.itens.map(converter);
    S.notif = []; // avisos de exemplo não valem no modo real
    render();
    return r.itens.length;
  }

  // − e + do estoque: grava no servidor, um toque de cada vez por item (evita sobrescrever)
  const filas = {};
  document.addEventListener("click", (ev) => {
    const b = ev.target.closest && ev.target.closest("[data-inc]");
    if (!b) return;
    const [sku, i, dd] = b.dataset.inc.split("|");
    const info = real[sku]; if (!info) return; // não é produto real: deixa a prévia cuidar
    ev.preventDefault(); ev.stopImmediatePropagation();
    const p = S.produtos.find((x) => x.sku === sku), delta = +dd, idx = +i;
    const rotulo = p.v ? p.v[idx][0] : null, chave = sku + "|" + (rotulo ?? "");
    filas[chave] = (filas[chave] || Promise.resolve()).then(async () => {
      const antes = p.v ? p.v[idx][1] : p.st;
      if (antes + delta < 0) return;
      try {
        const r = await API("/api/admin/estoque", { method: "POST", body: JSON.stringify({ produtoId: info.id, rotulo, modo: delta > 0 ? "E" : "S", quantidade: Math.abs(delta), antes, motivo: "Painel: botão " + (delta > 0 ? "+" : "−") }) });
        if (p.v) p.v[idx][1] = r.depois; else p.st = r.depois;
      } catch (x) {
        toast(x.message);
        if (x.status === 401) return location.reload();
        if (x.status === 409) await carregar().catch(() => {});
      }
      const y = scrollY; render(); scrollTo(0, y);
    });
  }, true);

  (async () => {
    let eu;
    try { eu = await API("/api/admin/eu"); }
    catch (x) { return telaLogin(x.status === 401 ? "" : x.message); }
    let n = 0;
    try { n = await carregar(); } catch (x) { toast("Não consegui carregar os produtos: " + x.message); }
    faixa(eu, n === 0);
  })();
})();
