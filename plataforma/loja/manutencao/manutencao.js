/* Site em manutenção (aprovado pelo Fernando em 22/12). Só o dono liga, no painel (Configurar > Dados da loja).
   A loja pergunta ao servidor ao abrir, a cada minuto e ao voltar para a aba. Só sai do ar com resposta
   "manutencao: true"; servidor fora, erro ou demora = site NO AR (nunca fecha sozinho).
   ?ver=<chave do painel> deixa o dono ver o site normal durante a manutenção (vale até fechar a aba). */
(function () {
  var m = document.querySelector('meta[name="painel-servidor"]');
  if (!m || !window.fetch) return;
  var srv = m.content.replace(/\/+$/, ""), ver = null, K = "dgManut", el = null;
  try { var q = new URLSearchParams(location.search).get("ver"); if (q) sessionStorage.setItem("dgVer", q); ver = sessionStorage.getItem("dgVer"); } catch (e) {}
  function mostrar(on) {
    try { localStorage.setItem(K, on ? "1" : "0"); } catch (e) {}
    if (on && !el) {
      el = document.createElement("div");
      el.id = "dg-manutencao"; el.setAttribute("role", "alert");
      el.style.cssText = "position:fixed;inset:0;z-index:2147483647;background:#000;color:#fff;display:flex;flex-direction:column;align-items:center;justify-content:center;text-align:center;padding:32px 24px;box-sizing:border-box;border-top:4px solid #d90429;font-family:Archivo,Inter,system-ui,-apple-system,sans-serif";
      el.innerHTML = '<img src="/manutencao-logo.webp" alt="Dr. Giga Suplementos" style="width:220px;max-width:70%;margin-bottom:36px">' +
        '<div style="width:56px;height:56px;border-radius:50%;background:#1c1c1c;display:grid;place-items:center;margin-bottom:18px"><svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="#d90429" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M14.7 6.3a4 4 0 0 0-5.4 5.4L3 18v3h3l6.3-6.3a4 4 0 0 0 5.4-5.4l-2.5 2.5-2.4-.6-.6-2.4z"/></svg></div>' +
        '<h1 style="font-size:26px;margin:0 0 10px;font-weight:800;color:#fff">Site em manutenção</h1><p style="margin:0;color:#bdbdbd;font-size:16px;line-height:1.45">Voltamos em breve.</p>';
      document.documentElement.appendChild(el);
      document.documentElement.style.overflow = "hidden";
    } else if (!on && el) {
      el.remove(); el = null; document.documentElement.style.overflow = "";
    }
  }
  function conferir() {
    var c = window.AbortController ? new AbortController() : null, t = setTimeout(function () { if (c) c.abort(); }, 5000);
    fetch(srv + "/api/loja/estado" + (ver ? "?ver=" + encodeURIComponent(ver) : ""), { cache: "no-store", credentials: "omit", signal: c ? c.signal : undefined })
      .then(function (r) { return r.ok ? r.json() : null; })
      .then(function (j) { clearTimeout(t); mostrar(!!(j && j.manutencao === true)); })
      .catch(function () { clearTimeout(t); mostrar(false); });
  }
  // quem já viu a manutenção não vê a loja piscar enquanto confere
  try { if (localStorage.getItem(K) === "1" && !ver) mostrar(true); } catch (e) {}
  conferir();
  setInterval(conferir, 60000);
  document.addEventListener("visibilitychange", function () { if (!document.hidden) conferir(); });
})();
