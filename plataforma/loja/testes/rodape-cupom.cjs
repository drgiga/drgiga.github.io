// 28/12: rodapé da loja e linha "Tem cupom?" no carrinho, com os controles do painel. Uso: node rodape-cupom.cjs <pasta do site>. Nada sai daqui.
const { chromium, devices } = require("playwright");
const http = require("http"), fs = require("fs"), path = require("path");
const RAIZ = path.resolve(process.argv[2] || ".");
const TIPO = { ".html": "text/html; charset=utf-8", ".js": "text/javascript", ".css": "text/css", ".json": "application/json", ".webp": "image/webp" };
let ruim = 0;
const confere = (ok, nome) => { console.log(ok ? "ok   " : "FALHA", nome); if (!ok) ruim++; };
(async () => {
  const srv = http.createServer((q, r) => {
    let f = path.join(RAIZ, decodeURIComponent(new URL(q.url, "http://x").pathname)); if (f.endsWith(path.sep)) f += "index.html";
    if (!f.startsWith(RAIZ) || !fs.existsSync(f)) { r.writeHead(404); return r.end(); }
    r.writeHead(200, { "content-type": TIPO[path.extname(f)] || "application/octet-stream" }); fs.createReadStream(f).pipe(r);
  }).listen(0);
  const BASE = `http://localhost:${srv.address().port}/`, DADOS = JSON.parse(fs.readFileSync(path.join(RAIZ, "dados.json"), "utf8"));
  const CUPOM = { codigo: "TESTE10", tipo: "percent", valor: 10, min: null, ativo: true };
  const prod = DADOS.produtos.find((p) => p.at !== false && !p.pc && p.img && !(p.v ?? []).length && p.st > 3 && p.pr > 5000 && !DADOS.config.descontoQuantidade?.skus?.includes(p.sku));
  const pasta = fs.readdirSync(path.join(RAIZ, "produto")).find((d) => d.endsWith("-" + prod.sku.toLowerCase()));
  const b = await chromium.launch(process.env.CANAL ? { channel: process.env.CANAL } : {});
  const abre = async (opt, mexe, rota = "") => {
    const d = JSON.parse(JSON.stringify(DADOS)); delete d.config.rodape; d.config.cupons = [CUPOM]; mexe?.(d.config);
    const c = await b.newContext(opt), p = await c.newPage(), erros = []; p.on("pageerror", (e) => erros.push(e.message));
    await p.route("**/*", (r) => { const u = new URL(r.request().url()); if (u.origin + "/" !== BASE) return r.abort(); return u.pathname === "/dados.json" ? r.fulfill({ json: d }) : r.continue(); });
    await p.goto(BASE + rota, { waitUntil: "domcontentloaded" }); await p.locator("main").first().waitFor();
    return { p, c, erros };
  };
  const { defaultBrowserType, ...iphone } = devices["iPhone 13"];
  await Promise.all([[iphone, "celular"], [{ viewport: { width: 1366, height: 800 } }, "computador"]].map(async ([opt, n]) => {
    { const { p, c, erros } = await abre(opt); const f = p.locator("footer"); await f.waitFor(); const t = await f.innerText();
      confere(t.includes(DADOS.config.loja.enderecoRetirada) && /Hor[aá]rio/i.test(t), `${n}: rodapé com endereço e horário`);
      confere(!/CNPJ|Trocas|Privacidade|@/i.test(t), `${n}: o que não foi preenchido não aparece`);
      const z = f.locator('a[href^="https://wa.me/"]'); confere((await z.count()) === 1 && (await z.getAttribute("target")) === null, `${n}: WhatsApp na mesma aba`);
      confere(await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth), `${n}: nada passa da largura da tela`);
      confere(!erros.length, `${n}: sem erro na página ${erros[0] ?? ""}`); await c.close(); }
    { const { p, c } = await abre(opt, (k) => (k.rodape = { visivel: true, cnpj: "11.222.333/0001-81", razaoSocial: "Loja Exemplo Ltda", instagram: "loja.exemplo", trocas: "Linha de trocas", mostrarHorario: false }), "categoria/proteinas/");
      const f = p.locator("footer"); await f.waitFor(); const t = await f.innerText();
      confere(/Loja Exemplo Ltda · CNPJ 11\.222\.333\/0001-81/.test(t) && !/Hor[aá]rio/i.test(t), `${n}: categoria com CNPJ, sem o horário desligado`);
      confere((await f.locator('a[href="https://www.instagram.com/loja.exemplo/"]').count()) === 1, `${n}: link do Instagram`);
      await f.getByText("Trocas e devoluções").click(); confere(await f.getByText("Linha de trocas").isVisible(), `${n}: trocas abre ao tocar`); await c.close(); }
    { const { p, c } = await abre(opt, (k) => (k.rodape = { visivel: false })); await p.locator("[data-comprar]").first().waitFor({ state: "attached" });
      confere((await p.locator("footer").count()) === 0, `${n}: rodapé desligado no painel some`); await c.close(); }
    // Endereço direto da política: o texto é um só, o do rodapé.
    const H = "#politica-de-privacidade", politica = "Linha da política\n".repeat(80) + "Última linha", jan = (p) => p.getByRole("dialog", { name: "Política de privacidade" });
    const link = (p) => p.evaluate((h) => { const a = document.createElement("a"); a.href = "/" + h; document.body.append(a); a.click(); a.remove(); }, H);
    { const { p, c, erros } = await abre(opt, (k) => (k.rodape = { visivel: false, privacidade: politica }), "categoria/proteinas/" + H);
      await jan(p).waitFor(); confere(true, `${n}: o endereço abre a política com o rodapé desligado`);
      await jan(p).getByText("Última linha").scrollIntoViewIfNeeded(); const x = jan(p).getByRole("button", { name: "Fechar", exact: true });
      const cx = await x.boundingBox(); confere(cx && cx.y >= 0 && cx.y < p.viewportSize().height, `${n}: texto longo rola e o X fica à vista`);
      await x.click(); confere((await jan(p).count()) === 0 && !p.url().includes("#") && p.url().includes("/categoria/proteinas/"), `${n}: fechar volta à mesma página, sem o # no endereço`);
      const antes = await p.evaluate(() => scrollY + location.pathname); await link(p); await jan(p).waitFor();
      confere(p.url().includes("/categoria/proteinas/"), `${n}: link dentro da loja abre por cima, sem sair da página`);
      await p.keyboard.press("Escape"); await p.waitForTimeout(400); confere((await jan(p).count()) === 0, `${n}: Esc fecha`);
      await link(p); await jan(p).waitFor(); await p.goBack(); await p.waitForTimeout(500);
      confere((await jan(p).count()) === 0 && (await p.evaluate(() => scrollY + location.pathname)) === antes, `${n}: Voltar fecha só a política e fica na categoria`);
      await p.evaluate((h) => { location.hash = h; }, H); await jan(p).waitFor(); await p.goBack(); await p.waitForTimeout(500);
      confere((await jan(p).count()) === 0 && p.url().endsWith("/categoria/proteinas/") && !erros.length, `${n}: aberta pelo endereço, Voltar também fecha, sem erro ${erros[0] ?? ""}`); await c.close(); }
    { const { p, c, erros } = await abre(opt, (k) => (k.rodape = { privacidade: politica }), `produto/${pasta}/`);
      await p.locator("button:visible").filter({ hasText: /^\s*comprar(\s*[•·].*)?\s*$/i }).last().click();
      const D = p.locator("[role=dialog]").first(); await D.getByRole("button", { name: /finalizar compra/i }).last().click();
      const nome = p.locator("#co-name"); await nome.fill("Cliente Teste");
      for (const [como, fecha] of [["Voltar", () => p.goBack()], ["Esc", () => p.keyboard.press("Escape")], ["X", () => jan(p).getByRole("button", { name: "Fechar", exact: true }).click()]]) {
        await link(p); await jan(p).waitFor(); await fecha(); await p.waitForTimeout(500);
        confere((await jan(p).count()) === 0 && (await nome.isVisible()) && (await nome.inputValue()) === "Cliente Teste", `${n}: por cima do carrinho, ${como} fecha só a política e a etapa do pedido fica`); }
      await p.goBack(); await p.waitForTimeout(500); confere((await nome.count()) === 0 && (await p.getByRole("button", { name: /finalizar compra/i }).last().isVisible()) && !erros.length, `${n}: o Voltar seguinte desce uma etapa do pedido, como antes`); await c.close(); }
    { const { p, c } = await abre(opt, null, H); await p.locator("footer").waitFor(); await p.waitForTimeout(500); confere((await jan(p).count()) === 0, `${n}: sem texto, o endereço não abre nada`); await c.close(); }
    for (const ligado of [true, false]) {
      const { p, c, erros } = await abre(opt, (k) => (k.pagamento.cupomNoCarrinho = ligado), `produto/${pasta}/`);
      await p.locator("button:visible").filter({ hasText: /^\s*comprar(\s*[•·].*)?\s*$/i }).last().click();
      const D = p.locator("[role=dialog]").first(); await D.waitFor(); await p.waitForTimeout(600);
      const linha = D.getByRole("button", { name: "Tem cupom?" });
      if (!ligado) { confere((await linha.count()) === 0, `${n}: desligado no painel, sem cupom no carrinho`); await c.close(); continue; }
      confere((await D.locator("#coupon-pedido").count()) === 0, `${n}: campo fechado até tocar`);
      await linha.click(); const vazio = async (id) => { const i = D.locator(id); await i.waitFor(); return (await i.inputValue()) === "" && !/[A-Z]{3,}|\d/.test((await i.getAttribute("placeholder")) || ""); };
      confere(await vazio("#coupon-pedido"), `${n}: o campo abre vazio, sem código de exemplo (Fernando, 28/12)`);
      await D.locator("#coupon-pedido").fill("naoexiste"); await D.getByRole("button", { name: "Aplicar" }).click();
      await D.getByRole("alert").filter({ hasText: /cupom/i }).waitFor(); confere(true, `${n}: cupom errado avisa`);
      await D.locator("#coupon-pedido").fill("teste10"); await D.getByRole("button", { name: "Aplicar" }).click();
      const tirar = D.getByRole("button", { name: "Remover cupom TESTE10" }); await tirar.waitFor();
      const preco = prod.pp > 0 && prod.pp < prod.pr ? prod.pp : prod.pr, esperado = (Math.round(preco * 0.1) / 100).toFixed(2).replace(".", ",");
      confere((await D.innerText()).replace(/\s/g, " ").includes(`-R$ ${esperado}`), `${n}: desconto de R$ ${esperado} no carrinho`);
      await D.getByRole("button", { name: /finalizar compra/i }).last().click(); await D.locator("input[name=customerName]").waitFor();
      confere((await p.evaluate(() => localStorage.getItem("drgiga-cupom") || "")).includes("TESTE10"), `${n}: o cupom segue para as próximas etapas`);
      confere(!erros.length, `${n}: sem erro na compra ${erros[0] ?? ""}`); await c.close();
    }
    // Link compartilhado pelo painel (30/12): /?cupom=CÓDIGO aplica sozinho; tirar o cupom e recarregar não traz de volta.
    { const compra = (p) => p.locator("button:visible").filter({ hasText: /^\s*comprar(\s*[•·].*)?\s*$/i }).last().click(), tirar = (p) => p.getByRole("button", { name: "Remover cupom TESTE10" });
      const { p, c, erros } = await abre(opt, null, "?cupom=teste10"); await p.locator("[data-comprar]").first().waitFor({ state: "attached" });
      await p.goto(BASE + `produto/${pasta}/`); await compra(p); await tirar(p).waitFor(); confere(true, `${n}: link do cupom abre a loja vazia e o cupom entra com o primeiro produto`);
      await p.goto(BASE + "?cupom=teste10"); await p.locator("main").first().waitFor(); await p.goto(BASE + `produto/${pasta}/?cupom=teste10`); await compra(p); await tirar(p).click();
      await p.reload(); await p.locator("main").first().waitFor(); await compra(p); await p.getByRole("button", { name: "Tem cupom?" }).waitFor(); await p.waitForTimeout(500);
      confere((await tirar(p).count()) === 0, `${n}: cupom tirado pelo cliente não volta ao recarregar`); confere(!erros.length, `${n}: link do cupom sem erro ${erros[0] ?? ""}`); await c.close(); }
    // Pedido mínimo: no primeiro produto falta valor; o cupom espera e entra ao aumentar no carrinho ou ao comprar outro.
    for (const como of ["no carrinho", "comprando de novo"]) {
      const v = prod.pp > 0 && prod.pp < prod.pr ? prod.pp : prod.pr, compra = () => p.locator("button:visible").filter({ hasText: /^\s*comprar(\s*[•·].*)?\s*$/i }).last().click();
      const { p, c, erros } = await abre(opt, (k) => (k.cupons = [{ ...CUPOM, min: v + 100 }]), `produto/${pasta}/?cupom=TESTE10`); await compra();
      const D = p.locator("[role=dialog]").first(), tirar = p.getByRole("button", { name: "Remover cupom TESTE10" }); await D.getByText(/Faltam R\$\s1,00/).waitFor(); confere((await tirar.count()) === 0, `${n}: abaixo do mínimo o cupom do link avisa quanto falta`);
      if (como === "no carrinho") await D.getByRole("button", { name: /aumentar|mais um|adicionar mais/i }).first().click();
      else { await p.goto(BASE + `produto/${pasta}/`); await compra(); }
      await tirar.waitFor(); await p.waitForTimeout(300); confere((await D.getByText(/Faltam R\$\s1,00/).count()) === 0 && !erros.length, `${n}: chegou ao mínimo ${como}, o cupom do link entra sozinho ${erros[0] ?? ""}`); await c.close();
    }
    { const { p, c, erros } = await abre(opt, null, `produto/${pasta}/?cupom=NAOEXISTE`); await p.locator("button:visible").filter({ hasText: /^\s*comprar(\s*[•·].*)?\s*$/i }).last().click();
      await p.getByRole("button", { name: /finalizar compra/i }).last().waitFor(); await p.waitForTimeout(600);
      confere((await p.evaluate(() => (localStorage.getItem("drgiga-cupom") || "") + (localStorage.getItem("drgiga-janela-cupom") || ""))) === "" && !erros.length, `${n}: cupom do link que não existe não atrapalha a compra`); await c.close(); }
  }));
  await b.close(); srv.close(); console.log(ruim ? `${ruim} falha(s)` : "Tudo certo"); process.exit(ruim ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(1); });
