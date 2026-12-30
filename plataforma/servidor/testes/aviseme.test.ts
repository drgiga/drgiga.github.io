// Avise-me quando chegar (27/12): pedido na loja, volta do estoque, e-mail uma vez só, fila do WhatsApp, cancelar e prazos.
import { describe, it, expect, beforeAll, afterAll, beforeEach } from "vitest";
import { ambiente } from "./ambiente";
import servidor from "../src/index";
import { criarDono, entrar } from "../src/auth";
import { fichaDoSite, limparAvise, painelAvise, rodarAvise, textoAvise } from "../src/aviseme";
import { mandarEmail } from "../src/email";

let env: any, fim: () => any, ck = "", saiu: any[] = [], erroEmail: string | null = null;
const antes = globalThis.fetch, BASE = "https://p.teste", MIN = 60_000, T = Date.parse("2026-12-27T12:00:00Z");
const DADOS = { produtos: [{ id: 1, sku: "BYO10", n: "Whey 2W 907g / Byopure", pr: 31990, pp: null, img: "c/15.webp", at: true, v: [{ l: "Leitinho", st: 0, pr: null, pp: null, img: null }, { l: "Coco", st: 3, pr: 30000, pp: 28000, img: "c/9.webp" }] }, { id: 2, sku: "CRE1", n: "Creatina 300g", pr: 9990, pp: 8990, img: "c/2.webp", at: true, v: [] }],
  config: { loja: { nome: "Loja Exemplo", logo: "c/358.webp" }, pagamento: { metodosAceitos: { pix: true }, condicoes: { visivel: true, descontoPixPercentual: 5 } } } };
const api = async (m: string, c: string, b?: any, h: any = {}) => {
  const r = await servidor.fetch(new Request(BASE + c, { method: m, headers: { Cookie: ck, Origin: BASE, ...h }, ...(b ? { body: JSON.stringify(b) } : {}) }), env);
  return { status: r.status, j: (await r.json().catch(() => null)) as any };
};
const pedir = (b: any, ip = "1.1.1.1") => api("POST", "/api/avise", { produto: 1, sabor: "Leitinho", ...b }, { "CF-Connecting-IP": ip });
const linhas = async () => (await env.DB.prepare("SELECT * FROM avise_pedidos ORDER BY id").all()).results as any[];
const estoque = (n: number | null, rotulo = "Leitinho") => env.DB.prepare("UPDATE variacoes SET estoque=?, reservado=0 WHERE produto_id=1 AND rotulo=?").bind(n, rotulo).run();
const comEmail = () => { env.EMAIL_REMETENTE = "avisos@loja.exemplo"; env.EMAIL = { send: async (m: any) => { if (erroEmail) throw Object.assign(new Error("x"), { code: erroEmail }); saiu.push(m); } }; };

beforeAll(async () => {
  ({ env, fim } = await ambiente());
  env.SETUP_TOKEN = "codigo-de-instalacao-123";
  await criarDono(env, "codigo-de-instalacao-123", "dono@exemplo.com", "Fernando", "senha-bem-grande-1", "9.9.9.9");
  ck = "dg_sessao=" + (await entrar(env, "dono@exemplo.com", "senha-bem-grande-1", "9.9.9.9"));
  for (const p of DADOS.produtos) await env.DB.prepare("INSERT INTO produtos (id, sku, nome, preco, estoque, ativo, extra, atualizado_em) VALUES (?,?,?,?,0,1,?,'x')").bind(p.id, p.sku, p.n, p.pr, JSON.stringify({ img: p.img })).run();
  for (const v of DADOS.produtos[0].v) await env.DB.prepare("INSERT INTO variacoes (produto_id, rotulo, estoque) VALUES (1,?,?)").bind(v.l, v.st).run();
  globalThis.fetch = (async (u: any) => { if (String(u) === "https://drgiga.github.io/dados.json") return new Response(JSON.stringify(DADOS)); throw new Error("rede: " + u); }) as any;
}, 60_000);
afterAll(async () => { globalThis.fetch = antes; await fim?.(); });
beforeEach(async () => { saiu = []; erroEmail = null; comEmail(); await env.DB.prepare("DELETE FROM avise_pedidos").run(); await env.DB.prepare("DELETE FROM tentativas_login").run(); await env.KV.delete("ajuste:avise"); await estoque(0); await estoque(3, "Coco"); await env.DB.prepare("UPDATE produtos SET estoque=0").run(); });

describe("pedido na loja", () => {
  it("guarda e-mail ou WhatsApp limpos, e recusa o que não serve", async () => {
    expect((await pedir({ email: " Ana@Exemplo.com ", telefone: "" })).j.ok).toBe(true);
    expect((await pedir({ telefone: "+55 (81) 98888-7777" })).status).toBe(200);
    expect((await linhas()).map((x) => [x.email, x.telefone, x.estado])).toEqual([["ana@exemplo.com", null, "esperando"], [null, "81988887777", "esperando"]]);
    for (const [b, campo] of [[{}, "email"], [{ email: "ana@" }, "email"], [{ email: "a@b.com,c@d.com" }, "email"], [{ telefone: "8133334444" }, "telefone"], [{ email: "a\n@b.com" }, "email"]] as any) { const r = await pedir(b); expect([r.status, r.j.campo]).toEqual([400, campo]); }
    expect((await pedir({ sabor: "Inventado", email: "a@b.com" })).status).toBe(404); expect((await pedir({ produto: 99, sabor: "", email: "a@b.com" })).status).toBe(404); expect((await pedir({ produto: "1 OR 1", email: "a@b.com" })).status).toBe(404);
    expect(await linhas()).toHaveLength(2);
  });
  it("sem o domínio ligado, a loja não promete e-mail e pede só o WhatsApp", async () => {
    env.EMAIL = undefined; expect((await api("GET", "/api/estoque")).j.avise).toEqual({ ativo: true, email: false, lista: true });
    expect(await pedir({ email: "a@b.com" })).toMatchObject({ status: 400, j: { campo: "telefone" } });
    await pedir({ email: "a@b.com", telefone: "81988887777" }); expect((await linhas())[0].email).toBe(null);
  });
  it("desligado no painel, recusa; 21º pedido na mesma hora também", async () => {
    for (let i = 0; i < 20; i++) expect((await pedir({ email: `a${i}@b.com` })).status).toBe(200);
    expect((await pedir({ email: "z@b.com" })).status).toBe(429); expect((await pedir({ email: "z@b.com" }, "2.2.2.2")).status).toBe(200);
    await api("PUT", "/api/admin/avise", { ativo: false }); expect((await pedir({ email: "y@b.com" }, "3.3.3.3")).status).toBe(409);
    expect((await api("GET", "/api/estoque")).j.avise.ativo).toBe(false);
  });
});

describe("quando o produto volta", () => {
  it("só avisa com o estoque firme por 5 minutos, e uma vez por pessoa", async () => {
    await pedir({ email: "ana@b.com" }); await pedir({ email: "ANA@b.com" }); await pedir({ email: "bia@b.com" });
    expect(await rodarAvise(env, T)).toEqual({ emails: 0, chegou: 0 });
    await estoque(2); await rodarAvise(env, T); expect(saiu).toHaveLength(0);
    await estoque(0); await rodarAvise(env, T + 2 * MIN); expect((await linhas()).every((x) => x.chegou_em === null)).toBe(true);
    await estoque(2); await rodarAvise(env, T + 3 * MIN); await rodarAvise(env, T + 7 * MIN); expect(saiu).toHaveLength(0);
    expect((await rodarAvise(env, T + 8 * MIN)).emails).toBe(2); expect(saiu.map((m) => m.to).sort()).toEqual(["ana@b.com", "bia@b.com"]);
    await rodarAvise(env, T + 30 * MIN); expect(saiu).toHaveLength(2); expect((await linhas()).every((x) => x.estado === "avisado" && x.canal === "email")).toBe(true);
    const m = saiu[0]; expect(m.subject).toBe("Chegou! Whey 2W 907g, Leitinho"); expect(m.from).toEqual({ email: "avisos@loja.exemplo", name: "Loja Exemplo" });
    expect(m.html).toContain("https://drgiga.github.io/produto/whey-2w-907g-byopure-byo10/"); expect(m.html).toContain("R$ 303,90"); expect(m.html).toContain("https://drgiga.github.io/c/15.webp"); expect(m.headers["List-Unsubscribe"]).toMatch(/^<https:\/\/p\.teste\/api\/avise\/sair\?t=/);
  });
  it("duas passadas ao mesmo tempo não repetem o e-mail", async () => {
    await pedir({ email: "ana@b.com" }); await estoque(1); await rodarAvise(env, T);
    await Promise.all([1, 2, 3].map(() => rodarAvise(env, T + 6 * MIN))); expect(saiu).toHaveLength(1);
  });
  it("estoque todo reservado não conta; sabor de outro não avisa; produto inteiro volta com qualquer sabor", async () => {
    await pedir({ email: "ana@b.com" }); await pedir({ sabor: "", email: "bia@b.com" }); await estoque(0, "Coco");
    await env.DB.prepare("UPDATE variacoes SET estoque=1, reservado=1 WHERE rotulo='Leitinho'").run(); await rodarAvise(env, T); await rodarAvise(env, T + 6 * MIN); expect(saiu).toHaveLength(0);
    await estoque(5, "Coco"); await rodarAvise(env, T + 7 * MIN); await rodarAvise(env, T + 13 * MIN); expect(saiu.map((m) => m.to)).toEqual(["bia@b.com"]);
  });
  it("produto sem sabores e sem controle de estoque; produto escondido não avisa", async () => {
    await pedir({ produto: 2, sabor: "", email: "ana@b.com" });
    await env.DB.prepare("UPDATE produtos SET estoque=4, ativo=0 WHERE id=2").run(); await rodarAvise(env, T); await rodarAvise(env, T + 6 * MIN); expect(saiu).toHaveLength(0);
    await env.DB.prepare("UPDATE produtos SET estoque=NULL, ativo=1 WHERE id=2").run(); await rodarAvise(env, T + 7 * MIN); await rodarAvise(env, T + 13 * MIN); expect(saiu).toHaveLength(1); expect(saiu[0].html).toContain("R$ 85,40");
  });
  it("falha passageira tenta de novo; endereço recusado vai para a loja avisar", async () => {
    await pedir({ email: "ana@b.com" }); await estoque(1); await rodarAvise(env, T);
    erroEmail = "E_RATE_LIMIT_EXCEEDED"; await rodarAvise(env, T + 6 * MIN); erroEmail = null; await rodarAvise(env, T + 8 * MIN); expect(saiu).toHaveLength(0);
    await rodarAvise(env, T + 17 * MIN); expect(saiu).toHaveLength(1);
    await pedir({ email: "ruim@b.com", telefone: "81988887777" }); erroEmail = "E_RECIPIENT_SUPPRESSED"; await rodarAvise(env, T + 20 * MIN); await rodarAvise(env, T + 26 * MIN);
    expect((await painelAvise(env)).faltam).toMatchObject([{ telefone: "81988887777" }]);
  });
  it("só WhatsApp: entra na fila, some se acabar de novo, e avisado conta quem comprou", async () => {
    await pedir({ telefone: "81988887777" }); await estoque(1); await rodarAvise(env, T); await rodarAvise(env, T + 6 * MIN);
    await estoque(0); await rodarAvise(env, T + 7 * MIN); expect((await painelAvise(env)).faltam).toHaveLength(0); expect((await painelAvise(env)).total).toBe(1);
    await estoque(1); await rodarAvise(env, T + 8 * MIN); await rodarAvise(env, T + 14 * MIN);
    const p = (await api("GET", "/api/admin/avise")).j; expect(p.faltam[0].texto).toBe("Oi! Whey 2W 907g, Leitinho, voltou! Você pediu para a gente avisar. Enquanto durar o estoque. https://drgiga.github.io/produto/whey-2w-907g-byopure-byo10/");
    expect((await api("POST", "/api/admin/avise/avisado", { id: p.faltam[0].id })).status).toBe(200);
    const d = new Date(Date.now() + 1000).toISOString();
    await env.DB.prepare("INSERT INTO clientes (id, telefone, nome, criado_em) VALUES (1,'5581988887777','Ana','x')").run();
    await env.DB.prepare("INSERT INTO pedidos (id, numero, cliente_id, situacao, pagamento_forma, entrega, subtotal, desconto, desconto_pix, frete, total, criado_em, atualizado_em) VALUES ('DG1',1,1,'novo','pix','retirada',1,0,0,0,1,?,?)").bind(d, d).run();
    await env.DB.prepare("INSERT INTO pedido_itens (pedido_id, linha, produto_id, variacao, nome, quantidade, unitario) VALUES ('DG1',1,1,'Leitinho','x',1,1)").run();
    expect(await painelAvise(env)).toMatchObject({ faltam: [], total: 0, avisados: 1, compraram: 1 });
  });
});

describe("cancelar, ajustes e prazos", () => {
  it("cancelar na loja apaga um; abrir o link do e-mail não apaga; o botão apaga todos do endereço", async () => {
    const a = (await pedir({ email: "ana@b.com" })).j.token; const b = (await pedir({ sabor: "Coco", email: "ana@b.com" })).j.token; await pedir({ email: "bia@b.com" });
    await api("POST", "/api/avise/cancelar", { token: a }); expect(await linhas()).toHaveLength(2); await api("POST", "/api/avise/cancelar", {}); expect(await linhas()).toHaveLength(2);
    await pedir({ email: "ana@b.com" }); await api("GET", "/api/avise/sair?t=" + b); expect(await linhas()).toHaveLength(3);
    await api("POST", "/api/avise/sair?t=" + b); expect((await linhas()).map((x) => x.email)).toEqual(["bia@b.com"]);
    const pg = await servidor.fetch(new Request(BASE + '/api/avise/sair?t="><script>'), env); expect(await pg.text()).not.toContain("<script>");
  });
  it("a loja confere se o pedido guardado ainda vale: depois de avisado, não vale mais", async () => {
    const tk = (await pedir({ email: "ana@b.com" })).j.token, outro = (await pedir({ telefone: "81988887777" })).j.token, vale = async () => (await api("POST", "/api/avise/esperando", { tokens: [tk, outro, "x"] })).j.esperando.sort();
    expect(await vale()).toEqual([tk, outro].sort()); await estoque(1); await rodarAvise(env, T); await rodarAvise(env, T + 6 * MIN); expect(await vale()).toEqual([outro]);
    await api("POST", "/api/admin/avise/avisado", { id: (await painelAvise(env)).faltam[0].id }); expect(await vale()).toEqual([]); expect((await api("POST", "/api/avise/esperando", { tokens: "x" })).j).toEqual({ esperando: [] });
  });
  it("a tarefa do minuto não depende do Olist", async () => {
    const o = env.OLIST_REDIRECT_URI; delete env.OLIST_REDIRECT_URI; await pedir({ email: "ana@b.com" }); await estoque(1); const fila: any[] = [];
    await env.DB.prepare("UPDATE avise_pedidos SET chegou_em='2026-01-01T00:00:00Z'").run();
    await servidor.scheduled({ cron: "* * * * *", scheduledTime: Date.now() } as any, env, { waitUntil: (p: any) => fila.push(Promise.resolve(p).catch(() => {})) } as any); await Promise.all(fila); env.OLIST_REDIRECT_URI = o;
    expect(saiu.map((m) => m.to)).toEqual(["ana@b.com"]); expect(saiu[0].html).toContain(BASE + "/api/avise/sair?t=");
  });
  it("painel exige entrada; ajustes conferidos; texto do cliente não vira código", async () => {
    for (const [m, c] of [["GET", ""], ["PUT", ""], ["POST", "/avisado"]]) expect((await api(m, "/api/admin/avise" + c, m === "GET" ? undefined : {}, { Cookie: "" })).status).toBe(401);
    expect((await api("PUT", "/api/admin/avise", { email: "sim" })).status).toBe(400); expect((await api("PUT", "/api/admin/avise", { texto: "x".repeat(401) })).status).toBe(400);
    expect((await api("PUT", "/api/admin/avise", { texto: "O {sabor} <b>voltou</b>" })).j.ajuste.texto).toBe("O {sabor} <b>voltou</b>");
    await pedir({ email: "ana@b.com" }); await estoque(1); await rodarAvise(env, T); await rodarAvise(env, T + 6 * MIN); expect(saiu[0].html).toContain("O Leitinho &lt;b&gt;voltou&lt;/b&gt;");
  });
  it("o mesmo contato também tem limite, venha de onde vier", async () => {
    for (let i = 0; i < 20; i++) expect((await pedir({ email: "ana@b.com" }, "7.7.7." + i)).status).toBe(200);
    expect((await pedir({ email: "ana@b.com" }, "8.8.8.8")).status).toBe(429); expect((await pedir({ email: "bia@b.com" }, "8.8.8.8")).status).toBe(200);
  });
  it("lê o catálogo de onde os arquivos estão, e o link do cliente é o endereço da loja", async () => {
    const era = env.SITE_URL, arq = env.SITE_ARQUIVOS; env.SITE_ARQUIVOS = "https://drgiga.github.io"; env.SITE_URL = "https://loja.exemplo";
    await pedir({ email: "ana@b.com" }); await pedir({ telefone: "81977776666" }); await estoque(1); await rodarAvise(env, T); await rodarAvise(env, T + 6 * MIN); const p = await painelAvise(env); env.SITE_URL = era; env.SITE_ARQUIVOS = arq;
    expect(saiu[0].html).toContain("https://loja.exemplo/produto/"); expect(saiu[0].html).toContain("https://loja.exemplo/c/15.webp"); expect(saiu[0].html + p.faltam[0].texto).not.toContain("github.io");
  });
  it("mandar teste: vai só para o e-mail do login, com o link de sair valendo, e não conta nos números", async () => {
    const teste = (h: any = {}) => api("POST", "/api/admin/avise/teste", {}, h);
    expect((await teste({ Cookie: "" })).status).toBe(401); expect((await teste()).j).toEqual({ ok: true, para: "dono@exemplo.com" });
    expect(saiu).toHaveLength(1); expect([saiu[0].to, saiu[0].subject]).toEqual(["dono@exemplo.com", "Teste: Chegou! Whey 2W 907g"]);
    expect(await painelAvise(env)).toMatchObject({ total: 0, avisados: 0, compraram: 0, faltam: [] });
    await pedir({ email: "dono@exemplo.com" }); await pedir({ email: "bia@b.com" });
    await api("POST", "/api/avise/sair?t=" + /sair\?t=([\w-]+)/.exec(saiu[0].html)![1]); expect((await linhas()).filter((x) => x.estado === "esperando").map((x) => x.email)).toEqual(["bia@b.com"]);
    erroEmail = "E_RATE_LIMIT_EXCEEDED"; expect((await teste()).status).toBe(502); erroEmail = null; for (let i = 0; i < 3; i++) await teste(); expect((await teste()).status).toBe(429);
    env.EMAIL = undefined; expect((await teste()).status).toBe(409);
  });
  it("já avisados: uma linha por pessoa e produto, com o meio e a hora; teste e quem espera ficam fora", async () => {
    await pedir({ email: "ana@b.com", telefone: "81911112222" }); await pedir({ email: "ana@b.com" }); await pedir({ telefone: "81933334444" }); await pedir({ sabor: "", email: "bia@b.com" }); await env.DB.prepare("UPDATE avise_pedidos SET estado='esperando' WHERE email='bia@b.com'").run();
    await api("POST", "/api/admin/avise/teste", {}); await estoque(0, "Coco"); await estoque(1); await rodarAvise(env, T); await rodarAvise(env, T + 6 * MIN);
    const p = await painelAvise(env); expect(p.faltam.map((x: any) => x.telefone)).toEqual(["81933334444"]); // quem deixou os dois recebeu o e-mail e não volta para a fila
    await api("POST", "/api/admin/avise/avisado", { id: p.faltam[0]!.id }); const f = (await api("GET", "/api/admin/avise")).j.feitos;
    expect(f.filter((x: any) => x.rotulo).map((x: any) => [x.canal, x.canal === "email" ? x.email : x.telefone, x.nome])).toEqual([["whatsapp", "81933334444", "Whey 2W 907g"], ["email", "ana@b.com", "Whey 2W 907g"]]);
    expect(JSON.stringify(f)).not.toContain("dono@exemplo.com"); expect(f.every((x: any) => x.em)).toBe(true);
  });
  it("quem já é cliente fica com a anotação no CRM, e ela não conta como mensagem de venda", async () => {
    await env.DB.prepare("DELETE FROM crm_registros").run();
    await env.DB.prepare("INSERT INTO clientes (id, telefone, nome, email, criado_em) VALUES (50,'5581955554444','Caio','Caio@b.com','x')").run();
    await pedir({ email: "caio@b.com" }); await pedir({ email: "estranho@b.com" }); await pedir({ telefone: "81955554444" }); await estoque(1); await rodarAvise(env, T); await rodarAvise(env, T + 6 * MIN); expect(saiu).toHaveLength(2);
    const crm = async () => (await env.DB.prepare("SELECT tipo, cliente, fone, nome, texto FROM crm_registros ORDER BY criado_em, id").all()).results as any[];
    expect(await crm()).toEqual([{ tipo: "nota", cliente: "50", fone: "55554444", nome: "Caio", texto: "Avise-me: avisado por e-mail que voltou ao estoque: Whey 2W 907g, Leitinho" }]);
    await api("POST", "/api/admin/avise/avisado", { id: (await painelAvise(env)).faltam[0].id }); expect((await crm()).map((x) => [x.tipo, x.texto.slice(0, 30)])).toContainEqual(["nota", "Avise-me: avisado por WhatsApp"]);
  });
  it("e-mail desligado no painel: todos vão para a fila da loja", async () => {
    await pedir({ email: "ana@b.com" }); await api("PUT", "/api/admin/avise", { email: false }); await estoque(1); await rodarAvise(env, T); await rodarAvise(env, T + 6 * MIN);
    expect(saiu).toHaveLength(0); expect((await painelAvise(env)).faltam).toMatchObject([{ email: "ana@b.com" }]);
  });
  it("apaga o contato 90 dias depois do aviso e um ano sem o produto voltar", async () => {
    await pedir({ email: "a@b.com" }); await pedir({ email: "b@b.com" }); await pedir({ email: "c@b.com" }); const D = 86400_000, t = Date.now(), iso = (d: number) => new Date(t - d * D).toISOString();
    await env.DB.prepare("UPDATE avise_pedidos SET estado='avisado', avisado_em=? WHERE email='a@b.com'").bind(iso(91)).run(); await env.DB.prepare("UPDATE avise_pedidos SET criado_em=? WHERE email='b@b.com'").bind(iso(366)).run();
    await limparAvise(env); expect((await linhas()).map((x) => x.email)).toEqual(["c@b.com"]);
  });
  it("preço e foto são os publicados, com o preço próprio do sabor; frases certas", async () => {
    expect(fichaDoSite(DADOS, "https://l.x", 1, "Coco")).toMatchObject({ preco: 26600, foto: "https://l.x/c/9.webp" }); expect(fichaDoSite(DADOS, "https://l.x", 99, "")).toBe(null);
    expect(textoAvise("{produto} voltou! O {sabor}.", "Whey", "")).toBe("Whey voltou! O Whey."); expect(textoAvise("Chegou {produto}.", "Whey", "Coco")).toBe("Chegou Whey, Coco.");
    env.EMAIL = undefined; expect(await mandarEmail(env, { para: "a@b.com", assunto: "x", html: "", texto: "" })).toBe("desligado");
  });
});
