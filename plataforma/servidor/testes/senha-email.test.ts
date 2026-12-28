// "Esqueci minha senha" pelo e-mail (28/12): desligado sem o e-mail da loja; ligado, link de uso único, com prazo, sem contar quem tem login.
import { describe, it, expect, beforeAll, afterAll, beforeEach, vi } from "vitest";
import { createRequire } from "node:module";
import { ambiente } from "./ambiente";
import worker from "../src/index";
import { hashSenha } from "../src/auth";

const { chromium } = createRequire(import.meta.url)("playwright");
const B = "https://srv", DONO = "dono@exemplo.com", ANTIGA = "Senha-forte-123", NOVA = "Nova-senha-789";
let env: any, fim: any, nav: any, saiu: any[] = [], quebra = false;
const post = async (c: string, b: any, h: any = {}) => { const r = await worker.fetch(new Request(B + c, { method: "POST", headers: { "Content-Type": "application/json", ...h }, body: JSON.stringify(b) }), env); return { status: r.status, j: (await r.json()) as any, ck: r.headers.get("Set-Cookie")?.split(";")[0] ?? "" }; };
const entrar = (senha: string, email = DONO) => post("/api/admin/entrar", { email, senha });
const pedir = (email = DONO, ip = "1.1.1.1") => post("/api/admin/senha-email/pedir", { email }, { "CF-Connecting-IP": ip });
const usar = (link: string, senha?: string) => post("/api/admin/senha-email/nova", { link, senha });
const linkDe = (m: any) => /#nova=([\w.]+)/.exec(m.texto ?? m.text)![1];
const eu = async (ck: string) => (await worker.fetch(new Request(B + "/api/admin/eu", { headers: { Cookie: ck } }), env)).status;
const ligar = () => { env.EMAIL_REMETENTE = "avisos@loja.exemplo"; env.EMAIL = { send: async (m: any) => { if (quebra) throw Object.assign(new Error("x"), { code: "E_INTERNAL" }); saiu.push(m); } }; };
const desligar = () => { delete env.EMAIL; delete env.EMAIL_REMETENTE; };

beforeAll(async () => {
  ({ env, fim } = await ambiente({ SETUP_TOKEN: "codigo-de-instalacao-teste", CHAVE_CRIPTO: "chave-de-teste-com-32-caracteres-ou-mais" })); nav = await chromium.launch();
  await env.DB.prepare("INSERT INTO config (chave, valor) VALUES ('loja', ?) ON CONFLICT(chave) DO UPDATE SET valor=excluded.valor").bind(JSON.stringify({ nome: "Loja Exemplo", logo: "c/1.webp" })).run().catch(async () => env.DB.prepare("INSERT INTO config (chave, valor, atualizado_em) VALUES ('loja', ?, 'x')").bind(JSON.stringify({ nome: "Loja Exemplo", logo: "c/1.webp" })).run());
});
afterAll(async () => { await nav?.close(); await fim?.(); });
beforeEach(async () => {
  vi.useRealTimers(); saiu = []; quebra = false; ligar();
  for (const t of ["sessoes", "tentativas_login", "admins"]) await env.DB.prepare(`DELETE FROM ${t}`).run();
  for (const [id, e, papel, ativo] of [[1, DONO, "dono", 1], [2, "ana@exemplo.com", "completo", 1], [3, "saiu@exemplo.com", "completo", 0]]) await env.DB.prepare("INSERT INTO admins (id, email, nome, senha_hash, papel, ativo, criado_em) VALUES (?,?,'Pessoa <b>',?,?,?,'x')").bind(id, e, await hashSenha(ANTIGA), papel, ativo).run();
});

describe("servidor", () => {
  it("sem o e-mail da loja ligado, nada sai e a página continua só com o código", async () => {
    desligar(); expect((await pedir()).status).toBe(409); expect(saiu).toHaveLength(0);
    expect(await (await worker.fetch(new Request(B + "/instalar"), env)).text()).toContain("porEmail=false");
  });
  it("o link chega no e-mail do login, troca a senha, derruba os aparelhos e vale uma vez só", async () => {
    const ck = (await entrar(ANTIGA)).ck, ana = (await entrar(ANTIGA, "ana@exemplo.com")).ck;
    expect(await pedir("  DONO@exemplo.com ")).toMatchObject({ status: 200, j: { ok: true, minutos: 30 } });
    expect(saiu).toHaveLength(1); expect(saiu[0]).toMatchObject({ to: DONO, from: { email: "avisos@loja.exemplo", name: "Loja Exemplo" } });
    expect(saiu[0].html).toContain("Pessoa &lt;b&gt;"); expect(saiu[0].html).toContain(linkDe(saiu[0]));
    const l = linkDe(saiu[0]);
    expect((await usar(l)).j).toEqual({ email: DONO }); expect((await entrar(ANTIGA)).status).toBe(200); // só conferir não muda nada
    expect((await usar(l, "curta")).status).toBe(400);
    expect((await usar(l, NOVA)).status).toBe(200);
    expect([await eu(ck), await eu(ana)]).toEqual([401, 200]); // só os aparelhos dele
    expect([(await entrar(ANTIGA)).status, (await entrar(NOVA)).status]).toEqual([401, 200]);
    expect((await usar(l, "Outra-senha-000")).status).toBe(410);
    const h = (await env.DB.prepare("SELECT * FROM auditoria WHERE entidade='admin'").all()).results; expect(h.map((x: any) => x.acao)).toEqual(["pedir link por e-mail", "redefinir por e-mail"]); expect(JSON.stringify(h)).not.toContain(l);
  });
  it("dois usos ao mesmo tempo: só um troca", async () => {
    await pedir(); const l = linkDe(saiu[0]);
    expect((await Promise.all([usar(l, "Primeira-senha-1"), usar(l, "Segunda-senha-2")])).map((r) => r.status).sort()).toEqual([200, 410]);
  });
  it("link vencido, mexido, de outra pessoa, de quem saiu ou de antes de trocar pelo código não vale", async () => {
    await pedir(); const l = linkDe(saiu[0]), [id, v, a] = l.split(".");
    for (const x of [`2.${v}.${a}`, `${id}.${Number(v) + 1}.${a}`, `${id}.${v}.${"0".repeat(64)}`, "", "x", null as any, { a: 1 } as any]) expect((await usar(x, NOVA)).status, String(x)).toBe(410);
    vi.useFakeTimers({ toFake: ["Date"], now: Number(v) + 1 }); expect((await usar(l, NOVA)).status).toBe(410); vi.useRealTimers();
    await env.DB.prepare("UPDATE admins SET ativo=0 WHERE id=1").run(); expect((await usar(l, NOVA)).status).toBe(410); await env.DB.prepare("UPDATE admins SET ativo=1 WHERE id=1").run();
    expect((await post("/api/admin/redefinir-senha", { setup: "codigo-de-instalacao-teste", email: DONO, senha: NOVA })).status).toBe(200); // a reserva continua valendo com o e-mail ligado
    expect((await usar(l, "Outra-senha-000")).status).toBe(410);
  });
  it("e-mail sem login e quem saiu: mesma resposta, nenhum envio; a pessoa da equipe recebe o dela", async () => {
    const certo = await pedir(); saiu = [];
    for (const e of ["ninguem@exemplo.com", "saiu@exemplo.com"]) expect(await pedir(e)).toEqual(certo);
    expect(saiu).toHaveLength(0);
    await pedir("ana@exemplo.com"); expect(saiu[0].to).toBe("ana@exemplo.com"); await usar(linkDe(saiu[0]), NOVA);
    expect([(await entrar(NOVA, "ana@exemplo.com")).status, (await entrar(ANTIGA)).status]).toEqual([200, 200]);
  });
  it("trocar a senha pelo e-mail cancela o link de troca que o dono criou, e só o dessa pessoa; sem a tabela de convites também funciona", async () => {
    const guarda = (id: number) => env.DB.prepare("INSERT INTO convites VALUES (?,?,'2999-01-01T00:00:00.000Z','x')").bind(id, "hash" + id).run(), ficam = async () => (await env.DB.prepare("SELECT admin_id FROM convites ORDER BY admin_id").all()).results.map((x: any) => x.admin_id);
    await guarda(2); await guarda(3); await pedir("ana@exemplo.com"); const l = linkDe(saiu[0]);
    await usar(l); expect(await ficam()).toEqual([2, 3]); expect((await usar(l, NOVA)).status).toBe(200); expect(await ficam()).toEqual([3]);
    await env.DB.prepare("ALTER TABLE convites RENAME TO convites_fora").run();
    try { saiu = []; await pedir(); expect((await usar(linkDe(saiu[0]), NOVA)).status).toBe(200); } finally { await env.DB.prepare("ALTER TABLE convites_fora RENAME TO convites").run(); await env.DB.prepare("DELETE FROM convites").run(); }
  });
  it("responde antes de enviar, para o tempo não contar se o e-mail existe", async () => {
    let solta: any; env.EMAIL.send = () => new Promise((r) => (solta = r)); const fila: Promise<any>[] = [];
    const r = await worker.fetch(new Request(B + "/api/admin/senha-email/pedir", { method: "POST", body: JSON.stringify({ email: DONO }) }), env, { waitUntil: (p: any) => fila.push(p) } as any);
    expect(r.status).toBe(200); expect(fila).toHaveLength(1); await vi.waitFor(() => expect(solta).toBeTruthy()); solta(); await fila[0];
  });
  it("limites: 3 e-mails por pessoa e 10 pedidos por aparelho em uma hora; falha no envio não aparece para quem pediu", async () => {
    vi.useFakeTimers({ toFake: ["Date"], now: Date.now() - (Date.now() % 36e5) + 36e5 }); // hora cheia, para a contagem não virar no meio
    quebra = true; expect((await pedir()).status).toBe(200); quebra = false;
    for (let i = 0; i < 9; i++) expect((await pedir()).status).toBe(200);
    expect(saiu).toHaveLength(2); expect((await pedir()).status).toBe(429);
    expect((await usar(linkDe(saiu[0]), NOVA)).status).toBe(200); // pedir de novo não cancela o link que já chegou
  });
  it("outro site não pode pedir", async () => { expect((await post("/api/admin/senha-email/pedir", { email: DONO }, { Origin: "https://drgiga.github.io" })).status).toBe(403); expect(saiu).toHaveLength(0); });
});

describe("página, no tamanho do celular", () => {
  const abrir = async (h: string) => {
    const p = await nav.newPage({ viewport: { width: 390, height: 760 }, deviceScaleFactor: 2 });
    await p.route(B + "/**", async (rt: any) => { const q = rt.request(), r = await worker.fetch(new Request(q.url(), { method: q.method(), headers: q.headers(), body: q.postData() ?? undefined }), env); await rt.fulfill({ status: r.status, headers: Object.fromEntries(r.headers), body: Buffer.from(await r.arrayBuffer()) }); });
    await p.goto(B + "/instalar" + h); return p;
  };
  const vejo = (p: any) => p.evaluate(() => [...document.querySelectorAll("input")].filter((i) => i.offsetParent).map((i) => i.id));
  const foto = async (p: any, n: string) => { if (process.env.FOTOS) await p.screenshot({ path: `${process.env.FOTOS}/${n}.png` }); };
  it("pede o link, abre o do e-mail, troca a senha e entra", async () => {
    const p = await abrir("#esqueci"); expect(await vejo(p)).toEqual(["email"]); await foto(p, "1-pedir");
    await p.fill("#email", DONO); await p.click("#bt"); await expect.poll(() => p.textContent("#msg")).toContain("Se não chegar em alguns minutos, use o código"); await foto(p, "2-enviado");
    if (process.env.FOTOS) { const e = await nav.newPage({ viewport: { width: 390, height: 620 }, deviceScaleFactor: 2 }); await e.setContent(saiu[0].html.replace(/<img[^>]*>/, "Loja Exemplo")); await foto(e, "3-email"); }
    const l = linkDe(saiu[0]); await p.evaluate((x: string) => { location.hash = "nova=" + x; }, l); // mesmo com a página já aberta
    await expect.poll(() => p.textContent("#sub")).toContain(DONO); expect(await vejo(p)).toEqual(["senha", "senha2"]); await foto(p, "4-nova");
    await p.fill("#senha", NOVA); await p.fill("#senha2", NOVA + "x"); await p.click("#bt"); await expect.poll(() => p.textContent("#msg")).toContain("não são iguais");
    await p.fill("#senha2", NOVA); await p.click("#bt"); await expect.poll(() => p.textContent("#msg")).toContain("Senha trocada"); expect(p.url()).toBe(B + "/instalar");
    expect((await entrar(NOVA)).status).toBe(200);
    const v = await abrir("#nova=" + l); await expect.poll(() => v.textContent("#msg")).toContain("não vale mais"); expect(await v.isDisabled("#bt")).toBe(true);
    await v.click("#troca"); expect(await vejo(v)).toEqual(["email"]); expect(await v.isDisabled("#bt")).toBe(false);
  }, 60_000);
  it("o e-mail não chega: o código de instalação resolve", async () => {
    const p = await abrir("#esqueci"); await p.click("#troca"); expect(await vejo(p)).toEqual(["setup", "email", "senha", "senha2"]); expect(await p.textContent("#sub")).toContain("peça um link novo a ele"); await foto(p, "5-codigo");
    await p.fill("#setup", "codigo-de-instalacao-teste"); await p.fill("#email", DONO); await p.fill("#senha", NOVA); await p.fill("#senha2", NOVA); await p.click("#bt");
    await expect.poll(() => p.textContent("#msg")).toContain("Senha trocada"); expect((await entrar(NOVA)).status).toBe(200);
  }, 60_000);
  it("desligado: igual a hoje, só o código", async () => { desligar(); const p = await abrir("#esqueci"); expect(await vejo(p)).toEqual(["setup", "email", "senha", "senha2"]); expect(await p.textContent("#troca")).toBe("Voltar para criar login"); expect(await p.textContent("#sub")).not.toContain("equipe"); }, 60_000);
});
