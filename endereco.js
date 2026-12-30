/* Mudança de endereço da loja. Quem abre o endereço antigo vai para o novo na mesma página, levando o carrinho, os favoritos e o
   código de quem indicou. Nome, telefone, endereço e preço NÃO vão: só produto, sabor e quantidade; o preço é sempre o da loja.
   <meta name="loja-endereco" content="https://novo" data-antigo="host-antigo">. Sem a meta, não faz nada.
   Compara só location.hostname: o endereço antigo escrito por inteiro é trocado pelo novo quando a página passa por plataforma/endereco. */
(function () {
  var m = document.querySelector('meta[name="loja-endereco"]'), P = "#mudanca=";
  if (!m) return;
  var novo = m.content.replace(/\/+$/, ""), L; try { L = window.localStorage; } catch (e) { L = null; }
  function ler(k) { try { return JSON.parse(L.getItem(k)); } catch (e) { return null; } }
  function texto(k) { try { return L.getItem(k) || ""; } catch (e) { return ""; } }
  function inteiro(n, max) { return typeof n === "number" && n > 0 && n <= max && Math.floor(n) === n; }
  function codigo(c) { return typeof c === "string" && /^[A-Za-z0-9_-]{2,30}$/.test(c) ? c : ""; }
  function recente(t) { return typeof t === "number" && t <= Date.now() && Date.now() - t < 30 * 864e5; }
  // o que vale levar, conferido igual na saída e na chegada
  function limpar(d) {
    var c = {}, s = {};
    c.i = (Array.isArray(d.i) ? d.i : []).filter(function (x) {
      if (!Array.isArray(x) || !inteiro(x[0], 1e6) || typeof x[1] !== "string" || x[1].length > 80 || !inteiro(x[2], 99)) return false;
      var k = x[0] + "|" + x[1]; if (s[k]) return false; return (s[k] = true);
    }).slice(0, 40).map(function (x) { return [x[0], x[1], x[2]]; });
    c.f = (Array.isArray(d.f) ? d.f : []).filter(function (x) { return inteiro(x, 1e6); }).slice(0, 100);
    c.t = recente(d.t) ? d.t : 0;
    c.c = codigo(d.c);
    c.p = Array.isArray(d.p) && codigo(d.p[0]) && recente(d.p[1]) ? [d.p[0], d.p[1]] : 0;
    c.a = Array.isArray(d.a) && codigo(d.a[0]) && recente(d.a[1]) ? [d.a[0], d.a[1]] : 0;
    return c;
  }
  if (location.hostname === m.getAttribute("data-antigo")) {
    // Pedido cuja cópia ainda não chegou ao painel (shim/painel-pedido.ts, até 24 h): fica aqui nesta visita, a loja envia e a próxima já muda.
    var fila = ler("drgiga:pedidos-a-enviar"), agora = Date.now();
    if (Array.isArray(fila) && fila.some(function (x) { return x && x.id && x.dados && agora - x.em < 864e5 && x.em <= agora + 6e4; })) return;
    var leva = "";
    try {
      var car = ler("drgiga-carrinho"), par = ler("drgiga-indicacao"), ami = ler("drgiga-amigo");
      var d = limpar({
        i: (Array.isArray(car) ? car : []).map(function (l) { return l ? [l.productId, l.flavor || "", l.qty] : 0; }),
        f: ler("drgiga-favoritos"), t: Number(texto("drgiga-carrinho-ts")), c: texto("drgiga-cupom"),
        p: par && [par.code, par.at], a: ami && [ami.codigo, ami.em]
      });
      if (d.i.length || d.f.length || d.p || d.a) leva = btoa(unescape(encodeURIComponent(JSON.stringify(d)))).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
    } catch (e) { leva = ""; }
    // o "#" que já existia (lista recebida, cupom do pedido, volta do pagamento) vai inteiro, depois do &
    var h = location.hash.slice(1);
    location.replace(novo + location.pathname + location.search + (leva ? P + leva + (h ? "&" + h : "") : location.hash));
    return;
  }
  if (location.hash.indexOf(P) !== 0) return;
  var r = location.hash.slice(P.length), e = r.indexOf("&"), cod = e < 0 ? r : r.slice(0, e), resto = e < 0 ? "" : r.slice(e + 1);
  history.replaceState(history.state, "", location.pathname + location.search + (resto ? "#" + resto : "")); // some antes de a loja ler o "#"
  try {
    if (!L || L.getItem("drgiga-mudou") || cod.length > 12000) return; // uma vez só: senão o carrinho velho voltaria depois da compra
    var x = limpar(JSON.parse(decodeURIComponent(escape(atob(cod.replace(/-/g, "+").replace(/_/g, "/"))))));
    L.setItem("drgiga-mudou", "1");
    var tem = ler("drgiga-carrinho"), link = /[?&](nutri|cliente)=/.test(location.search);
    if (x.i.length && !(Array.isArray(tem) && tem.length)) { // o carrinho que já existe aqui nunca é trocado
      L.setItem("drgiga-carrinho", JSON.stringify(x.i.map(function (l) { return { key: l[0] + "|" + l[1], productId: l[0], flavor: l[1], qty: l[2] }; })));
      if (x.t) L.setItem("drgiga-carrinho-ts", String(x.t));
      if (x.c && !link && !L.getItem("drgiga-cupom")) L.setItem("drgiga-cupom", x.c);
    }
    if (x.f.length && !L.getItem("drgiga-favoritos")) L.setItem("drgiga-favoritos", JSON.stringify(x.f));
    if (x.p && !link && !L.getItem("drgiga-indicacao")) L.setItem("drgiga-indicacao", JSON.stringify({ code: x.p[0], at: x.p[1] }));
    if (x.a && !L.getItem("drgiga-amigo")) L.setItem("drgiga-amigo", JSON.stringify({ codigo: x.a[0], em: x.a[1] }));
  } catch (erro) { /* veio estragado: a loja abre vazia, como numa primeira visita */ }
})();
