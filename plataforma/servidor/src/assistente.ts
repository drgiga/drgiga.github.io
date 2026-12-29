// Claude -> Olist pelo servidor (27/12): corrigir contato e lançar pedido sem o computador da loja.
// Não depende de OLIST_ESCRITA, que também liga o envio de estoque e promoção: Fernando separou as duas em 27/12 (CLAUDE.md, seção 3).
//  - entra com uma chave própria, que só abre /api/assistente/* (não é login do painel); o dono cria, troca e apaga no painel;
//  - quem liga é o dono, no painel: desligado (nem lê) | teste (grava só em cadastro com nome começando por "TESTE") | ligado;
//  - duas etapas: "propor" só lê o Olist e devolve o resumo; "confirmar" envia exatamente o que foi proposto, uma vez;
//  - sem resposta clara do Olist = "incerto": procura antes e nunca reenvia sozinho.
import { olist, OlistIncerto } from "./olist";
import { Est } from "./estado-sync";
import { ErroUsuario, agora, auditar, iguaisSeguro, json, lerJson, sha256Hex, soDigitos, tokenAleatorio } from "./util";
import type { Env, Raw } from "./tipos";

type Modo = "desligado" | "teste" | "ligado";
type Tipo = "contato" | "pedido";
const MODOS: Modo[] = ["desligado", "teste", "ligado"], QUEM = "Claude (assistente)";
const VALE_MS = 24 * 3_600_000, TRAVA_MS = 120_000, ESPERA_MS = 60_000;
const SITUACAO: Record<string, number> = { aprovado: 3, entregue: 6, cancelado: 2 };
const NOME_SIT = ["Em aberto", "Faturado", "Cancelado", "Aprovado", "Preparando envio", "Enviado", "Entregue", "Pronto para envio", "Dados incompletos", "Não entregue", "Em devolução"];

// ---------- liga/desliga e chave (painel, só o dono) ----------
async function modos(env: Env): Promise<{ contatos: Modo; pedidos: Modo }> {
  const m: Raw = JSON.parse((await Est.get(env, "assistente:modos")) ?? "{}"), v = (x: unknown) => (MODOS.includes(x as Modo) ? (x as Modo) : "desligado");
  return { contatos: v(m.contatos), pedidos: v(m.pedidos) };
}
export async function situacaoAssistente(env: Env) {
  const k: Raw = JSON.parse((await Est.get(env, "assistente:chave")) ?? "null");
  const l = (await env.DB.prepare("SELECT id, tipo, estado, resumo, olist_numero, erro, criado_em, terminado_em FROM assistente_propostas WHERE estado<>'pronta' ORDER BY criado_em DESC LIMIT 20").all<Raw>()).results;
  return { ...(await modos(env)), chave: k ? { criadaEm: k.em, usadaEm: await Est.get(env, "assistente:usada") } : null, ultimas: l.map((x) => ({ ...x, resumo: JSON.parse(x.resumo) })) };
}
export async function mudarAssistente(env: Env, b: Raw, por: string) {
  const antes = await modos(env), novo: Raw = { ...antes };
  for (const k of ["contatos", "pedidos"] as const) if (b[k] !== undefined) {
    if (!MODOS.includes(b[k])) throw new ErroUsuario("Escolha desligado, teste ou ligado.", 400, k);
    novo[k] = b[k];
  }
  await Est.put(env, "assistente:modos", JSON.stringify(novo));
  await auditar(env, por, "assistente", "olist", "liga/desliga", antes, novo);
  return situacaoAssistente(env);
}
/** A chave aparece uma vez só; no banco fica o resumo dela. Criar outra derruba a anterior. */
export async function criarChaveAssistente(env: Env, por: string) {
  const chave = "dgc_" + tokenAleatorio(32);
  await Est.put(env, "assistente:chave", JSON.stringify({ hash: await sha256Hex(chave), em: agora() }));
  await Est.delete(env, "assistente:usada");
  await auditar(env, por, "assistente", "olist", "chave criada", null, null);
  return { ...(await situacaoAssistente(env)), nova: chave };
}
export async function apagarChaveAssistente(env: Env, por: string) {
  await Est.delete(env, "assistente:chave");
  await auditar(env, por, "assistente", "olist", "chave apagada", null, null);
  return situacaoAssistente(env);
}

// ---------- porta de entrada ----------
export async function portaAssistente(env: Env, req: Request, url: URL): Promise<Response> {
  const k: Raw = JSON.parse((await Est.get(env, "assistente:chave")) ?? "null");
  const dada = (req.headers.get("Authorization") ?? "").replace(/^Bearer\s+/i, "").trim();
  if (!k || !dada || !iguaisSeguro(await sha256Hex(dada), k.hash)) return json({ erro: "Chave inválida." }, 401);
  await Est.put(env, "assistente:usada", agora());
  const r = `${req.method} ${url.pathname.slice("/api/assistente".length)}`, q = url.searchParams;
  try {
    const md = await modos(env), le = (...t: Modo[]) => { if (t.every((x) => x === "desligado")) throw new ErroUsuario("Desligado no painel: não leio nem gravo.", 403); };
    if (r === "GET /estado") return json(md);
    if (/^GET \/(opcoes|produtos|estoque)$|^POST \/(pedidos|situacao)\//.test(r)) le(md.pedidos);
    if (r === "GET /contatos") le(md.contatos, md.pedidos);
    if (r.startsWith("POST /contatos/")) le(md.contatos);
    if (r === "GET /opcoes") return json(await opcoes(env));
    if (r === "GET /produtos") return json({ itens: await procurarProdutos(env, q.get("q") ?? "") });
    if (r === "GET /estoque") return json(await estoqueAgora(env, (q.get("ids") ?? "").split(",").map(Number).filter((n) => n > 0).slice(0, 10)));
    if (r === "GET /contatos") return json(await procurarContatos(env, q.get("celular"), q.get("nome"), q.get("cpf")));
    if (r === "POST /contatos/propor") return json(await proporContato(env, await lerJson(req)));
    if (r === "POST /pedidos/propor") return json(await proporPedido(env, await lerJson(req)));
    if (r === "POST /situacao/propor") return json(await proporSituacao(env, await lerJson(req)));
    const m = r.match(/^(GET|POST) \/propostas\/([\w-]{8,40})(\/confirmar)?$/);
    if (m && m[1] === "GET" && !m[3]) return json(await mostrar(env, m[2]));
    if (m && m[1] === "POST" && m[3]) { await confirmar(env, m[2], await lerJson(req)); return json(await mostrar(env, m[2])); }
  } catch (e: any) {
    if (e instanceof ErroUsuario) throw e;
    if (/^Olist /.test(String(e?.message))) throw new ErroUsuario(String(e.message), 502); // recusa do Olist: mostra o motivo
    throw e;
  }
  return json({ erro: "Não encontrado." }, 404);
}

// ---------- ajudas ----------
const txt = (v: unknown) => String(v ?? "").trim();
const cent = (v: unknown) => Math.round(Number(v) * 100);
const reais = (c: number) => (c / 100).toLocaleString("pt-BR", { style: "currency", currency: "BRL" });
const hojeLoja = (dias = 0) => new Date(Date.now() - 3 * 3_600_000 + dias * 864e5).toISOString().slice(0, 10);
export const eTeste = (nome: unknown) => /^teste\b/i.test(txt(nome));
/** Celular com DDD, sem o 55 do país. */
export function celular(v: unknown) {
  let d = soDigitos(v); if (d.length > 11 && d.startsWith("55")) d = d.slice(2);
  if (d.length !== 10 && d.length !== 11) throw new ErroUsuario("Celular precisa ter DDD e número.", 400, "celular");
  return d;
}
export const formatado = (d: string) => `(${d.slice(0, 2)}) ${d.slice(2, -4)}-${d.slice(-4)}`;
function dinheiro(v: unknown, campo: string) {
  const c = cent(v);
  if (typeof v !== "number" || !Number.isFinite(c) || c < 0 || c > 10_000_000) throw new ErroUsuario(`Valor inválido em ${campo}: use número em reais, ex.: 115.9.`, 400, campo);
  return c;
}
const tipoDe = (p: Raw): Tipo => (p.tipo === "contato" ? "contato" : "pedido");
/** Lido de novo antes de CADA gravação: desligar no painel para na hora, até no meio de um pedido. */
async function exigirModo(env: Env, tipo: Tipo, teste: boolean) {
  const m = await modos(env), v = tipo === "contato" ? m.contatos : m.pedidos;
  if (v === "desligado") throw new ErroUsuario(`Envio de ${tipo === "contato" ? "contatos" : "pedidos"} ao Olist está desligado no painel. Nada foi gravado.`, 403);
  if (v === "teste" && !teste) throw new ErroUsuario('Em teste: só vale para cadastro com o nome começando por "TESTE". Nada foi gravado.', 403);
}
async function proposta(env: Env, id: string): Promise<Raw> {
  const p = await env.DB.prepare("SELECT * FROM assistente_propostas WHERE id=?").bind(id).first<Raw>();
  if (!p) throw new ErroUsuario("Proposta não encontrada.", 404);
  return p;
}
const ver = (p: Raw) => ({ proposta: p.id, tipo: p.tipo, estado: p.estado, resumo: JSON.parse(p.resumo), olistId: p.olist_id, olistNumero: p.olist_numero, resultado: p.resultado ? JSON.parse(p.resultado) : null, erro: p.erro });
/** Com a função desligada, a resposta diz só o estado: nenhum dado de cliente. */
async function mostrar(env: Env, id: string) {
  const p = await proposta(env, id), m = await modos(env), v = ver(p);
  return (p.tipo === "contato" ? m.contatos : m.pedidos) !== "desligado" ? v : { ...v, resumo: null, resultado: null, erro: null };
}
async function guardar(env: Env, tipo: string, ref: string | null, corpo: Raw, resumo: Raw, antes: Raw | null, olistId: number | null = null) {
  const id = tokenAleatorio(9);
  await env.DB.prepare("INSERT INTO assistente_propostas (id, tipo, estado, ref, corpo, resumo, antes, olist_id, criado_em) VALUES (?,?,'pronta',?,?,?,?,?,?)")
    .bind(id, tipo, ref, JSON.stringify(corpo), JSON.stringify(resumo), antes ? JSON.stringify(antes) : null, olistId, agora()).run();
  return { proposta: id, resumo };
}
const marcar = (env: Env, id: string, c: Raw) => {
  const k = Object.keys(c);
  return env.DB.prepare(`UPDATE assistente_propostas SET ${k.map((x) => `${x}=?`).join(", ")} WHERE id=?`).bind(...k.map((x) => c[x]), id).run();
};

// ---------- consultas ----------
/** Vendedores, formas e depósitos. A tela de permissões do Olist não cita vendedores: se recusar, tira das vendas recentes. */
export async function opcoes(env: Env) {
  const lista = async (c: string) => { try { return ((await olist(env, "GET", c))?.itens ?? []) as Raw[]; } catch (e: any) { return { erro: String(e?.message ?? e).slice(0, 160) }; } };
  const [v, f, m, d] = await Promise.all([lista("/vendedores?limit=100"), lista("/formas-recebimento?situacao=1&limit=100"), lista("/meios-recebimento?limit=100"), lista("/depositos?limit=100")]);
  const par = (l: Raw) => (Array.isArray(l) ? l.map((x) => ({ id: x.id, nome: x.nome })) : l);
  return { vendedores: Array.isArray(v) ? v.filter((x) => x.situacao === "A" || x.situacao === "B").map((x) => ({ id: x.id, nome: x.contato?.nome })) : await vendedoresDasVendas(env), formas: par(f), meios: par(m), depositos: await depositosDe(env, par(d)) };
}
/** 29/12: sem a lista de depósitos (recusada, vazia ou sem nome), usa os que o estoque dos produtos cita. É a mesma leitura do saldo, sem permissão nova. */
async function depositosDe(env: Env, l: Raw) {
  const bom = (x: Raw) => Number(x.id) > 0 && txt(x.nome) !== "";
  if (Array.isArray(l) && l.some(bom)) return l.filter(bom);
  const achados = new Map<number, Raw>();
  // três produtos com saldo: um só pode não ter passado por todos os depósitos
  const prods = (await env.DB.prepare("SELECT olist_id FROM olist_itens WHERE tipo<>'P' AND saldo>0 ORDER BY saldo DESC, olist_id LIMIT 3").all<Raw>()).results;
  const lidos = await Promise.all(prods.map((p) => olist(env, "GET", `/estoque/${p.olist_id}`).then((e) => (e?.depositos ?? []) as Raw[], () => [] as Raw[]))); // um que não abre não atrapalha os outros
  for (const x of lidos.flat()) if (bom(x)) achados.set(Number(x.id), { id: Number(x.id), nome: txt(x.nome) });
  return achados.size ? [...achados.values()] : Array.isArray(l) ? [] : l; // lista sem nomes não serve: vazia, a tela diz o motivo
}
async function vendedoresDasVendas(env: Env) {
  const l = ((await olist(env, "GET", `/pedidos?dataInicial=${hojeLoja(-60)}&dataFinal=${hojeLoja()}&limit=100&orderBy=desc`))?.itens ?? []) as Raw[];
  return [...new Map(l.filter((p) => Number(p.vendedor?.id) > 0).map((p) => [p.vendedor.id, { id: p.vendedor.id, nome: p.vendedor.nome }])).values()];
}
async function procurarProdutos(env: Env, q: string) {
  const palavras = txt(q).split(/\s+/).filter(Boolean).slice(0, 6);
  if (!palavras.length) throw new ErroUsuario("Diga o código ou parte do nome.", 400, "q");
  const cond = palavras.map(() => "(i.codigo LIKE ? OR i.nome LIKE ? OR pai.nome LIKE ? OR i.grade LIKE ?)").join(" AND ");
  return (await env.DB.prepare(`SELECT i.olist_id AS olistId, i.codigo AS sku, i.nome, i.grade AS sabor, i.preco, i.saldo - COALESCE(i.reservado,0) AS disponivel FROM olist_itens i LEFT JOIN olist_itens pai ON pai.olist_id=i.pai_id WHERE i.tipo<>'P' AND ${cond} ORDER BY i.codigo LIMIT 40`)
    .bind(...palavras.flatMap((p) => Array(4).fill(`%${p}%`))).all<Raw>()).results;
}
/** Saldo lido na hora no Olist, para conferir a baixa e a volta do estoque no teste. */
async function estoqueAgora(env: Env, ids: number[]) {
  const out: Raw[] = [];
  for (const id of ids) { const e = await olist(env, "GET", `/estoque/${id}`); out.push({ olistId: id, saldo: e.saldo, reservado: e.reservado, disponivel: e.disponivel, depositos: (e.depositos ?? []).map((d: Raw) => ({ id: d.id, nome: d.nome, saldo: d.saldo })) }); }
  return { itens: out };
}
export const curto = (c: Raw) => ({ id: Number(c.id), nome: c.nome, celular: c.celular, telefone: c.telefone, cpf: c.cpfCnpj, email: c.email, endereco: c.endereco, situacao: c.situacao });
/** Quem já tem este celular (DDD e número). "parecidos" = mesmo número com outro DDD: pode ser outra pessoa. */
export async function donosDoCelular(env: Env, cel: string) {
  const achados = new Map<number, Raw>(), f8 = cel.slice(-8), tel = (c: Raw) => [c.celular, c.telefone].map(soDigitos).map((d) => (d.length > 11 && d.startsWith("55") ? d.slice(2) : d));
  // o Olist na hora, nos dois jeitos de escrever; e a cópia do banco, que acha o que o filtro dele deixar passar
  for (const f of [formatado(cel), cel]) for (const c of ((await olist(env, "GET", `/contatos?celular=${encodeURIComponent(f)}&limit=100`))?.itens ?? []) as Raw[]) if (c.situacao !== "E" && tel(c).some((t) => t.slice(-8) === f8)) achados.set(Number(c.id), curto(c));
  const local = (await env.DB.prepare("SELECT olist_id, nome, celular, fone, cpf_cnpj, email FROM olist_contatos WHERE COALESCE(situacao,'') NOT LIKE 'E%'").all<Raw>()).results;
  for (const c of local) if (!achados.has(c.olist_id) && [c.celular, c.fone].some((t) => soDigitos(t).slice(-8) === f8)) {
    try { const v = await olist(env, "GET", `/contatos/${c.olist_id}`); if (v.situacao !== "E" && tel(v).some((t) => t.slice(-8) === f8)) achados.set(c.olist_id, curto(v)); } // confere no Olist: a cópia pode estar velha
    catch (e: any) { if (!/→ 404/.test(String(e?.message))) throw e; }
  }
  const ddd = (c: Raw) => tel(c).some((t) => t.slice(-8) === f8 && (t.length < 10 || t.slice(0, 2) === cel.slice(0, 2)));
  const l = [...achados.values()];
  return { iguais: l.filter(ddd), parecidos: l.filter((c) => !ddd(c)) };
}
async function procurarContatos(env: Env, cel: string | null, nome: string | null, cpf: string | null) {
  if (cel) return donosDoCelular(env, celular(cel));
  const f = cpf ? `cpfCnpj=${encodeURIComponent(soDigitos(cpf))}` : txt(nome).length >= 3 ? `nome=${encodeURIComponent(txt(nome))}` : "";
  if (!f) throw new ErroUsuario("Procure por celular, CPF ou nome (3 letras ou mais).", 400);
  return { iguais: (((await olist(env, "GET", `/contatos?${f}&limit=30`))?.itens ?? []) as Raw[]).filter((c) => c.situacao !== "E").map(curto) };
}

// ---------- contato ----------
const SIMPLES = ["nome", "codigo", "fantasia", "tipoPessoa", "cpfCnpj", "inscricaoEstadual", "rg", "telefone", "celular", "email", "inscricaoMunicipal", "telefoneAdicional", "emailNfe", "site", "regimeTributario", "estadoCivil", "profissao", "sexo", "dataNascimento", "naturalidade", "nomePai", "nomeMae", "cpfPai", "cpfMae", "limiteCredito", "situacao", "observacoes", "observacoesDoContato"];
const ENDERECO = ["endereco", "numero", "complemento", "bairro", "municipio", "cep", "uf", "pais"];
const MUDA = ["nome", "celular", "telefone", "email", "cpfCnpj"];
const vazio = (v: unknown) => v === null || v === undefined || v === "" || /^0000-00-00/.test(String(v));
const SOZINHOS = ["id", "dataCriacao", "dataAtualizacao"]; // o Olist muda por conta própria
/** Cadastro INTEIRO como o Olist devolve, em lista plana, inclusive campo que este código não conhece. */
function plano(c: Raw): Record<string, string> {
  const o: Record<string, string> = {};
  const andar = (k: string, v: any) => {
    if (vazio(v) || (Array.isArray(v) && !v.length)) return;
    if (k === "vendedor") { if (v.id) o[k] = String(v.id); return; }
    if (k === "tipos") { o[k] = v.map((t: Raw) => String(t.id ?? t)).sort().join(","); return; }
    if (k === "contatos") { o[k] = v.map(({ id: _, ...p }: Raw) => JSON.stringify(plano(p))).sort().join(";"); return; }
    if (Array.isArray(v)) { o[k] = v.map((x) => JSON.stringify(x)).sort().join(";"); return; }
    if (typeof v === "object") { for (const [x, y] of Object.entries(v)) andar(k ? `${k}.${x}` : x, y); return; }
    o[k] = /(celular|telefone|telefoneAdicional|cpfCnpj|cpfPai|cpfMae|cep)$/.test(k) ? soDigitos(v) || txt(v) : txt(v);
  };
  for (const [k, v] of Object.entries(c)) if (!SOZINHOS.includes(k)) andar(k, v);
  return Object.fromEntries(Object.entries(o).sort(([a], [b]) => (a < b ? -1 : 1)));
}
/** O que o cadastro tem e a alteração do Olist não aceita receber: pode se perder, então vai no resumo antes do ok. */
function naoEnviados(c: Raw) {
  const vai = (k: string) => SIMPLES.includes(k) || k === "vendedor" || k === "tipos" || ENDERECO.some((e) => k === `endereco.${e}` || k === `enderecoCobranca.${e}`);
  return [...new Set(Object.keys(plano(c)).filter((k) => !vai(k)).map((k) => (k.startsWith("endereco") ? k : k.split(".")[0])))];
}
function mudancasContato(b: Raw) {
  const m: Raw = {};
  for (const k of MUDA) if (b[k] !== undefined) m[k] = txt(b[k]).slice(0, 120);
  if (m.nome !== undefined && m.nome.length < 2) throw new ErroUsuario("Diga o nome do cliente.", 400, "nome");
  if (m.celular !== undefined) m.celular = formatado(celular(m.celular));
  if (m.telefone) m.telefone = formatado(celular(m.telefone));
  if (m.cpfCnpj && ![11, 14].includes(soDigitos(m.cpfCnpj).length)) throw new ErroUsuario("CPF ou CNPJ incompleto.", 400, "cpfCnpj");
  if (b.endereco) {
    m.endereco = {}; for (const k of ENDERECO) if (b.endereco[k] !== undefined) m.endereco[k] = txt(b.endereco[k]).slice(0, 120);
    if (m.endereco.cep && soDigitos(m.endereco.cep).length !== 8) throw new ErroUsuario("CEP incompleto.", 400, "endereco.cep");
  }
  return m;
}
const aplicado = (c: Raw, m: Raw) => ({ ...c, ...m, endereco: { ...(c.endereco ?? {}), ...(m.endereco ?? {}) } });

async function proporContato(env: Env, b: Raw) {
  const id = Number(b.id) || null, m = mudancasContato(b);
  if (!Object.keys(m).length) throw new ErroUsuario("Diga o que mudar no cadastro.", 400);
  const atual: Raw | null = id ? await olist(env, "GET", `/contatos/${id}`) : null;
  if (!id && (!m.nome || !m.celular)) throw new ErroUsuario("Cadastro novo precisa de nome e celular.", 400);
  const donos = m.celular ? await donosDoCelular(env, celular(m.celular)) : { iguais: [], parecidos: [] };
  const outros = donos.iguais.filter((c) => c.id !== id);
  if (!id && outros.length) throw new ErroUsuario(`Este celular já tem cadastro no Olist: ${outros.map((c) => `${c.nome} (${c.id})`).join(", ")}. Use o cadastro que existe.`, 409, "celular");
  const antes = atual ? plano(atual) : {}, depois = plano(aplicado(atual ?? {}, m));
  const muda = [...new Set([...Object.keys(antes), ...Object.keys(depois)])].filter((k) => antes[k] !== depois[k]).map((k) => ({ campo: k, de: antes[k] ?? "", para: depois[k] ?? "" }));
  if (!muda.length) throw new ErroUsuario("O cadastro já está assim. Nada a mudar.", 409);
  const resumo = {
    acao: id ? "corrigir cadastro" : "cadastro novo", contatoId: id, nome: atual?.nome ?? m.nome, muda, teste: eTeste(atual?.nome ?? m.nome) && eTeste(m.nome ?? atual?.nome),
    repetidos: outros.map((c) => `${c.nome} (${c.id}) já usa este celular`), avisos: [...(atual && naoEnviados(atual).length ? [`Este cadastro tem dados que a API não recebe e podem se perder: ${naoEnviados(atual).join(", ")}. Confiro depois de gravar`] : []), ...donos.parecidos.filter((c) => c.id !== id).map((c) => `Mesmo número com outro DDD: ${c.nome} (${c.id})`)],
  };
  return guardar(env, "contato", id ? null : `cel:${celular(m.celular)}`, m, resumo, atual, id);
}

// ---------- pedido ----------
async function acharItem(env: Env, i: Raw) {
  const l = i.olistId ? (await env.DB.prepare("SELECT * FROM olist_itens WHERE olist_id=?").bind(Number(i.olistId)).all<Raw>()).results
    : (await env.DB.prepare("SELECT * FROM olist_itens WHERE UPPER(TRIM(codigo))=?").bind(txt(i.sku).toUpperCase()).all<Raw>()).results;
  const nome = i.olistId ? `id ${i.olistId}` : `código ${txt(i.sku) || "vazio"}`;
  if (!l.length) throw new ErroUsuario(`Produto não encontrado no Olist: ${nome}.`, 404, "itens");
  if (l.length > 1) throw new ErroUsuario(`${nome} está repetido no Olist (${l.map((x) => `${x.nome}: olistId ${x.olist_id}`).join("; ")}). Escolha pelo olistId.`, 409, "itens");
  if (l[0].tipo === "P") throw new ErroUsuario(`${l[0].nome} tem sabores: escolha o código do sabor.`, 400, "itens");
  return l[0];
}
/** Pedidos do mesmo cliente nos últimos dias, lidos na hora. O filtro por nome só encurta a lista: quem vale é o id do cadastro. */
async function pedidosDoContato(env: Env, contato: Raw, dias: number) {
  const out: Raw[] = [];
  for (let off = 0; off < 500; off += 100) {
    const l = ((await olist(env, "GET", `/pedidos?nomeCliente=${encodeURIComponent(contato.nome)}&dataInicial=${hojeLoja(-dias)}&dataFinal=${hojeLoja(1)}&limit=100&offset=${off}`))?.itens ?? []) as Raw[];
    out.push(...l.filter((p) => Number(p.cliente?.id) === Number(contato.id) && Number(p.situacao) !== 2));
    if (l.length < 100) break;
  }
  return out;
}
async function porLigacao(env: Env, ref: string): Promise<Raw | null> {
  const l = ((await olist(env, "GET", `/pedidos?numeroPedidoEcommerce=${encodeURIComponent(ref)}&limit=100`))?.itens ?? []) as Raw[];
  return l.find((p) => txt(p.ecommerce?.numeroPedidoEcommerce) === ref && Number(p.situacao) !== 2) ?? null;
}
/** O que parece ser o mesmo pedido já lançado: mesmo nº do site nas observações, ou mesmo cliente e valor em 3 dias. */
const VIVAS = "tipo='pedido' AND estado IN ('enviando','incerto','feita','divergente') AND iniciado_em>? AND json_extract(corpo,'$.contato.id')=? AND json_extract(corpo,'$.total')=?";
const tresDias = () => new Date(Date.now() - 3 * 864e5).toISOString();
async function repetidos(env: Env, contato: Raw, total: number, nums: string[]) {
  const r: string[] = [];
  // o que saiu daqui conta mesmo sem resposta do Olist (incerto): lá pode ainda não aparecer
  for (const x of (await env.DB.prepare(`SELECT estado, olist_numero FROM assistente_propostas WHERE ${VIVAS} ORDER BY iniciado_em DESC LIMIT 5`).bind(tresDias(), Number(contato.id), total).all<Raw>()).results) r.push(x.olist_numero ? `Pedido ${x.olist_numero}: mesmo cliente e mesmo valor` : "Outro envio com mesmo cliente e valor ainda sem resposta do Olist");
  for (const n of nums) for (const o of (await env.DB.prepare("SELECT numero FROM olist_pedidos WHERE obs_nums LIKE ? AND COALESCE(situacao,'') NOT LIKE '%ancel%' ORDER BY data DESC LIMIT 5").bind(`% ${n} %`).all<Raw>()).results) r.push(`Pedido ${o.numero} do Olist cita o número ${n}`);
  for (const p of await pedidosDoContato(env, contato, 3)) if (cent(p.valor) === total) r.push(`Pedido ${p.numeroPedido}: mesmo cliente e mesmo valor`);
  return [...new Set(r)];
}

async function proporPedido(env: Env, b: Raw) {
  const contato = await olist(env, "GET", `/contatos/${Number(b.contatoId) || 0}`).catch((e) => { if (/→ 404/.test(String(e?.message))) throw new ErroUsuario("Cadastro do cliente não encontrado no Olist.", 404, "contatoId"); throw e; });
  if (contato.situacao === "E") throw new ErroUsuario("Este cadastro foi excluído no Olist.", 409, "contatoId");
  if (!(Number(b.vendedorId) > 0)) throw new ErroUsuario("Diga o vendedor do pedido.", 400, "vendedorId");
  if (!(Number(b.formaId) > 0)) throw new ErroUsuario("Diga a forma de pagamento.", 400, "formaId");
  const op = await opcoes(env), vend = (op.vendedores as Raw[]).find((v) => Number(v.id) === Number(b.vendedorId)), forma = Array.isArray(op.formas) ? op.formas.find((f: Raw) => Number(f.id) === Number(b.formaId)) : { nome: `forma ${b.formaId}` };
  if (!vend) throw new ErroUsuario("Vendedor não está entre os ativos do Olist.", 400, "vendedorId");
  if (!forma) throw new ErroUsuario("Forma de pagamento não está ativa no Olist.", 400, "formaId");
  if (!Array.isArray(b.itens) || !b.itens.length || b.itens.length > 40) throw new ErroUsuario("O pedido precisa de 1 a 40 itens.", 400, "itens");
  const avisos: string[] = [], itens: Raw[] = [], linhas: Raw[] = []; let soma = 0;
  for (const i of b.itens) {
    const o = await acharItem(env, i), q = Number(i.quantidade), v = dinheiro(i.valorUnitario, "valorUnitario");
    if (!Number.isInteger(q) || q < 1 || q > 999) throw new ErroUsuario(`Quantidade inválida em ${o.nome}.`, 400, "itens");
    if (itens.some((x) => x.produto.id === Number(o.olist_id))) throw new ErroUsuario(`${o.nome} aparece duas vezes: junte em uma linha.`, 400, "itens");
    const nome = [o.nome, o.grade && !txt(o.nome).toLowerCase().includes(txt(o.grade).toLowerCase()) ? o.grade : ""].filter(Boolean).join(" - "), disp = Number(o.saldo ?? 0) - Number(o.reservado ?? 0);
    if (disp < q) avisos.push(`${nome}: estoque ${disp}, pedido ${q}`);
    if (o.preco != null && o.preco !== v) avisos.push(`${nome}: no Olist custa ${reais(o.preco)}, no pedido ${reais(v)}`);
    itens.push({ produto: { id: Number(o.olist_id), tipo: "P" }, quantidade: q, valorUnitario: v / 100 });
    linhas.push({ sku: o.codigo, nome, quantidade: q, unitario: reais(v), total: reais(q * v) }); soma += q * v;
  }
  const desc = dinheiro(b.desconto ?? 0, "desconto"), frete = dinheiro(b.frete ?? 0, "frete"), total = dinheiro(b.total, "total");
  if (soma - desc + frete !== total) throw new ErroUsuario(`A conta não fecha: itens ${reais(soma)} - desconto ${reais(desc)} + frete ${reais(frete)} = ${reais(soma - desc + frete)}, mas o total informado é ${reais(total)}.`, 400, "total");
  // pedido da loja online: mesmo número de ligação da fila site -> Olist (olist-envio.ts), para os dois caminhos não lançarem o mesmo
  const n = txt(b.numeroSite).replace(/^#/, ""); let ref = `C-${tokenAleatorio(9)}`; const nums = n ? [n] : [];
  if (n) {
    const p = await env.DB.prepare("SELECT id, total, ref_site FROM pedidos WHERE id=? OR ref_site=? ORDER BY criado_em DESC LIMIT 1").bind(n.toUpperCase(), n).first<Raw>();
    ref = p ? p.id : `SITE-${n.slice(0, 30)}`;
    if (p?.ref_site && p.ref_site !== n) nums.push(String(p.ref_site));
    if (!p) avisos.push(`O painel não tem o pedido ${n}`); else if (p.total !== total) avisos.push(`No painel este pedido é de ${reais(p.total)}`);
    await livre(env, ref);
  }
  let parcelas: Raw[] = [{ dias: 0, data: hojeLoja(), valor: total / 100 }];
  if (b.parcelas !== undefined) {
    if (!Array.isArray(b.parcelas) || !b.parcelas.length || b.parcelas.length > 12) throw new ErroUsuario("Use de 1 a 12 parcelas.", 400, "parcelas");
    parcelas = b.parcelas.map((x: Raw) => { const dias = Number(x.dias); if (!Number.isInteger(dias) || dias < 0 || dias > 400) throw new ErroUsuario("Prazo da parcela inválido.", 400, "parcelas"); return { dias, data: hojeLoja(dias), valor: dinheiro(x.valor, "parcelas") / 100 }; });
    if (parcelas.reduce((s, x) => s + cent(x.valor), 0) !== total) throw new ErroUsuario("As parcelas não somam o total do pedido.", 400, "parcelas");
  }
  const meio = Number(b.meioId) > 0 ? { meioPagamento: { id: Number(b.meioId) } } : {}, pag = { formaRecebimento: { id: Number(b.formaId) }, ...meio };
  const e: Raw | null = b.enderecoEntrega ?? null, ate = b.situacao === undefined ? null : txt(b.situacao);
  if (ate !== null && ate !== "aprovado" && ate !== "entregue") throw new ErroUsuario("Situação: aprovado ou entregue. Sem isso, fica em aberto.", 400, "situacao");
  const pedido: Raw = {
    idContato: Number(contato.id), data: hojeLoja(), situacao: 0, vendedor: { id: Number(vend.id) }, ...(Number(b.depositoId) > 0 ? { deposito: { id: Number(b.depositoId) } } : {}),
    ecommerce: { numeroPedidoEcommerce: ref }, itens, valorDesconto: desc / 100, valorFrete: frete / 100, pagamento: b.parcelas === undefined ? pag : { ...pag, parcelas: parcelas.map((x) => ({ ...x, ...pag })) }, // uma só, à vista, não se manda: há forma que recusa parcelas
    ...(e ? { enderecoEntrega: { endereco: txt(e.endereco), enderecoNro: txt(e.numero), complemento: txt(e.complemento), bairro: txt(e.bairro), municipio: txt(e.municipio), uf: txt(e.uf), cep: soDigitos(e.cep), nomeDestinatario: txt(e.destinatario) || contato.nome, fone: txt(e.fone) || txt(contato.celular) } } : {}),
    // a ligação vai também nas observações: se o Olist não guardar o nº do e-commerce, ainda dá para achar o pedido
    observacoes: [txt(b.observacoes).slice(0, 400), n ? `Pedido do site #${n}` : "", `Ligação ${ref}`].filter(Boolean).join(" | "),
  };
  const resumo = {
    acao: "lançar pedido", cliente: contato.nome, celular: contato.celular, contatoId: Number(contato.id), itens: linhas, desconto: reais(desc), frete: reais(frete), total: reais(total),
    pagamento: `${forma.nome}, ${parcelas.length === 1 ? `1 conta para ${parcelas[0].data}` : `${parcelas.length} parcelas`}`, vendedor: vend.nome, situacaoFinal: ate ?? "em aberto",
    entrega: e ? [e.endereco, e.numero, e.bairro, e.municipio].map(txt).filter(Boolean).join(", ") : "endereço do cadastro ou retirada", numeroSite: n || null, teste: eTeste(contato.nome),
    repetidos: await repetidos(env, contato, total, nums), avisos,
  };
  return guardar(env, "pedido", ref, { pedido, total, ate, nums, contato: { id: Number(contato.id), nome: contato.nome } }, resumo, null);
}
/** Mesmo pedido já lançado por aqui, pela fila do site ou já presente no Olist: não passa, nem com confirmação. */
async function livre(env: Env, ref: string) {
  const a = await env.DB.prepare("SELECT olist_numero FROM assistente_propostas WHERE ref=? AND estado IN ('enviando','incerto','feita','divergente')").bind(ref).first<Raw>();
  const f = await env.DB.prepare("SELECT olist_numero FROM olist_envios WHERE pedido_id=? AND estado IN ('enviando','incerto','enviado','conferido','divergente')").bind(ref).first<Raw>();
  const o = a || f ? null : await porLigacao(env, ref), num = a?.olist_numero ?? f?.olist_numero ?? o?.numeroPedido;
  if (a || f || o) throw new ErroUsuario(`Este pedido já foi lançado no Olist${num ? ` (nº ${num})` : ""}.`, 409, "numeroSite");
}

/** Aprovar, marcar como entregue ou cancelar um pedido que saiu daqui. Pedido lançado por outra pessoa não é mexido. */
async function proporSituacao(env: Env, b: Raw) {
  const para = txt(b.para); if (!SITUACAO[para]) throw new ErroUsuario("Situação: aprovado, entregue ou cancelado.", 400, "para");
  const p = await env.DB.prepare("SELECT * FROM assistente_propostas WHERE tipo='pedido' AND olist_numero=? AND estado IN ('feita','divergente')").bind(txt(b.numero)).first<Raw>();
  if (!p) throw new ErroUsuario("Só mudo a situação de pedido lançado por aqui.", 404, "numero");
  const o = await olist(env, "GET", `/pedidos/${p.olist_id}`), r = JSON.parse(p.resumo);
  if (Number(o.situacao) === SITUACAO[para]) throw new ErroUsuario(`O pedido já está ${para}.`, 409);
  return guardar(env, "situacao", null, { para, origem: p.id }, { acao: "mudar situação", numero: p.olist_numero, cliente: r.cliente, total: r.total, de: NOME_SIT[Number(o.situacao)] ?? String(o.situacao), para, teste: r.teste, repetidos: [], avisos: [] }, null, p.olist_id);
}
async function irPara(env: Env, id: number, sit: number, teste: boolean) {
  await exigirModo(env, "pedido", teste);
  await olist(env, "PUT", `/pedidos/${id}/situacao`, { situacao: sit });
  const v = Number((await olist(env, "GET", `/pedidos/${id}`)).situacao);
  return v === sit;
}

// ---------- confirmar ----------
async function confirmar(env: Env, id: string, b: Raw) {
  const p = await proposta(env, id), resumo = JSON.parse(p.resumo), corpo = JSON.parse(p.corpo);
  if (["feita", "divergente", "cancelada", "recusada"].includes(p.estado) || resumo.limpo) return ver(p); // repetir o pedido de confirmação não repete o envio
  const preso = p.estado === "enviando" && Date.now() - Date.parse(p.iniciado_em) > TRAVA_MS;
  if (p.estado === "enviando" && !preso) throw new ErroUsuario("Já está sendo enviado. Consulte em 2 minutos.", 409);
  if (p.estado === "incerto" || preso) {
    const t = await env.DB.prepare("UPDATE assistente_propostas SET conferindo_em=? WHERE id=? AND estado=? AND (conferindo_em IS NULL OR conferindo_em<?)").bind(agora(), id, p.estado, new Date(Date.now() - TRAVA_MS).toISOString()).run();
    if (!t.meta.changes) throw new ErroUsuario("Já estou conferindo este envio. Consulte em 2 minutos.", 409);
    try { return await conferirIncerto(env, p, corpo); } finally { await marcar(env, id, { conferindo_em: null }); }
  }
  if (b.confirmo !== true) throw new ErroUsuario("Falta a confirmação do dono (confirmo: true).", 400, "confirmo");
  if (Date.now() - Date.parse(p.criado_em) > VALE_MS) throw new ErroUsuario("Este resumo tem mais de 24 horas. Faça outro.", 409);
  await exigirModo(env, tipoDe(p), resumo.teste === true);
  // o mundo pode ter mudado entre o resumo e o ok
  let rep: string[] = resumo.repetidos;
  if (p.tipo === "pedido") {
    await livre(env, p.ref); rep = await repetidos(env, corpo.contato, corpo.total, corpo.nums);
    const c = await olist(env, "GET", `/contatos/${corpo.contato.id}`);
    if (txt(c.nome) !== txt(corpo.contato.nome)) throw new ErroUsuario("O cadastro do cliente mudou depois do resumo. Faça outro.", 409);
  }
  if (p.tipo === "contato" && p.olist_id && JSON.stringify(plano(await olist(env, "GET", `/contatos/${p.olist_id}`))) !== JSON.stringify(plano(JSON.parse(p.antes)))) throw new ErroUsuario("O cadastro mudou no Olist depois do resumo. Faça outro.", 409);
  if (p.tipo === "contato" && !p.olist_id) { const d = await donosDoCelular(env, celular(corpo.celular)); if (d.iguais.length) throw new ErroUsuario(`Este celular já tem cadastro no Olist: ${d.iguais[0].nome}.`, 409); }
  if (rep.length && b.repetidoOk !== true) throw new ErroUsuario(`Pode ser repetido: ${rep.join("; ")}. Só envio com a confirmação do dono (repetidoOk: true).`, 409, "repetidoOk");
  await exigirModo(env, tipoDe(p), resumo.teste === true); // as consultas acima demoram: pode ter sido desligado nesse meio-tempo
  // pega a vez em uma instrução só: o índice único barra o mesmo número de ligação; o NOT EXISTS, dois resumos iguais confirmados juntos
  const livreDeIgual = p.tipo === "pedido" && b.repetidoOk !== true;
  const vez = await env.DB.prepare(`UPDATE assistente_propostas SET estado='enviando', iniciado_em=? WHERE id=? AND estado='pronta'${livreDeIgual ? ` AND NOT EXISTS (SELECT 1 FROM assistente_propostas WHERE ${VIVAS})` : ""}`)
    .bind(agora(), id, ...(livreDeIgual ? [tresDias(), corpo.contato.id, corpo.total] : [])).run().catch((e) => { if (/UNIQUE/i.test(String(e))) return null; throw e; });
  if (!vez?.meta.changes) throw new ErroUsuario("Este pedido, ou um igual, já foi enviado ou está sendo enviado agora.", 409);
  try {
    if (p.tipo === "situacao") return await enviarSituacao(env, p, corpo);
    if (p.tipo === "contato") {
      if (p.olist_id) await olist(env, "PUT", `/contatos/${p.olist_id}`, corpoContato(JSON.parse(p.antes), corpo));
      else { const r = await olist(env, "POST", "/contatos", { tipoPessoa: soDigitos(corpo.cpfCnpj).length === 14 ? "J" : "F", situacao: "B", ...corpo }); if (!r?.id) throw new OlistIncerto("O Olist respondeu sem o número do cadastro."); p.olist_id = Number(r.id); await marcar(env, id, { olist_id: p.olist_id }); }
      return await fecharContato(env, p, corpo);
    }
    const r = await olist(env, "POST", "/pedidos", corpo.pedido);
    if (!r?.id) throw new OlistIncerto("O Olist respondeu sem o número do pedido.");
    await marcar(env, id, { olist_id: Number(r.id), olist_numero: txt(r.numeroPedido) });
    return await fecharPedido(env, id, corpo);
  } catch (e: any) {
    // recusa clara (4xx) de um envio = nada gravado. Todo o resto pode ter gravado: fica incerto, e a próxima chamada procura
    const claro = !(e instanceof OlistIncerto) && /^Olist (POST|PUT) .* → 4\d\d/.test(String(e?.message));
    await marcar(env, id, { estado: claro ? "recusada" : "incerto", erro: String(e?.message ?? e).slice(0, 400), terminado_em: claro ? agora() : null });
    return ver(await proposta(env, id));
  }
}
/** Tudo que o cadastro já tinha vai junto: a documentação não garante que campo não enviado é mantido.
 *  As pessoas de contato ficam de fora (mandar de novo poderia duplicar); a conferência depois mostra se algo sumiu. */
function corpoContato(antes: Raw, m: Raw) {
  const c = aplicado(antes, m), o: Raw = {};
  for (const k of SIMPLES) if (!vazio(c[k]) || k in m) o[k] = c[k];
  o.endereco = Object.fromEntries(ENDERECO.filter((k) => !vazio(c.endereco[k]) || k in (m.endereco ?? {})).map((k) => [k, c.endereco[k]]));
  const cob = ENDERECO.filter((k) => !vazio(antes.enderecoCobranca?.[k])); if (cob.length) o.enderecoCobranca = Object.fromEntries(cob.map((k) => [k, antes.enderecoCobranca[k]]));
  if (antes.vendedor?.id) o.vendedor = { id: antes.vendedor.id };
  if (antes.tipos?.length) o.tipos = antes.tipos.map((t: Raw) => t.id);
  return o;
}
async function terminar(env: Env, p: Raw, problemas: string[], resultado: Raw, estado?: string) {
  await marcar(env, p.id, { estado: estado ?? (problemas.length ? "divergente" : "feita"), erro: problemas.length ? problemas.join("; ").slice(0, 600) : null, resultado: JSON.stringify(resultado), terminado_em: agora(), ...(p.tipo === "contato" ? { ref: null } : {}) });
  const f = await proposta(env, p.id);
  // sem dado pessoal na auditoria: o detalhe fica na proposta
  await auditar(env, QUEM, "olist", `${p.tipo} ${f.olist_numero ?? f.olist_id}`, JSON.parse(p.resumo).acao, null, { proposta: p.id, estado: f.estado });
  return ver(f);
}
async function fecharContato(env: Env, p: Raw, m: Raw) {
  const c = await olist(env, "GET", `/contatos/${p.olist_id}`), tem = plano(c), quer = plano(aplicado(p.antes ? JSON.parse(p.antes) : {}, m));
  const campos = p.antes ? [...new Set([...Object.keys(tem), ...Object.keys(quer)])] : Object.keys(quer); // cadastro novo: o Olist preenche código etc.
  return terminar(env, p, campos.filter((k) => tem[k] !== quer[k]).map((k) => `${k}: esperado "${quer[k] ?? ""}", no Olist "${tem[k] ?? ""}"`), { cadastro: curto(c) });
}
async function fecharPedido(env: Env, id: string, corpo: Raw) {
  const p = await proposta(env, id), o = await olist(env, "GET", `/pedidos/${p.olist_id}`), dif: string[] = [], q = corpo.pedido;
  if (cent(o.valorTotalPedido) !== corpo.total) dif.push(`total no Olist ${reais(cent(o.valorTotalPedido))}, no resumo ${reais(corpo.total)}`);
  const conta = (l: Raw[]) => l.map((i) => `${i.produto?.id}x${Number(i.quantidade)}`).sort().join(",");
  if (conta(o.itens ?? []) !== conta(q.itens)) dif.push("itens diferentes do resumo");
  if (Number(o.cliente?.id) !== q.idContato) dif.push("cliente diferente do resumo");
  if (Number(o.vendedor?.id) !== q.vendedor.id) dif.push(`vendedor no Olist: ${o.vendedor?.nome || "nenhum"}`);
  let sit = Number(o.situacao);
  // pedido que não bateu não é aprovado: fica em aberto para corrigir ou cancelar
  if (corpo.ate && !dif.length) for (const alvo of corpo.ate === "entregue" ? ["aprovado", "entregue"] : ["aprovado"]) {
    if (sit === SITUACAO[alvo]) continue;
    try { if (!(await irPara(env, p.olist_id, SITUACAO[alvo], JSON.parse(p.resumo).teste === true))) { dif.push(`o Olist não ficou como ${alvo}`); break; } sit = SITUACAO[alvo]; }
    catch (e: any) { dif.push(`não consegui marcar ${alvo}: ${String(e?.message ?? e).slice(0, 150)}`); break; }
  }
  return terminar(env, p, dif, { numero: txt(o.numeroPedido) || p.olist_numero, situacao: NOME_SIT[sit] ?? sit, deposito: o.deposito?.nome ?? null, ligacaoGuardada: txt(o.ecommerce?.numeroPedidoEcommerce) === p.ref });
}
async function enviarSituacao(env: Env, p: Raw, corpo: Raw) {
  // já está como pedido (envio anterior que ficou sem resposta)? então não grava de novo
  const ja = Number((await olist(env, "GET", `/pedidos/${p.olist_id}`)).situacao) === SITUACAO[corpo.para];
  const ok = ja || (await irPara(env, p.olist_id, SITUACAO[corpo.para], JSON.parse(p.resumo).teste === true));
  if (ok && corpo.para === "cancelado") await marcar(env, corpo.origem, { estado: "cancelada" }); // libera o número para um lançamento novo
  await marcar(env, p.id, { olist_numero: JSON.parse(p.resumo).numero });
  return terminar(env, p, ok ? [] : [`o Olist não ficou como ${corpo.para}`], { situacao: ok ? corpo.para : "não mudou" });
}
/** Não se sabe se gravou: procura. Achou = confere e termina. Só diz que não chegou depois de 1 minuto, e nunca reenvia. */
async function conferirIncerto(env: Env, p: Raw, corpo: Raw) {
  if (p.tipo === "situacao") return enviarSituacao(env, p, corpo); // repetir a mesma situação não duplica nada
  if (p.tipo === "contato" && p.olist_id) return fecharContato(env, p, corpo);
  if (p.tipo === "contato") {
    const c = (await donosDoCelular(env, celular(corpo.celular))).iguais.find((x) => txt(x.nome).toLowerCase() === corpo.nome.toLowerCase());
    if (c) { await marcar(env, p.id, { olist_id: c.id }); return fecharContato(env, { ...p, olist_id: c.id }, corpo); }
  } else {
    if (p.olist_id) return fecharPedido(env, p.id, corpo);
    let o = await porLigacao(env, p.ref);
    if (!o) for (const x of await pedidosDoContato(env, corpo.contato, 3)) { const d = await olist(env, "GET", `/pedidos/${x.id}`); if (txt(d.observacoes).includes(`Ligação ${p.ref}`)) { o = d; break; } }
    if (o) { await marcar(env, p.id, { olist_id: Number(o.id), olist_numero: txt(o.numeroPedido) }); return fecharPedido(env, p.id, corpo); }
  }
  if (Date.now() - Date.parse(p.iniciado_em) < ESPERA_MS) throw new ErroUsuario("O Olist ainda não mostra. Consulte de novo em 1 minuto; não envie outra vez.", 409);
  await marcar(env, p.id, { estado: "recusada", terminado_em: agora(), erro: "Procurei no Olist e não chegou. Nada foi gravado: faça um resumo novo." });
  return ver(await proposta(env, p.id));
}
