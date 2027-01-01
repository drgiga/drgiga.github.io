// Comprovante da venda do PDV pelo WhatsApp (Fernando, 30/12): a mensagem, quando o botão aparece, e o "Enviei" que vira registro na ficha do cliente.
// Servidor de verdade no banco local; nada é enviado. Rode antes: ./montar-painel.sh
import { describe, it, expect, beforeAll, afterAll } from "vitest";
import { createRequire } from "node:module";
import { readFileSync, existsSync } from "node:fs";
import { resolve, join } from "node:path";
import { ambiente } from "./ambiente";
import worker from "../src/index";
import { importar } from "../src/catalogo";

const { chromium } = createRequire(import.meta.url)("playwright");
const PUB = resolve(__dirname, "../publico"), BASE = "https://painel.teste", FOTOS = process.env.FOTOS, J = { "Content-Type": "application/json" };
let env: any, fim: any, nav: any, cookie = "", crm = { ms: 0, falha: false }; const erros: string[] = [];
const HOJE = new Date(Date.now() - 3 * 3600_000).toISOString().slice(0, 10);

describe.skipIf(!existsSync(resolve(PUB, "painel/index.html")))("comprovante da venda do PDV", () => {
  const venda = async (id: number, nome: string, valor: number, x: any = {}) => {
    const itens = x.itens ?? [{ sku: "A1", nome: "Creatina 100% 300g", q: 2, v: 6990 }, { sku: "B1", nome: "Pré-treino <Uva>", q: 1, v: 14990 }];
    await env.DB.prepare("INSERT INTO olist_pedidos (olist_id, numero, data, nome, valor, situacao, forma, itens, itens_ok, lido_em) VALUES (?,?,?,?,?,?,?,?,?,'x')").bind(id, String(id), HOJE, nome, valor, x.sit ?? "Entregue", x.forma ?? "pix", x.semItens ? null : JSON.stringify(itens), x.semItens ? 0 : 1).run();
    await env.DB.prepare("INSERT INTO olist_pedido_origem (olist_id, origem, criado, contato_id, em) VALUES (?,?,?,?,'x')").bind(id, x.origem ?? 1, HOJE + " 10:12:00", x.contato ?? null).run();
  };
  async function abrir(tam = { width: 390, height: 844 }, espera = true) {
    const c = await nav.newContext({ viewport: tam, deviceScaleFactor: FOTOS ? 2 : 1, permissions: ["clipboard-read", "clipboard-write"] }), p = await c.newPage(); p.setDefaultTimeout(15000); p.on("pageerror", (e: any) => erros.push(String(e)));
    await c.route("**/*", async (rt: any) => {
      const q = rt.request(), u = new URL(q.url()); if (u.origin !== BASE) return rt.fulfill({ status: 200, contentType: "text/html", body: "fora" });
      if (u.pathname.startsWith("/painel/")) { const f = resolve(PUB, "." + (u.pathname.endsWith("/") ? u.pathname + "index.html" : u.pathname)); return existsSync(f) ? rt.fulfill({ body: readFileSync(f), contentType: f.endsWith(".js") ? "application/javascript" : f.endsWith(".html") ? "text/html; charset=utf-8" : "application/octet-stream" }) : rt.fulfill({ status: 404, body: "" }); }
      if (u.pathname === "/api/admin/crm" && q.method() === "GET") { if (crm.falha) return rt.fulfill({ status: 500, contentType: "application/json", body: '{"erro":"fora do ar"}' }); if (crm.ms) await new Promise((f) => setTimeout(f, crm.ms)); }
      const s = await worker.fetch(new Request(q.url(), { method: q.method(), headers: { ...q.headers(), Cookie: cookie }, body: q.postData() ?? undefined }), env); await rt.fulfill({ status: s.status, headers: Object.fromEntries(s.headers), body: Buffer.from(await s.arrayBuffer()) });
    });
    await p.goto(BASE + "/painel/#pedidos"); await p.waitForSelector("body:not(.rl-abrindo) .nv-et, body:not(.rl-abrindo) .nv-col"); await p.waitForFunction((e: boolean) => (window as any).__painel?.S.pedOl?.some((x: any) => x.n === "8801") && (!e || (window as any).__painel.S.cl.length > 0), espera); return p;
  }
  const ficha = async (p: any, id: number) => { await p.evaluate((id: number) => { (window as any).__painel.closeSheet(); const b = document.createElement("button"); b.dataset.pol = String(id); document.body.append(b); b.click(); b.remove(); }, id); await p.waitForSelector("#layer .nv-f"); };
  const foto = async (p: any, n: string) => { if (FOTOS) { await p.waitForTimeout(500); await p.screenshot({ path: join(FOTOS, n + ".png") }); } };
  const regs = async () => (await env.DB.prepare("SELECT tipo, cliente, fone, texto FROM crm_registros ORDER BY criado_em").all()).results;

  beforeAll(async () => {
    ({ env, fim } = await ambiente({ SETUP_TOKEN: "codigo-de-instalacao-teste", OLIST_TOKEN: "simulado" })); await importar(env, JSON.parse(readFileSync(resolve(__dirname, "./amostra/dados.json"), "utf8")), "teste"); nav = await chromium.launch();
    await worker.fetch(new Request(BASE + "/api/admin/instalar", { method: "POST", headers: J, body: JSON.stringify({ setup: "codigo-de-instalacao-teste", nome: "Dono", email: "d@exemplo.com", senha: "Senha-forte-123" }) }), env);
    const r = await worker.fetch(new Request(BASE + "/api/admin/entrar", { method: "POST", headers: J, body: JSON.stringify({ email: "d@exemplo.com", senha: "Senha-forte-123" }) }), env); cookie = r.headers.get("Set-Cookie")!.split(";")[0];
    // só o celular, no cadastro ligado: é o caso de quase toda venda do PDV
    await env.DB.prepare("INSERT INTO olist_contatos (olist_id, nome, tipo, celular, detalhe_ok, lido_em) VALUES (501,'CAMILA EXEMPLO','F','(81) 98888-0001',1,'x')").run();
    await venda(8801, "CAMILA EXEMPLO", 27970, { contato: 501 }); await venda(8802, "Consumidor final", 8990); await venda(8803, "CAMILA EXEMPLO", 5000, { contato: 501, semItens: true });
    await venda(8804, "CAMILA EXEMPLO", 5000, { contato: 501, sit: "Cancelado" }); await venda(8805, "CAMILA EXEMPLO", 28870, { contato: 501, sit: "Em aberto", origem: 0 }); await venda(8806, "Sem Celular", 28870, { forma: "credito" });
  }, 90_000);
  afterAll(async () => { await nav?.close(); await fim?.(); });

  it("a mensagem sai certa, abre a conversa do cliente e só o Enviei anota", async () => {
    const p = await abrir(); await ficha(p, 8801); await foto(p, "c1-venda");
    expect(await p.locator("#layer .st-f [data-cmp]").innerText()).toBe("Enviar comprovante"); expect(await p.locator("#layer .st-m").innerText()).toContain("Editar no Olist");
    await p.click("#layer [data-cmp]"); await foto(p, "c2-mensagem"); const [d, m, a] = [HOJE.slice(8), HOJE.slice(5, 7), HOJE.slice(0, 4)];
    const href = await p.getAttribute('#layer a[data-cmp^="zap|"]', "href"), u = new URL(href); expect(u.pathname).toBe("/5581988880001");
    expect(u.searchParams.get("text")!.replace(/\u00a0/g, " ")).toBe(`Oi, Camila! Obrigado pela compra na *Dr. Giga Suplementos*. Aqui está o seu comprovante:\n\n*Venda nº 8801*\n${d}/${m}/${a}, às 10:12\n\n2x Creatina 100% 300g: R$ 139,80\n1x Pré-treino <Uva>: R$ 149,90\n\nDesconto: − R$ 10,00\n*Total: R$ 279,70*\nPagamento: Pix\n\nEste comprovante não é nota fiscal. Se precisar da nota, é só pedir por aqui.`);
    expect(await p.innerText("#layer .cmp-z")).toContain("Pré-treino <Uva>");
    // Copiar só copia: o WhatsApp continua à vista e a pergunta não aparece
    await p.click('#layer [data-cmp^="cop|"]'); await p.waitForFunction(() => /Mensagem copiada/.test(document.body.innerText)); await foto(p, "c2b-copiou"); expect(await p.evaluate(() => navigator.clipboard.readText())).toBe(u.searchParams.get("text"));
    expect((await p.locator("#layer .st-f .btn").allInnerTexts()).map((t: string) => t.trim())).toEqual(["Abrir WhatsApp"]); expect(await p.locator('#layer [data-cmp^="ok|"]').count()).toBe(0);
    const [nova] = await Promise.all([p.context().waitForEvent("page"), p.click('#layer a[data-cmp^="zap|"]')]); expect(nova.url()).toContain("5581988880001"); await nova.close();
    await p.waitForSelector('#layer [data-cmp^="ok|"]'); await foto(p, "c3-volta"); expect(await regs()).toEqual([]);
    // na pergunta dá para abrir o WhatsApp de novo, e ela continua na tela; sem "Enviei" nada fica anotado
    const [outra] = await Promise.all([p.context().waitForEvent("page"), p.click('#layer .st-f a[data-cmp^="zap|"]')]); expect(outra.url()).toContain("5581988880001"); await outra.close(); await p.waitForTimeout(500);
    expect((await p.locator("#layer .st-f .btn").allInnerTexts()).map((t: string) => t.trim())).toEqual(["Abrir de novo", "Enviei"]); expect(await regs()).toEqual([]);
    await p.click('#layer [data-cmp^="ok|"]'); await p.waitForSelector("#layer .cmp-a.ok"); expect(await p.innerText("#layer .cmp-a.ok")).toMatch(/Comprovante enviado\s*Hoje, /); expect(await p.locator("#layer .st-f [data-cmp]").innerText()).toBe("Enviar de novo"); await foto(p, "c4-enviado");
    // conversa não conta no descanso das promoções; o registro cai no cadastro certo
    await expect.poll(regs).toEqual([{ tipo: "conversa", cliente: expect.stringContaining("501"), fone: "88880001", texto: "Comprovante da venda nº 8801" }]);
    await p.close();
  }, 60_000);
  it("em outro aparelho a venda já aparece como enviada, e a ficha do cliente mostra", async () => {
    const p = await abrir({ width: 1366, height: 768 }); await p.waitForFunction(() => (window as any).__painel.S.crm?.length); await ficha(p, 8801); expect(await p.locator("#layer .cmp-a.ok").count()).toBe(1); await foto(p, "c5-pc");
    await p.click("#layer [data-cmp]"); await p.waitForSelector("#layer .cmp-z"); await foto(p, "c6-pc-mensagem"); await p.click("#layer .shbk"); await p.waitForSelector("#layer .nv-f");
    await p.click("#layer [data-olmais]"); await p.click('#layer [data-pult]'); await p.click("#layer [data-pficha]"); await p.waitForSelector("#layer .crmtl"); expect(await p.innerText("#layer")).toContain("Comprovante da venda nº 8801"); await foto(p, "c7-ficha"); await p.close();
  }, 60_000);
  it("internet lenta: a venda já enviada não parece nunca enviada, e a tela se corrige quando o histórico chega", async () => {
    crm.ms = 5000; const p = await abrir(undefined, false), t = () => p.innerText("#layer .sheet [role=dialog]");
    try {
      await ficha(p, 8801); expect(await t()).toContain("Conferindo se este comprovante já foi enviado"); expect(await p.locator("#layer .st-f .btn.p").count()).toBe(0);
      await p.click("#layer [data-cmp]"); expect(await t()).toContain("Conferindo se este comprovante"); await foto(p, "c9-conferindo"); await p.click("#layer .shbk"); await p.waitForSelector("#layer .nv-f");
      await p.waitForSelector("#layer .cmp-a.ok"); expect(await p.locator("#layer .st-f [data-cmp]").innerText()).toBe("Enviar de novo"); // sozinha, sem fechar e abrir
      await p.click("#layer [data-cmp]"); expect(await t()).toMatch(/Este comprovante já foi enviado\s*Hoje, /); await foto(p, "c10-ja-enviado"); await p.close();
      const q = await abrir(undefined, false); await ficha(q, 8801); await q.click("#layer [data-cmp]"); await q.waitForSelector("#layer [data-cmpv] .cmp-a.ok"); await q.close(); // o mesmo com a mensagem aberta
    } finally { crm.ms = 0; }
    crm.falha = true; try { const q = await abrir(undefined, false); await q.waitForFunction(() => (window as any).__painel.S.crmFalhou); await ficha(q, 8801); expect(await q.innerText("#layer")).toContain("O histórico não carregou."); await q.close(); } finally { crm.falha = false; }
  }, 60_000);
  it("sem cliente, sem celular, sem os produtos, cancelada ou ainda em aberto: não oferece enviar", async () => {
    const p = await abrir(), bt = () => p.locator("#layer .st-f [data-cmp]").count();
    await ficha(p, 8802); expect(await bt()).toBe(0); expect(await p.innerText("#layer")).toContain("Venda sem cliente."); await foto(p, "c8-sem-cliente");
    await ficha(p, 8806); expect(await bt()).toBe(0); expect(await p.innerText("#layer")).toContain("Cliente sem celular."); await p.click("#layer [data-olmais]"); await p.click("#layer [data-pcomp]"); expect(await p.innerText("#layer .cp-t")).toContain("Pagamento: Cartão de crédito"); expect(await p.locator("#layer .am [data-cmp], #layer .am a[href*='wa.me']").count()).toBe(0); // e-mail e copiar continuam
    await ficha(p, 8803); expect(await bt()).toBe(0); expect(await p.innerText("#layer")).toContain("quando os produtos chegarem");
    for (const id of [8804, 8805]) { await ficha(p, id); expect(await bt(), String(id)).toBe(0); expect(await p.locator("#layer .cmp-a").count()).toBe(0); expect(await p.locator("#layer .st-f a.p").innerText()).toBe("Editar no Olist"); }
    await p.close(); expect(erros).toEqual([]);
  }, 60_000);
});
