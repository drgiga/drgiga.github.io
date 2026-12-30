// Pedido do site -> Olist, sem perder e sem repetir (23/12; cliente novo e botão próprio em 28/12). DESLIGADO:
//  - PEDIDOS_OLIST = "ligado" no wrangler.toml (só com o ok do Fernando) E o botão do painel (desligado | teste | ligado).
//    Separado de OLIST_ESCRITA de propósito: ligar os pedidos não liga o envio de estoque e promoção;
//  - "teste" só anda com pedido de cliente cujo nome começa por TESTE, e só usa ou cria cadastro TESTE.
// Vai para o Olist o pedido pago pelo site ou o que a loja confirmou (Separando em diante), feito depois de ligar.
// Como garante:
//  1. fila no banco com uma linha por pedido (nada depende de uma tela aberta ou de o Olist responder na hora);
//  2. antes de CADA envio, pergunta ao Olist se o número de ligação já existe lá. Se existe, só anota; não manda de novo;
//  3. sem resposta clara (queda, 5xx) = "incerto": espera e pergunta de novo, duas vezes, antes de reenviar;
//  4. depois de enviar, abre o pedido no Olist e confere total, itens e cliente. Diferença vira "divergente" e avisa;
//  5. enquanto o Olist não mostra a baixa, a loja pode descontar os itens por conta própria (seguradosPorItem, ainda sem uso).
// Cliente: procura por CPF, celular e e-mail. Um certo = usa. Nenhum = cria. Mais de um, ou dúvida = para e a loja escolhe.
import { olist, OlistIncerto } from "./olist";
import { parOlistV2 } from "./olist-v2";
import { celular, curto, donosDoCelular, eTeste, formatado, opcoes } from "./assistente";
import { EM_ANDAMENTO } from "./pedidos";
import { Est } from "./estado-sync";
import { ErroUsuario, agora, auditar, soDigitos } from "./util";
import type { Env, Raw } from "./tipos";

type Modo = "desligado" | "teste" | "ligado";
type Vendas = () => Promise<Map<string, Raw>>;
interface Cfg { modo: Modo; desde: string | null; provado: boolean; aprovar: "pago" | "manual"; aprovarDesde: string | null; provadoAprovar: boolean; vendedor: number | null; deposito: number | null; formas: { pix: number | null; cartao: number | null; dinheiro: number | null } }
export const CHAVE = "olist:pedidos";
const MODOS: Modo[] = ["desligado", "teste", "ligado"], FORMAS = ["pix", "cartao", "dinheiro"] as const;
const daqui = (seg: number) => new Date(Date.now() + seg * 1000).toISOString();
const ESPERA_INCERTO = 60, VEZES_INCERTO = 2, MAX_TENTATIVAS = 30, TRAVA = 120, CADASTRO_PRESO_MS = 10 * 60_000;
/** Problema que repetir não resolve (cliente em dúvida, produto sem par): para e pede decisão. */
export class PrecisaDecidir extends Error { constructor(msg: string, public duvida: "cliente" | "repetido" | "frete" | "outro" = "outro") { super(msg); } }
class PedidoCancelado extends Error {}
const txt = (v: unknown) => String(v ?? "").trim();

// ---------- liga/desliga (painel, só o dono) ----------
export const pedidosOlistExiste = (env: Env) => env.PEDIDOS_OLIST === "ligado";
export async function cfgPedidosOlist(env: Env): Promise<Cfg> {
  const v: Raw = JSON.parse((await Est.get(env, CHAVE)) ?? "{}"), id = (x: unknown) => (Number.isInteger(x) && Number(x) > 0 ? Number(x) : null);
  return { modo: pedidosOlistExiste(env) && MODOS.includes(v.modo) ? v.modo : "desligado", desde: v.desde ?? null, provado: v.provado === true, aprovar: v.aprovar === "manual" ? "manual" : "pago", aprovarDesde: v.aprovarDesde ?? null, provadoAprovar: v.provadoAprovar === true, vendedor: id(v.vendedor), deposito: id(v.deposito),
    formas: { pix: id(v.formas?.pix), cartao: id(v.formas?.cartao), dinheiro: id(v.formas?.dinheiro) } };
}
/** Lista com a aprovação de cada venda (0082). Sem a tabela ainda (a subida tolera migração que falha), a tela abre igual, sem essa parte. */
async function comAprovacoes(env: Env, sql: (tab: string) => string): Promise<Raw[]> {
  try { return (await env.DB.prepare(sql("olist_aprovacoes")).all<Raw>()).results; }
  catch (e) { if (!/no such table: olist_aprovacoes/.test(String(e))) throw e; return (await env.DB.prepare(sql("(SELECT NULL AS pedido_id, NULL AS estado, NULL AS erro, NULL AS fim)")).all<Raw>()).results; }
}
export async function situacaoPedidosOlist(env: Env) {
  if (!pedidosOlistExiste(env)) return { existe: false };
  const itens = (await comAprovacoes(env, (tab) => `SELECT e.pedido_id, p.numero, p.total, COALESCE(p.nome_pedido, c.nome) AS nome, e.estado, e.duvida, e.erro, e.olist_numero, e.contato_criado, e.tentou_em IS NOT NULL AS tentou, p.situacao, e.criado_em, a.estado AS ap_estado, a.erro AS ap_erro, a.fim AS ap_fim
    FROM olist_envios e JOIN pedidos p ON p.id=e.pedido_id LEFT JOIN clientes c ON c.id=p.cliente_id LEFT JOIN ${tab} a ON a.pedido_id=e.pedido_id ORDER BY (e.estado IN ('parado','divergente') OR a.estado IN ('parado','desfeito')) DESC, e.criado_em DESC LIMIT 30`));
  return { existe: true, ...(await cfgPedidosOlist(env)), itens };
}
export async function mudarPedidosOlist(env: Env, b: Raw, por: string) {
  if (!pedidosOlistExiste(env)) throw new ErroUsuario("Esta função ainda não foi liberada.", 409);
  const antes = await cfgPedidosOlist(env), novo: Cfg = { ...antes, formas: { ...antes.formas } };
  const id = (v: unknown, campo: string) => { if (!Number.isInteger(v) || Number(v) <= 0) throw new ErroUsuario("Escolha uma opção da lista.", 400, campo); return Number(v); };
  if (b.vendedor !== undefined) novo.vendedor = id(b.vendedor, "vendedor");
  if (b.deposito !== undefined) novo.deposito = id(b.deposito, "deposito");
  for (const f of FORMAS) if (b.formas?.[f] !== undefined) novo.formas[f] = id(b.formas[f], f);
  if (b.aprovar !== undefined) {
    if (!["pago", "manual"].includes(b.aprovar)) throw new ErroUsuario("Escolha quando aprovar a venda.", 400, "aprovar");
    novo.aprovar = b.aprovar; if (novo.aprovar !== antes.aprovar) novo.aprovarDesde = agora();
  }
  if (b.modo !== undefined) {
    if (!MODOS.includes(b.modo)) throw new ErroUsuario("Escolha desligado, teste ou ligado.", 400, "modo");
    novo.modo = b.modo;
  }
  if (novo.modo !== "desligado" && (!novo.vendedor || !novo.deposito || FORMAS.some((f) => !novo.formas[f]))) throw new ErroUsuario("Escolha antes o vendedor, o depósito e as formas de pagamento.", 409);
  if (novo.modo === "ligado" && !novo.provado) throw new ErroUsuario("Faça primeiro o teste com um pedido de cliente TESTE.", 409);
  if (novo.modo === "ligado" && novo.aprovar === "pago" && !novo.provadoAprovar) throw new ErroUsuario("Faça primeiro um teste de venda paga, com um pedido de cliente TESTE no Pix ou no cartão.", 409);
  // só vale para pedido feito daqui para a frente: o que veio antes a loja já lançou à mão
  if (novo.modo !== antes.modo && novo.modo !== "desligado") novo.desde = agora();
  await Est.put(env, CHAVE, JSON.stringify(novo));
  await auditar(env, por, "olist", "pedidos", "envio de pedidos ao Olist", antes, novo);
  return situacaoPedidosOlist(env);
}
/** Vendedores, depósitos e formas do Olist, com o palpite pelo nome para a primeira vez. */
export async function opcoesPedidosOlist(env: Env) {
  const o = await opcoes(env), lista = (l: Raw) => (Array.isArray(l) ? (l as Raw[]) : []), acha = (l: Raw, re: RegExp) => lista(l).find((x) => re.test(txt(x.nome)))?.id ?? null;
  return { vendedores: lista(o.vendedores), depositos: lista(o.depositos), formas: lista(o.formas), falhaDepositos: lista(o.depositos).length ? null : txt((o.depositos as Raw)?.erro) || "a lista veio vazia",
    palpite: { vendedor: acha(o.vendedores, /site/i), deposito: acha(o.depositos, /loja|geral/i), formas: { pix: acha(o.formas, /pix/i), cartao: acha(o.formas, /cr[eé]dito/i), dinheiro: acha(o.formas, /dinheiro/i) } } };
}

// ---------- fila ----------
export async function enfileirarPedido(env: Env, pedidoId: string) {
  const t = agora();
  const r = await env.DB.prepare("INSERT OR IGNORE INTO olist_envios (pedido_id, ref, estado, proxima_em, criado_em) SELECT id, id, 'fila', ?, ? FROM pedidos WHERE id=? AND teste=0 AND situacao NOT IN ('cancelado','expirado','aguardando_pagamento')").bind(t, t, pedidoId).run();
  return r.meta.changes > 0;
}
/** Põe na fila o que foi pago ou confirmado desde que o dono ligou. */
async function enfileirarConfirmados(env: Env, cfg: Cfg) {
  if (!cfg.desde) return;
  const sit = ["pago", ...EM_ANDAMENTO];
  const l = (await env.DB.prepare(`SELECT p.id, COALESCE(p.nome_pedido, c.nome) AS nome FROM pedidos p LEFT JOIN clientes c ON c.id=p.cliente_id
    WHERE p.teste=0 AND p.criado_em>=? AND p.situacao IN (${sit.map(() => "?").join(",")}) AND NOT EXISTS (SELECT 1 FROM olist_envios e WHERE e.pedido_id=p.id) ORDER BY p.criado_em LIMIT 200`).bind(cfg.desde, ...sit).all<Raw>()).results;
  for (const p of l) if (cfg.modo === "ligado" || eTeste(p.nome)) await enfileirarPedido(env, p.id);
}

/** Procura no Olist pelo número de ligação. Confere o número em cada resultado: se o Olist ignorar o filtro, não engana. */
async function acharNoOlist(env: Env, ref: string): Promise<Raw | null> {
  const r = await olist(env, "GET", `/pedidos?numeroPedidoEcommerce=${encodeURIComponent(ref)}&limit=100`);
  return ((r?.itens ?? []) as Raw[]).find((p) => String(p?.ecommerce?.numeroPedidoEcommerce ?? "") === ref && Number(p.situacao) !== 2) ?? null;
}
/** Reserva para o envio sem resposta: se o Olist não guardou o número de ligação, acha pela observação ("Pedido do site DG...")
 *  entre as vendas do mesmo valor desde a véspera do envio. */
async function acharPelaObservacao(env: Env, e: Raw): Promise<Raw | null> {
  const total = (await env.DB.prepare("SELECT total FROM pedidos WHERE id=?").bind(e.pedido_id).first<Raw>())?.total;
  const dia = (ms: number) => new Date(ms - 3 * 3_600_000).toISOString().slice(0, 10), de = dia(Date.parse(e.criado_em) - 864e5), ate = dia(Date.now() + 864e5);
  for (let off = 0; off < 1000; off += 100) {
    const l = ((await olist(env, "GET", `/pedidos?dataInicial=${de}&dataFinal=${ate}&limit=100&offset=${off}`))?.itens ?? []) as Raw[];
    for (const p of l) if (Number(p.situacao) !== 2 && Math.round(Number(p.valor) * 100) === total) {
      const d = await olist(env, "GET", `/pedidos/${p.id}`);
      if (new RegExp(`Pedido do site ${e.ref}(?!\\d)`).test(txt(d.observacoes))) return d;
    }
    if (l.length < 100) return null;
  }
  throw new PrecisaDecidir("Não consegui conferir se este pedido já chegou ao Olist. Procure a venda lá antes de tentar de novo."); // lista cortada não prova que não chegou
}

// ---------- cliente ----------
const palavras = (s: unknown) => txt(s).normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().split(/[^a-z0-9]+/).filter(Boolean);
/** O nome do pedido e o do cadastro podem ser da mesma pessoa? O primeiro nome bate, ou o cadastro tem um nome só e ele está no
 *  pedido ("BARRETO" e "Edson Barreto"). Só o sobrenome igual não basta: casal que divide o celular. */
function nomeCombina(pedido: unknown, cadastro: unknown) {
  const a = palavras(pedido), b = palavras(cadastro);
  return !b.length || (!!a.length && (b.includes(a[0]) || (b.length === 1 && a.includes(b[0]))));
}
/** Cadastros do Olist com o CPF, o celular ou o e-mail deste cliente, conferidos lá na hora (a cópia do banco pode estar velha). */
async function clientesParecidos(env: Env, c: Raw) {
  const doc = soDigitos(c.cpf), mail = txt(c.email).toLowerCase(), vivos = new Map<number, Raw | null>();
  let cel: string;
  try { cel = celular(c.telefone); } catch { throw new PrecisaDecidir("O celular do pedido está incompleto.", "cliente"); }
  const abrir = async (id: number) => {
    if (!vivos.has(id)) {
      let v: Raw | null = null;
      try { v = await olist(env, "GET", `/contatos/${id}`); } catch (e: any) { if (!/→ 404/.test(String(e?.message))) throw e; }
      vivos.set(id, v && v.situacao !== "E" ? curto(v) : null);
    }
    return vivos.get(id)!;
  };
  const procurar = async (filtros: string[], sql: string, valor: string, igual: (x: Raw) => boolean) => {
    const m = new Map<number, Raw>();
    for (const f of filtros) for (const x of ((await olist(env, "GET", `/contatos?${f}&limit=100`))?.itens ?? []) as Raw[]) if (x.situacao !== "E" && igual(x)) m.set(Number(x.id), curto(x));
    for (const x of (await env.DB.prepare(`SELECT olist_id FROM olist_contatos WHERE ${sql} AND sumiu_em IS NULL AND COALESCE(situacao,'') NOT LIKE 'E%' LIMIT 20`).bind(valor).all<Raw>()).results)
      if (!m.has(x.olist_id)) { const v = await abrir(x.olist_id); if (v && (igual(v) || igual({ ...v, cpfCnpj: v.cpf }))) m.set(x.olist_id, v); }
    return [...m.values()];
  };
  const docFmt = doc.replace(/(\d{3})(\d{3})(\d{3})(\d{2})/, "$1.$2.$3-$4");
  const porCpf = doc.length === 11 ? await procurar([`cpfCnpj=${encodeURIComponent(docFmt)}`, `cpfCnpj=${doc}`], "REPLACE(REPLACE(REPLACE(COALESCE(cpf_cnpj,''),'.',''),'-',''),' ','')=?", doc, (x) => soDigitos(x.cpfCnpj) === doc) : [];
  const { iguais: porCel, parecidos } = await donosDoCelular(env, cel);
  const porMail = mail ? await procurar([`email=${encodeURIComponent(mail)}`], "LOWER(TRIM(COALESCE(email,'')))=?", mail, (x) => txt(x.email).toLowerCase() === mail) : [];
  return { cel, doc: doc.length === 11 ? doc : "", mail, porCpf, porCel, porMail, outroDdd: parecidos.filter((x) => nomeCombina(c.nome, x.nome)) };
}
/** O cadastro certo, ou null quando não existe nenhum. Dúvida = PrecisaDecidir. Nunca escolhe pelo nome. */
async function escolherCadastro(env: Env, c: Raw): Promise<{ id: number | null; cel: string; doc: string; mail: string }> {
  const a = await clientesParecidos(env, c), base = { cel: a.cel, doc: a.doc, mail: a.mail };
  const duvida = (m: string) => new PrecisaDecidir(m + " Escolha qual usar.", "cliente");
  if (a.porCpf.length > 1) throw duvida(`${a.porCpf.length} cadastros no Olist com o CPF deste cliente.`);
  if (a.porCpf.length === 1) {
    if (!nomeCombina(c.nome, a.porCpf[0].nome) && !a.porCel.some((x) => x.id === a.porCpf[0].id)) throw duvida("O cadastro com este CPF tem outro nome e outro celular.");
    return { ...base, id: a.porCpf[0].id };
  }
  const l = [...new Map([...a.porCel, ...a.porMail].map((x) => [x.id, x])).values()];
  if (l.length > 1) throw duvida(`${l.length} cadastros no Olist com o celular ou o e-mail deste cliente.`);
  if (l.length === 1) {
    const d = soDigitos(l[0].cpf);
    if (a.doc && d.length >= 11 && d !== a.doc) throw duvida("O cadastro com este celular ou e-mail tem outro CPF.");
    if (!nomeCombina(c.nome, l[0].nome)) throw duvida("O cadastro com este celular ou e-mail tem outro nome.");
    return { ...base, id: l[0].id };
  }
  if (a.outroDdd.length) throw duvida("Há um cadastro com o mesmo número e outro DDD.");
  return { ...base, id: null };
}
/** Cria o cadastro uma vez só por celular. Sem resposta do Olist = incerto: a próxima volta procura antes de tentar de novo. */
async function criarCadastro(env: Env, e: Raw, c: Raw, d: { cel: string; doc: string; mail: string }): Promise<number> {
  const nome = txt(c.nome).slice(0, 120);
  if (nome.length < 2) throw new PrecisaDecidir("O pedido está sem o nome do cliente.", "cliente");
  const t = agora(), vez = await env.DB.prepare("INSERT INTO olist_contatos_novos (celular, pedido_id, em) VALUES (?,?,?) ON CONFLICT(celular) DO NOTHING").bind(d.cel, e.pedido_id, t).run();
  if (!vez.meta.changes) {
    const j = await env.DB.prepare("SELECT * FROM olist_contatos_novos WHERE celular=?").bind(d.cel).first<Raw>();
    if (!j) throw new Error("O cadastro deste cliente está sendo criado. Tento de novo.");
    if (j.olist_id && !e.contato_novo) { // já criado por outro pedido, e a procura do Olist ainda não mostra
      let v: Raw | null = null;
      try { v = await olist(env, "GET", `/contatos/${j.olist_id}`); } catch (err: any) { if (!/→ 404/.test(String(err?.message))) throw err; }
      if (v && v.situacao !== "E") { if (!nomeCombina(nome, v.nome)) throw new PrecisaDecidir("O cadastro com este celular tem outro nome. Escolha qual usar.", "cliente"); await marcar(env, e.pedido_id, { contato_id: Number(j.olist_id) }); return Number(j.olist_id); }
    } else if (!j.olist_id && Date.now() - Date.parse(j.em) < (j.pedido_id === e.pedido_id ? TRAVA * 1000 : CADASTRO_PRESO_MS)) throw new Error("O cadastro deste cliente está sendo criado. Tento de novo.");
    const minha = await env.DB.prepare("UPDATE olist_contatos_novos SET pedido_id=?, olist_id=NULL, em=? WHERE celular=? AND em=?").bind(e.pedido_id, t, d.cel, j.em).run();
    if (!minha.meta.changes) throw new Error("O cadastro deste cliente está sendo criado. Tento de novo.");
  }
  const soltar = () => env.DB.prepare("DELETE FROM olist_contatos_novos WHERE celular=? AND em=? AND olist_id IS NULL").bind(d.cel, t).run();
  const end: Raw = c.entrega === "entrega" && c.endereco ? JSON.parse(c.endereco) : {};
  const endereco = Object.fromEntries(Object.entries({ endereco: end.street, numero: end.number, complemento: end.complement, bairro: end.neighborhood, municipio: end.city, uf: end.state, cep: soDigitos(end.cep) }).map(([k, v]) => [k, txt(v).slice(0, 120)]).filter(([, v]) => v));
  const corpo: Raw = { nome, tipoPessoa: "F", situacao: "B", celular: formatado(d.cel), ...(d.mail ? { email: d.mail } : {}), ...(d.doc ? { cpfCnpj: d.doc.replace(/(\d{3})(\d{3})(\d{3})(\d{2})/, "$1.$2.$3-$4") } : {}), ...(Object.keys(endereco).length ? { endereco } : {}) };
  try { await exigirLigado(env, nome); } catch (err) { await soltar(); throw err; }
  let r: Raw;
  try { r = await olist(env, "POST", "/contatos", corpo); }
  catch (err: any) {
    if (err instanceof OlistIncerto) throw err;
    await soltar(); // recusa clara: nada foi gravado
    if (/→ (400|422):/.test(String(err?.message))) throw new PrecisaDecidir("O Olist não aceitou o cadastro novo. " + String(err.message).replace(/^.*?→ \d+: /, "").slice(0, 160), "cliente");
    throw err;
  }
  if (!(Number(r?.id) > 0)) throw new OlistIncerto("O Olist respondeu sem o número do cadastro.");
  const id = Number(r.id);
  await env.DB.batch([
    env.DB.prepare("UPDATE olist_contatos_novos SET olist_id=? WHERE celular=?").bind(id, d.cel),
    env.DB.prepare("UPDATE olist_envios SET contato_id=?, contato_criado=1 WHERE pedido_id=?").bind(id, e.pedido_id),
    // já aparece em Clientes; a ficha completa vem na próxima leitura
    env.DB.prepare("INSERT OR IGNORE INTO olist_contatos (olist_id, nome, tipo, cpf_cnpj, celular, email, situacao, lido_em) VALUES (?,?,'F',?,?,?,'A',?)").bind(id, nome, corpo.cpfCnpj ?? null, corpo.celular, d.mail || null, agora()),
  ]);
  return id;
}
/** Cadastro do pedido: o que já foi definido (achado, criado ou escolhido), o que existe no Olist, ou um novo. */
async function cadastroDoPedido(env: Env, e: Raw, p: Raw, modo: Modo): Promise<number> {
  let id: number | null = Number(e.contato_id) || null;
  if (!id && e.contato_novo) {
    const a = await clientesParecidos(env, p), nome = palavras(p.nome).join(" "), igual = a.porCel.find((x) => palavras(x.nome).join(" ") === nome);
    // mesmo celular e o mesmo nome inteiro: é o cadastro que este pedido acabou de criar (e ficou sem resposta) ou o próprio cliente
    if (igual) { await marcar(env, e.pedido_id, { contato_id: igual.id }); id = igual.id; }
    else return criarCadastro(env, e, p, { cel: a.cel, doc: a.porCpf.length ? "" : a.doc, mail: a.mail });
  }
  if (!id) { const r = await escolherCadastro(env, p); if (!r.id) return criarCadastro(env, e, p, r); id = r.id; }
  let v: Raw | null = null;
  try { v = await olist(env, "GET", `/contatos/${id}`); } catch (err: any) { if (!/→ 404/.test(String(err?.message))) throw err; }
  if (!v || v.situacao === "E") { await marcar(env, e.pedido_id, { contato_id: null }); throw new PrecisaDecidir("O cadastro deste cliente foi excluído no Olist.", "cliente"); }
  if (modo === "teste" && !eTeste(v.nome)) throw new PrecisaDecidir("Em teste: este celular, CPF ou e-mail é de um cadastro de verdade. Use dados que não existam no Olist.", "cliente");
  await marcar(env, e.pedido_id, { contato_id: id });
  return id;
}

/** Lido de novo logo antes de CADA gravação: desligar no painel para na hora. */
async function exigirLigado(env: Env, nome: unknown) {
  const { modo } = await cfgPedidosOlist(env);
  if (modo === "desligado" || (modo === "teste" && !eTeste(nome))) throw new Error("O envio de pedidos foi desligado. Nada foi gravado.");
  return modo;
}

// ---------- pedido ----------
const lerPedido = (env: Env, id: string) => env.DB.prepare("SELECT p.*, COALESCE(p.nome_pedido, c.nome) AS nome, c.telefone, c.email, CASE WHEN c.cpf_outro IS NULL THEN c.cpf END AS cpf FROM pedidos p LEFT JOIN clientes c ON c.id=p.cliente_id WHERE p.id=?").bind(id).first<Raw>();
/** Monta o pedido no formato da API v3, sem o cliente. Confere a conta antes de mandar: o total tem que bater com o que o cliente viu. */
export async function montarPedidoOlist(env: Env, p: Raw, ref: string): Promise<Raw> {
  const cfg = await cfgPedidosOlist(env);
  if (p.frete_a_confirmar && !p.frete_ok) throw new PrecisaDecidir("O frete deste pedido ainda é a confirmar, e a venda iria sem ele.", "frete");
  if (!cfg.vendedor) throw new PrecisaDecidir("Falta configurar o vendedor dos pedidos do site.");
  const forma = cfg.formas[p.pagamento_forma as keyof Cfg["formas"]];
  if (!forma) throw new PrecisaDecidir("Falta configurar a forma de pagamento deste pedido no Olist.");
  const its = (await env.DB.prepare("SELECT produto_id, variacao, sku, nome, quantidade, unitario FROM pedido_itens WHERE pedido_id=? ORDER BY linha").bind(p.id).all<Raw>()).results;
  const itens: Raw[] = [];
  for (const i of its) {
    const o = await parOlistV2(env, i.produto_id, i.variacao ?? null);
    if (!o) throw new PrecisaDecidir(`"${i.nome}${i.variacao ? " - " + i.variacao : ""}" não tem par no Olist.`);
    itens.push({ produto: { id: Number(o.olist_id), tipo: "P" }, quantidade: i.quantidade, valorUnitario: i.unitario / 100 });
  }
  const soma = its.reduce((s, i) => s + i.quantidade * i.unitario, 0), desc = (p.desconto ?? 0) + (p.desconto_pix ?? 0) + (p.credito_clube ?? 0);
  if (!itens.length || soma - desc + p.frete !== p.total) throw new PrecisaDecidir(`A conta não fecha: itens ${soma}, descontos ${desc}, frete ${p.frete}, total ${p.total} (centavos).`);
  const e: Raw = p.endereco ? JSON.parse(p.endereco) : {}, data = new Date(Date.parse(p.criado_em) - 3 * 3_600_000).toISOString().slice(0, 10), pag = { formaRecebimento: { id: forma } };
  return {
    data, situacao: 0, vendedor: { id: cfg.vendedor }, ...(cfg.deposito ? { deposito: { id: cfg.deposito } } : {}),
    ecommerce: { numeroPedidoEcommerce: ref }, itens, valorDesconto: desc / 100, valorFrete: p.frete / 100,
    pagamento: pag, // sem parcelas (29/12): forma que não aceita recusa a venda inteira, e a nossa era sempre uma só, à vista
    ...(p.entrega === "entrega" ? { enderecoEntrega: { endereco: e.street ?? "", enderecoNro: e.number ?? "", complemento: e.complement ?? "", bairro: e.neighborhood ?? "", municipio: e.city ?? "", uf: e.state ?? "", cep: soDigitos(e.cep), nomeDestinatario: p.nome ?? "", fone: p.telefone ?? "" } } : {}),
    observacoes: [`Pedido do site ${ref}`, p.ref_site ? `${p.direto ? "Nº no site" : "WhatsApp nº"} ${p.ref_site}` : "", p.entrega === "entrega" ? "" : "Retirada na loja", p.pagamento_forma === "cartao" && p.parcelas > 1 ? `Cartão em ${p.parcelas}x` : "", p.cupom ? `Cupom ${p.cupom}` : "", p.pagamento_forma === "dinheiro" && p.troco_para > 0 ? `Troco para ${(p.troco_para / 100).toLocaleString("pt-BR", { style: "currency", currency: "BRL" })}` : "", p.frete_a_confirmar ? "Frete a confirmar" : "", p.observacao ?? ""].filter(Boolean).join(" | ").slice(0, 500),
  };
}

const marcar = (env: Env, id: string, campos: Raw) => {
  const k = Object.keys(campos);
  return env.DB.prepare(`UPDATE olist_envios SET ${k.map((x) => `${x}=?`).join(", ")} WHERE pedido_id=?`).bind(...k.map((x) => campos[x]), id).run();
};
async function anotarEnviado(env: Env, id: string, olistId: number, numero: string) {
  await marcar(env, id, { estado: "enviado", olist_id: olistId, olist_numero: numero, enviado_em: agora(), proxima_em: agora(), erro: null, duvida: null, tentou_em: null });
}

/** O motivo em palavras, sem o código em volta: 'Olist POST /x → 400: Erro [{"campo":"a","mensagem":"Falta b"}]' vira "Falta b.". */
export function motivoOlist(err: any) {
  const m = String(err?.message ?? err), l = [...m.matchAll(/"mensagem":"((?:[^"\\]|\\.)*)"/g)].map((x) => { try { return txt(JSON.parse(`"${x[1]}"`)); } catch { return ""; } }).filter(Boolean);
  const s = l.length ? [...new Set(l)].join(". ") : m.replace(/^.*?→ \d+: /, "").replace(/\s*(\[|\{|"").*$/s, "");
  return (s || "Sem motivo informado").slice(0, 200).replace(/\.?$/, ".");
}

/** Leva um pedido um passo adiante. Pega a vez no banco: duas execuções ao mesmo tempo não mandam o mesmo pedido. */
export async function andarEnvio(env: Env, e: Raw, vendas?: Vendas): Promise<string> {
  // "enviando" vencido = o servidor caiu no meio de um envio: é incerto, não é "não enviado"
  const vez = await env.DB.prepare("UPDATE olist_envios SET proxima_em=?, estado=CASE WHEN estado IN ('fila','incerto','enviando') THEN 'enviando' ELSE estado END WHERE pedido_id=? AND estado=? AND proxima_em=?").bind(daqui(TRAVA), e.pedido_id, e.estado, e.proxima_em).run();
  if (!vez.meta.changes) return "ocupado";
  // tentou_em fica gravado mesmo se o envio parar e a loja mandar tentar de novo (28/12, supervisor: sem isso saía venda em dobro)
  let saiu = false;
  const talvezJaFoi = e.estado === "incerto" || e.estado === "enviando" || !!e.tentou_em;
  try {
    if (e.estado === "enviado") return await conferirEnvio(env, e);
    const ja = (await acharNoOlist(env, e.ref)) ?? (talvezJaFoi ? await acharPelaObservacao(env, e) : null);
    if (ja) { await anotarEnviado(env, e.pedido_id, Number(ja.id), txt(ja.numeroPedido)); return "enviado"; }
    if (talvezJaFoi && Number(e.procuras) < VEZES_INCERTO) {
      await marcar(env, e.pedido_id, { estado: "incerto", procuras: Number(e.procuras) + 1, proxima_em: daqui(ESPERA_INCERTO), erro: "Sem resposta do Olist: conferindo se o pedido chegou." });
      return "incerto";
    }
    const p = await lerPedido(env, e.pedido_id);
    if (!p) throw new PrecisaDecidir("Pedido não encontrado.");
    if (p.situacao === "cancelado" || p.situacao === "expirado") throw new PedidoCancelado();
    // o Claude pode estar lançando este mesmo pedido (assistente.ts), com o mesmo número de ligação
    if (await env.DB.prepare("SELECT 1 FROM assistente_propostas WHERE ref=? AND estado IN ('enviando','incerto')").bind(e.ref).first()) throw new Error("Este pedido está sendo lançado pelo Claude. Confiro de novo em seguida.");
    const v = e.repetido_ok ? undefined : (await vendas?.())?.get(e.pedido_id);
    if (v && !/^cancel/i.test(txt(v.situacao))) throw new PrecisaDecidir(`A venda ${v.numero} do Olist parece ser este pedido (mesmo cliente e valor).`, "repetido");
    const corpo = await montarPedidoOlist(env, { ...p, frete_ok: e.frete_ok }, e.ref); // antes do cadastro: pedido que não pode ir não deixa cliente novo no Olist
    const modo = await exigirLigado(env, p.nome), idContato = await cadastroDoPedido(env, e, p, modo);
    await exigirLigado(env, p.nome);
    if (/^(cancelado|expirado)$/.test((await lerPedido(env, e.pedido_id))?.situacao ?? "cancelado")) throw new PedidoCancelado();
    await marcar(env, e.pedido_id, { tentou_em: agora() }); saiu = true; // antes de mandar: se o servidor cair, a volta sabe que pode ter ido
    const r = await olist(env, "POST", "/pedidos", { idContato, ...corpo });
    if (!r?.id) throw new OlistIncerto("O Olist respondeu sem o número do pedido.");
    await anotarEnviado(env, e.pedido_id, Number(r.id), txt(r.numeroPedido));
    return "enviado";
  } catch (err: any) {
    const msg = String(err?.message ?? err).slice(0, 300), n = Number(e.tentativas) + 1;
    if (saiu && /^Olist POST .* → 4\d\d/.test(msg) && !(err instanceof OlistIncerto)) await marcar(env, e.pedido_id, { tentou_em: talvezJaFoi ? e.tentou_em ?? agora() : null }); // recusa clara: esta não gravou; uma anterior, sem resposta, ainda pode ter gravado
    // recusa do Olist aos dados da venda: insistir dá no mesmo. Para, mostra o motivo e espera a loja (29/12)
    if (/^Olist POST \/pedidos → (400|404|422):/.test(msg)) { await marcar(env, e.pedido_id, { estado: "parado", tentativas: n, erro: "O Olist não aceitou a venda. " + motivoOlist(err), duvida: "outro" }); return "parado"; }
    if (err instanceof PedidoCancelado) { await marcar(env, e.pedido_id, { estado: "cancelado", erro: null, duvida: null }); return "cancelado"; }
    if (err instanceof PrecisaDecidir) { await marcar(env, e.pedido_id, { estado: "parado", erro: msg, duvida: err.duvida }); return "parado"; }
    if (e.estado === "enviado") { await marcar(env, e.pedido_id, { proxima_em: daqui(60), erro: msg }); return "enviado"; }
    if (n >= MAX_TENTATIVAS) { await marcar(env, e.pedido_id, { estado: "parado", tentativas: n, erro: "Muitas tentativas sem sucesso. " + msg, duvida: "outro" }); return "parado"; }
    if (err instanceof OlistIncerto) { await marcar(env, e.pedido_id, { estado: "incerto", tentativas: n, procuras: 0, proxima_em: daqui(ESPERA_INCERTO), erro: msg }); return "incerto"; }
    // recusa clara ou consulta que falhou: nada foi gravado agora; se antes era incerto, continua incerto
    await marcar(env, e.pedido_id, { estado: talvezJaFoi ? "incerto" : "fila", tentativas: n, proxima_em: daqui(Math.min(1800, 30 * 2 ** n)), erro: msg });
    return talvezJaFoi ? "incerto" : "fila";
  }
}

const avisoCancelado = (n: unknown) => `O pedido foi cancelado aqui, mas a venda ${txt(n)} continua no Olist. Cancele lá.`;
/** Cancelado aqui depois de lançado, sem o cancelamento automático: avisa uma vez, até a loja dizer que viu. */
async function avisarCancelados(env: Env) {
  const l = (await env.DB.prepare(`SELECT e.pedido_id, e.olist_numero FROM olist_envios e JOIN pedidos p ON p.id=e.pedido_id WHERE e.estado='conferido' AND e.olist_id IS NOT NULL AND e.duvida IS NULL AND p.situacao IN ('cancelado','expirado')
    AND NOT EXISTS (SELECT 1 FROM olist_cancelamentos c WHERE c.pedido_id=e.pedido_id) AND NOT EXISTS (SELECT 1 FROM olist_pedidos o WHERE o.olist_id=e.olist_id AND LOWER(COALESCE(o.situacao,'')) LIKE 'cancel%') LIMIT 50`).all<Raw>()).results;
  for (const e of l) await marcar(env, e.pedido_id, { estado: "divergente", erro: avisoCancelado(e.olist_numero), duvida: "cancelado" });
}

async function conferirEnvio(env: Env, e: Raw) {
  const [o, p, n] = await Promise.all([
    olist(env, "GET", `/pedidos/${e.olist_id}`),
    lerPedido(env, e.pedido_id),
    env.DB.prepare("SELECT SUM(quantidade) q FROM pedido_itens WHERE pedido_id=?").bind(e.pedido_id).first<Raw>(),
  ]);
  const total = Math.round(Number(o?.valorTotalPedido ?? o?.valor ?? NaN) * 100), q = ((o?.itens ?? []) as Raw[]).reduce((s, i) => s + Number(i.quantidade ?? 0), 0), dif: string[] = [];
  if (total !== p?.total || q !== n?.q) dif.push(`No Olist: total ${total}, ${q} un. No site: total ${p?.total}, ${n?.q} un.`);
  if (e.contato_id && Number(o?.cliente?.id) !== Number(e.contato_id)) dif.push("O cliente da venda no Olist não é o que foi enviado.");
  if (["cancelado", "expirado"].includes(p?.situacao) && Number(o?.situacao) !== 2 && !(await env.DB.prepare("SELECT 1 FROM olist_cancelamentos WHERE pedido_id=?").bind(e.pedido_id).first())) {
    await marcar(env, e.pedido_id, { estado: "divergente", conferido_em: agora(), erro: avisoCancelado(e.olist_numero), duvida: "cancelado" });
    return "divergente";
  }
  await marcar(env, e.pedido_id, { estado: dif.length ? "divergente" : "conferido", conferido_em: agora(), erro: dif.join(" ") || null, duvida: dif.length ? "outro" : null });
  if (dif.length) return "divergente";
  await env.DB.prepare("INSERT INTO pedido_eventos (pedido_id, de, para, nota, por, em) VALUES (?,?,?,?,'olist',?)").bind(e.pedido_id, p!.situacao, p!.situacao, `Lançado no Olist: venda ${e.olist_numero}${e.contato_criado ? " (cliente cadastrado agora)" : ""}`, agora()).run();
  if (eTeste(p!.nome)) { const c = await cfgPedidosOlist(env); if (!c.provado && c.modo === "teste") await Est.put(env, CHAVE, JSON.stringify({ ...c, provado: true })); } // a prova que libera o "ligado"
  return "conferido";
}

/** A cada minuto: põe na fila o que foi confirmado e anda com o que está nela. */
export async function enviarPedidosOlist(env: Env, max = 5, vendas?: Vendas) {
  if (pedidosOlistExiste(env)) await avisarCancelados(env); // vale também com o botão desligado: a venda já está lá
  const cfg = await cfgPedidosOlist(env); if (cfg.modo === "desligado") return { andou: 0 };
  await enfileirarConfirmados(env, cfg);
  let andou = 0;
  for (let k = 0; k < max * 2; k++) { // *2: enviar e conferir contam como passos do mesmo pedido
    const e = await env.DB.prepare(`SELECT e.* FROM olist_envios e JOIN pedidos p ON p.id=e.pedido_id LEFT JOIN clientes c ON c.id=p.cliente_id
      WHERE e.estado IN ('fila','enviando','incerto','enviado') AND e.proxima_em<=? ${cfg.modo === "teste" ? "AND TRIM(COALESCE(p.nome_pedido, c.nome)) LIKE 'teste%'" : ""} ORDER BY e.proxima_em, e.criado_em LIMIT 1`).bind(agora()).first<Raw>();
    if (!e) break;
    await andarEnvio(env, e, vendas); andou++;
  }
  return { andou };
}

// ---------- decisões da loja ----------
/** Cadastros parecidos do pedido que parou, para a loja escolher. Só lê. */
export async function cadastrosDoPedido(env: Env, pedidoId: string) {
  const p = await lerPedido(env, pedidoId); if (!p) throw new ErroUsuario("Pedido não encontrado.", 404);
  let a: Awaited<ReturnType<typeof clientesParecidos>>;
  try { a = await clientesParecidos(env, p); } catch (e) { if (e instanceof PrecisaDecidir) throw new ErroUsuario(e.message, 409); throw e; }
  const m = new Map<number, Raw>(), por = (l: Raw[], motivo: string) => { for (const x of l) { const j = m.get(x.id) ?? { id: x.id, nome: x.nome, celular: x.celular || x.telefone || "", motivos: [] }; j.motivos.push(motivo); m.set(x.id, j); } };
  por(a.porCpf, "mesmo CPF"); por(a.porCel, "mesmo celular"); por(a.porMail, "mesmo e-mail"); por(a.outroDdd, "mesmo número, outro DDD");
  return { nome: p.nome, celular: formatado(a.cel), itens: [...m.values()] };
}
/** Pedido "parado" ou "divergente": a loja decide. "ja_lancado" = já está certo no Olist (só cala o aviso de cancelado se era ele que estava na tela); "cliente" = usar este cadastro;
 *  "cliente_novo" = nenhum desses é o cliente; "enviar" = a venda parecida é outra compra. */
export async function resolverEnvio(env: Env, pedidoId: string, acao: unknown, por = "loja", contatoId?: unknown) {
  const t = agora(), volta = "estado='fila', tentativas=0, procuras=0, proxima_em=?1, erro=NULL, duvida=NULL";
  let q: D1PreparedStatement;
  if (acao === "tentar") q = env.DB.prepare(`UPDATE olist_envios SET ${volta} WHERE pedido_id=?2 AND (estado='parado' OR (estado='fila' AND erro IS NOT NULL))`).bind(t, pedidoId); // na fila depois de recusado: só adianta a vez
  else if (acao === "enviar") q = env.DB.prepare(`UPDATE olist_envios SET ${volta}, repetido_ok=1 WHERE pedido_id=?2 AND estado='parado' AND duvida='repetido'`).bind(t, pedidoId);
  else if (acao === "sem_frete") q = env.DB.prepare(`UPDATE olist_envios SET ${volta}, frete_ok=1 WHERE pedido_id=?2 AND estado='parado' AND duvida='frete'`).bind(t, pedidoId);
  else if (acao === "cliente_novo") q = env.DB.prepare(`UPDATE olist_envios SET ${volta}, contato_id=NULL, contato_novo=1 WHERE pedido_id=?2 AND estado='parado' AND duvida='cliente'`).bind(t, pedidoId);
  else if (acao === "cliente") {
    if (!(await cadastrosDoPedido(env, pedidoId)).itens.some((x) => x.id === Number(contatoId))) throw new ErroUsuario("Este cadastro não está mais na lista. Abra de novo.", 409);
    q = env.DB.prepare(`UPDATE olist_envios SET ${volta}, contato_id=?3, contato_novo=0 WHERE pedido_id=?2 AND estado='parado' AND duvida='cliente'`).bind(t, pedidoId, Number(contatoId));
  } else if (acao === "ja_lancado") q = env.DB.prepare("UPDATE olist_envios SET estado='conferido', enviado_em=COALESCE(enviado_em, ?1), conferido_em=?1, erro=NULL, duvida=CASE WHEN duvida='cancelado' THEN 'visto' END WHERE pedido_id=?2 AND estado IN ('parado','divergente')").bind(t, pedidoId);
  else throw new ErroUsuario("Ação desconhecida.");
  const ok = (await q.run()).meta.changes > 0;
  if (ok) await auditar(env, por, "pedido", pedidoId, "envio ao Olist: " + acao, null, null);
  return ok;
}
/** Situação do envio para a tela Pedidos. */
export async function enviosDosPedidos(env: Env): Promise<Map<string, Raw>> {
  if (!pedidosOlistExiste(env)) return new Map();
  const r = await comAprovacoes(env, (tab) => `SELECT e.pedido_id, e.estado, e.erro, e.duvida, e.olist_numero, e.tentou_em, a.estado AS ap, a.erro AS ap_erro, a.fim AS ap_fim FROM olist_envios e LEFT JOIN ${tab} a ON a.pedido_id=e.pedido_id WHERE e.estado<>'cancelado'`);
  return new Map(r.map((x) => [x.pedido_id, { numero: x.olist_numero, estado: x.estado, erro: x.erro, duvida: x.duvida, tentou: !!x.tentou_em, ap: x.ap, apErro: x.ap_erro, apFim: x.ap_fim }]));
}

/** O que a loja desconta por conta própria: itens de pedidos que o estoque lido do Olist ainda não mostra.
 *  Some sozinho quando uma leitura completa começou depois do envio (o número do Olist já vem com a baixa). */
export async function seguradosPorItem(env: Env) {
  const varrido = (await Est.get(env, "olist3:varrido")) ?? "";
  const r = (await env.DB.prepare(`SELECT i.produto_id, i.variacao, SUM(i.quantidade) q FROM olist_envios e JOIN pedidos p ON p.id=e.pedido_id JOIN pedido_itens i ON i.pedido_id=e.pedido_id
    WHERE p.situacao NOT IN ('cancelado','expirado') AND (e.enviado_em IS NULL OR e.enviado_em>=?) GROUP BY i.produto_id, i.variacao`).bind(varrido).all<Raw>()).results;
  return new Map(r.map((x) => [`${x.produto_id}|${x.variacao ?? ""}`, Number(x.q)]));
}
