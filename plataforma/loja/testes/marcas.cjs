// Busca por marca (24/12): faixa de logos acima dos banners de parceria (passa sozinha, para no toque), lista de nomes no menu, página da marca e página com todas, no celular e no PC.
// Uso: node marcas.cjs <pasta do site>. LENTO=6 deixa o processador 6 vezes mais lento. Nada sai daqui: tudo fora da loja é interceptado.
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
    const p = await ctx.newPage(); if (process.env.LENTO) await (await ctx.newCDPSession(p)).send("Emulation.setCPUThrottlingRate", { rate: +process.env.LENTO }); p.setDefaultTimeout(15000); p.on("pageerror", (e) => erros.push(e.message));
    return { p, ctx, erros };
  };
  const onde = (p) => new URL(p.url()).pathname;
  // espera a tela de verdade, sem tempo fixo (a máquina do GitHub é mais lenta): endereço que começa assim e, se pedido, o que a tela tem de mostrar
  const chega = (p, inicio, pronto = () => true) => expectAte(async () => (inicio === "/" ? onde(p) === "/" : onde(p).startsWith(inicio)) && (await pronto()), 15000);
  const titulo = (p, t) => async () => (await p.locator("main h1").allInnerTexts())[0] === t;
  const marcado = (p) => p.locator('main [role=group] button[aria-pressed="true"]').allInnerTexts().then((l) => l.join());
  const menu = (p) => p.locator('button[aria-label="Abrir menu de categorias"]:visible').first().click();
  const rola = (p) => p.evaluate(() => (document.querySelector("[data-generated-space-root]") ?? document.scrollingElement).scrollTop);
  await Promise.all([["celular", devices["iPhone 13"]], ["pc", { viewport: { width: 1366, height: 768 } }]].map(async ([modo, opt]) => {
    const { p, ctx, erros } = await abrir(opt);
    try {
      await p.goto(BASE + "/"); const sec = p.locator("#marcas"); await sec.waitFor();
      const tiles = sec.locator('a[aria-label^="Ver produtos"]:not([aria-hidden])'), nomes = await tiles.evaluateAll((l) => l.map((x) => x.getAttribute("aria-label").slice(13)));
      confere(nomes[0] === "Byopure" && nomes.length > 1, `${modo}: carrossel com ${nomes.length} marcas, Byopure primeiro`);
      await sec.evaluate((e) => e.scrollIntoView({ block: "center" })); await p.mouse.move(2, 2);
      const anda = () => sec.locator("[role=group]").evaluate((e) => e.scrollLeft);
      const parado = async (ms) => { const a = await anda(); await p.waitForTimeout(ms); return Math.abs((await anda()) - a) < 1.5; };
      const andou = () => expectAte(async () => !(await parado(400)), 8000);
      confere(await andou(), `${modo}: carrossel passa sozinho`);
      confere(await sec.evaluate((e) => { const n = e.nextElementSibling; return !!n && /parceiro|time giga/i.test(n.textContent) && !n.nextElementSibling; }), `${modo}: fica logo acima dos banners de parceria`);
      const cx = await sec.locator("[role=group]").boundingBox(), Y = cx.y + cx.height / 2, X = cx.x + cx.width / 2, cdp = await ctx.newCDPSession(p);
      const dedo = (type, x) => cdp.send("Input.dispatchTouchEvent", { type, touchPoints: type === "touchEnd" ? [] : [{ x, y: Y }] });
      const noInicio = onde(p);
      if (modo === "celular") {
        await dedo("touchStart", X); await p.waitForTimeout(250);
        confere((await parado(900)) && (await sec.locator("a[class*='ring-2']").count()) === 1, "celular: encostou o dedo, para e destaca a marca");
        await dedo("touchEnd"); await p.waitForTimeout(150); confere(onde(p) === noInicio && (await parado(1500)), "celular: segurou e soltou, não abre e espera parado");
        const a = await anda(); await dedo("touchStart", X); for (let i = 1; i <= 8; i++) { await dedo("touchMove", X + i * 14); await p.waitForTimeout(16); } const d = await anda(); await dedo("touchEnd");
        confere((await sec.locator("a[class*='ring-2']").count()) === 0, "celular: arrastando, não destaca nenhuma marca"); confere(d < a - 40 && onde(p) === noInicio, "celular: dá para arrastar para trás, sem abrir a marca");
      } else {
        await p.mouse.move(X, Y); await p.waitForTimeout(150); confere(await parado(900), "pc: para com o mouse em cima");
        const a = await anda(); await p.mouse.down(); await p.mouse.move(X + 60, Y, { steps: 4 }); await p.mouse.move(X + 160, Y, { steps: 6 }); await p.mouse.up();
        confere((await anda()) < a - 100 && onde(p) === noInicio, "pc: dá para arrastar com o mouse, sem abrir a marca"); await p.mouse.move(2, 2);
      }
      confere(await andou(), `${modo}: depois volta a passar`);
      if (modo === "celular") { // mais de uma volta inteira com o dedo, depois solta e deixa andar: a posição nunca pula (no iPhone o pulo aparece como tremida)
        await sec.locator("[role=group]").evaluate((e) => { let a = e.scrollLeft; window.__pulo = 0; window.__ida = 0; (function v() { const d = e.scrollLeft - a; a = e.scrollLeft; window.__ida += d; window.__pulo = Math.max(window.__pulo, Math.abs(d)); requestAnimationFrame(v); })(); });
        for (let n = 0; n < 7; n++) { await dedo("touchStart", 360); for (let i = 1; i <= 12; i++) { await dedo("touchMove", 360 - i * 27); await p.waitForTimeout(16); } await dedo("touchEnd"); await p.waitForTimeout(80); }
        await p.waitForTimeout(4500);
        const [pulo, ida] = await p.evaluate(() => [window.__pulo, window.__ida]);
        confere(ida > 1600 && pulo < 400, `celular: dá a volta inteira sem pulo (andou ${Math.round(ida)} px, maior passo ${Math.round(pulo)})`);
      }
      const antes = await rola(p);
      if (modo === "celular") { // toque de verdade na marca que está no meio da tela
        const alvo = await sec.locator("[role=group] a").evaluateAll((l) => l.map((x) => [x.getAttribute("aria-label").slice(13), x.getBoundingClientRect()]).find(([, r]) => r.left > 20 && r.right < innerWidth - 10)?.map((v) => v.x === undefined ? v : v.x + v.width / 2));
        await p.touchscreen.tap(alvo[1], Y);
        confere(await chega(p, "/marca/", titulo(p, alvo[0])), `celular: toque rápido abre a marca (${alvo[0]})`); await p.goBack();
        // espera a tela voltar ao lugar antes do próximo toque: senão a posição guardada seria o topo
        confere(await chega(p, "/", async () => Math.abs((await rola(p)) - antes) < 400), "celular: voltar do toque cai no mesmo lugar do início");
      }
      await tiles.nth(1).evaluate((e) => e.click()); await chega(p, "/marca/", titulo(p, nomes[1]));
      confere(onde(p).startsWith("/marca/") && (await p.locator("main h1").innerText()) === nomes[1], `${modo}: toque abre a página da marca (${onde(p)})`);
      const esperados = DADOS.produtos.filter((x) => x.b === nomes[1]).map((x) => x.n), cards = await p.locator("main article").allInnerTexts();
      confere(cards.length > 0 && cards.every((t) => esperados.some((n) => t.replace(/\s+/g, " ").includes(n.replace(/\s+/g, " ")))), `${modo}: só produtos da marca (${cards.length})`);
      await p.goBack(); await chega(p, "/", async () => Math.abs((await rola(p)) - antes) < 400);
      confere(onde(p) === "/" && Math.abs((await rola(p)) - antes) < 400, `${modo}: voltar cai no mesmo lugar do início`);
      await menu(p); await p.locator('[role=dialog] button[aria-label^="Marcas"]').click();
      const lista = await p.locator('[role=dialog] button[aria-label^="Marca "]').evaluateAll((l) => l.map((x) => x.getAttribute("aria-label").slice(6)));
      confere((await p.locator('[role=dialog] button[aria-label^="Marca "] img').count()) === 0, `${modo}: menu só com os nomes`);
      confere(lista.length > nomes.length && !lista.includes("Genérica") && lista.every(Boolean), `${modo}: menu com ${lista.length} marcas, sem "Genérica"`);
      const resto = lista.slice(nomes.length);
      confere(JSON.stringify(resto) === JSON.stringify([...resto].sort((x, y) => x.localeCompare(y, "pt-BR"))), `${modo}: as outras de A a Z`);
      await p.locator('[role=dialog] button[aria-label="Marca Byopure"]').click(); await chega(p, "/marca/byopure/", titulo(p, "Byopure"));
      confere(onde(p) === "/marca/byopure/", `${modo}: menu abre a marca (${onde(p)})`);
      const chip = p.locator('main [role=group] button').nth(1), cat = await chip.innerText(); await chip.click(); await expectAte(async () => (await marcado(p)) === cat, 15000);
      const doFiltro = await p.locator("main article").count(); await p.locator('main article [aria-label^="Ver "]').first().click(); // na foto: o meio do cartão cai entre a foto e o nome quando a letra do aparelho é outra (GitHub)
      const noProduto = await chega(p, "/produto/", async () => (await p.locator("main article").count()) !== doFiltro || !(await marcado(p))); await p.goBack(); await chega(p, "/marca/byopure/", async () => !!(await marcado(p)));
      confere(noProduto && (await p.locator('main [role=group] button[aria-pressed="true"]').innerText()) === cat && (await p.locator("main article").count()) === doFiltro, `${modo}: abrir produto e voltar mantém a categoria (${cat})`);
      await menu(p); if (!(await p.locator('[role=dialog] button[aria-label="Marca Byopure"]').isVisible())) await p.locator('[role=dialog] button[aria-label^="Marcas"]').click();
      await p.locator('[role=dialog] button[aria-label="Marca GNC"]').click(); await chega(p, "/marca/gnc/", titulo(p, "GNC")); await menu(p);
      await p.locator('[role=dialog] button[aria-label="Marca Byopure"]').click(); await chega(p, "/marca/byopure/", titulo(p, "Byopure"));
      confere((await p.locator('main [role=group] button[aria-pressed="true"]').innerText()) === "Todos", `${modo}: entrar na marca de novo começa em "Todos"`);
      await p.goto(BASE + "/marcas/"); await p.locator("main ul a").first().waitFor(); confere((await p.locator("main img").count()) === 0, `${modo}: página de marcas só com os nomes`); await p.locator("main ul a").last().click(); await chega(p, "/marca/");
      const ultima = onde(p); await p.goBack(); await chega(p, "/marcas/");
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
