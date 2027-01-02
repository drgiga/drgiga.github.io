// Separar bipando (Fernando, 02/01/2027): etapas, código de barras, SKU, à mão, etiqueta travada, cartão do cliente e etiquetas. Pedidos inventados.
import { execFileSync } from "node:child_process";
import { Est } from "../src/estado-sync";
import { aplicarOlistV2 } from "../src/olist-v2";
import { describe, it, expect, beforeAll, afterAll } from "vitest";
import { createRequire } from "node:module";
import { readFileSync, existsSync } from "node:fs";
import { resolve } from "node:path";
import { ambiente } from "./ambiente";
import worker from "../src/index";
import { importar } from "../src/catalogo";

const { chromium } = createRequire(import.meta.url)("playwright");
const PUB = resolve(__dirname, "../publico"), BASE = "https://painel.teste", J = { "Content-Type": "application/json", Origin: BASE };
const dados = JSON.parse(readFileSync(resolve(__dirname, "./amostra/dados.json"), "utf8")), ativos = dados.produtos.filter((p: any) => p.at !== false), prod = ativos.find((p: any) => !p.v?.length), sab = ativos.find((p: any) => p.v?.length >= 3), outro = ativos.filter((p: any) => !p.v?.length)[1];
const FOTOS = process.env.FOTOS;
let env: any, fim: any, nav: any, dono = "", ana = ""; const erros: string[] = [];
const entrar = async (email: string) => (await worker.fetch(new Request(BASE + "/api/admin/entrar", { method: "POST", headers: J, body: JSON.stringify({ email, senha: "Senha-forte-123" }) }), env)).headers.get("Set-Cookie")!.split(";")[0];
const enviar = async (x: any) => { const r = await worker.fetch(new Request(BASE + "/api/pedido/site", { method: "POST", headers: { "Content-Type": "text/plain", Origin: "https://drgiga.github.io", "CF-Connecting-IP": "1.1.1.1" }, body: JSON.stringify({ name: "Maria Exemplo", phone: "(81) 98888-1234", discountCents: 0, pixDiscountCents: 0, shippingFeeCents: 0, ...x }) }), env); expect(r.status).toBe(200); return (await r.json()) as any; };
const L = (p: any, qty = 1, flavor: string | null = null) => ({ productId: Number(p.id), flavor, qty, unitCents: 5000, name: p.n, sku: p.sku });
const novo = async (ref: string, phone: string, items: any[], x: any = {}) => { const t = items.reduce((a, i) => a + i.qty * i.unitCents, 0); const r = await enviar({ ref, phone, delivery: "retirada", paymentMethod: "dinheiro", subtotalCents: t, totalCents: t, items, ...x }); if (FOTOS) await env.DB.prepare("UPDATE pedidos SET aviso=NULL").run(); return r; };
const req = (m: string, u: string, b: any, cookie: string) => worker.fetch(new Request(BASE + u, { method: m, headers: { ...J, Cookie: cookie }, body: JSON.stringify(b) }), env);
const mudar = async (cookie: string, id: string, para: string) => (await worker.fetch(new Request(BASE + `/api/admin/pedidos/${id}/situacao`, { method: "POST", headers: { ...J, Cookie: cookie }, body: JSON.stringify({ para }) }), env)).json() as any;
async function abrir(cookie: string, tela = "pedidos", viewport = { width: 390, height: 844 }, camera = false) {
  const p = await (await nav.newContext({ viewport, deviceScaleFactor: FOTOS ? 2 : 1 })).newPage();
  if (camera || FOTOS) await p.addInitScript(() => { // câmera de mentira: filma o desenho que o teste puser em window.__filma
    const cv = document.createElement("canvas"); cv.width = 1280; cv.height = 960; const g = cv.getContext("2d")!, st: any[] = []; (window as any).__trilhas = st;
    setInterval(() => { const o = (window as any).__filma, x = Math.random() * 3; g.fillStyle = "#6b6f78"; g.fillRect(0, 0, 1280, 960); if (!o) return; g.save(); g.translate(x, 0); g.fillStyle = "#fff"; g.fillRect(330, 330, 620, 300); g.fillStyle = "#000"; g.font = "30px Arial"; g.textAlign = "center"; g.fillText(o.nome, 640, 375); g.drawImage(o.img, 390, 395, 500, 170); g.fillText(o.cod, 640, 610); g.restore(); }, 60);
    Object.defineProperty(navigator, "mediaDevices", { value: { getUserMedia: async () => { const s = (cv as any).captureStream(20); st.push(...s.getTracks()); return s; } } });
    (window as any).__poe = async (cod: string, nome: string) => { const b = (window as any).__painel.BIP.barras(cod).replace("<svg", '<svg xmlns="http://www.w3.org/2000/svg" width="1000" height="340"').replace(/style="[^"]*"/, ""); const i = new Image(); i.src = "data:image/svg+xml," + encodeURIComponent(b); await i.decode(); (window as any).__filma = { img: i, cod, nome }; };
  }); p.setDefaultTimeout(8000); p.on("pageerror", (e: any) => erros.push(String(e)));
  await p.route("**/*", async (rt: any) => {
    const q = rt.request(), u = new URL(q.url()); if (u.origin !== BASE) { if (FOTOS && /webp|jpe?g|png/.test(u.pathname)) return rt.fulfill({ status: 200, contentType: "image/webp", body: execFileSync("curl", ["-sL", u.origin + u.pathname]) }); return rt.fulfill({ status: 404, body: "" }); }
    if (u.pathname.startsWith("/painel/")) { const f = resolve(PUB, "." + (u.pathname.endsWith("/") ? u.pathname + "index.html" : u.pathname)); return existsSync(f) ? rt.fulfill({ body: readFileSync(f), contentType: f.endsWith(".js") ? "application/javascript" : f.endsWith(".html") ? "text/html; charset=utf-8" : "application/octet-stream" }) : rt.fulfill({ status: 404, body: "" }); }
    const s = await worker.fetch(new Request(q.url(), { method: q.method(), headers: { ...q.headers(), Cookie: cookie }, body: q.postData() ?? undefined }), env);
    await rt.fulfill({ status: s.status, headers: Object.fromEntries(s.headers), body: Buffer.from(await s.arrayBuffer()) });
  });
  await p.goto(BASE + "/painel/#" + tela); await p.waitForFunction(() => (window as any).__painel?.S.pedidos.length && (window as any).__painel.S.pedidos.every((x: any) => x.real) && !document.body.classList.contains("rl-abrindo")); return p;
}
beforeAll(async () => {
  ({ env, fim } = await ambiente({ SETUP_TOKEN: "codigo-de-instalacao-teste" })); await importar(env, dados, "teste"); nav = await chromium.launch();
  await worker.fetch(new Request(BASE + "/api/admin/instalar", { method: "POST", headers: J, body: JSON.stringify({ setup: "codigo-de-instalacao-teste", nome: "Dono Exemplo", email: "d@exemplo.com", senha: "Senha-forte-123" }) }), env);
  await env.DB.prepare("INSERT INTO admins (email, nome, senha_hash, papel, ativo, criado_em) SELECT 'ana@exemplo.com', 'Ana Exemplo', senha_hash, 'completo', 1, criado_em FROM admins").run();
  await env.DB.batch([env.DB.prepare("UPDATE produtos SET estoque=0"), env.DB.prepare("UPDATE variacoes SET estoque=0"), env.DB.prepare("UPDATE produtos SET ean=NULL"), env.DB.prepare("UPDATE variacoes SET ean=NULL"), env.DB.prepare("UPDATE produtos SET ean='7891000000015', estoque=9 WHERE id=?").bind(Number(prod.id)), env.DB.prepare("UPDATE produtos SET estoque=9 WHERE id=?").bind(Number(outro.id)),
    ...sab.v.slice(0, 3).map((v: any, i: number) => env.DB.prepare("UPDATE variacoes SET ean=?, sku=?, estoque=5 WHERE produto_id=? AND rotulo=?").bind(["7891000000022", "7891000000039", "7891000000039"][i], sab.sku + "-" + (i + 1), Number(sab.id), v.l))]);
  dono = await entrar("d@exemplo.com"); ana = await entrar("ana@exemplo.com");
}, 60_000);
afterAll(async () => { await nav?.close(); await fim?.(); expect(erros).toEqual([]); });


const ENT = { delivery: "entrega", address: { cep: "54430-050", street: "Rua Exemplo", number: "10", neighborhood: "Candeias", city: "Jaboatão dos Guararapes", state: "PE" } };
const foto = async (p: any, n: string) => { if (FOTOS) { await p.evaluate(() => { const t: any = document.querySelector("#toast,.toast"); if (t) t.style.visibility = "hidden"; }); await p.waitForTimeout(900); await p.screenshot({ path: `${FOTOS}/${n}.png` }); } };
const ficha = async (p: any, n: number) => { await p.evaluate((x: number) => (window as any).__painel.pedSheet(x), n); await p.waitForSelector("#layer .bp-e"); };
const txt = (p: any) => p.innerText("#layer");
const agoraNao = async (p: any) => { await p.waitForSelector('#layer [aria-label="Tudo conferido"]'); expect(await p.locator(".jc-atras .jc-f").count()).toBe(1); expect(await p.locator(".jc-atras .st-f").count()).toBe(0); await p.click("#layer [data-jcnao]"); await p.waitForSelector("#layer .st-h.ok"); };
const bipa = async (p: any, c: string) => { await p.fill("#camIn", c); await p.press("#camIn", "Enter"); };
const etapas = (p: any) => p.evaluate(() => [...document.querySelectorAll("#layer .bp-e>div button")].map((b: any) => b.innerText.trim() + (b.className ? ":" + b.className : "")));

describe.skipIf(!existsSync(resolve(PUB, "painel/index.html")))("separar bipando", () => {
  it("bipe certo, sabor errado, produto de fora, código repetido, SKU e etiqueta", async () => {
    const a = await novo("7901", "(81) 98888-0101", [L(prod, 2), L(sab, 1, sab.v[0].l), L(outro)], ENT), b = await novo("7902", "(81) 98888-0102", [L(sab, 1, sab.v[1].l)]);
    const p = await abrir(dono); await ficha(p, a.numero);
    expect(await etapas(p)).toEqual(["Na entrega:w", "Separando:p", "Separado", "Na rua", "Entregue"]); await foto(p, "bp1-novo");
    await p.click('#layer [data-bptrava]'); expect(await txt(p)).toContain("ainda não foi separado"); await p.click(`#layer .sfoot [data-setst="${a.numero}|1"]`); await p.click(`[data-dost="${a.numero}|1"]`); await p.waitForSelector("#layer .st-h.az");
    expect(await txt(p)).toContain("0 de 4 conferidos"); expect(await etapas(p)).toEqual(["Na entrega:w", "Separando:a", "Separado:p", "Na rua", "Entregue"]); await foto(p, "bp2-separando");
    // sem conferir, não sai nem imprime a etiqueta
    await p.click(`#layer .bp-e [data-setst="${a.numero}|2"]`); expect(await txt(p)).toContain("Faltam conferir 4 produtos"); expect(await p.locator("[data-dost]").count()).toBe(0); await p.click("#layer [data-jcnao]");
    await p.click("#layer [data-pmais]"); await p.click("#layer [data-pimp]"); expect(await p.innerText("#printArea")).toContain("SEPARAR"); expect(await p.innerText("#printArea")).not.toContain("Rua Exemplo");
    await ficha(p, a.numero); await p.click("#layer [data-bplista]"); expect(await p.innerText("#printArea")).toContain("Separar ·"); await foto(p, "bp3-lista"); await p.click(`#layer [data-ped="${a.numero}"]`);
    await p.click(`#layer .jc-r [data-bipa]`); await bipa(p, "7891000000015"); expect(await txt(p)).toMatch(/Certo![\s\S]*1 de 2\. Falta bipar mais 1/); await foto(p, "bp4-certo");
    await bipa(p, "7891000000015"); expect(await p.innerText("#bpN")).toBe("2 de 4 conferidos"); await bipa(p, "7891000000015"); expect(await txt(p)).toContain("Este já está completo"); expect(await p.innerText("#bpN")).toBe("2 de 4 conferidos");
    // repetido em dois sabores que não são os do pedido: é errado de qualquer jeito, sem perguntar
    await bipa(p, "7891000000039"); expect(await txt(p)).toMatch(/errad[oa]/); expect(await txt(p)).toContain(sab.v[0].l); await foto(p, "bp5-errado"); await bipa(p, sab.sku); expect(await txt(p)).toContain("Qual está na sua mão?"); await bipa(p, "1234567890128"); expect(await txt(p)).toContain("não está em nenhum produto"); expect(await p.innerText("#bpN")).toBe("2 de 4 conferidos");
    await bipa(p, "7891000000022"); expect(await p.innerText("#bpN")).toBe("3 de 4 conferidos");
    // sem código de barras: pelo SKU, sem mostrar qual é
    await p.click(`#layer [data-bpi="${a.numero}|2"]`); expect(await txt(p)).not.toContain(outro.sku); await foto(p, "bp6-sku"); await p.fill("#bpS", "ERRADO"); await p.click("[data-bps]"); expect(await p.innerText("#bpE")).toContain("não é deste produto");
    await p.fill("#bpS", outro.sku.toLowerCase()); await p.press("#bpS", "Enter"); await agoraNao(p); expect(await txt(p)).toMatch(/Separado[\s\S]*4 de 4 conferidos[\s\S]*3 bipados, 1 pelo SKU, por Dono/);
    expect(await etapas(p)).toEqual(["Na entrega:w", "Separando:f", "Separado:a", "Na rua:p", "Entregue"]); await p.waitForTimeout(500); await foto(p, "bp7-separado");
    await expect.poll(async () => (await env.DB.prepare("SELECT nota FROM pedido_eventos WHERE pedido_id=? ORDER BY id DESC LIMIT 1").bind(a.id).first()).nota).toBe("Produtos conferidos: 3 bipados; 1 pelo SKU");
    // outro aparelho vê a mesma conferência
    await expect.poll(async () => JSON.parse((await env.DB.prepare("SELECT valor FROM painel_estado WHERE chave='pedBip'").first())?.valor ?? "{}")[a.numero]?.c, { timeout: 8000 }).toEqual({ 0: { b: 2 }, 1: { b: 1 }, 2: { s: 1 } });
    const q = await abrir(ana); await ficha(q, a.numero); expect(await txt(q)).toContain("4 de 4 conferidos"); await q.context().close();
    // etiqueta liberada; depois de imprimir, o botão azul passa a ser a saída
    await p.evaluate(() => { (window as any).print = () => {}; }); await p.click('#layer .jc-r [data-pimp]'); expect(await p.innerText("#printArea")).toContain("Rua Exemplo"); await p.click("[data-pbprint]"); await ficha(p, a.numero); expect(await p.innerText("#layer .jc-r .btn.p")).toBe("Saiu p/ entrega");
    // voltar etapa: a conferência recomeça e a etiqueta trava
    await p.click("#layer [data-bpz]"); await p.click("[data-bpzok]"); expect(await txt(p)).toContain("0 de 4 conferidos"); expect(await p.locator("#layer [data-bptrava]").count()).toBe(1);
    // código repetido: pergunta, e só conta o que foi escolhido. Na retirada são quatro etapas
    await mudar(dono, b.id, "separando"); await p.evaluate(() => (window as any).__painel.S.recarregarPedidos()); await ficha(p, b.numero); expect(await etapas(p)).toEqual(["Na retirada:w", "Separando:a", "Pronto:p", "Retirado"]);
    await p.click("#layer .jc-r [data-bipa]"); await bipa(p, "7891000000039"); expect(await txt(p)).toContain("Este código é de 2 produtos"); await foto(p, "bp8-repetido"); await p.click(`#layer [data-bpq="${sab.sku}|2|b"]`); expect(await txt(p)).toContain("Você pegou"); expect(await p.innerText("#bpN")).toBe("0 de 1 conferidos");
    await bipa(p, "7891000000039"); await p.click(`#layer [data-bpq="${sab.sku}|1|b"]`); await agoraNao(p); await foto(p, "bp9-retirada");
    await p.context().close();
  }, 90_000);
  it("à mão fica anotado, cartão do cliente abre a ficha em Dados, lote não passa sem conferir, etiquetas e desligar", async () => {
    const a = await novo("7903", "(81) 98888-0103", [L(outro, 3)]); await mudar(dono, a.id, "separando"); const p = await abrir(dono); await p.waitForFunction(() => !(window as any).__painel.S.clEst); await ficha(p, a.numero);
    await p.click("#layer [data-bpcli]"); await p.waitForSelector("#layer .cjn"); expect(await txt(p)).toContain("Cadastro"); await foto(p, "bp10-cliente"); await p.click(`#layer .sh [data-ped="${a.numero}"]`); await p.waitForSelector("#layer .bp-e");
    await p.evaluate((n: number) => { const P = (window as any).__painel; P.closeSheet(); P.S.psel = { [n]: 1 }; const b = document.createElement("button"); b.dataset.pbst = "next"; document.querySelector("#main")!.append(b); b.click(); b.remove(); }, a.numero); expect(await txt(p)).toContain("falta conferir os produtos"); await p.evaluate(() => { (window as any).__painel.S.psel = {}; });
    await ficha(p, a.numero); await p.click("#layer [data-bpi]"); await p.click("[data-bpm]"); expect(await txt(p)).toContain("3 unidades"); await foto(p, "bp11-mao"); await p.click("[data-bpmok]"); await agoraNao(p); expect(await txt(p)).toContain("3 à mão");
    await expect.poll(async () => (await env.DB.prepare("SELECT nota FROM pedido_eventos WHERE pedido_id=? ORDER BY id DESC LIMIT 1").bind(a.id).first()).nota).toContain("à mão 3x ");
    await p.click("#layer [data-bpi]"); await p.click("[data-bpx]"); expect(await txt(p)).toContain("0 de 3");
    await p.evaluate(() => { const P = (window as any).__painel; P.closeSheet(); P.S.pview = "produtos"; P.go("produtos"); }); await p.click("#main [data-bpetq]"); await p.waitForSelector("[data-bpeq]"); await foto(p, "bp12-etiquetas"); await p.click("[data-bpver]"); await foto(p, "bp13-folha"); expect(await p.locator("#printArea .bp-et svg").count()).toBeGreaterThan(0);
    // desligado: volta a marcar na tela e a imprimir direto
    await p.evaluate(() => { const P = (window as any).__painel; P.closeSheet(); P.go("mais"); }); await p.click("[data-bpcfg]"); await foto(p, "bp14-ajuste"); await p.click('[data-bpon="0"]'); await p.waitForFunction(() => (window as any).__painel.S.bipCfg?.on === false); await ficha(p, a.numero); expect(await p.locator("#layer [data-pck]").count()).toBe(1); expect(await p.locator("#layer [data-pimp]").count()).toBe(1); expect(await p.locator("#layer [data-bptrava],#layer [data-bipa]").count()).toBe(0);
    await p.evaluate(() => fetch("/api/admin/estado/pedBipCfg", { method: "PUT", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ valor: { on: true } }) })); await p.context().close();
  }, 60_000);
  it("chave dentro do pedido: só o dono, pergunta antes de desligar, guarda o que já foi bipado e continua de onde parou", async () => {
    const a = await novo("7924", "(81) 98888-0124", [L(prod, 2)]); await mudar(dono, a.id, "separando"); const p = await abrir(dono), cfg = (q: any) => q.evaluate(() => (window as any).__painel.S.bipCfg?.on);
    await ficha(p, a.numero); await p.click("#layer .jc-r [data-bipa]"); await bipa(p, "7891000000015"); await ficha(p, a.numero); expect(await txt(p)).toContain("1 de 2 conferidos");
    expect(await p.getAttribute("#layer .bp-ch", "aria-checked")).toBe("true"); await foto(p, "bp20-chave");
    await p.click("#layer .bp-ch"); expect(await txt(p)).toContain("Desligar a bipagem?"); await foto(p, "bp21-desligar"); await p.click("#layer [data-jcnao]"); expect(await cfg(p)).not.toBe(false);
    await p.click("#layer .bp-ch"); await p.click('#layer .sfoot [data-bpch]'); await p.waitForSelector('#layer .bp-ch[aria-checked="false"]'); expect(await p.locator("#layer [data-bptrava],#layer [data-bipa]").count()).toBe(0); expect(await p.locator("#layer [data-pimp]").count()).toBe(1); await foto(p, "bp22-desligada");
    // quem é da equipe não vê a chave e o servidor recusa; o texto da mensagem continua liberado
    const q = await abrir(ana); await ficha(q, a.numero); expect(await q.locator("#layer .bp-ch").count()).toBe(0);
    const put = (on: boolean) => q.evaluate((v: boolean) => fetch("/api/admin/estado/pedBipCfg", { method: "PUT", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ valor: { on: v, txt: "Oi" } }) }).then((r) => r.status), on);
    expect(await put(true)).toBe(403); expect(await put(false)).toBe(200);
    await q.evaluate(() => { const P = (window as any).__painel; P.closeSheet(); P.go("mais"); }); await q.click("[data-bpcfg]"); expect(await q.locator('[data-bpon="1"]').isDisabled()).toBe(true); await q.context().close();
    await p.click("#layer .bp-ch"); await p.waitForSelector('#layer .bp-ch[aria-checked="true"]'); expect(await txt(p)).toContain("1 de 2 conferidos");
    // depois de separado a chave segue ali; em pedido novo, não
    const b = await novo("7925", "(81) 98888-0125", [L(prod)]); await p.evaluate(() => (window as any).__painel.S.recarregarPedidos()); await ficha(p, b.numero); await p.waitForTimeout(100); expect(await p.locator("#layer .bp-ch").count()).toBe(0); await p.context().close();
    for (const x of [a, b]) await mudar(dono, x.id, "cancelado"); // devolve o estoque para os próximos testes
  }, 60_000);
  it("pergunta no centro: o pedido continua atrás, Não e tocar fora voltam para ele no mesmo lugar, Sim grava; etapa antes da hora avisa; Cancelar sempre pergunta", async () => {
    const a = await novo("7926", "(81) 98888-0126", [L(prod)], ENT), p = await abrir(dono), sit = async () => (await env.DB.prepare("SELECT situacao FROM pedidos WHERE id=?").bind(a.id).first()).situacao;
    await ficha(p, a.numero); expect(await p.innerText("#layer .jc-r .btn.p")).toBe("Separar"); expect((await p.locator("#layer .sfoot .btn").allInnerTexts())).toEqual(["Voltar", "Cancelar pedido"]);
    expect(await p.evaluate(() => getComputedStyle(document.querySelector("#layer .jc-r .btn.p")!).color)).toBe("rgb(255, 255, 255)"); await foto(p, "bp40-novo");
    // o ícone abre a mesma pergunta do botão
    for (const onde of ["#layer .bp-e>div [data-setst]", "#layer .jc-r [data-setst]"]) { await p.click(onde); expect(await txt(p)).toMatch(/Separar o pedido\?[\s\S]*passa para Separando[\s\S]*Sim\s*Não/); await p.click("#layer [data-jcnao]"); await p.waitForSelector("#layer .bp-e"); }
    await p.evaluate(() => { document.querySelector("#layer .sheet>div")!.scrollTop = 130; }); await p.waitForTimeout(60); await p.click("#layer .sfoot .jc-c"); expect(await txt(p)).toMatch(/Cancelar o pedido\?[\s\S]*Sim, cancelar o pedido\s*Não, manter/);
    expect(await p.evaluate(() => { const f = document.querySelector(".jc-atras") as any, d = document.querySelector("#layer .sheet>div")!.getBoundingClientRect(); return [f.inert, f.querySelectorAll("[data-setst],[id],[role]").length, f.firstElementChild.scrollTop, Math.abs(d.top + d.height / 2 - innerHeight / 2) < 2]; })).toEqual([true, 0, 130, true]); await foto(p, "bp41-cancelar");
    await p.mouse.click(8, 300); await p.waitForSelector("#layer .bp-e"); expect(await p.evaluate(() => [document.querySelector("#layer .sheet>div")!.scrollTop, document.querySelectorAll(".jc-atras").length])).toEqual([130, 0]); expect(await sit()).toBe("novo");
    await p.click("#layer [data-bpcedo]"); expect(await txt(p)).toContain("Falta conferir"); await foto(p, "bp42-cedo"); await p.keyboard.press("Escape"); await p.waitForSelector("#layer .bp-e"); await p.click("#layer [data-bpcedo]"); await p.goBack(); await p.waitForSelector("#layer .bp-e");
    await p.click("#layer .jc-r [data-setst]"); await foto(p, "bp43-separar"); await p.click("#layer [data-dost]"); await p.waitForSelector("#layer .jc-r [data-bipa]"); expect(await sit()).toBe("separando"); await p.waitForTimeout(250); expect(await p.locator(".jc-atras,.jc-sai").count()).toBe(0);
    await p.click("#layer .jc-r [data-bipa]"); await bipa(p, "7891000000015"); await p.waitForSelector('#layer [aria-label="Tudo conferido"]'); await foto(p, "bp44-tudo"); await p.click("#layer [data-pimp]"); expect(await p.innerText("#printArea")).toContain("Rua Exemplo"); expect(await p.locator(".jc-atras").count()).toBe(0);
    await ficha(p, a.numero); await p.click("#layer .sh [data-pmais]"); expect(await txt(p)).toContain("Compartilhar comprovante"); await p.click("#layer .sh .shbk"); await p.waitForSelector("#layer .bp-e"); await p.click("#layer .sfoot [data-close]"); expect(await p.locator(".sheet").count()).toBe(0);
    // celular estreito: nada sai da tela nem se sobrepõe
    await p.setViewportSize({ width: 320, height: 640 }); await ficha(p, a.numero); expect(await p.evaluate(() => { const b = [...document.querySelectorAll("#layer .jc-r>*,#layer .jc-f>*")].map((x) => x.getBoundingClientRect()); return b.every((r) => r.left >= 0 && r.right <= innerWidth) && b[0].right <= b[1].left + 1 || b[0].bottom <= b[1].top; })).toBe(true); await foto(p, "bp45-estreito");
    await p.context().close(); await mudar(dono, a.id, "cancelado");
  }, 60_000);
  it("lista compacta: nome cortado mostra o tamanho embaixo, sabor inteiro, quantidade na foto, SKU só fora da conferência", async () => {
    const longo = dados.produtos.find((x: any) => x.n.startsWith("Whey 2W Concentrado e Isolado 907g")), a = await novo("7927", "(81) 98888-0127", [L(prod, 2), L(sab, 1, sab.v[0].l), L(longo, 1, longo.v[0].l)], ENT), p = await abrir(dono); await p.setViewportSize({ width: 360, height: 800 }); await ficha(p, a.numero);
    const ver = () => p.evaluate(() => [...document.querySelectorAll("#layer .bp-i")].map((l: any) => { const c = l.getBoundingClientRect(), b = l.querySelector(".bp-v b"); return { q: l.querySelector("em").textContent, sku: l.querySelector(".bp-sk")?.textContent ?? "", tam: getComputedStyle(l.querySelector(".bp-tm") ?? document.body).display === "none" ? "" : l.querySelector(".bp-tm")?.textContent ?? "", v: b?.textContent ?? "", inteiro: !b || b.getBoundingClientRect().right <= c.right, alto: Math.round(c.height), dentro: c.right <= innerWidth }; }));
    const n = await ver(); expect(n.map((x: any) => x.q)).toEqual(["2", "1", "1"]); expect(n[1]).toMatchObject({ sku: `(${sab.sku}-1)`, v: sab.v[0].l, inteiro: true, dentro: true }); expect(n[2]).toMatchObject({ tam: "907g", v: longo.v[0].l, inteiro: true }); for (const x of n) expect(x.alto).toBeLessThan(76);
    await p.evaluate(() => { document.querySelector("#layer .sheet>div")!.scrollTop = 420; }); await foto(p, "bp50-lista");
    await mudar(dono, a.id, "separando"); await p.evaluate(() => (window as any).__painel.S.recarregarPedidos()); await ficha(p, a.numero); expect((await ver()).every((x: any) => !x.sku)).toBe(true); expect(await txt(p)).not.toContain(sab.sku); await p.evaluate(() => { document.querySelector("#layer .sheet>div")!.scrollTop = 470; }); await foto(p, "bp51-conferindo");
    // desligada a bipagem: marca com o toque, com o SKU à vista
    await p.evaluate((x: number) => { const P = (window as any).__painel; P.S.bipCfg = { on: false }; P.pedSheet(x); }, a.numero); await p.click("#layer [data-pck]"); expect(await p.getAttribute("#layer [data-pck]", "aria-checked")).toBe("true"); expect((await ver())[1].sku).toBe(`(${sab.sku}-1)`); await p.evaluate(() => { document.querySelector("#layer .sheet>div")!.scrollTop = 470; }); await foto(p, "bp52-desligada");
    await p.context().close(); await mudar(dono, a.id, "cancelado");
  }, 60_000);
  it("troca de sabor no meio da bipagem: parte do pedido, estoque dos dois, sabor que acabou fora da loja e aviso do Olist", async () => {
    const est = async (k: number) => (await env.DB.prepare("SELECT estoque FROM variacoes WHERE produto_id=? AND rotulo=?").bind(Number(sab.id), sab.v[k].l).first()).estoque;
    await env.KV.put("dono:estoque", "plataforma"); // o estoque mora no painel (sem Olist)
    await env.DB.batch([env.DB.prepare("UPDATE variacoes SET estoque=0, reservado=0 WHERE produto_id=?").bind(Number(sab.id)), ...[6, 5, 1].map((q, i) => env.DB.prepare("UPDATE variacoes SET estoque=?, preco=? WHERE produto_id=? AND rotulo=?").bind(q, i == 2 ? 6000 : 5000, Number(sab.id), sab.v[i].l))]);
    const a = await novo("7904", "(81) 98888-0104", [L(sab, 3, sab.v[0].l)]); await env.DB.prepare("UPDATE pedidos SET controla_estoque=1 WHERE id=?").bind(a.id).run(); await mudar(dono, a.id, "separando"); expect(await est(0)).toBe(3);
    const post = (b: any, rota = "troca") => req("POST", `/api/admin/pedidos/${a.id}/${rota}`, b, dono), base = { pos: 0, de: sab.v[0].l, para: sab.v[1].l, q: 1, aceitou: true };
    expect((await post({ ...base, aceitou: false })).status).toBe(400); expect((await post({ ...base, de: sab.v[1].l })).status).toBe(409); expect((await post({ ...base, para: "Inventado" })).status).toBe(409); expect((await post({ ...base, para: sab.v[2].l, q: 2 })).status).toBe(409); expect((await post({ ...base, q: 4 })).status).toBe(400); expect([await est(0), await est(1), await est(2)]).toEqual([3, 5, 1]);
    const p = await abrir(dono); await ficha(p, a.numero); await p.click("#layer .jc-r [data-bipa]"); await bipa(p, "7891000000022"); expect(await p.innerText("#bpN")).toBe("1 de 3 conferidos");
    await p.click("#layer [data-bpi]"); await foto(p, "bp20-acabou"); await p.click("[data-bptr]"); await p.waitForSelector("[data-bpto]"); expect(await p.locator("[data-bpto]").count()).toBe(2); expect(await txt(p)).toContain("10,00 a mais"); expect(decodeURIComponent(await p.getAttribute("#layer a.btn", "href"))).toContain("acabou o"); await foto(p, "bp21-sabores");
    await p.click('[data-bpto="0"]'); expect(await txt(p)).toContain("acabou mesmo?"); await foto(p, "bp22-confirma"); await p.click("[data-bptok]"); await p.waitForSelector("#bpN"); expect(await p.innerText("#bpN")).toBe("1 de 3 conferidos"); await foto(p, "bp23-trocado");
    // 2 trocados: o novo baixou 2; os 2 do antigo voltariam, mas ele acabou e sai da loja
    expect([await est(0), await est(1)]).toEqual([0, 3]); expect((await env.DB.prepare("SELECT variacao, quantidade, unitario FROM pedido_itens WHERE pedido_id=? ORDER BY linha").bind(a.id).all()).results).toEqual([{ variacao: sab.v[0].l, quantidade: 1, unitario: 5000 }, { variacao: sab.v[1].l, quantidade: 2, unitario: 5000 }]);
    await bipa(p, "7891000000022"); expect(await txt(p)).toMatch(/errad[oa]|completo/); await bipa(p, "7891000000039"); await p.click(`#layer [data-bpq="${sab.sku}|1|b"]`); await bipa(p, "7891000000039"); await p.click(`#layer [data-bpq="${sab.sku}|1|b"]`); await agoraNao(p); expect(await txt(p)).toContain("3 de 3 conferidos"); expect(await txt(p)).toContain(`de ${sab.v[0].l} para ${sab.v[1].l}`); await p.locator("#layer .bp-q").last().scrollIntoViewIfNeeded(); await foto(p, "bp24-anotado");
    expect((await env.DB.prepare("SELECT total FROM pedidos WHERE id=?").bind(a.id).first()).total).toBe(15000);
    // venda já no Olist: o painel lembra de trocar lá, e o lembrete sai quando a loja diz que trocou
    await env.DB.prepare("INSERT INTO olist_envios (pedido_id, ref, estado, proxima_em, criado_em, olist_id, olist_numero) VALUES (?,?,'conferido','','',99001,'5501')").bind(a.id, a.id).run();
    const r = await (await post({ pos: 1, de: sab.v[1].l, para: sab.v[2].l, q: 1, aceitou: true })).json() as any; expect(r).toMatchObject({ olist: "5501", dif: 1000 }); expect([await est(1), await est(2)]).toEqual([4, 0]);
    await p.evaluate(() => (window as any).__painel.S.recarregarPedidos()); await ficha(p, a.numero); expect(await txt(p)).toContain("Troque também no Olist"); expect(await txt(p)).toContain("10,00 a mais"); await p.locator("[data-bptol]").scrollIntoViewIfNeeded(); await foto(p, "bp25-olist"); await p.click("[data-bptol]"); await p.waitForFunction(() => !document.querySelector("[data-bptol]")); await p.evaluate(() => (window as any).__painel.S.recarregarPedidos()); await ficha(p, a.numero); expect(await p.locator("[data-bptol]").count()).toBe(0);
    await env.DB.prepare("UPDATE olist_envios SET estado='enviando' WHERE pedido_id=?").bind(a.id).run(); expect((await post({ pos: 0, de: sab.v[0].l, para: sab.v[1].l, q: 1, aceitou: true })).status).toBe(409); await env.DB.prepare("DELETE FROM olist_envios WHERE pedido_id=?").bind(a.id).run();
    await mudar(dono, a.id, "pronto_retirada"); expect((await post({ pos: 0, de: sab.v[0].l, para: sab.v[1].l, q: 1, aceitou: true })).status).toBe(409); await p.context().close();
  }, 60_000);
  it("a etiqueta de SKU impressa é lida pela câmera, unidade por unidade, e a câmera desliga no fim", async () => {
    const a = await novo("7906", "(81) 98888-0106", [L(outro, 2)]); await mudar(dono, a.id, "separando"); const p = await abrir(dono, "pedidos", undefined, true); await ficha(p, a.numero);
    await p.evaluate(([c, n]: string[]) => (window as any).__poe(c, n), [outro.sku, outro.n.slice(0, 30)]); await p.click("#layer .jc-r [data-bipa]"); await p.waitForFunction(() => document.querySelector("#bpN")?.textContent === "1 de 2 conferidos", null, { timeout: 20000 }); await foto(p, "bp30-camera");
    await p.waitForTimeout(1500); expect(await p.innerText("#bpN")).toBe("1 de 2 conferidos"); // parado na mira não conta duas vezes
    await p.evaluate(() => { const w = window as any; w.__g = w.__filma; w.__filma = null; }); await p.waitForTimeout(2200); await p.evaluate(() => { const w = window as any; w.__filma = w.__g; }); await p.waitForSelector('#layer [aria-label="Tudo conferido"]', { timeout: 20000 }); await agoraNao(p);
    await p.waitForFunction(() => (window as any).__trilhas.every((t: any) => t.readyState === "ended")); expect(await txt(p)).toContain("2 pelo SKU"); await p.context().close();
  }, 70_000);
  it("com o Olist mandando no estoque, o sabor que acabou fica fora da loja até o número de lá zerar ou subir", async () => {
    const k = 0, sku = sab.sku + "-1", olist = (q: number) => env.DB.prepare("INSERT INTO olist_itens (olist_id, codigo, nome, tipo, saldo, reservado, saldo_em, lido_em) VALUES (77001,?,?,'V',?,0,'2027','2027') ON CONFLICT(olist_id) DO UPDATE SET saldo=excluded.saldo").bind(sku, sab.n, q).run(), est = async () => (await env.DB.prepare("SELECT estoque FROM variacoes WHERE produto_id=? AND rotulo=?").bind(Number(sab.id), sab.v[k].l).first()).estoque;
    await Est.put(env, "olist2:auto", "1"); await Est.put(env, "olist2:fase", "pronto"); await env.KV.put("dono:estoque", "plataforma"); await olist(2); await aplicarOlistV2(env, "teste"); expect(await est()).toBe(2);
    await env.DB.prepare("UPDATE variacoes SET estoque=5 WHERE produto_id=? AND rotulo=?").bind(Number(sab.id), sab.v[1].l).run();
    const a = await novo("7905", "(81) 98888-0105", [L(sab, 1, sab.v[0].l)]); await mudar(dono, a.id, "separando");
    const r = await (await req("POST", `/api/admin/pedidos/${a.id}/troca`, { pos: 0, de: sab.v[0].l, para: sab.v[1].l, q: 1, aceitou: true, acabou: true }, dono)).json() as any; expect(r).toMatchObject({ ok: true, acertarNoOlist: true });
    expect(await est()).toBe(0); await aplicarOlistV2(env, "teste"); expect(await est()).toBe(0); // o Olist ainda diz 2: a loja não volta a vender
    await olist(1); await aplicarOlistV2(env, "teste"); expect(await est()).toBe(1); await olist(2); await aplicarOlistV2(env, "teste"); expect(await est()).toBe(2); // acertado lá, para menos ou para mais: a marca saiu de vez
    // à vista em Produtos e na ficha, com a volta
    const b = await novo("7907", "(81) 98888-0107", [L(sab, 1, sab.v[0].l)]); await mudar(dono, b.id, "separando"); await req("POST", `/api/admin/pedidos/${b.id}/troca`, { pos: 0, de: sab.v[0].l, para: sab.v[1].l, q: 1, aceitou: true, acabou: true }, dono); expect(await est()).toBe(0);
    const p = await abrir(dono); await p.evaluate(() => { const P = (window as any).__painel; P.S.pview = "produtos"; P.go("produtos"); }); await p.waitForSelector("#main .bp-ac"); expect(await p.innerText("#main .bp-ac")).toContain(sab.v[0].l);
    await p.locator(`#main [data-prod="${sab.sku}"]`).first().click(); await p.waitForSelector("#layer .bp-ac"); await p.click("#layer [data-bpac]"); await p.waitForFunction(() => !document.querySelector(".bp-ac")); expect(await est()).toBe(2); await aplicarOlistV2(env, "teste"); expect(await est()).toBe(2); await p.context().close();
    // venda já lançada lá com o sabor antigo: corrigir a venda soma 1 e não traz o sabor de volta
    const c = await novo("7908", "(81) 98888-0108", [L(sab, 1, sab.v[0].l)]); await mudar(dono, c.id, "separando"); await env.DB.prepare("INSERT INTO olist_envios (pedido_id, ref, estado, proxima_em, criado_em, olist_id, olist_numero) VALUES (?,?,'conferido','','',99002,'5502')").bind(c.id, c.id).run();
    await req("POST", `/api/admin/pedidos/${c.id}/troca`, { pos: 0, de: sab.v[0].l, para: sab.v[1].l, q: 1, aceitou: true, acabou: true }, dono); await olist(3); await aplicarOlistV2(env, "teste"); expect(await est()).toBe(0); await olist(12); await aplicarOlistV2(env, "teste"); expect(await est()).toBe(12);
    // promoção do produto: a diferença é a que a loja cobraria
    const pr = (s: string) => env.DB.prepare(s).bind(Number(sab.id)).run(); await pr("UPDATE produtos SET preco=20000, preco_promo=15000 WHERE id=?"); await pr("UPDATE variacoes SET preco=NULL, preco_promo=NULL WHERE produto_id=?"); await env.DB.prepare("UPDATE variacoes SET preco=18000, estoque=4 WHERE produto_id=? AND rotulo=?").bind(Number(sab.id), sab.v[2].l).run();
    const d = await novo("7909", "(81) 98888-0109", [L(sab, 1, sab.v[0].l)]); await mudar(dono, d.id, "separando"); const op = await (await worker.fetch(new Request(`${BASE}/api/admin/pedidos/${d.id}/troca?pos=0`, { headers: { Cookie: dono } }), env)).json() as any; expect(op.opcoes.find((o: any) => o.sabor === sab.v[2].l).dif).toBe(3000);
    await Est.put(env, "olist2:auto", "0");
  }, 60_000);
});
