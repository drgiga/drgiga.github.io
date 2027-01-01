// 28/12: janela de desconto por objetivo. Validação do painel, servidor (contato vira ficha, sem revelar quem é cliente) e a loja compilada
// de ponta a ponta. Rode antes: plataforma/loja/build.sh e ./montar-painel.sh. Fotos das telas: FOTOS=<pasta>. O servidor no ar nunca é chamado.
import { describe, it, expect, beforeAll, afterAll } from "vitest";
import { createRequire } from "node:module";
import { readFileSync, existsSync, statSync } from "node:fs";
import { resolve, join } from "node:path";
import { ambiente } from "./ambiente";
import worker from "../src/index";
import { validarJanelaDesconto } from "../src/validar";
import { juntarContatosJanela, resultadoJanela, textoAceite } from "../src/janela";
import { clientesCompletos } from "../src/financeiro";

const { chromium, devices } = createRequire(import.meta.url)("playwright");
const SITE = resolve(__dirname, "../../.."), APP = resolve(SITE, "plataforma/loja/dist/app.js"), PUB = resolve(__dirname, "../publico"), LOJA = "https://drgigasuplementos.com.br", FOTOS = process.env.FOTOS;
const DADOS = JSON.parse(readFileSync(resolve(__dirname, "./amostra/dados.json"), "utf8"));
const CUPONS = [{ codigo: "PRIMEIRA10", tipo: "percent", valor: 10, min: null, primeira: true, ativo: true }];
const CFG = { ativo: true, segundos: 5, voltaDias: 30, cupom: "PRIMEIRA10", frase: "na sua primeira compra pelo site", letreiro: "Primeira compra? Ganhe {desconto}", email: true };
const TIPOS: Record<string, string> = { html: "text/html", js: "text/javascript", css: "text/css", json: "application/json", webp: "image/webp", png: "image/png", svg: "image/svg+xml", jpg: "image/jpeg" };
let env: any, fim: any, nav: any;
const ligar = (c: any) => env.DB.prepare("INSERT INTO config (chave, valor, atualizado_em, atualizado_por) VALUES ('janelaDesconto',?,'x','t') ON CONFLICT(chave) DO UPDATE SET valor=excluded.valor").bind(JSON.stringify(c)).run();
const chama = async (rota: string, corpo: any = {}, ip = "1.1.1.1") => { const r = await worker.fetch(new Request("https://s.teste/api/janela/" + rota, { method: "POST", headers: { Origin: LOJA, "CF-Connecting-IP": ip }, body: JSON.stringify(corpo) }), env); return { s: r.status, j: (await r.json()) as any }; };
const contatos = async () => (await env.DB.prepare("SELECT * FROM janela_contatos ORDER BY id").all()).results;
beforeAll(async () => {
  ({ env, fim } = await ambiente()); nav = await chromium.launch();
  await env.DB.prepare("INSERT INTO config (chave, valor, atualizado_em, atualizado_por) VALUES ('loja',?,'x','t') ON CONFLICT(chave) DO UPDATE SET valor=excluded.valor").bind(JSON.stringify({ nome: "Loja X" })).run();
}, 60_000);
afterAll(async () => { await nav?.close(); await fim?.(); });

it("o painel só publica o que vale", () => {
  const v = (x: any, c: any = CUPONS, pol = true) => validarJanelaDesconto({ ...CFG, ...x }, c, pol);
  expect(v({ cupom: "primeira10", extra: 1, politica: "https://x.com/p" })).toEqual(CFG);
  expect(v({ ativo: "sim" }, CUPONS, false).ativo).toBe(false);
  expect(() => v({}, CUPONS, false)).toThrow("política de privacidade");
  for (const c of [[], [{ ...CUPONS[0], ativo: false }], [{ ...CUPONS[0], tipo: "frete" }], [{ ...CUPONS[0], skus: ["A"] }]]) expect(() => v({}, c)).toThrow("cupom ligado");
  for (const x of [{ segundos: 1 }, { segundos: "30" }, { voltaDias: 0 }, { foto: "https://x/y.jpg" }, { frase: "a".repeat(61) }, { frase: "" }]) expect(() => v(x)).toThrow();
  expect(() => validarJanelaDesconto(null, CUPONS, true)).toThrow("inválidos");
});

describe("servidor", () => {
  const ok = { telefone: "(81) 98888-1111", objetivo: "energia", aceite: false };
  it("desligada não guarda nem conta", async () => {
    expect((await chama("contato", ok)).s).toBe(409); await chama("viu"); expect(await contatos()).toEqual([]); expect((await resultadoJanela(env)).viram).toBe(0);
  });
  it("guarda um contato por celular, com o aceite só de quem marcou, e a resposta é sempre igual", async () => {
    await ligar(CFG);
    const a = await chama("contato", ok), b = await chama("contato", { ...ok, telefone: "5581988881111", objetivo: "emagrecimento", email: "Ana@Exemplo.com", aceite: true });
    expect(a).toEqual({ s: 200, j: { ok: true } }); expect(b).toEqual(a);
    let [x, ...resto] = await contatos(); expect(resto).toEqual([]);
    expect(x).toMatchObject({ telefone: "81988881111", objetivo: "emagrecimento", email: "ana@exemplo.com", cupom: "PRIMEIRA10", aceite_texto: textoAceite("Loja X", true) }); expect(x.aceite_em).toBeTruthy();
    await chama("contato", { ...ok, aceite: "true" }); // pedir de novo sem marcar não apaga o aceite nem o e-mail
    await chama("contato", { ...ok, email: "outra@pessoa.com" }); // o segundo envio não troca o primeiro e-mail
    const [y] = await contatos(); expect([y.aceite_em, y.email]).toEqual([x.aceite_em, x.email]);
    await chama("contato", { ...ok, telefone: "81977772222", aceite: "true" }); expect((await contatos())[1].aceite_em).toBe(null);
    for (const [m, campo] of [[{ telefone: "8133334444" }, "telefone"], [{ email: "x" }, "email"], [{ objetivo: "outro" }, "objetivo"]] as any) expect((await chama("contato", { ...ok, ...m })).j.campo).toBe(campo);
    let s = 0; for (let i = 0; i < 12; i++) s = (await chama("contato", ok, "9.9.9.9")).s; expect(s).toBe(429); expect((await resultadoJanela(env)).fora).toBe(2);
    for (const x of [null, [], 1]) expect((await chama("contato", x)).s).toBe(400);
  });
  it("vira ficha em Clientes sem repetir quem já existe, e conta quem comprou com o cupom", async () => {
    await env.DB.prepare("INSERT INTO clientes (telefone, nome, criado_em) VALUES ('5581977772222','Bia','2026-01-01T00:00:00.000Z')").run();
    const { itens } = await clientesCompletos(env), nova = itens.filter((c: any) => c.nome === "Contato do site"), bia = itens.filter((c: any) => String(c.telefone).endsWith("77772222"));
    expect(nova).toHaveLength(1); expect(nova[0]).toMatchObject({ telefone: "81988881111", email: null, pedidos: [], janela: { objetivo: "energia", email: "ana@exemplo.com" } }); expect(nova[0].id).toBeLessThan(0);
    expect(bia).toHaveLength(1); expect(bia[0]).toMatchObject({ nome: "Bia", janela: { objetivo: "energia", aceite: null } });
    // o e-mail digitado na janela nunca entra na ficha de quem já existe
    await chama("contato", { ...ok, telefone: "81977772222", email: "x@y.com" }, "3.3.3.3"); const b2 = (await clientesCompletos(env)).itens.find((c: any) => c.nome === "Bia") as any; expect([b2.email, b2.janela.email]).toEqual([null, "x@y.com"]);
    // mesmo final de número com outro DDD é outra pessoa
    const l = await juntarContatosJanela(env, { itens: [{ id: 7, telefone: "11977772222" }] as any[] }); expect(l.itens).toHaveLength(3); expect(l.itens[0].janela).toBeUndefined();
    await chama("viu"); await chama("viu", {}, "2.2.2.2");
    const id = bia[0].id, ped = (n: string, cupom: string | null, sit = "novo") => env.DB.prepare("INSERT INTO pedidos (id, numero, cliente_id, situacao, subtotal, desconto, desconto_pix, frete, total, cupom, entrega, pagamento_forma, criado_em, atualizado_em) VALUES (?,?,?,?,1000,100,0,0,900,?,'retirada','pix',?,?)").bind(n, Number(n.slice(1)), id, sit, cupom, new Date(Date.now() + 1000).toISOString(), "x").run();
    await ped("p901", null); await ped("p902", "PRIMEIRA10", "cancelado"); expect(await resultadoJanela(env)).toEqual({ viram: 2, pegaram: 2, compraram: 0, fora: 2 });
    await ped("p903", "PRIMEIRA10"); expect((await resultadoJanela(env)).compraram).toBe(1);
  });
  it("sem a tabela (código antes da migração) a lista de clientes continua abrindo", async () => {
    const l = { itens: [{ id: 1 }] }; expect(await juntarContatosJanela({ DB: { prepare: () => { throw new Error("no such table"); } } } as any, l)).toBe(l);
  });
});

async function abrir({ cfg = CFG as any, caminho = "/", opt = devices["iPhone 13"], guardado = {} as Record<string, string>, cupons = null as any, servidor = true, politica = "Texto da política." } = {}) {
  const ctx = await nav.newContext({ ...opt, deviceScaleFactor: FOTOS ? 2 : 1 }), p = await ctx.newPage(), erros: string[] = [], envios: any[] = [];
  p.on("pageerror", (e: any) => erros.push(String(e))); p.setDefaultTimeout(8000);
  const d = JSON.parse(JSON.stringify(DADOS)); if (cfg) { d.config.janelaDesconto = cfg; d.config.rodape = { visivel: false, privacidade: politica }; } if (cupons) d.config.cupons = cupons;
  await p.addInitScript((g: any) => { for (const [k, v] of Object.entries(g)) if (localStorage.getItem(k) === null) localStorage.setItem(k, v as string); }, guardado);
  await p.clock.install();
  await ctx.route("**/*", async (rt: any) => {
    const q = rt.request(), u = new URL(q.url());
    if (u.hostname.endsWith("workers.dev")) {
      if (!u.pathname.startsWith("/api/janela/")) return rt.fulfill({ json: {}, headers: { "Access-Control-Allow-Origin": "*" } });
      envios.push([u.pathname.slice(12), JSON.parse(q.postData() || "{}")]);
      if (!servidor) return rt.abort();
      const r = await worker.fetch(new Request(q.url(), { method: "POST", headers: { Origin: LOJA, "Content-Type": "text/plain", "CF-Connecting-IP": "5.5.5." + envios.length }, body: q.postData() }), env);
      return rt.fulfill({ status: r.status, headers: Object.fromEntries(r.headers), body: Buffer.from(await r.arrayBuffer()) });
    }
    if (u.origin !== LOJA) return FOTOS && /fonts\./.test(u.hostname) ? rt.continue().catch(() => rt.abort()) : rt.abort();
    if (u.pathname === "/dados.json") return rt.fulfill({ json: d });
    let f = u.pathname === "/app.js" ? APP : u.pathname === "/app.css" ? resolve(SITE, "plataforma/loja/dist/app.css") : join(SITE, decodeURIComponent(u.pathname)); if (existsSync(f) && statSync(f).isDirectory()) f = join(f, "index.html");
    return existsSync(f) ? rt.fulfill({ body: readFileSync(f), contentType: TIPOS[f.split(".").pop()!] ?? "application/octet-stream" }) : rt.fulfill({ status: 404, body: "" });
  });
  await p.goto(LOJA + caminho); await p.locator("[data-comprar]").first().waitFor({ state: "attached" });
  const jan = p.locator(".jd-w"), passa = async (s: number) => { await p.clock.runFor(s * 1000); await p.waitForTimeout(150); };
  const foto = async (n: string) => { if (FOTOS) { await p.clock.runFor(600); await p.waitForTimeout(500); await p.screenshot({ path: join(FOTOS, n + ".png") }); } };
  return { p, jan, passa, foto, erros, envios, fechar: () => ctx.close(), guarda: (k: string) => p.evaluate((x: string) => localStorage.getItem(x), k), letreiro: async () => (await p.locator('[aria-label^="Avisos da loja"]').getAttribute("aria-label")) as string };
}
const pc = { viewport: { width: 1366, height: 768 } };

describe.skipIf(!existsSync(APP))("loja", () => {
  for (const [nome, opt] of [["celular", devices["iPhone 13"]], ["computador", pc]] as any) it(`do objetivo ao carrinho, no ${nome}`, async () => {
    const t = await abrir({ opt }), { p, jan } = t;
    expect(await t.letreiro()).toContain("Primeira compra? Ganhe 10% OFF"); expect(await t.letreiro()).not.toContain("PRIMEIRA10");
    await t.passa(3); expect(await jan.count()).toBe(0);
    await t.passa(4); await jan.waitFor(); await t.foto(`${nome}-1`);
    expect(await jan.innerText()).toMatch(/10%\s*OFF/); expect(await jan.locator(".jd-o button").allInnerTexts()).toEqual(["Ganho de Massa", "Emagrecimento", "Energia", "Qualidade de Vida"]);
    await jan.getByText("Ganho de Massa").click();
    expect(await jan.locator("input[type=checkbox]").isChecked()).toBe(false);
    // a política (Aparência > Rodapé) abre por cima, e o Voltar e o Esc fecham só ela: o que foi digitado continua
    const pol = p.getByRole("dialog", { name: "Política de privacidade" }); await jan.locator("#jd-fone").fill("81"); await jan.getByText("Política de privacidade").click(); await pol.waitFor(); expect(await pol.innerText()).toContain("Texto da política."); await t.foto(`${nome}-2p`);
    await p.goBack(); await t.passa(1); expect(await pol.count()).toBe(0); expect(await jan.count()).toBe(1); await jan.getByText("Política de privacidade").click(); await pol.waitFor(); await p.keyboard.press("Escape"); await t.passa(1); expect(await pol.count()).toBe(0); expect(await jan.locator("#jd-fone").inputValue()).toContain("81"); await jan.locator("#jd-fone").fill("");
    await t.foto(`${nome}-2`);
    await jan.getByText("Liberar meu cupom").click(); expect(await jan.locator("[role=alert]").innerText()).toContain("DDD");
    const fone = nome === "celular" ? "81966661111" : "81966662222"; await jan.locator("#jd-fone").pressSequentially(fone);
    await jan.getByText("Liberar meu cupom").click(); await jan.getByText("Pronto, o cupom é seu!").waitFor(); await t.foto(`${nome}-3`);
    expect(await jan.innerText()).toContain("Soma com os 5% do Pix.");
    expect((await contatos()).find((c: any) => c.telefone === fone)).toMatchObject({ objetivo: "massa-muscular", aceite_em: null });
    await jan.getByText("Ver produtos de Ganho de Massa").click(); await t.passa(1.5);
    expect(await jan.count()).toBe(0); expect(await p.locator("body").innerText()).toContain("Ganho de Massa"); await p.locator(".jd-fita").waitFor(); expect(await p.locator(".jd-fita").innerText()).toContain("PRIMEIRA10"); await t.foto(`${nome}-4`);
    // põe um produto e abre o carrinho: o cupom já está lá, e a fita sai
    const x = DADOS.produtos.find((y: any) => y.at !== false && y.st !== 0 && !y.v?.length);
    await p.evaluate((id: number) => localStorage.setItem("drgiga-carrinho", JSON.stringify([{ key: id + "|", productId: id, flavor: "", qty: 1 }])), x.id);
    await p.reload(); await t.passa(1); await p.locator('button[aria-label^="Finalizar pedido"]:visible,button[aria-label^="Abrir pedido"]:visible').first().click(); await t.passa(1);
    await expect.poll(() => t.guarda("drgiga-cupom")).toBe("PRIMEIRA10"); expect(await p.locator(".jd-fita").count()).toBe(0); await t.foto(`${nome}-5`);
    await t.passa(20); expect(await jan.count()).toBe(0);
    expect(t.envios.map((e) => e[0])).toEqual(["viu", "contato"]); expect(t.erros).toEqual([]); await t.fechar();
  }, 60_000);

  // o teclado do iPhone só encolhe o visualViewport; aqui ele é simulado (o de verdade só se vê no aparelho)
  for (const [nome, alto, desce] of [["iPhone 13", 390, 0], ["iPhone 13", 390, 120], ["iPhone SE", 270, 60]] as const) it(`teclado aberto: o botão do cupom fica à vista (${nome}, ${alto} px visíveis, tela ${desce} px abaixo)`, async () => {
    const t = await abrir({ opt: devices[nome] }), { p, jan } = t; await t.passa(7); await jan.waitFor(); await jan.getByText("Ganho de Massa").click();
    const botao = jan.getByText("Liberar meu cupom"), teclado = async (h: number | null, topo = 0) => { await p.evaluate(([a, b]) => { const v = window.visualViewport!; for (const [k, x] of [["height", a], ["offsetTop", b]] as const) if (a === null) delete (v as any)[k]; else Object.defineProperty(v, k, { value: x, configurable: true }); v.dispatchEvent(new Event("resize")); }, [h, topo]); await t.passa(0.1); };
    const antes = await jan.boundingBox();
    for (const id of ["#jd-fone", "#jd-email"]) {
      await jan.locator(id).focus(); await teclado(alto, desce);
      const b = (await botao.boundingBox())!, c = (await jan.locator(id).boundingBox())!;
      expect(b.y).toBeGreaterThanOrEqual(desce); expect(b.y + b.height).toBeLessThanOrEqual(desce + alto); // botão inteiro acima do teclado
      expect(c.y).toBeGreaterThanOrEqual(desce); expect(c.y + c.height).toBeLessThanOrEqual(b.y); // e o campo em uso não fica atrás dele
      await t.foto(`teclado-${nome}-${alto}-${desce}-${id.slice(4)}`);
    }
    await jan.locator("#jd-fone").pressSequentially("81955554444"); await botao.click(); await jan.getByText("Pronto, o cupom é seu!").waitFor(); await teclado(null);
    expect(await p.locator(".jd-tec").count()).toBe(0); expect(antes!.y + antes!.height).toBe(devices[nome].viewport.height); const d = (await jan.boundingBox())!; expect(d.y + d.height).toBe(devices[nome].viewport.height);
    expect(t.erros).toEqual([]); await t.fechar();
  }, 60_000);

  it("fechou: só volta depois dos 30 dias, e o Voltar do celular fecha a janela", async () => {
    const t = await abrir(); await t.passa(7); await t.jan.waitFor(); await t.p.goBack(); await t.passa(1); expect(await t.jan.count()).toBe(0); expect(t.p.url()).toContain(LOJA);
    await t.passa(30); expect(await t.jan.count()).toBe(0); await t.p.reload(); await t.passa(10); expect(await t.jan.count()).toBe(0);
    await t.p.locator("button", { hasText: "Ganhe 10% OFF" }).first().dispatchEvent("click"); await t.jan.waitFor(); await t.p.keyboard.press("Escape"); await t.passa(1); expect(await t.jan.count()).toBe(0); await t.fechar();
    const v = await abrir({ guardado: { "drgiga-janela": JSON.stringify({ em: Date.now() - 31 * 864e5 }) } }); await v.passa(7); await v.jan.waitFor(); await v.fechar();
  }, 60_000);

  it("não aparece desligada, para quem comprou, já pegou, tem item no carrinho, veio por parceiro ou com o cupom fora do ar", async () => {
    const x = DADOS.produtos.find((y: any) => y.at !== false && y.st !== 0 && !y.v?.length);
    const casos: [string, any][] = [
      ["sem a chave", { cfg: null }], ["desligada", { cfg: { ...CFG, ativo: false } }], ["ligada sem o texto da política", { politica: " " }],
      ["já comprou", { guardado: { "drgiga-pedidos": JSON.stringify([{ orderId: 1, at: "2026-01-01", items: [] }]) } }],
      ["já pegou", { guardado: { "drgiga-janela": JSON.stringify({ em: 1, pegou: true }) } }],
      ["com carrinho", { guardado: { "drgiga-carrinho": JSON.stringify([{ key: x.id + "|", productId: x.id, flavor: "", qty: 1 }]) } }],
      ["cupom vencido", { cupons: [{ ...CUPONS[0], validade: "2020-01-01" }] }], ["cupom desligado", { cupons: [{ ...CUPONS[0], ativo: false }] }],
      ["parceiro", { caminho: "/?nutri=NUTRI5", cupons: [...CUPONS, { codigo: "NUTRI5", tipo: "percent", valor: 5, min: null, primeira: false, ativo: true, skus: [x.sku], pagina: { nome: "Ana", marca: "Byopure" } }] }],
    ];
    await Promise.all([0, 1, 2].map(async () => { for (let c; (c = casos.shift()); ) {
      const t = await abrir(c[1]); await t.passa(12); expect([c[0], await t.jan.count(), t.envios.length, t.erros]).toEqual([c[0], 0, 0, []]);
      if (["sem a chave", "desligada", "cupom vencido"].includes(c[0])) expect(await t.letreiro()).toContain(DADOS.config.letreiroTopo.mensagens[0]); // desligada: letreiro como está hoje
      await t.fechar();
    } }));
  }, 90_000);

  it("prévia do painel abre desligada e não envia nada; sem servidor o cliente leva o cupom", async () => {
    const pega = async (t: any) => { await t.jan.waitFor(); await t.jan.getByText("Energia").click(); await t.jan.locator("#jd-fone").pressSequentially("81955553333"); await t.jan.getByText("Liberar meu cupom").click(); await t.jan.getByText("Pronto, o cupom é seu!").waitFor(); };
    const a = await abrir({ cfg: null, caminho: "/?janela=ver" }); await a.passa(1); await pega(a); expect(a.envios).toEqual([]); await a.fechar();
    const b = await abrir({ servidor: false }); await b.passa(7); await pega(b); expect(await b.guarda("drgiga-janela-cupom")).toBe("PRIMEIRA10"); await b.fechar();
  }, 60_000);
});

describe.skipIf(!existsSync(resolve(PUB, "painel/index.html")))("painel", () => {
  it("liga só com a política, publica só a janela e mostra o contato em Clientes sem aceitar promoção", async () => {
    const B = "https://painel.teste", ctx = await nav.newContext({ ...devices["iPhone 13"], deviceScaleFactor: FOTOS ? 2 : 1 }), p = await ctx.newPage(), erros: string[] = [], avisos: string[] = []; let pub: any = null;
    p.setDefaultTimeout(10_000); p.on("pageerror", (e: any) => erros.push(String(e))); p.on("dialog", (d: any) => { avisos.push(d.message()); d.accept(); });
    const cli = (id: number, telefone: string, aceite: string | null) => ({ id, nome: "Contato do site", telefone, email: null, criado_em: "2026-12-20T12:00:00.000Z", endereco: null, site: true, pedidos: [], janela: { id: -id, objetivo: "energia", cupom: "PRIMEIRA10", em: "2026-12-20T12:00:00.000Z", aceite } });
    const config = { ...DADOS.config }; delete config.janelaDesconto; delete config.rodape;
    await ctx.route("**/*", async (r: any) => {
      const u = new URL(r.request().url()), j = (json: any) => r.fulfill({ json }); if (u.origin !== B) return r.abort();
      const R: Record<string, any> = { "/api/admin/eu": { nome: "Dono", email: "d@e.com", papel: "dono" }, "/api/admin/config": { config, publicar: true }, "/api/admin/produtos": { itens: [], categorias: [] }, "/api/admin/pedidos": { itens: [], situacoes: {}, agora: new Date().toISOString() },
        "/api/admin/clientes": { agora: new Date().toISOString(), itens: [cli(-1, "81911112222", null), cli(-2, "81911113333", "2026-12-20T12:00:00.000Z"), { ...cli(-3, "81911114444", "2026-12-27T12:00:00.000Z"), id: 5, nome: "Caio Lima", criado_em: "2026-01-01T00:00:00.000Z" }] }, "/api/admin/janela": { viram: 420, pegaram: 63, compraram: 14, fora: 3 }, "/api/admin/estado": { clExtra: { 5: { optout: true } } }, "/api/admin/site/chegou": { chegou: true } };
      if (u.pathname === "/api/admin/config/publicar") { pub = r.request().postDataJSON(); return j({ publicado: true, muda: true }); }
      if (u.pathname.startsWith("/api/")) return j(R[u.pathname] ?? { itens: [] });
      const f = resolve(PUB, "." + (u.pathname.endsWith("/") ? u.pathname + "index.html" : u.pathname)); return existsSync(f) ? r.fulfill({ path: f }) : r.fulfill({ status: 404, body: "" });
    });
    await p.goto(B + "/painel/"); await p.waitForFunction(() => (window as any).__painel?.S.cl?.length === 3 && (window as any).__painel.S.temOl !== undefined); await p.waitForTimeout(400);
    await p.evaluate(() => (window as any).__painel.go("mais", "janela")); await p.locator("[data-jnver]").waitFor(); await p.waitForTimeout(400);
    const main = p.locator("#main"); expect(await main.innerText()).toContain("420"); expect(await main.innerText()).toContain("3 pedidos de cupom ficaram sem contato"); expect(await p.locator('[data-jn="cupom"]').inputValue()).toBe("PRIMEIRA10");
    expect(await p.evaluate(() => (window as any).__painel.S.pend.length)).toBe(0);
    if (FOTOS) await p.screenshot({ path: join(FOTOS, "painel.png"), fullPage: true });
    await p.locator('[data-sw="jn"]').dispatchEvent("click"); await p.locator("#pubGo").click(); await p.waitForTimeout(300); expect(await p.locator("#layer").innerText()).toContain("política de privacidade"); await p.locator("#layer [data-close]").last().click();
    await p.locator("[data-jnpol]").click(); const campo = p.locator('[data-lj="rod.rodape.priv"]'); await campo.fill("Nossa política."); await campo.blur();
    await p.evaluate(() => (window as any).__painel.go("mais", "janela")); await p.locator("[data-jnver]").waitFor(); expect(await main.innerText()).toContain("Escrita em Aparência > Rodapé"); expect(await p.locator('[data-jn="segundos"] option').allInnerTexts()).toEqual(["10 segundos", "15 segundos", "30 segundos", "1 minuto", "2 minutos"]); await p.locator('[data-jn="segundos"]').selectOption("10");
    await p.locator("#pubGo").click(); await p.locator("[data-pubok]").waitFor(); const res = await p.locator("#layer").innerText(); expect(res).toContain("A janela de desconto: volta a aparecer na loja"); expect(res).toContain("10 segundos");
    await p.locator("[data-pubok]").click(); await expect.poll(() => pub).toBeTruthy(); expect(Object.keys(pub.config).sort()).toEqual(["janelaDesconto", "rodape"]);
    expect(validarJanelaDesconto(pub.config.janelaDesconto, CUPONS, !!pub.config.rodape.privacidade)).toMatchObject({ ativo: true, segundos: 10, cupom: "PRIMEIRA10", email: true });
    await p.evaluate(() => (window as any).__painel.go("mais", "janela")); await p.locator("[data-jnver]").click(); await p.waitForTimeout(400);
    expect(await main.innerText()).toMatch(/1 pode receber mensagem/); // o "não quer mensagem" que a loja marcou vale mais que o aceite da janela
    expect(await p.locator(".rcr", { hasText: "Caio Lima" }).innerText()).toContain("não quer mensagem"); expect(await main.innerText()).toContain("(81) 91111-2222 · Energia"); expect(await p.locator('a[href*="wa.me"]').first().getAttribute("href")).toMatch(/text=Oi!$/);
    if (FOTOS) await p.screenshot({ path: join(FOTOS, "painel-contatos.png") });
    await p.locator('[data-clv="-2"]').click(); await p.click('[data-crmaba="-2|dados"]'); expect(await p.locator("#layer").innerText()).toMatch(/Objetivo\s*Energia[\s\S]*Sim, em 20\/12/); expect(await p.locator("#layer").innerText()).not.toContain("Código no Olist");
    if (FOTOS) await p.screenshot({ path: join(FOTOS, "painel-ficha.png") });
    expect(erros).toEqual([]); expect(avisos).toEqual([]); await ctx.close();
  }, 60_000);
});
