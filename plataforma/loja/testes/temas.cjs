// Temas de datas (24/12). Desligado: nada do tema é baixado nem aparece. Ligado: enfeite e frase no topo, sem mudar a altura nem receber toque.
// Uso: node temas.cjs <pasta do site>. Nada sai daqui: tudo fora da loja é interceptado.
const { chromium, devices } = require("playwright");
const fs = require("node:fs"), path = require("node:path");
const RAIZ = path.resolve(process.argv[2] || path.join(__dirname, "../../..")), BASE = "http://loja.teste";
const TIPOS = { ".html": "text/html", ".js": "text/javascript", ".css": "text/css", ".json": "application/json", ".webp": "image/webp", ".jpg": "image/jpeg", ".png": "image/png" };
const DADOS = JSON.parse(fs.readFileSync(process.env.DADOS_JSON || path.join(RAIZ, "dados.json"), "utf8"));
const FRASE = "Frase do tema de teste", EF = { sombrinha: true, mascara: true, fitas: true, confete: true };
const tema = (x) => ({ itens: [{ id: "carnaval", modo: "desligado", de: "2027-01-23", ate: "2027-02-09", frase: FRASE, efeitos: EF, ...x }] });
(async () => {
  const b = await chromium.launch(process.env.CANAL ? { channel: process.env.CANAL } : {}); let falhas = 0;
  const confere = (ok, n) => { if (!ok) falhas++; console.log(`${ok ? "ok   " : "FALHA"} ${n}`); };
  // abre a loja, espera o tempo do tema e conta o que apareceu (a sombrinha é a última)
  const ver = async (nome, { temas, em, busca = "", opt = devices["iPhone 13"], extra = {}, depois }) => {
    const { defaultBrowserType, ...o } = opt, ctx = await b.newContext({ ...o, deviceScaleFactor: 1, ...extra }), pedidos = [], erros = [];
    const dados = JSON.stringify({ ...DADOS, config: { ...DADOS.config, letreiroTopo: { ...DADOS.config.letreiroTopo, visivel: true }, temas } });
    await ctx.route("**/*", (r) => {
      const u = new URL(r.request().url());
      if (u.origin !== BASE) return r.abort();
      if (u.pathname.startsWith("/temas/")) pedidos.push(u.pathname);
      if (u.pathname === "/dados.json") return r.fulfill({ body: dados, contentType: "application/json" });
      let f = path.join(RAIZ, decodeURIComponent(u.pathname));
      if (!fs.existsSync(f) || fs.statSync(f).isDirectory()) f = path.join(RAIZ, "index.html");
      return r.fulfill({ body: fs.readFileSync(f), contentType: TIPOS[path.extname(f)] || "text/plain" });
    });
    const p = await ctx.newPage(); p.setDefaultTimeout(15000); p.on("pageerror", (e) => erros.push(e.message));
    if (em) await p.clock.install({ time: new Date(em) }); // o relógio segue andando a partir daí
    try {
      await p.goto(BASE + "/" + busca); await p.locator("header button > img[src*='358']").waitFor();
      const alt = () => p.locator("header").first().evaluate((e) => e.offsetHeight), antes = await alt();
      const conta = () => p.evaluate((f) => ({ fitas: document.querySelectorAll(".cv-fitas svg,.cv-varal svg").length, mascara: document.querySelectorAll(".cv-mascara,.cv-chapeu").length, voo: document.querySelectorAll(".cv-voo").length, frase: document.body.innerText.toLowerCase().includes(f.toLowerCase()) }), FRASE);
      let r; for (let i = 0; i < 45; i++) { await p.waitForTimeout(100); r = await conta(); if (r.voo) break; }
      r = await conta();
      await depois?.({ p, r, pedidos, altura: (await alt()) - antes, conta });
      confere(!erros.length, `${nome}: sem erro na página ${erros[0] ?? ""}`);
      return { ...r, pedidos: pedidos.length };
    } catch (e) { confere(false, `${nome}: ${e.message.split("\n")[0]}`); } finally { await ctx.close(); }
  };
  const nada = (n) => ({ r, pedidos }) => confere(!pedidos.length && !r.fitas && !r.mascara && !r.voo && !r.frase, `${n}: nada do tema na loja`);
  const tudo = (n) => ({ r, pedidos }) => confere(pedidos.length === 1 && r.fitas === 1 && r.mascara === 1 && r.voo === 1 && r.frase, `${n}: enfeite e frase na loja ${JSON.stringify(r)}`);
  const SJ = { id: "saojoao", de: "2027-06-10", ate: "2027-06-29", frase: FRASE, efeitos: { foguete: true, chapeu: true, bandeirinhas: true, faiscas: true } };
  const PC = { viewport: { width: 1366, height: 768 } }, datas = tema({ modo: "datas" });
  const casos = [
    ["sem a configuração", { temas: undefined, depois: nada("sem a configuração") }],
    ["desligado", { temas: tema({}), depois: nada("desligado") }],
    ["tema desconhecido", { temas: { itens: [{ id: "../x", modo: "agora", frase: FRASE }] }, depois: nada("tema desconhecido") }],
    // dias contados em Pernambuco (UTC-3)
    ["véspera", { temas: datas, em: "2027-01-23T02:58:00Z", depois: nada("véspera, 23h58") }],
    ["primeiro dia", { temas: datas, em: "2027-01-23T03:01:00Z", depois: tudo("primeiro dia, 0h01") }],
    ["último dia", { temas: datas, em: "2027-02-10T02:50:00Z", depois: tudo("último dia, 23h50") }],
    ["dia seguinte", { temas: datas, em: "2027-02-10T03:01:00Z", depois: nada("dia seguinte, 0h01") }],
    ["ver na loja", { temas: tema({}), busca: "?tema=carnaval", depois: tudo("desligado, com o link Ver na loja") }],
    ["efeitos desligados", { temas: tema({ modo: "agora", frase: "", efeitos: { sombrinha: false, mascara: false, fitas: true, confete: false } }), depois: ({ r }) => confere(r.fitas === 1 && !r.mascara && !r.voo && !r.frase, "só as fitas ligadas: só elas aparecem") }],
    ["reduzir movimento", { temas: tema({ modo: "agora" }), extra: { reducedMotion: "reduce" }, depois: ({ r }) => confere(r.fitas === 1 && r.mascara === 1 && !r.voo, "reduzir movimento: só o que é parado") }],
    ["São João por data", { temas: { itens: [...tema({}).itens, { ...SJ, modo: "datas" }] }, em: "2027-06-24T12:00:00Z", depois: tudo("São João no dia, com o Carnaval desligado") }],
    ["São João, reduzir movimento", { temas: { itens: [{ ...SJ, modo: "agora" }] }, extra: { reducedMotion: "reduce" }, depois: ({ r }) => confere(r.fitas === 1 && r.mascara === 1 && !r.voo, "São João, reduzir movimento: só o que é parado") }],
    ...[["celular", devices["iPhone 13"], {}], ["pc", PC, {}], ["São João, celular", devices["iPhone 13"], SJ], ["São João, pc", PC, SJ]].map(([n, opt, x]) => [n, { temas: tema({ ...x, modo: "agora" }), opt, depois: async (t) => {
      const { p } = t; tudo(n)(t);
      confere(t.altura === 0, `${n}: o topo não muda de altura`);
      confere(await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth), `${n}: não aparece rolagem para o lado`);
      confere(await p.evaluate(() => [...document.querySelectorAll(".cv-fitas,.cv-varal,.cv-mascara,.cv-chapeu,.cv-voo")].every((e) => getComputedStyle(e).pointerEvents === "none")), `${n}: o enfeite não recebe toque`);
      await p.waitForFunction(() => !document.querySelector(".cv-voo"), null, { timeout: 9000 });
      await p.evaluate(() => { window.__bits = 0; new MutationObserver((l) => l.forEach((m) => m.addedNodes.forEach((x) => x.classList?.contains("cv-bit") && window.__bits++))).observe(document.body, { childList: true }); });
      await p.locator("button:visible").filter({ hasText: /^\s*comprar/i }).first().click();
      if (!(await p.waitForFunction(() => window.__bits > 0, null, { timeout: 4000 }).catch(() => 0))) { // produto com sabor: escolhe e compra
        await p.locator("button:visible").filter({ hasText: /^\s*(comprar|adicionar)/i }).last().click();
        await p.waitForFunction(() => window.__bits > 0, null, { timeout: 4000 }).catch(() => 0);
      }
      confere(await p.evaluate(() => window.__bits > 0), `${n}: confete ao pôr no carrinho`);
      await p.waitForFunction(() => !document.querySelector(".cv-bit"), null, { timeout: 5000 }); // some sozinho
      confere(!(await p.locator(".cv-voo").count()), `${n}: navegando pela loja, a sombrinha não passa de novo`);
      for (const x of [1, 2]) { await p.reload(); confere(await p.locator(".cv-voo").waitFor({ state: "attached", timeout: 9000 }).then(() => true, () => false), `${n}: atualizou (${x}ª vez), passa de novo`); }
    } }]),
  ];
  while (casos.length) await Promise.all(casos.splice(0, 4).map(([n, c]) => ver(n, c)));
  await b.close(); console.log(falhas ? `${falhas} falha(s)` : "temas: tudo certo"); process.exit(falhas ? 1 : 0);
})();
