// Voltar uma etapa e duplicar pedido cancelado (Fernando, 30/12). O cliente não é avisado e a venda do Olist não muda.
import { itensDoPedido, proximoNumero, horasReservaWhatsapp, SITUACOES } from "./pedidos";
import { ErroUsuario, agora, auditar } from "./util";
import type { Env, Raw } from "./tipos";

const PARA_SEPARANDO = ["pronto_retirada", "saiu_entrega"];
const MUDOU = "Este pedido acabou de ser alterado por outra pessoa ou pelo sistema. Atualize a tela e confira.";

/** `de` = a etapa que a pessoa via na tela: dois toques, ou dois aparelhos, não voltam duas etapas. */
export async function voltarEtapa(env: Env, id: string, de: unknown, por: string) {
  const p = await env.DB.prepare("SELECT situacao, pagamento_status, controla_estoque FROM pedidos WHERE id=?").bind(id).first<Raw>();
  if (!p) throw new ErroUsuario("Pedido não encontrado.", 404);
  if (p.situacao !== de) throw new ErroUsuario(MUDOU, 409);
  const t = agora();
  let para = "separando";
  if (de === "separando") { // volta para onde estava antes de separar: "pago" (pago no site) ou "novo"
    const u = await env.DB.prepare("SELECT de FROM pedido_eventos WHERE pedido_id=? AND para='separando' AND de IN ('novo','pago') ORDER BY id DESC LIMIT 1").bind(id).first<{ de: string }>();
    para = u?.de ?? "novo";
  } else if (!PARA_SEPARANDO.includes(String(de))) throw new ErroUsuario(`Um pedido "${SITUACOES[p.situacao]?.nome ?? p.situacao}" não volta etapa por aqui.`, 409);

  const st: D1PreparedStatement[] = [];
  const estoque = de === "separando" && p.controla_estoque !== 0;
  // separar tirou do estoque: volta e fica guardado para este pedido no mesmo comando, sem um instante à venda. Só age na situação lida
  if (estoque) for (const i of await itensDoPedido(env, id)) st.push(i.variacao
    ? env.DB.prepare("UPDATE variacoes SET estoque=estoque+?1, reservado=reservado+?1 WHERE produto_id=?2 AND rotulo=?3 AND EXISTS (SELECT 1 FROM pedidos WHERE id=?4 AND situacao=?5)").bind(i.quantidade, i.produto_id, i.variacao, id, de)
    : env.DB.prepare("UPDATE produtos SET estoque=estoque+?1, reservado=reservado+?1 WHERE id=?2 AND EXISTS (SELECT 1 FROM pedidos WHERE id=?3 AND situacao=?4)").bind(i.quantidade, i.produto_id, id, de));
  // já pago (na loja ou à mão): a reserva não vence, para o produto não voltar à venda
  const expira = estoque && para === "novo" && p.pagamento_status !== "pago" ? new Date(Date.now() + (await horasReservaWhatsapp(env)) * 3600_000).toISOString() : null;
  const pos = st.length;
  st.push(env.DB.prepare("UPDATE pedidos SET situacao=?, reserva_ativa=CASE WHEN ?=1 THEN 1 ELSE reserva_ativa END, reserva_expira_em=?, atualizado_em=? WHERE id=? AND situacao=?").bind(para, estoque ? 1 : 0, expira, t, id, de),
    env.DB.prepare("INSERT INTO pedido_eventos (pedido_id, de, para, nota, por, em) SELECT ?,?,?,'Voltou uma etapa',?,? WHERE changes()=1").bind(id, de, para, por, t));
  // o entregador ainda não saiu: o cliente não vê mais o mapa, e o link dele continua valendo
  if (de === "saiu_entrega") st.push(env.DB.prepare("UPDATE entregas SET saiu_em=NULL, pos_lat=NULL, pos_lng=NULL, pos_em=NULL, atualizado_em=? WHERE pedido_id=? AND EXISTS (SELECT 1 FROM pedidos WHERE id=? AND situacao='separando')").bind(t, id, id));
  const r = await env.DB.batch(st);
  if (!r[pos].meta.changes) throw new ErroUsuario(MUDOU, 409);
  await auditar(env, por, "pedido", id, "situacao", { situacao: de }, { situacao: para, voltou: true });
  return { ok: true, de, para };
}

/** Separação conferida (Fernando, 02/01): fica no histórico quem conferiu e quanto foi bipado, pelo SKU ou à mão. Repetir o aviso não duplica a linha. */
export async function anotarConferencia(env: Env, id: string, b: Raw, por: string) {
  const n = (v: unknown) => Math.min(9999, Math.max(0, Math.trunc(Number(v)) || 0));
  const bip = n(b?.bip), sku = n(b?.sku), mao = (Array.isArray(b?.mao) ? b.mao : []).slice(0, 30).map((x: unknown) => String(x).slice(0, 90)).filter(Boolean);
  if (!bip && !sku && !mao.length) throw new ErroUsuario("Nada foi conferido ainda.");
  const nota = ("Produtos conferidos: " + [bip && `${bip} ${bip === 1 ? "bipado" : "bipados"}`, sku && `${sku} pelo SKU`, mao.length && `à mão ${mao.join(", ")}`].filter(Boolean).join("; ")).slice(0, 500), t = agora();
  const r = await env.DB.prepare(`INSERT INTO pedido_eventos (pedido_id, de, para, nota, por, em) SELECT id, situacao, situacao, ?1, ?2, ?3 FROM pedidos WHERE id=?4 AND situacao='separando'
    AND COALESCE((SELECT nota FROM pedido_eventos WHERE pedido_id=?4 ORDER BY id DESC LIMIT 1),'')<>?1`).bind(nota, por, t, id).run();
  return { ok: true, anotado: !!r.meta.changes };
}

/** Pedido novo, sem pagamento, com o mesmo cliente, produtos, preços e entrega do cancelado. Um pedido só tem uma cópia aberta por vez. */
export async function duplicarPedido(env: Env, id: string, por: string) {
  const p = await env.DB.prepare("SELECT * FROM pedidos WHERE id=?").bind(id).first<Raw>();
  if (!p) throw new ErroUsuario("Pedido não encontrado.", 404);
  if (!["cancelado", "expirado"].includes(p.situacao)) throw new ErroUsuario("Só dá para duplicar pedido cancelado.", 409);
  // enquanto a venda antiga está ativa no Olist, o pedido novo (mesmo celular e valor) seria confundido com ela
  if (await env.DB.prepare("SELECT 1 FROM olist_cancelamentos WHERE pedido_id=? AND estado<>'feito'").bind(id).first()) throw new ErroUsuario("A venda deste pedido ainda está sendo cancelada no Olist. Duplique quando terminar.", 409);
  const chave = `copia:${id}`;
  const aberta = async () => { const c = await env.DB.prepare("SELECT p.id, p.numero FROM pedido_chaves k JOIN pedidos p ON p.id=k.pedido_id WHERE k.chave=? AND p.situacao NOT IN ('cancelado','expirado')").bind(chave).first<Raw>(); return c && { ok: true, id: c.id, numero: c.numero, repetido: true }; };
  const ja = await aberta(); if (ja) return ja;
  const itens = (await env.DB.prepare("SELECT * FROM pedido_itens WHERE pedido_id=? ORDER BY linha").bind(id).all<Raw>()).results;
  if (!itens.length) throw new ErroUsuario("Este pedido não tem produtos para copiar.", 409);
  const guarda = p.controla_estoque !== 0, t = agora(), expira = guarda ? new Date(Date.now() + (await horasReservaWhatsapp(env)) * 3600_000).toISOString() : null;
  const credito = Number(p.credito_clube ?? 0); // o crédito do clube já voltou para o cliente no cancelamento: não desconta de novo
  const nota = `Cópia do pedido nº ${p.numero}` + (credito > 0 ? ", sem o crédito do clube" : "");
  for (let tentativa = 1; ; tentativa++) {
    const num = await proximoNumero(env), novo = `DG${num}`;
    try {
      await env.DB.batch([
        env.DB.prepare(`INSERT INTO pedidos (id, numero, cliente_id, situacao, pagamento_forma, parcelas, entrega, endereco, subtotal, desconto, cupom, cupom_digitado, base_cupom, desconto_pix, frete, total, observacao,
          reserva_expira_em, reserva_ativa, controla_estoque, teste, nome_pedido, troco_para, frete_a_confirmar, criado_em, atualizado_em)
          SELECT ?, ?, cliente_id, 'novo', pagamento_forma, parcelas, entrega, endereco, subtotal, desconto, cupom, cupom_digitado, base_cupom, desconto_pix, frete, total+COALESCE(credito_clube,0), observacao,
          ?, ?, controla_estoque, teste, nome_pedido, troco_para, frete_a_confirmar, ?, ? FROM pedidos WHERE id=?`).bind(novo, num, expira, guarda ? 1 : 0, t, t, id),
        env.DB.prepare("DELETE FROM pedido_chaves WHERE chave=? AND pedido_id IN (SELECT id FROM pedidos WHERE situacao IN ('cancelado','expirado'))").bind(chave),
        env.DB.prepare("INSERT INTO pedido_chaves (chave, pedido_id, criado_em) VALUES (?,?,?)").bind(chave, novo, t),
        ...itens.map((i) => env.DB.prepare("INSERT INTO pedido_itens (pedido_id, linha, produto_id, variacao, sku, nome, quantidade, unitario) VALUES (?,?,?,?,?,?,?,?)").bind(novo, i.linha, i.produto_id, i.variacao, i.sku, i.nome, i.quantidade, i.unitario)),
        ...(guarda ? itens.map((i) => i.variacao
          ? env.DB.prepare("UPDATE variacoes SET reservado=reservado+? WHERE produto_id=? AND rotulo=?").bind(i.quantidade, i.produto_id, i.variacao)
          : env.DB.prepare("UPDATE produtos SET reservado=reservado+? WHERE id=?").bind(i.quantidade, i.produto_id)) : []),
        env.DB.prepare("INSERT INTO pedido_eventos (pedido_id, de, para, nota, por, em) VALUES (?,NULL,'novo',?,?,?)").bind(novo, nota, por, t),
        env.DB.prepare("INSERT INTO pedido_eventos (pedido_id, de, para, nota, por, em) VALUES (?,?,?,?,?,?)").bind(id, p.situacao, p.situacao, `Duplicado: virou o pedido nº ${num}`, por, t),
      ]);
    } catch (e: any) {
      const m = String(e?.message ?? e);
      if (/UNIQUE constraint failed: pedido_chaves/.test(m)) { const r = await aberta(); if (r) return r; } // dois toques ao mesmo tempo
      if (/UNIQUE constraint failed: pedidos\.(numero|id)/.test(m) && tentativa < 5) continue;
      if (/CHECK constraint/.test(m)) throw new ErroUsuario("Não há estoque livre para todos os produtos deste pedido. Confira o estoque.", 409);
      throw e;
    }
    await auditar(env, por, "pedido", novo, "duplicar", { origem: id }, { numero: num });
    return { ok: true, id: novo, numero: num };
  }
}

/** Quem fez o quê e quando: as mudanças do pedido e os pagamentos registrados à mão, do mais novo para o mais antigo. */
export async function historicoDoPedido(env: Env, id: string) {
  const nome = (c: string) => `(SELECT nome FROM admins WHERE email=${c})`;
  const [ev, rec] = await Promise.all([
    env.DB.prepare(`SELECT e.de, e.para, e.nota, e.em, ${nome("e.por")} AS quem, CASE WHEN instr(e.por,'@')>0 THEN '' ELSE e.por END AS origem FROM pedido_eventos e WHERE e.pedido_id=? ORDER BY e.id`).bind(id).all<Raw>(),
    env.DB.prepare(`SELECT r.valor, r.forma, r.criado_em, r.desfeito_em, ${nome("r.por")} AS quem, ${nome("r.desfeito_por")} AS quem_desfez FROM recebimentos r WHERE r.pedido_id=? ORDER BY r.id`).bind(id).all<Raw>(),
  ]);
  const L: Raw[] = [...ev.results, ...rec.results.flatMap((r) => [{ rec: r.valor, forma: r.forma, em: r.criado_em, quem: r.quem }, ...(r.desfeito_em ? [{ rec: r.valor, forma: r.forma, desfeito: true, em: r.desfeito_em, quem: r.quem_desfez }] : [])])];
  return { itens: L.map((x, i) => ({ x, i })).sort((a, b) => String(b.x.em).localeCompare(String(a.x.em)) || b.i - a.i).map((y) => y.x) };
}
