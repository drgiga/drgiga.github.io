// Endereço da categoria na barra do navegador (Fernando, 24/12: compartilhar pela barra mandava só a página inicial).
// Confere, no celular e no PC: tocar numa categoria muda o endereço para /categoria/<chave>/; abrir um produto e voltar
// devolve a pessoa ao mesmo lugar da categoria, com a ordenação escolhida; Início volta para /; link de produto que não
// existe e link de lista (#lista-) ficam como vieram.
// Uso: node endereco-categoria.cjs <pasta do site>. Nada sai daqui: tudo fora da loja é interceptado.
const { chromium, devices } = require("playwright");
const fs = require("node:fs"), path = require("node:path");
const RAIZ = path.resolve(process.argv[2] || path.join(__dirname, "../../.."));
const TIPOS = { ".html": "text/html", ".js": "text/javascript", ".css": "text/css", ".json": "application/json", ".webp": "image/webp", ".jpg": "image/jpeg", ".png": "image/png", ".svg": "image/svg+xml" };
const BASE = "http://loja.teste";
(async () => {
  const b = await chromium.launch(process.env.CANAL ? { channel: process.env.CANAL } : {}); let falhas = 0;
  const confere = (ok, n) => { if (!ok) falhas++; console.log(`${ok ? "ok   " : "FALHA"} ${n}`); };
  for (const [modo, opt] of [["celular", devices["iPhone 13"]], ["pc", { viewport: { width: 1366, height: 768 } }]]) {
    const { defaultBrowserType, ...o } = opt; const ctx = await b.newContext({ ...o, deviceScaleFactor: 1 }); const erros = [];
    await ctx.route("**/*", (r) => {
      const u = new URL(r.request().url());
      if (u.origin !== BASE) return r.abort();
      // Como no ar: caminho de página (/categoria/x/, /produto/x/) devolve a loja.
      let f = path.join(RAIZ, decodeURIComponent(u.pathname));
      if (!fs.existsSync(f) || fs.statSync(f).isDirectory()) f = path.join(RAIZ, "index.html");
      return r.fulfill({ body: fs.readFileSync(f), contentType: TIPOS[path.extname(f)] || "text/plain" });
    });
    const p = await ctx.newPage(); p.setDefaultTimeout(15000); p.on("pageerror", (e) => erros.push(e.message));
    const onde = () => new URL(p.url()).pathname + new URL(p.url()).hash;
    const rolagem = () => p.evaluate(() => (document.querySelector("[data-generated-space-root]") ?? document.scrollingElement).scrollTop);
    try {
      await p.goto(BASE + "/"); await p.locator("main article").first().waitFor();
      await p.getByRole("button", { name: "Creatina", exact: true }).first().click(); await p.waitForTimeout(800);
      confere(onde() === "/categoria/amino-creatina/", `${modo}: categoria muda o endereço (${onde()})`);
      await p.goto(BASE + "/categoria/proteinas-whey/"); await p.locator("main article").first().waitFor();
      confere(onde() === "/categoria/proteinas-whey/", `${modo}: link de subcategoria abre e fica no endereço`);
      const ordem = p.locator("main select").first();
      let ordemEscolhida = null;
      if (await ordem.count()) {
        const opcoes = await ordem.locator("option").evaluateAll((os) => os.map((x) => x.value));
        ordemEscolhida = opcoes[opcoes.length - 1]; await ordem.selectOption(ordemEscolhida); await p.waitForTimeout(400);
      }
      await p.evaluate(() => (document.querySelector("[data-generated-space-root]") ?? document.scrollingElement).scrollTo(0, 2200));
      await p.waitForTimeout(600); const antes = await rolagem();
      const card = p.locator("main article img").nth(6); await card.scrollIntoViewIfNeeded(); const antesClique = await rolagem();
      await card.click(); await p.waitForTimeout(900);
      confere(/^\/produto\//.test(onde()), `${modo}: produto tem endereço próprio`);
      await p.goBack(); await p.waitForTimeout(1200);
      const depois = await rolagem();
      confere(onde() === "/categoria/proteinas-whey/", `${modo}: voltar do produto volta à categoria (${onde()})`);
      // Antes da mudança o celular já voltava uns 360 px acima (cabeçalho que encolhe); o defeito era cair no começo da categoria (~450).
      confere(antes > 1000 && depois > 1000 && depois > antesClique - 500, `${modo}: voltar mantém o lugar (antes ${antesClique}, depois ${depois})`);
      if (ordemEscolhida) confere((await ordem.inputValue()) === ordemEscolhida, `${modo}: voltar mantém a ordenação`);
      await p.locator("header img").first().click(); await p.waitForTimeout(800);
      confere(onde() === "/", `${modo}: logo volta para / (${onde()})`);
      // Navegador lento para voltar: a categoria escolhida no menu não pode sair do histórico junto com ele.
      await p.evaluate(() => { const volta = history.back.bind(history); history.back = () => setTimeout(volta, 400); });
      await p.locator('button[aria-label="Abrir menu de categorias"]').first().click();
      await p.locator("[role=dialog] button:visible", { hasText: /^Proteínas/ }).first().click(); await p.waitForTimeout(300);
      await p.locator("[role=dialog] button:visible", { hasText: /Ver tud|Todos|Whey/ }).first().click(); await p.waitForTimeout(1500);
      confere(/^\/categoria\/proteinas/.test(onde()), `${modo}: categoria pelo menu muda o endereço, mesmo com o navegador lento (${onde()})`);
      await p.goto(BASE + "/produto/nao-existe/"); await p.waitForTimeout(2000);
      confere(onde() === "/produto/nao-existe/", `${modo}: produto inexistente mantém o endereço (${onde()})`);
      await p.goto(BASE + "/#lista-abc"); await p.waitForTimeout(2000);
      confere(onde() === "/#lista-abc", `${modo}: link de lista fica como veio (${onde()})`);
    } catch (e) { confere(false, `${modo}: ${e.message.split("\n")[0]}`); }
    confere(!erros.length, `${modo}: sem erro de JavaScript ${erros.join(" | ")}`);
    await ctx.close();
  }
  await b.close(); process.exit(falhas ? 1 : 0);
})();
