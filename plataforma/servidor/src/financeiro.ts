// Financeiro e Clientes do painel (22/12): recebimentos por pedido, data combinada, clientes a partir dos pedidos,
// e as preferências do painel (listas de clientes, marcadores, taxas e contas) guardadas no banco.
import type { Env, Raw } from "./tipos";
import { ErroUsuario, agora, auditar } from "./util";
import { aposentarE, semA0066 } from "./devolvidos";

const FORMAS = ["Pix", "Dinheiro", "Cartão", "Débito", "Crédito", "Boleto", "Transferência", "Outro"];
const CANCELADOS = ["cancelado", "expirado"];

async function recalcularPagamento(env: Env, pedidoId: string) {
  const p = await env.DB.prepare("SELECT total, pagamento_status FROM pedidos WHERE id=?").bind(pedidoId).first<Raw>();
  if (!p || p.pagamento_status === "estornado") return;
  const s = await env.DB.prepare("SELECT COALESCE(SUM(valor),0) AS v FROM recebimentos WHERE pedido_id=? AND desfeito_em IS NULL").bind(pedidoId).first<{ v: number }>();
  const st = (s?.v ?? 0) >= p.total ? "pago" : "pendente";
  if (st !== p.pagamento_status) await env.DB.prepare("UPDATE pedidos SET pagamento_status=?, atualizado_em=? WHERE id=?").bind(st, agora(), pedidoId).run();
}

export async function listarRecebimentos(env: Env) {
  return (await env.DB.prepare(`SELECT r.*, p.numero FROM recebimentos r JOIN pedidos p ON p.id=r.pedido_id ORDER BY r.id DESC LIMIT 2000`).all<Raw>()).results;
}

export async function registrarRecebimento(env: Env, b: Raw, por: string) {
  try { return await gravarRecebimento(env, b, por, true); }
  catch (e) { if (!semA0066(e)) throw e; return gravarRecebimento(env, b, por, false); } // sem a coluna ainda: vale a trava pelo valor que falta
}
async function gravarRecebimento(env: Env, b: Raw, por: string, comChave: boolean) {
  const id = String(b.pedidoId ?? "");
  const p = await env.DB.prepare("SELECT id, total, situacao FROM pedidos WHERE id=?").bind(id).first<Raw>();
  if (!p) throw new ErroUsuario("Pedido não encontrado.", 404);
  const valor = Number(b.valor);
  if (!Number.isInteger(valor) || valor <= 0 || valor > 100_000_000) throw new ErroUsuario("Valor inválido.");
  const forma = FORMAS.includes(b.forma) ? b.forma : "Outro";
  const em = /^\d{4}-\d{2}-\d{2}(T\d{2}:\d{2})?$/.test(String(b.em ?? "")) ? String(b.em) : agora().slice(0, 16);
  const liquido = Number.isInteger(Number(b.liquido)) && Number(b.liquido) >= 0 ? Number(b.liquido) : valor;
  const chave = comChave && /^[\w:-]{1,60}$/.test(String(b.chave ?? "")) ? String(b.chave) : null;
  // a mesma tentativa mandada de novo (a resposta se perdeu no caminho): devolve o que já está gravado
  const igual = async () => chave ? await env.DB.prepare("SELECT id FROM recebimentos WHERE pedido_id=? AND chave=?").bind(id, chave).first<{ id: number }>() : null;
  const ja = await igual();
  if (ja) { await recalcularPagamento(env, id); return { ok: true, id: ja.id, repetido: true }; }
  // confere e grava de uma vez: dois aparelhos ao mesmo tempo não passam do que falta receber
  const r = await env.DB.prepare(`INSERT INTO recebimentos (pedido_id, valor, forma, parcelas, conta, recebido_em, obs, liquido, por, criado_em${comChave ? ", chave" : ""})
    SELECT ?,?,?,?,?,?,?,?,?,?${comChave ? ",?" : ""} FROM pedidos p WHERE p.id=? AND p.pagamento_status<>'pago'
      AND ?+COALESCE((SELECT SUM(valor) FROM recebimentos WHERE pedido_id=p.id AND desfeito_em IS NULL),0) <= p.total ON CONFLICT DO NOTHING RETURNING id`)
    .bind(id, valor, forma, b.parcelas ? Math.min(24, Math.max(1, Number(b.parcelas) || 1)) : null, b.conta ? String(b.conta).slice(0, 60) : null, em, String(b.obs ?? "").slice(0, 300) || null, liquido, por, agora(), ...(comChave ? [chave] : []), id, valor).first<{ id: number }>();
  if (!r) {
    const outra = await igual(); // a mesma tentativa chegou duas vezes ao mesmo tempo
    if (outra) return { ok: true, id: outra.id, repetido: true };
    const s = await env.DB.prepare("SELECT p.total, p.pagamento_status AS st, COALESCE((SELECT SUM(valor) FROM recebimentos WHERE pedido_id=p.id AND desfeito_em IS NULL),0) AS v FROM pedidos p WHERE p.id=?").bind(id).first<Raw>();
    const falta = Math.max(0, Number(s?.total ?? 0) - Number(s?.v ?? 0));
    throw new ErroUsuario(s?.st === "pago" || !falta ? "Este pedido já está pago." : `É mais do que falta receber (R$ ${(falta / 100).toFixed(2).replace(".", ",")}).`, 409);
  }
  await recalcularPagamento(env, id);
  await auditar(env, por, "pedido", id, "recebimento", null, { valor, forma, em });
  return { ok: true, id: r.id };
}

export async function desfazerRecebimento(env: Env, rid: number, por: string) {
  const r = await env.DB.prepare("SELECT * FROM recebimentos WHERE id=?").bind(rid).first<Raw>();
  if (!r) throw new ErroUsuario("Recebimento não encontrado.", 404);
  if (r.desfeito_em) return { ok: true, repetido: true };
  await env.DB.prepare("UPDATE recebimentos SET desfeito_em=?, desfeito_por=? WHERE id=?").bind(agora(), por, rid).run();
  await recalcularPagamento(env, r.pedido_id);
  await auditar(env, por, "pedido", r.pedido_id, "recebimento desfeito", { id: rid, valor: r.valor }, null);
  return { ok: true };
}

/** Dinheiro devolvido ao cliente (28/12): só anota, não devolve nada na empresa de pagamento. Os recebimentos do pedido saem do Financeiro
 *  e o pedido pode ser cancelado. Quem avisa a devolução sozinha é a empresa (InfinitePay, Asaas, Mercado Pago); aqui é para o resto. */
export async function marcarDevolvido(env: Env, id: string, por: string) {
  const p = await env.DB.prepare("SELECT situacao, pagamento_status FROM pedidos WHERE id=?").bind(id).first<Raw>();
  if (!p) throw new ErroUsuario("Pedido não encontrado.", 404);
  if (p.pagamento_status === "estornado") return { ok: true, igual: true };
  if (p.pagamento_status !== "pago") throw new ErroUsuario("Este pedido não está pago.", 409);
  const t = agora();
  const r = await aposentarE(env, id, "pago", por, t, () => [
    env.DB.prepare("UPDATE pedidos SET pagamento_status='estornado', atualizado_em=? WHERE id=? AND pagamento_status='pago'").bind(t, id),
    env.DB.prepare("INSERT INTO pedido_eventos (pedido_id, de, para, nota, por, em) SELECT id, situacao, situacao, 'Dinheiro devolvido ao cliente (marcado no painel)', ?, ? FROM pedidos WHERE id=? AND changes()=1").bind(por, t, id),
    env.DB.prepare("UPDATE recebimentos SET desfeito_em=?, desfeito_por=? WHERE pedido_id=? AND desfeito_em IS NULL AND EXISTS (SELECT 1 FROM pedidos WHERE id=? AND pagamento_status='estornado' AND atualizado_em=?)").bind(t, por, id, id, t),
  ]);
  if (!r[0].meta.changes) throw new ErroUsuario("O pagamento deste pedido acabou de mudar. Atualize a tela e confira.", 409);
  await auditar(env, por, "pedido", id, "dinheiro devolvido", { pagamento: "pago" }, { pagamento: "estornado", recebimentosDesfeitos: r[2].meta.changes });
  return { ok: true };
}

/** O dinheiro voltou para o cliente, mas ele ainda quer o pedido: volta a constar como a receber. */
export async function cobrarDeNovo(env: Env, id: string, por: string) {
  const p = await env.DB.prepare("SELECT situacao, pagamento_status FROM pedidos WHERE id=?").bind(id).first<Raw>();
  if (!p) throw new ErroUsuario("Pedido não encontrado.", 404);
  if (CANCELADOS.includes(p.situacao)) throw new ErroUsuario("Este pedido está cancelado.", 409);
  if (p.pagamento_status === "pendente") return { ok: true, igual: true };
  if (p.pagamento_status !== "estornado") throw new ErroUsuario("O pagamento deste pedido não foi devolvido.", 409);
  const t = agora();
  // devolução avisada pela empresa: o mesmo aviso, repetido, não derruba o pagamento novo
  const r = await aposentarE(env, id, "estornado", por, t, () => [
    env.DB.prepare("UPDATE pedidos SET pagamento_status='pendente', atualizado_em=? WHERE id=? AND pagamento_status='estornado'").bind(t, id),
    env.DB.prepare("INSERT INTO pedido_eventos (pedido_id, de, para, nota, por, em) SELECT id, situacao, situacao, 'Vai ser cobrado de novo', ?, ? FROM pedidos WHERE id=? AND changes()=1").bind(por, t, id),
  ]);
  if (!r[0].meta.changes) throw new ErroUsuario("O pagamento deste pedido acabou de mudar. Atualize a tela e confira.", 409);
  await recalcularPagamento(env, id); // pagou outra vez e o recebimento já estava lançado
  await auditar(env, por, "pedido", id, "cobrar de novo", { pagamento: "estornado" }, { pagamento: "pendente" });
  return { ok: true };
}

/** "Já resolvi" num aviso de pagamento (cobrança em dobro, estorno sem confirmação): sai do cartão e continua no histórico.
 *  Só vale para o aviso que a loja leu: se chegou outro no meio, ele continua aparecendo. */
export async function resolverAviso(env: Env, id: string, aviso: unknown, por: string) {
  const p = await env.DB.prepare("SELECT situacao FROM pedidos WHERE id=?").bind(id).first<Raw>();
  if (!p) throw new ErroUsuario("Pedido não encontrado.", 404);
  const u = await env.DB.prepare("SELECT nota FROM pedido_eventos WHERE pedido_id=? AND (nota LIKE 'ATENÇÃO%' OR nota LIKE '%não deu para confirmar%' OR nota LIKE 'Aviso conferido%') ORDER BY id DESC LIMIT 1").bind(id).first<Raw>();
  if (!u || u.nota.startsWith("Aviso conferido")) return { ok: true, igual: true };
  if (u.nota !== aviso) throw new ErroUsuario("Chegou outro aviso neste pedido. Atualize a tela e confira.", 409);
  await env.DB.prepare("INSERT INTO pedido_eventos (pedido_id, de, para, nota, por, em) VALUES (?,?,?,'Aviso conferido (marcado no painel)',?,?)").bind(id, p.situacao, p.situacao, por, agora()).run();
  await auditar(env, por, "pedido", id, "aviso conferido", { aviso: u.nota }, null);
  return { ok: true };
}

export async function combinarVencimento(env: Env, pedidoId: string, vence: unknown, por: string) {
  const v = vence == null || vence === "" ? null : String(vence);
  if (v !== null && !/^\d{4}-\d{2}-\d{2}$/.test(v)) throw new ErroUsuario("Data inválida.");
  const r = await env.DB.prepare("UPDATE pedidos SET vence_em=?, atualizado_em=? WHERE id=?").bind(v, agora(), pedidoId).run();
  if (!r.meta.changes) throw new ErroUsuario("Pedido não encontrado.", 404);
  await auditar(env, por, "pedido", pedidoId, "data combinada", null, { vence: v });
  return { ok: true };
}

/** Clientes a partir dos pedidos (cancelados e expirados não contam como compra). */
export async function clientesCompletos(env: Env) {
  const { juntarContatosJanela } = await import("./janela"); // quem pediu o cupom na janela da loja (28/12)
  const { juntarPromoClube } = await import("./clube"); // quem entrou no clube sem aceitar promoções fica fora delas (28/12)
  return juntarPromoClube(env, await juntarContatosJanela(env, await clientesDasCompras(env)));
}
async function clientesDasCompras(env: Env) {
  const [cs, ps, its] = await Promise.all([
    env.DB.prepare("SELECT id, telefone, nome, email, cpf, cpf_outro, criado_em, primeira_compra_em FROM clientes WHERE apagado_em IS NULL AND NOT (EXISTS (SELECT 1 FROM pedidos p WHERE p.cliente_id=clientes.id AND p.teste=1) AND NOT EXISTS (SELECT 1 FROM pedidos p WHERE p.cliente_id=clientes.id AND p.teste=0))").all<Raw>(),
    env.DB.prepare("SELECT id, cliente_id, situacao, total, entrega, endereco, criado_em, ref_site FROM pedidos WHERE teste=0 ORDER BY criado_em").all<Raw>(),
    env.DB.prepare("SELECT i.pedido_id, i.produto_id, i.sku, i.nome, i.variacao, i.quantidade, i.unitario FROM pedido_itens i").all<Raw>(),
  ]);
  const itensDe: Record<string, Raw[]> = {};
  for (const i of its.results) (itensDe[i.pedido_id] ??= []).push(i);
  const pedidosDe: Record<number, Raw[]> = {};
  for (const p of ps.results) (pedidosDe[p.cliente_id] ??= []).push(p);
  const doSite = cs.results.map((c) => {
      const todos = pedidosDe[c.id] ?? [];
      const validos = todos.filter((p) => !CANCELADOS.includes(p.situacao));
      const ultEnd = [...todos].reverse().find((p) => p.endereco)?.endereco;
      return {
        id: c.id, nome: c.nome, telefone: c.telefone, email: c.email, criado_em: c.criado_em, cpf: c.cpf ?? null, cpfOutro: c.cpf_outro ?? null,
        endereco: ultEnd ? JSON.parse(ultEnd) : null,
        site: todos.length > 0, // todo pedido desta tabela nasce na loja; o de pagamento online não tem ref_site
        pedidos: validos.map((p) => ({ id: p.id, em: p.criado_em, total: p.total, itens: (itensDe[p.id] ?? []).map((i) => ({ sku: i.sku, nome: i.nome + (i.variacao ? " · " + i.variacao : ""), q: i.quantidade, v: i.unitario })) })),
      };
    });
  // Olist (22/12): clientes e compras lidos com o token entram juntos; a mesma pessoa (celular ou e-mail) vira uma ficha só
  const { clientesDoOlist } = await import("./olist-v2-clientes");
  const doOlist = env.OLIST_TOKEN ? await clientesDoOlist(env) : [];
  if (!doOlist.length) return { agora: agora(), fonte: "Pedidos", itens: doSite };
  const chaveFone = (t: unknown) => { const d = String(t ?? "").replace(/\D/g, ""); return d.length >= 8 ? d.slice(-8) : ""; };
  const porFone = new Map<string, Raw>(), porEmail = new Map<string, Raw>(), porDoc = new Map<string, Raw>();
  // o mesmo celular em dois cadastros: vale o que tem mais compras
  for (const o of [...doOlist].sort((a, b) => b.pedidos.length - a.pedidos.length)) {
    const d = String(o.olist?.doc ?? "").replace(/\D/g, ""); if (d && !porDoc.has(d)) porDoc.set(d, o);
    const f = chaveFone(o.telefone); if (f && !porFone.has(f)) porFone.set(f, o);
    const e = String(o.email ?? "").toLowerCase(); if (e && !porEmail.has(e)) porEmail.set(e, o);
  }
  const usados = new Set<Raw>();
  const itens = doSite.map((s) => {
    const o = (s.cpf ? porDoc.get(s.cpf) : undefined) ?? porFone.get(chaveFone(s.telefone)) ?? (s.email ? porEmail.get(String(s.email).toLowerCase()) : undefined);
    if (!o || usados.has(o)) return s;
    usados.add(o);
    // pedido do site que já foi lançado no Olist (mesmo cliente, até 3 dias, valor parecido) conta uma vez só
    const dia = (iso: string) => Date.parse(iso) / 86400000;
    const repetido = (sp: Raw) => o.pedidos.some((op: Raw) => op.em && Math.abs(dia(op.em) - dia(sp.em)) <= 3 && Math.abs(op.total - sp.total) <= Math.max(500, sp.total * 0.05));
    const pedidos = [...o.pedidos, ...s.pedidos.filter((sp: Raw) => !repetido(sp))].sort((a, b) => String(a.em).localeCompare(String(b.em)));
    return { ...o, cpf: s.cpf, cpfOutro: s.cpfOutro, id: s.id, telefone: s.telefone || o.telefone, email: s.email || o.email, idOlist: o.id, endereco: s.endereco ?? o.endereco, site: s.site, pedidos, criado_em: [s.criado_em, o.criado_em].filter(Boolean).sort()[0] };
  });
  for (const o of doOlist) if (!usados.has(o)) itens.push(o);
  return { agora: agora(), fonte: "Olist", itens };
}

// preferências do painel: só estas chaves, até 200 KB cada
const CHAVES = ["clListas", "clExtra", "rcTaxa", "fnContas", "pedNotas", "prodExtra", "kits", "nfNotas", "nfMapa", "recompra", "pedConf", "pedBip", "pedBipCfg"];
export async function lerEstado(env: Env) {
  const rows = (await env.DB.prepare("SELECT chave, valor FROM painel_estado").all<{ chave: string; valor: string }>()).results;
  return Object.fromEntries(rows.map((r) => [r.chave, JSON.parse(r.valor)]));
}
/** Muda só os itens informados de uma anotação do painel ({ item: valor }, null apaga). O resto fica como está,
 *  então pedido antigo que o painel não carregou, ou outro aparelho aberto, não perde nada (24/12). */
const POR_ITEM = ["clExtra", "pedNotas", "prodExtra", "kits", "nfNotas", "nfMapa", "recompra", "pedConf", "pedBip"];
export async function mudarEstado(env: Env, chave: string, itens: unknown, por: string) {
  if (!POR_ITEM.includes(chave)) throw new ErroUsuario("Ajuste desconhecido.", 404);
  if (!itens || typeof itens !== "object" || Array.isArray(itens)) throw new ErroUsuario("Dados inválidos.");
  const pares = Object.entries(itens as Raw);
  if (!pares.length) return { ok: true };
  if (pares.length > 500 || pares.some(([k]) => !k || k.length > 80 || /["\\]/.test(k))) throw new ErroUsuario("Dados inválidos.");
  await env.DB.prepare("INSERT OR IGNORE INTO painel_estado (chave, valor, atualizado_em, por) VALUES (?,'{}',?,?)").bind(chave, agora(), por).run();
  const atual = await env.DB.prepare("SELECT length(valor) AS n FROM painel_estado WHERE chave=?").bind(chave).first<{ n: number }>();
  if ((atual?.n ?? 0) + JSON.stringify(itens).length > 900_000) throw new ErroUsuario("Dados grandes demais.", 413);
  await env.DB.batch(pares.map(([k, v]) => v == null
    ? env.DB.prepare("UPDATE painel_estado SET valor=json_remove(valor, ?), atualizado_em=?, por=? WHERE chave=?").bind(`$."${k}"`, agora(), por, chave)
    : env.DB.prepare("UPDATE painel_estado SET valor=json_set(valor, ?, json(?)), atualizado_em=?, por=? WHERE chave=?").bind(`$."${k}"`, JSON.stringify(v), agora(), por, chave)));
  return { ok: true };
}
export async function gravarEstado(env: Env, chave: string, valor: unknown, por: string) {
  if (!CHAVES.includes(chave)) throw new ErroUsuario("Ajuste desconhecido.", 404);
  const txt = JSON.stringify(valor ?? null);
  if (txt.length > 200_000) throw new ErroUsuario("Dados grandes demais.", 413);
  await env.DB.prepare("INSERT INTO painel_estado (chave, valor, atualizado_em, por) VALUES (?,?,?,?) ON CONFLICT(chave) DO UPDATE SET valor=excluded.valor, atualizado_em=excluded.atualizado_em, por=excluded.por").bind(chave, txt, agora(), por).run();
  return { ok: true };
}
