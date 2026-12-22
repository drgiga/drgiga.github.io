/* Versão de TESTE da página do nutricionista. Só existe nesta pasta: a loja, o dados.json e o painel não mudam.
   1) memória do navegador separada da loja; 2) cupom de exemplo só aqui; 3) sem conversa com o painel. */
(function () {
  function separada(real) {
    var P = "teste-nutri:";
    return {
      getItem: function (k) { return real.getItem(P + k); },
      setItem: function (k, v) { real.setItem(P + k, v); },
      removeItem: function (k) { real.removeItem(P + k); },
      key: function () { return null; }, length: 0,
      clear: function () { Object.keys(real).forEach(function (k) { if (k.indexOf(P) === 0) real.removeItem(k); }); }
    };
  }
  ["localStorage", "sessionStorage"].forEach(function (n) {
    var real; try { real = window[n]; } catch (e) { return; }
    Object.defineProperty(window, n, { value: separada(real), configurable: true });
  });
  var FORA = ["BYO20", "CZN02", "CZN01", "DWT01", "BYO47", "BYO41", "BYO48", "BYO020", "BYO37", "BYO01", "BYO08", "BYO021", "BYO11", "BYO02"];
  var busca = window.fetch.bind(window);
  window.fetch = function (u, o) {
    var alvo = String(u && u.url || u);
    if (alvo.indexOf("workers.dev") > -1) return Promise.reject(new Error("teste: sem painel"));
    if (!/(^|\/)dados\.json(\?|$)/.test(alvo)) return busca(u, o);
    return busca(u, o).then(function (r) { return r.json(); }).then(function (d) {
      var skus = d.produtos.filter(function (p) { return p.b === "Byopure" && FORA.indexOf(p.sku) < 0; }).map(function (p) { return p.sku; });
      d.config.cupons = (d.config.cupons || []).filter(function (c) { return c.codigo !== "SAMUELNUTRI"; }).concat([{ codigo: "SAMUELNUTRI", tipo: "percent", valor: 20, ativo: true, primeira: false, min: null, skus: skus,
        pagina: { nome: "Samuel Nutri", titulo: "Indicação do nutricionista", marca: "Byopure" } }]);
      return new Response(JSON.stringify(d), { headers: { "Content-Type": "application/json" } });
    });
  };
  // link sem o cupom, na primeira vez: abre já na página do nutricionista
  if (!/[?&](nutri|r)=/.test(location.search) && !localStorage.getItem("drgiga-indicacao")) history.replaceState(null, "", "/teste-nutri/?nutri=SAMUELNUTRI");
})();
