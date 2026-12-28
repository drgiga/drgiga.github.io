// Painel do parceiro (22/12): PIN, bloqueio, sessão e, principalmente, o que NÃO pode sair na resposta.
import { describe, it, expect, beforeAll, afterAll } from "vitest";
import { createRequire } from "node:module";
import { readFileSync, existsSync } from "node:fs";
import { resolve } from "node:path";
import { ambiente } from "./ambiente";
import worker from "../src/index";
import { importar } from "../src/catalogo";

const { chromium } = createRequire(import.meta.url)("playwright");
const PUB = resolve(__dirname, "../publico"), BASE = "https://drgiga-plataforma.teste", dados = JSON.parse(readFileSync(resolve(__dirname, "./amostra/dados.json"), "utf8"));
const SEGREDOS = ["Maria Paciente Segredo", "81977776666", "Rua Sigilosa", "obs confidencial", "nota interna", "d@exemplo.com", "Outro Parceiro", "OUTROCUPOM", "Whey Comprado", "DG7"];
let env: any, fim: any, nav: any, admin = "";
const req = (c: string, b: any, ck = "", h: any = {}) => worker.fetch(new Request(BASE + c, { method: "POST", headers: { "Content-Type": "application/json", Cookie: ck, "CF-Connecting-IP": "1.1.1.1", ...h }, body: JSON.stringify(b) }), env);
const acesso = async (id: number, acao: string) => { const r = await req(`/api/admin/parceiros/${id}/acesso`, { acao }, admin); return { st: r.status, ...((await r.json()) as any) }; };
const tk = (l: string) => l.split("#")[1];
const entrar = async (a: string, pin: string) => { const r = await req("/api/parceiro/entrar", { a, pin }); return { st: r.status, ck: (r.headers.get("Set-Cookie") ?? "").split(";")[0], bruto: r.headers.get("Set-Cookie") ?? "", j: (await r.json()) as any }; };
const conta = async (a: string, ck: string) => { const r = await req("/api/parceiro/conta", { a }, ck); const t = await r.text(); return { st: r.status, t, j: JSON.parse(t) }; };
let n = 7000;
const pedido = (cupom: string, situacao: string, base: number, em: string, teste = 0) => { const k = ++n; return env.DB.batch([
  env.DB.prepare("INSERT INTO pedidos (id, numero, cliente_id, situacao, pagamento_forma, pagamento_status, entrega, endereco, subtotal, desconto, desconto_pix, frete, total, observacao, cupom, cupom_digitado, base_cupom, teste, criado_em, atualizado_em) VALUES (?,?,1,?,'pix','pendente','entrega',?,?,0,0,1000,?,?,?,?,?,?,?,?)").bind("DG" + k, k, situacao, '{"rua":"Rua Sigilosa"}', base, base + 1000, "obs confidencial", cupom, cupom, base, teste, em, em),
  env.DB.prepare("INSERT INTO pedido_itens (pedido_id, linha, produto_id, nome, quantidade, unitario) VALUES (?,1,7,'Whey Comprado',1,?)").bind("DG" + k, base)]); };
let A: any, B: any;

beforeAll(async () => {
  ({ env, fim } = await ambiente({ SETUP_TOKEN: "codigo-de-instalacao-teste" }));
  await importar(env, dados, "teste");
  await req("/api/admin/instalar", { setup: "codigo-de-instalacao-teste", nome: "Dono", email: "d@exemplo.com", senha: "Senha-forte-123" });
  admin = (await req("/api/admin/entrar", { email: "d@exemplo.com", senha: "Senha-forte-123" })).headers.get("Set-Cookie")!.split(";")[0];
  const skus = dados.produtos.filter((p: any) => p.b === "Byopure").map((p: any) => p.sku);
  const cupom = (codigo: string, nome: string) => ({ codigo, tipo: "percent", valor: 20, ativo: true, skus, pcts: { [skus[0]]: 15 }, pagina: { nome, titulo: "x", marca: "Byopure", foto: "parceiros/03e649133e6f.webp" } });
  await env.DB.prepare("UPDATE config SET valor=? WHERE chave='cupons'").bind(JSON.stringify([cupom("SAMUELNUTRI", "Samuel Henrique"), cupom("OUTROCUPOM", "Outro Parceiro")])).run();
  const t0 = "2026-01-01T00:00:00.000Z";
  await env.DB.batch([
    env.DB.prepare("INSERT INTO clientes (id, nome, telefone, criado_em) VALUES (1,'Maria Paciente Segredo','81977776666',?)").bind(t0),
    env.DB.prepare("INSERT INTO parceiros (id,nome,tipo,telefone,cupom,criado_em) VALUES (1,'Samuel Henrique','nutri','81911112222','SAMUELNUTRI',?),(2,'Outro Parceiro','nutri',NULL,'OUTROCUPOM',?),(3,'Clientes antigos','cli',NULL,'PARCEIROX',?)").bind(t0, t0, t0),
    env.DB.prepare("INSERT INTO parceiro_taxas (parceiro_id,pct,desde) VALUES (1,8,?),(2,8,?)").bind(t0, t0),
  ]);
  const h = (d: number) => new Date(Date.now() - d * 864e5).toISOString();
  await pedido("SAMUELNUTRI", "entregue", 243120, h(40)); await pedido("SAMUELNUTRI", "retirado", 41230, h(35)); await pedido("SAMUELNUTRI", "novo", 11391, h(1));
  await pedido("SAMUELNUTRI", "cancelado", 99900, h(2)); await pedido("SAMUELNUTRI", "entregue", 88800, h(2), 1); await pedido("OUTROCUPOM", "entregue", 77700, h(2));
  await env.DB.prepare("INSERT INTO parceiro_usos (parceiro_id,valor,nota,por,em) VALUES (1,5990,'nota interna','d@exemplo.com',?)").bind(h(3)).run();
  nav = await chromium.launch();
});
afterAll(async () => { await nav?.close(); await fim?.(); });

describe("painel do parceiro", () => {
  it("só o dono cria; o PIN não fica guardado nem auditado; clientes antigos não têm painel", async () => {
    expect((await req("/api/admin/parceiros/1/acesso", { acao: "criar" })).status).toBe(401);
    A = await acesso(1, "criar"); B = await acesso(2, "criar");
    expect(A.pin).toMatch(/^\d{6}$/); expect(tk(A.link).length).toBeGreaterThan(40);
    const g = JSON.stringify([(await env.DB.prepare("SELECT * FROM parceiro_acesso").all()).results.map((x: any) => x.pin_hash), (await env.DB.prepare("SELECT * FROM auditoria").all()).results]);
    expect(g).not.toContain(A.pin); expect(g).not.toContain(tk(A.link));
    expect((await acesso(1, "criar")).st).toBe(409); expect((await acesso(3, "criar")).st).toBe(400);
    // nem o painel do dono recebe o hash
    const l = await (await worker.fetch(new Request(BASE + "/api/admin/parceiros", { headers: { Cookie: admin } }), env)).text();
    expect(l).not.toContain("pbkdf2"); expect(JSON.parse(l).itens.find((x: any) => x.id === 1).acesso.link).toBe(A.link);
  });

  it("a resposta só traz o que é dele e o necessário", async () => {
    const e = await entrar(tk(A.link), A.pin); expect(e.st).toBe(200);
    expect(e.bruto).toMatch(/HttpOnly; Secure; SameSite=Strict/); expect(e.bruto).toContain("Path=/api/parceiro");
    const { j, t } = await conta(tk(A.link), e.ck);
    for (const s of [...SEGREDOS, "81911112222"]) expect(t, s).not.toContain(s);
    // campos permitidos, um por um: campo novo precisa passar por aqui
    expect(Object.keys(j).sort()).toEqual(["aLiberar", "foto", "indicar", "linha", "loja", "meses", "nome", "pct", "primeiro", "produtos", "recebe", "saldo", "tipo", "usado", "usos", "vendas"]);
    for (const v of j.vendas) expect(Object.keys(v).sort()).toEqual(["compra", "credito", "dia", "liberado"]);
    for (const u of j.usos) expect(Object.keys(u).sort()).toEqual(["dia", "forma", "valor"]);
    for (const p of j.produtos) expect(Object.keys(p).sort()).toEqual(["foto", "nome", "preco"]);
    // cancelado e teste não contam
    expect(j.vendas.length).toBe(3); const c = (x: number) => Math.round(x * 0.08);
    expect(j).toMatchObject({ saldo: c(243120) + c(41230) - 5990, aLiberar: c(11391), usado: 5990, indicar: { link: "https://drgiga.github.io/?nutri=SAMUELNUTRI", desconto: 20, ate: true, marca: "Byopure" } });
    expect(j.meses.reduce((a: number, m: any) => a + m.credito, 0)).toBe(j.saldo + j.usado + j.aLiberar);
    expect(j.produtos.length).toBe(3); for (const p of j.produtos) expect(p.preco).toBeLessThanOrEqual(j.saldo);
    // antes do PIN: só primeiro nome, foto pública e loja
    const pt = await (await req("/api/parceiro/porta", { a: tk(A.link) })).json() as any;
    expect(Object.keys(pt).sort()).toEqual(["foto", "loja", "nome"]); expect(pt.nome).toBe("Samuel");
  });

  it("sessão de um parceiro não abre o outro, nem o painel da loja, e outro site não chama", async () => {
    const e = await entrar(tk(A.link), A.pin);
    expect((await conta(tk(B.link), e.ck)).st).toBe(401); expect((await conta(tk(A.link), "")).st).toBe(401);
    for (const ck of [e.ck, e.ck.replace("dg_parceiro", "dg_sessao")]) for (const u of ["/api/admin/parceiros", "/api/admin/pedidos", "/api/admin/clientes"]) expect((await worker.fetch(new Request(BASE + u, { headers: { Cookie: ck } }), env)).status).toBe(401);
    const adm = admin.replace("dg_sessao", "dg_parceiro"); expect((await conta(tk(A.link), adm)).st).toBe(401);
    const o = await req("/api/parceiro/conta", { a: tk(A.link) }, e.ck, { Origin: "https://drgiga.github.io" });
    expect(o.status).toBe(403); expect(o.headers.get("Access-Control-Allow-Origin")).toBeNull();
    for (const a of ["", "x", "' OR 1=1 --", "a".repeat(43), null]) expect((await req("/api/parceiro/porta", { a })).status).toBe(404);
  });

  it("PIN errado: espera depois de 5 e trava em 20, mesmo com tentativas ao mesmo tempo", async () => {
    const t = tk(B.link), ruim = B.pin === "111222" ? "111223" : "111222";
    const r = await Promise.all(Array.from({ length: 12 }, () => entrar(t, ruim)));
    expect(r.filter((x) => x.st === 401).length).toBe(5); expect(r.filter((x) => x.st === 429).length).toBe(7);
    expect((await entrar(t, B.pin)).st).toBe(429); // na espera nem o certo entra
    for (let i = 0; i < 3; i++) { await env.DB.prepare("UPDATE parceiro_acesso SET bloqueado_ate='2020-01-01' WHERE parceiro_id=2").run(); for (let k = 0; k < 5; k++) await entrar(t, ruim); }
    await env.DB.prepare("UPDATE parceiro_acesso SET bloqueado_ate='2020-01-01' WHERE parceiro_id=2").run();
    const x = await entrar(t, B.pin); expect(x.st).toBe(429); expect(x.j.erro).toContain("PIN novo");
    const novo = await acesso(2, "pin"); expect((await entrar(t, novo.pin)).st).toBe(200); expect((await entrar(t, B.pin)).st).toBe(novo.pin === B.pin ? 200 : 401);
    B.pin = novo.pin; expect((await entrar(tk(A.link), A.pin)).st).toBe(200); // o erro de um não trava o outro
  });

  it("trocar o PIN, bloquear, sair e excluir derrubam a sessão na hora", async () => {
    let e = await entrar(tk(A.link), A.pin); A.pin = (await acesso(1, "pin")).pin; expect((await conta(tk(A.link), e.ck)).st).toBe(401);
    e = await entrar(tk(A.link), A.pin); await acesso(1, "bloquear");
    expect((await conta(tk(A.link), e.ck)).st).toBe(401); expect((await entrar(tk(A.link), A.pin)).st).toBe(404); expect((await req("/api/parceiro/porta", { a: tk(A.link) })).status).toBe(404);
    await acesso(1, "liberar"); expect((await conta(tk(A.link), e.ck)).st).toBe(401); // liberar não ressuscita sessão antiga
    e = await entrar(tk(A.link), A.pin); expect((await conta(tk(A.link), e.ck)).st).toBe(200); await req("/api/parceiro/sair", {}, e.ck); expect((await conta(tk(A.link), e.ck)).st).toBe(401);
    e = await entrar(tk(A.link), A.pin); await env.DB.prepare("UPDATE parceiro_sessoes SET expira_em='2020-01-01'").run(); expect((await conta(tk(A.link), e.ck)).st).toBe(401);
    const s = await entrar(tk(B.link), B.pin); await env.DB.batch([env.DB.prepare("DELETE FROM parceiro_taxas WHERE parceiro_id=2"), env.DB.prepare("DELETE FROM parceiros WHERE id=2")]);
    expect((await conta(tk(B.link), s.ck)).st).toBe(401); expect((await env.DB.prepare("SELECT COUNT(*) n FROM parceiro_acesso WHERE parceiro_id=2").first()).n).toBe(0);
  });

  it("link desligado: some o Indicar, o crédito continua; saldo negativo é avisado", async () => {
    const c = JSON.parse((await env.DB.prepare("SELECT valor FROM config WHERE chave='cupons'").first()).valor), e = await entrar(tk(A.link), A.pin);
    await env.DB.prepare("UPDATE config SET valor=? WHERE chave='cupons'").bind(JSON.stringify(c.map((x: any) => ({ ...x, ativo: false })))).run();
    const d = (await conta(tk(A.link), e.ck)).j; expect(d.indicar).toBeNull(); expect(d.saldo).toBeGreaterThan(0);
    await env.DB.prepare("UPDATE config SET valor=? WHERE chave='cupons'").bind(JSON.stringify(c)).run();
  });

  it("devolução depois da entrega desconta o crédito; compra do próprio parceiro não gera; saldo pode ficar devendo", async () => {
    const lista = async (id = 1) => ((await (await worker.fetch(new Request(BASE + "/api/admin/parceiros", { headers: { Cookie: admin } }), env)).json()) as any).itens.find((x: any) => x.id === id);
    const ajustar = async (ped: string, b: any, ck = admin, id = 1) => (await req(`/api/admin/parceiros/${id}/vendas/${ped}`, b, ck)).status;
    const c = (x: number) => Math.round(x * 0.08), antes = await lista(), e = await entrar(tk(A.link), A.pin);
    expect(await ajustar("DG7001", { devolvido: 100 }, "")).toBe(401); expect(await ajustar("DG7001", { devolvido: 100 }, e.ck)).toBe(401); // só o dono
    for (const x of [-1, 243121, 1.5, "abc"]) expect(await ajustar("DG7001", { devolvido: x })).toBe(400);
    expect(await ajustar("DG7001", { proprio: "sim" })).toBe(400);
    expect(await ajustar("DG7006", { devolvido: 1 })).toBe(404); expect(await ajustar("DG7004", { devolvido: 1 })).toBe(404); // venda de outro parceiro e cancelada
    // parte: sai só o crédito do que voltou
    expect(await ajustar("DG7001", { devolvido: 43120 })).toBe(200);
    expect(await lista()).toMatchObject({ vendido: antes.vendido - 43120, saldo: c(200000) + c(41230) - 5990, usado: 5990, aLiberar: c(11391) });
    let j = (await conta(tk(A.link), e.ck)).j; expect(j.vendas.find((v: any) => v.devolvido)).toMatchObject({ compra: 200000, devolvido: 43120, credito: 16000, liberado: true });
    expect(j.meses.reduce((a: number, m: any) => a + m.credito, 0)).toBe(j.saldo + j.usado + j.aLiberar);
    // tudo, com o crédito já usado: fica devendo e não dá para usar mais
    expect(await ajustar("DG7001", { devolvido: 243120 })).toBe(200); expect(await ajustar("DG7002", { devolvido: 41230 })).toBe(200);
    expect((await lista()).saldo).toBe(-5990); expect((await req("/api/admin/parceiros/1/usos", { valor: 1 }, admin)).status).toBe(409);
    j = (await conta(tk(A.link), e.ck)).j; expect(j.saldo).toBe(-5990); expect(j.meses.reduce((a: number, m: any) => a + m.vendas, 0)).toBe(1);
    // desfazer volta ao que era
    expect(await ajustar("DG7001", { devolvido: 0 })).toBe(200); expect(await ajustar("DG7002", { devolvido: 0 })).toBe(200);
    expect(await lista()).toMatchObject({ saldo: antes.saldo, vendido: antes.vendido });
    // marcada à mão, e desmarcada
    expect(await ajustar("DG7001", { proprio: true })).toBe(200); expect((await lista()).saldo).toBe(c(41230) - 5990); expect((await lista()).vendido).toBe(antes.vendido);
    expect(await ajustar("DG7001", { proprio: false })).toBe(200); expect((await lista()).saldo).toBe(antes.saldo);
    // mesmo WhatsApp do parceiro: sozinho, com ou sem o 55 e o 9, só em nutricionista e só de 28/12 em diante; o dono pode dizer que não é
    const tel = (t: string) => env.DB.prepare("UPDATE clientes SET telefone=? WHERE id=1").bind(t).run(), em = async (d: string) => env.DB.prepare("UPDATE pedidos SET criado_em=? WHERE id='DG7003'").bind(d).run();
    const quando = (await env.DB.prepare("SELECT criado_em FROM pedidos WHERE id='DG7003'").first()).criado_em, v3 = async () => (await lista()).vendas.find((x: any) => x.id === "DG7003");
    await em("2027-01-05T12:00:00.000Z"); expect(await v3()).toMatchObject({ proprio: false, credito: c(11391) });
    for (const t of ["8111112222", "558111112222", "81911112222", "5581911112222"]) { await tel(t); expect(await v3()).toMatchObject({ proprio: true, credito: 0 }); }
    expect((await conta(tk(A.link), e.ck)).t).not.toContain("81911112222");
    await em("2026-12-27T12:00:00.000Z"); expect((await v3()).proprio).toBe(false); await em("2027-01-05T12:00:00.000Z");
    await env.DB.prepare("UPDATE parceiros SET tipo='acad' WHERE id=1").run(); expect((await v3()).proprio).toBe(false); await env.DB.prepare("UPDATE parceiros SET tipo='nutri' WHERE id=1").run();
    expect(await ajustar("DG7003", { devolvido: 391 })).toBe(200); expect((await env.DB.prepare("SELECT proprio FROM parceiro_ajustes WHERE pedido_id='DG7003'").first()).proprio).toBeNull(); // salvar a devolução não congela a decisão do telefone
    expect(await ajustar("DG7003", { devolvido: 0, proprio: false })).toBe(200); expect(await v3()).toMatchObject({ proprio: false, credito: c(11391) });
    await tel("81977776666"); await em(quando); await env.DB.prepare("DELETE FROM parceiro_ajustes").run(); expect((await lista()).saldo).toBe(antes.saldo);
  });

  it.skipIf(!existsSync(resolve(PUB, "painel/index.html")))("no navegador: dono cria e manda; parceiro entra, navega e vê os números; nada vaza na tela", async () => {
    const FOTOS = process.env.FOTOS, erros: string[] = [];
    const abrir = async (w: number, h: number, ck: string) => {
      const ctx = await nav.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: 2, timezoneId: "America/Recife", locale: "pt-BR", permissions: ["clipboard-read", "clipboard-write"] }), p = await ctx.newPage(); p.setDefaultTimeout(8000);
      p.on("pageerror", (e: any) => erros.push(String(e))); p.on("console", (m: any) => { if (/Content Security/i.test(m.text())) erros.push(m.text()); }); p.on("dialog", (d: any) => d.accept());
      const csp = /Content-Security-Policy: (.*)/.exec(readFileSync(resolve(PUB, "_headers"), "utf8"))![1]; let jar = ck;
      await p.route("**/*", async (rt: any) => {
        const q = rt.request(), u = new URL(q.url());
        if (u.hostname === "drgiga.github.io") { const f = resolve(process.env.LOJA_DIR ?? resolve(__dirname, "../../.."), "." + u.pathname); return existsSync(f) && /\.\w+$/.test(f) ? rt.fulfill({ status: 200, body: readFileSync(f) }) : rt.fulfill({ status: 404, body: "" }); }
        if (u.origin !== BASE) return rt.fulfill({ status: 404, body: "" });
        if (/^\/(painel|parceiro)\//.test(u.pathname)) { const f = resolve(PUB, "." + (u.pathname.endsWith("/") ? u.pathname + "index.html" : u.pathname)); return existsSync(f) ? rt.fulfill({ status: 200, body: readFileSync(f), headers: { "content-type": f.endsWith(".js") ? "application/javascript" : f.endsWith(".css") ? "text/css" : f.endsWith(".html") ? "text/html" : "application/octet-stream", ...(u.pathname.startsWith("/parceiro/") ? { "content-security-policy": csp } : {}) } }) : rt.fulfill({ status: 404, body: "" }); }
        const r = await worker.fetch(new Request(q.url(), { method: q.method(), headers: { ...q.headers(), Cookie: jar }, body: q.postData() ?? undefined }), env);
        const sc = r.headers.get("Set-Cookie"); if (sc?.startsWith("dg_parceiro")) jar = sc.split(";")[0];
        await rt.fulfill({ status: r.status, headers: Object.fromEntries(r.headers), body: Buffer.from(await r.arrayBuffer()) });
      });
      return p;
    };
    const foto = async (p: any, nome: string, tudo = false) => { if (FOTOS) { await p.waitForTimeout(1200); await p.screenshot({ path: `${FOTOS}/${nome}.png`, fullPage: tudo }); } };
    // dono
    await env.DB.prepare("DELETE FROM parceiro_acesso WHERE parceiro_id=1").run();
    const d = await abrir(390, 844, admin); await d.goto(BASE + "/painel/"); await d.waitForSelector("#rl-faixa");
    await d.evaluate(() => (window as any).__painel.go("parceiros", "")); await d.click('[data-rpver="1"]'); await d.locator("#rpAc").scrollIntoViewIfNeeded(); await foto(d, "a1-criar");
    await d.click('[data-rpac="1/criar"]'); const pin = (await d.textContent("#rpPin"))!; expect(pin).toMatch(/^\d{6}$/); await foto(d, "a2-pin");
    const link = "https://" + (await d.textContent(".sbody .lk")); await d.click('.sheet [data-rpver="1"]'); await d.locator("#rpAc").scrollIntoViewIfNeeded();
    expect(await d.textContent("#rpAc")).toContain("Ainda não entrou"); await foto(d, "a3-criado");
    // parceiro no celular
    const p = await abrir(390, 844, ""); await p.goto(link); await p.waitForSelector(".tc"); await foto(p, "p1-pin");
    const errado = pin === "987123" ? "987124" : "987123"; for (const c of errado) await p.click(`[data-n="${c}"]`); await p.waitForSelector("p.er");
    for (const c of pin) await p.click(`[data-n="${c}"]`); await p.waitForSelector(".hero"); await p.waitForTimeout(1300);
    expect(await p.textContent("#saldo")).toBe("167,58"); await foto(p, "p2-inicio", true);
    expect(await p.$eval("a.bt", (e: any) => getComputedStyle(e).backgroundColor)).toBe("rgb(0, 166, 81)"); // botão verde, não transparente
    expect(await p.$$eval(".v", (l: any[]) => l.filter((e) => e.scrollWidth > e.clientWidth).length)).toBe(0);
    const semSobra = async () => expect(await p.evaluate(() => document.documentElement.scrollWidth)).toBe(390); await semSobra();
    await p.click('.nav [data-aba="vendas"]'); expect(await p.locator(".v").count()).toBe(4); await semSobra(); await foto(p, "p3-vendas", true);
    await p.click('[data-filtro="aliberar"]'); expect(await p.locator(".v").count()).toBe(1); await p.click('[data-filtro="usado"]'); expect(await p.locator(".v").count()).toBe(1); await p.click('[data-filtro="todas"]');
    await p.locator("[data-mes]").last().click(); expect(await p.textContent(".res")).toMatch(/^[1-3]venda/);
    await p.click('.nav [data-aba="indicar"]'); await semSobra(); await foto(p, "p4-indicar", true);
    await p.locator("[data-copiar]").last().click(); expect(await p.evaluate(() => navigator.clipboard.readText())).toBe("https://drgiga.github.io/?nutri=SAMUELNUTRI");
    for (const s of SEGREDOS) expect(await p.content()).not.toContain(s);
    // recarregar continua dentro; bloquear tira
    await p.reload(); await p.waitForSelector(".hero"); await acesso(1, "bloquear"); await p.reload(); await p.waitForSelector("text=Este acesso não está funcionando"); await acesso(1, "liberar");
    // regras: fechadas atrás de um botão; abrem, rolam e fecham
    await p.reload(); await p.waitForSelector(".tc"); await p.keyboard.type(pin); await p.waitForSelector(".hero"); expect(await p.locator(".rg").count()).toBe(0);
    await p.locator(".main [data-regras]").scrollIntoViewIfNeeded(); await foto(p, "r1-botao"); await p.click(".main [data-regras]"); await p.waitForSelector("dialog[open]"); await foto(p, "r2-regras");
    expect(await p.textContent(".rg")).toContain("Você ganha 8% do valor pago nos produtos da linha Byopure"); expect(await p.textContent(".rg")).toContain("16,00 de crédito");
    await p.click(".rg summary >> nth=0"); await p.click(".rg summary >> nth=2"); await foto(p, "r3-devolucao"); for (const n of [1, 3, 4, 5, 6]) await p.click(`.rg summary >> nth=${n}`);
    await semSobra(); await p.locator(".rg li").last().scrollIntoViewIfNeeded(); expect(await p.locator(".rg li").last().isVisible()).toBe(true); await p.click("[data-fechar]"); await p.waitForSelector(".rg", { state: "detached" });
    // dono registra a devolução na ficha; o parceiro vê o desconto
    await d.locator('[data-rpvd="1/DG7001"]').scrollIntoViewIfNeeded(); await foto(d, "r4-ficha"); await d.click('[data-rpvd="1/DG7001"]'); await d.click("[data-rpvdt]"); expect(await d.inputValue("#rpDv")).toBe("2431,20");
    await d.fill("#rpDv", "431,20"); await foto(d, "r5-ajustar"); await d.click("[data-rpvdok]"); await d.waitForSelector("text=devolveu"); await d.click('[data-rpvd="1/DG7003"]'); await d.check("#rpPr"); await d.click("[data-rpvdok]"); await d.waitForSelector("text=compra do parceiro");
    await p.reload(); await p.waitForSelector(".hero"); await p.click('.nav [data-aba="vendas"]'); await p.waitForSelector("text=431,20 devolvidos"); await p.waitForSelector("text=Não gera crédito"); await semSobra(); await foto(p, "r6-vendas", true);
    await env.DB.prepare("DELETE FROM parceiro_ajustes").run();
    // computador
    const c = await abrir(1440, 940, ""); await c.goto(link); await c.waitForSelector(".tc"); await c.keyboard.type(pin); await c.waitForSelector(".side"); expect(await c.locator(".ch").isVisible()).toBe(true); await foto(c, "c1-inicio", true);
    await c.click(".side [data-regras]"); await c.waitForSelector("dialog[open]"); await foto(c, "r7-pc"); await c.keyboard.press("Escape"); await c.waitForSelector(".rg", { state: "detached" }); await c.click('.side [data-aba="vendas"]'); await foto(c, "c2-vendas", true); await c.click('.side [data-aba="indicar"]'); await foto(c, "c3-indicar", true);
    // sem vendas
    await env.DB.batch([env.DB.prepare("UPDATE pedidos SET cupom=NULL, cupom_digitado=NULL"), env.DB.prepare("DELETE FROM parceiro_usos")]);
    const v = await abrir(390, 844, ""); await v.goto(link); await v.waitForSelector(".tc"); await v.keyboard.type(pin); await v.waitForSelector("text=Sua primeira venda começa aqui"); await foto(v, "p5-vazio", true);
    await v.click('.nav [data-aba="vendas"]'); await v.waitForSelector("text=Suas vendas aparecem aqui"); await foto(v, "p6-vendas-vazio", true);
    expect(erros).toEqual([]);
  }, 90_000);
});
