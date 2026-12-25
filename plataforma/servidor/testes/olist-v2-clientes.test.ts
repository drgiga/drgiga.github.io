// Clientes e compras do Olist pelo token (22/12): leitura em etapas, cancelado não conta, ficha com aniversário,
// junta com o cliente do site (mesmo celular) sem contar duas vezes o pedido já lançado no Olist. Olist simulado.
import { describe, it, expect, beforeAll, afterAll, vi } from "vitest";
import { ambiente } from "./ambiente";
import { passoClientesOlist, situacaoClientesOlist } from "../src/olist-v2-clientes";
import { clientesCompletos } from "../src/financeiro";

let env: any, recusaVazio = true, chamadas: string[] = [];
const resp = (retorno: any) => new Response(JSON.stringify({ retorno: { status_processamento: 3, status: "OK", ...retorno } }));
const contatos = [
  { id: 501, codigo: "C1", nome: "Ana Souza", tipo_pessoa: "F", cpf_cnpj: "111.222.333-44", fone: "(81) 3333-0000", email: "ana@x.com", bairro: "Candeias", cidade: "Jaboatão", uf: "PE", situacao: "A", data_criacao: "10/01/2025" },
  { id: 502, codigo: "C2", nome: "Bruno Lima", tipo_pessoa: "F", cpf_cnpj: "", fone: "", email: "", situacao: "A" },
];
const pedidos = [
  { id: 9001, numero: "1", data_pedido: "05/03/2026", nome: "Ana Souza", valor: "199.90", situacao: "Entregue" },
  { id: 9002, numero: "2", data_pedido: "20/12/2026", nome: "Ana Souza", valor: "89.90", situacao: "Aprovado" },
  { id: 9003, numero: "3", data_pedido: "21/12/2026", nome: "Ana Souza", valor: "500.00", situacao: "Cancelado" },
  { id: 9004, numero: "4", data_pedido: "01/12/2026", nome: "Carlos Sem Cadastro", valor: "50,00", situacao: "Entregue" },
  // 23/12: mesmo nome de um cadastro (Bruno Lima), mas outra pessoa (outro celular, sem código): não pode juntar pelo nome
  { id: 9005, numero: "5", data_pedido: "02/12/2026", nome: "Bruno Lima", valor: "30,00", situacao: "Entregue" },
];

beforeAll(async () => {
  ({ env } = await ambiente({ OLIST_TOKEN: "token-de-teste" }));
  vi.stubGlobal("fetch", async (url: any, init?: any) => {
    const m = String(url).slice(29).replace(".php", ""), b = new URLSearchParams(init.body);
    chamadas.push(m);
    if (m === "contatos.pesquisa") {
      if (b.get("pesquisa") === "" && recusaVazio) return resp({ status: "Erro", codigo_erro: 31, erros: [{ erro: "pesquisa obrigatória" }] });
      const l = contatos.filter((c) => !b.get("pesquisa") || c.nome.toLowerCase().includes(b.get("pesquisa")!));
      return l.length ? resp({ numero_paginas: 1, contatos: l.map((contato) => ({ contato })) }) : resp({ status: "Erro", codigo_erro: 20 });
    }
    if (m === "pedidos.pesquisa") return b.get("dataInicial") ? resp({ numero_paginas: 1, pedidos: pedidos.map((pedido) => ({ pedido })) }) : resp({ status: "Erro", codigo_erro: 20 });
    if (m === "pedido.obter") {
      const id = b.get("id"); if (id === "9003") throw new Error("cancelado não deveria ser lido");
      const cli = id === "9004" ? { nome: "Carlos Sem Cadastro", fone: "81 97777-6666" } : id === "9005" ? { nome: "Bruno Lima", fone: "81 95555-4444" } : { nome: "Ana Souza", codigo: "C1", cpf_cnpj: "111.222.333-44" };
      return resp({ pedido: { id, total_pedido: id === "9002" ? "89.90" : id === "9004" ? "50.00" : "199.90", forma_pagamento: "pix", cliente: cli, itens: [{ item: { codigo: "WHEY1", descricao: "Whey Chocolate", quantidade: "1.00", valor_unitario: "89.90" } }] } });
    }
    if (m === "contato.obter") return resp({ contato: { id: b.get("id"), celular: b.get("id") === "501" ? "(81) 99999-1234" : "", data_nascimento: b.get("id") === "501" ? "15/12/1990" : "", sexo: "F" } });
    throw new Error("método não simulado: " + m);
  });
  // cliente do site com o mesmo celular da Ana, e o pedido de 20/12 que ela fez pelo site (já lançado no Olist)
  const t = "2026-12-20T15:00:00.000Z";
  await env.DB.prepare("INSERT INTO clientes (id, telefone, nome, email, criado_em) VALUES (1, '81999991234', 'Ana', NULL, ?)").bind(t).run();
  await env.DB.prepare("INSERT INTO pedidos (id, numero, cliente_id, situacao, pagamento_forma, entrega, subtotal, desconto, desconto_pix, frete, total, criado_em, atualizado_em, ref_site, controla_estoque) VALUES ('S1', 1, 1, 'novo', 'pix', 'retirada', 8990, 0, 0, 0, 8990, ?, ?, 'r1', 0)").bind(t, t).run().catch((e: any) => { throw new Error("ajuste o INSERT de pedidos ao esquema: " + e.message); });
});
afterAll(() => vi.unstubAllGlobals());

describe("clientes e compras do Olist", () => {
  it("lê em etapas (com a pesquisa letra por letra se o Olist recusar a vazia) até terminar", async () => {
    let r: any, voltas = 0;
    do { r = await passoClientesOlist(env, 3); voltas++; } while (!r.pronto && voltas < 40);
    expect(r.pronto).toBe(true);
    const s = await situacaoClientesOlist(env);
    expect(s).toMatchObject({ fase: "pronto", contatos: 2, pedidos: 5, fichas: 2 });
  });

  it("monta a base do CRM: compras sem cancelado, aniversário, cliente sem cadastro, e junta com o do site sem duplicar", async () => {
    const r = await clientesCompletos(env);
    expect(r.fonte).toBe("Olist");
    const ana = r.itens.filter((c: any) => /Ana/.test(c.nome));
    expect(ana.length).toBe(1); // site + Olist = uma ficha
    expect(ana[0].id).toBe(1); // mantém o id do site (o que ele editou na ficha continua valendo)
    expect(ana[0].pedidos.map((p: any) => p.total)).toEqual([19990, 8990]); // cancelado fora; pedido do site já lançado conta 1 vez
    expect(ana[0].olist.nasc).toBe("1990-12-15");
    expect(ana[0].endereco.neighborhood).toBe("Candeias");
    const carlos = r.itens.find((c: any) => c.nome === "Carlos Sem Cadastro");
    expect(carlos.pedidos.length).toBe(1);
    expect(carlos.telefone).toBe("81977776666");
    const bruno = r.itens.find((c: any) => c.nome === "Bruno Lima");
    expect(bruno.pedidos).toEqual([]); // "nunca comprou": o pedido do outro Bruno não entra pelo nome
    const outro = r.itens.filter((c: any) => c.nome === "Bruno Lima" && c.pedidos.length);
    expect(outro.map((c: any) => c.telefone)).toEqual(["81955554444"]);
  });
});
