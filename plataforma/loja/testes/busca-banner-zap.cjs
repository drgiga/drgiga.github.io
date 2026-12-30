// 28/12: busca por necessidade, preço no Pix na lista da busca, letreiro sem saudação vencida, banner do topo leve e botão do WhatsApp
// que não para em cima de COMPRAR.  Uso: node busca-banner-zap.cjs <pasta do site>. Nada sai daqui: tudo fora da loja é interceptado.
const { chromium, devices } = require("playwright");
const http = require("http"), fs = require("fs"), path = require("path");
const RAIZ = path.resolve(process.argv[2] || "."), FOTOS = process.env.FOTOS;
const TIPO = { ".html": "text/html; charset=utf-8", ".js": "text/javascript", ".css": "text/css", ".json": "application/json", ".webp": "image/webp", ".jpg": "image/jpeg", ".png": "image/png" };
let ruim = 0;
const confere = (ok, nome) => { console.log(ok ? "ok   " : "FALHA", nome); if (!ok) ruim++; };
(async () => {
  const srv = http.createServer((q, r) => {
    let f = path.join(RAIZ, decodeURIComponent(new URL(q.url, "http://x").pathname)); if (f.endsWith(path.sep)) f += "index.html";
    if (!f.startsWith(RAIZ) || !fs.existsSync(f)) { r.writeHead(404); return r.end(); }
    r.writeHead(200, { "content-type": TIPO[path.extname(f)] || "application/octet-stream" }); fs.createReadStream(f).pipe(r);
  }).listen(0); const URL0 = `http://localhost:${srv.address().port}/`;
  const DADOS = JSON.parse(fs.readFileSync(path.join(RAIZ, "dados.json"), "utf8"));
  const b = await chromium.launch(process.env.CANAL ? { channel: process.env.CANAL } : {});
  const abre = async ({ opt = devices["iPhone 13"], em, msgs, mexe, seguraBanner } = {}) => {
    const d = JSON.parse(JSON.stringify(DADOS));
    if (msgs) d.config.letreiroTopo = { ...d.config.letreiroTopo, visivel: true, mensagens: msgs };
    mexe?.(d);
    const c = await b.newContext(opt), p = await c.newPage(), pedidos = []; let solta;
    if (em) await p.clock.setFixedTime(new Date(em));
    const espera = new Promise((s) => (solta = s));
    await p.route("**/*", async (r) => {
      const u = new URL(r.request().url());
      if (u.origin + "/" !== URL0) return r.abort();
      pedidos.push(u.pathname.slice(1));
      if (u.pathname === "/dados.json") return r.fulfill({ json: d });
      if (seguraBanner && u.pathname.slice(1) === seguraBanner) await espera;
      return r.continue();
    });
    await p.goto(URL0, { waitUntil: "domcontentloaded" }); await p.locator("[data-comprar]").first().waitFor({ state: "attached" });
    return { p, c, d, pedidos, solta };
  };
  const cel = [devices["iPhone 13"], "celular"], pc = [{ viewport: { width: 1366, height: 800 } }, "computador"];

  // 1) busca e preço
  const partes = [], logo = DADOS.config.loja;
  partes.push(async () => { const { p, c, d } = await abre(); const campo = p.locator('input[aria-label="Buscar produto"]:visible').first(), lista = p.getByRole("listbox", { name: "Sugestões de busca" });
    await campo.click();
    for (const [q, espera] of [["insônia", /magn[eé]sio|5-htp|melatonina/i], ["dor nas juntas", /col[aá]geno tipo ii|curcuma/i]]) {
      await campo.fill(q); const op = lista.getByRole("option"); await op.first().waitFor({ timeout: 4000 }).catch(() => {});
      confere(espera.test((await op.first().innerText().catch(() => "")) || ""), `busca "${q}" mostra produtos`);
      if (FOTOS) await p.screenshot({ path: `${FOTOS}/busca-${q.split(" ").pop()}.png` });
    }
    // doença, gravidez e dor que não é de junta ou músculo: nunca mostram produto
    for (const q of ["pressão alta e cansaço", "grávida cansada", "diabetes dieta", "dor de barriga", "ansiedade e insônia", "tensão alta", "insônia e depressão", "criança cansada", "dor no estômago", "remédio para o coração e cansaço"]) {
      await campo.fill(q); await p.waitForTimeout(250);
      confere(!(await lista.getByRole("option").count()), `busca "${q}" não mostra produto`);
    }
    await campo.fill("creatina"); const op = lista.getByRole("option").first(); await op.waitFor();
    const txt = (await op.innerText()).replace(/\u00a0/g, " "), nome = (await op.getAttribute("aria-label")).replace("Abrir ", "");
    const cents = Number(txt.match(/R\$ ([\d.]+,\d\d)/)[1].replace(/\D/g, ""));
    const x = d.produtos.find((y) => y.n === nome), cheio = x.pp ?? x.pr;
    confere(/no Pix/.test(txt) && cents < cheio, `lista da busca mostra o preço no Pix (${cents} de ${cheio})`);
    await op.click(); await p.waitForTimeout(600);
    confere((await p.locator("body").innerText()).replace(/\D/g, "").includes(String(cents)), "o mesmo preço está na página do produto");
    await c.close(); });
  partes.push(async () => { const { p, c } = await abre({ mexe: (d) => { d.config.pagamento.condicoes.descontoPixPercentual = 0; } });
    const campo = p.locator('input[aria-label="Buscar produto"]:visible').first(); await campo.click(); await campo.fill("creatina");
    const op = p.getByRole("option").first(); await op.waitFor(); confere(!/no Pix/.test(await op.innerText()), "sem desconto no Pix: preço sem o aviso"); await c.close(); });

  partes.push(async () => { const { p, c } = await abre({ mexe: (d) => { d.config.busca = { necessidades: false }; } });
    const campo = p.locator('input[aria-label="Buscar produto"]:visible').first(); await campo.click(); await campo.fill("insônia"); await p.getByText("Nada com esse nome").waitFor({ timeout: 4000 }).catch(() => {});
    confere(!(await p.getByRole("option").count()), "busca por necessidade desligada no painel: não mostra nada"); await c.close(); });

  // 2) letreiro
  const M = ["CONFIRA OS SABORES", "FELIZ NATAL! BOAS FESTAS"];
  for (const [em, tem] of [["2026-12-20T15:00:00Z", true], ["2026-12-28T15:00:00Z", false]]) partes.push(async () => {
    const { p, c } = await abre({ em, msgs: M }); const t = await p.locator("body").innerText();
    confere(t.includes("CONFIRA OS SABORES") && t.includes("FELIZ NATAL") === tem, `${em.slice(0, 10)}: Feliz Natal ${tem ? "aparece" : "não aparece"}`); await c.close(); });

  // 3) banner: o primeiro sai antes, sozinho; os outros depois dele
  for (const [opt, nome] of [cel, pc]) partes.push(async () => {
    const vis = DADOS.config.bannersCampanha.banners.filter((x) => x.visible && x.title.trim()), k = nome === "celular" ? "arteMobile" : "arteDesktop";
    const html = fs.readFileSync(path.join(RAIZ, "index.html"), "utf8"), leve = (u) => html.match(new RegExp(`'${u.replace(/[.]/g, "\\.")}':'([^']+)'`))?.[1] ?? u;
    if (vis.length < 2) return;
    const um = leve(vis[0][k]), dois = leve(vis[1][k]);
    const { p, c, pedidos, solta } = await abre({ opt, seguraBanner: um });
    await p.waitForTimeout(800);
    confere(pedidos.includes(um) && !pedidos.includes(dois), `${nome}: só o primeiro banner baixa no começo`);
    confere(pedidos.indexOf(um) < pedidos.findIndex((x) => /^(c|v|g)\//.test(x) && ![um, logo.icone, logo.logo, logo.logoAlternativa].includes(x)), `${nome}: a imagem do banner é pedida antes das fotos (${pedidos.slice(0, 7).join(" ")})`);
    confere(pedidos.filter((x) => x === "dados.json").length === 1, `${nome}: catálogo pedido uma vez só`);
    confere(fs.statSync(path.join(RAIZ, um)).size < 220 * 1024, `${nome}: banner com ${Math.round(fs.statSync(path.join(RAIZ, um)).size / 1024)} KB`);
    solta(); await p.waitForTimeout(1200);
    confere(pedidos.includes(dois), `${nome}: os outros baixam depois`);
    await c.close(); });

  // 4) botão do WhatsApp x COMPRAR
  for (const [opt, nome] of [cel, pc]) partes.push(async () => {
    const { p, c } = await abre({ opt, mexe: (d) => { d.config.botaoWhatsapp = { visivel: true }; } }); await p.waitForTimeout(500);
    let cobre = 0, sumiu = 0, n = 0; const alt = await p.evaluate(() => document.documentElement.scrollHeight);
    for (let y = 0; y < Math.min(alt, 9000); y += 137) {
      await p.evaluate((v) => window.scrollTo({ top: v, behavior: "instant" }), y); await p.waitForTimeout(480); n++;
      const r = await p.evaluate(() => { const z = document.querySelector('a[aria-label^="Tirar dúvida"]'); if (!z) return null; const r = z.getBoundingClientRect(), vis = getComputedStyle(z).visibility === "visible";
        const em = [...document.querySelectorAll("[data-comprar]")].some((e) => { const c = e.getBoundingClientRect(), q = { left: c.left, right: c.right, top: c.top, bottom: c.bottom }; // só a parte que aparece: o carrossel corta o resto
          for (let a = e.parentElement; a && a !== document.body; a = a.parentElement) if (getComputedStyle(a).overflowX !== "visible") { const k = a.getBoundingClientRect(); q.left = Math.max(q.left, k.left); q.right = Math.min(q.right, k.right); }
          return q.right > q.left && q.left < r.right && q.right > r.left && q.top < r.bottom && q.bottom > r.top; }); return { vis, em }; });
      if (!r) continue; if (r.vis && r.em) cobre++; if (!r.vis) sumiu++;
      if (FOTOS && r.em && !globalThis["f" + nome]) { globalThis["f" + nome] = 1; await p.screenshot({ path: `${FOTOS}/zap-${nome}.png` }); }
    }
    confere(cobre === 0, `${nome}: nunca visível em cima de COMPRAR (${n} posições, escondido em ${sumiu})`);
    confere(sumiu < n * 0.6, `${nome}: continua à mostra na maior parte da página`);
    await c.close(); });
  // 5) botão desligado (28/12, o padrão): não aparece na vitrine; o "Falar com a loja" do produto continua.
  for (const [visivel, nome] of [[undefined, "sem a chave"], [true, "ligado"], [false, "desligado"]]) partes.push(async () => {
    const { p, c } = await abre({ mexe: (d) => { if (visivel === undefined) delete d.config.botaoWhatsapp; else d.config.botaoWhatsapp = { visivel }; } }); await p.waitForTimeout(600);
    confere((await p.locator('a[aria-label^="Tirar dúvida"]').count()) === (visivel ? 1 : 0), `botão do WhatsApp ${nome}: ${visivel ? "aparece" : "não aparece"}`);
    if (FOTOS) await p.screenshot({ path: `${FOTOS}/botao-${nome.split(" ")[0]}.png` });
    if (!visivel) {
      const campo = p.locator('input[aria-label="Buscar produto"]:visible').first(); await campo.click(); await campo.fill("creatina"); await p.getByRole("option").first().click(); await p.waitForTimeout(600);
      confere((await p.locator('a[href*="wa.me"]').count()) > 0, "desligado: o WhatsApp da página do produto continua");
    }
    await c.close(); });
  while (partes.length) await Promise.all(partes.splice(0, 3).map((f) => f())); // três telas por vez
  await b.close(); srv.close(); console.log(ruim ? `${ruim} falha(s)` : "tudo certo"); process.exit(ruim ? 1 : 0);
})();
