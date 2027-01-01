// Tela CRM > Avaliações (27/12) no navegador, com o servidor imitado. Rode antes: ./montar-painel.sh
// As regras do servidor (quem pode avaliar, fotos, o que vai à loja) estão em avaliacoes.test.ts.
import { describe, it, expect, beforeAll, afterAll } from "vitest";
import { createRequire } from "node:module";
import { readFileSync, existsSync } from "node:fs";
import { resolve } from "node:path";
const { chromium } = createRequire(import.meta.url)("playwright");
const PUB = resolve(__dirname, "../publico"), BASE = "https://drgiga-plataforma.teste";
const DADOS = JSON.parse(readFileSync(resolve(__dirname, "./amostra/dados.json"), "utf8")), pronto = existsSync(resolve(PUB, "painel/index.html"));
let nav: any;
beforeAll(async () => { if (pronto) nav = await chromium.launch(); });
afterAll(async () => { await nav?.close(); });

const av = (id: number, nota: number, x: any = {}) => ({ id, pedido: 1000 + id, produtoId: 7, produto: "Whey 2W / Byopure", sabor: "Chocolate", nota, texto: "Bom <b>mesmo</b>", cliente: "Ana <i>Lima</i>", nome: "Ana L.", telefone: "81988887777", situacao: "pendente", resposta: "", em: "2026-12-20T12:00:00Z", fotos: [], ...x });
async function abrir(largura = 390) {
  const R = { dias: 7, foto: true, cupom: "", produto: true, cartoes: true, inicio: true, titulo: "Quem comprou, aprovou", mensagem: "Oi, {nome}! {link}", email: false, emailTexto: "Conte o que achou." };
  const s: any = { regras: R, padrao: { ...R, mensagem: "Original {link}" }, itens: [av(1, 5), av(2, 2, { fotos: [4] }), av(3, 4, { situacao: "aprovada" })], mandou: [], foi: "",
    pedir: [{ id: "DG1005", numero: 1005, cliente: "Beto Reis", telefone: "81977776666", chegou: "2026-12-10T12:00:00Z", produto: "Creatina", produtoId: 9, quantos: 2 }] };
  const ctx = await nav.newContext({ viewport: { width: largura, height: 844 }, serviceWorkers: "block" }), p = await ctx.newPage(), erros: string[] = [];
  p.on("pageerror", (e: any) => erros.push(String(e))); p.on("dialog", (d: any) => void d.accept().catch(() => {}));
  await ctx.route("**/*", async (r: any) => {
    const u = new URL(r.request().url()), m = r.request().method(), j = (x: any, status = 200) => r.fulfill({ status, contentType: "application/json", body: JSON.stringify(x) }).catch(() => {});
    if (u.hostname === "wa.me") { s.foi = u.href; return r.fulfill({ body: "zap" }); }
    if (u.origin !== BASE) return r.abort();
    const c = u.pathname, b = m === "GET" ? null : JSON.parse(r.request().postData() || "{}");
    if (c.startsWith("/api/admin/avaliacoes") && b) s.mandou.push([m, c.slice(21), b]);
    if (c === "/api/admin/avaliacoes") { const ok = s.itens.filter((a: any) => a.situacao === "aprovada"); return j({ regras: s.regras, padrao: s.padrao, emailPronto: true, itens: s.itens, pedir: s.pedir, media: ok.length ? ok.reduce((t: number, a: any) => t + a.nota, 0) / ok.length : null }); }
    if (c === "/api/admin/avaliacoes/regras") { if (!b.mensagem.includes("{link}")) return j({ erro: "A mensagem precisa ter {link}." }, 400); s.regras = b; return j({ regras: b }); }
    if (c.startsWith("/api/admin/avaliacoes/convite/")) { if (b.marcar) s.pedir = []; return j({ link: "https://loja/avaliar/?c=x", mensagem: "Oi, Beto!", whatsapp: "5581977776666" }); }
    if (c === "/api/admin/avaliacoes/teste") return j({ ok: true, para: "dono@exemplo.com" });
    const id = c.match(/^\/api\/admin\/avaliacoes\/(\d+)$/)?.[1];
    if (id) { const a = s.itens.find((x: any) => x.id === Number(id)); a.situacao = ({ aprovar: "aprovada", recusar: "recusada" } as any)[b.acao] ?? a.situacao; if (b.resposta !== undefined) a.resposta = b.resposta; return j({ ok: true }); }
    if (c === "/api/admin/eu") return j({ nome: "Dono", email: "dono@exemplo.com", papel: "dono" });
    if (c === "/api/admin/config") return j({ config: DADOS.config, publicar: true });
    if (c === "/api/admin/produtos") return j({ itens: [], categorias: [] });
    if (c === "/api/admin/pedidos") return j({ itens: [{ id: "DG1009", numero: 1009, situacao: "retirado", pagamento_forma: "pix", pagamento_status: "pago", parcelas: 1, entrega: "retirada", endereco: null, subtotal: 1000, desconto: 0, desconto_pix: 0, frete: 0, total: 1000, nome: "Caio Dias", telefone: "81966665555", criado_em: "2026-12-20T12:00:00Z", itens: [] }], situacoes: {}, agora: new Date().toISOString() });
    if (c.startsWith("/api/")) return j({ itens: [] });
    const f = resolve(PUB, "." + (c.endsWith("/") ? c + "index.html" : c));
    return existsSync(f) ? r.fulfill({ path: f }) : r.fulfill({ status: 404, body: "" });
  });
  await p.goto(BASE + "/painel/"); await p.waitForSelector("#rl-faixa");
  return { p, s, erros, fim: () => ctx.close() };
}
const texto = (p: any) => p.locator("#main").innerText();

describe.skipIf(!pronto)("tela Avaliações", () => {
  it("a linha no fim do CRM conta e abre; aprova direto, responde e aprova a nota baixa, tira da loja; nada do cliente vira código na tela", async () => {
    const { p, s, erros, fim } = await abrir();
    await p.click("#bot [data-go=crm]"); await expect.poll(() => p.locator('#main .crmmais [data-go="avaliacoes"]').innerText()).toContain("2 para aprovar");
    await p.click('#main .crmmais [data-go="avaliacoes"]'); await p.waitForSelector("[data-avok]"); expect(await p.locator("#bot [data-go=crm].on").count()).toBe(1);
    expect(await texto(p)).toContain("Bom <b>mesmo</b>"); expect(await texto(p)).toContain("Ana <i>Lima</i>"); expect(await p.locator("text=Nota baixa: vale responder").count()).toBe(1);
    expect(await p.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBeLessThanOrEqual(0);
    await p.click("#main [data-avok='1']"); await expect.poll(() => p.locator("#main [data-avok]").count()).toBe(1); expect(s.mandou.at(-1)).toEqual(["POST", "/1", { acao: "aprovar" }]);
    await p.click("[data-avver='2']"); await p.fill("#avR", "Desculpe!"); await p.click("#layer [data-avok='2']"); await expect.poll(() => p.locator("#main [data-avok]").count()).toBe(0);
    expect(s.mandou.at(-1)).toEqual(["POST", "/2", { acao: "aprovar", resposta: "Desculpe!" }]); expect(await p.evaluate(() => (window as any).__painel.S.aval.length)).toBe(0);
    await p.click("[data-avaba=aprovada]"); await p.click("#main [data-avver='3']"); await p.click("#layer [data-avnao='3']"); await expect.poll(() => s.itens[2].situacao).toBe("recusada");
    await p.waitForSelector("[data-avaba=recusada]"); expect(erros).toEqual([]); await fim();
  }, 30_000);
  it("pede pelo WhatsApp com número e mensagem, e a pessoa sai da lista; quem não quer mensagem não tem botão", async () => {
    const { p, s, erros, fim } = await abrir(); await p.waitForTimeout(300);
    await p.evaluate(() => { const P = (window as any).__painel; P.S.cl = [{ id: 1, nome: "Beto", cel: "(81) 97777-6666", optout: true }]; P.go("avaliacoes", ""); }); await p.click("[data-avaba=pedir]");
    expect(await p.locator("[data-avpede]").count()).toBe(0); expect(await texto(p)).toContain("Pediu para não receber mensagem");
    await p.evaluate(() => { const P = (window as any).__painel; P.S.cl = []; P.render(); });
    await p.click("[data-avpede]"); await expect.poll(() => s.foi).toBe("https://wa.me/5581977776666?text=Oi%2C%20Beto!"); expect(s.mandou.at(-1)).toEqual(["POST", "/convite/DG1005", { marcar: true, enviou: true }]);
    expect(erros).toEqual([]); await fim();
  }, 30_000);
  it("pedido retirado tem o botão de pedir; copiar o link não conta como pedido feito", async () => {
    const { p, s, erros, fim } = await abrir(); await p.waitForTimeout(300); await p.evaluate(() => (window as any).__painel.pedSheet(1009));
    await p.click("#layer [data-avlink]"); await expect.poll(() => s.mandou.at(-1)).toEqual(["POST", "/convite/DG1009", { marcar: false }]); expect(await p.locator("#layer [data-avpede='DG1009']").count()).toBe(1);
    expect(erros).toEqual([]); await fim();
  }, 30_000);
  it("ajustes: salva tudo, mostra o erro do servidor sem perder o texto e volta à mensagem original (no computador também)", async () => {
    const { p, s, erros, fim } = await abrir(1280); await p.click("#side [data-go=avaliacoes]"); await p.click("[data-avaj]");
    await p.fill("#avM", "sem link"); await p.click("[data-avajok]"); await expect.poll(() => p.locator("body").innerText()).toContain("A mensagem precisa ter {link}."); expect(await p.inputValue("#avM")).toBe("sem link");
    await p.click("[data-avpad]"); await p.selectOption("#avD", "10"); await p.locator("#avI").uncheck({ force: true }); await p.fill("#avT", "Clientes contam");
    expect(await p.locator("#avE").isChecked()).toBe(false); await p.click("[data-avtst]"); await expect.poll(() => p.locator("body").innerText()).toContain("Teste enviado para dono@exemplo.com");
    await p.locator("#avE").check({ force: true }); await p.fill("#avX", "Gostou?"); await p.click("[data-avajok]");
    await expect.poll(() => s.regras).toEqual({ dias: 10, foto: true, cupom: "", mensagem: "Original {link}", produto: true, cartoes: true, inicio: false, titulo: "Clientes contam", email: true, emailTexto: "Gostou?" });
    await expect.poll(() => p.locator("#layer [role=dialog]").count()).toBe(0); expect(erros).toEqual([]); await fim();
  }, 30_000);
});
