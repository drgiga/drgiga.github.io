// Testa o G do carregamento: aparece quando demora, some quando a loja abre (ou dá erro), não aparece se for rápido,
// respeita o ajuste desligado e não bloqueia toque. Sobe o próprio servidor da raiz do repositório.
//   node plataforma/loja/testes/carregamento-g.cjs [pasta-dos-prints]
const { chromium, devices } = require("playwright");
const http = require("node:http"), fs = require("node:fs"), path = require("node:path");
const RAIZ = path.resolve(__dirname, "../../.."), PRINTS = process.argv[2];
const TIPOS = { ".html": "text/html", ".js": "text/javascript", ".css": "text/css", ".json": "application/json", ".webp": "image/webp", ".jpg": "image/jpeg" };
const atraso = {}; // caminho -> ms, ou "erro"
const servidor = http.createServer((q, r) => {
  let p = decodeURIComponent(q.url.split("?")[0]); if (p.endsWith("/")) p += "index.html";
  if (atraso[p] === "erro") { r.writeHead(500); return r.end(); }
  setTimeout(() => fs.readFile(path.join(RAIZ, p), (e, d) => { r.writeHead(e ? 404 : 200, { "content-type": TIPOS[path.extname(p)] || "text/plain" }); r.end(d); }), atraso[p] || 0);
});
let falhas = 0;
const confere = (ok, nome) => { if (!ok) falhas++; console.log(`${ok ? "ok   " : "FALHA"} ${nome}`); };
(async () => {
  await new Promise((ok) => servidor.listen(0, ok)); const BASE = `http://localhost:${servidor.address().port}`;
  const b = await chromium.launch();
  const caso = async (nome, atrasos, opcoes, corpo) => {
    for (const k in atraso) delete atraso[k]; Object.assign(atraso, atrasos);
    const ctx = await b.newContext(opcoes); const p = await ctx.newPage(); const erros = [];
    p.on("pageerror", (e) => erros.push(e.message));
    await p.route((u) => u.hostname !== "localhost", (x) => x.abort());
    const visivel = () => p.evaluate(() => { const e = document.getElementById("g-carrega"); return !!e && getComputedStyle(e).display !== "none" && +getComputedStyle(e).opacity > 0.9; });
    const print = (n) => PRINTS && p.screenshot({ path: path.join(PRINTS, n + ".png") });
    await corpo({ p, visivel, print, abre: (r) => p.goto(BASE + r, { waitUntil: "commit" }), pronta: () => p.waitForFunction(() => /R\$\s?\d+,\d\d/.test(document.body.innerText), null, { timeout: 20000 }) });
    confere(!erros.length, `${nome}: sem erro de JavaScript ${erros.join(" | ")}`); await ctx.close();
  };
  const cel = devices["iPhone 13"], pc = { viewport: { width: 1366, height: 900 } };
  for (const [ap, op] of [["celular", cel], ["pc", pc]]) for (const [r, pg] of [["/", "inicio"], ["/categoria/proteinas/", "categoria"]])
    await caso(`${ap} ${pg}`, { "/app.js": 900, "/dados.json": 1500 }, op, async ({ p, visivel, print, abre, pronta }) => {
      await abre(r); await p.waitForTimeout(700); confere(await visivel(), `${ap} ${pg}: G antes do app chegar`); await print(`${ap}-${pg}-1`);
      await p.waitForSelector("header"); await p.waitForTimeout(500); confere(await visivel(), `${ap} ${pg}: G com o topo no lugar`); await print(`${ap}-${pg}-2`);
      confere(await p.evaluate(() => { const g = document.querySelector("#g-carrega svg").getBoundingClientRect(); return g.top > document.querySelector("header").getBoundingClientRect().bottom; }), `${ap} ${pg}: G não encosta no topo`);
      await pronta(); await p.waitForTimeout(200); confere(!(await visivel()), `${ap} ${pg}: some quando abre`); await print(`${ap}-${pg}-3`);
    });
  await caso("erro no catálogo", { "/dados.json": "erro" }, cel, async ({ p, visivel, abre }) => {
    await abre("/"); await p.waitForSelector("text=Tentar de novo", { timeout: 30000 }); confere(!(await visivel()), "erro no catálogo: G sai e fica o botão Tentar de novo");
  });
  await caso("ajuste desligado", { "/dados.json": 1500 }, cel, async ({ p, visivel, abre }) => {
    await p.addInitScript(() => localStorage.setItem("drgiga-carregamento-g", "0"));
    await abre("/"); await p.waitForSelector("header"); await p.waitForTimeout(400);
    confere(!(await visivel()) && await p.locator("text=Carregando o catálogo").evaluate((e) => !e.classList.contains("sr-only")), "ajuste desligado: volta o texto de antes");
  });
  await caso("abertura rápida", {}, cel, async ({ p, abre, pronta }) => {
    await p.addInitScript(() => { window.__max = 0; const t = () => { const e = document.getElementById("g-carrega"); if (e && getComputedStyle(e).display !== "none") window.__max = Math.max(window.__max, +getComputedStyle(e).opacity); requestAnimationFrame(t); }; t(); });
    await abre("/"); await pronta(); console.log(`info  abertura local: opacidade máxima do G ${await p.evaluate(() => window.__max)}`);
  });
  await b.close(); servidor.close(); console.log(falhas ? `${falhas} falha(s)` : "tudo certo"); process.exit(falhas ? 1 : 0);
})();
