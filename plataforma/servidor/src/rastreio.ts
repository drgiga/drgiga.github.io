// Rastreio de transportadora/Correios (Fernando, 20/12): a página "Acompanhe seu pedido" mostra as mesmas
// etapas estilo iFood para toda forma de entrega. Aqui ficam:
// - a leitura dos textos de rastreio (Correios, SuperFrete, Melhor Envio usam frases parecidas) em tipos fixos;
// - o registro dos eventos (sem repetir) e o avanço automático da situação: Postado → Em trânsito → Entregue.
// A consulta automática ao provedor (SuperFrete/Melhor Envio) entra quando o Fernando ligar a conta;
// até lá a loja lança o evento à mão no painel (mesmo caminho, origem "loja").
import type { Env, Raw } from "./tipos";
import { ErroUsuario, agora, auditar } from "./util";
import { mudarSituacao } from "./pedidos";

export type TipoRastreio = "postado" | "transito" | "saiu" | "entregue" | "problema" | "info";
const TIPOS: TipoRastreio[] = ["postado", "transito", "saiu", "entregue", "problema", "info"];

/** Converte a frase do rastreio num tipo. A ordem importa: "não entregue" antes de "entregue". */
export function classificar(descricao: string): TipoRastreio {
  const t = descricao.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();
  if (/nao (foi )?entregue|ausente|endereco (incorreto|insuficiente|nao localizado)|recusad|devolvid|devolucao|extraviad|roubad|aguardando retirada|nao procurado|tentativa de entrega/.test(t)) return "problema";
  if (/saiu para entrega|em rota de entrega|saiu para a entrega/.test(t)) return "saiu";
  if (/(objeto )?entregue|entrega realizada|entregue ao destinatario/.test(t)) return "entregue";
  if (/postado|coletad|objeto recebido pel[oa]s? correios|despachad/.test(t)) return "postado";
  if (/transito|encaminhad|transferencia|recebido na unidade|chegou (na|a) unidade|em transporte|centro de distribuicao|unidade de tratamento/.test(t)) return "transito";
  return "info";
}

/** Link de rastreio padrão: Correios pelo formato do código (AA123456789BR); senão o link salvo da transportadora. */
export function linkRastreio(codigo: string | null, url: string | null) {
  if (url && /^https:\/\//.test(url)) return url;
  if (codigo && /^[A-Z]{2}\d{9}[A-Z]{2}$/.test(codigo.trim().toUpperCase())) return "https://rastreamento.correios.com.br/app/index.php";
  return null;
}

/** Empresa e link de rastreio (a loja informa ao marcar "Postado", ou depois). */
export async function salvarInfoRastreio(env: Env, id: string, b: Raw, por: string) {
  const empresa = String(b?.empresa ?? "").trim().slice(0, 40) || null;
  const url = String(b?.url ?? "").trim() || null;
  if (url && !/^https:\/\/\S+$/.test(url)) throw new ErroUsuario("O link de rastreio precisa começar com https://", 400, "url");
  const r = await env.DB.prepare("UPDATE pedidos SET rastreio_empresa=?, rastreio_url=?, atualizado_em=? WHERE id=?").bind(empresa, url, agora(), id).run();
  if (!r.meta.changes) throw new ErroUsuario("Pedido não encontrado.", 404);
  await auditar(env, por, "pedido", id, "rastreio_info", null, { empresa, url });
  return { ok: true, empresa, url };
}

type Evento = { em?: string; descricao?: string; local?: string; tipo?: string };
/**
 * Grava eventos de rastreio (ignora repetidos) e avança a situação do pedido:
 * - "transito" ou "saiu" com o pedido Postado → Em trânsito;
 * - "entregue" → Entregue.
 * "problema" não muda a situação: a página do cliente mostra o aviso e a loja decide.
 */
export async function registrarRastreio(env: Env, id: string, eventos: Evento[], origem: "auto" | "loja", por: string) {
  const p = await env.DB.prepare("SELECT id, situacao, entrega, rastreio FROM pedidos WHERE id=?").bind(id).first<Raw>();
  if (!p) throw new ErroUsuario("Pedido não encontrado.", 404);
  if (p.entrega !== "entrega") throw new ErroUsuario("Rastreio é só para pedido com entrega.", 409);
  if (!["postado", "em_transito", "entregue"].includes(p.situacao)) throw new ErroUsuario("Marque o pedido como Postado (com o código de rastreio) antes de lançar o rastreio.", 409);
  if (!Array.isArray(eventos) || !eventos.length) throw new ErroUsuario("Nenhum evento de rastreio.");
  if (eventos.length > 100) throw new ErroUsuario("Eventos demais de uma vez.");
  const t = agora();
  const st: D1PreparedStatement[] = [];
  const tipos: TipoRastreio[] = [];
  for (const e of eventos) {
    const descricao = String(e?.descricao ?? "").trim().slice(0, 200);
    if (!descricao) throw new ErroUsuario("Escreva o que aconteceu no rastreio.", 400, "descricao");
    const em = e?.em && !Number.isNaN(Date.parse(e.em)) ? new Date(e.em).toISOString() : t;
    const tipo = (TIPOS as string[]).includes(String(e?.tipo)) ? e.tipo as TipoRastreio : classificar(descricao);
    const local = String(e?.local ?? "").trim().slice(0, 80) || null;
    tipos.push(tipo);
    st.push(env.DB.prepare("INSERT OR IGNORE INTO rastreio_eventos (pedido_id, tipo, descricao, local, em, origem, chave, criado_em) VALUES (?,?,?,?,?,?,?,?)")
      .bind(id, tipo, descricao, local, em, origem, `${id}|${em}|${descricao.toLowerCase()}`, t));
  }
  const res = await env.DB.batch(st);
  const novos = res.reduce((n, r) => n + (r.meta.changes || 0), 0);
  let situacao = p.situacao;
  const nota = origem === "auto" ? "Atualizado pelo rastreio" : "Lançado pela loja";
  if (situacao === "postado" && tipos.some((x) => x === "transito" || x === "saiu")) { await mudarSituacao(env, id, "em_transito", por, { sistema: true, nota }); situacao = "em_transito"; }
  if (situacao !== "entregue" && tipos.includes("entregue")) { await mudarSituacao(env, id, "entregue", por, { sistema: true, nota }); situacao = "entregue"; }
  if (origem === "loja") await auditar(env, por, "pedido", id, "rastreio_evento", null, { eventos: eventos.length });
  return { ok: true, novos, situacao };
}

/** Eventos para a página do cliente (mais novo primeiro). */
export async function eventosRastreio(env: Env, id: string) {
  return (await env.DB.prepare("SELECT tipo, descricao, local, em FROM rastreio_eventos WHERE pedido_id=? ORDER BY em DESC, id DESC LIMIT 30").bind(id).all<Raw>()).results as { tipo: TipoRastreio; descricao: string; local: string | null; em: string }[];
}
