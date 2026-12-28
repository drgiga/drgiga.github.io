// Pagamentos online que a loja já devolveu (28/12). Depois de "Devolvi o dinheiro" ou "Cobrar de novo", um aviso ou uma conferência
// atrasada daquele MESMO pagamento não pode marcar o pedido como pago outra vez, nem derrubar um pagamento novo.
import type { Env, Raw } from "./tipos";

/** Como cada pagamento é guardado em pedidos.asaas_pagamento_id: InfinitePay e Mercado Pago com prefixo, Asaas só o número. */
const REF = "CASE WHEN asaas_pagamento_id LIKE 'ip:%' OR asaas_pagamento_id LIKE 'mp:%' THEN asaas_pagamento_id ELSE 'asaas:' || asaas_pagamento_id END";
const DO_ASAAS = "asaas_pagamento_id IS NOT NULL AND asaas_pagamento_id NOT LIKE 'ip:%' AND asaas_pagamento_id NOT LIKE 'mp:%'";
/** Pago por empresa, e não por recebimento lançado na loja. */
const SEM_RECEBIMENTO = "COALESCE((SELECT SUM(valor) FROM recebimentos r WHERE r.pedido_id=pedidos.id AND r.desfeito_em IS NULL),0) < total";

/** Gravações que aposentam o pagamento atual do pedido. Vão ANTES das que mudam a situação, no mesmo lote, com a situação esperada.
 *  A referência sai do pedido: assim um pagamento novo pode entrar sem parecer cobrança em dobro. */
export function aposentarPagamento(env: Env, id: string, situacaoAgora: "pago" | "estornado", por: string, t: string) {
  return [
    env.DB.prepare(`INSERT OR IGNORE INTO pagamentos_devolvidos (ref, pedido_id, por, em) SELECT ${REF}, id, ?, ? FROM pedidos WHERE id=? AND pagamento_status=? AND asaas_pagamento_id IS NOT NULL`).bind(por, t, id, situacaoAgora),
    // o Asaas avisa "pago" pela página de cobrança, sem o número do pagamento: a página inteira fica aposentada. Página aberta que
    // ninguém pagou (o cliente pagou na loja) não entra, porque ainda pode receber
    env.DB.prepare(`INSERT OR IGNORE INTO pagamentos_devolvidos (ref, pedido_id, por, em) SELECT 'asaas-link:' || asaas_checkout_id, id, ?, ? FROM pedidos WHERE id=? AND pagamento_status=? AND asaas_checkout_id IS NOT NULL
      AND (${DO_ASAAS} OR (asaas_pagamento_id IS NULL AND pagamento_status='pago' AND ${SEM_RECEBIMENTO}))`).bind(por, t, id, situacaoAgora),
    env.DB.prepare("UPDATE pedidos SET asaas_pagamento_id=NULL WHERE id=? AND pagamento_status=? AND asaas_pagamento_id IS NOT NULL").bind(id, situacaoAgora),
  ];
}

export async function jaDevolvido(env: Env, ...refs: (string | null | undefined)[]) {
  const l = refs.filter((r): r is string => !!r);
  if (!l.length) return false;
  return !!(await env.DB.prepare(`SELECT 1 AS x FROM pagamentos_devolvidos WHERE ref IN (${l.map(() => "?").join(",")}) LIMIT 1`).bind(...l).first<Raw>());
}
