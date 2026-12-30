// Cliente que já comprou aparecia em "Nunca compraram" (Fernando, 28/12): a venda do balcão vem sem CPF nem celular, e só a
// lista da v3 diz de qual cadastro ela é. Olist simulado, clientes inventados.
import { describe, it, expect, beforeAll, afterAll, vi } from "vitest";
import { ambiente } from "./ambiente";
import { cifrar } from "../src/olist";
import { passoVinculos } from "../src/olist-v3-vinculos";
import { clientesCompletos } from "../src/financeiro";

let env: any, fim: any, contatos: any[], pedidos: any[], quebra = "";
const pedidas: string[] = [], metodos = new Set<string>();
const est = async () => JSON.parse((await env.DB.prepare("SELECT valor FROM estado_sync WHERE chave='olist3:vinculos'").first())?.valor ?? "{}");
const volta = async () => { let n = 0; for (let i = 0; i < 60; i++) { const q = await passoVinculos(env); n += q; if (!q) break; } return n; };
const passouUmDia = async () => env.DB.prepare("UPDATE estado_sync SET valor=json_set(valor,'$.fim','2026-01-01T00:00:00.000Z') WHERE chave='olist3:vinculos'").run();
const compras = async () => Object.fromEntries((await clientesCompletos(env)).itens.map((c: any) => [c.nome, c.pedidos.length]));
const contato = (id: number, nome: string, o: any = {}) => env.DB.prepare("INSERT INTO olist_contatos (olist_id, codigo, nome, celular, situacao, detalhe_ok, lido_em) VALUES (?,?,?,?,'A',1,'x')").bind(id, o.codigo ?? null, nome, o.celular ?? null).run();
const pedido = (id: number, nome: string, o: any = {}) => env.DB.prepare("INSERT INTO olist_pedidos (olist_id, numero, data, nome, valor, situacao, cliente_codigo, cliente_fone, itens, itens_ok, lido_em) VALUES (?,?,'2026-12-01',?,9000,?,?,?,'[]',1,'x')").bind(id, String(id), nome, o.situacao ?? "Entregue", o.codigo ?? null, o.fone ?? null).run();

beforeAll(async () => {
  ({ env, fim } = await ambiente({ CHAVE_CRIPTO: "k".repeat(48), OLIST_CLIENT_ID: "x", OLIST_CLIENT_SECRET: "y", OLIST_TOKEN: "t" }));
  await env.KV.put("olist3:teste", await cifrar(env, JSON.stringify({ access: "a", refresh: "r", expira: Date.now() + 3_600_000 })));
  await contato(7001, "Balcao Sem Dados"); await contato(7002, "Nunca Comprou"); await contato(7003, "Cadastro Antigo", { codigo: "A3" }); await contato(7004, "Cadastro Que Ficou");
  await contato(7005, "So Cancelou"); await contato(7006, "Consumidor Final"); await contato(7007, "Nome Mudou");
  await pedido(1, "Balcao Sem Dados"); await pedido(2, "Balcao Sem Dados");
  await pedido(3, "Cadastro Antigo", { codigo: "A3" }); // juntado depois: no Olist a venda já é do 7004
  await pedido(4, "So Cancelou", { situacao: "Cancelado" }); await pedido(5, "Consumidor Final"); await pedido(6, "Nome Velho");
  for (let i = 0; i < 230; i++) await pedido(1000 + i, "Balcao Sem Dados", { situacao: "Cancelado" }); // força mais de uma página
  contatos = [7001, 7002, 7004, 7005, 7006, 7007].map((id) => ({ id, situacao: "B" }));
  contatos.push({ id: 7008, nome: "Faltava Aqui", celular: "(81) 97777-0008", situacao: "B", dataCriacao: "2026-05-01 10:00:00" });
  pedidos = [[1, 7001], [2, 7001], [3, 7004], [4, 7005], [5, 7006], [6, 7007]].map(([id, c]) => ({ id, numeroPedido: id, origemPedido: 1, cliente: { id: c } })).concat(Array.from({ length: 230 }, (_, i) => ({ id: 1000 + i, numeroPedido: 1000 + i, origemPedido: 0, cliente: { id: 7001 } })));
  vi.stubGlobal("fetch", async (url: any, init?: any) => {
    const u = new URL(String(url)); metodos.add(init?.method ?? "GET"); pedidas.push(u.pathname);
    const um = u.pathname.match(/\/contatos\/(\d+)$/);
    if (um) { if (quebra === "recusa") return Response.json({}, { status: 403 }); const c = contatos.find((x) => x.id === Number(um[1])); return c ? Response.json(c) : Response.json({ mensagem: "não encontrado" }, { status: 404 }); }
    const l = u.pathname.endsWith("/pedidos") ? pedidos : contatos, o = Number(u.searchParams.get("offset") ?? 0);
    if (quebra === "vazio" && o > 0) return Response.json({ itens: [], paginacao: { total: l.length } });
    if (quebra === "nada") return Response.json({ itens: [], paginacao: { total: 0 } });
    return Response.json({ itens: l.slice(o, o + 100), paginacao: { total: l.length } });
  });
}, 60_000);
afterAll(async () => { vi.unstubAllGlobals(); await fim?.(); });

describe("venda ligada ao cadastro certo", () => {
  it("antes da volta: o erro que o Fernando viu (quem comprou no balcão aparece sem compra)", async () => {
    const c = await compras(); expect(c["Balcao Sem Dados"]).toBe(0); expect(c["Cadastro Que Ficou"]).toBe(0);
  });
  it("lista vazia ou cortada não termina a volta nem marca ninguém como sumido", async () => {
    quebra = "nada"; for (let i = 0; i < 4; i++) await passoVinculos(env); expect((await est()).fase).toBe("pedidos");
    quebra = "vazio"; for (let i = 0; i < 4; i++) await passoVinculos(env); expect((await est()).fase).toBe("pedidos");
    expect((await env.DB.prepare("SELECT COUNT(*) n FROM olist_contatos WHERE sumiu_em IS NOT NULL").first()).n).toBe(0); quebra = "";
  });
  it("depois da volta: cada venda no cadastro dela, cadastro juntado sai, e quem nunca comprou continua", async () => {
    await volta(); expect((await est()).fase).toBe("fim");
    expect(await compras()).toEqual({ "Balcao Sem Dados": 2, "Nunca Comprou": 0, "Cadastro Que Ficou": 1, "So Cancelou": 0, "Nome Mudou": 1, "Faltava Aqui": 0 });
    expect((await env.DB.prepare("SELECT COUNT(*) n FROM olist_pedido_origem WHERE contato_id IS NOT NULL").first()).n).toBe(236); // nenhuma pulada entre as páginas
  });
  it("feita a volta, não gasta mais nada no dia; no outro dia acompanha uma junção nova", async () => {
    const n = pedidas.length; expect(await passoVinculos(env)).toBe(0); expect(pedidas.length).toBe(n);
    contatos = contatos.filter((c) => c.id !== 7007); pedidos.find((p) => p.id === 6).cliente.id = 7002; await passouUmDia(); await volta();
    const c = await compras(); expect(c["Nome Mudou"]).toBeUndefined(); expect(c["Nunca Comprou"]).toBe(1);
  });
  it("cadastro que não veio na lista mas o Olist não confirma que sumiu: fica", async () => {
    contatos = contatos.filter((c) => c.id !== 7005); quebra = "recusa"; await passouUmDia(); await volta(); quebra = "";
    expect((await compras())["So Cancelou"]).toBe(0);
  });
  it("o mesmo celular em dois cadastros: o cliente do site junta com o que tem compras", async () => {
    await contato(7101, "Repetido Vazio", { celular: "81966660001" }); await contato(7102, "Repetido Que Compra", { celular: "81966660001" });
    await pedido(7, "Repetido Que Compra"); await env.DB.prepare("INSERT INTO olist_pedido_origem (olist_id, contato_id, em) VALUES (7, 7102, 'x')").run();
    await env.DB.prepare("INSERT INTO clientes (id, telefone, nome, criado_em) VALUES (1, '81966660001', 'Pelo Site', '2026-12-20')").run();
    expect((await clientesCompletos(env)).itens.find((c: any) => c.id === 1).pedidos.length).toBe(1);
  });
  it("só lê o Olist", () => expect([...metodos]).toEqual(["GET"]));
});
