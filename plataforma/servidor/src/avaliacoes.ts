// Avaliações de clientes (Fernando, 27/12). Só quem comprou avalia, pelo link do pedido entregue ou retirado.
// Nada aparece na loja sem a aprovação dela, e a resposta da loja vai junto. Falha daqui nunca derruba a loja: sem
// resposta (ou sem a migração 0049), ela só não mostra avaliação.
import type { Env, Raw } from "./tipos";
import { ErroUsuario, agora, auditar, soDigitos } from "./util";
import { tokenAcompanhar } from "./entrega";
import { emailLigado, emailValido, esc, mandarEmail, moldura } from "./email";
import { fichaDoSite, lerSite, paginaSair } from "./aviseme";
import { clientesCompletos } from "./financeiro";

export interface RegrasAvaliacao {
  dias: number;            // espera depois da entrega ou retirada
  foto: boolean;           // aceita foto
  mensagem: string;        // convite por WhatsApp
  cupom: string;           // mostrado a quem avalia, seja qual for a nota ('' = nenhum)
  produto: boolean; cartoes: boolean; inicio: boolean; // onde aparece na loja
  titulo: string;          // título na página inicial
  email: boolean;          // pede também por e-mail, sozinho
  emailTexto: string;
  emailDesde: string;      // quando foi ligado: pedido que já tinha vencido a espera não recebe
  endereco: string;        // do próprio servidor, para o link de sair (a tarefa do minuto não sabe o próprio endereço)
}
export const PADRAO_AVALIACAO: RegrasAvaliacao = {
  dias: 7, foto: true, cupom: "", produto: true, cartoes: true, inicio: true, titulo: "Quem comprou, aprovou",
  email: false, emailDesde: "", endereco: "", emailTexto: "Seu pedido #{numero} já chegou aí. O que você achou? Sua opinião ajuda quem ainda está escolhendo e leva menos de um minuto.",
  mensagem: "Oi, {nome}! Seu pedido #{numero} já chegou aí.\n\nO que você achou de {produto}? Sua opinião ajuda quem ainda está escolhendo. Leva menos de um minuto:\n{link}",
};
export const MAX_FOTOS = 3, MAX_FOTO = 400_000, MAX_TEXTO = 1000;
const DIA = 864e5, FINAIS = "('entregue','retirado')", TOKEN = /^[\w-]{20,40}$/;
const JANELA = 90; // dias: pedido mais antigo que isso não entra na lista de convites
const semTabela = (e: unknown) => /no such table/i.test(String((e as Error)?.message));

export async function regrasAvaliacao(env: Env): Promise<RegrasAvaliacao> {
  try {
    const r = await env.DB.prepare("SELECT valor FROM avaliacao_regras WHERE id=1").first<{ valor: string }>();
    return r ? { ...PADRAO_AVALIACAO, ...JSON.parse(r.valor) } : PADRAO_AVALIACAO;
  } catch (e) { if (semTabela(e)) return PADRAO_AVALIACAO; throw e; }
}
export async function salvarRegrasAvaliacao(env: Env, b: Raw, por: string, endereco = "") {
  const antes = await regrasAvaliacao(env), dias = Number(b?.dias);
  if (!Number.isInteger(dias) || dias < 0 || dias > 60) throw new ErroUsuario("Dias de espera: use um número inteiro de 0 a 60.", 400, "dias");
  const titulo = String(b.titulo ?? "").trim(), mensagem = String(b.mensagem ?? "").replace(/\r/g, "").trim(), cupom = String(b.cupom ?? "").trim().toUpperCase();
  if (titulo.length < 3 || titulo.length > 50) throw new ErroUsuario("Título da página inicial: de 3 a 50 letras.", 400, "titulo");
  if (!mensagem.includes("{link}")) throw new ErroUsuario("A mensagem precisa ter {link}: é por ele que o cliente avalia.", 400, "mensagem");
  if (mensagem.length > 700) throw new ErroUsuario("Mensagem muito longa: use até 700 letras.", 400, "mensagem");
  if (cupom) {
    const r = await env.DB.prepare("SELECT valor FROM config WHERE chave='cupons'").first<{ valor: string }>();
    if (!(r ? JSON.parse(r.valor) : []).some((c: Raw) => c.ativo !== false && String(c.codigo ?? "").toUpperCase() === cupom)) throw new ErroUsuario("Esse cupom não existe ou está desligado.", 400, "cupom");
  }
  const emailTexto = String(b.emailTexto ?? antes.emailTexto).replace(/\r/g, "").trim() || PADRAO_AVALIACAO.emailTexto, email = b.email === undefined ? antes.email : b.email === true;
  if (emailTexto.length > 400) throw new ErroUsuario("Texto do e-mail muito longo: use até 400 letras.", 400, "emailTexto");
  if (email && !emailLigado(env)) throw new ErroUsuario("O e-mail da loja ainda não está ligado.", 409, "email");
  const novo: RegrasAvaliacao = { dias, titulo, mensagem, cupom, email, emailTexto, emailDesde: email ? (antes.email && antes.emailDesde) || agora() : "", endereco: endereco || antes.endereco, foto: b.foto === true, produto: b.produto === true, cartoes: b.cartoes === true, inicio: b.inicio === true };
  await env.DB.prepare("INSERT INTO avaliacao_regras (id, valor, atualizado_em) VALUES (1,?,?) ON CONFLICT(id) DO UPDATE SET valor=excluded.valor, atualizado_em=excluded.atualizado_em").bind(JSON.stringify(novo), agora()).run();
  await auditar(env, por, "avaliacoes", "regras", "alterar", antes, novo);
  cache = null;
  return novo;
}

/** "MARIANA da costa" → "Mariana C.": na loja nunca aparece o nome inteiro. */
export function nomeNaLoja(n: unknown) {
  const p = String(n ?? "").replace(/[^\p{L}\s'-]/gu, " ").trim().split(/\s+/).filter(Boolean);
  if (!p.length) return "Cliente";
  const maiuscula = (s: string) => s[0].toLocaleUpperCase("pt-BR") + s.slice(1).toLocaleLowerCase("pt-BR");
  return (maiuscula(p[0]) + (p.length > 1 ? ` ${p[p.length - 1][0].toLocaleUpperCase("pt-BR")}.` : "")).slice(0, 40);
}
const primeiro = (n: unknown) => nomeNaLoja(n).split(" ")[0];
const curto = (n: string) => n.split(" / ")[0].trim(); // "Whey 2W 907g / Byopure" → sem a marca

async function pedidoDoLink(env: Env, tok: string) {
  const p = TOKEN.test(tok) ? await env.DB.prepare("SELECT p.id, p.numero, p.situacao, p.teste, COALESCE(p.nome_pedido, c.nome) AS nome FROM pedidos p LEFT JOIN clientes c ON c.id=p.cliente_id WHERE p.acompanhar_token=?").bind(tok).first<Raw>() : null;
  if (!p) throw new ErroUsuario("Link não encontrado. Confira se copiou inteiro.", 404);
  return p;
}
const jaChegou = (p: Raw) => p.situacao === "entregue" || p.situacao === "retirado";
/** Produtos do pedido, um de cada (dois sabores do mesmo produto = uma avaliação só). */
async function produtosDoPedido(env: Env, id: string) {
  const itens = (await env.DB.prepare("SELECT produto_id, variacao, nome FROM pedido_itens WHERE pedido_id=? ORDER BY linha").bind(id).all<Raw>()).results;
  const m = new Map<number, { produtoId: number; nome: string; sabor: string }>();
  for (const i of itens) {
    const x = m.get(i.produto_id);
    if (!x) m.set(i.produto_id, { produtoId: i.produto_id, nome: i.nome, sabor: i.variacao ?? "" });
    else if (i.variacao && !x.sabor.split(", ").includes(i.variacao)) x.sabor = x.sabor ? `${x.sabor}, ${i.variacao}` : i.variacao;
  }
  return [...m.values()];
}

/** Página do cliente: o que ele pode avaliar. Não devolve telefone, endereço nem valor. */
export async function paraAvaliar(env: Env, tok: string) {
  const p = await pedidoDoLink(env, tok), r = await regrasAvaliacao(env);
  const feitas = new Set((await env.DB.prepare("SELECT produto_id FROM avaliacoes WHERE pedido_id=?").bind(p.id).all<Raw>()).results.map((x) => x.produto_id));
  const itens = (await produtosDoPedido(env, p.id)).map((i) => ({ ...i, feita: feitas.has(i.produtoId) }));
  // hora: já passou a espera depois da entrega (o convite na página inicial só aparece aí; pelo link, pode avaliar antes)
  const em = jaChegou(p) ? (await env.DB.prepare("SELECT MAX(em) AS em FROM pedido_eventos WHERE pedido_id=? AND para=?").bind(p.id, p.situacao).first<Raw>())?.em : null;
  return { numero: p.numero, nome: primeiro(p.nome), assina: nomeNaLoja(p.nome), chegou: jaChegou(p), hora: !!em && Date.now() - Date.parse(em) >= r.dias * DIA, foto: r.foto, dias: r.dias, itens, cupom: r.cupom && feitas.size ? r.cupom : "" };
}

/** Confere o começo do arquivo: o tipo dito pelo navegador não basta. */
function lerFoto(v: unknown) {
  const m = /^data:image\/(jpeg|webp|png);base64,([A-Za-z0-9+/]+={0,2})$/.exec(String(v ?? ""));
  if (!m) throw new ErroUsuario("Não consegui ler essa foto. Tente outra.", 400, "fotos");
  if (m[2].length > MAX_FOTO) throw new ErroUsuario("Foto grande demais. Tente outra.", 413, "fotos");
  let b = ""; try { b = atob(m[2].slice(0, 24)); } catch { /* recusada abaixo */ }
  const ok = m[1] === "jpeg" ? b.startsWith("\xff\xd8\xff") : m[1] === "png" ? b.startsWith("\x89PNG") : b.startsWith("RIFF") && b.slice(8, 12) === "WEBP";
  if (!ok) throw new ErroUsuario("Não consegui ler essa foto. Tente outra.", 400, "fotos");
  return { tipo: `image/${m[1]}`, dados: m[2] };
}

export async function avaliar(env: Env, tok: string, b: Raw) {
  const p = await pedidoDoLink(env, tok), r = await regrasAvaliacao(env);
  if (!jaChegou(p)) throw new ErroUsuario("Você pode avaliar assim que o pedido chegar.", 409);
  if (p.teste) throw new ErroUsuario("Este é um pedido de teste: a avaliação não é gravada.", 409);
  const item = (await produtosDoPedido(env, p.id)).find((i) => i.produtoId === Number(b?.produtoId));
  if (!item) throw new ErroUsuario("Esse produto não está neste pedido.");
  const nota = Number(b.nota), texto = String(b.comentario ?? "").replace(/\r/g, "").replace(/\n{3,}/g, "\n\n").trim();
  if (!Number.isInteger(nota) || nota < 1 || nota > 5) throw new ErroUsuario("Toque nas estrelas para dar sua nota.", 400, "nota");
  if (texto.length > MAX_TEXTO) throw new ErroUsuario(`Texto muito longo: use até ${MAX_TEXTO} letras.`, 400, "comentario");
  const fotos = (r.foto && Array.isArray(b.fotos) ? b.fotos : []) as unknown[];
  if (fotos.length > MAX_FOTOS) throw new ErroUsuario(`Mande até ${MAX_FOTOS} fotos.`, 400, "fotos");
  const lidas = fotos.map(lerFoto);
  try {
    await env.DB.batch([
      env.DB.prepare("INSERT INTO avaliacoes (pedido_id, produto_id, variacao, nota, comentario, nome, criado_em) VALUES (?,?,?,?,?,?,?)").bind(p.id, item.produtoId, item.sabor || null, nota, texto || null, nomeNaLoja(p.nome), agora()),
      ...lidas.map((f) => env.DB.prepare("INSERT INTO avaliacao_fotos (avaliacao_id, tipo, dados) SELECT id, ?, ? FROM avaliacoes WHERE pedido_id=? AND produto_id=?").bind(f.tipo, f.dados, p.id, item.produtoId)),
    ]);
  } catch (e) {
    if (/UNIQUE constraint failed: avaliacoes/.test(String((e as Error)?.message))) throw new ErroUsuario("Você já avaliou esse produto. Obrigado!", 409);
    throw e;
  }
  return { ok: true, cupom: r.cupom };
}

// ---------- loja ----------
const SO_LOJA = "a.situacao='aprovada'";
async function comFotos(env: Env, linhas: Raw[]) {
  if (!linhas.length) return [];
  const fs = (await env.DB.prepare(`SELECT id, avaliacao_id FROM avaliacao_fotos WHERE avaliacao_id IN (${linhas.map(() => "?").join(",")}) ORDER BY id`).bind(...linhas.map((x) => x.id)).all<Raw>()).results;
  return linhas.map((x) => ({ ...x, fotos: fs.filter((f) => f.avaliacao_id === x.id).map((f) => f.id as number) }));
}
const paraLoja = (a: Raw) => ({ id: a.id, p: a.produto_id, sabor: a.variacao ?? "", nota: a.nota, texto: a.comentario ?? "", nome: a.nome, em: a.criado_em, resposta: a.resposta ?? "", fotos: a.fotos });

let cache: { t: number; corpo: Raw } | null = null;
/** Resumo para a loja inteira: média por produto e as que vão à página inicial. */
export async function avaliacoesDaLoja(env: Env) {
  if (cache && Date.now() - cache.t < 30_000) return cache.corpo;
  let corpo: Raw = { produto: false, cartoes: false, inicio: false, titulo: "", notas: {}, destaques: [] };
  try {
    const r = await regrasAvaliacao(env);
    const m = (await env.DB.prepare("SELECT produto_id AS p, COUNT(*) AS n, AVG(nota) AS m FROM avaliacoes WHERE situacao='aprovada' GROUP BY produto_id").all<Raw>()).results;
    const d = r.inicio && m.length ? await comFotos(env, (await env.DB.prepare(`SELECT a.* FROM avaliacoes a WHERE ${SO_LOJA} AND a.nota>=4 AND a.comentario IS NOT NULL ORDER BY a.id DESC LIMIT 8`).all<Raw>()).results) : [];
    corpo = { produto: r.produto, cartoes: r.cartoes, inicio: r.inicio, titulo: r.titulo, notas: Object.fromEntries(m.map((x) => [x.p, [x.n, Math.round(x.m * 10) / 10]])), destaques: d.map(paraLoja) };
  } catch (e) { if (!semTabela(e)) throw e; }
  cache = { t: Date.now(), corpo };
  return corpo;
}
/** Todas as do produto (até 100), com quantas de cada nota. As baixas aparecem como as outras. */
export async function avaliacoesDoProduto(env: Env, id: number) {
  const n = (await env.DB.prepare("SELECT nota, COUNT(*) AS n FROM avaliacoes WHERE situacao='aprovada' AND produto_id=? GROUP BY nota").bind(id).all<Raw>()).results;
  const l = await comFotos(env, (await env.DB.prepare(`SELECT a.* FROM avaliacoes a WHERE ${SO_LOJA} AND a.produto_id=? ORDER BY a.id DESC LIMIT 90`).bind(id).all<Raw>()).results);
  return { notas: [1, 2, 3, 4, 5].map((k) => n.find((x) => x.nota === k)?.n ?? 0), itens: l.map(paraLoja) };
}
/** Foto: na loja só a aprovada; no painel, qualquer uma. */
export async function fotoAvaliacao(env: Env, id: number, painel = false) {
  const f = await env.DB.prepare(`SELECT f.tipo, f.dados FROM avaliacao_fotos f JOIN avaliacoes a ON a.id=f.avaliacao_id WHERE f.id=?${painel ? "" : ` AND ${SO_LOJA}`}`).bind(id).first<{ tipo: string; dados: string }>();
  if (!f) throw new ErroUsuario("Foto não encontrada.", 404);
  return new Response(Uint8Array.from(atob(f.dados), (c) => c.charCodeAt(0)), { headers: { "Content-Type": f.tipo, "X-Content-Type-Options": "nosniff", "Content-Security-Policy": "default-src 'none'", "Cache-Control": painel ? "private, max-age=600" : "public, max-age=300", "Cross-Origin-Resource-Policy": "cross-origin" } });
}

// ---------- painel ----------
export async function painelAvaliacoes(env: Env) {
  const regras = await regrasAvaliacao(env), agoraMs = Date.now();
  const itens = [];
  const linhas = (await env.DB.prepare(`SELECT a.*, p.numero, COALESCE(p.nome_pedido, c.nome) AS cliente, c.telefone, COALESCE(pr.nome, i.nome) AS produto FROM avaliacoes a JOIN pedidos p ON p.id=a.pedido_id
    LEFT JOIN clientes c ON c.id=p.cliente_id LEFT JOIN produtos pr ON pr.id=a.produto_id LEFT JOIN pedido_itens i ON i.pedido_id=a.pedido_id AND i.linha=(SELECT MIN(linha) FROM pedido_itens WHERE pedido_id=a.pedido_id AND produto_id=a.produto_id)
    ORDER BY a.situacao='pendente' DESC, a.id DESC LIMIT 500`).all<Raw>()).results;
  for (let i = 0; i < linhas.length; i += 90) itens.push(...await comFotos(env, linhas.slice(i, i + 90)));
  // convites: pedido entregue há pelo menos os dias de espera, sem avaliação e sem convite
  const ped = (await env.DB.prepare(`SELECT p.id, p.numero, COALESCE(p.nome_pedido, c.nome) AS cliente, c.telefone, MAX(e.em) AS chegou, (SELECT nome FROM pedido_itens WHERE pedido_id=p.id ORDER BY linha LIMIT 1) AS produto,
      (SELECT produto_id FROM pedido_itens WHERE pedido_id=p.id ORDER BY linha LIMIT 1) AS produto_id, (SELECT COUNT(DISTINCT produto_id) FROM pedido_itens WHERE pedido_id=p.id) AS quantos
    FROM pedidos p JOIN pedido_eventos e ON e.pedido_id=p.id AND e.para=p.situacao LEFT JOIN clientes c ON c.id=p.cliente_id
    WHERE p.situacao IN ${FINAIS} AND p.teste=0 AND NOT EXISTS (SELECT 1 FROM avaliacoes a WHERE a.pedido_id=p.id) AND NOT EXISTS (SELECT 1 FROM avaliacao_pedidos v WHERE v.pedido_id=p.id)
    GROUP BY p.id HAVING chegou BETWEEN ? AND ? ORDER BY chegou DESC LIMIT 200`).bind(new Date(agoraMs - JANELA * DIA).toISOString(), new Date(agoraMs - regras.dias * DIA).toISOString()).all<Raw>()).results;
  const m = await env.DB.prepare("SELECT AVG(nota) AS m, COUNT(*) AS n FROM avaliacoes WHERE situacao='aprovada'").first<Raw>();
  return { regras, padrao: PADRAO_AVALIACAO, emailPronto: emailLigado(env), media: m?.n ? Math.round(m.m * 10) / 10 : null,
    itens: itens.map((a) => ({ id: a.id, pedido: a.numero, produtoId: a.produto_id, produto: a.produto ?? "Produto", sabor: a.variacao ?? "", nota: a.nota, texto: a.comentario ?? "", cliente: a.cliente ?? a.nome, nome: a.nome, telefone: a.telefone ?? "", situacao: a.situacao, resposta: a.resposta ?? "", em: a.criado_em, fotos: a.fotos })),
    pedir: ped.map((p) => ({ id: p.id, numero: p.numero, cliente: p.cliente ?? "Cliente", telefone: p.telefone ?? "", chegou: p.chegou, produto: p.produto ?? "", produtoId: p.produto_id, quantos: p.quantos })) };
}

/** Link e mensagem pronta. O convite só conta como feito quando a loja toca em mandar. */
export async function convidar(env: Env, id: string, marcar: boolean, por: string, enviou = false) {
  const p = await env.DB.prepare("SELECT p.id, p.numero, p.situacao, COALESCE(p.nome_pedido, c.nome) AS nome, c.telefone FROM pedidos p LEFT JOIN clientes c ON c.id=p.cliente_id WHERE p.id=?").bind(id).first<Raw>();
  if (!p) throw new ErroUsuario("Pedido não encontrado.", 404);
  if (!jaChegou(p)) throw new ErroUsuario("Peça a avaliação depois que o pedido for entregue ou retirado.", 409);
  const r = await regrasAvaliacao(env), itens = await produtosDoPedido(env, id), link = `${env.SITE_URL}/avaliar/?c=${await tokenAcompanhar(env, id)}`;
  const v: Record<string, string> = { nome: primeiro(p.nome), numero: String(p.numero), link, produto: itens.length > 1 ? `${curto(itens[0].nome)} e do que mais veio no pedido` : curto(itens[0]?.nome ?? "sua compra") };
  const mensagem = r.mensagem.replace(/\{(\w+)\}/g, (t, k) => v[k] ?? t), d = soDigitos(p.telefone);
  if (marcar) await env.DB.prepare("INSERT INTO avaliacao_pedidos (pedido_id, em, por) VALUES (?,?,?) ON CONFLICT(pedido_id) DO UPDATE SET em=excluded.em, por=excluded.por").bind(id, agora(), por).run();
  if (enviou) await anotarNoCrm(env, id, "WhatsApp", por);
  return { link, mensagem, whatsapp: d.length < 10 ? null : d.length >= 12 ? d : "55" + d };
}

export async function decidirAvaliacao(env: Env, id: number, b: Raw, por: string) {
  const a = await env.DB.prepare("SELECT * FROM avaliacoes WHERE id=?").bind(id).first<Raw>();
  if (!a) throw new ErroUsuario("Avaliação não encontrada.", 404);
  const para = ({ aprovar: "aprovada", recusar: "recusada", responder: a.situacao } as Raw)[b?.acao];
  if (!para) throw new ErroUsuario("Ação desconhecida.");
  const resposta = b.resposta === undefined ? a.resposta : String(b.resposta).replace(/\r/g, "").trim() || null;
  if (resposta && resposta.length > 600) throw new ErroUsuario("Resposta muito longa: use até 600 letras.", 400, "resposta");
  await env.DB.prepare("UPDATE avaliacoes SET situacao=?, resposta=?, decidido_em=? WHERE id=?").bind(para, resposta, agora(), id).run();
  await auditar(env, por, "avaliacao", String(id), b.acao, { situacao: a.situacao, resposta: a.resposta }, { situacao: para, resposta });
  cache = null;
  return { ok: true, situacao: para, resposta: resposta ?? "" };
}

// ---------- pedido por e-mail, sozinho (01/01/2027) ----------
// Um por pedido, sem oferta nem cupom no texto: o e-mail da loja só aceita aviso ligado a uma compra, nunca promoção.
const DESCANSO = 7; // dias: duas compras perto uma da outra, um e-mail só; a outra continua em "Para pedir"
const TENTATIVAS = 4, POR_VEZ = 15, MIN = 60_000;
const SAIR = { rota: "/api/avaliar/sair", nome: "Pedidos de avaliação", pergunta: "Parar os pedidos de avaliação?", texto: "A loja não manda mais e-mail pedindo a sua opinião. Os avisos dos seus pedidos continuam.", botao: "Parar", pronto: "A loja não vai mais pedir a sua opinião por e-mail." };

/** Um histórico por cliente (regra do CRM). Tipo conversa: não conta no descanso das promoções. */
const anotarNoCrm = (env: Env, id: string, canal: string, por: string) => env.DB.prepare(`INSERT OR IGNORE INTO crm_registros (id, tipo, cliente, fone, nome, texto, por, criado_em, atualizado_em)
  SELECT ?1, 'conversa', CAST(c.id AS TEXT), substr(c.telefone, -8), COALESCE(NULLIF(c.nome, ''), 'Cliente'), ?2 || p.numero, ?3, ?4, ?4 FROM pedidos p JOIN clientes c ON c.id=p.cliente_id WHERE p.id=?5`)
  .bind(`avaliacao-${canal}-${id}`, `Pedido de avaliação por ${canal}, pedido nº `, por, agora(), id).run().then(() => {}, (e) => console.log("avaliação no CRM", String(e)));

/** Quem o painel mostra como "não quer mensagem" também não recebe este. Mesma conta de converterCliente (publico/painel/real.js): a resposta
 *  mais nova às caixinhas do clube e da janela de desconto, e por cima o que a loja marcou na ficha (pelo número da janela, do Olist ou do site). */
async function naoQuerem(env: Env) {
  const ids = new Set<number>(), fones = new Set<string>(), r = await env.DB.prepare("SELECT valor FROM painel_estado WHERE chave='clExtra'").first<{ valor: string }>();
  const fichas = (r ? JSON.parse(r.valor) : {}) as Raw;
  for (const c of (await clientesCompletos(env)).itens as Raw[]) {
    const clube = c.clube && !(c.janela?.aceite > c.clube.em);
    let nao = clube ? !c.clube.promo : !!c.janela && !c.janela.aceite && String(c.criado_em) >= c.janela.em;
    for (const k of [c.janela && -c.janela.id, c.idOlist, c.id]) if (k && typeof fichas[k]?.optout === "boolean") nao = fichas[k].optout;
    if (!nao) continue;
    ids.add(c.id);
    for (const f of [c.telefone, c.olist?.fone]) { const d = soDigitos(f); if (d.length >= 8) fones.add(d.slice(-8)); }
  }
  return (c: Raw) => ids.has(c.cliente_id) || fones.has(soDigitos(c.telefone).slice(-8));
}

function montarConvite(env: Env, r: RegrasAvaliacao, dados: Raw, p: Raw, itens: { produtoId: number; nome: string; sabor: string }[], tok: string) {
  const loja = dados?.config?.loja?.nome || "Nossa loja", logo = dados?.config?.loja?.logo, link = `${env.SITE_URL}/avaliar/?c=${tok}`, sair = `${r.endereco}${SAIR.rota}?t=${encodeURIComponent(tok)}`;
  const nome = primeiro(p.nome), v: Record<string, string> = { nome, numero: String(p.numero), produto: curto(itens[0]?.nome ?? "sua compra") }, corpo = r.emailTexto.replace(/\{(\w+)\}/g, (t, k) => v[k] ?? t);
  const linhas = itens.slice(0, 4).map((i) => { const f = dados && fichaDoSite(dados, env.SITE_URL, i.produtoId, i.sabor.split(", ")[0]); return `<tr><td width="64" style="padding:8px 0">${f?.foto ? `<img src="${esc(f.foto)}" alt="" width="56" height="56" style="display:block;border:0">` : ""}</td><td align="left" style="padding:8px 0 8px 10px;font-size:15px;line-height:1.35"><b>${esc(curto(i.nome))}</b>${i.sabor ? `<br><span style="color:#6a6a70">${esc(i.sabor)}</span>` : ""}</td></tr>`; }).join("");
  return {
    nome: loja, sair, assunto: `${nome === "Cliente" ? "O" : `${nome}, o`} que você achou da sua compra?`,
    texto: `${nome === "Cliente" ? "Oi!" : `Oi, ${nome}!`}\n\n${corpo}\n\n${itens.map((i) => "- " + curto(i.nome)).join("\n")}\n\nAvaliar: ${link}\n\nNão quer mais pedidos de avaliação? ${sair}`,
    html: moldura({ loja, logo: logo ? new URL(logo, env.SITE_URL + "/").href : null,
      corpo: `<div style="font-size:25px;line-height:1.2;font-weight:bold">${nome === "Cliente" ? "Oi!" : `Oi, ${esc(nome)}!`}</div><p style="font-size:16px;line-height:1.5;color:#444;margin:10px 0 14px">${esc(corpo).replace(/\n/g, "<br>")}</p>
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="border-top:1px solid #ececea;border-bottom:1px solid #ececea;margin-bottom:16px">${linhas}</table>
<div style="font-size:34px;line-height:1;letter-spacing:5px;color:#f5a623;margin-bottom:16px" aria-hidden="true">★★★★★</div>
<a href="${esc(link)}" style="display:block;background:#111;color:#fff;font-size:17px;font-weight:bold;text-decoration:none;border-radius:14px;padding:17px">AVALIAR MINHA COMPRA</a>`,
      rodape: `<a href="${esc(sair)}" style="color:#6a6a70">Não quero mais pedidos de avaliação</a>` }),
  };
}

/** A cada minuto, das 9h às 20h de Recife: pede a opinião de quem já passou da espera. Falha daqui nunca atrapalha o pedido. */
export async function pedirPorEmail(env: Env, t = Date.now(), sempre = false) {
  const hora = new Date(t - 3 * 36e5).getUTCHours();
  if (!sempre && (hora < 9 || hora >= 20)) return 0;
  const r = await regrasAvaliacao(env);
  if (!r.email || !r.emailDesde || !r.endereco || !emailLigado(env)) return 0;
  const iso = (ms: number) => new Date(ms).toISOString(), t0 = iso(t);
  const leva = (await env.DB.prepare(`SELECT p.id, p.numero, p.cliente_id, COALESCE(p.nome_pedido, c.nome) AS nome, c.telefone, lower(c.email) AS email, MAX(e.em) AS chegou FROM pedidos p
    JOIN pedido_eventos e ON e.pedido_id=p.id AND e.para=p.situacao JOIN clientes c ON c.id=p.cliente_id LEFT JOIN avaliacao_emails m ON m.pedido_id=p.id
    WHERE p.situacao IN ${FINAIS} AND p.teste=0 AND COALESCE(c.email,'')<>'' AND (m.pedido_id IS NULL OR m.tentar_em<=?1)
      AND NOT EXISTS (SELECT 1 FROM avaliacoes a WHERE a.pedido_id=p.id) AND NOT EXISTS (SELECT 1 FROM avaliacao_pedidos v WHERE v.pedido_id=p.id) AND NOT EXISTS (SELECT 1 FROM avaliacao_sair s WHERE s.email=lower(c.email))
    GROUP BY p.id HAVING chegou BETWEEN ?2 AND ?3 ORDER BY chegou LIMIT ${POR_VEZ}`).bind(t0, iso(Math.max(Date.parse(r.emailDesde) - r.dias * DIA, t - JANELA * DIA)), iso(t - r.dias * DIA)).all<Raw>()).results;
  if (!leva.length) return 0;
  const nao = await naoQuerem(env), dados = await lerSite(env);
  let n = 0;
  for (const p of leva) {
    // quem gravar a vez primeiro manda; se o servidor cair no meio, sai na próxima
    const vez = await env.DB.prepare(`INSERT INTO avaliacao_emails (pedido_id, tentar_em) VALUES (?1,?2) ON CONFLICT(pedido_id) DO UPDATE SET tentativas=tentativas+1, tentar_em=excluded.tentar_em WHERE tentar_em<=?3 RETURNING tentativas`).bind(p.id, iso(t + 30 * MIN), t0).first<{ tentativas: number }>();
    if (!vez) continue;
    const ja = await env.DB.prepare(`SELECT 1 FROM avaliacao_pedidos v JOIN avaliacao_emails m ON m.pedido_id=v.pedido_id AND m.resultado='ok' JOIN pedidos q ON q.id=v.pedido_id JOIN clientes k ON k.id=q.cliente_id
      WHERE v.em>? AND (k.id=? OR lower(k.email)=?) LIMIT 1`).bind(iso(t - DESCANSO * DIA), p.cliente_id, p.email).first();
    const fora = !!ja || nao(p) || !emailValido(p.email);
    const res = fora ? "recusado" : await mandarEmail(env, { para: p.email, ...montarConvite(env, r, dados, p, await produtosDoPedido(env, p.id), await tokenAcompanhar(env, p.id)) });
    const fim = res === "ok" || res === "recusado" || vez.tentativas >= TENTATIVAS; // sem e-mail possível, o pedido continua em "Para pedir"
    await env.DB.batch([
      env.DB.prepare("UPDATE avaliacao_emails SET resultado=?, tentar_em=CASE WHEN ? THEN NULL ELSE tentar_em END WHERE pedido_id=?").bind(res, fim ? 1 : 0, p.id),
      ...(res === "ok" ? [env.DB.prepare("INSERT OR IGNORE INTO avaliacao_pedidos (pedido_id, em, por) VALUES (?,?,'e-mail automático')").bind(p.id, t0)] : []),
    ]);
    if (res === "ok") { n++; await anotarNoCrm(env, p.id, "e-mail", "Avaliações"); }
  }
  return n;
}

/** "Mandar teste" do painel: vai para o e-mail de quem está logado, com produtos da loja e um link que não abre pedido nenhum. */
export async function testarConvite(env: Env, para: string, endereco: string, texto?: unknown) {
  if (!emailLigado(env)) throw new ErroUsuario("O e-mail da loja ainda não está ligado.", 409);
  const n = await env.DB.prepare("INSERT INTO tentativas_login (chave, falhas, bloqueado_ate) VALUES (?,1,NULL) ON CONFLICT(chave) DO UPDATE SET falhas=falhas+1 RETURNING falhas").bind(`rl:aval-teste:${para}:${agora().slice(0, 13)}`).first<{ falhas: number }>();
  if ((n?.falhas ?? 0) > 5) throw new ErroUsuario("Já foram 5 testes nesta hora. Tente mais tarde.", 429);
  const r = { ...await regrasAvaliacao(env), endereco }, d = await lerSite(env), digitado = String(texto ?? "").replace(/\r/g, "").trim().slice(0, 400);
  if (digitado) r.emailTexto = digitado; // o que está na tela, mesmo sem salvar
  const ps = (d?.produtos ?? []).filter((x: Raw) => x.at !== false && x.img).slice(0, 2);
  const m = montarConvite(env, r, d, { nome: "Cliente", numero: 1234 }, ps.map((x: Raw) => ({ produtoId: x.id, nome: x.n, sabor: "" })), "exemplo-de-teste-sem-pedido");
  const x = await mandarEmail(env, { para, ...m, assunto: `Teste: ${m.assunto}` });
  if (x !== "ok") throw new ErroUsuario(x === "recusado" ? "Esse endereço não aceita os e-mails da loja." : "O e-mail não saiu agora. Tente de novo em alguns minutos.", 502);
  await auditar(env, para, "avaliacoes", "teste", "mandar e-mail de teste", null, null);
  return { ok: true, para };
}

/** Link de sair do e-mail. Abrir só pergunta (leitores de e-mail abrem links sozinhos); o botão grava. */
export const paginaSairAvaliacao = (tok: string) => paginaSair(tok, false, SAIR);
export async function sairDosPedidos(env: Env, tok: string) {
  if (TOKEN.test(tok)) await env.DB.prepare("INSERT OR IGNORE INTO avaliacao_sair (email, em) SELECT lower(c.email), ? FROM pedidos p JOIN clientes c ON c.id=p.cliente_id WHERE p.acompanhar_token=? AND COALESCE(c.email,'')<>''").bind(agora(), tok).run();
  return paginaSair("", true, SAIR);
}
