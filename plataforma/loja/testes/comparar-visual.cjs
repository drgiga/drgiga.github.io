// Prova de "aparência igual" (regra 1 do CLAUDE.md): tira prints da loja com os arquivos atuais da raiz e com os
// recém-compilados (plataforma/loja/dist), e compara pixel a pixel. Uso (servidor na raiz, porta 8080):
//   node plataforma/loja/testes/comparar-visual.cjs [js|css|ambos] [rotas...]
// Sai com código 1 se alguma tela mudar. Prints em /tmp/comparar-visual/.
const { chromium } = require("playwright");
const fs = require("node:fs"), path = require("node:path");
const QUAL = process.argv[2] || "js";
const ROTAS = process.argv.slice(3).length ? process.argv.slice(3) : ["/", "/categoria/proteinas/", "/ofertas/", "/produto/whey-2w-concentrado-e-isolado-907g-zero-lactose-byopure-byo10/"];
const DIST = path.resolve(__dirname, "../dist"), OUT = "/tmp/comparar-visual";
fs.mkdirSync(OUT, { recursive: true });
(async () => {
  const b = await chromium.launch(); let muda = 0;
  for (const [vp, W, H, mob] of [["cel", 390, 844, true], ["tablet", 820, 1180, true], ["pc", 1366, 900, false]]) for (const r of ROTAS) {
    const shots = [];
    for (const modo of ["atual", "novo"]) {
      const ctx = await b.newContext({ viewport: { width: W, height: H }, isMobile: mob, hasTouch: mob, deviceScaleFactor: 1 });
      const p = await ctx.newPage();
      await p.route((u) => !/^(localhost|fonts\.(googleapis|gstatic)\.com)$/.test(u.hostname), (x) => x.abort());
      if (modo === "novo") {
        if (QUAL !== "css") await p.route(/\/app\.js/, (x) => x.fulfill({ body: fs.readFileSync(path.join(DIST, "app.js")), contentType: "application/javascript" }));
        if (QUAL !== "js") await p.route(/\/app\.css/, (x) => x.fulfill({ body: fs.readFileSync(path.join(DIST, "app.css")), contentType: "text/css" }));
      }
      await p.goto("http://localhost:8080" + r, { waitUntil: "networkidle" }); await p.waitForTimeout(1500);
      // rola a página inteira para carregar as fotos com loading="lazy" (nos dois modos) e volta ao topo
      await p.evaluate(async () => { for (let y = 0; y < document.documentElement.scrollHeight; y += 500) { scrollTo(0, y); await new Promise((ok) => setTimeout(ok, 60)); } scrollTo(0, 0); });
      await p.waitForLoadState("networkidle"); await p.waitForTimeout(1500);
      await p.addStyleTag({ content: "*,*::before,*::after{animation:none!important;transition:none!important}" });
      const f = `${OUT}/${vp}${r.replace(/\W+/g, "_")}${modo}.png`; await p.screenshot({ path: f, fullPage: true }); shots.push(fs.readFileSync(f));
      await ctx.close();
    }
    const igual = shots[0].equals(shots[1]); if (!igual) muda++;
    console.log(`${igual ? "IGUAL " : "MUDOU "} ${vp} ${r}`);
  }
  await b.close(); process.exit(muda ? 1 : 0);
})();
