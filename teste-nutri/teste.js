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
  var FORA = ["BYO20"], PCTS = { BYO74: 15, BYO28: 15, BYO08: 15, BYO55: 15, BYO91: 15, BYO37: 15 };
  var busca = window.fetch.bind(window);
  window.fetch = function (u, o) {
    var alvo = String(u && u.url || u);
    if (alvo.indexOf("workers.dev") > -1) return Promise.reject(new Error("teste: sem painel"));
    if (!/(^|\/)dados\.json(\?|$)/.test(alvo)) return busca(u, o);
    return busca(u, o).then(function (r) { return r.json(); }).then(function (d) {
      var skus = d.produtos.filter(function (p) { return p.b === "Byopure" && FORA.indexOf(p.sku) < 0; }).map(function (p) { return p.sku; });
      d.config.cupons = (d.config.cupons || []).filter(function (c) { return c.codigo !== "SAMUELNUTRI"; }).concat([{ codigo: "SAMUELNUTRI", tipo: "percent", valor: 20, ativo: true, primeira: false, min: null, skus: skus, pcts: PCTS,
        pagina: { nome: "Samuel Nutri", titulo: "Indicação do nutricionista", marca: "Byopure" } }]);
      d.config.cupons.push(Object.assign({}, d.config.cupons[d.config.cupons.length - 1], { codigo: "PARCEIROTESTE", pagina: { nome: "Cliente Parceiro Dr. Giga", titulo: "Desconto especial para", marca: "Byopure", tipo: "cli" } }));
      return new Response(JSON.stringify(d), { headers: { "Content-Type": "application/json" } });
    });
  };
  // link sem o cupom, na primeira vez: abre já na página do nutricionista
  if (!/[?&](nutri|cliente|r)=/.test(location.search) && !localStorage.getItem("drgiga-indicacao")) history.replaceState(null, "", "/teste-nutri/?nutri=SAMUELNUTRI");
})();
