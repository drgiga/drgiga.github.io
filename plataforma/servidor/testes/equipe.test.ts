// Equipe e login (28/12, Fernando): cada pessoa com o seu login, convidada pelo dono. Pessoas inventadas.
import { describe, it, expect, beforeAll, afterAll, beforeEach, vi } from "vitest";
import { createRequire } from "node:module";
import { readFileSync, existsSync } from "node:fs";
import { resolve } from "node:path";
import { createHash } from "node:crypto";
import { ambiente } from "./ambiente";
import worker from "../src/index";
import { linhasDaCopia } from "../src/copia";
import { aceitarConvite } from "../src/equipe";

const { chromium } = createRequire(import.meta.url)("playwright");
const PUB = resolve(__dirname, "../publico"), BASE = "https://painel.teste", SENHA = "Senha-da-ana-2026", pronto = existsSync(resolve(PUB, "painel/index.html"));
let env: any, fim: any, nav: any, dono = "", n = 0;
const erros: string[] = [];
const pede = async (m: string, c: string, b?: any, ck = "", h: any = {}) => {
  const r = await worker.fetch(new Request(BASE + c, { method: m, headers: { Cookie: ck, Origin: BASE, "CF-Connecting-IP": "10.0.0." + n, ...h }, ...(b ? { body: JSON.stringify(b) } : {}) }), env);
  const t = await r.text(); let j: any = t; try { j = JSON.parse(t); } catch {} return { s: r.status, j, ck: (r.headers.get("set-cookie") ?? "").split(";")[0] };
};
const entrar = async (email: string, senha: string) => pede("POST", "/api/admin/entrar", { email, senha });
const convida = async (nome = "Ana Lima", email = "ana@exemplo.com") => { const r = await pede("POST", "/api/admin/equipe", { nome, email }, dono); return { ...r, token: String(r.j.link ?? "").split("#")[1] }; };
const equipe = async () => (await pede("GET", "/api/admin/equipe", undefined, dono)).j.pessoas;

beforeAll(async () => {
  ({ env, fim } = await ambiente({ SETUP_TOKEN: "codigo-de-instalacao-teste" }));
  await pede("POST", "/api/admin/instalar", { setup: "codigo-de-instalacao-teste", nome: "Dono da Loja", email: "dono@exemplo.com", senha: "Senha-forte-123" });
  dono = (await entrar("dono@exemplo.com", "Senha-forte-123")).ck;
}, 60_000);
beforeEach(async () => { n++; await env.DB.batch(["DELETE FROM convites", "DELETE FROM crm_registros", "DELETE FROM tentativas_login", "DELETE FROM sessoes WHERE admin_id<>1", "DELETE FROM admins WHERE id<>1"].map((q) => env.DB.prepare(q))); });
afterAll(async () => { await nav?.close(); await fim?.(); vi.restoreAllMocks(); });

describe("servidor", () => {
  it("convite: cria a própria senha, uma vez só, e entra", async () => {
    const c = await convida(); expect(c.s).toBe(200); expect(c.token.length).toBeGreaterThan(30);
    expect((await entrar("ana@exemplo.com", "convite")).s).toBe(401); // sem senha criada, ninguém entra
    expect((await pede("POST", "/api/convite", { convite: c.token })).j).toEqual({ nome: "Ana Lima", email: "ana@exemplo.com" });
    expect((await pede("POST", "/api/convite", { convite: c.token, senha: "curta" })).s).toBe(400);
    const dois = await Promise.all([SENHA, "Outra-senha-2026"].map((senha) => pede("POST", "/api/convite", { convite: c.token, senha }))); expect(dois.map((x) => x.s).sort()).toEqual([200, 410]);
    const certa = dois[0].s === 200 ? SENHA : "Outra-senha-2026"; const e = await entrar("ana@exemplo.com", certa); expect(e.s).toBe(200);
    expect((await pede("GET", "/api/admin/eu", undefined, e.ck)).j).toMatchObject({ nome: "Ana Lima", papel: "completo" }); expect((await pede("GET", "/api/admin/estado", undefined, e.ck)).s).toBe(200);
    expect((await equipe()).map((x: any) => [x.nome, x.ativo, !!x.entrou])).toEqual([["Dono da Loja", true, true], ["Ana Lima", true, true]]);
  });
  it("o banco guarda só o hash do convite, e a cópia de segurança não leva nada dele", async () => {
    const c = await convida(); expect(JSON.stringify((await env.DB.prepare("SELECT * FROM convites").all()).results)).not.toContain(c.token);
    let t = ""; for await (const l of linhasDaCopia(env) as any) if (l.t) t += JSON.stringify(l); expect(t).not.toContain('"t":"convites"'); expect(t).not.toContain(c.token); expect(t).not.toMatch(/pbkdf2/);
    expect(JSON.stringify(await equipe())).not.toMatch(/hash|pbkdf2/);
  });
  it("convite vencido, trocado ou inventado não vale; muitas tentativas bloqueiam", async () => {
    const a = await convida(), id = (await equipe())[1].id, b = (await pede("POST", "/api/admin/equipe/link", { id }, dono)).j.link.split("#")[1];
    expect((await pede("POST", "/api/convite", { convite: a.token, senha: SENHA })).s).toBe(410);
    await env.DB.prepare("UPDATE convites SET expira_em='2020-01-01T00:00:00.000Z'").run(); expect((await pede("POST", "/api/convite", { convite: b, senha: SENHA })).s).toBe(410);
    for (let i = 0; i < 3; i++) await pede("POST", "/api/convite", { convite: "inventado" }); expect((await pede("POST", "/api/convite", { convite: "inventado" })).s).toBe(429);
  });
  it("tirar o acesso no meio da criação da senha: a pessoa não volta", async () => {
    const c = await convida(), id = (await equipe())[1].id; let vez = 0;
    const DB = new Proxy(env.DB, { get: (o: any, k) => (k === "batch" ? async (l: any) => { if (!vez++) await pede("POST", "/api/admin/equipe/tirar", { id }, dono); return o.batch(l); } : typeof o[k] === "function" ? o[k].bind(o) : o[k]) });
    await expect(aceitarConvite({ ...env, DB }, { convite: c.token, senha: SENHA }, "10.9.9.9")).rejects.toThrow("não vale mais"); expect(vez).toBe(1);
    expect(await env.DB.prepare("SELECT ativo, senha_hash FROM admins WHERE id=?").bind(id).first()).toEqual({ ativo: 0, senha_hash: "sem acesso" }); expect((await entrar("ana@exemplo.com", SENHA)).s).toBe(401);
  });
  it("conta do Olist e empresa que recebe o pagamento: só o dono muda", async () => {
    const c = await convida(); await pede("POST", "/api/convite", { convite: c.token, senha: SENHA }); const ana = (await entrar("ana@exemplo.com", SENHA)).ck;
    for (const [m, u, b] of [["GET", "olist/conectar"], ["POST", "olist2/auto", { ligado: true }], ["PUT", "ajustes/empresas-pagamento", { pix: "asaas" }], ["PUT", "clube/regras", {}], ["POST", "olist2/escrita", {}], ["GET", "olist2/aviso"],
      ["GET", "assistente"], ["PUT", "assistente", { ligado: true }], ["POST", "assistente/chave", {}], ["PUT", "pedidos-olist", {}], ["PUT", "cancelar-olist", { modo: "ligado" }]] as any) expect((await pede(m, "/api/admin/" + u, b, ana)).s, u).toBe(403);
    expect((await pede("GET", "/api/admin/ajustes/empresas-pagamento", undefined, ana)).s).toBe(200); expect((await pede("POST", "/api/admin/olist2/auto", { ligado: false }, dono)).s).toBe(200); expect((await pede("PUT", "/api/admin/ajustes/empresas-pagamento", {}, dono)).s).toBe(200);
  });
  it("WhatsApp da loja, para onde vão os pedidos: só o dono muda; o resto dos dados a pessoa muda", async () => {
    const c = await convida(); await pede("POST", "/api/convite", { convite: c.token, senha: SENHA }); const ana = (await entrar("ana@exemplo.com", SENHA)).ck;
    const loja = { nome: "Loja Exemplo", whatsappNumero: "5581900000001", horarioFuncionamento: "Seg a sex", enderecoRetirada: "Rua Um, 1", retiradaAtiva: true }; env.GITHUB_TOKEN = "simulado";
    await env.DB.prepare("INSERT INTO config (chave, valor, atualizado_em) VALUES ('loja',?,'x') ON CONFLICT(chave) DO UPDATE SET valor=excluded.valor").bind(JSON.stringify(loja)).run();
    const manda = (l: any, ck: string) => pede("POST", "/api/admin/config/publicar", { config: { loja: l } }, ck), numero = async () => JSON.parse((await env.DB.prepare("SELECT valor FROM config WHERE chave='loja'").first()).valor).whatsappNumero;
    const r = await manda({ ...loja, whatsappNumero: "5581900000002" }, ana); expect([r.s, r.j.erro]).toEqual([403, "Só o dono muda o WhatsApp da loja."]); expect(await numero()).toBe("5581900000001");
    expect((await manda({ ...loja, horarioFuncionamento: "Todo dia" }, ana)).s).not.toBe(403); expect((await manda({ ...loja, whatsappNumero: "5581900000002" }, dono)).s).not.toBe(403); delete env.GITHUB_TOKEN; // passam da trava; publicar de verdade tem os testes dele
  });
  it("de outro site não cria senha", async () => { const c = await convida(); expect((await pede("POST", "/api/convite", { convite: c.token, senha: SENHA }, "", { Origin: "https://outro.site" })).s).toBe(403); });
  it("só o dono mexe na equipe; a pessoa convidada não vira dono nem muda o dono", async () => {
    const c = await convida(); await pede("POST", "/api/convite", { convite: c.token, senha: SENHA }); const ana = (await entrar("ana@exemplo.com", SENHA)).ck, id = (await equipe())[1].id;
    for (const ck of ["", ana]) { const s = ck ? 403 : 401;
      expect((await pede("GET", "/api/admin/equipe", undefined, ck)).s).toBe(s); expect((await pede("POST", "/api/admin/equipe", { nome: "X", email: "x@x.com" }, ck)).s).toBe(s);
      for (const u of ["link", "tirar"]) expect((await pede("POST", "/api/admin/equipe/" + u, { id: 1 }, ck)).s).toBe(s); }
    for (const u of ["link", "tirar"]) expect((await pede("POST", "/api/admin/equipe/" + u, { id: 1 }, dono)).s).toBe(409); // nem o dono tira o próprio acesso
    for (const u of ["/api/admin/copia", "/api/admin/loja/manutencao"]) expect((await pede("POST", u, { ligar: true }, ana)).s).toBe(403);
    expect((await pede("POST", "/api/admin/redefinir-senha", { setup: "codigo-de-instalacao-teste", email: "ana@exemplo.com", senha: "Nova-senha-2026" })).s).toBe(404); expect(id).toBeGreaterThan(1);
  });
  it("tirar o acesso vale na hora e convidar de novo devolve o mesmo cadastro", async () => {
    const c = await convida(); await pede("POST", "/api/convite", { convite: c.token, senha: SENHA }); const ana = (await entrar("ana@exemplo.com", SENHA)).ck, id = (await equipe())[1].id;
    const aberto = (await pede("POST", "/api/admin/equipe/link", { id }, dono)).j.link.split("#")[1]; expect((await pede("GET", "/api/admin/eu", undefined, ana)).s).toBe(200); // link de troca não derruba ninguém
    expect((await pede("POST", "/api/admin/equipe/tirar", { id }, dono)).j.pessoas).toHaveLength(1);
    expect((await pede("GET", "/api/admin/eu", undefined, ana)).s).toBe(401); expect((await entrar("ana@exemplo.com", SENHA)).s).toBe(401); expect((await pede("POST", "/api/convite", { convite: aberto, senha: SENHA })).s).toBe(410);
    expect((await pede("POST", "/api/admin/equipe/link", { id }, dono)).s).toBe(409); await convida(); expect((await equipe())[1].id).toBe(id);
  });
  it("trocar a senha pelo link tira a pessoa dos outros aparelhos", async () => {
    const c = await convida(); await pede("POST", "/api/convite", { convite: c.token, senha: SENHA }); const ana = (await entrar("ana@exemplo.com", SENHA)).ck;
    const l = (await pede("POST", "/api/admin/equipe/link", { id: (await equipe())[1].id }, dono)).j.link.split("#")[1]; await pede("POST", "/api/convite", { convite: l, senha: "Senha-nova-da-ana" });
    expect((await pede("GET", "/api/admin/eu", undefined, ana)).s).toBe(401); expect((await entrar("ana@exemplo.com", SENHA)).s).toBe(401); expect((await entrar("ana@exemplo.com", "Senha-nova-da-ana")).s).toBe(200);
  });
  it("recusa dado errado e e-mail repetido", async () => {
    for (const b of [{ nome: "", email: "a@a.com" }, { nome: "A", email: "errado" }]) expect((await pede("POST", "/api/admin/equipe", b, dono)).s).toBe(400);
    expect((await convida("Dono", "DONO@exemplo.com")).s).toBe(409); expect((await equipe())).toHaveLength(1);
  });
  it("histórico do cliente mostra quem fez, quando mais de uma pessoa usa", async () => {
    const c = await convida(); await pede("POST", "/api/convite", { convite: c.token, senha: SENHA }); const ana = (await entrar("ana@exemplo.com", SENHA)).ck;
    const nota = (id: string) => ({ itens: [{ id, tipo: "nota", cliente: "1", nome: "Cliente", texto: "oi" }] }), ver = async () => Object.fromEntries((await pede("GET", "/api/admin/crm", undefined, dono)).j.itens.map((x: any) => [x.id, x.por]));
    await pede("PUT", "/api/admin/crm", nota("nota-dono"), dono); expect(await ver()).toEqual({ "nota-dono": null });
    await pede("PUT", "/api/admin/crm", nota("nota-ana-1"), ana); await pede("PUT", "/api/admin/crm", nota("nota-dono"), ana); expect(await ver()).toEqual({ "nota-dono": "Dono da Loja", "nota-ana-1": "Ana Lima" }); // quem edita não vira autor
  });
});

describe.skipIf(!pronto)("no painel", () => {
  async function pagina(cookie: string, w = 390) {
    nav ||= await chromium.launch(); const ctx = await nav.newContext({ viewport: { width: w, height: 844 } }); let ck = cookie;
    const p = await ctx.newPage(); p.on("pageerror", (x: any) => erros.push(String(x)));
    await ctx.route("**/*", async (rt: any) => {
      const q = rt.request(), u = new URL(q.url()); if (u.origin !== BASE) return rt.fulfill({ status: 200, body: "fora", contentType: "text/html" });
      if (u.pathname.startsWith("/painel/")) { const f = resolve(PUB, "." + (u.pathname.endsWith("/") ? u.pathname + "index.html" : u.pathname)); return existsSync(f) ? rt.fulfill({ status: 200, body: readFileSync(f), contentType: f.endsWith(".js") ? "application/javascript" : "text/html" }) : rt.fulfill({ status: 404, body: "" }); }
      const r = await worker.fetch(new Request(q.url(), { method: q.method(), headers: { ...q.headers(), Cookie: ck, "CF-Connecting-IP": "10.1.0." + n }, body: q.postData() ?? undefined }), env);
      const s = r.headers.get("set-cookie"); if (s) ck = s.split(";")[0];
      await rt.fulfill({ status: r.status, headers: Object.fromEntries(r.headers), body: Buffer.from(await r.arrayBuffer()) });
    });
    return p;
  }
  it("cada arquivo do painel sai com a versão dele: mudou o arquivo, o painel aberto percebe", () => {
    const l = [...readFileSync(resolve(PUB, "painel/index.html"), "utf8").matchAll(/<script src="\/painel\/([\w-]+\.js)\?v=(\w+)"/g)]; expect(l.map((m) => m[1])).toEqual(expect.arrayContaining(["real.js", "equipe.js", "envio.js", "automacoes.js", "fila.js"]));
    for (const [, f, v] of l) expect(v, f).toBe(createHash("sha256").update(readFileSync(resolve(PUB, "painel", f))).digest("hex").slice(0, 8));
  });
  it("do convite ao painel, com o nome de quem entrou", async () => {
    const d = await pagina(dono); await d.goto(BASE + "/painel/#acesso"); await d.waitForSelector("[data-eqnova]"); expect(await d.textContent("#euAv")).toBe("DL");
    await d.click("[data-eqnova]"); await d.click("[data-eqcriar]"); await d.waitForSelector("#eqX:has-text(\"Digite o nome\")");
    await d.fill("#eqN", "Ana <b>Lima"); await d.fill("#eqE", "Ana@Exemplo.com"); await d.click("[data-eqcriar]"); await d.waitForSelector("#eqL"); const link = await d.inputValue("#eqL");
    const zap = new URL((await d.getAttribute('.sheet a[href*="wa.me"]', "href"))!); expect(zap.searchParams.get("text")).toBe(`Oi, Ana! Crie sua senha do painel da loja por este link. Ele vale 24 horas: ${link}`); expect(zap.pathname).toBe("/"); // sem número: a pessoa escolhe o contato no WhatsApp
    const a = await pagina(""); await a.goto(link); await a.waitForSelector("#f:not([hidden])"); expect(await a.textContent("#sub")).toContain("ana@exemplo.com");
    await a.fill("#s1", SENHA); await a.fill("#s2", "outra-coisa-aqui"); await a.click("#bt"); await a.waitForSelector("#msg:has-text(\"não são iguais\")"); await a.fill("#s2", SENHA); await a.click("#bt"); await a.waitForSelector("#ir:not([hidden])"); expect(a.url()).not.toContain("#");
    await a.click("#ir"); await a.fill("#rl-e", "ana@exemplo.com"); await a.fill("#rl-s", SENHA); await a.click("#rl-login form > button"); await a.waitForFunction(() => (window as any).__painel?.S.eu?.papel === "completo" && (window as any).__avisosPode);
    expect(await a.textContent("#main")).toContain(", Ana"); await a.goto(BASE + "/painel/#acesso"); await a.waitForSelector("text=Seu login"); expect(await a.$("[data-eqnova]")).toBeNull();
    for (const [t, sub] of [["inicio"], ["pedidos"], ["receber"], ["clientes"], ["parceiros"], ["clube"], ["relatorios"], ["vitrine"], ["produtos"], ["compartilhar"], ["mais"], ["mais", "estoque"], ["mais", "pagamento"], ["mais", "pedido"], ["mais", "loja"]]) { // convidada: toda tela abre, nada de erro
      await a.evaluate(([t, sub]: any) => (window as any).__painel.go(t, sub ?? ""), [t, sub]); await a.waitForTimeout(250); expect((await a.textContent("#main")).length, t + (sub ?? "")).toBeGreaterThan(30); expect(await a.$("#rl-login"), t).toBeNull(); }
    await a.evaluate(() => (window as any).__painel.go("mais", "loja")); expect(await a.getAttribute('[data-loja="zap"]', "readonly")).not.toBeNull(); expect(await a.getAttribute('[data-loja="hor"]', "readonly")).toBeNull();
    expect(erros).toEqual([]); await a.goto(BASE + "/painel/#acesso");
    await d.reload(); await d.waitForSelector("[data-eqver]"); expect(await d.textContent("#main")).toContain("Ana <b>Lima"); expect(await d.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(390);
    await d.click("[data-eqver]"); await d.click("[data-eqtirar]"); await d.click("[data-eqtirarok]"); await d.waitForFunction(() => !document.querySelector("[data-eqver]")); expect((await equipe())).toHaveLength(1);
    await a.reload(); await a.waitForSelector("#rl-login"); // quem perdeu o acesso volta para o login
    await a.goto(link); await a.waitForSelector("#msg:not([hidden])"); expect(await a.textContent("#msg")).toContain("não vale mais"); expect(erros).toEqual([]);
  });
});
