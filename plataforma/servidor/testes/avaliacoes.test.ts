// Avaliações de clientes (27/12): só quem comprou e recebeu avalia; nada aparece sem aprovação.
import { describe, it, expect, beforeAll, afterAll } from "vitest";
import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { ambiente } from "./ambiente";
import worker from "../src/index";
import { importar } from "../src/catalogo";
import { mudarSituacao } from "../src/pedidos";
import { avaliacoesDaLoja, avaliacoesDoProduto, convidar, decidirAvaliacao, fotoAvaliacao, nomeNaLoja, painelAvaliacoes, paraAvaliar, pedirPorEmail, salvarRegrasAvaliacao, PADRAO_AVALIACAO, MAX_FOTO } from "../src/avaliacoes";

const dados = JSON.parse(readFileSync(resolve(__dirname, "./amostra/dados.json"), "utf8"));
const [A, B] = dados.produtos.filter((p: any) => p.at !== false && p.st > 5);
const JPG = "data:image/jpeg;base64,/9j/4AAQSkZJRgABAQEASABIAAD/2wBDAP//////////////////////////////////////////////////////////////////////////////////////wgALCAABAAEBAREA/8QAFBABAAAAAAAAAAAAAAAAAAAAAP/aAAgBAQABPxA=";
let env: any, fim: any, ref = 5000;
beforeAll(async () => { ({ env, fim } = await ambiente()); await importar(env, dados, "teste"); }, 60_000);
afterAll(async () => fim?.());
const http = async (m: string, path: string, body?: unknown) => { const r = await worker.fetch(new Request("https://srv" + path, { method: m, headers: { "Content-Type": "application/json", Origin: "https://drgiga.github.io", "CF-Connecting-IP": "9.9.9." + (ref % 250) }, body: body === undefined ? undefined : JSON.stringify(body) }), env, { waitUntil() {} } as any); return { st: r.status, j: await r.json() as any }; };
const pedir = async (nome = "MARIANA da costa", itens = [{ productId: A.id, flavor: "Chocolate" }, { productId: A.id, flavor: "Baunilha" }, { productId: B.id }]) => {
  const corpo = { ref: String(++ref), name: nome, phone: "81988887777", delivery: "retirada", paymentMethod: "pix", items: itens.map((i) => ({ qty: 1, unitCents: 1000, name: "x", ...i })), subtotalCents: 1000 * itens.length, discountCents: 0, pixDiscountCents: 0, shippingFeeCents: 0, totalCents: 1000 * itens.length };
  const r = await http("POST", "/api/pedido/site", corpo); expect(r.st, JSON.stringify(r.j)).toBe(200);
  return { id: r.j.id as string, c: r.j.c as string, corpo };
};
const entregar = async (id: string) => { for (const s of ["separando", "pronto_retirada", "retirado"]) await mudarSituacao(env, id, s, "loja"); };
const voltarDias = (id: string, d: number) => env.DB.prepare("UPDATE pedido_eventos SET em=? WHERE pedido_id=? AND para='retirado'").bind(new Date(Date.now() - d * 864e5).toISOString(), id).run();

describe("avaliações", () => {
  it("nome na loja nunca é o inteiro", () => {
    expect(nomeNaLoja("MARIANA da costa")).toBe("Mariana C."); expect(nomeNaLoja("josé")).toBe("José"); expect(nomeNaLoja("<b>x</b> 819")).toBe("B B."); expect(nomeNaLoja("")).toBe("Cliente");
  });
  it("o aparelho que comprou recebe o código só na criação do pedido", async () => {
    const p = await pedir(); expect(p.c).toMatch(/^[\w-]{20,40}$/);
    const r = (await http("POST", "/api/pedido/site", p.corpo)).j;
    expect(r).toMatchObject({ ok: true, repetido: true, id: p.id }); expect(r).not.toHaveProperty("c");
    // o mesmo pedido chegando duas vezes ao mesmo tempo: um cria, o outro não leva o código
    const corpo = { ...p.corpo, ref: String(++ref) }, dois = await Promise.all([1, 2].map(() => http("POST", "/api/pedido/site", corpo)));
    expect(dois.filter((x) => x.j.c)).toHaveLength(1); expect(dois.filter((x) => x.j.repetido)).toHaveLength(1); expect(dois[0].j.id).toBe(dois[1].j.id);
  });
  it("antes de chegar não avalia; depois avalia uma vez por produto, e só do próprio pedido", async () => {
    const p = await pedir(), u = "/api/avaliar/" + p.c;
    expect((await http("GET", u)).j).toMatchObject({ chegou: false, nome: "Mariana", assina: "Mariana C." });
    expect((await http("POST", u, { produtoId: A.id, nota: 5 })).st).toBe(409);
    await entregar(p.id);
    const v = (await http("GET", u)).j;
    expect(v.itens).toEqual([{ produtoId: A.id, nome: A.n, sabor: "Chocolate, Baunilha", feita: false }, { produtoId: B.id, nome: B.n, sabor: "", feita: false }]);
    expect(JSON.stringify(v)).not.toMatch(/98888|costa/i);
    for (const ruim of [{ nota: 0 }, { nota: 6 }, { nota: 4.5 }, { nota: 5, produtoId: 999999 }, { nota: 5, comentario: "x".repeat(1001) }, { nota: 5, fotos: [JPG, JPG, JPG, JPG] }, { nota: 5, fotos: ["data:image/svg+xml;base64,PHN2Zz4="] }, { nota: 5, fotos: ["data:image/jpeg;base64,PHN2Zz48L3N2Zz4="] }])
      expect((await http("POST", u, { produtoId: A.id, ...ruim })).st, JSON.stringify(ruim).slice(0, 80)).toBe(400);
    expect((await http("POST", u, { produtoId: A.id, nota: 5, fotos: ["data:image/jpeg;base64,/9j/" + "A".repeat(MAX_FOTO)] })).st).toBe(413);
    expect((await painelAvaliacoes(env)).itens).toHaveLength(0);
    expect((await http("POST", u, { produtoId: A.id, nota: 5, comentario: " Muito <b>bom</b> ", fotos: [JPG] })).j).toEqual({ ok: true, cupom: "" });
    expect((await http("POST", u, { produtoId: A.id, nota: 1 })).st).toBe(409);
    expect((await http("GET", u)).j.itens.map((i: any) => i.feita)).toEqual([true, false]);
    expect((await http("GET", "/api/avaliar/" + "x".repeat(24))).st).toBe(404);
  });
  it("só aparece depois de aprovada, com foto e resposta; recusar tira na hora", async () => {
    const [a] = (await painelAvaliacoes(env)).itens;
    expect(a).toMatchObject({ situacao: "pendente", cliente: "MARIANA da costa", nome: "Mariana C.", produto: A.n, texto: "Muito <b>bom</b>" });
    const foto = a.fotos[0];
    expect((await avaliacoesDaLoja(env)).notas).toEqual({}); expect((await avaliacoesDoProduto(env, A.id)).itens).toEqual([]);
    await expect(fotoAvaliacao(env, foto)).rejects.toThrow(/não encontrada/); expect((await fotoAvaliacao(env, foto, true)).status).toBe(200);
    await decidirAvaliacao(env, a.id, { acao: "aprovar", resposta: "Obrigado!" }, "dono");
    const loja = (await http("GET", "/api/avaliacoes")).j;
    expect(loja.notas).toEqual({ [A.id]: [1, 5] }); expect(loja.destaques).toHaveLength(1);
    const p = (await http("GET", "/api/avaliacoes/" + A.id)).j;
    expect(p.notas).toEqual([0, 0, 0, 0, 1]); expect(p.itens[0]).toMatchObject({ nome: "Mariana C.", resposta: "Obrigado!", fotos: [foto] });
    expect(JSON.stringify([loja, p])).not.toMatch(/costa|98888|DG\d/i);
    const f = await fotoAvaliacao(env, foto); expect(f.headers.get("Content-Type")).toBe("image/jpeg"); expect(new Uint8Array(await f.arrayBuffer())[0]).toBe(0xff);
    await decidirAvaliacao(env, a.id, { acao: "recusar" }, "dono");
    expect((await avaliacoesDaLoja(env)).notas).toEqual({}); await expect(fotoAvaliacao(env, foto)).rejects.toThrow();
  });
  it("nota baixa aprovada conta na média e aparece no produto, só não vai à página inicial", async () => {
    const p = await pedir("Diego Almeida"); await entregar(p.id);
    await http("POST", "/api/avaliar/" + p.c, { produtoId: B.id, nota: 2, comentario: "Demorou" });
    const a = (await painelAvaliacoes(env)).itens.find((x) => x.nota === 2)!; await decidirAvaliacao(env, a.id, { acao: "aprovar" }, "dono");
    const l = await avaliacoesDaLoja(env); expect(l.notas[B.id]).toEqual([1, 2]); expect(l.destaques).toEqual([]);
    expect((await avaliacoesDoProduto(env, B.id)).itens).toHaveLength(1);
  });
  it("convite: espera os dias, some depois de mandado ou de avaliado, e nunca antes da entrega", async () => {
    const p = await pedir("Bruno Lima"); await expect(convidar(env, p.id, true, "dono")).rejects.toThrow(/entregue ou retirado/);
    await entregar(p.id); const tem = async () => (await painelAvaliacoes(env)).pedir.some((x) => x.id === p.id);
    expect(await tem()).toBe(false); await voltarDias(p.id, 8); expect(await tem()).toBe(true);
    const c = await convidar(env, p.id, false, "dono"); expect(await tem()).toBe(true);
    expect(c.link).toBe("https://drgiga.github.io/avaliar/?c=" + p.c); expect(c.mensagem).toContain("Oi, Bruno!"); expect(c.mensagem).toContain(c.link); expect(c.mensagem).not.toMatch(/\{\w+\}/);
    expect(c.whatsapp).toBe("5581988887777");
    await convidar(env, p.id, true, "dono"); expect(await tem()).toBe(false);
  });
  it("ajustes: valida, desliga foto e tira da loja o que for desligado", async () => {
    await expect(salvarRegrasAvaliacao(env, { ...PADRAO_AVALIACAO, mensagem: "Oi" }, "dono")).rejects.toThrow(/\{link\}/);
    await expect(salvarRegrasAvaliacao(env, { ...PADRAO_AVALIACAO, dias: 1.5 }, "dono")).rejects.toThrow(/Dias/);
    await expect(salvarRegrasAvaliacao(env, { ...PADRAO_AVALIACAO, cupom: "NAOEXISTE" }, "dono")).rejects.toThrow(/cupom/);
    await salvarRegrasAvaliacao(env, { ...PADRAO_AVALIACAO, foto: false, inicio: false }, "dono");
    const p = await pedir("Ana Paz"); await entregar(p.id);
    expect((await paraAvaliar(env, p.c)).foto).toBe(false);
    await http("POST", "/api/avaliar/" + p.c, { produtoId: A.id, nota: 5, comentario: "ok", fotos: [JPG] });
    expect((await painelAvaliacoes(env)).itens.find((x) => x.nome === "Ana P.")!.fotos).toEqual([]);
    expect(await avaliacoesDaLoja(env)).toMatchObject({ inicio: false, destaques: [] });
  });
  it("pedido por e-mail: nasce desligado, um por compra, só de quem venceu a espera depois de ligar; falha tenta de novo; sair vale para sempre", async () => {
    const saiu: any[] = []; let erro: string | null = null; const um = async (email: string | null, quem = "81988887777") => {
      const p = await pedir("JOÃO silva", [{ productId: A.id, flavor: "Chocolate" }]); await entregar(p.id);
      await env.DB.prepare("INSERT OR IGNORE INTO clientes (telefone, nome, email, criado_em) VALUES (?,?,?,?)").bind(quem, "JOÃO silva", email, new Date().toISOString()).run();
      await env.DB.prepare("UPDATE pedidos SET cliente_id=(SELECT id FROM clientes WHERE telefone=?) WHERE id=?").bind(quem, p.id).run(); return p; };
    const t = Date.now(), D = 864e5, ja = (dias = 0) => pedirPorEmail(env, t + dias * D, true), antigo = globalThis.fetch;
    globalThis.fetch = (async () => new Response(JSON.stringify(dados))) as any;
    const email = [env.EMAIL, env.EMAIL_REMETENTE]; delete env.EMAIL;
    try {
      const regras = { ...PADRAO_AVALIACAO, dias: 3, email: true };
      await expect(salvarRegrasAvaliacao(env, regras, "loja", "https://srv")).rejects.toThrow(/e-mail da loja/); expect(PADRAO_AVALIACAO.email).toBe(false);
      env.EMAIL_REMETENTE = "avisos@loja.exemplo"; env.EMAIL = { send: async (m: any) => { if (erro) throw Object.assign(new Error("x"), { code: erro }); saiu.push(m); } };
      const velho = await um("velho@exemplo.com", "81911110001"); await voltarDias(velho.id, 10);
      const novo = await um("Novo@exemplo.com", "81911110002"), sem = await um(null, "81911110003"), nao = await um("nao@exemplo.com", "81911110004");
      const idNao = (await env.DB.prepare("SELECT cliente_id AS i FROM pedidos WHERE id=?").bind(nao.id).first()).i;
      await env.DB.prepare("INSERT OR REPLACE INTO painel_estado (chave, valor, atualizado_em, por) VALUES ('clExtra',?,?,?)").bind(JSON.stringify({ [idNao]: { optout: true } }), "x", "x").run();
      await salvarRegrasAvaliacao(env, { ...regras, email: false }, "loja", "https://srv"); expect(await ja(4)).toBe(0);
      const r = await salvarRegrasAvaliacao(env, regras, "loja", "https://srv"); expect(r.emailDesde).toBeTruthy();
      expect((await salvarRegrasAvaliacao(env, regras, "loja", "https://srv")).emailDesde).toBe(r.emailDesde); // salvar de novo não muda quando foi ligado
      expect(await ja(1)).toBe(0); // ainda na espera; e o velho já tinha vencido antes de ligar
      erro = "E_INTERNAL"; expect(await ja(3.1)).toBe(0); erro = null; expect(await ja(3.101)).toBe(0); // falhou: espera meia hora
      expect(await ja(3.2)).toBe(1); expect(await ja(3.3)).toBe(0); expect(await ja(9)).toBe(0);
      const m = saiu[0]; expect(saiu).toHaveLength(1); expect(m.to).toBe("novo@exemplo.com"); expect(m.subject).toBe("João, o que você achou da sua compra?");
      expect(m.html).toContain("/avaliar/?c=" + novo.c); expect(m.html + m.text).not.toMatch(/\{\w+\}|cupom|R\$/); expect(m.headers["List-Unsubscribe"]).toContain("https://srv/api/avaliar/sair?t=" + novo.c);
      expect((await env.DB.prepare("SELECT tipo, texto FROM crm_registros WHERE id LIKE 'avaliacao-e-mail-%'").all()).results).toEqual([{ tipo: "conversa", texto: expect.stringContaining("Pedido de avaliação por e-mail") }]);
      const naLista = (await painelAvaliacoes(env)).pedir.map((x: any) => x.id); expect(naLista).toContain(velho.id); expect(naLista).not.toContain(novo.id); expect(sem.id).toBeTruthy();
      // sair: abrir só pergunta, o botão grava, e a próxima compra não recebe
      const abre = await worker.fetch(new Request("https://srv/api/avaliar/sair?t=" + novo.c), env, { waitUntil() {} } as any); expect(await abre.text()).toContain("Parar os pedidos de avaliação?");
      expect((await env.DB.prepare("SELECT COUNT(*) AS n FROM avaliacao_sair").first()).n).toBe(0);
      await worker.fetch(new Request("https://srv/api/avaliar/sair?t=" + novo.c, { method: "POST", headers: { Origin: "https://srv" } }), env, { waitUntil() {} } as any);
      const outro = await um("novo@exemplo.com", "81911110002"); expect(await ja(4)).toBe(0); expect(saiu).toHaveLength(1); expect(outro.id).toBeTruthy();
      // duas compras da mesma pessoa vencendo juntas: um e-mail só, e a outra continua na lista
      saiu.length = 0; await um("dupla@exemplo.com", "81911110005"); await um("dupla@exemplo.com", "81911110005"); expect(await ja(3.5)).toBe(1); expect(await ja(3.6)).toBe(0); expect(saiu).toHaveLength(1);
      // quem o painel mostra como "não quer mensagem": clube sem aceitar ofertas e janela sem marcar a caixinha; a ficha editada pela loja vale por cima
      const agoraT = new Date(t).toISOString(), clube = (fone: string, cpf: string, promo: string | null) => env.DB.prepare("INSERT INTO clube_membros (nome, telefone, cpf, token, codigo, estado, teste, aceite_em, criado_em, origem, promo_em, promo_dito_em) VALUES ('X',?,?,?,?,'ativo',0,?,?,'site',?,?)").bind(fone, cpf, "tk" + cpf, "cd" + cpf, agoraT, agoraT, promo, agoraT).run();
      await clube("81911110006", "11111111111", null); await clube("81911110007", "22222222222", agoraT); await clube("81911110009", "33333333333", null);
      await env.DB.prepare("INSERT INTO janela_contatos (telefone, email, objetivo, cupom, criado_em, atualizado_em) VALUES ('81911110008','x@exemplo.com','massa','','2020-01-01T00:00:00.000Z',?)").bind(agoraT).run();
      saiu.length = 0; for (const n of [6, 7, 8]) await um(`p${n}@exemplo.com`, "8191111000" + n); const nove = await um("p9@exemplo.com", "81911110009");
      const id9 = (await env.DB.prepare("SELECT cliente_id AS i FROM pedidos WHERE id=?").bind(nove.id).first()).i;
      await env.DB.prepare("UPDATE painel_estado SET valor=? WHERE chave='clExtra'").bind(JSON.stringify({ [id9]: { optout: false } })).run();
      await ja(4.5); expect(saiu.map((m) => m.to).sort()).toEqual(["p7@exemplo.com", "p9@exemplo.com"]);
      // de noite não manda
      const madruga = Date.parse("2027-01-02T05:00:00Z"); expect(await pedirPorEmail(env, madruga)).toBe(0);
    } finally { globalThis.fetch = antigo; [env.EMAIL, env.EMAIL_REMETENTE] = email; await env.DB.prepare("DELETE FROM avaliacao_regras").run(); }
  }, 30_000);
  it("painel só com login; sem a migração a loja segue sem avaliação", async () => {
    expect((await http("GET", "/api/admin/avaliacoes")).st).toBe(401);
    expect((await http("POST", "/api/admin/avaliacoes/1", { acao: "aprovar" })).st).toBe(401);
    await env.DB.batch(["avaliacao_emails", "avaliacao_sair", "avaliacao_fotos", "avaliacao_regras", "avaliacao_pedidos", "avaliacoes"].map((t) => env.DB.prepare(`DROP TABLE ${t}`)));
    const antigo = Date.now; Date.now = () => antigo() + 60_000;
    try { expect((await http("GET", "/api/avaliacoes")).j).toMatchObject({ produto: false, notas: {} }); } finally { Date.now = antigo; }
  });
});
