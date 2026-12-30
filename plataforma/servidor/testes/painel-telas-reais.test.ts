// 24/12 (Fernando: "navegue e teste todas as etapas"): o que o painel mostra tem de ser verdade e o que ele grava tem de voltar.
import { describe, it, expect, beforeAll, afterAll, vi } from "vitest";
import { createRequire } from "node:module";
import { readFileSync, existsSync } from "node:fs";
import { resolve } from "node:path";
import { ambiente } from "./ambiente";
import worker from "../src/index";
import { importar } from "../src/catalogo";
import { lerEstado, mudarEstado } from "../src/financeiro";

const { chromium } = createRequire(import.meta.url)("playwright");
const PUB = resolve(__dirname, "../publico"), DADOS = readFileSync(resolve(__dirname, "./amostra/dados.json"));
const pronto = existsSync(resolve(PUB, "painel/index.html")), BASE = "https://painel.teste";
let env: any, fim: any, nav: any, p: any, cookie = "", site: any = JSON.parse(DADOS.toString()), githubFora = false, sha = 0;
const erros: string[] = [], alertas: string[] = [];
const api = async (m: string, r: string, b?: any) => { const x = await worker.fetch(new Request(BASE + r, { method: m, headers: { "Content-Type": "application/json", Cookie: cookie, Origin: BASE }, body: b ? JSON.stringify(b) : undefined }), env); return { st: x.status, j: (await x.json().catch(() => null)) as any, r: x }; };
const pedido = async (ref: number, delivery: string, cupom?: string) => {
  const pr = site.produtos.find((q: any) => q.at !== false && !q.v?.length && q.st > 3);
  const x = await worker.fetch(new Request(BASE + "/api/pedido/site", { method: "POST", headers: { "CF-Connecting-IP": "ip" + ref }, body: JSON.stringify({ ref: String(ref), name: "Maria Souza", phone: "8198888" + ref, delivery, ...(delivery === "retirada" ? {} : { address: { cep: "54430050", street: "Rua A", number: "10", neighborhood: "Candeias", city: "Jaboatão", state: "PE" } }), paymentMethod: "dinheiro", couponCode: cupom, items: [{ productId: pr.id, qty: 1, unitCents: 1000, name: "x" }], subtotalCents: 1000, discountCents: 0, pixDiscountCents: 50, shippingFeeCents: 0, totalCents: 950 }) }), env);
  expect(x.status, await x.clone().text()).toBeLessThan(300);
};

beforeAll(async () => {
  ({ env, fim } = await ambiente({ SETUP_TOKEN: "codigo-de-instalacao-teste", GITHUB_TOKEN: "x", PUBLICAR_SITE: "ligado" }));
  const antes = globalThis.fetch;
  vi.stubGlobal("fetch", async (u: any, i?: any) => {
    if (String(u).startsWith("https://raw.githubusercontent.com/")) return new Response(JSON.stringify(site));
    if (String(u).includes("/contents/dados.json")) {
      if (i?.method === "PUT") { if (githubFora) return new Response("{}", { status: 401 }); site = JSON.parse(Buffer.from(JSON.parse(i.body).content, "base64").toString()); return new Response(JSON.stringify({ content: { sha: "s" + ++sha } })); }
      return new Response(JSON.stringify({ sha: "s" + sha, content: Buffer.from(JSON.stringify(site)).toString("base64") }));
    }
    return antes(u, i);
  });
  await importar(env, site, "teste"); await env.KV.put("dono:estoque", "plataforma");
  await api("POST", "/api/admin/instalar", { setup: "codigo-de-instalacao-teste", nome: "Dono", email: "dono@exemplo.com", senha: "Senha-forte-123" });
  cookie = (await api("POST", "/api/admin/entrar", { email: "dono@exemplo.com", senha: "Senha-forte-123" })).r.headers.get("set-cookie")!.split(";")[0];
  await pedido(1001, "entrega"); await pedido(1002, "retirada");
  nav = await chromium.launch();
  const ctx = await nav.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: process.env.FOTOCAT ? 2 : 1 }); p = await ctx.newPage();
  await ctx.addCookies([{ name: cookie.split("=")[0], value: cookie.slice(cookie.indexOf("=") + 1), url: BASE }]);
  p.on("pageerror", (e: any) => erros.push(String(e))); p.on("dialog", (d: any) => { alertas.push(d.message()); d.accept(); });
  await p.route("**/*", async (rt: any) => {
    const q = rt.request(), u = new URL(q.url());
    if (u.origin !== BASE) return rt.fulfill({ status: 404, body: "" });
    if (u.pathname.startsWith("/painel/")) { const f = resolve(PUB, "." + (u.pathname.endsWith("/") ? u.pathname + "index.html" : u.pathname)); if (u.pathname.endsWith("undefined")) erros.push("404 " + u.pathname); return existsSync(f) ? rt.fulfill({ status: 200, body: readFileSync(f), contentType: f.endsWith(".js") ? "application/javascript" : "text/html" }) : rt.fulfill({ status: 404, body: "" }); }
    const r = await worker.fetch(new Request(q.url(), { method: q.method(), headers: { ...q.headers(), Cookie: cookie }, body: q.postData() ?? undefined }), env);
    await rt.fulfill({ status: r.status, headers: Object.fromEntries(r.headers), body: Buffer.from(await r.arrayBuffer()) });
  });
  if (pronto) await recarregar();
}, 90_000);
afterAll(async () => { await nav?.close(); await fim?.(); });

async function recarregar() { await p.goto(BASE + "/painel/"); await p.waitForSelector("#rl-faixa"); await p.waitForFunction(() => { const S = (window as any).__painel.S; return S.produtos.some((x: any) => x.real) && S.cl?.length && S.pedidos.length; }); await p.waitForTimeout(300); }
const ir = async (t: string) => { await p.evaluate((t: string) => { const P = (window as any).__painel; P.closeSheet(); P.go(t, ""); }, t); await p.waitForTimeout(150); };
const gravou = async () => { await p.waitForTimeout(500); await p.evaluate(() => (window as any).__painelReal.espera()); };
// espera a releitura depois de publicar também: tocar num produto no meio dela pega a lista sendo redesenhada
const publicar = async () => { await p.click("#pubGo"); await p.click("[data-pubok]"); await p.waitForFunction(() => { const b = document.getElementById("pubGo") as any; return (!(window as any).__painel.S.pend.length || b?.disabled === false) && b?.textContent !== "Publicando..."; }, null, { timeout: 15000 }); await p.waitForTimeout(200); };

describe("anotações gravadas por item", () => {
  it("mudar uma não apaga as outras; null apaga só aquela; chave e item inválidos são recusados", async () => {
    await mudarEstado(env, "pedNotas", { "900": "velha", "901": "outra" }, "a");
    await mudarEstado(env, "pedNotas", { "902": "nova com \"aspas\" e 'apóstrofo'" }, "b");
    await mudarEstado(env, "pedNotas", { "901": null }, "b");
    expect((await lerEstado(env)).pedNotas).toEqual({ "900": "velha", "902": "nova com \"aspas\" e 'apóstrofo'" });
    await expect(mudarEstado(env, "rcTaxa", { a: 1 }, "a")).rejects.toThrow(/desconhecido/);
    await expect(mudarEstado(env, "pedNotas", { 'a"b': 1 }, "a")).rejects.toThrow(/inválidos/);
    expect((await api("PATCH", "/api/admin/estado/pedNotas", { itens: { "903": "x" } })).st).toBe(200);
  });
  it("sabores na publicação: se o site recusar, ordem e escondidos voltam como estavam", async () => {
    const x = site.produtos.find((q: any) => q.v?.length >= 3), ler = async () => (await env.DB.prepare("SELECT rotulo, ordem, ativo FROM variacoes WHERE produto_id=? ORDER BY ordem").bind(x.id).all()).results, a = await ler();
    githubFora = true;
    try { expect((await api("POST", "/api/admin/config/publicar", { config: {}, produtos: [{ id: x.id, ordem: a.map((v: any) => v.rotulo).reverse(), ocultos: [a[0].rotulo] }] })).st).toBeGreaterThanOrEqual(400); } finally { githubFora = false; }
    expect(await ler()).toEqual(a);
  });
});

describe("categoria do produto na publicação (Fernando 24/12)", () => {
  const ler = (id: number) => env.DB.prepare("SELECT categoria, extra FROM produtos WHERE id=?").bind(id).first() as Promise<any>;
  const pub = (produtos: any[]) => api("POST", "/api/admin/config/publicar", { config: {}, produtos });
  it("recusa categoria que não existe e categoria principal sem a subcategoria; nada muda", async () => {
    const x = site.produtos.find((q: any) => q.c === "peso-termogenico"), a = await ler(x.id);
    for (const c of ["nao-existe", "proteinas", "", null]) expect((await pub([{ id: x.id, ativo: false, categoria: c }])).st, String(c)).toBe(400);
    expect((await api("PATCH", `/api/admin/produtos/${x.id}`, { categoria: "proteinas" })).st).toBe(400);
    expect(await ler(x.id)).toEqual(a);
  });
  it("se o site recusar, a categoria volta como estava; publicada, só ela muda no dados.json", async () => {
    const x = site.produtos.find((q: any) => q.c === "peso-termogenico"), a = await ler(x.id), antes = JSON.parse(JSON.stringify(site));
    githubFora = true;
    try { expect((await pub([{ id: x.id, categoria: "energia-pre-treino" }])).st).toBeGreaterThanOrEqual(400); } finally { githubFora = false; }
    expect(await ler(x.id)).toEqual(a);
    expect((await pub([{ id: x.id, categoria: "energia-pre-treino" }])).j.publicado).toBe(true);
    antes.produtos.find((q: any) => q.id === x.id).c = "energia-pre-treino"; expect(site).toEqual(antes);
    expect((await pub([{ id: x.id, categoria: "peso-termogenico" }])).j.publicado).toBe(true);
  });
  it("produto importado sem categoria deixa de estar sem quando ganha uma, e volta se não publicar", async () => {
    const x = site.produtos.find((q: any) => q.pc); expect(x).toBeTruthy(); const a = await ler(x.id);
    githubFora = true; try { await pub([{ id: x.id, categoria: "outros" }]); } finally { githubFora = false; }
    expect(await ler(x.id)).toEqual(a);
    expect((await pub([{ id: x.id, categoria: "outros" }])).st).toBe(200);
    expect(site.produtos.find((q: any) => q.id === x.id)).toEqual({ ...x, c: "outros", pc: false });
  });
});

describe.skipIf(!pronto)("telas do painel real", () => {
  it("sem Olist ligado não há botão de vender no balcão (a venda daqui ainda não registra pedido)", async () => {
    await ir("inicio"); expect(await p.locator(".vbal").count()).toBe(0);
  });
  it("nenhuma tela mostra exemplo, 'versão final' ou botão que não faz nada", async () => {
    for (const t of ["inicio", "pedidos", "receber", "relatorios", "clientes", "produtos", "vendas", "compartilhar", "estoque", "pedido", "pagamento", "loja", "entrega", "acesso", "mais"]) {
      await ir(t);
      const r = await p.evaluate(() => ({ t: (document.querySelector("#main") as HTMLElement).innerText, b: [...document.querySelectorAll('#main [data-act="soon"], #main [data-act="novoProd"], #main [data-act="novaOferta"], #main [data-exp1], #main [data-act="printQR"]')].filter((e: any) => e.offsetParent).length }));
      expect(r.b, t).toBe(0);
      expect(r.t, t).not.toMatch(/[Cc]lientes de exemplo|[Cc]ontas de exemplo|versão final|na prévia|Semana do Whey|ainda não conectado|undefined|NaN/);
    }
  }, 60_000);
  it("se os pedidos não carregarem, a tela fica vazia em vez de mostrar pedido inventado", async () => {
    expect(await p.evaluate(() => (window as any).__painel.S.pedidos.every((x: any) => x.real))).toBe(true);
    await p.route("**/api/admin/pedidos?*", (rt: any) => rt.fulfill({ status: 500, body: "{}" }));
    await p.goto(BASE + "/painel/"); await p.waitForSelector("#rl-faixa"); await p.waitForTimeout(800);
    expect(await p.evaluate(() => (window as any).__painel.S.pedidos.length)).toBe(0);
    await p.unroute("**/api/admin/pedidos?*"); await recarregar();
  });
  it("pedido: só oferece a etapa que o servidor aceita, e a anotação volta sem apagar a de outro aparelho", async () => {
    const n = await p.evaluate(() => (window as any).__painel.S.pedidos.find((x: any) => !x.ent.startsWith("Retirada")).n);
    expect(await p.evaluate((n: number) => { const P = (window as any).__painel, x = P.S.pedidos.find((q: any) => q.n === n), r = P.S.pedidos.find((q: any) => q.ent.startsWith("Retirada")); return [P.S.podeIr(x, 1), P.S.podeIr(r, 7), P.S.podeIr(r, 3)]; }, n)).toEqual([true, false, false]);
    await mudarEstado(env, "pedNotas", { "777": "de outro aparelho" }, "x");
    await p.evaluate((n: number) => (window as any).__painel.pedSheet(n), n);
    await p.click(`[data-pnt="${n}"]`); await p.fill(`[data-pnota="${n}"]`, "Portão azul"); await p.waitForTimeout(1300); await gravou();
    const e = (await lerEstado(env)).pedNotas; expect([e["777"], e[n]]).toEqual(["de outro aparelho", "Portão azul"]);
  });
  it("nota de outro aparelho não some se tocar na tela com os pedidos demorando ou falhando", async () => {
    const [a, b] = await p.evaluate(() => (window as any).__painel.S.pedidos.map((x: any) => x.n));
    const nota = async (n: number) => (await lerEstado(env)).pedNotas[n];
    const mudarB = (st: number) => p.evaluate(([n, st]: any) => { const P = (window as any).__painel; P.closeSheet(); const c = document.createElement("button"); c.dataset.dost = `${n}|${st}`; document.body.append(c); c.click(); c.remove(); }, [b, st]);
    const toques = async (ms: number) => { for (let i = 0; i < ms / 300; i++) { await p.evaluate(() => document.body.click()); await p.waitForTimeout(300); } };
    let chamadas = 0;
    for (const modo of ["lento", "erro"]) {
      await mudarEstado(env, "pedNotas", { [a]: "de fora " + modo }, "outro"); chamadas = 0;
      await p.route("**/api/admin/pedidos?*", async (rt: any) => { chamadas++; if (modo === "erro") return rt.fulfill({ status: 500, body: "{}" }); await new Promise((f) => setTimeout(f, 1800)); return rt.fallback(); });
      await mudarB(modo === "lento" ? 1 : 2); await toques(3300); await gravou();
      expect(chamadas, modo).toBeGreaterThan(0); expect(await nota(a), modo).toBe("de fora " + modo);
      await p.unroute("**/api/admin/pedidos?*");
    }
    // o que está sendo digitado enquanto a lista recarrega também não se perde
    await recarregar();
    await p.route("**/api/admin/pedidos?*", async (rt: any) => { await new Promise((f) => setTimeout(f, 1200)); return rt.fallback(); });
    const pediu = p.waitForRequest("**/api/admin/pedidos?*"); await mudarB(3); await pediu;
    await p.evaluate((n: number) => { (window as any).__painel.S.pedidos.find((x: any) => x.n === n).nota = "digitada no meio"; document.body.click(); }, a);
    await p.waitForTimeout(2500); await gravou(); await p.unroute("**/api/admin/pedidos?*");
    expect(await nota(a)).toBe("digitada no meio");
    expect(await p.evaluate((n: number) => (window as any).__painel.S.pedidos.find((x: any) => x.n === n).nota, a)).toBe("digitada no meio");
  }, 40_000);
  it("um kit recusado pelo servidor não impede a lista de clientes de gravar", async () => {
    await p.route("**/api/admin/estado/kits", (rt: any) => rt.fulfill({ status: 400, contentType: "application/json", body: '{"erro":"Dados inválidos."}' }));
    await p.evaluate(() => { const S = (window as any).__painel.S; S.share.kits.push({ id: "k9", nome: "Ruim", cup: "", itens: [{ p: S.produtos[0], sab: "", q: 1 }] }); S.clListas = [...(S.clListas || []), { id: "l9", nome: "VIP", cor: "az", tipo: "manual", ids: [], F: null }]; document.body.click(); }); await gravou();
    expect((await lerEstado(env)).clListas?.map((l: any) => l.nome)).toContain("VIP");
    await p.unroute("**/api/admin/estado/kits"); await recarregar();
  });
  it("WhatsApp de cliente e de cobrança abre no número certo", async () => {
    await ir("receber"); await p.click('[data-fngo^="ab|"]'); await p.waitForTimeout(150);
    await p.evaluate(() => { const P = (window as any).__painel; P.S.clModo = "todos"; P.go("clientes", ""); }); await p.waitForTimeout(200);
    const L = await p.evaluate(() => [...document.querySelectorAll('#main a[href*="wa.me"]')].map((a: any) => a.href));
    expect(L.length).toBeGreaterThan(0); for (const h of L) expect(h).toMatch(/wa\.me\/55\d{10,11}\?/);
  });
  it("chave Ativo do cupom aparece na tabela (tinha largura zero)", async () => {
    await ir("vendas");
    const b = await p.locator('#main [data-sw="cp0"] + i').boundingBox(); expect(b.width).toBeGreaterThan(30);
  });
  it("horas de reserva gravam sozinhas, sem pedir publicação, e fora do limite não passam", async () => {
    await ir("pedido"); const c = p.locator('[data-pedc="resh"]');
    await c.fill("36"); await c.press("Tab"); await gravou();
    expect((await api("GET", "/api/admin/ajustes/reserva")).j.horas).toBe(36); expect(await p.evaluate(() => (window as any).__painel.S.pend.length)).toBe(0);
    await c.fill("500"); await c.press("Tab"); await gravou(); expect((await api("GET", "/api/admin/ajustes/reserva")).j.horas).toBe(36);
  });
  it("sabor escondido e ordem nova vão para o site e voltam ao recarregar; estoque não muda", async () => {
    const x = site.produtos.find((q: any) => q.v?.length >= 3 && q.at !== false), rot = x.v.map((v: any) => v.l), st = async () => (await env.DB.prepare("SELECT SUM(estoque) s FROM variacoes WHERE produto_id=?").bind(x.id).first()).s, s0 = await st();
    await p.evaluate((s: string) => { const b = document.createElement("button"); b.dataset.vs = s + "|menu"; document.body.append(b); b.click(); b.remove(); }, x.sku);
    await p.evaluate(() => (document.querySelector('#layer [data-sw="vs_1"]') as any).click()); await p.waitForTimeout(150);
    await p.locator("#layer [data-grip]").first().focus(); await p.keyboard.press("ArrowDown"); await p.waitForTimeout(200);
    await p.evaluate(() => (window as any).__painel.closeSheet()); await publicar();
    expect(site.produtos.find((q: any) => q.id === x.id).v.map((v: any) => v.l)).toEqual([rot[0], ...rot.slice(2)]);
    await recarregar();
    expect(await p.evaluate((s: string) => { const q = (window as any).__painel.S.produtos.find((z: any) => z.sku === s); return [q.v.map((v: any) => v[0]), q.vh]; }, x.sku)).toEqual([[rot[1], rot[0], ...rot.slice(2)], [rot[1]]]);
    expect(await st()).toBe(s0);
  }, 40_000);
  it("kit salvo volta depois de recarregar e some quando apagado", async () => {
    await p.evaluate(() => { const S = (window as any).__painel.S; S.share.kits.push({ id: "k1", nome: "Kit Teste", cup: "", itens: [{ p: S.produtos[0], sab: "", q: 2 }] }); document.body.click(); }); await gravou();
    await recarregar(); expect(await p.evaluate(() => (window as any).__painel.S.share.kits.map((k: any) => [k.nome, k.itens[0].q]))).toEqual([["Kit Teste", 2]]);
    await p.evaluate(() => { (window as any).__painel.S.share.kits = []; document.body.click(); }); await gravou();
    expect((await lerEstado(env)).kits).toEqual({});
  });
  it("busca do Estoque e de Produtos: a tela não anda, acha em qualquer ordem e marcar todos pega só o que aparece", async () => {
    for (const [ver, campo] of [["estoque", "[data-estq]"], ["produtos", "[data-prq]"]]) for (const w of [390, 1366]) {
      await p.setViewportSize({ width: w, height: 800 }); await ir("produtos"); await p.click(`[data-pview=${ver}]`);
      const topo = () => p.evaluate((c: string) => Math.round(document.querySelector(c)!.getBoundingClientRect().top), campo), vis = () => p.evaluate(() => document.querySelectorAll("[data-busca]:not([hidden])").length);
      await p.evaluate((c: string) => { const r = document.querySelector("#rol")!, cel = innerWidth <= 860, d = document.querySelector(c)!.getBoundingClientRect().top - 90; if (cel) r.scrollTop += d; else scrollBy(0, d); }, campo); await p.focus(campo);
      const t0 = await topo(), tudo = await vis();
      for (const l of "camisas dr") { await p.keyboard.type(l); expect(await topo(), `${ver} ${w}: ${l}`).toBe(t0); }
      expect(await vis()).toBe(1);
      await p.evaluate(() => (window as any).__painel.render()); // uma atualização no meio não apaga a busca nem tira o cursor
      expect(await p.evaluate((c: string) => [document.activeElement === document.querySelector(c), (document.querySelector(c) as any).value], campo)).toEqual([true, "camisas dr"]);
      await p.click("[data-selall]"); expect(await p.evaluate(() => Object.keys((window as any).__painel.S.sel))).toEqual(["TSH01"]); await p.click("[data-selclr]");
      await p.fill(campo, "giga camisas"); expect(await vis()).toBe(1);
      await p.fill(campo, "zzzz"); expect(await p.isVisible("[data-bnada]")).toBe(true);
      await p.fill(campo, ""); expect(await vis()).toBe(tudo);
    }
    await p.setViewportSize({ width: 390, height: 844 });
  }, 40_000);
  it("Clientes e Contas: buscar com a tela no topo, sem rolar, não tira o campo do lugar", async () => {
    // cada aparelho tem a sua letra: com a Liberation Sans (a do GitHub) o X da busca era mais alto que o campo e a tela andava 1 px
    for (const letra of ["", "Liberation Sans"]) for (const [tela, campo] of [["clientes", "#clQ"], ["receber", "#rcQ"]]) for (const w of [390, 1366]) {
      await p.evaluate((l: string) => { document.getElementById("letra")?.remove(); if (l) { const s = document.createElement("style"); s.id = "letra"; s.textContent = `*{font-family:"${l}"!important}`; document.head.append(s); } }, letra);
      await p.setViewportSize({ width: w, height: 800 }); await p.evaluate(() => { const S = (window as any).__painel.S; S.clModo = ""; S.clQ = ""; S.fnModo = 0; S.rcQ = ""; S.rcBusca = false; }); await ir(tela); await p.evaluate(() => { document.querySelector("#rol")!.scrollTop = 0; scrollTo(0, 0); });
      const topo = () => p.evaluate((c: string) => document.querySelector(c)!.getBoundingClientRect().top, campo), t0 = await topo();
      await p.evaluate((c: string) => (document.querySelector(c) as any).focus({ preventScroll: true }), campo);
      for (const l of "maria") { await p.keyboard.type(l); expect(await topo(), `${tela} ${w} ${letra}: ${l}`).toBe(t0); }
      expect(await p.evaluate(() => scrollY + document.querySelector("#rol")!.scrollTop)).toBe(0); expect(await p.locator("#main .rclist").textContent()).toContain("Maria Souza");
      for (let i = 0; i < 5; i++) { await p.keyboard.press("Backspace"); expect(await topo()).toBe(t0); }
    }
    await p.evaluate(() => document.getElementById("letra")?.remove());
    await p.setViewportSize({ width: 390, height: 844 });
  }, 30_000);
  it("camisa tem tamanhos e o nome escolhido na ficha fica guardado, sem inventar peso e medida nem pedir publicação", async () => {
    await ir("produtos"); await p.click("[data-pview=estoque]"); expect(await p.textContent('[data-flav="TSH01"]')).toContain("5 tamanhos");
    await p.click('[data-flav="TSH01"]'); expect(await p.locator('#layer [aria-label="Estoque por tamanho"]').count()).toBe(1); await p.evaluate(() => (window as any).__painel.closeSheet());
    const escolhe = async (v: string) => { await p.click("[data-pview=produtos]"); await p.click('[data-prod="TSH02"] .t b'); await p.selectOption("#layer [data-pf=vt]", v); await p.click("[data-act=pSave]"); await gravou(); };
    await escolhe("Modelo"); expect((await lerEstado(env)).prodExtra?.TSH02).toEqual({ f: null, chs: [], vt: "Modelo" });
    expect(await p.evaluate(() => (window as any).__painel.S.pend.length)).toBe(0);
    await recarregar(); await ir("produtos"); await p.click("[data-pview=produtos]"); expect(await p.textContent('[data-prod="TSH02"]')).toContain("4 modelos");
    await escolhe(""); expect(await p.textContent('[data-prod="TSH02"]')).toContain("4 cores"); expect((await lerEstado(env)).prodExtra?.TSH02).toBeUndefined();
  }, 30_000);
  it("menus enxutos (Fernando 24/12): só o que funciona, nada repetido, e atalho antigo cai na tela certa", async () => {
    const menu = () => p.evaluate(() => [...document.querySelectorAll("#side [data-go]")].map((b: any) => b.dataset.go));
    await ir("mais"); expect(await menu()).toEqual(["inicio", "crm", "pedidos", "receber", "clientes", "parceiros", "clube", "relatorios", "vitrine", "vendas", "produtos", "compartilhar", "mais"]);
    expect(await p.evaluate(() => [...document.querySelectorAll("#main [data-sub]")].map((b: any) => b.dataset.sub))).toEqual(["entrega", "pagamento", "pedido", "loja", "temas", "junto", "estoque", "acesso"]);
    for (const [velho, titulo] of [["cadastrar", "Cupons"], ["avaliacoes", "Configurar"], ["automaticas", "Configurar"], ["historico", "Configurar"], ["lucro", "Financeiro"]]) {
      await ir(velho); expect(await p.textContent("#main h1"), velho).toBe(titulo);
      await p.evaluate((h: string) => { location.hash = "inicio"; location.hash = h; }, velho); await p.waitForTimeout(150); expect(await p.textContent("#main h1"), "#" + velho).toBe(titulo);
    }
    await ir("vendas"); expect(await p.locator('#main [data-act="novoCupom"]').count()).toBe(1); expect(await p.locator('#main [data-num="pix"]').count()).toBe(0); expect(await p.locator("#side .on").getAttribute("data-go")).toBe("vendas");
    await ir("pagamento"); expect(await p.locator('#main [data-num="pix"]').count()).toBe(1);
    await ir("produtos"); expect(await p.evaluate(() => [...document.querySelectorAll("#main [data-pview]")].map((b: any) => b.dataset.pview))).toEqual(["produtos", "estoque", "interessados"]);
    await p.click("[data-pview=produtos]"); expect(await p.locator('#main .tabs [data-fil="zerado"]').count()).toBe(0);
  });
  it("atalhos do Início abrem a lista certa, mesmo com outra aba e busca de antes", async () => {
    await p.evaluate(() => { const S = (window as any).__painel.S; S.pview = "estoque"; S.prq = "zzz"; S.estq = "zzz"; S.pcat = "whey"; });
    for (const [fil, aba] of [["semfoto", "produtos"], ["semdesc", "produtos"], ["zerado", "estoque"]]) {
      await ir("inicio"); const b = p.locator(`#main [data-fil="${fil}"]`); if (!(await b.count())) continue;
      const n = Number((await b.first().innerText()).match(/\d+/)![0]); await b.first().click(); await p.waitForTimeout(150);
      expect(await p.locator("#main .ptile.on[data-pview]").getAttribute("data-pview"), fil).toBe(aba);
      expect(await p.locator("#main [data-busca]:visible").count(), fil).toBe(n);
      await p.evaluate(() => { const S = (window as any).__painel.S; S.pview = "estoque"; S.prq = "zzz"; S.estq = "zzz"; });
    }
    await p.evaluate(() => { const S = (window as any).__painel.S; S.prq = S.estq = S.pcat = ""; S.pfil = "todos"; S.ef = "todos"; S.pview = "produtos"; });
  });
  it("pedido com algo a conferir mostra o aviso na lista e na ficha, sem interpretar o que o cliente digitou", async () => {
    const id = (await env.DB.prepare("SELECT id, numero FROM pedidos WHERE situacao='novo' AND teste=0 ORDER BY numero DESC LIMIT 1").first()) as any;
    await env.DB.prepare("UPDATE pedidos SET aviso=? WHERE id=?").bind("Confira o valor: o pedido chegou com R$ 0,02 e a conta do painel dá R$ 90,00.\nConfira o cliente: veio em nome de <b id=xss>Zé</b>.", id.id).run();
    await recarregar(); await ir("pedidos"); expect(await p.textContent("#main")).toContain("Confira o valor");
    await p.evaluate((n: number) => (window as any).__painel.pedSheet(n), id.numero); const t = await p.textContent("#layer");
    expect(t).toContain("Confira antes de separar"); expect(t).toContain("R$ 90,00"); expect(t).toContain("<b id=xss>Zé</b>"); expect(await p.locator("#xss").count()).toBe(0);
    if (process.env.FOTO) await p.screenshot({ path: process.env.FOTO });
    await p.evaluate(() => (window as any).__painel.closeSheet());
  });
  it("Editar produto: escolhe categoria e subcategoria, mostra o objetivo de verdade e muda a loja só no Publicar (Fernando 24/12)", async () => {
    await recarregar(); await ir("produtos");
    const x = site.produtos.find((q: any) => q.c === "peso-termogenico" && q.at !== false), noSite = () => site.produtos.find((q: any) => q.id === x.id).c;
    const abrir = async (sku = x.sku) => { await p.evaluate(() => (window as any).__painel.closeSheet()); await p.click(`[data-prod="${sku}"]`); await p.waitForTimeout(100); };
    const foto = async (n: string) => { if (process.env.FOTOCAT) { await p.locator("#plInfo").evaluate((e: any) => e.scrollIntoView({ block: "center" })); await p.waitForTimeout(400); await p.screenshot({ path: `${process.env.FOTOCAT}-${n}.png` }); } };
    const abertos = async () => p.locator("#layer [data-act=pSave]").count();
    await abrir(); expect([await p.inputValue("#plCat"), await p.inputValue("#plSub")]).toEqual(["perder-peso", "peso-termogenico"]);
    expect(await p.isEnabled("#plCat")).toBe(true); expect(await p.locator('#layer [data-pf="obj"]').count()).toBe(0);
    expect(await p.locator("#plInfo .bd").allInnerTexts()).toEqual(["Emagrecimento"]); await foto("1");
    // só a categoria, sem a subcategoria: não salva
    await p.selectOption("#plCat", "pre-treino-energia"); expect(await p.inputValue("#plSub")).toBe("");
    await p.click("#layer [data-act=pSave]"); expect(await abertos()).toBe(1);
    await p.selectOption("#plSub", "energia-pre-treino"); expect(await p.locator("#plInfo .bd").allInnerTexts()).toEqual(["Ganho de Massa", "Energia"]); await foto("2");
    await p.click("#layer [data-act=pSave]"); expect(await abertos()).toBe(0); expect(noSite()).toBe("peso-termogenico"); // salvar não muda a loja
    await publicar(); expect(noSite()).toBe("energia-pre-treino"); expect(await p.evaluate(() => (window as any).__painel.S.pend.length)).toBe(0);
    await recarregar(); await ir("produtos"); await abrir(); expect(await p.inputValue("#plSub")).toBe("energia-pre-treino");
    // categoria sem subcategoria: o segundo campo some; Descartar volta
    await p.selectOption("#plCat", "acessorios"); expect(await p.isVisible("#plSub")).toBe(false); expect(await p.textContent("#plInfo")).toContain("Nenhum");
    await p.click("#layer [data-act=pSave]"); await p.evaluate(() => { (document.getElementById("pubDis") as any).click(); (document.querySelector("[data-pubdescok]") as any).click(); }); await p.waitForTimeout(600); await abrir(); expect(await p.inputValue("#plSub")).toBe("energia-pre-treino");
    await p.selectOption("#plCat", "perder-peso"); await p.selectOption("#plSub", "peso-termogenico"); await p.click("#layer [data-act=pSave]"); await publicar(); expect(noSite()).toBe("peso-termogenico");
    // estoque separado do Olist: avisa ao trocar de lado
    await (await import("../src/estado-sync")).Est.put(env, "olist2:fora", '["acessorios"]');
    await recarregar(); await ir("produtos"); await abrir(); await p.selectOption("#plCat", "acessorios"); expect(await p.textContent("#plInfo")).toContain("não acompanha o Olist"); await foto("3");
    // no PC a janela é outra: os campos cabem e continuam abertos para escolher
    await p.setViewportSize({ width: 1366, height: 768 }); await abrir(); await p.selectOption("#plCat", "vitaminas-saude"); await p.selectOption("#plSub", "saude-sono"); await foto("pc");
    expect(await p.evaluate(() => { const l = document.querySelector("#layer [role=dialog]") as HTMLElement; return l.scrollWidth <= l.clientWidth + 1; })).toBe(true);
    await p.evaluate(() => (window as any).__painel.closeSheet()); await p.setViewportSize({ width: 390, height: 844 });
  }, 60_000);
  it("Whey Protein com tipo e a chave Zero Lactose: cada um muda sozinho e só vai à loja no Publicar (Fernando 24/12)", async () => {
    for (const s of readFileSync(resolve(__dirname, "../migrations/0043_whey_com_tipos.sql"), "utf8").replace(/^--.*$/gm, "").split(";").map((x) => x.trim()).filter(Boolean)) await env.DB.prepare(s).run();
    const noSite = (sku: string) => [site.produtos.find((q: any) => q.sku === sku).c, site.config.subcategoriasExtrasPorSku[sku] ?? []];
    const abrir = async (sku: string) => { await ir("produtos"); await p.click(`[data-prod="${sku}"] .t > b`); await p.waitForTimeout(100); };
    const campos = async () => [await p.inputValue("#plCat"), await p.inputValue("#plSub"), (await p.locator("#plTipo").count()) ? await p.inputValue("#plTipo") : null, (await p.locator("[data-plmarca]").count()) ? await p.locator("[data-plmarca]").isChecked() : null];
    const foto = async (n: string) => { if (process.env.FOTOCAT) { await p.locator("#plCat").evaluate((e: any) => e.closest(".card").scrollIntoView({ block: "center" })); await p.waitForTimeout(400); await p.screenshot({ path: `${process.env.FOTOCAT}-${n}.png` }); } };
    const iso = "proteinas-isolado-hidrolisado", zero = "proteinas-zero-lactose", salvar = () => p.click("#layer [data-act=pSave]");
    await recarregar(); await abrir("BYO20"); expect(await campos()).toEqual(["proteinas", "proteinas-whey", iso, true]); expect(await p.locator("#plInfo .bd").allInnerTexts()).toEqual(["Emagrecimento"]); await foto("tipo");
    // tipos e marca não aparecem misturados na lista de subcategorias
    expect(await p.locator("#plSub option").allInnerTexts()).toEqual(["Whey Protein", "Proteína da Carne", "Hipercalórico"]);
    expect(await p.locator("#plTipo option").allInnerTexts()).toEqual(["Sem tipo definido", "Concentradas", "Isoladas", "3W", "Blends"]);
    // só a marca
    await p.locator("[data-plmarca]").uncheck({ force: true }); await salvar();
    await p.click("#pubGo"); expect(await p.innerText("#layer .rl-mud")).toContain("deixa de ser Zero Lactose"); await p.evaluate(() => (window as any).__painel.closeSheet()); // o resumo diz o que muda
    await p.waitForTimeout(500); await recarregar(); expect(await p.evaluate(() => (window as any).__painel.S.pend.length)).toBeGreaterThan(0); // recarregar não perde a marca nem o tipo
    await abrir("BYO20"); expect(await campos()).toEqual(["proteinas", "proteinas-whey", iso, false]); await p.evaluate(() => (window as any).__painel.closeSheet());
    await publicar(); expect(await p.evaluate(() => JSON.parse(localStorage.getItem("rl-envio-loja")!).config)).toEqual(["subcategoriasExtrasPorSku"]); // "já está no ar" espera esta parte também
    expect(noSite("BYO20")).toEqual([iso, []]); expect(noSite("BYO10")).toEqual([iso, [zero]]);
    // só o tipo; sem tipo definido fica em Whey Protein
    await abrir("BYO20"); expect(await campos()).toEqual(["proteinas", "proteinas-whey", iso, false]); await p.selectOption("#plTipo", "proteinas-3w"); expect(await p.locator("#plInfo .bd").allInnerTexts()).toEqual(["Ganho de Massa"]); await salvar(); await publicar(); expect(noSite("BYO20")).toEqual(["proteinas-3w", []]);
    await abrir("BYO20"); await p.selectOption("#plTipo", "proteinas-whey"); await salvar(); await publicar(); expect(noSite("BYO20")[0]).toBe("proteinas-whey");
    // os dois juntos, e a loja fica como estava
    await recarregar(); await abrir("BYO20"); expect(await campos()).toEqual(["proteinas", "proteinas-whey", "proteinas-whey", false]); await p.selectOption("#plTipo", iso); await p.locator("[data-plmarca]").check({ force: true }); await salvar(); await publicar(); expect(noSite("BYO20")).toEqual([iso, [zero]]);
    // subcategoria sem tipos: o campo some; outra categoria: a chave some
    await abrir("BYO04"); expect(await campos()).toEqual(["proteinas", "proteinas-carne", null, true]); await p.selectOption("#plCat", "snacks"); expect(await p.locator("#plTipo,[data-plmarca]").count()).toBe(0); await p.evaluate(() => (window as any).__painel.closeSheet());
    // objetivo fixado (MD005) aparece de verdade
    await abrir("MD005"); expect(await p.locator("#plInfo .bd").allInnerTexts()).toEqual(["Ganho de Massa"]); expect(await p.textContent("#plInfo")).toContain("está fixado"); await p.evaluate(() => (window as any).__painel.closeSheet());
    // característica que não existe é recusada, e nada muda
    const byo = site.produtos.find((q: any) => q.sku === "BYO20"), r = await api("POST", "/api/admin/config/publicar", { produtos: [{ id: byo.id, extras: ["nao-existe"] }] });
    expect(r.st).toBe(400); expect(noSite("BYO20")).toEqual([iso, [zero]]);
    // site fora do ar: o banco volta como estava
    githubFora = true; expect((await api("POST", "/api/admin/config/publicar", { produtos: [{ id: byo.id, extras: [], categoria: "proteinas-3w" }] })).st).toBeGreaterThanOrEqual(400); githubFora = false;
    await recarregar(); await abrir("BYO20"); expect(await campos()).toEqual(["proteinas", "proteinas-whey", iso, true]);
    await p.setViewportSize({ width: 1366, height: 768 }); await abrir("BYO20"); await foto("tipo-pc"); expect(await p.evaluate(() => { const l = document.querySelector("#layer [role=dialog]") as HTMLElement; return l.scrollWidth <= l.clientWidth + 1; })).toBe(true);
    await p.evaluate(() => (window as any).__painel.closeSheet()); await p.setViewportSize({ width: 390, height: 844 });
    // Compartilhar: Whey Protein filtra todos os tipos juntos
    await ir("compartilhar"); await p.locator("#main button", { hasText: /^\s*Produtos/ }).first().click(); await p.waitForTimeout(200);
    await p.click('[data-shcf="proteinas"]'); await p.waitForTimeout(150); const t = await p.textContent("#main"); for (const x of ["Whey Protein: Concentradas", "Zero Lactose", "Proteína da Carne"]) expect(t).toContain(x);
    await p.evaluate(() => { (window as any).__painel.S.share.cf = ""; });
  }, 90_000);
  it("sem erro de tela em nada disso", () => { expect(erros).toEqual([]); expect(alertas).toEqual([]); });
});
