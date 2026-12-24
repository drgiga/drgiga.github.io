// Varredura de páginas da loja no navegador (auditoria 21/12): abre início, listas, todas as categorias e uma amostra
// de produtos; acusa erro de JavaScript, imagem quebrada, botão sem nome acessível, imagem sem alt e link interno quebrado.
// Uso: servidor na raiz (python3 -m http.server 8080) e `node plataforma/loja/testes/varredura-paginas.cjs [cel|pc] [N produtos]`
const { chromium, devices } = require("playwright");
const fs = require("node:fs"), path = require("node:path");
const BASE = process.env.BASE || "http://localhost:8080";
const MODO = process.argv[2] || "pc", N = Number(process.argv[3] || 40);
const RAIZ = path.resolve(__dirname, "../../..");
const cats = fs.readdirSync(path.join(RAIZ, "categoria"));
const prods = fs.readdirSync(path.join(RAIZ, "produto"));
const amostra = prods.filter((_, i) => i % Math.max(1, Math.floor(prods.length / N)) === 0).slice(0, N);
const rotas = ["/", "/ofertas/", "/mais-vendidos/", "/favoritos/", ...cats.map((c) => `/categoria/${c}/`), ...amostra.map((p) => `/produto/${p}/`)];
(async () => {
  const b = await chromium.launch();
  const ctx = await b.newContext({ ...(MODO === "cel" ? devices["iPhone 13"] : { viewport: { width: 1366, height: 800 } }), deviceScaleFactor: 1 });
  await ctx.route((u) => !/^(localhost|127\.0\.0\.1|fonts\.(googleapis|gstatic)\.com)$/.test(u.hostname), (r) => r.abort());
  const p = await ctx.newPage();
  const achados = {}; const add = (k, v) => ((achados[k] ??= new Set()).add(v));
  p.on("pageerror", (e) => add("erro JS", `${p.url()} ${e.message.slice(0, 120)}`));
  p.on("response", (r) => { if (r.status() >= 400 && new URL(r.url()).hostname === "localhost") add("arquivo 404", r.url().replace(BASE, "")); });
  const links = new Set();
  for (const r of rotas) {
    await p.goto(BASE + r, { waitUntil: "networkidle" }).catch((e) => add("não abriu", r + " " + e.message.slice(0, 60)));
    await p.evaluate(async () => { for (let y = 0; y < document.body.scrollHeight; y += 700) { scrollTo(0, y); await new Promise((s) => setTimeout(s, 60)); } scrollTo(0, 0); });
    await p.waitForTimeout(500);
    const info = await p.evaluate(() => ({
      quebradas: [...document.images].filter((i) => i.complete && i.naturalWidth === 0 && i.getAttribute("src") && !i.getAttribute("src").startsWith("data:")).map((i) => i.getAttribute("src")),
      semAlt: [...document.images].filter((i) => !i.hasAttribute("alt")).length,
      botoesSemNome: [...document.querySelectorAll("button,[role=button],a[href]")].filter((e) => e.offsetParent && !(e.getAttribute("aria-label") || e.textContent.trim() || e.getAttribute("title") || e.querySelector("img[alt]:not([alt=''])"))).map((e) => e.outerHTML.slice(0, 90)),
      h1: document.querySelectorAll("h1").length,
      title: document.title,
      links: [...document.querySelectorAll("a[href]")].map((a) => a.getAttribute("href")).filter((h) => h.startsWith("/") && !h.startsWith("//")),
      vazio: !document.querySelector("main")?.innerText.trim(),
    }));
    info.quebradas.forEach((s) => add("imagem quebrada", `${r} ${s}`));
    if (info.semAlt) add("imagem sem alt", `${r} (${info.semAlt})`);
    info.botoesSemNome.slice(0, 3).forEach((s) => add("botão/link sem nome acessível", `${r} ${s}`));
    if (info.h1 !== 1) add("página sem exatamente 1 h1", `${r} (${info.h1})`);
    if (info.vazio) add("página vazia", r);
    info.links.forEach((l) => links.add(l.split("#")[0].split("?")[0]));
  }
  for (const l of links) {
    const f = path.join(RAIZ, decodeURIComponent(l), l.endsWith("/") ? "index.html" : "");
    if (!fs.existsSync(f)) add("link interno sem página", l);
  }
  await b.close();
  console.log(`${MODO}: ${rotas.length} páginas abertas, ${links.size} links internos conferidos`);
  for (const [k, v] of Object.entries(achados)) { console.log(`\n${k} (${v.size}):`); [...v].slice(0, 12).forEach((x) => console.log("  " + x)); }
  process.exit(Object.keys(achados).some((k) => ["erro JS", "arquivo 404", "imagem quebrada", "não abriu", "página vazia", "link interno sem página"].includes(k)) ? 1 : 0);
})();
