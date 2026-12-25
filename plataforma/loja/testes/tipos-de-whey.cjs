// Whey Protein com os tipos dentro e Zero Lactose como filtro (Fernando, 24/12). Confere, no celular e no PC:
// Whey mostra todos os tipos juntos; a segunda linha separa Concentradas, Isoladas, 3W, Blends...; Zero Lactose soma com o tipo; todo endereço
// de categoria já enviado continua abrindo; categoria que a loja não conhece não trava nada; e com os dados antigos (loja publicada antes dos dados) nada quebra.
// Uso: node tipos-de-whey.cjs <pasta do site> (DADOS_JSON= troca os dados). Nada sai daqui: tudo fora da loja é interceptado.
const { chromium, devices } = require("playwright");
const fs = require("node:fs"), path = require("node:path");
const RAIZ = path.resolve(process.argv[2] || path.join(__dirname, "../../.."));
const TIPOS = { ".html": "text/html", ".js": "text/javascript", ".css": "text/css", ".json": "application/json", ".webp": "image/webp", ".jpg": "image/jpeg", ".png": "image/png", ".svg": "image/svg+xml" };
const BASE = "http://loja.teste", ZERO = "proteinas-zero-lactose", ISO = "proteinas-isolado-hidrolisado", CONC = "proteinas-concentrado";
const antigos = JSON.parse(fs.readFileSync(process.env.DADOS_JSON || path.join(RAIZ, "dados.json"), "utf8")), novos = structuredClone(antigos);
// Dados do teste: todo whey vira concentrado, menos os que já eram zero lactose (isolado) e um isolado. Blends já é tipo de whey.
const wheys = novos.produtos.filter((p) => ["proteinas-whey", CONC].includes(p.c)), zeros = novos.produtos.filter((p) => p.c === ZERO), extras = novos.config.subcategoriasExtrasPorSku ??= {};
wheys.forEach((p, i) => { p.c = i ? CONC : "proteinas-isolado-hidrolisado"; });
for (const p of zeros) { p.c = (extras[p.sku] ?? []).includes("proteinas-carne") ? "proteinas-carne" : ISO; extras[p.sku] = [ZERO]; }
const chaves = antigos.config.categorias.find((c) => c.chave === "proteinas").subcategorias.map((s) => s.chave);
(async () => {
  const b = await chromium.launch(process.env.CANAL ? { channel: process.env.CANAL } : {}); let falhas = 0;
  const confere = (ok, n) => { if (!ok) falhas++; console.log(`${ok ? "ok   " : "FALHA"} ${n}`); };
  await Promise.all([["celular", devices["iPhone 13"]], ["pc", { viewport: { width: 1366, height: 768 } }]].map(async ([modo, opt]) => {
    const { defaultBrowserType, ...o } = opt, ctx = await b.newContext({ ...o, deviceScaleFactor: 1 }), erros = []; let dados = novos;
    await ctx.route("**/*", (r) => {
      const u = new URL(r.request().url()); if (u.origin !== BASE) return r.abort();
      if (u.pathname === "/dados.json") return r.fulfill({ body: JSON.stringify(dados), contentType: "application/json" });
      let f = path.join(RAIZ, decodeURIComponent(u.pathname)); if (!fs.existsSync(f) || fs.statSync(f).isDirectory()) f = path.join(RAIZ, "index.html");
      return r.fulfill({ body: fs.readFileSync(f), contentType: TIPOS[path.extname(f)] || "text/plain" });
    });
    const p = await ctx.newPage(); p.setDefaultTimeout(15000); p.on("pageerror", (e) => erros.push(e.message));
    const abre = async (k) => { await p.goto(`${BASE}/categoria/${k}/`); await p.locator("#titulo-categoria h1").waitFor(); await p.waitForTimeout(300); };
    const total = async () => Number((await p.locator("#titulo-categoria p").first().innerText()).match(/\d+/)[0]), onde = () => new URL(p.url()).pathname;
    const linha = (id) => p.locator(`${id} button`).allInnerTexts().then((l) => l.map((x) => x.replace(/\s*\d+\s*$/, "").trim()));
    try {
      await abre("proteinas-whey"); const whey = await total();
      confere(!(await linha("#filtros-categoria [aria-label^=Subcategorias]")).some((x) => /Concentrad|Isolad|Blend|Lactose/.test(x)), `${modo}: tipos e zero lactose fora da primeira linha`);
      const tipos = await linha("#tipos-subcategoria"); confere(tipos[0] === "Todos" && tipos.includes("Concentradas") && tipos.includes("Isoladas") && tipos.includes("Blends") && !tipos.includes("3W"), `${modo}: segunda linha com os tipos que têm produto (${tipos})`);
      let soma = 0; for (let i = 1; i < tipos.length; i++) { await p.locator("#tipos-subcategoria button").nth(i).click(); await p.waitForTimeout(200); soma += await total(); }
      confere(soma === whey, `${modo}: a soma dos tipos é o total de whey (${soma} de ${whey})`);
      await p.locator("#tipos-subcategoria button", { hasText: "Isoladas" }).click(); await p.waitForTimeout(200); const iso = await total();
      confere(onde() === `/categoria/${ISO}/`, `${modo}: tipo tem endereço próprio (${onde()})`);
      await p.locator("#tipos-subcategoria button", { hasText: "Todos" }).click(); await p.locator(".lf-chip", { hasText: "Zero Lactose" }).click(); await p.waitForTimeout(200);
      confere((await total()) <= iso && (await total()) > 0, `${modo}: zero lactose soma com o tipo`);
      await p.locator(".lf-chip", { hasText: "Zero Lactose" }).click(); await p.waitForTimeout(200); confere((await total()) === whey, `${modo}: tirar zero lactose volta a todos`);
      await abre(ZERO); confere(onde() === `/categoria/${ZERO}/` && (await p.locator(".lf-chip[aria-pressed=true]").count()) === 1, `${modo}: link de zero lactose abre com o filtro ligado`);
      await p.locator("#filtros-categoria [aria-label*=Hipercal]").click(); await p.waitForTimeout(200);
      confere(await p.getByText("Nenhum produto com esses filtros").isVisible(), `${modo}: filtro sem produto avisa`); await p.getByRole("button", { name: "Limpar filtros" }).click(); await p.waitForTimeout(200); confere((await total()) > 0, `${modo}: limpar volta a mostrar`);
      for (const [n, d] of [["novos", novos], ["antigos", antigos]]) { dados = d; for (const k of chaves) { await abre(k); if (onde() !== `/categoria/${k}/` || !(await total())) confere(false, `${modo}: dados ${n}, link ${k} (${onde()})`); } confere(true, `${modo}: dados ${n}, os ${chaves.length} links de proteínas conferidos`); }
      // categoria que esta versão da loja não conhece (dados mais novos que a página guardada no celular)
      dados = structuredClone(novos); const X = dados.produtos.find((q) => q.c === CONC && q.at !== false && q.img); X.c = "categoria-inventada";
      await p.goto(BASE + "/"); await p.locator("main article").first().waitFor(); await p.locator('input[placeholder*="Buscar"]:visible').first().fill(X.n); await p.keyboard.press("Enter"); await p.waitForTimeout(800);
      confere((await p.locator("main article").count()) > 0, `${modo}: categoria desconhecida, a loja abre e a busca acha`);
      await p.goto(`${BASE}/produto/x-${X.sku.toLowerCase()}/`); await p.locator("main h1").waitFor(); confere((await p.locator("main").innerText()).includes("Outros"), `${modo}: categoria desconhecida, a página do produto abre`);
    } catch (e) { confere(false, `${modo}: ${e.message.split("\n")[0]}`); }
    confere(!erros.length, `${modo}: sem erro de JavaScript ${erros.join(" | ")}`); await ctx.close();
  }));
  await b.close(); process.exit(falhas ? 1 : 0);
})();
