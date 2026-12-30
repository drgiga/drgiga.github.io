// Faixa Publicar no celular (24/12, Fernando: mudou o letreiro no iPhone e o botão Publicar não apareceu; depois o texto antigo voltou).
// Causa: o editor só contava a mudança no "change", ao sair do campo. No Safari, se a tela é redesenhada com o campo aberto (o servidor
// respondeu nessa hora), esse aviso não vem. Aqui o "change" é bloqueado para imitar o Safari. Rode antes: ./montar-painel.sh
import { describe, it, expect, beforeAll, afterAll, afterEach } from "vitest";
import { createRequire } from "node:module";
import { readFileSync, existsSync } from "node:fs";
import { resolve } from "node:path";

const { chromium } = createRequire(import.meta.url)("playwright");
const PUB = resolve(__dirname, "../publico"), BASE = "https://drgiga-plataforma.teste";
const DADOS = JSON.parse(readFileSync(resolve(__dirname, "./amostra/dados.json"), "utf8"));
const pronto = existsSync(resolve(PUB, "painel/index.html"));
let rota: any, nav: any, ctx: any, versao = "", chegou = false, cair = false, vezes = 0, teste = "", config: any = DADOS.config, segurar = "", solta: () => void = () => {}, parceiros: any[] = [], p: any, erros: string[] = [], avisos: string[] = [], publicado: any = null, soltar: () => void = () => {};
const CAMPO = 'textarea[data-lj="cab.letreiro.msgs.0.t"]';
// Ao abrir, o painel se redesenha mais uma vez 150 ms depois do "resize" do navegador. Num computador rápido isso caía no meio do toque: o botão
// achado já tinha sido trocado, e o teste falhava sem defeito nenhum (24/12, 11 de 224 no GitHub). Aqui espera esse redesenho e o da troca de tela.
const abrirLetreiro = (q: any) => q.evaluate(async () => {
  await new Promise((ok) => setTimeout(ok, 200));
  if (location.hash !== "#vitrine") { const mudou = new Promise((ok) => addEventListener("hashchange", ok, { once: true })); (window as any).__painel.go("vitrine"); await mudou; }
  (document.querySelector('[data-ljsel="letreiro"]') as HTMLElement).click();
});
const tela = () => p.evaluate(() => ({ n: (window as any).__painel.S.pend.length, faixa: !document.querySelector("#pub")!.classList.contains("hide"), msg: (window as any).__painel.S.lj?.cab.letreiro.msgs[0].t }));

beforeAll(async () => {
  if (!pronto) return;
  const preso = new Promise<void>((ok) => { soltar = ok; });
  nav = await chromium.launch();
  ctx = await nav.newContext({ viewport: { width: 390, height: 664 }, isMobile: true, hasTouch: true });
  p = await ctx.newPage(); p.setDefaultTimeout(15_000); p.on("pageerror", (e: any) => erros.push(String(e))); p.on("dialog", (d: any) => { avisos.push(d.message()); d.accept(); });
  await p.addInitScript(() => addEventListener("change", (e) => { if ((window as any).__safari) e.stopImmediatePropagation(); }, true));
  rota = async (r: any) => {
    const u = new URL(r.request().url()), j = (x: any) => r.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify(x) });
    if (u.origin !== BASE) return r.abort();
    if (segurar && u.pathname === segurar) { segurar = ""; await new Promise<void>((ok) => { solta = ok; }); } // resposta presa até o teste soltar
    if (u.pathname === "/api/admin/parceiros") return j({ itens: parceiros });
    if (u.pathname === "/api/admin/config/publicar") { vezes++; if (cair) return r.abort(); publicado = r.request().postDataJSON(); return j({ publicado: true, muda: true }); }
    if (u.pathname === "/api/admin/integracoes") return j(teste ? { teste } : {});
    if (u.pathname === "/teste/agora.json") return j({ titulo: "Loja: faixa nova [teste]" });
    if (u.pathname === "/teste/") return r.fulfill({ contentType: "text/html", body: "teste" });
    if (u.pathname === "/api/admin/site/chegou") return j({ chegou });
    if (u.pathname === "/painel/versao.json") return j(versao ? { v: versao } : JSON.parse(readFileSync(resolve(PUB, "painel/versao.json"), "utf8")));
    if (u.pathname === "/api/admin/eu") return j({ nome: "Fernando", email: "dono@exemplo.com", papel: "dono" });
    if (u.pathname === "/api/admin/config") return j({ config, publicar: true });
    if (u.pathname === "/api/admin/produtos") return j({ itens: [], categorias: [] });
    if (u.pathname === "/api/admin/pedidos") return j({ itens: [], situacoes: {}, agora: new Date().toISOString() });
    if (u.pathname === "/api/admin/clientes") { await preso; return j({ itens: [] }); } // a lista de clientes demora, como na loja
    if (u.pathname.startsWith("/api/")) return j({ itens: [] });
    const f = resolve(PUB, "." + (u.pathname.endsWith("/") ? u.pathname + "index.html" : u.pathname));
    return existsSync(f) ? r.fulfill({ path: f }) : r.fulfill({ status: 404, body: "" });
  };
  await ctx.route("**/*", rota);
}, 60_000);
afterEach(() => soltar()); // se o primeiro teste falhar antes de soltar a lista de clientes, os outros não ficam presos nela
afterAll(async () => { await nav?.close(); });

describe.skipIf(!pronto)("faixa Publicar no celular", () => {
  it("mudar o letreiro mostra a faixa na hora, sobrevive ao redesenho da tela e publica", async () => {
    await p.goto(BASE + "/painel/"); await p.waitForFunction(() => (window as any).__painel?.S.letreiro?.msgs?.length > 0 && (window as any).__painel.S.temOl !== undefined);
    await abrirLetreiro(p);
    expect(await tela()).toMatchObject({ n: 0, faixa: false }); // sem mudança, sem faixa (Fernando, 24/12); o "Ver como fica na loja" continua
    expect(await p.locator(".ljver").isVisible()).toBe(true);
    await p.evaluate(() => { (window as any).__safari = true; });
    await p.locator(CAMPO).click(); await p.locator(CAMPO).fill("LETREIRO NOVO"); await p.keyboard.type(" DE TESTE");
    expect(await tela()).toEqual({ n: 1, faixa: true, msg: "LETREIRO NOVO DE TESTE" }); expect([await p.locator("#pubGo").isVisible(), await p.locator("#pubPrev").isVisible(), await p.locator(".ljver").isVisible()]).toEqual([true, true, false]); // uma mudança, não uma por letra
    soltar(); await p.waitForTimeout(600); // o servidor responde e a tela é redesenhada com o campo aberto
    expect(await p.locator(CAMPO).inputValue()).toBe("LETREIRO NOVO DE TESTE");
    expect(await tela()).toMatchObject({ n: 1, faixa: true });
    const f = await p.locator("#pubGo").boundingBox(), menu = await p.locator("nav.bot").boundingBox();
    expect(f.y + f.height).toBeLessThanOrEqual(menu.y + 1); // inteira, acima da barra de baixo
    await p.locator("#pubGo").click(); // antes de ir, mostra o que muda
    expect(publicado).toBe(null); expect(await p.innerText("#layer .rl-mud")).toContain("LETREIRO NOVO DE TESTE"); expect(await p.locator("#layer .rl-some").count()).toBe(0);
    await p.locator("[data-pubok]").click(); await p.waitForTimeout(500);
    expect(publicado.config.letreiroTopo.mensagens[0]).toBe("LETREIRO NOVO DE TESTE");
    expect(Object.keys(publicado.config)).toEqual(["letreiroTopo"]);
    expect(avisos).toEqual([]); // 24/12: dizia que "banners" não tinham ido, só porque o editor foi aberto
    expect(erros).toEqual([]);
  }, 60_000);

  it("fora desse caso, sair do campo não conta a mudança duas vezes, e Desfazer volta o texto", async () => {
    await p.evaluate(() => { (window as any).__safari = false; });
    if (!(await p.locator(CAMPO).count())) await p.locator('[data-ljsel="letreiro"]').first().evaluate((e: any) => e.click());
    const antes = (await tela()).msg ?? (await p.locator(CAMPO).inputValue());
    await p.locator(CAMPO).click(); await p.locator(CAMPO).fill("OUTRO TEXTO"); await p.locator(CAMPO).evaluate((e: any) => e.blur());
    expect(await tela()).toMatchObject({ n: 1, faixa: true, msg: "OUTRO TEXTO" });
    await p.locator('[data-act="ljUndo"]').evaluate((e: any) => e.click());
    expect((await tela()).msg).toBe(antes);
    expect(erros).toEqual([]);
  }, 60_000);

  const abrir = async (mexer: boolean) => {
    versao = "";
    const q = await ctx.newPage(), perguntas: string[] = []; let cargas = 0;
    q.on("dialog", (d: any) => { perguntas.push(d.message()); d.accept(); });
    q.on("load", () => cargas++);
    await q.goto(BASE + "/painel/"); await q.waitForFunction(() => (window as any).__painel?.S.temOl !== undefined);
    versao = "versao-nova"; if (mexer) await q.locator("h1, h2").first().click();
    await q.evaluate(() => document.dispatchEvent(new Event("visibilitychange"))); await q.waitForTimeout(900);
    return { q, perguntas, cargas: () => cargas, botao: () => q.locator("#rl-nova").count() };
  };
  it("versão nova: baixa sozinha com a tela intocada; depois de um toque, só mostra o botão", async () => {
    const a = await abrir(false); expect([a.cargas(), a.perguntas]).toEqual([2, []]); await a.q.close();
    const b = await abrir(true); expect([b.cargas(), await b.botao()]).toEqual([1, 1]); // nunca recarrega na mão de quem está usando
    await b.q.locator("#rl-nova").click(); await b.q.waitForTimeout(600);
    expect([b.cargas(), b.perguntas]).toEqual([2, []]); await b.q.close(); // nada a perder: não pergunta
    const c = await abrir(true); await c.q.evaluate(() => { const S = (window as any).__painel.S; S.ofertas = [...(S.ofertas || []), { n: "Oferta" }]; S.pend.push("Oferta criada"); }); // oferta não entra no rascunho: esta se perderia
    await c.q.locator("#rl-nova").click(); await c.q.waitForTimeout(600);
    expect(c.perguntas.length).toBe(1); expect(c.perguntas[0]).toContain("não publicada"); await c.q.close();
  }, 60_000);

  const nova = async () => { versao = ""; const c = await nav.newContext({ viewport: { width: 390, height: 664 }, isMobile: true, hasTouch: true }); await c.route("**/*", rota); const q = await c.newPage(), avisos: string[] = []; q.setDefaultTimeout(15_000); q.on("pageerror", (e: any) => erros.push(String(e))); q.on("dialog", (d: any) => { avisos.push(d.message()); d.accept(); }); return { q, avisos }; };
  const entrar = async (q: any) => { await q.goto(BASE + "/painel/"); await q.waitForFunction(() => (window as any).__painel?.S.temOl !== undefined && document.querySelector("#rl-faixa")); };
  const msg0 = (q: any) => q.evaluate(() => { const m = (window as any).__painel.S.letreiro.msgs[0]; return m.t ?? m; });

  it("recarregar não perde a mudança; se a loja mudou nesse meio tempo, vale a loja; descartar apaga o rascunho", async () => {
    const { q, avisos } = await nova(); await entrar(q); await abrirLetreiro(q);
    await q.locator(CAMPO).fill("GUARDADO NO APARELHO"); await q.evaluate(() => { const S = (window as any).__painel.S; S.pix = 7; S.pend.push("Pix"); (window as any).__painel.render(); });
    await Promise.all([q.waitForEvent("load"), q.locator("#rl-atualizar").click()]); await entrar(q); expect(avisos).toEqual([]); // nada a perder: não pergunta
    expect([await msg0(q), await q.evaluate(() => (window as any).__painel.S.pix), await q.locator("#pubGo").isDisabled()]).toEqual(["GUARDADO NO APARELHO", 7, false]);
    publicado = null; await q.locator("#pubGo").click(); await q.locator("[data-pubok]").click(); await expect.poll(() => publicado).not.toBe(null);
    expect(Object.keys(publicado.config).sort()).toEqual(["letreiroTopo", "pagamento"]);
    await entrar(q); expect(await q.evaluate(() => (window as any).__painel.S.pend.length)).toBe(0); // publicado não volta como pendente
    // outra pessoa publicou o letreiro depois do rascunho
    await abrirLetreiro(q); await q.locator(CAMPO).fill("RASCUNHO VELHO"); await q.waitForTimeout(500);
    config = { ...DADOS.config, letreiroTopo: { ...DADOS.config.letreiroTopo, mensagens: ["PUBLICADO POR OUTRO"] } };
    await entrar(q); expect(await msg0(q)).toBe("PUBLICADO POR OUTRO"); expect(avisos.join()).toContain("letreiro"); config = DADOS.config;
    await entrar(q); await abrirLetreiro(q); await q.locator(CAMPO).fill("VOU DESCARTAR"); await q.waitForTimeout(500);
    await q.locator("#pubGo").click(); await q.locator("[data-pubdesc]").click(); await q.locator("[data-pubdescok]").click(); await q.waitForTimeout(500);
    await entrar(q); expect(await msg0(q)).toBe(DADOS.config.letreiroTopo.mensagens[0]); expect(erros).toEqual([]); await q.context().close();
  }, 90_000);

  it("Descartar fica à vista na faixa, cabe no celular, pergunta antes e volta ao que está na loja", async () => {
    const { q } = await nova(); await entrar(q); await abrirLetreiro(q); const site = await msg0(q), dis = q.locator("#pubDis"), pend = () => q.evaluate(() => (window as any).__painel.S.pend.length);
    await q.locator(CAMPO).fill("NÃO QUERO MAIS"); expect(await dis.isVisible()).toBe(true);
    for (const width of [390, 360, 320]) { // nada sai da faixa, nem fica um por cima do outro
      await q.setViewportSize({ width, height: 664 }); await q.waitForTimeout(250);
      const [f, ...x] = await q.evaluate(() => ["#pub>div", "#pubTxt>span", "#pubDis", "#pubPrev", "#pubGo"].map((s) => { const r = document.querySelector(s)!.getBoundingClientRect(); return [r.left, r.right, r.height]; }));
      expect(x[0][0]).toBeGreaterThanOrEqual(f[0]); expect(x[3][1]).toBeLessThanOrEqual(f[1]); for (let i = 1; i < 4; i++) expect(x[i][0]).toBeGreaterThanOrEqual(x[i - 1][1]); expect(f[2]).toBeLessThan(80);
    }
    await q.setViewportSize({ width: 390, height: 664 }); await q.waitForTimeout(250);
    await dis.click(); expect(await q.innerText("#layer")).toContain("A loja continua como está"); expect(await q.locator("#layer li").count()).toBeGreaterThan(0);
    await q.locator("#layer .sfoot [data-close], #layer button:text('Continuar editando')").first().click(); expect([await msg0(q), await pend()]).toEqual(["NÃO QUERO MAIS", 1]);
    await dis.click(); await q.locator("[data-pubdescok]").click(); await expect.poll(pend).toBe(0);
    await expect.poll(() => q.locator("#pub").isVisible()).toBe(false); expect(await msg0(q)).toBe(site); await entrar(q); expect(await msg0(q)).toBe(site); await q.context().close();
  }, 60_000);

  it("esconder o letreiro avisa em destaque; depois de publicar, acompanha até chegar à loja, mesmo recarregando", async () => {
    const { q, avisos } = await nova(); chegou = false; await entrar(q); await abrirLetreiro(q);
    await q.locator('.ljin [data-ljeye]').first().evaluate((e: any) => e.click()); await q.locator("#pubGo").click();
    expect(await q.innerText("#layer .rl-some")).toContain("O letreiro do topo"); expect(await q.innerText("[data-pubok]")).toBe("Publicar mesmo assim");
    cair = true; await q.locator("[data-pubok]").click(); await expect.poll(() => avisos.join()).toContain("não sei se publicou"); cair = false; // internet caiu no meio: nada se perde
    expect(await q.evaluate(() => (window as any).__painel.S.pend.length)).toBe(1); await q.locator("#pubGo").click(); vezes = 0;
    await q.evaluate(() => { const b = document.querySelector("[data-pubok]") as any; b.click(); b.click(); }); await expect.poll(() => q.textContent("#pubTxt")).toContain("Enviando para a loja");
    await entrar(q); await q.evaluate(() => (window as any).__painel.go("vitrine")); expect(await q.textContent("#pubTxt")).toContain("Enviando para a loja");
    chegou = true; await q.evaluate(() => document.dispatchEvent(new Event("visibilitychange"))); await expect.poll(() => q.textContent("#pubTxt")).toContain("Já está no ar"); expect(await q.locator("#pubGo").isVisible()).toBe(false); // nada para publicar: só o aviso
    await q.evaluate(() => { const e = JSON.parse(localStorage.getItem("rl-envio-loja")!); e.chegou -= 61_000; localStorage.setItem("rl-envio-loja", JSON.stringify(e)); }); await entrar(q); await q.evaluate(() => (window as any).__painel.go("vitrine"));
    await expect.poll(() => q.locator("#pub").isVisible()).toBe(false); // um minuto depois, a faixa some
    expect(vezes).toBe(1); // dois toques seguidos publicam uma vez só
    await q.context().close();
  }, 60_000);

  it("menu Mais: atalho da loja de teste diz o que está em teste; sem endereço (não é o dono), não aparece", async () => {
    const { q } = await nova(); teste = BASE; await entrar(q); await q.locator("#rl-mais").click();
    await expect.poll(() => q.innerText("#rl-lojateste")).toBe("Abrir loja de teste\nEm teste agora: Loja: faixa nova");
    const [aba] = await Promise.all([q.context().waitForEvent("page"), q.locator("#rl-lojateste").click()]); expect(aba.url()).toBe(BASE + "/teste/"); await aba.close();
    teste = ""; await entrar(q); await q.waitForTimeout(300); expect(await q.locator("#rl-lojateste").count()).toBe(0); await q.context().close();
  }, 60_000);

  it("rascunho com defeito não trava o painel; imagem grande demais não deixa voltar um rascunho velho", async () => {
    const { q, avisos } = await nova(), pix = () => q.evaluate(() => (window as any).__painel.S.pix), pend = () => q.evaluate(() => (window as any).__painel.S.pend.length);
    const mudar = (v: number, img = 0) => q.evaluate(([v, img]: any) => { const P = (window as any).__painel; P.S.pix = v; if (img) P.S.lj.home.find((x: any) => x.tipo === "banners").cfg.itens[0].img = "data:image/png;base64," + "A".repeat(img); P.S.pend.push("Pix"); P.render(); dispatchEvent(new Event("pagehide")); }, [v, img]);
    const guardado = () => q.evaluate(() => JSON.parse(localStorage.getItem("rl-rascunho-loja") || "null"));
    await entrar(q); await abrirLetreiro(q); const site = await pix(); await mudar(9); expect((await guardado()).est.pix).toBe(9);
    // sem uma parte: apaga, avisa uma vez e fica igual à loja, sem nada aplicado pela metade
    await q.addInitScript(() => { if (sessionStorage.getItem("estragar")) { sessionStorage.removeItem("estragar"); const r = JSON.parse(localStorage.getItem("rl-rascunho-loja")!); delete r.est; localStorage.setItem("rl-rascunho-loja", JSON.stringify(r)); } });
    await q.evaluate(() => sessionStorage.setItem("estragar", "1")); await entrar(q);
    expect([await pix(), await pend(), await guardado(), avisos.length]).toEqual([site, 0, null, 1]); expect(avisos[0]).toContain("Não consegui recuperar");
    await entrar(q); expect(avisos.length).toBe(1);
    // 9 guardado, depois 0 com uma imagem que não cabe: volta o 0, sem a imagem, e diz isso
    await abrirLetreiro(q); await mudar(9); await mudar(0, 6_000_000); expect(await guardado()).toMatchObject({ semImagem: true, est: { pix: 0 } });
    await entrar(q); expect([await pix(), avisos.length]).toEqual([0, 2]); expect(avisos[1]).toContain("escolha as imagens de novo");
    // nem sem a imagem coube: apaga o velho
    await q.evaluate(() => { Storage.prototype.setItem = () => { throw new Error("cheio"); }; }); await mudar(4); expect(await guardado()).toBe(null);
    expect(erros).toEqual([]); await q.context().close();
  }, 90_000);

  // 28/12: o toque já era recusado enquanto publica, mas o campo de texto aceitava. O que se digitava sumia quando a loja era relida.
  const TIT = '[data-jutit="treino"]';
  const digitar = async (q: any) => { const c = await q.locator(TIT).boundingBox(); await q.mouse.click(c.x + 20, c.y + 10); await q.keyboard.type("Digitado"); await q.keyboard.press("Tab"); };
  const junto = (q: any) => q.evaluate(() => { const S = (window as any).__painel.S; return { pend: S.pend.length, tit: S.junto.titulos.treino, campo: (document.querySelector('[data-jutit="treino"]') as any).value }; });
  const abrirTitulos = (q: any) => q.evaluate(async () => { await new Promise((ok) => setTimeout(ok, 200)); const P = (window as any).__painel; P.S._juAba = "tit"; P.go("mais", "junto"); P.render(); });
  for (const [quando, onde] of [["o envio", "/api/admin/config/publicar"], ["a releitura da loja", "/api/admin/config"]])
    it(`publicando, durante ${quando}: nenhum campo aceita mudança que depois sumiria; ao terminar, aceita e fica`, async () => {
      const { q } = await nova(); await entrar(q); await abrirTitulos(q);
      await q.evaluate(() => { const P = (window as any).__painel; P.S.pix = 7; P.S.pend.push("Pix"); P.render(); });
      segurar = onde; solta = () => {}; const preso = q.waitForRequest((r: any) => new URL(r.url()).pathname === onde);
      await q.locator("#pubGo").click(); await q.locator("[data-pubok]").click(); await preso; await q.waitForTimeout(100);
      await digitar(q); expect(await q.locator("body").innerText()).toContain("Aguarde: publicando no site"); // diz por que não aceitou
      expect(await junto(q)).toMatchObject({ tit: "", campo: "" });
      solta(); await expect.poll(() => q.evaluate(() => (document.getElementById("main") as any).inert)).toBe(false);
      expect(await junto(q)).toEqual({ pend: 0, tit: "", campo: "" });
      await digitar(q); expect(await junto(q)).toEqual({ pend: 1, tit: "Digitado", campo: "Digitado" });
      expect(erros).toEqual([]); await q.context().close();
    }, 60_000);

  it("o que estava sendo digitado ao tocar em Publicar entra na publicação (no iPhone o cursor não sai do campo)", async () => {
    const { q } = await nova(); await entrar(q); await abrirTitulos(q);
    await q.evaluate(() => { const P = (window as any).__painel; P.S.pix = 7; P.S.pend.push("Pix"); P.render(); });
    await q.locator(TIT).click(); await q.keyboard.type("No meio"); expect((await junto(q)).tit).toBe("");
    publicado = null; await q.evaluate(() => document.getElementById("pubGo")!.click()); expect(await q.innerText("#layer .rl-mud >> nth=-1")).toContain("No meio"); await q.locator("[data-pubok]").click(); // click() não tira o foco, como no Safari
    await expect.poll(() => publicado?.config.compreJunto?.titulos.treino).toBe("No meio");
    expect(erros).toEqual([]); await q.context().close();
  }, 60_000);

  it("ligar ou desligar o cupom de um parceiro também relê a loja: até terminar, nenhum campo aceita mudança", async () => {
    const cupom = DADOS.config.cupons[0].codigo; parceiros = [{ id: 1, nome: "Ana Teste", tipo: "influ", cupom, pct: 5, saldo: 0, vendas: [], usos: [] }];
    const { q } = await nova(); await entrar(q); await q.evaluate(() => (window as any).__painel.go("parceiros", "")); await q.locator('[data-rpver="1"]').first().waitFor();
    await abrirTitulos(q); segurar = "/api/admin/config"; solta = () => {}; const preso = q.waitForRequest((r: any) => new URL(r.url()).pathname === "/api/admin/config");
    await q.evaluate(() => { const b = document.createElement("button"); b.dataset.rplig = "1/1"; document.body.append(b); b.click(); b.remove(); }); await preso; await q.waitForTimeout(100);
    await digitar(q); expect(await junto(q)).toEqual({ pend: 0, tit: "", campo: "" });
    solta(); await expect.poll(() => q.evaluate(() => (document.getElementById("main") as any).inert)).toBe(false);
    parceiros = []; expect(erros).toEqual([]); await q.context().close();
  }, 60_000);
});
