// Busca por marca (24/12): carrossel da página inicial, lista no menu, página da marca e página com todas, no celular e no PC.
// Uso: node marcas.cjs <pasta do site>. Nada sai daqui: tudo fora da loja é interceptado.
const { chromium, devices } = require("playwright");
const fs = require("node:fs"), path = require("node:path");
const RAIZ = path.resolve(process.argv[2] || path.join(__dirname, "../../..")), BASE = "http://loja.teste";
const TIPOS = { ".html": "text/html", ".js": "text/javascript", ".css": "text/css", ".json": "application/json", ".webp": "image/webp", ".jpg": "image/jpeg", ".png": "image/png" };
const DADOS = JSON.parse(fs.readFileSync(process.env.DADOS_JSON || path.join(RAIZ, "dados.json"), "utf8"));
(async () => {
  const b = await chromium.launch(process.env.CANAL ? { channel: process.env.CANAL } : {}); let falhas = 0;
  const confere = (ok, n) => { if (!ok) falhas++; console.log(`${ok ? "ok   " : "FALHA"} ${n}`); };
  const abrir = async (opt, marcas) => {
    const { defaultBrowserType, ...o } = opt, erros = [], ctx = await b.newContext({ ...o, deviceScaleFactor: 1 });
    const dados = JSON.stringify({ ...DADOS, config: { ...DADOS.config, marcas } });
    await ctx.route("**/*", (r) => {
      const u = new URL(r.request().url());
      if (u.origin !== BASE) return r.abort();
      if (u.pathname === "/dados.json") return r.fulfill({ body: dados, contentType: "application/json" });
      let f = path.join(RAIZ, decodeURIComponent(u.pathname));
      if (!fs.existsSync(f) || fs.statSync(f).isDirectory()) f = path.join(RAIZ, "index.html");
      return r.fulfill({ body: fs.readFileSync(f), contentType: TIPOS[path.extname(f)] || "text/plain" });
    });
    const p = await ctx.newPage(); p.setDefaultTimeout(15000); p.on("pageerror", (e) => erros.push(e.message));
    return { p, ctx, erros };
  };
  const onde = (p) => new URL(p.url()).pathname;
  const menu = (p) => p.locator('button[aria-label="Abrir menu de categorias"]:visible').first().click();
  const rola = (p) => p.evaluate(() => (document.querySelector("[data-generated-space-root]") ?? document.scrollingElement).scrollTop);
  await Promise.all([["celular", devices["iPhone 13"]], ["pc", { viewport: { width: 1366, height: 768 } }]].map(async ([modo, opt]) => {
    const { p, ctx, erros } = await abrir(opt);
    try {
      await p.goto(BASE + "/"); const sec = p.locator("#marcas"); await sec.waitFor();
      const tiles = sec.locator('a[aria-label^="Ver produtos"]'), nomes = await tiles.evaluateAll((l) => l.map((x) => x.getAttribute("aria-label").slice(13)));
      confere(nomes[0] === "Byopure" && nomes.length > 1, `${modo}: carrossel com ${nomes.length} marcas, Byopure primeiro`);
      await sec.evaluate((e) => e.scrollIntoView({ block: "center" })); await p.mouse.move(2, 2);
      const anda = () => sec.locator("[role=group]").evaluate((e) => e.scrollLeft);
      await expectAte(async () => (await anda()) > 20, 8000).then((ok) => confere(ok, `${modo}: carrossel anda sozinho`));
      const antes = await rola(p);
      await tiles.nth(1).evaluate((e) => e.click()); await p.waitForTimeout(700);
      confere(onde(p).startsWith("/marca/") && (await p.locator("main h1").innerText()) === nomes[1], `${modo}: toque abre a página da marca (${onde(p)})`);
      const esperados = DADOS.produtos.filter((x) => x.b === nomes[1]).map((x) => x.n), cards = await p.locator("main article").allInnerTexts();
      confere(cards.length > 0 && cards.every((t) => esperados.some((n) => t.replace(/\s+/g, " ").includes(n.replace(/\s+/g, " ")))), `${modo}: só produtos da marca (${cards.length})`);
      await p.goBack(); await p.waitForTimeout(900);
      confere(onde(p) === "/" && Math.abs((await rola(p)) - antes) < 400, `${modo}: voltar cai no mesmo lugar do início`);
      await menu(p); await p.locator('[role=dialog] button[aria-label^="Marcas"]').click();
      const lista = await p.locator('[role=dialog] button[aria-label^="Marca "]').evaluateAll((l) => l.map((x) => x.getAttribute("aria-label").slice(6)));
      confere(lista.length > nomes.length && !lista.includes("Genérica") && lista.every(Boolean), `${modo}: menu com ${lista.length} marcas, sem "Genérica"`);
      const resto = lista.slice(nomes.length);
      confere(JSON.stringify(resto) === JSON.stringify([...resto].sort((x, y) => x.localeCompare(y, "pt-BR"))), `${modo}: as outras de A a Z`);
      await p.locator('[role=dialog] button[aria-label="Marca Byopure"]').click(); await p.waitForTimeout(800);
      confere(onde(p) === "/marca/byopure/", `${modo}: menu abre a marca (${onde(p)})`);
      await p.goto(BASE + "/marcas/"); await p.locator("main ul a").last().click(); await p.waitForTimeout(700);
      const ultima = onde(p); await p.goBack(); await p.waitForTimeout(700);
      confere(ultima.startsWith("/marca/") && onde(p) === "/marcas/", `${modo}: página com todas as marcas abre e volta`);
      await p.goto(BASE + "/marca/nao-existe/"); await p.getByText("Marca sem produtos no momento").waitFor();
      confere(true, `${modo}: marca que não existe mostra o caminho para as outras`);
    } catch (e) { confere(false, `${modo}: ${e.message.split("\n")[0]}`); }
    confere(!erros.length, `${modo}: sem erro de JavaScript ${erros.join(" | ")}`);
    await ctx.close();
  }).concat((async () => {
    const { p, ctx } = await abrir(devices["iPhone 13"], { carrossel: false, menu: false, itens: [] });
    await p.goto(BASE + "/"); await p.locator("main article").first().waitFor(); await menu(p);
    confere((await p.locator("#marcas").count()) === 0 && (await p.locator('[role=dialog] button[aria-label^="Marcas"]').count()) === 0, "desligado no painel: some do início e do menu");
    await ctx.close();
  })()));
  await b.close(); process.exit(falhas ? 1 : 0);
})();
async function expectAte(f, ms) { for (const t = Date.now(); Date.now() - t < ms; await new Promise((r) => setTimeout(r, 250))) if (await f()) return true; return false; }
