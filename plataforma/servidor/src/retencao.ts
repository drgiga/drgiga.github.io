import type { Env } from "./tipos";

/**
 * Prazo de guarda dos registros de avisos automáticos (LGPD, auditoria 21/12, aprovado pelo Fernando).
 * - Olist: o registro guarda parte do corpo do aviso (pode ter dado de cliente) → 30 dias.
 * - Asaas: guarda só o id do evento e o resultado (sem dado pessoal); o id impede processar o mesmo pagamento 2x → 1 ano.
 */
export const RETENCAO_DIAS: Record<string, number> = { olist: 30, asaas: 365 };

export async function limparRegistrosAntigos(env: Env, agora = Date.now()) {
  const res = await env.DB.batch(
    Object.entries(RETENCAO_DIAS).map(([origem, dias]) =>
      env.DB.prepare("DELETE FROM eventos_externos WHERE origem=? AND recebido_em < ?").bind(origem, new Date(agora - dias * 86400_000).toISOString()),
    ),
  );
  // só serve para não avisar duas vezes, e o aviso olha só os últimos dias
  await env.DB.prepare("DELETE FROM avisos_pedidos WHERE em < ?").bind(new Date(agora - 30 * 86400_000).toISOString()).run();
  // resumo do Claude que ninguém confirmou (tem nome e celular de cliente); vale só 24 h
  await env.DB.prepare("DELETE FROM assistente_propostas WHERE estado='pronta' AND criado_em < ?").bind(new Date(agora - 7 * 86400_000).toISOString()).run();
  // já terminado há 30 dias: sai o dado do cliente (cadastro antigo, resumo), ficam número, estado e data
  await env.DB.prepare("UPDATE assistente_propostas SET antes=NULL, corpo='{}', resumo=json_object('acao', json_extract(resumo,'$.acao'), 'limpo', 1), resultado=NULL, erro=NULL, ref=CASE WHEN tipo='contato' THEN NULL ELSE ref END WHERE estado<>'pronta' AND COALESCE(terminado_em, iniciado_em, criado_em) < ? AND corpo<>'{}'").bind(new Date(agora - 30 * 86400_000).toISOString()).run();
  // celular do cadastro novo criado no Olist: só serve até a procura de lá mostrar o cadastro
  await env.DB.prepare("DELETE FROM olist_contatos_novos WHERE em < ?").bind(new Date(agora - 30 * 86400_000).toISOString()).run().catch(() => {}); // a tabela pode ainda não existir
  return Object.fromEntries(Object.keys(RETENCAO_DIAS).map((o, i) => [o, res[i].meta.changes ?? 0]));
}
