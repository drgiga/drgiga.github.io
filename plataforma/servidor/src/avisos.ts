// Aviso no celular de quem cuida da loja (Fernando, 26/12): pedido pago no site e, se ele quiser, pedido em dinheiro e pelo WhatsApp.
// Quem merece aviso sai da situação do pedido no banco, e não de um gancho em cada forma de pagamento: vale para qualquer empresa,
// e o que falhar na hora sai no minuto seguinte. Pedido esperando pagamento nunca avisa.
import type { Env, Raw } from "./tipos";
import { ErroUsuario, agora, auditar } from "./util";
import { pagamentoOnlineAtivo } from "./asaas";
import { chaveAvisos, deB64u, enderecoValido, mandarAviso } from "./webpush";
import type { Admin } from "./auth";

export const TIPOS_AVISO = ["pago", "dinheiro", "whatsapp"] as const;
export type TipoAviso = (typeof TIPOS_AVISO)[number];
const NOMES: Record<TipoAviso, string> = { pago: "pedido pago", dinheiro: "pedido em dinheiro", whatsapp: "pedido pelo WhatsApp" };
const MAX_APARELHOS = 20, TENTATIVAS = 8, DIAS = 3, ESPERA_MS = 2 * 60_000;
/** Espera antes da próxima tentativa: 2, 4, 8, 16 e depois 30 minutos. No total, umas 2 horas. */
const esperaDe = (tentativa: number) => Math.min(30 * 60_000, ESPERA_MS * 2 ** (tentativa - 1));

/** O que avisa. "Pelo WhatsApp" fica ligado enquanto não há pagamento no site (senão nada avisaria) e desliga junto com ele, até alguém escolher. */
export async function tiposAviso(env: Env): Promise<Record<TipoAviso, boolean>> {
  let v: Raw = null;
  try { v = JSON.parse((await env.KV.get("ajuste:avisos")) ?? "null"); } catch { /* padrão */ }
  const escolha = (k: TipoAviso, padrao: boolean) => (typeof v?.[k] === "boolean" ? (v[k] as boolean) : padrao);
  return { pago: escolha("pago", true), dinheiro: escolha("dinheiro", true), whatsapp: escolha("whatsapp", !pagamentoOnlineAtivo(env)) };
}
export async function salvarTiposAviso(env: Env, b: Raw, por: string) {
  let antes: Raw = {};
  try { antes = JSON.parse((await env.KV.get("ajuste:avisos")) ?? "{}") ?? {}; } catch { /* recomeça */ }
  const novo = { ...antes };
  for (const k of TIPOS_AVISO) if (b?.[k] !== undefined) {
    if (typeof b[k] !== "boolean") throw new ErroUsuario(`Escolha ligado ou desligado para ${NOMES[k]}.`, 400, k);
    novo[k] = b[k];
  }
  await env.KV.put("ajuste:avisos", JSON.stringify(novo));
  await auditar(env, por, "ajuste", "avisos", "alterar", antes, novo);
  // o KV pode devolver o valor antigo por alguns segundos: responde o que acabou de ser gravado
  return { ...(await tiposAviso(env)), ...novo } as Record<TipoAviso, boolean>;
}

const DISPOSITIVOS = `SELECT a.id, a.admin_id, a.endereco, a.p256dh, a.auth, a.nome, a.criado_em, a.ultimo_em, a.erro, a.sessao, d.nome AS dono,
  (a.sessao IS NULL OR EXISTS (SELECT 1 FROM sessoes s WHERE s.token_hash=a.sessao AND s.expira_em>strftime('%Y-%m-%dT%H:%M:%fZ','now'))) AS dentro FROM avisos_aparelhos a JOIN admins d ON d.id=a.admin_id AND d.ativo=1`;
const aparelhos = async (env: Env) => (await env.DB.prepare(`${DISPOSITIVOS} ORDER BY a.id`).all<Raw>()).results;

export async function situacaoAvisos(env: Env, sessao: string | null = null) {
  const [tipos, l, chave] = await Promise.all([tiposAviso(env), aparelhos(env), chaveAvisos(env)]);
  // o aparelho se reconhece pelo fim do endereço; o endereço inteiro não sai do servidor
  return { chave: chave.publica, tipos, aparelhos: l.map((a) => ({ id: a.id, fim: String(a.endereco).slice(-24), nome: a.nome, dono: a.dono, de: a.admin_id, desde: a.criado_em, ultimo: a.ultimo_em, erro: a.erro, fora: !a.dentro, religar: a.sessao !== sessao })) };
}

export async function ligarAparelho(env: Env, b: Raw, admin: Admin, sessao: string | null = null) {
  const s = b?.sub, p256dh = String(s?.keys?.p256dh ?? ""), auth = String(s?.keys?.auth ?? "");
  const tamanho = (x: string) => { try { return deB64u(x).length; } catch { return 0; } };
  if (!enderecoValido(s?.endpoint) || tamanho(p256dh) !== 65 || tamanho(auth) !== 16) throw new ErroUsuario("Este aparelho não mandou os dados do aviso. Tente de novo.");
  const nome = String(b.nome ?? "").trim().slice(0, 40) || "Aparelho";
  const n = await env.DB.prepare("SELECT COUNT(*) AS n FROM avisos_aparelhos WHERE endereco<>?").bind(s.endpoint).first<{ n: number }>();
  if ((n?.n ?? 0) >= MAX_APARELHOS) throw new ErroUsuario(`Já são ${MAX_APARELHOS} aparelhos com aviso. Remova um antes.`, 409);
  await env.DB.prepare("INSERT INTO avisos_aparelhos (admin_id, endereco, p256dh, auth, nome, criado_em, sessao) VALUES (?,?,?,?,?,?,?) ON CONFLICT(endereco) DO UPDATE SET admin_id=excluded.admin_id, p256dh=excluded.p256dh, auth=excluded.auth, nome=excluded.nome, sessao=excluded.sessao, erro=NULL")
    .bind(admin.id, s.endpoint, p256dh, auth, nome, agora(), sessao).run();
  if (b.religar !== true) await auditar(env, admin.email, "avisos", nome, "ligar aviso no aparelho", null, null);
  return situacaoAvisos(env, sessao);
}
export async function removerAparelho(env: Env, b: Raw, por: string) {
  const r = b?.endpoint ? await env.DB.prepare("DELETE FROM avisos_aparelhos WHERE endereco=?").bind(String(b.endpoint)).run()
    : await env.DB.prepare("DELETE FROM avisos_aparelhos WHERE id=?").bind(Number(b?.id) || 0).run();
  if (r.meta.changes) await auditar(env, por, "avisos", "aparelho", "desligar aviso no aparelho", null, null);
  return { ok: true };
}
/** Senha trocada: os aparelhos de antes param de receber dados de pedido. */
export const esquecerAparelhosDoDono = (env: Env, email: string) =>
  env.DB.prepare("DELETE FROM avisos_aparelhos WHERE admin_id=(SELECT id FROM admins WHERE email=?)").bind(String(email ?? "").trim().toLowerCase()).run();

/** A entrada no painel vence em 7 dias: até entrar de novo, o aparelho ainda é avisado, mas sem nome nem valor.
 *  Manda para os aparelhos e devolve os que ainda precisam de nova tentativa. */
async function entregar(env: Env, l: Raw[], conteudo: Raw, topico?: string, fora: Raw = { titulo: "Pedido novo na loja", texto: "Entre no painel para ver." }) {
  const res = await Promise.all(l.map((a) => mandarAviso(env, a as any, a.dentro ? conteudo : { ...conteudo, ...fora }, topico)));
  const st = l.map((a, i) => res[i] === "sumiu" ? env.DB.prepare("DELETE FROM avisos_aparelhos WHERE id=?").bind(a.id)
    : res[i] === "ok" ? env.DB.prepare("UPDATE avisos_aparelhos SET ultimo_em=?, erro=NULL WHERE id=?").bind(agora(), a.id)
      : env.DB.prepare("UPDATE avisos_aparelhos SET erro=? WHERE id=?").bind(res[i], a.id));
  if (st.length) await env.DB.batch(st);
  return { faltam: l.filter((_, i) => res[i] !== "ok" && res[i] !== "sumiu").map((a) => a.id as number), res };
}

/** Aviso que não é de pedido (ex.: chegou produto esperado). Uma tentativa só: a tela do painel mostra o mesmo. */
export async function avisarLoja(env: Env, conteudo: { titulo: string; texto: string; tag: string; url: string }) {
  const l = await aparelhos(env);
  if (l.length) await entregar(env, l, conteudo, conteudo.tag, { titulo: conteudo.titulo, texto: "Entre no painel para ver." });
}

/** Lembrete do CRM: vai para os aparelhos de quem criou; se a pessoa saiu da equipe, para todos. false = havia aparelho e não chegou a nenhum. */
export async function entregarAPessoa(env: Env, email: string, conteudo: Raw, fora: Raw) {
  const quem = await env.DB.prepare("SELECT id FROM admins WHERE email=? AND ativo=1").bind(email).first<{ id: number }>();
  const l = (await aparelhos(env)).filter((a) => !quem || a.admin_id === quem.id);
  return !l.length || (await entregar(env, l, conteudo, undefined, fora)).faltam.length < l.length;
}

export async function avisoDeTeste(env: Env, b: Raw) {
  const a = (await aparelhos(env)).find((x) => x.endereco === b?.endpoint);
  if (!a) throw new ErroUsuario("Ligue o aviso neste aparelho primeiro.", 409);
  const { res } = await entregar(env, [a], { titulo: "Aviso de teste", texto: "Funcionou! É assim que um pedido vai aparecer.", tag: "teste", url: "/painel/" });
  if (res[0] === "sumiu") throw new ErroUsuario("Este aparelho não aceita mais o aviso. Desligue e ligue de novo.", 409);
  if (res[0] !== "ok") throw new ErroUsuario("O aviso não saiu agora. Tente de novo em alguns minutos.", 502);
  return { ok: true };
}

const real = (c: number) => "R$ " + (c / 100).toFixed(2).replace(".", ",").replace(/\B(?=(\d{3})+(?!\d))/g, ".");
export function textoAviso(p: Raw, tipo: TipoAviso) {
  let end: Raw = {};
  try { end = JSON.parse(p.endereco || "{}") ?? {}; } catch { /* sem endereço */ }
  const bairro = end.neighborhood || end.bairro, tarde = tipo === "pago" && (p.situacao === "expirado" || p.situacao === "cancelado");
  const titulo = tarde ? "Atenção: pago fora do prazo" : { pago: "Pedido pago", dinheiro: "Pedido em dinheiro", whatsapp: "Pedido pelo WhatsApp" }[tipo];
  // só o primeiro nome: a tela bloqueada do celular mostra o aviso para quem estiver perto
  const texto = [`Nº ${p.numero}`, String(p.nome ?? "").trim().split(/\s+/)[0], tipo === "dinheiro" ? "" : p.pagamento_forma === "cartao" ? "Cartão" : p.pagamento_forma === "pix" ? "Pix" : "",
    p.entrega === "retirada" ? "Retirada" : bairro ? `Entrega em ${bairro}` : "Entrega", tarde ? "Confira o estoque e fale com o cliente" : ""].filter(Boolean).join(" · ");
  return { titulo: `${p.teste ? "TESTE: " : ""}${titulo}: ${real(Number(p.total) || 0)}`, texto };
}

const CAMPOS = "p.id, p.numero, p.situacao, p.pagamento_status, p.pagamento_forma, p.entrega, p.endereco, p.total, p.teste, COALESCE(p.nome_pedido, c.nome) AS nome";
const tipoDe = (p: Raw): TipoAviso => (p.pagamento_status === "pago" ? "pago" : p.pagamento_forma === "dinheiro" ? "dinheiro" : "whatsapp");

/** Avisa os pedidos que ainda não foram avisados. Pode rodar várias vezes ao mesmo tempo: cada pedido avisa uma vez só. */
export async function avisarPedidos(env: Env, t = Date.now()) {
  const iso = (ms: number) => new Date(ms).toISOString();
  const novos = (await env.DB.prepare(`SELECT ${CAMPOS} FROM pedidos p LEFT JOIN clientes c ON c.id=p.cliente_id WHERE p.criado_em>? AND (p.pagamento_status='pago' OR (p.situacao='novo' AND p.teste=0))
    AND NOT EXISTS (SELECT 1 FROM avisos_pedidos a WHERE a.pedido_id=p.id) ORDER BY p.criado_em LIMIT 20`).bind(iso(t - DIAS * 86400_000)).all<Raw>()).results;
  const denovo = (await env.DB.prepare(`SELECT ${CAMPOS}, a.tipo, a.faltam, a.tentar_em, a.tentativas FROM avisos_pedidos a JOIN pedidos p ON p.id=a.pedido_id LEFT JOIN clientes c ON c.id=p.cliente_id
    WHERE a.tentar_em<=? ORDER BY a.tentar_em LIMIT 20`).bind(iso(t)).all<Raw>()).results;
  if (!novos.length && !denovo.length) return 0;
  const [tipos, todos] = await Promise.all([tiposAviso(env), aparelhos(env)]);
  let avisados = 0;
  const mandar = async (p: Raw, tipo: TipoAviso, para: Raw[], tentativa: number) => {
    // número no ícone do painel: pedidos que esperam a loja
    const n = (await env.DB.prepare(`SELECT COUNT(*) AS n FROM pedidos WHERE situacao IN ('pago'${tipos.dinheiro || tipos.whatsapp ? ",'novo'" : ""}) AND (situacao='pago' OR (teste=0 AND ((pagamento_forma='dinheiro' AND ?) OR (pagamento_forma<>'dinheiro' AND ?))))`)
      .bind(tipos.dinheiro ? 1 : 0, tipos.whatsapp ? 1 : 0).first<{ n: number }>())?.n ?? 0;
    const { faltam } = await entregar(env, para, { ...textoAviso(p, tipo), tag: p.id, url: `/painel/?pedido=${p.numero}`, n }, p.id);
    await env.DB.prepare(`UPDATE avisos_pedidos SET faltam=?, tentar_em=CASE WHEN ? AND tentativas<${TENTATIVAS} THEN ? ELSE NULL END WHERE pedido_id=?`)
      .bind(faltam.length ? JSON.stringify(faltam) : null, faltam.length ? 1 : 0, iso(Math.max(t, Date.now()) + esperaDe(tentativa)), p.id).run();
    avisados++;
  };
  for (const p of novos) {
    const tipo = tipoDe(p), para = tipos[tipo] ? todos : [];
    // quem gravar primeiro avisa; se o servidor cair no meio, tentar_em faz sair na próxima passada
    const r = await env.DB.prepare("INSERT OR IGNORE INTO avisos_pedidos (pedido_id, tipo, em, faltam, tentar_em) VALUES (?,?,?,?,?)")
      .bind(p.id, tipo, iso(t), para.length ? JSON.stringify(para.map((a) => a.id)) : null, para.length ? iso(t + ESPERA_MS) : null).run();
    if (r.meta.changes && para.length) await mandar(p, tipo, para, 1);
  }
  for (const p of denovo) {
    const r = await env.DB.prepare("UPDATE avisos_pedidos SET tentativas=tentativas+1, tentar_em=? WHERE pedido_id=? AND tentar_em=?").bind(iso(t + ESPERA_MS), p.id, p.tentar_em).run();
    if (r.meta.changes) { const f = new Set(JSON.parse(p.faltam || "[]")); await mandar(p, p.tipo, todos.filter((a) => f.has(a.id)), p.tentativas + 1); }
  }
  return avisados;
}

/** Muda quando entra ou muda algum pedido: o painel aberto pergunta e só então relê a lista. */
export async function marcaPedidos(env: Env) {
  const l = (await env.DB.prepare("SELECT id, situacao, pagamento_status, atualizado_em FROM pedidos ORDER BY numero DESC LIMIT 50").all<Raw>()).results;
  return { marca: l.map((p) => `${p.id}${p.situacao}${p.pagamento_status}${p.atualizado_em}`).join("|") };
}
