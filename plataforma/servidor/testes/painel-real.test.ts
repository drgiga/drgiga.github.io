// Painel servido pelo servidor (publico/painel) no Chromium: login, importar catálogo, − e + do estoque gravando no banco.
// Rode antes: ./montar-painel.sh (o deploy roda sozinho). O dados.json do GitHub é simulado com o arquivo do repositório.
import { describe, it, expect, beforeAll, afterAll, vi } from "vitest";
import { createRequire } from "node:module";
import { readFileSync, existsSync } from "node:fs";
import { resolve } from "node:path";
import { ambiente } from "./ambiente";
import worker from "../src/index";

const { chromium } = createRequire(import.meta.url)("playwright");
const PUB = resolve(__dirname, "../publico");
const DADOS = readFileSync(resolve(__dirname, "./amostra/dados.json"));
const pronto = existsSync(resolve(PUB, "painel/index.html"));
let env: any, fim: any, nav: any;
let NO_SITE: Buffer = DADOS; const PUTS: any[] = [], IMAGENS: string[] = []; // dados.json "no GitHub" e cada publicação feita
const BASE = "https://drgiga-plataforma.teste";

beforeAll(async () => {
  ({ env, fim } = await ambiente({ SETUP_TOKEN: "codigo-de-instalacao-teste" }));
  const antes = globalThis.fetch;
  vi.stubGlobal("fetch", async (url: any, init?: any) => {
    if (String(url).startsWith("https://raw.githubusercontent.com/") && String(url).endsWith("/dados.json")) return new Response(DADOS);
    if (String(url).includes("api.github.com/repos/") && String(url).includes("/contents/dados.json")) {
      if (init?.method === "PUT") { const b = JSON.parse(init.body); NO_SITE = Buffer.from(b.content, "base64"); PUTS.push(JSON.parse(NO_SITE.toString())); return new Response(JSON.stringify({ content: { sha: "s" + PUTS.length } })); }
      return new Response(JSON.stringify({ sha: "abc" + PUTS.length, content: NO_SITE.toString("base64") }));
    }
    const im = /\/contents\/(banners\/[^?]+)/.exec(String(url)); // imagem de banner: não existe até ser enviada
    if (im && String(url).includes("api.github.com/repos/")) { if (init?.method === "PUT") { IMAGENS.push(im[1]); return new Response("{}", { status: 201 }); } return new Response("{}", { status: IMAGENS.includes(im[1]) ? 200 : 404 }); }
    return antes(url, init);
  });
  nav = await chromium.launch();
  await worker.fetch(new Request(BASE + "/api/admin/instalar", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ setup: "codigo-de-instalacao-teste", nome: "Fernando Teste", email: "dono@exemplo.com", senha: "Senha-forte-123" }) }), env);
});
afterAll(async () => { await nav?.close(); await fim?.(); });

// Publicar abre o resumo (24/12); confirmar publica. Se não dá para publicar, a janela diz o motivo.
async function confirmar(p: any, avisos: string[]) {
  await p.click("#pubGo"); await p.waitForSelector("#layer [role=dialog]"); avisos.push(await p.innerText("#layer [role=dialog]"));
  if (await p.locator("[data-pubok]").count()) { // espera terminar: ao publicar, o editor reabre com o que está no site (com a máquina ocupada, 500 ms não bastavam)
    await p.click("[data-pubok]"); await expect.poll(() => p.evaluate(() => document.getElementById("pubGo")!.textContent), { timeout: 15000 }).toBe("Publicar");
  } else await p.evaluate(() => (window as any).__painel.closeSheet());
}
const descartar = (p: any) => p.evaluate(() => { (document.getElementById("pubDis") as any).click(); (document.querySelector("[data-pubdescok]") as any).click(); });
async function abrir() {
  const ctx = await nav.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: process.env.FOTOS ? 2 : 1 });
  const p = await ctx.newPage();
  const erros: string[] = []; p.on("pageerror", (e: any) => erros.push(String(e)));
  await p.route("**/*", async (rt: any) => {
    const q = rt.request(), u = new URL(q.url());
    if (u.origin !== BASE) return rt.fulfill({ status: 404, body: "" }); // fotos da loja e fontes: fora do teste
    if (u.pathname.startsWith("/painel/")) { // o que o [assets] da Cloudflare serve
      const f = resolve(PUB, "." + (u.pathname.endsWith("/") ? u.pathname + "index.html" : u.pathname));
      return existsSync(f) ? rt.fulfill({ status: 200, body: readFileSync(f), contentType: f.endsWith(".js") ? "application/javascript" : f.endsWith(".wasm") ? "application/wasm" : "text/html" }) : rt.fulfill({ status: 404, body: "" });
    }
    const r = await worker.fetch(new Request(q.url(), { method: q.method(), headers: q.headers(), body: q.postData() ?? undefined }), env);
    await rt.fulfill({ status: r.status, headers: Object.fromEntries(r.headers), body: Buffer.from(await r.arrayBuffer()) });
  });
  await p.goto(BASE + "/painel/");
  return { p, erros };
}

describe.skipIf(!pronto)("painel real", () => {
  it("pede login, entra, importa o catálogo e o + / − do estoque grava no banco", async () => {
    const { p, erros } = await abrir();
    await p.waitForSelector("#rl-login");
    // regressão 22/12: tocar/digitar no login recarregava a página (gravação sem login dava 401 -> reload em loop)
    let recargas = 0; p.on("framenavigated", (f) => { if (f === p.mainFrame()) recargas++; });
    await p.click("#rl-e"); await p.keyboard.type("dono@exem", { delay: 40 }); await p.click("#rl-s");
    await p.waitForTimeout(4000);
    expect(recargas).toBe(0);
    expect(await p.inputValue("#rl-e")).toBe("dono@exem");
    // olhinho da senha (22/12): começa escondida, mostra e esconde
    expect(await p.getAttribute("#rl-s", "type")).toBe("password");
    await p.click("#rl-olho"); expect(await p.getAttribute("#rl-s", "type")).toBe("text");
    await p.click("#rl-olho"); expect(await p.getAttribute("#rl-s", "type")).toBe("password");
    await p.fill("#rl-e", "dono@exemplo.com"); await p.fill("#rl-s", "senha-errada-1");
    await p.click("#rl-login form > button");
    await expect.poll(() => p.textContent("#rl-login .erro")).toContain("incorretos");
    await p.fill("#rl-s", "Senha-forte-123"); await p.click("#rl-login form > button");
    await p.waitForSelector("#rl-faixa");
    expect(await p.textContent("#rl-imp")).toContain("Importar catálogo");
    p.on("dialog", (d: any) => { if (d.type() === "alert") erros.push("alerta: " + d.message()); d.accept(); });
    await p.click("#rl-mais"); await p.click("#rl-imp");
    await expect.poll(async () => (await p.locator("#rl-imp").count()) + erros.join(";"), { timeout: 20000 }).toBe("0"); // só existe com o painel vazio
    { // já com catálogo: o servidor recusa importar de novo e nada muda
      const foto = async () => JSON.stringify([(await env.DB.prepare("SELECT * FROM produtos ORDER BY id").all()).results, (await env.DB.prepare("SELECT * FROM variacoes ORDER BY produto_id, ordem, rotulo").all()).results]);
      const antes = await foto(); expect(await p.evaluate(async () => (await fetch("/api/admin/importar", { method: "POST" })).status)).toBe(409); expect(await foto()).toBe(antes);
    }
    const n = await p.evaluate(() => (window as any).__painel.S.produtos.length);
    expect(n).toBe(JSON.parse(DADOS.toString()).produtos.length);

    // estoque copiado do site (padrão enquanto o Olist não está ligado ao painel): o + não grava e a tela volta ao valor do site
    {
      const a0 = await p.evaluate(() => { const S = (window as any).__painel.S; const x = S.produtos.find((q: any) => q.v && q.v.some((v: any) => v[1] > 0)); const i = x.v.findIndex((v: any) => v[1] > 0); return { sku: x.sku, i, st: x.v[i][1] }; });
      await p.evaluate(([s, i]: any) => { const b = document.createElement("button"); b.dataset.inc = `${s}|${i}|1`; document.body.appendChild(b); b.click(); b.remove(); }, [a0.sku, a0.i]);
      await expect.poll(() => p.evaluate(() => document.body.innerText), { timeout: 15000 }).toContain("vem do Olist");
      await expect.poll(() => p.evaluate(([s, i]: any) => (window as any).__painel.S.produtos.find((x: any) => x.sku === s).v[i][1], [a0.sku, a0.i]), { timeout: 15000 }).toBe(a0.st);
      expect((await env.DB.prepare("SELECT COUNT(*) AS n FROM movimentos_estoque").first()).n).toBe(0);
      await env.KV.put("dono:estoque", "plataforma"); // daqui em diante o painel manda no estoque
    }
    // produto com sabores: pega o primeiro sabor com estoque e usa os botões da tela de estoque
    const alvo = await p.evaluate(() => { const S = (window as any).__painel.S; const x = S.produtos.find((q: any) => q.v && q.v.some((v: any) => v[1] > 0)); const i = x.v.findIndex((v: any) => v[1] > 0); return { sku: x.sku, i, st: x.v[i][1], rot: x.v[i][0] }; });
    await p.evaluate(() => (window as any).__painel.go("produtos", ""));
    // clica pelo próprio atributo da prévia (data-inc="sku|i|delta"), como faria o dedo na tela de estoque
    const clicar = (d: number) => p.evaluate(([s, i, d]: any) => { const b = document.createElement("button"); b.dataset.inc = `${s}|${i}|${d}`; document.body.appendChild(b); b.click(); b.remove(); }, [alvo.sku, alvo.i, d]);
    await clicar(1); await clicar(1); await clicar(-1);
    const banco = async () => (await env.DB.prepare("SELECT v.estoque FROM variacoes v JOIN produtos p ON p.id=v.produto_id WHERE p.sku=? AND v.rotulo=?").bind(alvo.sku, alvo.rot).first()).estoque;
    const movs = async () => (await env.DB.prepare("SELECT COUNT(*) AS n FROM movimentos_estoque").first()).n;
    await expect.poll(movs, { timeout: 15000 }).toBe(1); // 3 toques seguidos viram uma gravação só (+1)
    expect(await banco()).toBe(alvo.st + 1);
    await expect.poll(() => p.evaluate(([s, i]: any) => (window as any).__painel.S.produtos.find((x: any) => x.sku === s).v[i][1], [alvo.sku, alvo.i])).toBe(alvo.st + 1);

    // agora pelo botão de verdade na aba Estoque
    await p.evaluate(() => (window as any).__painel.go("produtos", ""));
    await p.click('[data-pview="estoque"]');
    const bt = p.locator('[data-inc$="|1"]').first();
    const inc = await bt.getAttribute("data-inc");
    const [s2, i2] = inc!.split("|");
    const ler = () => p.evaluate(([s, i]: any) => { const x = (window as any).__painel.S.produtos.find((q: any) => q.sku === s); return x.v ? x.v[+i][1] : x.st; }, [s2, i2]);
    const antes2 = await ler();
    const t0 = Date.now(); await bt.click();
    await expect.poll(ler, { timeout: 1000 }).toBe(antes2 + 1); // a tela muda na hora, sem esperar o servidor
    expect(Date.now() - t0).toBeLessThan(1500);
    await expect.poll(movs, { timeout: 15000 }).toBe(2);
    await expect.poll(ler, { timeout: 15000 }).toBe(antes2 + 1);
    await p.screenshot({ path: "/tmp/painel-real-estoque.png" });
    // digitar a quantidade (22/12: antes mudava a tela e não gravava)
    await p.fill(`[data-setq="${s2}|${i2}"]`, String(antes2 + 6)); await p.press(`[data-setq="${s2}|${i2}"]`, "Enter");
    await p.locator("body").click({ position: { x: 5, y: 5 } }).catch(() => {});
    await expect.poll(movs, { timeout: 15000 }).toBe(3);
    await expect.poll(ler, { timeout: 15000 }).toBe(antes2 + 6);
    await p.click('[data-pview="estoque"]').catch(() => {});
        // servidor recusa (estoque reservado em pedido): a tela volta ao número gravado e avisa
    const simples = await p.evaluate(() => { const x = (window as any).__painel.S.produtos.find((q: any) => !q.v && q.st >= 1); return { sku: x.sku, st: x.st }; });
    await env.DB.prepare("UPDATE produtos SET reservado=estoque WHERE sku=?").bind(simples.sku).run();
    const lerS = () => p.evaluate((s: any) => (window as any).__painel.S.produtos.find((x: any) => x.sku === s).st, simples.sku);
    await p.evaluate((s: any) => { const b = document.createElement("button"); b.dataset.inc = `${s}|0|-1`; document.body.appendChild(b); b.click(); b.remove(); }, simples.sku);
    expect(await lerS()).toBe(simples.st - 1);
    await expect.poll(lerS, { timeout: 15000 }).toBe(simples.st);
    expect(await p.textContent("body")).toContain("Não salvou o estoque");
    await env.DB.prepare("UPDATE produtos SET reservado=0 WHERE sku=?").bind(simples.sku).run();

    // recarregar mantém a sessão e o número
    await p.reload(); await p.waitForSelector("#rl-faixa");
    expect(await p.evaluate(([s, i]: any) => (window as any).__painel.S.produtos.find((x: any) => x.sku === s).v[i][1], [alvo.sku, alvo.i])).toBe(alvo.st + 1);
    // sair volta para a tela de login
    await p.click("#rl-mais"); await p.click("#rl-sair"); await p.waitForSelector("#rl-login");
    expect(erros).toEqual([]);
  }, 90_000);

  it("pedidos reais: aparecem no painel, separar baixa o estoque, pronto p/ retirar, cancelar devolve a reserva; telas sem erro", async () => {
    const { p, erros } = await abrir();
    await p.waitForSelector("#rl-login");
    await p.fill("#rl-e", "dono@exemplo.com"); await p.fill("#rl-s", "Senha-forte-123"); await p.click("#rl-login form > button");
    await p.waitForSelector("#rl-faixa");
    // dois pedidos de cliente pela API pública (como o site fará)
    const prod = await env.DB.prepare("SELECT p.id, v.rotulo, v.estoque FROM produtos p JOIN variacoes v ON v.produto_id=p.id WHERE v.estoque>=3 AND p.ativo=1 LIMIT 1").first();
    const novo = async (nome: string, tel: string) => (await worker.fetch(new Request(BASE + "/api/pedido", { method: "POST", headers: { "Content-Type": "application/json", Origin: BASE }, body: JSON.stringify({ name: nome, phone: tel, items: [{ productId: prod.id, flavor: prod.rotulo, qty: 1 }], delivery: "retirada", paymentMethod: "pix" }) }), env)).json();
    Object.assign(env, { PAGAMENTO_ONLINE: "ligado", ASAAS_API_KEY: "chave-falsa" }); // esta rota só existe com o pagamento online ligado
    const a: any = await novo("Ana Teste", "81911110001"), b: any = await novo("Bruno Teste", "81911110002");
    Object.assign(env, { PAGAMENTO_ONLINE: "desligado", ASAAS_API_KEY: undefined });
    expect(a.numero && b.numero).toBeTruthy();
    const est = async () => (await env.DB.prepare("SELECT estoque, reservado FROM variacoes WHERE produto_id=? AND rotulo=?").bind(prod.id, prod.rotulo).first());
    expect((await est()).reservado).toBe(2);
    await p.reload(); await p.waitForSelector("#rl-faixa");
    await p.evaluate(() => (window as any).__painel.go("pedidos", ""));
    await expect.poll(() => p.textContent("body")).toContain("Ana Teste");
    const ped = (n: number) => p.evaluate((n: any) => (window as any).__painel.S.pedidos.find((x: any) => x.n === n), a.numero);
    expect((await ped(a.numero)).st).toBe(0);
    // Separar pelo botão da lista -> confirma
    await p.click(`.pcard[data-ped="${a.numero}"]`, { position: { x: 60, y: 20 } }); // ainda não pagou: o botão do cartão é cobrar; separar fica na ficha
    await p.click(`#layer .st-f [data-setst="${a.numero}|1"]`);
    await p.click(`[data-dost="${a.numero}|1"]`);
    await expect.poll(async () => (await env.DB.prepare("SELECT situacao FROM pedidos WHERE numero=?").bind(a.numero).first()).situacao, { timeout: 15000 }).toBe("separando");
    await expect.poll(async () => (await ped(a.numero)).st, { timeout: 15000 }).toBe(1);
    const e1 = await est(); expect(e1.estoque).toBe(prod.estoque - 1); expect(e1.reservado).toBe(1); // separar baixa o estoque e tira da reserva
    // sem conferir os produtos não fica pronto (separar bipando, 02/01): avisa e não pergunta a etapa
    await p.click(`[data-setst="${a.numero}|6"]`); expect(await p.innerText("#layer")).toContain("Falta conferir"); expect(await p.locator("[data-dost]").count()).toBe(0);
    await p.evaluate((n: number) => { const P = (window as any).__painel, o = P.S.pedidos.find((x: any) => x.n == n); (P.S.pedConf ??= {})[n] = o.itens.map((_: any, i: number) => i); P.pedSheet(n); }, a.numero);
    // Pronto para retirar
    await p.click(`[data-setst="${a.numero}|6"]`);
    await p.click(`[data-dost="${a.numero}|6"]`);
    await expect.poll(async () => (await env.DB.prepare("SELECT situacao FROM pedidos WHERE numero=?").bind(a.numero).first()).situacao, { timeout: 15000 }).toBe("pronto_retirada");
    // Cancelar o do Bruno pela ficha do pedido: devolve a reserva
    await p.evaluate((n: any) => (window as any).__painel.pedSheet(n), b.numero);
    await p.evaluate((n: any) => { const bt = document.createElement("button"); bt.dataset.dost = `${n}|5`; document.body.appendChild(bt); bt.click(); bt.remove(); }, b.numero);
    await expect.poll(async () => (await env.DB.prepare("SELECT situacao FROM pedidos WHERE numero=?").bind(b.numero).first()).situacao, { timeout: 15000 }).toBe("cancelado");
    const e2 = await est(); expect(e2.reservado).toBe(0); expect(e2.estoque).toBe(prod.estoque - 1);
    // regra do servidor: pedido cancelado não volta; o painel avisa e não muda nada
    await p.evaluate((n: any) => { const bt = document.createElement("button"); bt.dataset.dost = `${n}|1`; document.body.appendChild(bt); bt.click(); bt.remove(); }, b.numero);
    await expect.poll(() => p.textContent("body"), { timeout: 15000 }).toContain("Não dá para ir de");
    await p.evaluate(() => (window as any).__painel.go("pedidos", "")); await p.screenshot({ path: "/tmp/painel-real-pedidos.png" });
    // todas as abas abrem sem erro de script com os dados reais
    for (const t of ["inicio", "pedidos", "produtos", "clientes", "mais", "relatorios"]) { await p.evaluate((t: any) => (window as any).__painel.go(t, ""), t); await p.waitForTimeout(150); }
    expect(erros.filter((e) => !e.startsWith("alerta"))).toEqual([]);
  }, 120_000);

  it("financeiro e clientes reais: recebimento, desfazer, data combinada, ficha e listas gravam e voltam depois de recarregar", async () => {
    const { p, erros } = await abrir();
    await p.waitForSelector("#rl-login");
    await p.fill("#rl-e", "dono@exemplo.com"); await p.fill("#rl-s", "Senha-forte-123"); await p.click("#rl-login form > button");
    await p.waitForSelector("#rl-faixa");
    const prod = await env.DB.prepare("SELECT p.id, v.rotulo FROM produtos p JOIN variacoes v ON v.produto_id=p.id WHERE p.ativo=1 LIMIT 1").first();
    const doSite = async (ref: string, nome: string, tel: string, total: number) => (await worker.fetch(new Request(BASE + "/api/pedido/site", { method: "POST", headers: { "Content-Type": "text/plain", "CF-Connecting-IP": "9.9.9." + ref.slice(-1) }, body: JSON.stringify({ ref, name: nome, phone: tel, email: "carla@exemplo.com", delivery: "entrega", address: { neighborhood: "Candeias", city: "Jaboatão dos Guararapes", state: "PE" }, paymentMethod: "pix", items: [{ productId: prod.id, flavor: prod.rotulo, qty: 1, unitCents: total }], subtotalCents: total, discountCents: 0, pixDiscountCents: 0, shippingFeeCents: 0, totalCents: total }) }), env)).json();
    const c1: any = await doSite("100001", "Carla Teste", "81922220001", 10000), c2: any = await doSite("100002", "Carla Teste", "81922220001", 5000);
    await doSite("100003", "Davi Teste", "81922220002", 7000);
    await p.reload(); await p.waitForSelector("#rl-faixa");
    const S = () => p.evaluate(() => { const S = (window as any).__painel.S; return { cl: S.cl, recs: S.recs, clListas: S.clListas, peds: S.pedidos.map((x: any) => ({ n: x.n, vence: x.vence, pg: x.pg })) }; });
    await expect.poll(async () => (await S()).cl?.find((c: any) => c.nome === "Carla Teste")?.ped, { timeout: 15000 }).toBe(2);
    const carla = (await S()).cl.find((c: any) => c.nome === "Carla Teste");
    expect(carla).toMatchObject({ cel: "(81) 92222-0001", email: "carla@exemplo.com", bairro: "Candeias", tot: 15000, site: true, real: true });
    for (const t of ["clientes", "receber", "lucro"]) { await p.evaluate((t: any) => (window as any).__painel.go(t, ""), t); await p.waitForTimeout(200); }
    // recebimento (como a tela "Registrar pagamento" faz: entra em S.recs) -> grava; pedido fica pago
    await p.evaluate((n: any) => { const S = (window as any).__painel.S; S.recs.push({ id: Date.now(), n, v: 10000, f: "Pix", em: "2026-12-22T10:00", por: "Fernando", obs: "teste", liq: 10000 }); document.body.click(); }, c1.numero);
    const pg = async () => (await env.DB.prepare("SELECT pagamento_status FROM pedidos WHERE id=?").bind(c1.id).first()).pagamento_status;
    await expect.poll(pg, { timeout: 15000 }).toBe("pago");
    // desfazer -> volta a pendente
    await p.evaluate(() => { const S = (window as any).__painel.S; S.recs[S.recs.length - 1].desf = true; document.body.click(); });
    await expect.poll(pg, { timeout: 15000 }).toBe("pendente");
    // data combinada, ficha do cliente e lista
    await p.evaluate((n: any) => { const S = (window as any).__painel.S; S.pedidos.find((x: any) => x.n === n).vence = "2026-12-30"; const c = S.cl.find((x: any) => x.nome === "Carla Teste"); c.marc = ["VIP"]; c.obs = "Gosta de chocolate"; S.clListas.push({ id: "l1", nome: "Teste", cor: "az", tipo: "manual", ids: [c.id], F: null }); document.body.click(); }, c2.numero);
    await expect.poll(async () => (await env.DB.prepare("SELECT vence_em FROM pedidos WHERE id=?").bind(c2.id).first()).vence_em, { timeout: 15000 }).toBe("2026-12-30");
    await expect.poll(async () => (await env.DB.prepare("SELECT COUNT(*) AS n FROM painel_estado WHERE chave NOT IN ('pedConf','pedBip')").first()).n, { timeout: 15000 }).toBe(2);
    // recarregou: tudo volta do servidor
    await p.reload(); await p.waitForSelector("#rl-faixa");
    await expect.poll(async () => (await S()).cl?.find((c: any) => c.nome === "Carla Teste")?.obs, { timeout: 15000 }).toBe("Gosta de chocolate");
    const d = await S();
    expect(d.cl.find((c: any) => c.nome === "Carla Teste").marc).toEqual(["VIP"]);
    expect(d.clListas.map((l: any) => l.nome)).toEqual(["Teste"]);
    expect(d.recs).toHaveLength(1); expect(d.recs[0]).toMatchObject({ v: 10000, f: "Pix", desf: true });
    expect(d.peds.find((x: any) => x.n === c2.numero).vence).toBe("2026-12-30");
    // nada foi gravado de novo só por recarregar
    expect((await env.DB.prepare("SELECT COUNT(*) AS n FROM recebimentos").first()).n).toBe(1);
    // Relatórios e Início com os pedidos reais
    const banco = await env.DB.prepare("SELECT COUNT(*) AS n, SUM(total) AS v FROM pedidos WHERE situacao NOT IN ('cancelado','expirado')").first();
    const rel = await p.evaluate(() => { const r = (window as any).__painel.S.relReal("7"); return { T: r.T, top: r.real.top, pag: r.real.pag, hoje: (window as any).__painel.S.relReal("hoje").T }; });
    expect(rel.T).toMatchObject({ pedidos: banco.n, vendas: banco.v });
    expect(rel.hoje).toMatchObject({ pedidos: banco.n, vendas: banco.v }); // todos criados agora
    expect(rel.pag.find((x: any) => x[0] === "Pix")[1]).toBe(banco.v);
    // 24/12: venda do Olist vinda do servidor vira etiqueta e situação no painel (antes faltava olSt na camada real)
    await env.DB.prepare("INSERT INTO olist_pedidos (olist_id, numero, data, nome, valor, situacao, itens_ok, lido_em) VALUES (9901,'9901',date('now'),'Balcão',4500,'Entregue',0,'x')").run();
    await env.DB.prepare("INSERT INTO olist_pedido_origem (olist_id, numero, origem, em) VALUES (9901,'9901',1,'x')").run();
    await p.evaluate(() => (window as any).__painel.go("pedidos", "")); await p.reload(); await p.waitForTimeout(1500);
    const olp = await p.evaluate(() => (window as any).__painel.S.pedOl.map((o: any) => [o.n, o.or, o.st]));
    expect(olp).toEqual([["9901", "PDV", 3]]);
    expect(await p.evaluate(() => Number.isFinite((window as any).__painel.S.pedOl[0]._em))).toBe(true); // só a data: meio-dia
    // aprovada ou faturada no Olist = concluída, fora de Separando (Fernando, 28/12); no marketplace, aprovada ainda falta enviar
    expect(await p.evaluate(() => { const s = (window as any).__painel.olSt; return ["Em aberto", "Aprovado", "Faturado", "Preparando envio", "Pronto para envio", "Enviado", "Entregue", "Não entregue", "Cancelado", null].map((x) => s(x)).concat(s("Aprovado", "Mercado Livre"), s("Faturado", "Shopee"), s("Entregue", "Shopee")); })).toEqual([0, 3, 3, 1, 2, 8, 3, 2, 5, 0, 1, 1, 3]);
    const abas = await p.evaluate(() => { const P = (window as any).__painel, S = P.S, antes = S.pedOl, f = S.ofil;
      S.pedOl = [["1", "PDV", "Aprovado"], ["2", "Olist", "Aprovado"], ["3", "Olist", "Preparando envio"]].map(([n, or, sit]) => ({ ol: true, id: n, n: "88" + n, or, mkt: "", cli: "Aba " + n, tel: "", quando: "", tot: 100, pag: "", ent: "", sit, st: P.olSt(sit, ""), dias: 0, min: 0, _em: Date.now(), itens: [], _itens: [] }));
      const ve = (k: string, oor = "Site") => { S.ofil = k; P.go("pedidos", ""); S.oor = oor; P.render(); const h = document.querySelector("#main")!.innerHTML; return ["1", "2", "3"].filter((n) => h.includes("Aba " + n)); };
      const r = { sep: ve("1"), fim: ve("f"), olist: ve("0", "Olist"), todos: ve("todos") }; S.oor = "Site"; S.pedOl = antes; S.ofil = f; P.render(); return r; });
    // 01/01: venda do Olist fica na lista dela, fora das etapas, que são só dos pedidos do site
    expect(abas).toEqual({ sep: [], fim: [], olist: ["1", "2", "3"], todos: ["1", "2", "3"] });
    await env.DB.prepare("DELETE FROM olist_pedidos WHERE olist_id=9901").run();
    await p.reload(); await p.waitForTimeout(1500);
    // 24/12: Olist e PDV somam, com o filtro de origem (cancelada não conta)
    const orig = await p.evaluate(() => { const P = (window as any).__painel, S = P.S, agora = Date.now();
      const ol = (or: string, tot: number, st = 3) => ({ ol: true, id: tot, n: String(tot), or, cli: "x", tel: "—", quando: "", tot, pag: "Dinheiro", ent: "", sit: "", st, dias: 0, min: 5, _em: agora - 300000, _forma: "dinheiro", _retira: or === "PDV", _bairro: "", itens: [], _itens: [] });
      const antes = S.pedOl; S.pedOl = [ol("PDV", 5000), ol("Olist", 7000), ol("PDV", 9900, 5)];
      const t = (k: string) => { S.ror = k; return S.relReal("hoje").T; };
      const r: any = { todas: t("todas"), site: t("Site"), olist: t("Olist") };
      S.pedOl = [{ ...ol("Olist", 3000), _forma: "" }]; S.ror = "Olist"; r.outras = S.relReal("hoje").real.pag.find((x: any) => /Outras/.test(x[0]))?.[1];
      S.ror = "todas"; S.pedOl = antes; return r; });
    expect(orig.outras).toBe(3000); // forma vazia não some da soma
    expect(orig.site).toMatchObject({ pedidos: banco.n, vendas: banco.v });
    expect(orig.olist).toMatchObject({ pedidos: 2, vendas: 12000 }); // 02/01 (Fernando): PDV e digitadas juntos
    expect(orig.todas).toMatchObject({ pedidos: banco.n + 2, vendas: banco.v + 12000 });
    // 30/12 (Fernando): marketplace não aparece em lugar nenhum do painel. O servidor segue marcando a venda; a tela não a recebe, e Pedidos, Início, Relatórios e Financeiro não têm botão nem valor dela
    await env.DB.prepare("INSERT INTO olist_pedidos (olist_id, numero, data, nome, valor, situacao, canal, itens_ok, lido_em) VALUES (7701,'7701',date('now'),'Cliente ML',1000,'Aprovado','Mercado Livre',0,'x'), (7702,'7702',date('now'),'Cliente direto',1000,'Entregue',NULL,0,'x'), (7703,'7703',date('now'),'Cliente PDV',3000,'Entregue',NULL,0,'x')").run();
    await env.DB.prepare("INSERT INTO olist_pedido_origem (olist_id, numero, origem, em) VALUES (7703,'7703',1,'x')").run();
    await p.reload(); await p.waitForTimeout(1500);
    const mk = await p.evaluate(async () => { const P = (window as any).__painel, S = P.S, r: any = {}, main = () => document.querySelector("#main") as HTMLElement, caixa = () => (document.querySelector("#layer") as HTMLElement).innerText;
      r.servidor = (await (await fetch("/api/admin/pedidos?completo=1")).json()).olist.map((o: any) => [String(o.numero), o.mkt]).sort();
      r.tela = S.pedOl.map((o: any) => [o.n, o.or]).sort();
      S.ofil = "todos"; P.go("pedidos", ""); P.render(); r.lista = main().innerText; r.cartoes = main().querySelectorAll(".pcard").length;
      (main().querySelector("[data-pdmenu]") as HTMLElement).click(); r.menu = caixa(); P.closeSheet();
      (main().querySelector("[data-pfopen]") as HTMLElement).click(); r.filtro = caixa(); P.closeSheet();
      r.v = {}; for (const k of ["todas", "Site", "Olist"]) { S.ror = k; r.v[k] = S.relReal("hoje").T.vendas; } S.ror = "todas";
      P.go("inicio", ""); P.render(); (main().querySelector("[data-irorab]") as HTMLElement).click(); r.inicio = caixa(); P.closeSheet();
      P.go("relatorios", ""); P.render(); r.rel = main().innerText; r.origens = [...main().querySelectorAll("[data-ror]")].map((b: any) => b.dataset.ror);
      P.go("receber", ""); P.render(); r.fin = main().innerText; return r; });
    expect(mk.servidor).toEqual([["7701", "Mercado Livre"], ["7702", ""], ["7703", ""]]);
    expect(mk.tela).toEqual([["7702", "Olist"], ["7703", "PDV"]]);
    expect(mk.lista).toContain("Cliente direto"); expect(mk.lista).toContain("Cliente PDV"); expect(mk.lista).not.toContain("Cliente ML");
    expect(mk.v).toEqual({ todas: banco.v + 4000, Site: banco.v, Olist: 4000 });
    expect(mk.origens).toEqual(["todas", "Site", "Olist"]);
    for (const k of ["lista", "menu", "filtro", "inicio", "rel", "fin"]) expect(mk[k], k).not.toMatch(/marketplace|mercado livre|shopee/i);
    await env.DB.prepare("DELETE FROM olist_pedidos WHERE olist_id IN (7701,7702,7703)").run(); await env.DB.prepare("DELETE FROM olist_pedido_origem WHERE olist_id=7703").run();
    await p.reload(); await p.waitForTimeout(1500);
    await p.evaluate(() => (window as any).__painel.go("relatorios", "")); await p.waitForTimeout(600);
    const txt = await p.textContent("#main");
    expect(txt).not.toContain("Números de exemplo"); expect(txt).not.toContain("Conversão"); expect(txt).toContain("visitas do site ainda não são medidas");
    await p.screenshot({ path: "/tmp/painel-real-relatorios.png", fullPage: true });
    await p.evaluate(() => (window as any).__painel.go("inicio", "")); await p.waitForTimeout(600);
    await p.screenshot({ path: "/tmp/painel-real-inicio.png" });
    // botão "Pedidos · hora" de Clientes recarrega do servidor
    await p.evaluate(() => (window as any).__painel.go("clientes", "")); await p.click('[data-clitab="grupos"]');
    await p.click("[data-clsync]");
    await expect.poll(() => p.textContent("body"), { timeout: 15000 }).toContain("Clientes atualizados");
    expect(await p.getAttribute("[data-clsync]", "aria-label")).toContain("Pedidos");
    for (const t of ["inicio", "clientes", "receber", "lucro", "relatorios"]) { await p.evaluate((t: any) => (window as any).__painel.go(t, ""), t); await p.waitForTimeout(200); }
    await p.evaluate(() => (window as any).__painel.go("clientes", "")); await p.waitForTimeout(800); await p.screenshot({ path: "/tmp/painel-real-clientes.png" });
    await p.evaluate(() => { const S = (window as any).__painel.S; S.finAba = "receber"; (window as any).__painel.go("receber", ""); }); await p.waitForTimeout(800); await p.screenshot({ path: "/tmp/painel-real-financeiro.png" });
    expect(erros).toEqual([]);
  }, 120_000);

  it("anotação do pedido e ficha do produto gravam e voltam depois de recarregar; janela do pedido com endereço e valores", async () => {
    const { p, erros } = await abrir();
    await p.waitForSelector("#rl-login");
    await p.fill("#rl-e", "dono@exemplo.com"); await p.fill("#rl-s", "Senha-forte-123"); await p.click("#rl-login form > button");
    await p.waitForSelector("#rl-faixa");
    const n = await p.evaluate(() => { const S = (window as any).__painel.S; const x = S.pedidos.find((q: any) => q.real); x.nota = "Entregar depois das 18h"; const pr = S.produtos.find((q: any) => q.real); pr.f = { ...(pr.f || {}), peso: "1,2" }; return { n: x.n, sku: pr.sku, vals: x.vals, endTxt: x.endTxt }; });
    expect(n.vals.map((v: any) => v[0])).toContain("Frete");
    await p.evaluate(() => (window as any).__painelReal.conferirMudancas());
    await p.evaluate(() => (window as any).__painelReal.espera());
    await p.reload(); await p.waitForSelector("#rl-faixa");
    await expect.poll(() => p.evaluate((n: any) => (window as any).__painel.S.pedidos.find((q: any) => q.n === n)?.nota, n.n), { timeout: 15000 }).toBe("Entregar depois das 18h");
    expect(await p.evaluate((s: any) => (window as any).__painel.S.produtos.find((q: any) => q.sku === s).f.peso, n.sku)).toBe("1,2");
    // promoção: só quem tem preço promocional aparece em promoção (antes todos apareciam)
    const promo = await p.evaluate(() => (window as any).__painel.S.produtos.filter((q: any) => q.pp > 0 && q.pp < q.pr).length);
    const noBanco = (await env.DB.prepare("SELECT COUNT(*) AS n FROM produtos WHERE preco_promo IS NOT NULL AND preco_promo < preco").first()).n;
    expect(promo).toBe(noBanco);
    // telas que não existem de verdade não abrem; busca e "Sem foto" filtram
    for (const t of ["lucro", "avaliacoes", "historico", "automaticas"]) { await p.evaluate((t: any) => (window as any).__painel.go(t, ""), t); await p.waitForTimeout(150); expect(await p.textContent("#main h1")).toBe(t === "lucro" ? "Financeiro" : "Configurar"); } // 24/12: fora do menu até ficarem prontas
    // Financeiro > aba Lucro e estoque, venda no balcão escondida, Início sem avaliação e sem "Exemplo" nos mais vendidos
    await p.evaluate(() => { const P = (window as any).__painel; P.S.finAba = "lucro"; P.S.lcModo = ""; P.go("receber", ""); }); await p.waitForTimeout(150);
    expect(await p.textContent("#main")).not.toContain("Ainda não ligado"); expect(await p.locator("#main [data-finaba]").count()).toBe(0);
    expect(await p.textContent("#main")).not.toContain("57.656");
    await p.evaluate(() => { const P = (window as any).__painel; P.S.finAba = "rec"; P.go("receber", ""); }); await p.waitForTimeout(150);
    expect(await p.textContent("#main")).not.toContain("Ainda não ligado");
    await p.evaluate(() => (window as any).__painel.go("pdv", "")); await p.waitForTimeout(150);
    expect(await p.textContent("#main")).toContain("Ainda não ligado");
    await p.evaluate(() => (window as any).__painel.go("pedidos", "")); await p.waitForTimeout(150);
    expect(await p.locator('[data-go="pdv"]').evaluateAll((l) => l.filter((e) => (e as HTMLElement).offsetParent).length)).toBe(0);
    await p.evaluate(() => (window as any).__painel.go("inicio", "")); await p.waitForTimeout(150);
    expect(await p.textContent("#main")).not.toContain("avaliação aguardando");
    expect(await p.textContent("#main")).not.toContain("Exemplo");
    // motivo de "Chegou mercadoria" chega ao histórico (antes gravava só "Painel")
    const ps = await p.evaluate(() => (window as any).__painel.S.produtos.find((q: any) => q.real && !q.v && !q.noctl).sku);
    await p.evaluate(() => (window as any).__painel.go("produtos", ""));
    await p.evaluate((s: any) => { const b = document.createElement("button"); b.dataset.qm = `add|${s}`; document.body.appendChild(b); b.click(); b.remove(); }, ps);
    await p.fill('[data-qmi="0"]', "3"); await p.selectOption("#qmMot", "Devolução de cliente"); await p.fill("#qmObs", "NF 77");
    await p.click("[data-qmgo]"); await p.click("[data-qmok]");
    await expect.poll(async () => (await env.DB.prepare("SELECT m.motivo FROM movimentos_estoque m JOIN produtos x ON x.id=m.produto_id WHERE x.sku=? ORDER BY m.id DESC LIMIT 1").bind(ps).first())?.motivo, { timeout: 15000 }).toBe("Devolução de cliente · NF 77");
    // descrição mudada no painel: avisa que não vai para o site (antes dizia "Nada para publicar")
    await p.evaluate(() => { const S = (window as any).__painel.S; const x = S.produtos.find((q: any) => q.real); x.f = { ...(x.f || {}), desc: "Texto novo" }; });
    let alerta = ""; p.once("dialog", (d) => { alerta = d.message(); d.dismiss(); });
    await p.evaluate(() => { const b = document.createElement("button"); b.id = "pubGo"; document.body.appendChild(b); b.click(); b.remove(); });
    await expect.poll(async () => alerta + (await p.locator("#layer").innerText())).toContain("descrição"); await p.evaluate(() => (window as any).__painel.closeSheet());
    await p.evaluate(() => { const P = (window as any).__painel; P.S.pview = "produtos"; P.go("produtos", ""); }); await p.waitForTimeout(150);
    const total = await p.locator("[data-prq]").count(); expect(total).toBe(1);
    const sku0 = await p.evaluate(() => (window as any).__painel.S.produtos[5].sku);
    await p.fill("[data-prq]", sku0); await p.waitForTimeout(200);
    expect(await p.evaluate(() => (window as any).__painel.S.prq)).toBe(sku0);
    expect(erros).toEqual([]);
  }, 120_000);

  it("código de barras: leitor USB/Enter na busca abre o produto no sabor certo; o leitor do iPhone (ZXing) lê EAN-13", async () => {
    const ean = (b: string) => { let t = 0; for (let i = 0; i < 12; i++) t += +b[i] * (i % 2 ? 3 : 1); return b + ((10 - (t % 10)) % 10); };
    const alvo: any = await env.DB.prepare("SELECT v.produto_id AS pid, v.rotulo, p.sku FROM variacoes v JOIN produtos p ON p.id=v.produto_id WHERE (SELECT COUNT(*) FROM variacoes w WHERE w.produto_id=p.id) >= 3 ORDER BY p.id, v.ordem LIMIT 1 OFFSET 1").first();
    const cod = ean("789555000123");
    await env.DB.prepare("UPDATE variacoes SET ean=?, sku='FILHO-TESTE-2' WHERE produto_id=? AND rotulo=?").bind(cod, alvo.pid, alvo.rotulo).run();
    // repetido no Olist: vem do banco, como na vida real (mudar só na tela seria gravado, recusado e desfeito no meio do teste)
    const rep = ean("789555000456");
    await env.DB.prepare("UPDATE variacoes SET ean=? WHERE produto_id=? AND rotulo IN (SELECT rotulo FROM variacoes WHERE produto_id=? AND rotulo<>? LIMIT 2)").bind(rep, alvo.pid, alvo.pid, alvo.rotulo).run();
    const { p, erros } = await abrir();
    await p.waitForSelector("#rl-login");
    await p.fill("#rl-e", "dono@exemplo.com"); await p.fill("#rl-s", "Senha-forte-123"); await p.click("#rl-login form > button");
    await p.waitForSelector("#rl-faixa");
    const idx = await p.evaluate(([s, r]: any) => (window as any).__painel.S.produtos.find((x: any) => x.sku === s).v.findIndex((v: any) => v[0] === r), [alvo.sku, alvo.rotulo]);
    for (const [aba, campo] of [["estoque", "[data-estq]"], ["produtos", "[data-prq]"]]) {
      await p.evaluate((a: any) => { const P = (window as any).__painel; P.S.pview = a; P.go("produtos", ""); }, aba); await p.waitForTimeout(150);
      expect(await p.locator('[data-act="scanBusca"]').count()).toBe(1);
      for (const c of [cod, "FILHO-TESTE-2"]) {
        await p.fill(campo, c); await p.press(campo, "Enter");
        await p.waitForSelector(".achado");
        expect(await p.locator(".achado").evaluate((el: any) => el.querySelector("[data-setq]")?.dataset.setq || el.closest("[data-setq]")?.dataset.setq || el.innerHTML)).toContain(`${alvo.sku}|${idx}`);
        await p.evaluate(() => (window as any).__painel.closeSheet()); await p.waitForTimeout(100);
      }
    }
    // código repetido em 2 sabores no Olist: destaca os dois e avisa
    await p.evaluate(() => { const P = (window as any).__painel; P.S.pview = "estoque"; P.go("produtos", ""); }); await p.waitForTimeout(150);
    await p.fill("[data-estq]", rep); await p.press("[data-estq]", "Enter");
    await p.waitForSelector(".achado");
    expect(await p.locator(".achado").count()).toBe(2);
    expect(await p.textContent("body")).toContain("repetido em 2 sabores");
    await p.evaluate(() => (window as any).__painel.closeSheet()); await p.waitForTimeout(100);
    // a janela da câmera abre (sem câmera no teste, avisa e deixa digitar) e não mostra o botão de simular da prévia
    await p.click('[data-act="scanBusca"]');
    await p.waitForSelector("#camIn");
    expect(await p.locator('[data-act="scanSim"]').isVisible()).toBe(false);
    await p.fill("#camIn", cod); await p.press("#camIn", "Enter");
    await p.waitForSelector(".achado");
    // o leitor do iPhone (zxing-cpp em WebAssembly, o mesmo arquivo que o iPhone baixa; já pré-carregado) lê um EAN-13 desenhado
    const lido = await p.evaluate(async (c: string) => {
      await (window as any).__leitorPrep();
      const L = ["0001101","0011001","0010011","0111101","0100011","0110001","0101111","0111011","0110111","0001011"];
      const G = L.map((x) => [...x].reverse().map((b) => (b === "1" ? "0" : "1")).join(""));
      const Rr = L.map((x) => [...x].map((b) => (b === "1" ? "0" : "1")).join(""));
      const PAR = ["LLLLLL","LLGLGG","LLGGLG","LLGGGL","LGLLGG","LGGLLG","LGGGLL","LGLGLG","LGLGGL","LGGLGL"];
      let bits = "101"; for (let i = 1; i <= 6; i++) bits += PAR[+c[0]][i - 1] === "L" ? L[+c[i]] : G[+c[i]];
      bits += "01010"; for (let i = 7; i <= 12; i++) bits += Rr[+c[i]]; bits += "101";
      const cv = document.createElement("canvas"), m = 4; cv.width = (bits.length + 20) * m; cv.height = 120; const g = cv.getContext("2d")!;
      g.fillStyle = "#fff"; g.fillRect(0, 0, cv.width, cv.height); g.fillStyle = "#000";
      [...bits].forEach((b, i) => { if (b === "1") g.fillRect((i + 10) * m, 10, m, 100); });
      const r = await (window as any).ZXingWASM.readBarcodes(g.getImageData(0, 0, cv.width, cv.height), { formats: ["EAN13"], tryHarder: true, maxNumberOfSymbols: 1 });
      return r[0]?.text;
    }, cod);
    expect(lido).toBe(cod);
    expect(erros).toEqual([]);
  }, 90_000);

  it("site em manutenção: painel pede MANUTENÇÃO, grava no servidor, mostra o link do dono e volta ao ar", async () => {
    const { p, erros } = await abrir();
    await p.waitForSelector("#rl-login");
    await p.fill("#rl-e", "dono@exemplo.com"); await p.fill("#rl-s", "Senha-forte-123"); await p.click("#rl-login form > button");
    await p.waitForSelector("#rl-faixa");
    const est = async () => (await (await worker.fetch(new Request(BASE + "/api/loja/estado"), env)).json()).manutencao;
    expect(await est()).toBe(false);
    await p.evaluate(() => (window as any).__painel.go("loja", "")); await p.waitForTimeout(200);
    expect(await p.textContent("#main")).toContain("Site no ar");
    await p.click('[data-lst="manut"]'); await p.waitForSelector("#lstConf");
    await p.click("[data-lstok]"); await p.waitForTimeout(300);
    expect(await est()).toBe(false); // sem digitar, não tira do ar
    await p.fill("#lstConf", "manutenção"); await p.click("[data-lstok]");
    await expect.poll(est, { timeout: 10000 }).toBe(true);
    await p.waitForTimeout(200);
    const link = await p.locator('#main a[href*="?ver="]').getAttribute("href");
    expect(link).toMatch(/^https:\/\/drgigasuplementos\.com\.br\/\?ver=[0-9a-f]{24}$/);
    const ver = new URL(link!).searchParams.get("ver");
    expect((await (await worker.fetch(new Request(BASE + "/api/loja/estado?ver=" + ver), env)).json()).manutencao).toBe(false);
    // recarregar mostra o estado do servidor
    await p.reload(); await p.waitForSelector("#rl-faixa");
    await expect.poll(() => p.evaluate(() => (window as any).__painel.S.lojaSt)).toBe("manut");
    await p.evaluate(() => (window as any).__painel.go("loja", "")); await p.waitForTimeout(200);
    await p.click('[data-lst="aberta"]'); await p.click("[data-lstok]");
    await expect.poll(est, { timeout: 10000 }).toBe(false);
    expect(erros).toEqual([]);
  }, 90_000);

  it("site no ar: botão no Início (Fernando 22/12, \"logo de cara\") mostra o estado e usa a mesma confirmação", async () => {
    const { p, erros } = await abrir();
    await p.waitForSelector("#rl-login");
    await p.fill("#rl-e", "dono@exemplo.com"); await p.fill("#rl-s", "Senha-forte-123"); await p.click("#rl-login form > button");
    await p.waitForSelector("#rl-faixa");
    const est = async () => (await (await worker.fetch(new Request(BASE + "/api/loja/estado"), env)).json()).manutencao;
    await p.evaluate(() => (window as any).__painel.go("inicio", "")); await p.waitForTimeout(300);
    const b = p.locator("#main .lst:not(.on)"), eti = async () => { await p.evaluate(() => (window as any).__painel.go("inicio", "")); const t = await p.textContent(".hjs"); await p.click(".hjs"); return t; };
    expect(await eti()).toContain("Site no ar"); // a etiqueta só mostra o estado e leva a Dados da loja (30/12)
    if (process.env.FOTOS) await p.screenshot({ path: process.env.FOTOS + "/site-botao-inicio.png" });
    await b.click(); await p.waitForSelector("#lstConf");
    if (process.env.FOTOS) { await p.waitForTimeout(600); await p.screenshot({ path: process.env.FOTOS + "/site-botao-confirmar.png" }); }
    await p.click("[data-lstok]"); await p.waitForTimeout(300);
    expect(await est()).toBe(false); // sem digitar MANUTENÇÃO, não sai do ar
    await p.fill("#lstConf", "MANUTENÇÃO"); await p.click("[data-lstok]");
    await expect.poll(est, { timeout: 10000 }).toBe(true);
    await expect.poll(eti).toContain("Site em manutenção");
    if (process.env.FOTOS) { await p.waitForTimeout(400); await p.screenshot({ path: process.env.FOTOS + "/site-botao-manutencao.png" }); }
    await b.click(); await p.click("[data-lstok]"); // voltar ao ar não pede palavra
    await expect.poll(est, { timeout: 10000 }).toBe(false);
    await expect.poll(eti).toContain("Site no ar");
    expect(erros).toEqual([]);
  }, 90_000);

  it("cupons, frete e loja: mostra o que está no site, publica só o que mudou, descartar volta ao site, sem chave não finge", async () => {
    env.GITHUB_TOKEN = "chave-de-teste"; env.PUBLICAR_SITE = "ligado";
    await (await import("../src/espelho-site")).copiarDoSite(env, "teste", true); // catálogo do site no banco (também roda sozinho)
    const { p, erros } = await abrir();
    const alertas: string[] = []; p.on("dialog", (d: any) => { alertas.push(d.message()); d.accept(); });
    await p.waitForSelector("#rl-login");
    await p.fill("#rl-e", "dono@exemplo.com"); await p.fill("#rl-s", "Senha-forte-123"); await p.click("#rl-login form > button");
    await p.waitForSelector("#rl-faixa");
    const orig = JSON.parse(DADOS.toString());
    await expect.poll(() => p.evaluate(() => (window as any).__painel.S.cupons.map((c: any) => c.c).join(",")), { timeout: 15000 }).toBe(orig.config.cupons.map((c: any) => c.codigo).join(","));
    const st = await p.evaluate(() => { const S = (window as any).__painel.S; return { faixas: S.faixas.map((f: any) => [f.km, f.tx, f.gr]), pix: S.pix, parc: S.parc, msgs: S.letreiro.msgs }; });
    expect(st.faixas).toEqual(orig.config.frete.faixasKm.map((f: any) => [f.ateKm, f.taxaCentavos / 100, f.freteGratisAPartirDeCentavos / 100]));
    expect(st.pix).toBe(orig.config.pagamento.condicoes.descontoPixPercentual);
    expect(st.msgs).toEqual(orig.config.letreiroTopo.mensagens);
    const publicar = async (fn: string, arg?: any) => { await expect.poll(() => p.evaluate(() => document.getElementById("pubGo")!.textContent), { timeout: 15000 }).not.toContain("Publicando"); await p.evaluate(([f, a]: any) => { const P = (window as any).__painel; new Function("S", "a", f)(P.S, a); P.S.pend.push("teste"); P.render(); }, [fn, arg]); await confirmar(p, alertas); };
    // 1) desligar um cupom: o site recebe só essa mudança (estoque e o resto iguais)
    const alvo = orig.config.cupons[orig.config.cupons.length - 1].codigo;
    await publicar("S.cupons.find(c=>c.c===a).on=false", alvo);
    await expect.poll(() => PUTS.length, { timeout: 15000 }).toBe(1);
    const esperado = JSON.parse(DADOS.toString()); esperado.config.cupons.find((c: any) => c.codigo === alvo).ativo = false;
    expect(PUTS[0]).toEqual(esperado);
    await expect.poll(() => p.evaluate(() => (window as any).__painel.S.pend.length)).toBe(0);
    // 2) cupom novo pelo formulário (campos guardados em _raw) + faixa de frete
    await publicar("S.cupons.push({c:'TESTE15',tipo:'15% de desconto',regra:'Pedido mínimo R$ 200,00',ate:'',lim:'',on:true,usos:'—',_raw:{t:'pct',v:15,r:'min',mn:200,ate:'2027-01-31',lim:''}});S.faixas[0].tx=6");
    await expect.poll(() => PUTS.length, { timeout: 15000 }).toBe(2);
    expect(PUTS[1].config.cupons.at(-1)).toEqual({ codigo: "TESTE15", tipo: "percent", valor: 15, min: 20000, primeira: false, ativo: true, validade: "2027-01-31" });
    expect(PUTS[1].config.frete.faixasKm[0].taxaCentavos).toBe(600);
    expect(PUTS[1].produtos).toEqual(orig.produtos); // estoque e produtos intactos
    // 2a) pela tela (22/12): 0% no Pix desliga o desconto; cupom deixa de somar com o Pix; ligar/desligar o cupom funciona de verdade
    await expect.poll(() => p.evaluate(() => document.getElementById("pubGo")!.textContent), { timeout: 15000 }).not.toContain("Publicando");
    const nPut = PUTS.length, antes2a = JSON.parse(JSON.stringify(PUTS[nPut - 1]));
    await p.evaluate(() => (window as any).__painel.go("mais", "pagamento")); await p.waitForTimeout(200);
    await p.fill('[data-num="pix"]', ""); await p.press('[data-num="pix"]', "Tab");
    expect(await p.evaluate(() => (window as any).__painel.S.pix)).toBe(orig.config.pagamento.condicoes.descontoPixPercentual); // vazio não vira 0
    await p.fill('[data-num="pix"]', "0"); await p.press('[data-num="pix"]', "Tab");
    await p.evaluate(() => (window as any).__painel.go("vendas", ""));
    await p.click('[data-cppx="0"]'); await p.click('[data-cppxok="0|0"]');
    await p.locator('[data-sw="cp1"]').evaluate((e: any) => e.click());
    await p.evaluate(() => (window as any).__painel.closeSheet()); await confirmar(p, alertas);
    await expect.poll(() => PUTS.length, { timeout: 15000 }).toBe(nPut + 1);
    const e2a = JSON.parse(JSON.stringify(antes2a)); e2a.config.pagamento.condicoes.descontoPixPercentual = 0;
    e2a.config.cupons[0].somaComPix = false; e2a.config.cupons[1].ativo = !antes2a.config.cupons[1].ativo;
    expect(PUTS[nPut]).toEqual(e2a);
    // volta como estava (o campo some quando volta a somar)
    await publicar("S.pix=a[0];S.cupons[0].px=true;S.cupons[1].on=a[1]", [orig.config.pagamento.condicoes.descontoPixPercentual, antes2a.config.cupons[1].ativo]);
    await expect.poll(() => PUTS.length, { timeout: 15000 }).toBe(nPut + 2);
    expect(PUTS[nPut + 1]).toEqual(antes2a);
    // 30/12: "Cliente sempre escolhe entrega ou retirada", pela tela. Desligar grava só a chave; religar tira e o site volta igual
    for (const [on, n] of [[false, 3], [true, 4]] as const) {
      await p.evaluate(() => (window as any).__painel.go("mais", "entrega")); await p.locator('[data-sw="esc"]').waitFor({ state: "attached" });
      expect(await p.locator('[data-sw="esc"]').isChecked()).toBe(!on);
      await p.evaluate(() => (document.querySelector('[data-sw="esc"]') as any).click());
      await confirmar(p, alertas); await expect.poll(() => PUTS.length, { timeout: 15000 }).toBe(nPut + n);
      expect(alertas.at(-1)).toContain("Entrega ou retirada");
      expect(PUTS[nPut + n - 1]).toEqual(on ? antes2a : { ...antes2a, config: { ...antes2a.config, loja: { ...antes2a.config.loja, escolherEntrega: false } } });
      await expect.poll(() => p.evaluate(() => (window as any).__painel.S.pend.length)).toBe(0);
    }
    PUTS.splice(nPut, 4); // o resto do teste conta as publicações a partir daqui
    // 2b) produto: esconder do site e pôr promoção (o resto do produto e do site igual); produto que ainda não existe no site não vai (o preço vai: precos.test.ts)
    const [pa, pb] = orig.produtos.filter((x: any) => x.at !== false && !(x.pp > 0 && x.pp < x.pr) && x.pr > 1000).slice(0, 2);
    await publicar("const A=S.produtos.find(x=>x.sku===a[0]),B=S.produtos.find(x=>x.sku===a[1]);A.site=false;B.pp=B.pr-500", [pa.sku, pb.sku]);
    await expect.poll(() => PUTS.length, { timeout: 15000 }).toBe(3);
    const depois = JSON.parse(JSON.stringify(PUTS[1]));
    depois.produtos.find((x: any) => x.sku === pa.sku).at = false;
    depois.produtos.find((x: any) => x.sku === pb.sku).pp = pb.pr - 500;
    expect(PUTS[2]).toEqual(depois);
    await publicar("S.produtos.push({...S.produtos.find(x=>x.sku===a),sku:'COPIA-1',n:'Cópia'})", pa.sku);
    await expect.poll(() => alertas.join("|"), { timeout: 15000 }).toContain("produto novo ou cópia");
    expect(PUTS.length).toBe(3);
    await descartar(p);
    await expect.poll(() => p.evaluate((k: any) => (window as any).__painel.S.produtos.find((x: any) => x.sku === k).pr, pa.sku), { timeout: 15000 }).toBe(pa.pr);
    // 2c) e-mail no checkout obrigatório: vira config.checkoutEmail; mensagem final (não vai) avisa
    await publicar("S.ped.emailObr=true;S.ped.cpf=true;S.ped.cpfDica='Frase do CPF';S.ped.item=false;S.ped.estq=false;S.ped.cupC=false;S.ped.msg='Outra mensagem'");
    await expect.poll(() => PUTS.length, { timeout: 15000 }).toBe(4);
    expect(PUTS[3].config.checkoutEmail).toEqual({ ativo: true, obrigatorio: true, obrigatorioOnline: true });
    expect(PUTS[2].config.checkoutCpf).toBeUndefined(); // sem mexer, a chave não aparece no site
    expect(PUTS[3].config.checkoutCpf).toEqual({ ativo: true, dica: "Frase do CPF" });
    expect(PUTS[3].config.pagamento).toEqual({ ...PUTS[2].config.pagamento, descontoPorItem: false, conferirEstoque: false, cupomNoCarrinho: false }); // desconto do cupom em cada item
    await expect.poll(() => alertas.join("|"), { timeout: 15000 }).toContain("pedido e checkout (fora o e-mail, o CPF, o desconto por item, a conferência do estoque, o cupom no carrinho e o dinheiro)");
    // 2d) editor da loja: abre com os banners, benefícios, parcerias e objetivos do site; muda texto e publica só isso
    await p.evaluate(() => (window as any).__painel.go("vitrine", "")); await p.waitForTimeout(400); await p.waitForFunction(() => (window as any).__painel.S.lj?.home);
    const lj0 = await p.evaluate(() => { const S = (window as any).__painel.S, h = (t: string) => S.lj.home.find((x: any) => x.tipo === t).cfg; return { b: h("banners").itens.map((x: any) => x.t), pag: h("beneficios").pag, parc: h("parcerias").itens.map((x: any) => x.btn), obj: h("objetivos").itens.map((x: any) => x.l), msgs: S.letreiro.msgs.map((m: any) => m.t ?? m) }; });
    expect(lj0.b).toEqual(PUTS[3].config.bannersCampanha.banners.map((x: any) => x.title));
    expect(lj0.pag).toBe(PUTS[3].config.faixaBeneficios.textoPagamento);
    expect(lj0.parc).toEqual(PUTS[3].config.bannersParceria.map((x: any) => x.botao));
    expect(lj0.obj).toEqual(PUTS[3].config.objetivos.map((x: any) => x.rotulo));
    expect(lj0.msgs).toEqual(PUTS[3].config.letreiroTopo.mensagens); // abrir o editor não troca o letreiro
    await publicar("const h=t=>S.lj.home.find(x=>x.tipo===t).cfg;h('banners').itens[0].t='Banner do teste';h('banners').itens[1].on=false;h('beneficios').pag='Pix com desconto';h('objetivos').itens[0].d='Descrição nova'");
    await expect.poll(() => PUTS.length, { timeout: 15000 }).toBe(5);
    const e5 = JSON.parse(JSON.stringify(PUTS[3]));
    e5.config.bannersCampanha.banners[0].title = "Banner do teste"; e5.config.bannersCampanha.banners[1].visible = false;
    e5.config.faixaBeneficios.textoPagamento = "Pix com desconto"; e5.config.objetivos[0].descricao = "Descrição nova";
    expect(PUTS[4]).toEqual(e5);
    // 2e) banner novo pela tela: imagem do computador e do celular, produto e sabor; a imagem sobe antes do dados.json
    {
      const nAntes = PUTS.length, comSabor = orig.produtos.find((x: any) => x.v?.length > 1);
      await p.evaluate(() => (window as any).__painel.go("vitrine", "")); await p.waitForTimeout(400); await p.waitForFunction(() => (window as any).__painel.S.lj?.home);
      await p.evaluate(() => { const P = (window as any).__painel; P.S.ljSel = P.S.lj.home.find((x: any) => x.tipo === "banners").id; P.S.ljBlk = -1; P.S.vmode = "edit"; P.render(); });
      await p.locator('[data-ljadd="banner"]').evaluate((e: any) => e.click());
      const i = await p.evaluate(() => (window as any).__painel.S.ljBlk), h = await p.evaluate(() => (window as any).__painel.S.lj.home.findIndex((x: any) => x.tipo === "banners")), base = `home.${h}.cfg.itens.${i}`;
      const png = Buffer.from(await p.evaluate(() => { const c = document.createElement("canvas"); c.width = 300; c.height = 106; c.getContext("2d")!.fillRect(0, 0, 90, 90); return c.toDataURL("image/png").split(",")[1]; }), "base64");
      for (const k of ["img", "imgCel"]) { await p.setInputFiles(`[data-ljimg="${base}.${k}"]`, { name: k + ".png", mimeType: "image/png", buffer: k === "img" ? png : Buffer.concat([png, Buffer.from([0])]) }); await expect.poll(() => p.evaluate(([b, k]: any) => { const S = (window as any).__painel.S; return !!b.split(".").reduce((o: any, x: string) => o[x], S.lj)[k]; }, [base, k])).toBe(true); }
      await p.fill(`[data-lj="${base}.t"]`, "Banner com sabor");
      await p.selectOption(`[data-lj="${base}.dt"]`, "produto"); await p.selectOption(`[data-lj="${base}.dv"]`, comSabor.sku);
      { // a lista do link é a dos produtos da loja (30/12: era uma lista fixa de exemplo), e um código que saiu da loja continua aparecendo como escolhido
        const op = () => p.$$eval(`[data-lj="${base}.dv"] option`, (l: any[]) => l.map((x) => x.value).filter(Boolean)), sel = () => p.inputValue(`[data-lj="${base}.dv"]`);
        const loja = await p.evaluate(() => (window as any).__painel.S.produtos.map((x: any) => x.sku)); expect((await op()).sort()).toEqual(loja.sort());
        const troca = (v: string) => p.evaluate(([b, v]: any) => { const P = (window as any).__painel; b.split(".").reduce((o: any, x: string) => o[x], P.S.lj).dv = v; P.render(); }, [base, v]);
        await troca("SKU-QUE-SAIU"); expect(await sel()).toBe("SKU-QUE-SAIU"); await troca(comSabor.sku); expect(await sel()).toBe(comSabor.sku);
      }
      await p.selectOption(`[data-lj="${base}.sab"]`, comSabor.v[1].l);
      if (process.env.FOTOS) await p.screenshot({ path: process.env.FOTOS + "/banner-novo.png" });
      await p.evaluate((b: string) => { const P = (window as any).__painel; b.split(".").reduce((o: any, x) => o[x], P.S.lj).on = true; }, base);
      await confirmar(p, alertas);
      await expect.poll(() => PUTS.length, { timeout: 15000 }).toBe(nAntes + 1);
      expect(IMAGENS.length).toBe(1); // a mesma imagem nos dois lugares sobe uma vez só
      const novo = PUTS[nAntes].config.bannersCampanha.banners.at(-1);
      expect(novo).toMatchObject({ title: "Banner com sabor", visible: true, destinationType: "produto", destinationValue: String(comSabor.id), destinationFlavor: comSabor.v[1].l, imageArt: "arte-pronta", showText: false });
      expect(novo.arteDesktop).toMatch(/^banners\/[0-9a-f]{12}\.webp$/);
      expect(PUTS[nAntes].config.bannersCampanha.banners.slice(0, -1)).toEqual(e5.config.bannersCampanha.banners); // os outros iguais
      // 2f) banners do meio da página: mostra os do site; desliga o primeiro, troca a ordem e a imagem do segundo
      const antesM = PUTS[nAntes], meioSite = antesM.config.bannersMeio ?? [{ id: "meio-whey-2w" }];
      await p.waitForTimeout(500);
      await p.evaluate(() => (window as any).__painel.go("vitrine", "")); await p.waitForTimeout(400); await p.waitForFunction(() => (window as any).__painel.S.lj?.home);
      const vis = await p.evaluate(() => { const P = (window as any).__painel; P.S.ljSel = P.S.lj.home.find((x: any) => x.tipo === "explorar").id; P.S.ljBlk = -1; P.render(); return [P.S.lj.home.find((x: any) => x.tipo === "explorar").cfg.itens.map((x: any) => x.id), document.querySelectorAll(".ljin img.thumb.bn").length]; });
      expect(vis).toEqual([meioSite.map((x: any) => x.id), meioSite.length]);
      if (process.env.FOTOS) await p.screenshot({ path: process.env.FOTOS + "/banners-meio.png" });
      await p.locator('[data-ljadd="meio"]').evaluate((e: any) => e.click());
      const hm = await p.evaluate(() => (window as any).__painel.S.lj.home.findIndex((x: any) => x.tipo === "explorar")), bm = `home.${hm}.cfg.itens.${meioSite.length}`;
      await p.setInputFiles(`[data-ljimg="${bm}.img"]`, { name: "m.png", mimeType: "image/png", buffer: png });
      await expect.poll(() => p.evaluate((b: string) => !!b.split(".").reduce((o: any, x) => o[x], (window as any).__painel.S.lj).img, bm)).toBe(true);
      await p.fill(`[data-lj="${bm}.t"]`, "Banner do meio");
      await p.evaluate((b: string) => { const S = (window as any).__painel.S; b.split(".").reduce((o: any, x) => o[x], S.lj).on = true; S.lj.home.find((x: any) => x.tipo === "explorar").cfg.itens[0].on = false; }, bm);
      await confirmar(p, alertas);
      await expect.poll(() => PUTS.length, { timeout: 15000 }).toBe(nAntes + 2);
      const M = PUTS[nAntes + 1].config.bannersMeio;
      expect(M.length).toBe(meioSite.length + 1); expect(M[0]).toMatchObject({ id: "meio-whey-2w", visible: false, destinationValue: "7", arteDesktop: "c/380.webp" });
      expect(M.at(-1)).toMatchObject({ title: "Banner do meio", visible: true, destinationType: "ofertas" }); expect(M.at(-1).arteDesktop).toMatch(/^banners\/[0-9a-f]{12}\.webp$/);
      expect({ ...PUTS[nAntes + 1], config: { ...PUTS[nAntes + 1].config, bannersMeio: 0 } }).toEqual({ ...antesM, config: { ...antesM.config, bannersMeio: 0 } }); // o resto igual
      // 2g) marcas: abre com a lista que a loja usa; troca logo e cor de uma, desliga outra, esconde o botão do menu
      await p.waitForTimeout(500);
      await p.evaluate(() => (window as any).__painel.go("vitrine", "")); await p.waitForTimeout(400); await p.waitForFunction(() => (window as any).__painel.S.lj?.home);
      await p.evaluate(() => { const P = (window as any).__painel; P.S.ljSel = P.S.lj.home.find((x: any) => x.tipo === "marcas").id; P.S.ljBlk = -1; P.render(); });
      expect(await p.locator(".ljin .ljlogo img").count()).toBe(10);
      if (process.env.FOTOS) await p.screenshot({ path: process.env.FOTOS + "/marcas.png" });
      const hk = await p.evaluate(() => (window as any).__painel.S.lj.home.findIndex((x: any) => x.tipo === "marcas")), bk = `home.${hk}.cfg`;
      await p.locator('.ljin [data-ljblk="0"]').click();
      if (process.env.FOTOS) await p.screenshot({ path: process.env.FOTOS + "/marca-uma.png" });
      await p.setInputFiles(`[data-ljimg="${bk}.itens.0.logo"]`, { name: "l.png", mimeType: "image/png", buffer: png });
      await expect.poll(() => p.evaluate((b: string) => String(b.split(".").reduce((o: any, x) => o[x], (window as any).__painel.S.lj).itens[0].logo).startsWith("data:"), bk)).toBe(true);
      // logo em WebP com fundo transparente continua transparente (sai PNG)
      const webp = await p.evaluate(() => { const c = document.createElement("canvas"); c.width = 40; c.height = 20; c.getContext("2d")!.fillRect(0, 0, 10, 10); return c.toDataURL("image/webp").split(",")[1]; });
      await p.setInputFiles(`[data-ljimg="${bk}.itens.0.logo"]`, { name: "l.webp", mimeType: "image/webp", buffer: Buffer.from(webp, "base64") });
      const doLogo = () => p.evaluate(async (b: string) => { const u = b.split(".").reduce((o: any, x) => o[x], (window as any).__painel.S.lj).itens[0].logo; const i = new Image(); i.src = u; await i.decode(); const c = document.createElement("canvas"); c.width = i.width; c.height = i.height; const g = c.getContext("2d")!; g.drawImage(i, 0, 0); return [u.slice(0, 14), i.width, g.getImageData(i.width - 2, i.height - 2, 1, 1).data[3]]; }, bk);
      await expect.poll(doLogo).toEqual(["data:image/png", 40, 0]);
      // logo fora do centro, com sobra em volta: o painel corta a sobra, usa a cor lisa do arquivo como fundo e mostra o logo inteiro na miniatura
      for (const [cor, fundo] of [["", "#ffffff"], ["#003366", "#003366"], ["#777777", "#777777"], ["", "#ffffff"], ["#003366", "#003366"], ["#777777", "#777777"]] as const) {
        const torto = await p.evaluate((cor: string) => { const c = document.createElement("canvas"); c.width = 400; c.height = 300; const g = c.getContext("2d")!; if (cor) { g.fillStyle = cor; g.fillRect(0, 0, 400, 300); } g.fillStyle = "#d90429"; g.fillRect(20, 200, 120, 60); return c.toDataURL("image/png").split(",")[1]; }, cor);
        await p.setInputFiles(`[data-ljimg="${bk}.itens.0.logo"]`, { name: "torto.png", mimeType: "image/png", buffer: Buffer.from(torto, "base64") });
        await expect.poll(() => p.evaluate(async (b: string) => { const m = b.split(".").reduce((o: any, x) => o[x], (window as any).__painel.S.lj).itens[0], i = new Image(); i.src = m.logo; await i.decode(); return [i.width, i.height, m.fundo]; }, bk)).toEqual([120, 60, fundo]);
        expect(await p.locator(".ljin .ljimg img").first().evaluate((i: any) => getComputedStyle(i).objectFit)).toBe("contain");
        if (process.env.FOTOS) await p.screenshot({ path: process.env.FOTOS + `/marca-torto${cor.slice(1)}.png` });
      }
      // depois de trocar várias vezes, desistir do logo novo devolve a cor do começo, não a do logo anterior
      await p.locator(`.ljin [data-ljimgx="${bk}.itens.0.logo"]`).click();
      expect(await p.evaluate((b: string) => { const m = b.split(".").reduce((o: any, x) => o[x], (window as any).__painel.S.lj).itens[0]; return [m.logo, m.fundo]; }, bk)).toEqual(["", "#ffffff"]);
      await p.setInputFiles(`[data-ljimg="${bk}.itens.0.logo"]`, { name: "l.webp", mimeType: "image/webp", buffer: Buffer.from(webp, "base64") });
      await expect.poll(doLogo).toEqual(["data:image/png", 40, 0]);
      // tirar uma marca e pôr de novo: volta com o logo e a cor do site
      await p.locator('.ljin [data-ljblk="-1"]').click(); await p.locator('.ljin [data-ljblk="9"]').click(); await p.locator(`.ljin [data-ljdel="${bk}.itens|9"]`).click();
      await expect.poll(() => p.evaluate((b: string) => b.split(".").reduce((o: any, x) => o[x], (window as any).__painel.S.lj).itens.length, bk)).toBe(9);
      await p.evaluate((b: string) => { const s = document.createElement("select"); s.dataset.ljaddmarca = b; s.innerHTML = "<option>Now Foods</option>"; document.querySelector(".ljin")!.append(s); s.dispatchEvent(new Event("change", { bubbles: true })); }, bk);
      expect(await p.evaluate((b: string) => b.split(".").reduce((o: any, x) => o[x], (window as any).__painel.S.lj).itens[9], bk)).toEqual({ n: "Now Foods", logo: "", atual: "banners/marca-now-foods.webp", fundo: "#ffffff", on: true });
      await p.evaluate((b: string) => { const c: any = b.split(".").reduce((o: any, x) => o[x], (window as any).__painel.S.lj); c.itens[0].fundo = "#123456"; c.itens[1].on = false; c.menu = false; c.vel = "Devagar"; c.esc = "Genérica, Bendu"; }, bk);
      await confirmar(p, alertas);
      await expect.poll(() => PUTS.length, { timeout: 15000 }).toBe(nAntes + 3);
      const K = PUTS[nAntes + 2].config.marcas;
      expect(K).toMatchObject({ carrossel: true, menu: false, velocidadePxPorSegundo: 28, titulo: "Compre por marca", esconder: ["Genérica", "Bendu"] });
      expect(K.itens.length).toBe(10); expect(K.itens[0]).toMatchObject({ marca: "Byopure", visivel: true, fundo: "#123456" }); expect(K.itens[0].logo).toMatch(/^banners\/[0-9a-f]{12}\.png$/);
      expect(K.itens[1]).toEqual({ marca: "Under Labz", visivel: false, logo: "banners/marca-under-labz.webp", fundo: "#111111" });
      expect({ ...PUTS[nAntes + 2], config: { ...PUTS[nAntes + 2].config, marcas: 0 } }).toEqual({ ...PUTS[nAntes + 1], config: { ...PUTS[nAntes + 1].config, marcas: 0 } }); // o resto igual
      // 2h) temas: abrem desligados mesmo sem a chave no site; por data exige as duas datas; publica só os temas
      await p.waitForTimeout(500);
      await p.evaluate(() => (window as any).__painel.go("vitrine", "")); await p.locator('[data-go="mais"][data-sub="temas"]:visible').first().click(); await p.locator('[data-temo="0|datas"]').waitFor();
      expect(await p.locator('[data-temo="0|desligado"]').getAttribute("aria-pressed")).toBe("true");
      expect(await p.evaluate(() => (window as any).__painel.S.pend.length)).toBe(0);
      await p.locator('[data-temo="0|datas"]').click();
      await p.locator('[data-tema="0|ate"]').fill("2027-01-10"); await p.locator('[data-tema="0|ate"]').dispatchEvent("change");
      await expect.poll(() => p.locator(".err").allInnerTexts().then((l) => l.join())).toContain("depois do começo");
      await p.locator('[data-tema="0|ate"]').fill("2027-02-08"); await p.locator('[data-tema="0|ate"]').dispatchEvent("change");
      await expect.poll(() => p.locator('[data-tema]').count().then(async (n) => n === 4 && !(await p.locator(".err").count()))).toBe(true);
      expect(await p.locator('[data-tema="0|frase"]').inputValue()).toBe(""); // sem frase, como o Fernando escolheu
      await p.locator('[data-tema="0|frase"]').fill("Bom Carnaval"); await p.locator('[data-tema="0|frase"]').dispatchEvent("change");
      await p.locator('[data-sw="tema_0_confete"]').evaluate((e: any) => e.click());
      if (process.env.FOTOS) await p.screenshot({ path: process.env.FOTOS + "/temas.png" });
      await confirmar(p, alertas);
      await expect.poll(() => PUTS.length, { timeout: 15000 }).toBe(nAntes + 4);
      expect(alertas.at(-1)).toContain("Tema Carnaval"); expect(alertas.at(-1)).toContain("confete"); // o resumo diz o que muda
      expect(PUTS[nAntes + 3].config.temas).toEqual({ itens: [{ id: "carnaval", modo: "datas", de: "2027-01-23", ate: "2027-02-08", frase: "Bom Carnaval", efeitos: { sombrinha: true, mascara: true, fitas: true, confete: false } }, { id: "saojoao", modo: "desligado", de: "2027-06-10", ate: "2027-06-29", frase: "", efeitos: { foguete: true, chapeu: true, bandeirinhas: true, faiscas: true } }] });
      expect({ ...PUTS[nAntes + 3], config: { ...PUTS[nAntes + 3].config, temas: 0 } }).toEqual({ ...PUTS[nAntes + 2], config: { ...PUTS[nAntes + 2].config, temas: 0 } }); // o resto igual
      // 2i) Compre junto: abre ligado sem a chave no site; kit de 2 a 4, título; publica só ele
      await p.waitForTimeout(500);
      await p.evaluate(() => (window as any).__painel.go("mais", "junto")); await p.locator('[data-juaba="kits"]').waitFor();
      expect(await p.locator('[data-sw="junto"]').isChecked()).toBe(true);
      expect(await p.evaluate(() => (window as any).__painel.S.pend.length)).toBe(0);
      await p.locator('[data-juaba="vendas"]').click(); expect(await p.locator('[data-sw="juv"]').isChecked()).toBe(false); await p.evaluate(() => (document.querySelector('[data-sw="juv"]') as any).click()); // acha e toca de uma vez: a tela pode se redesenhar entre um e outro
      expect(await p.locator('[data-sw="juv"]').isChecked()).toBe(true);
      await p.locator('[data-juaba="kits"]').click(); await p.locator('[data-jupick="0"]').click();
      const ck = p.locator("#jul [data-jupk]"), skus = [await ck.nth(0).getAttribute("data-jupk"), await ck.nth(1).getAttribute("data-jupk")];
      await ck.nth(0).check(); await p.locator("[data-juok]").click();
      expect(await p.locator("#jul").count()).toBe(1); // com um só não fecha
      await ck.nth(1).check(); await p.locator("[data-juok]").click(); await p.locator('[data-sw="ju_0"]').waitFor({ state: "attached" });
      await p.locator('[data-juaba="tit"]').click(); await p.locator('[data-jutit="treino"]').fill("Kit da casa"); await p.locator('[data-jutit="treino"]').dispatchEvent("change");
      await confirmar(p, alertas);
      await expect.poll(() => PUTS.length, { timeout: 15000 }).toBe(nAntes + 5);
      expect(alertas.at(-1)).toContain("Compre junto"); expect(alertas.at(-1)).toContain("Kit da casa");
      expect(PUTS[nAntes + 4].config.compreJunto).toEqual({ ativo: true, vendas: true, titulos: { treino: "Kit da casa", definicao: "", saude: "" }, kits: [{ skus, ativo: true }] });
      expect({ ...PUTS[nAntes + 4], config: { ...PUTS[nAntes + 4].config, compreJunto: 0 } }).toEqual({ ...PUTS[nAntes + 3], config: { ...PUTS[nAntes + 3].config, compreJunto: 0 } }); // o resto igual
      // 2j) Busca por necessidade (28/12): Loja > Topo da loja; liga sem a chave no site; publica só ela
      await p.waitForTimeout(500);
      await p.evaluate(() => { const { S, V, go } = (window as any).__painel; go("vitrine", ""); V.vitrine(); S.ljSel = "topo"; (window as any).__painel.render(); });
      await p.locator('[data-sw="buscanec"]').first().waitFor({ state: "attached" });
      expect(await p.locator('[data-sw="buscanec"]').first().isChecked()).toBe(true);
      await p.locator('[data-sw="buscanec"]').first().evaluate((e: any) => e.click());
      await confirmar(p, alertas);
      await expect.poll(() => PUTS.length, { timeout: 15000 }).toBe(nAntes + 6);
      expect(alertas.at(-1)).toContain("Busca por necessidade: desligado");
      expect(PUTS[nAntes + 5].config.busca).toEqual({ necessidades: false });
      expect({ ...PUTS[nAntes + 5], config: { ...PUTS[nAntes + 5].config, busca: 0 } }).toEqual({ ...PUTS[nAntes + 4], config: { ...PUTS[nAntes + 4].config, busca: 0 } }); // o resto igual
      // 2k) Botão flutuante do WhatsApp (28/12): Loja > Botão do WhatsApp; desligado sem a chave no site; publica só ele e volta
      const abrirZap = async () => {
        await p.waitForTimeout(500);
        await p.evaluate(() => { const { S, V, go, render } = (window as any).__painel; go("vitrine", ""); V.vitrine(); S.ljSel = "zap"; render(); });
        await p.locator('[data-ljb="rod.zap.on"]').first().waitFor({ state: "attached" });
      };
      await abrirZap();
      expect(await p.locator('[data-ljb="rod.zap.on"]').first().isChecked()).toBe(false);
      expect(await p.locator('[data-lj="rod.zap.msg"]').count()).toBe(0); // o que a loja não lê não aparece
      if (process.env.FOTOS) await p.screenshot({ path: process.env.FOTOS + "/zap.png" });
      await p.locator('[data-ljb="rod.zap.on"]').first().evaluate((e: any) => e.click());
      await confirmar(p, alertas);
      await expect.poll(() => PUTS.length, { timeout: 15000 }).toBe(nAntes + 7);
      expect(alertas.at(-1)).toContain("O botão flutuante do WhatsApp"); expect(alertas.at(-1)).not.toContain("outras partes");
      expect(PUTS[nAntes + 6].config.botaoWhatsapp).toEqual({ visivel: true });
      expect({ ...PUTS[nAntes + 6], config: { ...PUTS[nAntes + 6].config, botaoWhatsapp: 0 } }).toEqual({ ...PUTS[nAntes + 5], config: { ...PUTS[nAntes + 5].config, botaoWhatsapp: 0 } }); // o resto igual
      await abrirZap();
      expect(await p.locator('[data-ljb="rod.zap.on"]').first().isChecked()).toBe(true); // reabre como está no site
      await p.locator('[data-ljb="rod.zap.on"]').first().evaluate((e: any) => e.click());
      await confirmar(p, alertas);
      await expect.poll(() => PUTS.length, { timeout: 15000 }).toBe(nAntes + 8);
      expect(PUTS[nAntes + 7].config.botaoWhatsapp).toEqual({ visivel: false });
      // 2l) Rodapé (28/12): ligado sem a chave no site; CNPJ errado é recusado; publica só ele e reabre igual
      const abrirRodape = async () => {
        await p.waitForTimeout(500);
        await p.evaluate(() => { const { S, V, go, render } = (window as any).__painel; go("vitrine", ""); V.vitrine(); S.ljSel = "rodape"; render(); });
        await p.locator('[data-lj="rod.rodape.cnpj"]').first().waitFor();
      };
      await abrirRodape();
      expect(await p.evaluate(() => (window as any).__painel.S.lj.rod.rodape)).toEqual({ on: true, sobre: "", cnpj: "", razao: "", insta: "", trocas: "", priv: "", end: true, hor: true, pag: true });
      await p.locator('[data-lj="rod.rodape.cnpj"]').first().fill("11.222.333/0001-82");
      await confirmar(p, alertas);
      await expect.poll(() => alertas.join("|"), { timeout: 15000 }).toContain("CNPJ inválido");
      expect(PUTS.length).toBe(nAntes + 8);
      await abrirRodape();
      await p.locator('[data-lj="rod.rodape.cnpj"]').first().fill("11222333000181");
      await p.locator('[data-lj="rod.rodape.insta"]').first().fill("https://www.instagram.com/loja.exemplo/?hl=pt");
      await p.locator('[data-lj="rod.rodape.trocas"]').first().fill("Texto de trocas");
      if (process.env.FOTOS) await p.screenshot({ path: process.env.FOTOS + "/rodape.png" });
      await confirmar(p, alertas);
      await expect.poll(() => PUTS.length, { timeout: 15000 }).toBe(nAntes + 9);
      expect(alertas.at(-1)).not.toContain("outras partes");
      expect(PUTS[nAntes + 8].config.rodape).toEqual({ visivel: true, sobre: "", cnpj: "11.222.333/0001-81", razaoSocial: "", instagram: "loja.exemplo", trocas: "Texto de trocas", privacidade: "", mostrarEndereco: true, mostrarHorario: true, mostrarPagamento: true });
      expect({ ...PUTS[nAntes + 8], config: { ...PUTS[nAntes + 8].config, rodape: 0 } }).toEqual({ ...PUTS[nAntes + 7], config: { ...PUTS[nAntes + 7].config, rodape: 0 } }); // o resto igual
      await abrirRodape();
      expect(await p.locator('[data-lj="rod.rodape.insta"]').first().inputValue()).toBe("@loja.exemplo");
      PUTS.splice(nAntes, 9);
    }
    // parte do editor que ainda não publica: avisa
    await p.evaluate(() => (window as any).__painel.go("vitrine", "")); await p.waitForTimeout(300);
    await publicar("S.lj.tema.fTit='Inter'");
    await expect.poll(() => alertas.join("|"), { timeout: 15000 }).toContain("outras partes do editor da loja");
    expect(PUTS.length).toBe(5);
    await descartar(p);
    // 3) cupom de frete grátis (regra R1 não definida) não vai
    await publicar("S.cupons.push({c:'FRETEX',tipo:'Frete grátis',regra:'Todos os clientes',on:true,_raw:{t:'frete',v:0,r:'todos',mn:0,ate:'',lim:''}})");
    await expect.poll(() => alertas.join("|"), { timeout: 15000 }).toContain("frete grátis ainda não existe no site");
    expect(PUTS.length).toBe(5);
    // 4) descartar volta ao que está no site
    await descartar(p);
    await expect.poll(() => p.evaluate(() => (window as any).__painel.S.cupons.some((c: any) => c.c === "FRETEX"))).toBe(false);
    expect(await p.evaluate(() => (window as any).__painel.S.faixas[0].tx)).toBe(6);
    // 5) sem a chave do GitHub: avisa e não muda nada
    delete env.GITHUB_TOKEN;
    await p.reload(); await p.waitForSelector("#rl-faixa"); await p.waitForTimeout(500);
    await publicar("S.pix=7");
    await expect.poll(() => alertas.join("|"), { timeout: 15000 }).toContain("falta a chave do GitHub");
    expect(PUTS.length).toBe(5);
    expect(erros).toEqual([]);
  }, 120_000);
});
