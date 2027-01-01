// Avaliações na loja (27/12): sem resposta do painel a loja abre igual; com avaliação, aparece no cartão, no produto e na página
// inicial; o link do pedido avalia com foto reduzida. O painel é imitado. Uso: servidor na raiz (porta 8080), node avaliacoes.cjs
const { chromium, devices } = require("playwright");
const fs = require("fs"), path = require("path");
const BASE = process.env.BASE || "http://localhost:8080", RAIZ = path.resolve(__dirname, "../../..");
const dados = JSON.parse(fs.readFileSync(path.join(RAIZ, "dados.json"), "utf8")), pastas = fs.readdirSync(path.join(RAIZ, "produto"));
const slugDe = (p) => pastas.find((d) => d.endsWith("-" + String(p.sku).toLowerCase()));
const [A, Z] = dados.produtos.filter((p) => p.at !== false && !p.pc && p.img && p.mv && slugDe(p)), C = "abcdefghijklmnopqrstuvwx";
const um = (id, x = {}) => ({ id, p: A.id, sabor: "Chocolate", nota: 5, texto: "Gostei <b>muito</b>", nome: "Ana L.", em: "2026-12-20T12:00:00Z", resposta: "", fotos: [], ...x });
const RESUMO = { produto: true, cartoes: true, inicio: true, titulo: "Quem comprou, aprovou", notas: { [A.id]: [5, 4.6] }, destaques: [um(1), um(9, { p: 999999 })] };
let falhas = 0;
const confere = (ok, n, d = "") => { if (!ok) falhas++; console.log(ok ? "ok   " : "FALHA", n, ok ? "" : JSON.stringify(d)); };
(async () => {
  const b = await chromium.launch();
  const abrir = async (rota, o = {}) => {
    const ctx = await b.newContext({ ...devices["iPhone 13"], deviceScaleFactor: 1 }), s = { mandou: [], itens: [{ produtoId: A.id, nome: A.n, sabor: "Chocolate", feita: false }, { produtoId: Z.id, nome: Z.n, sabor: "", feita: false }], erros: [] };
    if (o.guardado) await ctx.addInitScript((c) => localStorage.setItem("drgiga-avaliar", JSON.stringify([{ c, em: Date.now() }])), C);
    await ctx.route((u) => !u.href.startsWith(BASE), (r) => {
      const u = new URL(r.request().url()), j = (x, status = 200) => r.fulfill({ status, contentType: "application/json", headers: { "Access-Control-Allow-Origin": "*" }, body: JSON.stringify(x) });
      if (!/workers\.dev$/.test(u.hostname)) return r.abort();
      if (o.fora) return r.abort();
      if (u.pathname === "/api/avaliacoes") return j(o.resumo ?? RESUMO);
      if (u.pathname === `/api/avaliacoes/${A.id}`) return j({ notas: [0, 0, 1, 0, 4], itens: [um(1), um(2, { nota: 3, texto: "Mais ou menos", resposta: "Obrigado!" }), um(3), um(4), um(5)] });
      if (u.pathname === `/api/avaliar/${C}`) {
        if (r.request().method() === "POST") { const x = JSON.parse(r.request().postData()); s.mandou.push(x); s.itens.find((i) => i.produtoId === x.produtoId).feita = true; return j({ ok: true, cupom: "VOLTA5" }); }
        return j({ numero: 1008, nome: "Ana", assina: "Ana L.", chegou: o.chegou !== false, hora: o.hora !== false, foto: true, dias: 7, itens: s.itens, cupom: "" });
      }
      if (u.pathname.startsWith("/api/avaliar/")) return j({ erro: "Link não encontrado." }, 404);
      return j({});
    });
    await ctx.route((u) => u.href.startsWith(BASE) && u.pathname === "/avaliar/", (r) => r.fulfill({ path: path.join(RAIZ, "index.html"), contentType: "text/html" }));
    const p = await ctx.newPage(); p.setDefaultTimeout(12000); p.on("pageerror", (e) => s.erros.push(e.message));
    await p.goto(BASE + rota); await p.locator("main").first().waitFor();
    return { p, s, fim: async () => { if (s.erros.length) confere(false, "erro de JavaScript em " + rota, s.erros); await ctx.close(); } };
  };
  const bloco = (p) => p.locator('section[aria-label="Avaliações de clientes"]'), casa = (p) => p.locator('section[aria-label="Quem comprou, aprovou"]');
  const grande = Buffer.from(await (await b.newPage()).evaluate(() => { const c = document.createElement("canvas"); c.width = 2400; c.height = 1800; const x = c.getContext("2d"), d = x.createImageData(2400, 1800); for (let i = 0; i < d.data.length; i++) d.data[i] = i % 4 === 3 ? 255 : (i * 7919) % 251; x.putImageData(d, 0, 0); return c.toDataURL("image/jpeg", 0.95).split(",")[1]; }), "base64");
  await Promise.all([
    (async () => { const { p, fim } = await abrir(`/produto/${slugDe(A)}/`, { fora: true }); await p.waitForTimeout(1500); confere(await p.locator("main h1").count() === 1 && await bloco(p).count() === 0, "painel fora do ar: produto abre, sem avaliação"); await fim(); })(),
    (async () => { const { p, fim } = await abrir("/", { resumo: {} }); await p.waitForTimeout(1500); confere(await casa(p).count() === 0 && await p.locator("main article").count() > 3, "painel antigo (resposta sem notas): página inicial igual"); await fim(); })(),
    (async () => { const { p, fim } = await abrir("/"); await casa(p).waitFor(); const t = await casa(p).innerText();
      confere(await casa(p).locator("button").count() === 1 && t.includes("Gostei <b>muito</b>"), "página inicial: só produto da vitrine, texto do cliente como texto", t);
      confere(await p.locator("main article").filter({ hasText: "(5)" }).count() > 0, "estrelas no cartão do produto"); await fim(); })(),
    (async () => { const { p, fim } = await abrir(`/produto/${slugDe(A)}/`); await bloco(p).locator("text=Compra confirmada").first().waitFor(); const t = await bloco(p).innerText();
      confere(t.includes("4,6") && t.includes("5 avaliações") && t.includes("Resposta da ") && t.includes("Obrigado!"), "produto: média, contagem, nota baixa e resposta", t);
      const n = () => bloco(p).locator("text=Compra confirmada").count(), antes = await n(); await p.getByRole("button", { name: "Ver as 5 avaliações" }).click(); confere(antes === 3 && await n() === 5, "ver todas"); await fim(); })(),
    (async () => { const { p, fim } = await abrir(`/produto/${slugDe(Z)}/`); await bloco(p).waitFor(); confere(/Ainda sem avaliações/.test(await bloco(p).innerText()) && await bloco(p).locator("form,button").count() === 0, "produto sem avaliação: sem formulário aberto a qualquer um"); await fim(); })(),
    (async () => { const { p, s, fim } = await abrir(`/avaliar/?c=${C}`); const envia = p.getByRole("button", { name: "Enviar avaliação" });
      await envia.click(); confere(/estrelas/.test(await p.getByRole("alert").innerText()) && !s.mandou.length, "sem nota não envia");
      await p.getByRole("radio", { name: /^4/ }).click(); await p.fill("#avaliar-texto", " Muito bom "); await p.setInputFiles("input[type=file]", [{ name: "f.jpg", mimeType: "image/jpeg", buffer: grande }]); await p.getByAltText("Foto 1").waitFor();
      await envia.click(); await p.getByText("2 de 2 produtos").waitFor(); const x = s.mandou[0];
      confere(x.produtoId === A.id && x.nota === 4 && x.comentario === "Muito bom" && x.fotos.length === 1 && /^data:image\/jpeg/.test(x.fotos[0]) && x.fotos[0].length < 400000, "envia nota, texto e foto reduzida", [x.nota, x.comentario, x.fotos?.[0]?.length]);
      await p.getByRole("button", { name: "Pular este produto" }).click(); await p.getByText("Obrigado, Ana!").waitFor(); confere(await p.getByText("VOLTA5").count() === 1, "agradece e mostra o cupom");
      await p.getByRole("button", { name: "Ir para a loja" }).click(); await p.waitForTimeout(400); confere(new URL(p.url()).pathname === "/" && !p.url().includes("c="), "o link pessoal não acompanha o cliente pela loja", p.url()); await fim(); })(),
    (async () => { const { p, fim } = await abrir("/avaliar/?c=naoexistenaoexiste123"); await p.getByText("Link não encontrado").waitFor(); confere(true, "link errado explica"); await fim(); })(),
    (async () => { const { p, fim } = await abrir(`/avaliar/?c=${C}`, { chegou: false }); await p.getByText("Ainda não chegou").waitFor(); confere(await p.locator("main form").count() === 0, "pedido a caminho: ainda não avalia"); await fim(); })(),
    (async () => { const { p, fim } = await abrir("/", { guardado: true }); const l = p.getByRole("link", { name: /^Avaliar/ }).first(); await l.click(); await p.getByText("Como foi sua compra?").waitFor(); confere(p.url().includes("/avaliar/?c=" + C), "convite na página inicial leva ao pedido", p.url()); await fim(); })(),
    (async () => { const { p, fim } = await abrir("/", { guardado: true, hora: false }); await p.waitForTimeout(1800); confere(await p.getByText("Como foi seu pedido?").count() === 0, "antes da espera do painel, sem convite"); await fim(); })(),
  ]);
  await b.close(); process.exit(falhas ? 1 : 0);
})().catch((e) => { console.log("FALHA parou no meio:", e.message); process.exit(1); });
