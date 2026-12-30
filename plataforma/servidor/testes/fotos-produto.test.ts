// Fotos do produto pelo painel (27/12, Fernando: "mudar a posição, mudar a foto de capa... segurar, arrastar"). Rode antes: ./montar-painel.sh
import { describe, it, expect, beforeAll, afterAll, vi } from "vitest";
import { createRequire } from "node:module";
import { readFileSync, existsSync } from "node:fs";
import { resolve } from "node:path";
import { ambiente } from "./ambiente";
import worker from "../src/index";
import { importar, exportar } from "../src/catalogo";

const { chromium } = createRequire(import.meta.url)("playwright");
const PUB = resolve(__dirname, "../publico"), RAIZ = resolve(__dirname, "../../.."), DADOS = readFileSync(resolve(__dirname, "./amostra/dados.json"), "utf8");
const pronto = existsSync(resolve(PUB, "painel/index.html")), BASE = "https://painel.teste", LOJA = "https://drgiga.github.io";
const PNG = "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==";
let env: any, fim: any, nav: any, p: any, cookie = "", site: any = JSON.parse(DADOS), githubFora = false, sha = 0;
const subiu: string[] = [], erros: string[] = [];
const api = async (m: string, r: string, b?: any) => { const x = await worker.fetch(new Request(BASE + r, { method: m, headers: { "Content-Type": "application/json", Cookie: cookie, Origin: BASE }, body: b ? JSON.stringify(b) : undefined }), env); return { st: x.status, j: (await x.json().catch(() => null)) as any, r: x }; };
const pub = (produtos: any[]) => api("POST", "/api/admin/config/publicar", { config: {}, produtos });
const doSite = (id: number) => site.produtos.find((x: any) => x.id === id);
const doBanco = async (id: number) => (await exportar(env)).produtos.find((x: any) => x.id === id);
// com sabores com foto e com foto em pacote (g/N.json#i)
const X = site.produtos.find((x: any) => x.at !== false && x.g?.length >= 5 && x.g.length < 9 && x.g.some((f: string) => f.includes("#")) && x.v.filter((v: any) => v.img).length >= 2);
const Y = site.produtos.find((x: any) => x.at !== false && x.id !== X.id && x.g?.[0]?.includes("#") && x.g.length > 1); // como a que o Fernando mudou
const SEM = site.produtos.find((x: any) => x.at !== false && !x.img);

beforeAll(async () => {
  ({ env, fim } = await ambiente({ SETUP_TOKEN: "codigo-de-instalacao-teste", GITHUB_TOKEN: "x", PUBLICAR_SITE: "ligado" }));
  const antes = globalThis.fetch;
  vi.stubGlobal("fetch", async (u: any, i?: any) => {
    const m = /\/contents\/([^?]+)/.exec(String(u)); if (!m) return antes(u, i);
    if (m[1] !== "dados.json") { if (i?.method === "PUT") { subiu.push(m[1]); return new Response("{}", { status: 201 }); } return new Response("{}", { status: subiu.includes(m[1]) ? 200 : 404 }); }
    if (i?.method === "PUT") { if (githubFora) return new Response("{}", { status: 401 }); site = JSON.parse(Buffer.from(JSON.parse(i.body).content, "base64").toString()); return new Response(JSON.stringify({ content: { sha: "s" + ++sha } })); }
    return new Response(JSON.stringify({ sha: "s" + sha, content: Buffer.from(JSON.stringify(site)).toString("base64") }));
  });
  await importar(env, site, "teste"); await env.KV.put("dono:estoque", "plataforma");
  await api("POST", "/api/admin/instalar", { setup: "codigo-de-instalacao-teste", nome: "Dono", email: "dono@exemplo.com", senha: "Senha-forte-123" });
  cookie = (await api("POST", "/api/admin/entrar", { email: "dono@exemplo.com", senha: "Senha-forte-123" })).r.headers.get("set-cookie")!.split(";")[0];
  if (!pronto) return;
  nav = await chromium.launch();
  const ctx = await nav.newContext({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true, deviceScaleFactor: process.env.FOTO_DIR ? 2 : 1 }); p = await ctx.newPage(); p.setDefaultTimeout(15_000);
  await ctx.addCookies([{ name: cookie.split("=")[0], value: cookie.slice(cookie.indexOf("=") + 1), url: BASE }]);
  p.on("pageerror", (e: any) => erros.push(String(e))); p.on("dialog", (d: any) => { erros.push("aviso: " + d.message()); d.accept(); });
  await p.route("**/*", async (rt: any) => {
    const q = rt.request(), u = new URL(q.url());
    if (u.origin === LOJA) { const f = resolve(RAIZ, "." + u.pathname); return existsSync(f) ? rt.fulfill({ status: 200, body: readFileSync(f), contentType: f.endsWith("json") ? "application/json" : "image/webp", headers: { "Access-Control-Allow-Origin": "*" } }) : rt.fulfill({ status: 404, body: "" }); }
    if (u.origin !== BASE) return rt.fulfill({ status: 404, body: "" });
    if (u.pathname.startsWith("/painel/")) { const f = resolve(PUB, "." + (u.pathname.endsWith("/") ? u.pathname + "index.html" : u.pathname)); return existsSync(f) ? rt.fulfill({ status: 200, body: readFileSync(f), contentType: f.endsWith(".js") ? "application/javascript" : "text/html" }) : rt.fulfill({ status: 404, body: "" }); }
    const r = await worker.fetch(new Request(q.url(), { method: q.method(), headers: { ...q.headers(), Cookie: cookie }, body: q.postData() ?? undefined }), env);
    await rt.fulfill({ status: r.status, headers: Object.fromEntries(r.headers), body: Buffer.from(await r.arrayBuffer()) });
  });
}, 90_000);
afterAll(async () => { vi.unstubAllGlobals(); await nav?.close(); await fim?.(); });

describe("servidor", () => {
  it("recusa lista vazia, repetida, foto de outro produto, foto que não chegou e capa em pacote; nada muda", async () => {
    const a = await doBanco(X.id), outra = site.produtos.find((x: any) => x.id !== X.id && x.img).img, pac = X.g.find((f: string) => f.includes("#")), arq = X.g.filter((f: string) => !f.includes("#"));
    for (const fotos of [{ g: [] }, {}, null, { g: [arq[0], arq[0]] }, { g: [arq[0], outra] }, { g: [arq[0], `v/${X.id}-0123456789ab.webp`] }, { g: ["https://fora/x.png"] }, { g: [pac, arq[0]] }, { g: arq, sabores: { [X.v[0].l]: outra } }, { g: Array.from({ length: 11 }, (_, i) => "c/" + i) }])
      expect((await pub([{ id: X.id, fotos }])).st, JSON.stringify(fotos)).toBe(400);
    expect((await pub([{ id: X.id, fotos: { g: arq, sabores: { "não existe": arq[0] } } }])).st).toBe(404);
    expect(await doBanco(X.id)).toEqual(a); expect(doSite(X.id)).toEqual(X);
  });
  it("dois aparelhos: lista antiga é recusada sem mudar nada; lista atual passa", async () => {
    const a = await doBanco(X.id), fotos = { g: [X.img, ...X.g.filter((f: string) => f !== X.img).reverse()] }, sab = X.v.filter((v: any) => v.img).map((v: any) => [v.l, v.img]).sort(([m]: any, [n]: any) => (m < n ? -1 : 1));
    const vistas = JSON.stringify([[X.img, ...X.g.filter((f: string) => f !== X.img)], sab]);
    expect((await pub([{ id: X.id, fotos: { ...fotos, vistas } }])).st).toBe(200);
    const b = await doBanco(X.id), r = await pub([{ id: X.id, fotos: { g: [X.img], vistas } }]); expect(r.st).toBe(409); expect(JSON.stringify(r.j)).toMatch(/outra tela/); expect(await doBanco(X.id)).toEqual(b); expect(a).not.toEqual(b);
    expect((await pub([{ id: X.id, fotos: { g: a.g[0] === X.img ? a.g : fotos.g.slice(0, 1).concat(X.g.filter((f: string) => f !== X.img)) } }])).st).toBe(200);
  });
  it("se o site recusar, fotos do produto e dos sabores voltam byte a byte", async () => {
    const a = JSON.stringify(await exportar(env)), v = X.v.find((q: any) => q.img);
    githubFora = true; try { expect((await pub([{ id: X.id, fotos: { g: X.g.filter((f: string) => f !== v.img && !f.includes("#")), sabores: {} } }])).st).toBeGreaterThanOrEqual(400); } finally { githubFora = false; }
    expect(JSON.stringify(await exportar(env))).toBe(a);
  });
  it("foto nova sobe antes do dados.json; só as fotos daquele produto mudam; sabor não fica com foto apagada", async () => {
    const antes = structuredClone(site), foto = (await api("POST", `/api/admin/produtos/${X.id}/foto`, { foto: PNG })).j.foto, v = X.v.find((q: any) => q.img);
    const g = [foto, ...X.g.filter((f: string) => f !== v.img)];
    expect((await pub([{ id: X.id, fotos: { g } }])).j.publicado).toBe(true);
    expect(subiu).toEqual([foto]);
    const q = antes.produtos.find((x: any) => x.id === X.id); q.img = foto; q.g = g; for (const s of q.v) if (s.img === v.img) s.img = null;
    expect(site).toEqual(antes);
    const volta = [X.img, ...X.g.filter((f: string) => f !== X.img && f !== v.img)];
    // volta às antigas (X abria a página numa foto de pacote: a capa vem para a frente)
    expect((await pub([{ id: X.id, fotos: { g: volta } }])).st).toBe(200);
    expect(doSite(X.id)).toMatchObject({ img: X.img, g: volta });
  });
});

describe.skipIf(!pronto)("tela no celular", () => {
  const S = (f: string, ...a: any[]) => p.evaluate(([f, a]: any) => new Function("P", "a", "return " + f)((window as any).__painel, a), [f, a]);
  const foto = async (n: string) => { if (process.env.FOTO_DIR) { await p.evaluate(() => document.querySelectorAll(".toast,#toast").forEach((e: any) => (e.style.visibility = "hidden"))); await p.waitForTimeout(500); await p.screenshot({ path: `${process.env.FOTO_DIR}/${n}.png` }); } };
  const abrir = async (sku: string) => { await p.evaluate(() => { const P = (window as any).__painel; P.closeSheet(); P.go("produtos", ""); }); await p.fill("[data-prq]", sku); await p.click(`.r[data-prod="${sku}"] .thumb`); await p.click('[data-ft^="abrir|"]'); await p.waitForSelector("#ftG"); };
  const fg = (sku: string) => S("P.S.produtos.find(x=>x.sku==a[0]).fg", sku), src = () => p.evaluate(() => [...document.querySelectorAll("#ftG [data-fi] img")].map((x: any) => x.src));
  const recarregar = async () => { await p.goto(BASE + "/painel/"); await p.waitForSelector("#rl-faixa"); await p.waitForFunction(() => (window as any).__painel.S.produtos.some((x: any) => x.real) && !document.getElementById("rl-abrindo")); await p.waitForTimeout(400); };
  const publicar = async () => { await p.evaluate(() => (window as any).__painel.closeSheet()); await p.click("#pubGo"); const t = await p.innerText(".sheet"); if (/2 fotos/.test(t)) await foto("resumo"); await p.click("[data-pubok]"); await p.waitForFunction(() => !(window as any).__painel.S.pend.length, null, { timeout: 15000 }); await p.waitForTimeout(300); return t; };
  // dedo de verdade (CDP): segura, arrasta e solta
  const dedo = async (de: number, para: number, espera = 450) => {
    const c = await p.context().newCDPSession(p), cx = async (i: number) => { const b = await p.locator(`#ftG [data-fi="${i}"]`).boundingBox(); return { x: b.x + b.width / 2, y: b.y + b.height / 2 }; }, a = await cx(de), z = await cx(para);
    await c.send("Input.dispatchTouchEvent", { type: "touchStart", touchPoints: [a] }); await p.waitForTimeout(espera);
    for (let k = 1; k <= 12; k++) { await c.send("Input.dispatchTouchEvent", { type: "touchMove", touchPoints: [{ x: a.x + (z.x - a.x) * k / 12, y: a.y + (z.y - a.y) * k / 12 }] }); await p.waitForTimeout(16); if (k === 7 && de === 3) await foto("arrastando"); }
    await c.send("Input.dispatchTouchEvent", { type: "touchEnd", touchPoints: [] }); await p.waitForTimeout(450);
  };
  it("abre pelo Editar produto com todas as fotos, sem criar mudança", async () => {
    await recarregar();
    await p.evaluate(() => (window as any).__painel.go("produtos", "")); await p.fill("[data-prq]", X.sku); await p.click(`.r[data-prod="${X.sku}"] .thumb`); await p.waitForSelector(".ftc"); await foto("editar");
    await abrir(X.sku); await p.waitForFunction(() => [...document.querySelectorAll("#ftG [data-fi] img")].every((x: any) => x.complete && x.naturalWidth > 100));
    expect((await src()).length).toBe((await fg(X.sku)).length); await foto("grade");
    expect(await S("P.S.pend.length")).toBe(0);
  });
  it("segurar e arrastar muda a ordem e a capa; arrastar sem segurar só rola", async () => {
    const a = await fg(X.sku);
    await dedo(3, 0); expect(await fg(X.sku)).toEqual([a[3], a[0], a[1], a[2], ...a.slice(4)]);
    await dedo(0, 4); expect(await fg(X.sku)).toEqual([a[0], a[1], a[2], a[4], a[3], ...a.slice(5)]);
    const b = await fg(X.sku); await dedo(1, 4, 0); expect(await fg(X.sku)).toEqual(b);
    expect(await p.locator("#ftG").count()).toBe(1); // soltar não abriu a foto
  });
  it("adicionar, trocar, ligar ao sabor, capa e apagar; publica e volta igual ao recarregar", async () => {
    const c = async (cor: string, w: number, h: number) => Buffer.from((await p.evaluate(([cor, w, h]: any) => { const c = document.createElement("canvas"); c.width = w; c.height = h; const x = c.getContext("2d")!; x.fillStyle = cor; x.fillRect(0, 0, w, h); return c.toDataURL("image/png"); }, [cor, w, h])).split(",")[1], "base64");
    const n = (await fg(X.sku)).length, arq = async (nome: string, cor: string) => ({ name: nome, mimeType: "image/png", buffer: process.env.FOTO_DIR ? readFileSync(resolve(RAIZ, `c/${cor === "#0c0" ? 6 : cor === "#c00" ? 4 : 1}.webp`)) : await c(cor, 900, 1600) });
    await p.setInputFiles("#ftFile", []); await p.click('[data-ft="add"]'); await p.setInputFiles("#ftFile", [await arq("a.png", "#c00"), await arq("b.png", "#00c")]);
    await p.waitForFunction((n: number) => document.querySelectorAll("#ftG [data-fi]").length === n + 2, n);
    const med = await p.evaluate(async (d: string) => { const i = new Image(); i.src = d; await i.decode(); return [i.width, i.height]; }, (await fg(X.sku))[n]); expect(med).toEqual([1000, 1000]);
    const s0 = X.v[0].l;
    await p.click(`#ftG [data-fi="${n}"]`); await p.click('[data-ft="sab|0"]'); expect((await S("P.S.produtos.find(x=>x.sku==a[0]).fs", X.sku))[s0]).toBe((await fg(X.sku))[n]); await foto("foto");
    await p.click('[data-ft="trocar|"], [data-ft="trocar"]'); await p.setInputFiles("#ftFile", await arq("c.png", "#0c0")); await p.waitForSelector("#ftG");
    expect((await S("P.S.produtos.find(x=>x.sku==a[0]).fs", X.sku))[s0]).toBe((await fg(X.sku))[n]); // o sabor acompanha a foto trocada
    await p.click(`#ftG [data-fi="${n + 1}"]`); await p.click('[data-ft="capa"]'); await p.waitForSelector("#ftG");
    const vai = (await fg(X.sku))[1]; await p.click('#ftG [data-fi="1"]'); await p.click('[data-ft="apagar"]'); await p.waitForSelector("#ftG"); expect(await fg(X.sku)).not.toContain(vai); await foto("depois");
    const antes = structuredClone(site), t = await publicar();
    expect(t).toMatch(/2 fotos novas/); expect(t).toMatch(/capa nova/i); expect(t).toMatch(/vai sumir da loja/i); expect(t).toContain(s0);
    const y = doSite(X.id); expect(y.img).toBe(y.g[0]); expect(y.img).toMatch(new RegExp(`^v/${X.id}-`)); expect(y.g.length).toBe(n + 1); expect(y.v[0].img).toMatch(new RegExp(`^v/${X.id}-`));
    for (const f of [...y.g, ...y.v.map((v: any) => v.img)]) if (f?.startsWith("v/")) expect(subiu).toContain(f);
    expect(site.produtos.filter((q: any) => q.id !== X.id)).toEqual(antes.produtos.filter((q: any) => q.id !== X.id)); expect(site.config).toEqual(antes.config);
    await recarregar(); expect(await fg(X.sku)).toEqual(y.g); expect(await S("P.S.pend.length")).toBe(0);
  }, 60_000);
  it("foto de pacote que vira capa sobe como arquivo", async () => {
    await abrir(X.sku); const g = await fg(X.sku), i = g.findIndex((f: string) => f.includes("#")); expect(i).toBeGreaterThan(0);
    await p.click(`#ftG [data-fi="${i}"]`); await p.click('[data-ft="capa"]'); await publicar();
    expect(doSite(X.id).img).toMatch(new RegExp(`^v/${X.id}-[0-9a-f]{12}\\.webp$`)); expect(doSite(X.id).g.length).toBe(g.length); expect(doSite(X.id).g).not.toContain(g[i]);
  });
  it("capa nova aparece na hora na lista e na ficha, sem publicar (Fernando 27/12), e não some se a lista for relida", async () => {
    const mini = () => p.evaluate((k: string) => (document.querySelector(`.r[data-prod="${k}"] .thumb`) as any).src, Y.sku), pac = Y.g.find((f: string) => f.includes("#")), i = async () => (await fg(Y.sku)).indexOf(pac), antes = structuredClone(site);
    await recarregar(); await abrir(Y.sku); const velha = await mini(), n = await i(); expect(n).toBeGreaterThan(0);
    await p.click(`#ftG [data-fi="${n}"]`); await p.click('[data-ft="capa"]'); await p.waitForSelector("#ftG");
    const nova = await mini(); expect(nova).not.toBe(velha); expect(nova).toMatch(/^data:/);
    expect(await p.evaluate(() => (document.querySelector("#layer .pmh img") as any).src)).toBe(nova);
    await p.click('[data-ft^="voltar|"]'); expect(await p.evaluate(() => (document.querySelector("#layer .thumb") as any).src)).toBe(nova);
    // mudar a situação de um pedido relê os produtos: a mudança que falta publicar continua na tela
    await p.evaluate(() => (window as any).__painelReal.carregar()); await p.evaluate(() => (window as any).__painel.closeSheet());
    expect(await mini()).toBe(nova); expect((await fg(Y.sku))[0]).toBe(pac);
    await p.waitForTimeout(500); await recarregar(); await p.evaluate(() => (window as any).__painel.go("produtos", "")); await p.fill("[data-prq]", Y.sku); await p.waitForFunction(([k, u]: any) => (document.querySelector(`.r[data-prod="${k}"] .thumb`) as any)?.src === u, [Y.sku, nova]);
    expect(site).toEqual(antes); // nada foi para a loja
    await p.click("#pubGo"); await p.click("[data-pubdesc]"); await p.click("[data-pubdescok]"); await p.waitForFunction(() => !(window as any).__painel.S.pend.length); await p.waitForTimeout(400); expect(await mini()).toBe(velha); erros.length = 0;
  }, 40_000);
  it("a única foto não apaga; produto sem foto ganha a primeira; mudança guardada volta ao recarregar", async () => {
    await abrir(SEM.sku); expect(await p.locator("#ftG [data-fi]").count()).toBe(0);
    await p.setInputFiles("#ftFile", { name: "x.png", mimeType: "image/png", buffer: Buffer.from(PNG.split(",")[1], "base64") }); await p.waitForSelector('#ftG [data-fi="0"]');
    // descartada, a lista volta a mostrar "sem foto"
    const mini = () => p.evaluate((k: string) => (document.querySelector(`.r[data-prod="${k}"] .thumb`) as any).src, SEM.sku); expect(await mini()).toMatch(/^data:image\/(webp|jpeg)/);
    await p.evaluate(() => (window as any).__painel.closeSheet()); await p.click("#pubGo"); await p.click("[data-pubdesc]"); await p.click("[data-pubdescok]"); await p.waitForFunction(() => !(window as any).__painel.S.pend.length); await p.waitForTimeout(400); expect(await mini()).toMatch(/^data:image\/svg/); erros.length = 0;
    await abrir(SEM.sku); await p.setInputFiles("#ftFile", { name: "x.png", mimeType: "image/png", buffer: Buffer.from(PNG.split(",")[1], "base64") }); await p.waitForSelector('#ftG [data-fi="0"]');
    await p.click('#ftG [data-fi="0"]'); await p.click('[data-ft="apagar"]'); expect((await fg(SEM.sku)).length).toBe(1);
    await p.waitForTimeout(500); await recarregar(); expect((await fg(SEM.sku))[0]).toMatch(/^data:/);
    expect(await publicar()).toMatch(/primeira foto/); expect(doSite(SEM.id).g).toEqual([doSite(SEM.id).img]);
  });
  it("fotos que não cabem no aparelho: avisa ao recarregar e fica igual à loja, sem publicar foto vazia", async () => {
    await abrir(X.sku); const a = await fg(X.sku), grande = await p.evaluate(() => { const g = Storage.prototype.setItem; Storage.prototype.setItem = function (k: string, v: string) { if (v.includes("data:image")) throw new Error("cheio"); return g.call(this, k, v); }; return true; }); expect(grande).toBe(true);
    await p.click('[data-ft="add"]'); await p.setInputFiles("#ftFile", { name: "x.png", mimeType: "image/png", buffer: Buffer.from(PNG.split(",")[1], "base64") }); await p.waitForFunction((n: number) => document.querySelectorAll("#ftG [data-fi]").length === n + 1, a.length); await p.waitForTimeout(500);
    await recarregar(); expect(await fg(X.sku)).toEqual(a); expect(await S("P.S.pend.length")).toBe(0); expect(erros.splice(0).join()).toMatch(/Escolha as imagens de novo/);
  });
  it("arquivo que não é foto avisa e não muda nada; campo sem salvar não se perde", async () => {
    await abrir(X.sku); const a = await fg(X.sku); await p.click('[data-ft="add"]'); await p.setInputFiles("#ftFile", { name: "x.pdf", mimeType: "application/pdf", buffer: Buffer.from("x") }); await p.waitForTimeout(300); expect(await fg(X.sku)).toEqual(a);
    await p.click('[data-ft^="voltar|"]'); await p.fill('[data-pf="tags"]', "whey"); await p.click('[data-ft^="abrir|"]'); expect(await p.inputValue('[data-pf="tags"]')).toBe("whey");
    expect(erros).toEqual([]);
  });
});
