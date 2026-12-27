// Compre junto (27/12): lista na página do produto com caixa, sabor, total e um botão. Confere conta, sabor, frete, carrinho e as escolhas do painel.
// Uso: node compre-junto.cjs <pasta do site>. DADOS_JSON troca o catálogo; FOTOS=pasta grava as telas. Nada sai daqui: tudo fora da loja é interceptado.
const { chromium, devices } = require("playwright");
const fs = require("node:fs"), path = require("node:path");
const RAIZ = path.resolve(process.argv[2] || path.join(__dirname, "../../..")), BASE = "http://loja.teste";
const TIPOS = { ".html": "text/html", ".js": "text/javascript", ".css": "text/css", ".json": "application/json", ".webp": "image/webp", ".jpg": "image/jpeg", ".png": "image/png" };
const DADOS = JSON.parse(fs.readFileSync(process.env.DADOS_JSON || path.join(RAIZ, "dados.json"), "utf8"));
const brl = (c) => "R$ " + (c / 100).toLocaleString("pt-BR", { minimumFractionDigits: 2 });
const limpo = (s) => s.replace(/\s+/g, " ");
const slug = (sku) => fs.readdirSync(path.join(RAIZ, "produto")).find((d) => d.endsWith("-" + sku.toLowerCase()));
const vende = (p) => p.at !== false && !p.pc && p.img && (p.v?.length ? p.v.some((v) => v.st > 0 && v.at !== false) : p.st > 0);
const comSabor = (n) => (p) => vende(p) && (p.v ?? []).filter((v) => v.st > 0 && v.at !== false).length >= n;
const whey = DADOS.produtos.find((p) => /^proteinas-(whey|concentrado)/.test(p.c) && comSabor(2)(p) && slug(p.sku) && !p.v.some((v) => v.pr || v.pp));
const preco = (p) => p.pp ?? p.pr;
(async () => {
  const b = await chromium.launch(process.env.CANAL ? { channel: process.env.CANAL } : {}); let falhas = 0;
  const confere = (ok, n) => { if (!ok) falhas++; console.log(`${ok ? "ok   " : "FALHA"} ${n}`); };
  const casos = []; const abre = (...a) => casos.push(a); // guarda aqui e roda 4 de cada vez no fim
  const roda = async (nome, { opt = devices["iPhone 13"], mexe = () => {}, cep, sku = whey.sku }, faz) => {
    const { defaultBrowserType, ...o } = opt, ctx = await b.newContext({ deviceScaleFactor: 1, ...o, ...(process.env.FOTOS ? { deviceScaleFactor: 2 } : { deviceScaleFactor: 1 }) }), erros = [];
    const dados = JSON.parse(JSON.stringify(DADOS)); mexe(dados);
    if (cep) await ctx.addInitScript((c) => localStorage.setItem("drgiga-cep", JSON.stringify(c)), cep);
    await ctx.route("**/*", (r) => {
      const u = new URL(r.request().url());
      if (u.origin !== BASE) return r.abort();
      if (u.pathname === "/dados.json") return r.fulfill({ body: JSON.stringify(dados), contentType: "application/json" });
      let f = path.join(RAIZ, decodeURIComponent(u.pathname));
      if (!fs.existsSync(f) || fs.statSync(f).isDirectory()) f = path.join(RAIZ, "index.html");
      return r.fulfill({ body: fs.readFileSync(f), contentType: TIPOS[path.extname(f)] || "text/plain" });
    });
    const p = await ctx.newPage(); p.setDefaultTimeout(10000); p.on("pageerror", (e) => erros.push(e.message));
    try {
      await p.goto(`${BASE}/produto/${slug(sku)}/`); await p.locator("main h1").first().waitFor(); await p.waitForTimeout(500);
      await faz({ p, K: p.locator('section[aria-label="Compre junto"]'), dados });
      confere(!erros.length, `${nome}: sem erro na página ${erros[0] ?? ""}`);
    } catch (e) { confere(false, `${nome}: ${e.message.split("\n")[0]}`); } finally { await ctx.close(); }
  };
  const nomes = (K) => K.locator("li button[role=checkbox]").evaluateAll((l) => l.map((e) => e.getAttribute("aria-label").replace("Levar ", "")));
  const total = async (K) => +(await K.locator("[data-total-kit]").getAttribute("data-total-kit"));
  const pct = DADOS.config.pagamento.metodosAceitos.pix ? DADOS.config.pagamento.condicoes.descontoPixPercentual : 0;
  const noPix = (c) => c - Math.round((c * pct) / 100);
  const soma = (ns) => ns.reduce((s, n) => s + preco(DADOS.produtos.find((p) => p.n === n)), 0);
  const PC = { viewport: { width: 1366, height: 900 } };

  for (const [modo, opt] of [["celular", devices["iPhone 13"]], ["pc", PC]]) abre(modo, { opt }, async ({ p, K }) => {
    const ns = await nomes(K);
    confere(ns.length === 3 && ns[0] === whey.n, `${modo}: o produto da página e mais 2 (${ns.join(" + ")})`);
    confere((await total(K)) === noPix(soma(ns)), `${modo}: o total é a soma dos preços da loja, ${brl(noPix(soma(ns)))} no Pix`);
    await K.scrollIntoViewIfNeeded(); await K.getByRole("button", { name: /Levar os 3/ }).click();
    confere(await K.getByRole("alert").isVisible() && !(await p.locator("[role=dialog]").count()), `${modo}: sem sabor escolhido, pede o sabor e não põe nada no carrinho`);
    const sabor = await K.locator("select").first().evaluate((e) => [...e.options].find((x) => !x.disabled).value);
    await K.locator("select").first().selectOption(sabor);
    confere(await p.locator(`main fieldset button[aria-pressed=true]`).innerText().then((t) => limpo(t).includes(sabor)), `${modo}: o sabor da lista é o mesmo da página`);
    await p.waitForTimeout(700); await K.evaluate((e) => scrollBy(0, e.getBoundingClientRect().top - 190)); await p.waitForTimeout(700);
    if (modo === "celular") confere(!(await p.locator("main div.fixed.bottom-0:visible, div.fixed.inset-x-0.bottom-0:visible").filter({ hasText: /comprar/i }).count()), "celular: a barra COMPRAR sai enquanto a lista está na tela");
    if (process.env.FOTOS) await p.screenshot({ path: `${process.env.FOTOS}/${modo}-3.png` });
    await K.locator("li button[role=checkbox]").nth(2).click(); await p.waitForTimeout(500);
    confere((await total(K)) === noPix(soma(ns.slice(0, 2))) && limpo(await K.locator("[data-total-kit]").innerText()).includes(brl(noPix(soma(ns.slice(0, 2))))), `${modo}: desmarcou um, o total na tela acompanha`);
    if (process.env.FOTOS) await p.screenshot({ path: `${process.env.FOTOS}/${modo}-2.png` });
    await K.getByRole("button", { name: /Levar os 2/ }).click();
    const D = p.locator("[role=dialog]").first(); await D.waitFor(); await p.waitForTimeout(700);
    const linhas = await p.evaluate(() => JSON.parse(Object.entries(localStorage).find(([, v]) => /"productId"/.test(v) && /"qty"/.test(v))?.[1] ?? "[]")), itens = Array.isArray(linhas) ? linhas : linhas.items ?? linhas.cart ?? [];
    const ids = ns.map((n) => DADOS.produtos.find((x) => x.n === n).id);
    confere(itens.length === 2 && itens.every((l) => l.qty === 1) && itens[0].productId === ids[0] && itens[0].flavor === sabor && itens[1].productId === ids[1], `${modo}: só os 2 marcados entram no carrinho, com o sabor certo`);
    const ofertas = new Set(), O = D.locator('section[aria-label="Ofertas para você"]');
    for (let i = 0; i < 8 && (await O.count()); i++) { ofertas.add(limpo(await O.innerText())); await O.getByRole("button", { name: "Próxima oferta" }).click(); await p.waitForTimeout(60); }
    confere(ofertas.size > 1 && ![...ofertas].some((t) => ns.some((n) => t.includes(limpo(n)))), `${modo}: Ofertas para você não repete o que foi levado nem o desmarcado (${ofertas.size} ofertas vistas)`);
    if (process.env.FOTOS) await p.screenshot({ path: `${process.env.FOTOS}/${modo}-carrinho.png` });
  });
  abre("nada marcado", {}, async ({ K }) => {
    for (let i = 0; i < 3; i++) await K.locator("li button[role=checkbox]").nth(i).click();
    confere(await K.getByRole("button", { name: "Marque um item" }).isDisabled() && (await total(K)) === 0, "nada marcado: o botão não deixa comprar");
  });
  // frete: só promete o que a faixa do CEP dá
  const frete = (d) => d.config.frete.faixasKm = [[5, 10000], [20, 15000], [30, 9900000]].map(([ateKm, g], i) => ({ id: "f" + i, ateKm, taxaCentavos: 500, freteGratisAPartirDeCentavos: g, prazoTexto: "", regiaoTexto: "", visivel: true }));
  const { origemLat: lat, origemLng: lng } = DADOS.config.frete, CEP = (km) => ({ cep: "50000000", street: "", neighborhood: "", city: "", state: "PE", lat: lat + km / 111.2, lng });
  const fr = (K) => K.locator("[data-frete-kit]").innerText().then(limpo).catch(() => "");
  abre("frete sem CEP", { mexe: frete }, async ({ K }) => { const t = await total(K); confere(t < 15000 || /frete grátis até 20 km/.test(await fr(K)), `frete sem CEP: ${await fr(K)}`); });
  abre("frete perto", { mexe: frete, cep: CEP(3) }, async ({ K }) => confere(/seu frete sai grátis/.test(await fr(K)), `frete com CEP a 3 km: ${await fr(K)}`));
  abre("frete longe", { mexe: frete, cep: CEP(25) }, async ({ K }) => confere(/^Faltam R\$/.test(await fr(K)), `frete com CEP a 25 km: ${await fr(K)}`));
  abre("fora das faixas", { mexe: frete, cep: CEP(80) }, async ({ K }) => confere((await K.count()) === 1 && !(await K.locator("[data-frete-kit]").count()), "fora das faixas: não promete frete"));
  abre("só retirada", { mexe: (d) => { d.config.loja.entregaAtiva = false; } }, async ({ K }) => confere((await K.count()) === 1 && !(await K.locator("[data-frete-kit]").count()), "loja só com retirada: não fala em frete"));
  // escolhas do painel
  abre("desligado", { mexe: (d) => { d.config.compreJunto = { ativo: false }; } }, async ({ K }) => confere(!(await K.count()), "desligado no painel: a lista some"));
  const outros = DADOS.produtos.filter((p) => vende(p) && p.sku && p.id !== whey.id && !(p.v ?? []).length && !p.sku.includes("/")).slice(0, 4);
  const kit = (d) => { d.config.compreJunto = { ativo: true, titulos: { treino: "Kit da casa" }, kits: [{ skus: [outros[0].sku, whey.sku, outros[1].sku, outros[2].sku], ativo: true }] }; };
  abre("kit do painel", { mexe: kit }, async ({ p, K }) => {
    confere(JSON.stringify(await nomes(K)) === JSON.stringify([whey, outros[0], outros[1], outros[2]].map((x) => x.n)) && /kit da casa/i.test(await K.locator("h2").innerText()), "kit do painel: os 4 do kit, este produto em primeiro, com o título escolhido");
    confere(await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth), "kit de 4 no celular: não aparece rolagem para o lado");
    if (process.env.FOTOS) { await K.evaluate((e) => scrollBy(0, e.getBoundingClientRect().top - 190)); await p.waitForTimeout(400); await p.screenshot({ path: `${process.env.FOTOS}/kit-4.png` }); }
  });
  abre("kit com esgotado", { mexe: (d) => { kit(d); d.produtos.find((p) => p.id === outros[1].id).st = 0; } }, async ({ K }) => { const ns = await nomes(K); confere(ns.length === 3 && !ns.includes(outros[1].n), "kit do painel: item esgotado sai sozinho"); });
  abre("produto esgotado", { mexe: (d) => { const w = d.produtos.find((p) => p.id === whey.id); w.st = 0; w.v.forEach((v) => (v.st = 0)); } }, async ({ K }) => confere(!(await K.count()), "produto da página esgotado: sem lista"));
  await Promise.all([1, 2, 3, 4].map(async () => { for (let c; (c = casos.shift()); ) await roda(...c); }));
  await b.close(); console.log(falhas ? `${falhas} falha(s)` : "tudo certo"); process.exit(falhas ? 1 : 0);
})();
