// Pedido do site -> Olist, sem perder e sem repetir (23/12). DESLIGADO: só anda com OLIST_ESCRITA = "ligado".
// Como garante:
//  1. fila no banco com uma linha por pedido (nada depende de uma tela aberta ou de o Olist responder na hora);
//  2. antes de CADA envio, pergunta ao Olist se o número de ligação já existe lá. Se existe, só anota; não manda de novo;
//  3. sem resposta clara (queda, 5xx) = "incerto": espera e pergunta de novo, duas vezes, antes de reenviar;
//  4. depois de enviar, abre o pedido no Olist e confere total e itens. Diferença vira "divergente" e avisa;
//  5. enquanto o Olist não mostra a baixa, a loja desconta os itens por conta própria (seguradosPorItem).
import { olist, OlistIncerto } from "./olist";
import { parOlistV2 } from "./olist-v2";
import { Est } from "./estado-sync";
import { agora } from "./util";
import type { Env, Raw } from "./tipos";

const daqui = (seg: number) => new Date(Date.now() + seg * 1000).toISOString();
const ESPERA_INCERTO = 60, VEZES_INCERTO = 2, MAX_TENTATIVAS = 12, TRAVA = 120;
/** Problema que repetir não resolve (cliente em dúvida, produto sem par): para e pede decisão. */
export class PrecisaDecidir extends Error {}

export const enviosLigados = (env: Env) => env.OLIST_ESCRITA === "ligado";

export async function enfileirarPedido(env: Env, pedidoId: string) {
  const t = agora();
  const r = await env.DB.prepare("INSERT OR IGNORE INTO olist_envios (pedido_id, ref, estado, proxima_em, criado_em) SELECT id, id, 'fila', ?, ? FROM pedidos WHERE id=? AND teste=0 AND situacao NOT IN ('cancelado','expirado','aguardando_pagamento')").bind(t, t, pedidoId).run();
  return r.meta.changes > 0;
}

/** Procura no Olist pelo número de ligação. Confere o número em cada resultado: se o Olist ignorar o filtro, não engana. */
async function acharNoOlist(env: Env, ref: string): Promise<Raw | null> {
  const r = await olist(env, "GET", `/pedidos?numeroPedidoEcommerce=${encodeURIComponent(ref)}&limit=100`);
  return ((r?.itens ?? []) as Raw[]).find((p) => String(p?.ecommerce?.numeroPedidoEcommerce ?? "") === ref && Number(p.situacao) !== 2) ?? null;
}

const so = (v: unknown) => String(v ?? "").replace(/\D/g, "");
/** Cadastro do cliente no Olist: CPF, depois celular, depois e-mail. Nunca só pelo nome. Mais de um = Fernando decide. */
export async function contatoNoOlist(env: Env, c: Raw): Promise<number | null> {
  const todos = (await env.DB.prepare("SELECT olist_id, cpf_cnpj, celular, fone, email FROM olist_contatos WHERE COALESCE(situacao,'') NOT LIKE 'E%'").all<Raw>()).results;
  const doc = so(c.cpf), f8 = so(c.telefone).slice(-8), mail = String(c.email ?? "").trim().toLowerCase();
  const regras: ((x: Raw) => boolean)[] = [
    ...(doc.length >= 11 ? [(x: Raw) => so(x.cpf_cnpj) === doc] : []),
    ...(f8.length === 8 ? [(x: Raw) => so(x.celular).slice(-8) === f8 || so(x.fone).slice(-8) === f8] : []),
    ...(mail ? [(x: Raw) => String(x.email ?? "").trim().toLowerCase() === mail] : []),
  ];
  for (const regra of regras) {
    const l = todos.filter(regra);
    if (l.length === 1) return Number(l[0].olist_id);
    if (l.length > 1) throw new PrecisaDecidir(`${l.length} cadastros no Olist com o mesmo contato deste cliente. Escolha qual usar.`);
  }
  return null;
}

/** Monta o pedido no formato da API v3. Confere a conta antes de mandar: o total tem que bater com o que o cliente viu. */
export async function montarPedidoOlist(env: Env, pedidoId: string, ref: string): Promise<Raw> {
  const p = await env.DB.prepare("SELECT p.*, COALESCE(p.nome_pedido, c.nome) AS nome, c.telefone, c.email FROM pedidos p LEFT JOIN clientes c ON c.id=p.cliente_id WHERE p.id=?").bind(pedidoId).first<Raw>();
  if (!p) throw new PrecisaDecidir("Pedido não encontrado.");
  const cfg: Raw = JSON.parse((await Est.get(env, "olist3:envioConfig")) ?? "{}"); // { vendedor, deposito, formas: { pix, cartao, dinheiro } } = ids do Olist
  if (!cfg.vendedor) throw new PrecisaDecidir("Falta configurar o vendedor dos pedidos do site.");
  const its = (await env.DB.prepare("SELECT produto_id, variacao, sku, nome, quantidade, unitario FROM pedido_itens WHERE pedido_id=? ORDER BY linha").bind(pedidoId).all<Raw>()).results;
  const itens: Raw[] = [];
  for (const i of its) {
    const o = await parOlistV2(env, i.produto_id, i.variacao ?? null);
    if (!o) throw new PrecisaDecidir(`"${i.nome}${i.variacao ? " - " + i.variacao : ""}" não tem par no Olist.`);
    itens.push({ produto: { id: Number(o.olist_id), tipo: "P" }, quantidade: i.quantidade, valorUnitario: i.unitario / 100 });
  }
  const soma = its.reduce((s, i) => s + i.quantidade * i.unitario, 0), desc = (p.desconto ?? 0) + (p.desconto_pix ?? 0) + (p.credito_clube ?? 0);
  if (soma - desc + p.frete !== p.total) throw new PrecisaDecidir(`A conta não fecha: itens ${soma}, descontos ${desc}, frete ${p.frete}, total ${p.total} (centavos).`);
  const idContato = await contatoNoOlist(env, p);
  if (!idContato) throw new PrecisaDecidir("Cliente ainda sem cadastro no Olist.");
  const e: Raw = p.endereco ? JSON.parse(p.endereco) : {};
  const forma = cfg.formas?.[p.pagamento_forma];
  return {
    idContato, data: new Date(Date.parse(p.criado_em) - 3 * 3_600_000).toISOString().slice(0, 10), situacao: 0,
    vendedor: { id: Number(cfg.vendedor) }, ...(cfg.deposito ? { deposito: { id: Number(cfg.deposito) } } : {}),
    ecommerce: { numeroPedidoEcommerce: ref }, itens, valorDesconto: desc / 100, valorFrete: p.frete / 100,
    ...(forma ? { pagamento: { formaRecebimento: { id: Number(forma) } } } : {}),
    ...(p.entrega === "entrega" ? { enderecoEntrega: { endereco: e.street ?? "", enderecoNro: e.number ?? "", complemento: e.complement ?? "", bairro: e.neighborhood ?? "", municipio: e.city ?? "", uf: e.state ?? "", cep: so(e.cep), nomeDestinatario: p.nome ?? "", fone: p.telefone ?? "" } } : {}),
    observacoes: [`Pedido do site ${ref}`, p.ref_site ? `${p.direto ? "Nº no site" : "WhatsApp nº"} ${p.ref_site}` : "", p.observacao ?? ""].filter(Boolean).join(" | ").slice(0, 500),
  };
}

const marcar = (env: Env, id: string, campos: Raw) => {
  const k = Object.keys(campos);
  return env.DB.prepare(`UPDATE olist_envios SET ${k.map((x) => `${x}=?`).join(", ")} WHERE pedido_id=?`).bind(...k.map((x) => campos[x]), id).run();
};

/** Leva um pedido um passo adiante. Pega a vez no banco: duas execuções ao mesmo tempo não mandam o mesmo pedido. */
export async function andarEnvio(env: Env, e: Raw): Promise<string> {
  // "enviando" vencido = o servidor caiu no meio de um envio: é incerto, não é "não enviado"
  const vez = await env.DB.prepare("UPDATE olist_envios SET proxima_em=?, estado=CASE WHEN estado IN ('fila','incerto','enviando') THEN 'enviando' ELSE estado END WHERE pedido_id=? AND estado=? AND proxima_em=?").bind(daqui(TRAVA), e.pedido_id, e.estado, e.proxima_em).run();
  if (!vez.meta.changes) return "ocupado";
  const talvezJaFoi = e.estado === "incerto" || e.estado === "enviando";
  try {
    if (e.estado === "enviado") return await conferirEnvio(env, e);
    const ja = await acharNoOlist(env, e.ref);
    if (ja) { await marcar(env, e.pedido_id, { estado: "enviado", olist_id: Number(ja.id), olist_numero: String(ja.numeroPedido ?? ""), enviado_em: agora(), proxima_em: agora(), erro: null }); return "enviado"; }
    if (talvezJaFoi && Number(e.procuras) < VEZES_INCERTO) {
      await marcar(env, e.pedido_id, { estado: "incerto", procuras: Number(e.procuras) + 1, proxima_em: daqui(ESPERA_INCERTO), erro: "Sem resposta do Olist: conferindo se o pedido chegou." });
      return "incerto";
    }
    const corpo = await montarPedidoOlist(env, e.pedido_id, e.ref);
    const r = await olist(env, "POST", "/pedidos", corpo);
    if (!r?.id) throw new OlistIncerto("O Olist respondeu sem o número do pedido.");
    await marcar(env, e.pedido_id, { estado: "enviado", olist_id: Number(r.id), olist_numero: String(r.numeroPedido ?? ""), enviado_em: agora(), proxima_em: agora(), erro: null });
    return "enviado";
  } catch (err: any) {
    const msg = String(err?.message ?? err).slice(0, 300), n = Number(e.tentativas) + 1;
    if (err instanceof PrecisaDecidir) { await marcar(env, e.pedido_id, { estado: "parado", erro: msg }); return "parado"; }
    if (e.estado === "enviado") { await marcar(env, e.pedido_id, { proxima_em: daqui(60), erro: msg }); return "enviado"; }
    if (n >= MAX_TENTATIVAS) { await marcar(env, e.pedido_id, { estado: "parado", tentativas: n, erro: "Muitas tentativas sem sucesso. " + msg }); return "parado"; }
    if (err instanceof OlistIncerto) { await marcar(env, e.pedido_id, { estado: "incerto", tentativas: n, procuras: 0, proxima_em: daqui(ESPERA_INCERTO), erro: msg }); return "incerto"; }
    // recusa clara ou consulta que falhou: nada foi gravado agora; se antes era incerto, continua incerto
    await marcar(env, e.pedido_id, { estado: talvezJaFoi ? "incerto" : "fila", tentativas: n, proxima_em: daqui(Math.min(1800, 30 * 2 ** n)), erro: msg });
    return talvezJaFoi ? "incerto" : "fila";
  }
}

async function conferirEnvio(env: Env, e: Raw) {
  const [o, p, n] = await Promise.all([
    olist(env, "GET", `/pedidos/${e.olist_id}`),
    env.DB.prepare("SELECT total FROM pedidos WHERE id=?").bind(e.pedido_id).first<Raw>(),
    env.DB.prepare("SELECT SUM(quantidade) q FROM pedido_itens WHERE pedido_id=?").bind(e.pedido_id).first<Raw>(),
  ]);
  const total = Math.round(Number(o?.valorTotalPedido ?? o?.valor ?? NaN) * 100), q = ((o?.itens ?? []) as Raw[]).reduce((s, i) => s + Number(i.quantidade ?? 0), 0);
  const certo = total === p?.total && q === n?.q;
  await marcar(env, e.pedido_id, { estado: certo ? "conferido" : "divergente", conferido_em: agora(), erro: certo ? null : `No Olist: total ${total}, ${q} un. No site: total ${p?.total}, ${n?.q} un.` });
  return certo ? "conferido" : "divergente";
}

/** Roda logo depois do pedido (na hora) e a cada minuto (o que ficou para trás). */
export async function enviarPedidosOlist(env: Env, max = 5) {
  if (!enviosLigados(env)) return { andou: 0 };
  let andou = 0;
  for (let k = 0; k < max * 2; k++) { // *2: enviar e conferir contam como passos do mesmo pedido
    const e = await env.DB.prepare("SELECT * FROM olist_envios WHERE estado IN ('fila','enviando','incerto','enviado') AND proxima_em<=? ORDER BY proxima_em, criado_em LIMIT 1").bind(agora()).first<Raw>();
    if (!e) break;
    await andarEnvio(env, e); andou++;
  }
  return { andou };
}

/** Pedido "parado" ou "divergente": a loja decide. "tentar" volta para a fila; "ja_lancado" = foi lançado à mão no Olist. */
export async function resolverEnvio(env: Env, pedidoId: string, acao: "tentar" | "ja_lancado") {
  const t = agora();
  const r = acao === "tentar"
    ? await env.DB.prepare("UPDATE olist_envios SET estado='fila', tentativas=0, procuras=0, proxima_em=?, erro=NULL WHERE pedido_id=? AND estado='parado'").bind(t, pedidoId).run()
    : await env.DB.prepare("UPDATE olist_envios SET estado='conferido', enviado_em=COALESCE(enviado_em, ?1), conferido_em=?1, erro=NULL WHERE pedido_id=?2 AND estado IN ('parado','divergente')").bind(t, pedidoId).run();
  return r.meta.changes > 0;
}

/** O que a loja desconta por conta própria: itens de pedidos que o estoque lido do Olist ainda não mostra.
 *  Some sozinho quando uma leitura completa começou depois do envio (o número do Olist já vem com a baixa). */
export async function seguradosPorItem(env: Env) {
  const varrido = (await Est.get(env, "olist3:varrido")) ?? "";
  const r = (await env.DB.prepare(`SELECT i.produto_id, i.variacao, SUM(i.quantidade) q FROM olist_envios e JOIN pedidos p ON p.id=e.pedido_id JOIN pedido_itens i ON i.pedido_id=e.pedido_id
    WHERE p.situacao NOT IN ('cancelado','expirado') AND (e.enviado_em IS NULL OR e.enviado_em>=?) GROUP BY i.produto_id, i.variacao`).bind(varrido).all<Raw>()).results;
  return new Map(r.map((x) => [`${x.produto_id}|${x.variacao ?? ""}`, Number(x.q)]));
}
