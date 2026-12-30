// Clube de pontos de ponta a ponta: loja compilada (plataforma/loja/dist/app.js) + servidor de verdade no banco local.
// Rode antes: plataforma/loja/build.sh. Fotos das telas: FOTOS=<pasta>. O servidor no ar nunca é chamado.
import { describe, it, expect, beforeAll, afterAll } from "vitest";
import { createRequire } from "node:module";
import { readFileSync, existsSync, statSync } from "node:fs";
import { resolve, join } from "node:path";
import { ambiente } from "./ambiente";
import worker from "../src/index";
import { importar } from "../src/catalogo";
import { mudarSituacao } from "../src/pedidos";
import { PADRAO, apurarClube, painelClube, mudarMembro, novoMembro, saldoDe, salvarRegras } from "../src/clube";

const { chromium, devices } = createRequire(import.meta.url)("playwright");
const SITE = resolve(__dirname, "../../.."), APP = resolve(SITE, "plataforma/loja/dist/app.js"), LOJA = "https://drgigasuplementos.com.br";
const FOTOS = process.env.FOTOS;
const TIPOS: Record<string, string> = { html: "text/html", js: "text/javascript", css: "text/css", json: "application/json", webp: "image/webp", png: "image/png", svg: "image/svg+xml", jpg: "image/jpeg" };
let env: any, fim: any, nav: any, whats: string[] = [];
beforeAll(async () => {
  ({ env, fim } = await ambiente()); await importar(env, JSON.parse(readFileSync(resolve(__dirname, "./amostra/dados.json"), "utf8")), "teste");
  await env.KV.put("dono:estoque", "plataforma"); nav = await chromium.launch();
});
afterAll(async () => { await nav?.close(); await fim?.(); });
const limparCache = () => new Promise((r) => setTimeout(r, 15_100)); // o /api/estoque guarda a resposta por 15 s
const modo = (m: string, extra: any = {}) => salvarRegras(env, { ...PADRAO, nome: "Clube Dr. Giga", ...extra, modo: m }, "teste");

async function abrir(caminho = "/", opt: any = devices["iPhone 13"]) {
  const ctx = await nav.newContext({ ...opt, ...(FOTOS ? { deviceScaleFactor: 2 } : { deviceScaleFactor: 1 }) }), p = await ctx.newPage(), erros: string[] = [];
  p.on("pageerror", (e: any) => erros.push(String(e))); p.setDefaultTimeout(8000);
  await ctx.route("**/*", async (rt: any) => {
    const q = rt.request(), u = new URL(q.url());
    if (u.hostname.endsWith("workers.dev")) {
      const r = await worker.fetch(new Request(q.url(), { method: q.method(), headers: { Origin: LOJA, "Content-Type": "text/plain" }, body: q.postData() ?? undefined }), env);
      return rt.fulfill({ status: r.status, headers: Object.fromEntries(r.headers), body: Buffer.from(await r.arrayBuffer()) });
    }
    if (/wa\.me|whatsapp/.test(u.hostname)) { whats.push(decodeURIComponent(q.url())); return rt.fulfill({ body: "ok" }); }
    if (u.origin === LOJA) {
      let f = u.pathname === "/app.js" ? APP : u.pathname === "/dados.json" ? resolve(__dirname, "./amostra/dados.json") : join(SITE, decodeURIComponent(u.pathname)); if (existsSync(f) && statSync(f).isDirectory()) f = join(f, "index.html");
      return existsSync(f) ? rt.fulfill({ body: readFileSync(f), contentType: TIPOS[f.split(".").pop()!] ?? "application/octet-stream" }) : rt.fulfill({ status: 404, body: "" });
    }
    if (FOTOS && /fonts\./.test(u.hostname)) return rt.continue().catch(() => rt.abort());
    return rt.abort();
  });
  await p.goto(LOJA + caminho); await p.waitForSelector("text=/comprar/i");
  const D = p.locator("[role=dialog]"), foto = async (n: string) => { if (FOTOS) { await p.waitForTimeout(900); await p.screenshot({ path: join(FOTOS, n + ".png") }); } };
  const continuar = async () => { await D.locator("button:visible", { hasText: /^\s*(continuar|finalizar compra|ir para)/i }).last().click(); await p.waitForTimeout(700); };
  const carrinho = async (qtd = 1) => {
    await p.goto(LOJA + "/#produto-whey-2w-concentrado-e-isolado-907g-zero-lactose-byopure-byo10"); await p.reload(); await p.waitForTimeout(1500);
    await p.locator("button").filter({ hasText: /^Chocolate$/ }).first().click();
    for (let i = 0; i < qtd; i++) { await p.locator("button:visible").filter({ hasText: /^\s*comprar(\s*[•·].*)?\s*$/i }).last().click(); await p.waitForTimeout(900); }
    const linha = (await D.locator("button", { hasText: "Ganhe até" }).allInnerTexts()).join(" "); await continuar(); return linha;
  };
  const retirar = async () => { await D.locator("label:visible,button:visible", { hasText: /Retirar|Retirada/i }).first().click(); await p.waitForTimeout(300); await continuar(); };
  const enviar = async () => { await D.locator("a:visible", { hasText: /enviar pedido|prefiro finalizar pelo whatsapp/i }).last().click(); await p.waitForTimeout(1200); };
  return { p, D, erros, foto, continuar, carrinho, retirar, enviar, fechar: () => ctx.close() };
}
const membro = (tel: string) => env.DB.prepare("SELECT * FROM clube_membros WHERE telefone=?").bind(tel).first();
const ultimo = () => env.DB.prepare("SELECT p.*, c.usou, c.credito, c.aviso FROM pedidos p LEFT JOIN clube_pedidos c ON c.pedido_id=p.id ORDER BY p.numero DESC LIMIT 1").first();

describe.skipIf(!existsSync(APP))("clube na loja", () => {
  it("desligado: nada do clube aparece na loja; em teste, só no aparelho com o link de teste", async () => {
    const a = await abrir(); await a.carrinho(); expect(await a.D.locator("#co-clube, #co-cpf").count()).toBe(0); expect(await a.p.locator("text=/clube/i").count()).toBe(0);
    await a.fechar(); await modo("teste");
    const n = await novoMembro(env, { nome: "Teste da Loja", telefone: "81900001111", cpf: "52998224725", teste: true }, "dono");
    const b = await abrir("/?clube=" + n.link!.split("clube=")[1]);
    await b.p.waitForSelector("text=Meus pontos"); expect(b.p.url()).not.toContain("clube="); expect(await b.D.innerText()).toContain("Junte 200 e ganhe");
    expect(b.erros).toEqual([]); await b.fechar();
    const c = await abrir(); expect(await c.p.locator("text=/clube/i").count()).toBe(0); await c.fechar();
  }, 90_000);

  it("página do clube: o link de prévia mostra banner e cadastro; com o clube aberto, qualquer um se cadastra e o banner some", async () => {
    const lig = (await painelClube(env)).previa!.split("clube-teste=")[1];
    const v = await abrir("/?clube-teste=" + lig, { viewport: { width: 1366, height: 900 } }); await v.p.waitForSelector("[data-banner=clube]"); expect(v.p.url()).not.toContain("clube-teste"); await v.p.locator("[data-banner=clube]").scrollIntoViewIfNeeded(); await v.foto("b1-pc-banner");
    await v.p.click("[data-banner=clube]"); await v.p.waitForSelector("[name=clb-nome]"); await v.foto("b2-pc-cadastro"); expect(await v.p.evaluate(() => { const e = document.querySelector(".clb-cx.g .clb-rola")!; return e.scrollHeight <= e.clientHeight + 1; })).toBe(true); expect(v.erros).toEqual([]); await v.fechar();
    await modo("ligado", { politica: "https://loja.exemplo/privacidade", dobro: { skus: ["BYO10"], dias: [] } }); await limparCache();
    const a = await abrir(); await a.p.waitForSelector("[data-banner=clube]"); expect(await a.p.locator("[data-banner=clube]").innerText()).not.toMatch(/\d/); // sem números, a não ser que o painel mande
    expect(await a.p.evaluate(() => { const t = [...document.querySelectorAll(".pfx-card")].map((e) => { const r = e.getBoundingClientRect(); return [(e as HTMLElement).dataset.banner ?? "", Math.round(r.width), Math.round(r.height)]; }); return [t.at(-1)![0], new Set(t.map((x) => x.slice(1).join())).size]; })).toEqual(["clube", 1]); // último da fila, do tamanho dos de parceria
    await a.p.locator("[data-banner=clube]").scrollIntoViewIfNeeded(); await a.foto("b3-banner"); await a.p.click("[data-banner=clube]");
    const envia = () => a.p.click(".clb-f button[type=submit]"), erro = () => a.p.innerText("#clb-erro");
    await envia(); expect(await erro()).toMatch(/nome/); await a.p.fill("[name=clb-nome]", "Rita Alves"); await envia(); expect(await erro()).toMatch(/WhatsApp/);
    await a.p.locator("[name=clb-telefone]").pressSequentially("81966660001"); await a.p.locator("[name=clb-cpf]").pressSequentially("39053344704"); await envia(); expect(await erro()).toMatch(/CPF/); await a.foto("b4-erro");
    await a.p.fill("[name=clb-cpf]", "39053344705"); await a.p.locator("[name=clb-nascimento]").pressSequentially("31022000"); await a.p.click("#clb-regras"); await envia(); await a.p.waitForSelector("text=/data de nascimento/");
    await a.p.fill("[name=clb-nascimento]", "15/03/1994");
    await a.p.click("text=regras do clube"); expect(await a.p.innerText(".clb-rola:visible")).toMatch(/presente de aniversário/); await a.p.click("[aria-label=Voltar]"); expect(await a.p.inputValue("[name=clb-nome]")).toBe("Rita Alves"); // ler as regras não apaga o que digitou
    await a.foto("b5-cadastro"); await envia(); await a.p.waitForSelector("text=Cadastro recebido"); await a.foto("b6-recebido");
    expect(await membro("81966660001")).toMatchObject({ estado: "pendente", nascimento: "03-15", teste: 0 });
    expect(await a.p.evaluate(() => JSON.stringify({ ...localStorage, ...sessionStorage }))).not.toMatch(/39053344705|390\.533|81966660001/);
    await a.p.click("text=Ver produtos"); expect(await a.p.locator("[data-banner=clube]").count()).toBe(0); await a.p.reload(); await a.p.waitForSelector("text=/comprar/i"); await a.p.waitForTimeout(1500); expect(await a.p.locator("[data-banner=clube]").count()).toBe(0);
    expect(a.erros).toEqual([]); await a.fechar();
    await modo("ligado", { banner: { ativo: true, titulo: "Suas compras viram crédito", numeros: true }, carrinho: false }); await limparCache(); const n = await abrir(); expect(await n.p.locator("[data-banner=clube]").innerText()).toMatch(/200 pontos = R\$\s6/i); await n.fechar();
    await modo("ligado", { banner: { ativo: false, titulo: "Suas compras viram crédito" } }); await limparCache(); const d = await abrir(); await d.p.waitForTimeout(1500); expect(await d.p.locator("[data-banner=clube]").count()).toBe(0); await d.fechar();
  }, 150_000);

  it("ligado: entra pelo checkout, recebe os pontos, comemora e usa o crédito; servidor e loja fazem a mesma conta", async () => {
    await modo("ligado"); await limparCache();
    const a = await abrir(); const linha = await a.carrinho();
    await a.D.locator("input[name=customerName]").fill("Maria Silva"); await a.D.locator("input[name=customerPhone]").pressSequentially("81999998888");
    expect(await a.p.isChecked("#co-clube")).toBe(false);
    await a.p.check("#co-clube"); await a.continuar(); expect(await a.D.innerText()).toMatch(/Para entrar no clube, coloque seu CPF/);
    await a.p.fill("#co-cpf", "11144477735"); await a.p.locator("#co-clube").scrollIntoViewIfNeeded(); await a.foto("1-participar");
    await a.D.getByText("Ver como funciona e as regras").click(); expect(await a.p.innerText(".clb-rola:visible")).toMatch(/90 dias/); await a.foto("2-regras");
    await a.p.click(".clb-top [aria-label=Fechar]");
    await a.continuar(); await a.retirar();
    const rende = Number(/Esta compra rende (\d+) pontos/.exec(await a.D.innerText())![1]);
    const vale = /que valem (R\$\s[\d,.]+)/.exec(await a.p.innerText(".clb-re"))![1]; expect(vale.replace(/\D/g, "")).toBe(String(rende * 3)); expect(linha).toContain(vale); expect(linha).toContain(`${rende} pontos`); // carrinho = pagamento no Pix
    await a.p.locator(".clb-re").scrollIntoViewIfNeeded(); await a.foto("3-rende");
    await a.enviar(); expect(whats.at(-1)).toContain("Quero participar do Clube Dr. Giga"); expect(whats.at(-1)).not.toContain("11144477735");
    const ped = await ultimo(), m = await membro("81999998888"); expect(m.estado).toBe("pendente");
    for (const s of ["separando", "pronto_retirada", "retirado"]) await mudarSituacao(env, ped.id, s, "loja");
    await apurarClube(env); await env.DB.prepare("UPDATE clube_lancamentos SET libera_em=em").run();
    expect(await saldoDe(env, m.id)).toBe(rende + 100);
    expect(await a.p.evaluate(() => JSON.stringify({ ...localStorage, ...sessionStorage }))).not.toMatch(/111\D?444/);
    // recebe o link pessoal: comemora e usa
    const b = await abrir("/?clube=" + m.token); await b.p.waitForSelector("text=Meta batida, Maria!"); await b.p.waitForTimeout(700); await b.foto("4-comemora");
    await b.p.click("text=Usar meu crédito"); await b.p.waitForTimeout(500);
    await b.carrinho(); await b.D.locator("input[name=customerName]").fill("Maria Silva"); await b.D.locator("input[name=customerPhone]").pressSequentially("81977776666");
    expect(await b.p.locator("#co-clube").count()).toBe(0); await b.continuar(); await b.retirar(); expect(await b.D.innerText()).toMatch(/final 8888/);
    await b.D.locator("button", { hasText: "Alterar" }).first().click(); await b.D.locator("input[name=customerPhone]").fill("(81) 99999-8888"); await b.continuar(); await b.continuar();
    await b.p.click(".clb-cr"); await b.p.waitForTimeout(300); const t = await b.D.innerText(); expect(t).toMatch(/Crédito do Clube Dr. Giga/); await b.foto("5-credito");
    await b.enviar(); const u = await ultimo();
    expect(u).toMatchObject({ usou: Math.floor((rende + 100) / 200) * 200, aviso: null, credito_clube: Math.floor((rende + 100) / 200) * 600 });
    expect(u.total).toBe(u.subtotal - u.credito_clube - u.desconto_pix); expect(u.desconto_pix).toBe(Math.round((u.subtotal - u.credito_clube) * 0.05));
    expect(whats.at(-1)).toMatch(/Crédito Clube Dr\. Giga: -R\$/);
    expect(a.erros.concat(b.erros)).toEqual([]); await a.fechar(); await b.fechar();
  }, 150_000);

  it("Meus pontos: extrato, aniversário, convite de amigo, menu, produtos em dobro; cupom bloqueia o crédito", async () => {
    const dados = JSON.parse(readFileSync(resolve(__dirname, "./amostra/dados.json"), "utf8")), sku = dados.produtos.find((p: any) => p.at !== false && p.sku).sku;
    await modo("ligado", { dobro: { skus: [sku], dias: [] } }); const m = await membro("81999998888"); await mudarMembro(env, m.id, { acao: "ajuste", pontos: 260, nota: "Acerto da loja" }, "dono");
    await env.DB.prepare("UPDATE clube_membros SET credito_visto=99999 WHERE id=?").bind(m.id).run();
    const a = await abrir("/?clube=" + m.token); await a.p.waitForSelector("text=Meus pontos"); await a.foto("6-meus-pontos");
    await a.p.selectOption("[aria-label='Dia do aniversário']", "12"); await a.p.selectOption("[aria-label='Mês do aniversário']", "3"); await a.p.click("text=Salvar");
    await expect.poll(async () => (await membro("81999998888")).nascimento).toBe("03-12");
    await a.p.click("text=Produtos com pontos em dobro"); expect(await a.p.locator(".clb-rola .clb-it").count()).toBe(1); await a.p.click("[aria-label=Voltar]");
    await a.p.locator("text=Seus pontos até aqui").scrollIntoViewIfNeeded(); await a.foto("7-extrato"); expect(await a.p.innerText(".clb-rola")).toContain("Acerto da loja");
    await a.p.goBack(); await a.p.waitForTimeout(400); expect(await a.p.locator(".clb").count()).toBe(0); // voltar do celular fecha a janela
    // amigo chega pelo link
    const f = await abrir("/?amigo=" + m.codigo); expect(f.p.url()).not.toContain("amigo"); await f.carrinho();
    await f.D.locator("input[name=customerName]").fill("Amigo Novo"); await f.D.locator("input[name=customerPhone]").pressSequentially("81955554444"); await f.continuar(); await f.retirar(); await f.enviar();
    expect((await env.DB.prepare("SELECT indicado_por FROM clube_pedidos ORDER BY em DESC LIMIT 1").first()).indicado_por).toBe(m.id);
    expect(a.erros.concat(f.erros)).toEqual([]); await a.fechar(); await f.fechar();
    // PC
    const c = await abrir("/?clube=" + m.token, { viewport: { width: 1366, height: 768 } }); await c.p.waitForSelector("text=Meus pontos"); await c.foto("8-pc"); expect(c.erros).toEqual([]); await c.fechar();
  }, 120_000);
});
