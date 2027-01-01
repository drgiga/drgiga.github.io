// Clube Dr. Giga (23/12): pontos que viram crédito. Regras aprovadas pelo Fernando; todas ajustáveis no painel.
// - 1 ponto por R$ 1 pago em produtos (sem frete). A cada `meta` pontos, `valor` centavos de crédito.
// - Compra com cupom não ganha pontos nem usa crédito. Crédito não soma com o "leve mais". Soma com o Pix (crédito antes).
// - O ponto libera `carencia` dias depois da entrega/retirada. Validade: `validade` dias, renovada a cada compra.
// - O CPF sozinho não coloca ninguém no clube, e digitar um CPF ou celular nunca mostra saldo (só o link pessoal mostra).
// - Nada aqui pode impedir uma venda: se o clube falhar, o pedido segue e a loja recebe um aviso.
import type { Env, Raw } from "./tipos";
import { ErroUsuario, agora, auditar, soDigitos, tokenAleatorio } from "./util";
import { cpfValido } from "./cpf";

export interface Regras {
  modo: "desligado" | "teste" | "ligado";
  nome: string; // como o clube aparece para o cliente
  meta: number; valor: number; validade: number; maxPct: number; carencia: number;
  extras: { entrada: number; aniversario: number; indicacao: number; indicacaoMin: number; indicacaoMes: number; teto: number };
  dobro: { skus: string[]; dias: number[] }; // dias: 0 = domingo
  banner: { ativo: boolean; titulo: string; numeros: boolean }; // convite na página inicial, para quem ainda não participa; numeros = mostra "200 pontos, R$ 6"
  carrinho: boolean; // linha "Ganhe até R$ X de volta" antes de finalizar a compra
  politica: string; // endereço da política de privacidade: sem ele o clube não abre ao público
  previa?: string; // segredo do link que mostra o clube em teste como um cliente novo veria
}
export const PADRAO: Regras = {
  modo: "desligado", nome: "Clube de pontos", meta: 200, valor: 600, validade: 90, maxPct: 20, carencia: 7,
  extras: { entrada: 100, aniversario: 100, indicacao: 200, indicacaoMin: 10_000, indicacaoMes: 3, teto: 20_000 },
  dobro: { skus: [], dias: [] }, banner: { ativo: true, titulo: "Suas compras viram crédito", numeros: false }, carrinho: true, politica: "",
};
const DIA = 864e5;
const FINAIS = "('entregue','retirado')", CANCELADOS = "('cancelado','expirado')";
const mais = (iso: string, dias: number) => new Date(Date.parse(iso) + dias * DIA).toISOString();
const recife = (iso: string) => new Date(Date.parse(iso) - 3 * 3600_000).toISOString(); // sem horário de verão
/** Celular com DDD, sem o 55. */
export const foneClube = (v: unknown) => { const d = soDigitos(v); return d.length >= 12 && d.startsWith("55") ? d.slice(2) : d; };

export async function lerRegras(env: Env): Promise<Regras> {
  try {
    const r = await env.DB.prepare("SELECT valor FROM clube_regras WHERE id=1").first<{ valor: string }>();
    if (!r) return PADRAO;
    const v = JSON.parse(r.valor);
    return { ...PADRAO, ...v, extras: { ...PADRAO.extras, ...v.extras }, dobro: { ...PADRAO.dobro, ...v.dobro }, banner: { ...PADRAO.banner, ...v.banner } };
  } catch { return PADRAO; } // sem a migração, o clube não existe
}
export function validarRegras(b: Raw): Regras {
  const n = (v: unknown, min: number, max: number, nome: string) => { const x = Number(v); if (!Number.isInteger(x) || x < min || x > max) throw new ErroUsuario(`${nome}: use um número inteiro de ${min} a ${max}.`); return x; };
  if (!["desligado", "teste", "ligado"].includes(b?.modo)) throw new ErroUsuario("Situação do clube inválida.");
  const e = b.extras ?? {}, d = b.dobro ?? {};
  const nome = String(b.nome ?? "").trim();
  if (nome.length < 3 || nome.length > 40) throw new ErroUsuario("Nome do clube: de 3 a 40 letras.");
  const titulo = String(b.banner?.titulo ?? PADRAO.banner.titulo).trim(), politica = String(b.politica ?? "").trim();
  if (titulo.length < 3 || titulo.length > 50) throw new ErroUsuario("Frase do banner: de 3 a 50 letras.");
  if (politica && !/^https:\/\/[^\s"'<>]{4,300}$/.test(politica)) throw new ErroUsuario("Endereço da política de privacidade: comece com https://.");
  const r: Regras = {
    banner: { ativo: b.banner?.ativo !== false, titulo, numeros: b.banner?.numeros === true }, carrinho: b.carrinho !== false, politica,
    modo: b.modo, nome, meta: n(b.meta, 10, 10_000, "Meta de pontos"), valor: n(b.valor, 100, 100_000, "Valor do crédito (centavos)"),
    validade: n(b.validade, 7, 730, "Validade em dias"), maxPct: n(b.maxPct, 1, 100, "Limite de uso por pedido (%)"), carencia: n(b.carencia, 0, 60, "Dias para liberar"),
    extras: { entrada: n(e.entrada, 0, 5000, "Pontos de entrada"), aniversario: n(e.aniversario, 0, 5000, "Pontos de aniversário"), indicacao: n(e.indicacao, 0, 5000, "Pontos por indicação"),
      indicacaoMin: n(e.indicacaoMin, 0, 1_000_000, "Compra mínima do amigo (centavos)"), indicacaoMes: n(e.indicacaoMes, 0, 50, "Amigos por mês"), teto: n(e.teto, 0, 10_000_000, "Teto dos extras no mês (centavos)") },
    dobro: { skus: [...new Set((Array.isArray(d.skus) ? d.skus : []).map((x: unknown) => String(x).trim().slice(0, 40)).filter(Boolean))].slice(0, 600) as string[], dias: [...new Set((Array.isArray(d.dias) ? d.dias : []).map(Number))].filter((x) => Number.isInteger(x) && (x as number) >= 0 && (x as number) <= 6).sort() as number[] },
  };
  // trava de margem: mais de 10% de volta quase sempre é erro de digitação
  if (r.valor / r.meta > 10) throw new ErroUsuario(`Essas regras devolvem ${((r.valor / r.meta)).toLocaleString("pt-BR", { maximumFractionDigits: 1 })}% ao cliente. O máximo aceito é 10%.`);
  return r;
}

export const valorPontos = (r: Regras, pontos: number) => Math.round((pontos * r.valor) / r.meta);
/** Quanto dá para usar neste pedido: metas inteiras, até o limite sobre os produtos. */
export function creditoPara(r: Regras, saldo: number, produtos: number) {
  const n = Math.max(0, Math.min(Math.floor(saldo / r.meta), Math.floor((produtos * r.maxPct) / 100 / r.valor)));
  return { pontos: n * r.meta, centavos: n * r.valor };
}
/** Pontos a mais: o dia inteiro em dobro, ou só a parte dos produtos escolhidos. */
export function pontosEmDobro(r: Regras, pontos: number, itens: { skus: (string | null | undefined)[]; total: number }[], quando: string) {
  if (pontos <= 0) return 0;
  if (r.dobro.dias.includes(new Date(recife(quando)).getUTCDay())) return pontos;
  const tudo = itens.reduce((a, i) => a + i.total, 0), parte = itens.reduce((a, i) => a + (i.skus.some((s) => !!s && r.dobro.skus.includes(s)) ? i.total : 0), 0);
  return tudo > 0 ? Math.floor((pontos * parte) / tudo) : 0;
}

const SALDO = "(SELECT COALESCE(SUM(l.pontos),0) FROM clube_lancamentos l WHERE l.membro_id=?1 AND l.libera_em<=?2)";
export const saldoDe = async (env: Env, id: number, t = agora()) => (await env.DB.prepare(`SELECT ${SALDO} AS n`).bind(id, t).first<{ n: number }>())!.n;
const lancar = (env: Env, m: number, tipo: string, pontos: number, ref: string, em: string, libera: string, nota: string | null = null, por = "sistema") =>
  env.DB.prepare("INSERT OR IGNORE INTO clube_lancamentos (membro_id, tipo, pontos, ref, nota, em, libera_em, por) VALUES (?,?,?,?,?,?,?,?)").bind(m, tipo, pontos, ref, nota, em, libera, por);

/** Ainda cabe extra no teto do mês? O que já foi prometido é pago mesmo depois do teto. */
export async function extrasDoMes(env: Env, r: Regras, t = agora()) {
  const ini = new Date(Date.UTC(+recife(t).slice(0, 4), +recife(t).slice(5, 7) - 1, 1, 3)).toISOString();
  const x = await env.DB.prepare(`SELECT COALESCE(SUM(l.pontos),0) + COALESCE((SELECT SUM(c.dobro) FROM clube_pedidos c JOIN clube_membros q ON q.id=c.membro_id WHERE c.resolvido=0 AND q.teste=0 AND c.em>=?1),0) AS n FROM clube_lancamentos l
    JOIN clube_membros m ON m.id=l.membro_id WHERE m.teste=0 AND l.tipo IN ('entrada','aniversario','indicacao','dobro') AND l.em>=?1`).bind(ini).first<{ n: number }>();
  const gasto = valorPontos(r, x?.n ?? 0);
  return { gasto, teto: r.extras.teto, aberto: gasto < r.extras.teto };
}

const CODIGO = "ABCDEFGHJKMNPQRSTUVWXYZ23456789";
const codigoNovo = () => [...crypto.getRandomValues(new Uint8Array(7))].map((b) => CODIGO[b % CODIGO.length]).join("");
async function criarMembro(env: Env, a: { nome: string; telefone: string; cpf: string; teste?: boolean; ativo?: boolean; entrada: boolean; origem?: string; cpfOk?: boolean }) {
  const t = agora();
  return env.DB.prepare("INSERT INTO clube_membros (nome, telefone, cpf, token, codigo, estado, teste, entrada_extra, aceite_em, criado_em, origem, cpf_ok) VALUES (?,?,?,?,?,?,?,?,?,?,?,?) RETURNING *")
    .bind(a.nome.slice(0, 80), a.telefone, a.cpf, tokenAleatorio(), codigoNovo(), a.ativo ? "ativo" : "pendente", a.teste ? 1 : 0, a.entrada ? 1 : 0, t, t, a.origem ?? "pedido", a.cpfOk ? 1 : 0).first<Raw>();
}
/** Cadastro da página do clube que ninguém confirmou (sem pedido, sem pontos, sem a loja) não prende o celular nem o CPF de
 *  outra pessoa: sai da frente de um cadastro novo. Devolve os que continuam valendo. */
async function abrirVaga(env: Env, fone: string, cpf: string, teste: boolean) {
  const ja = (await env.DB.prepare(`SELECT m.*, (m.origem='site' AND m.estado='pendente' AND m.teste=?3 AND NOT EXISTS (SELECT 1 FROM clube_pedidos c WHERE c.membro_id=m.id)
    AND NOT EXISTS (SELECT 1 FROM clube_lancamentos l WHERE l.membro_id=m.id)) AS solto FROM clube_membros m WHERE m.telefone=?1 OR m.cpf=?2`).bind(fone, cpf, teste ? 1 : 0).all<Raw>()).results;
  const mesmo = (x: Raw) => x.telefone === fone && x.cpf === cpf, sair = ja.filter((x) => x.solto && !mesmo(x));
  if (ja.some((x) => !x.solto)) return ja; // há um cadastro de verdade no caminho: nada muda
  if (sair.length) await env.DB.batch(sair.map((x) => env.DB.prepare("DELETE FROM clube_membros WHERE id=?").bind(x.id)));
  return ja.filter(mesmo);
}
const ehPrevia = (r: Regras, v: unknown) => r.modo === "teste" && !!r.previa && v === r.previa;
const porToken = async (env: Env, token: unknown) => { const t = String(token ?? ""); return /^[\w-]{40,50}$/.test(t) ? env.DB.prepare("SELECT * FROM clube_membros WHERE token=? AND estado IN ('ativo','pendente')").bind(t).first<Raw>() : null; };
const participa = (r: Regras, m: Raw | null | undefined) => !!m && (r.modo === "ligado" || (r.modo === "teste" && !!m.teste));

// ---------- pedido do site ----------
export interface PedidoClube { id: string; telefone: string; nome: string; cpf?: unknown; subtotal: number; desconto: number; pix: number; cupom: string | null; leveMais: boolean; itens: { skus: (string | null | undefined)[]; total: number }[]; teste?: boolean }
/**
 * Liga o pedido ao clube depois que ele já está gravado. Entrar, usar crédito e indicação vêm em `b` (o que o site mandou).
 * Os valores do pedido são os que o cliente viu; se o crédito não puder ser confirmado, fica um aviso para a loja.
 */
/** Pagamento online cobra o total na hora: aqui o crédito precisa estar certo antes, senão o cliente confere de novo. */
export async function conferirCredito(env: Env, b: Raw | null | undefined, telefone: string, c: { produtos: number; comCupom: boolean; leveMais: boolean }) {
  const pediu = Number(b?.credito) || 0;
  if (!pediu) return;
  const r = await lerRegras(env), m = await porToken(env, b!.token);
  const ok = participa(r, m) && m!.estado === "ativo" && m!.telefone === foneClube(telefone) && !c.comCupom && !c.leveMais && Number.isInteger(pediu) && pediu > 0 && pediu % r.valor === 0
    && pediu <= creditoPara(r, await saldoDe(env, m!.id), c.produtos).centavos;
  if (!ok) throw new ErroUsuario("Seu crédito do clube mudou. Desmarque o crédito ou atualize a página e confira o total.", 409, "clube");
}
export async function clubeNoPedido(env: Env, b: Raw | null | undefined, p: PedidoClube) {
  try {
    const r = await lerRegras(env);
    if (r.modo === "desligado") return b?.credito > 0 ? { aviso: await avisar(env, p.id, null, "O clube está desligado: o crédito mostrado ao cliente não vale.", agora()) } : null;
    const t = agora(), fone = foneClube(p.telefone), cpf = cpfValido(p.cpf);
    const avisos: string[] = [];
    let m = await porToken(env, b?.token);
    if (m && m.telefone !== fone) { avisos.push("O link do clube é de outro celular: confira quem está comprando."); m = null; }
    m ??= await env.DB.prepare("SELECT * FROM clube_membros WHERE telefone=? AND estado IN ('ativo','pendente')").bind(fone).first<Raw>();
    if (m && cpf && m.cpf !== cpf) avisos.push("O CPF do pedido é diferente do CPF do cadastro no clube: confira antes de confirmar.");
    const previa = ehPrevia(r, b?.previa);
    if (!m && b?.entrar === true && cpf && (r.modo === "ligado" || previa)) {
      const ja = { results: await abrirVaga(env, fone, cpf, previa) };
      if (ja.results.some((x) => x.estado === "bloqueado")) avisos.push("Este cliente está bloqueado no clube.");
      else if (ja.results.length === 1 && ja.results[0].telefone === fone && ja.results[0].cpf === cpf) // tinha saído e voltou: recomeça do zero, sem o ponto de entrada de novo
        m = await env.DB.prepare("UPDATE clube_membros SET estado='pendente', aceite_em=?, entrada_extra=0 WHERE id=? RETURNING *").bind(t, ja.results[0].id).first<Raw>();
      else if (ja.results.length) avisos.push("O CPF ou o celular já está no clube com outro cadastro: confira antes de confirmar.");
      else m = (await criarMembro(env, { nome: p.nome, telefone: fone, cpf, teste: previa, entrada: r.extras.entrada > 0 && (await extrasDoMes(env, r)).aberto })) ?? null;
    }
    if (m && !participa(r, m)) m = null;

    let usou = 0, credito = 0;
    const pediu = Math.max(0, Math.floor(Number(b?.credito) || 0));
    if (pediu > 0) {
      const pontos = Math.round((pediu * r.meta) / r.valor);
      const pode = m && m.estado === "ativo" && !p.cupom && !p.leveMais && pediu % r.valor === 0 && pediu <= creditoPara(r, Infinity, p.subtotal - p.desconto).centavos;
      // o saldo é conferido dentro da própria gravação: dois pedidos ao mesmo tempo não gastam o mesmo ponto
      const g = pode ? await env.DB.prepare(`INSERT OR IGNORE INTO clube_lancamentos (membro_id, tipo, pontos, ref, em, libera_em, por) SELECT ?1,'uso',-?3,?4,?2,?2,'cliente' WHERE ${SALDO}>=?3`).bind(m!.id, t, pontos, p.id).run() : null;
      if (g?.meta.changes) { usou = pontos; credito = pediu; }
      else avisos.push(`O cliente viu ${(pediu / 100).toLocaleString("pt-BR", { style: "currency", currency: "BRL" })} de crédito do clube, mas ele não foi confirmado. Confira o total antes de cobrar.`);
    }
    let amigo: Raw | null = null;
    if (/^[A-Z0-9]{7}$/.test(String(b?.amigo ?? "")) && r.extras.indicacao > 0 && (await extrasDoMes(env, r)).aberto) {
      amigo = await env.DB.prepare("SELECT * FROM clube_membros WHERE codigo=? AND estado='ativo'").bind(b!.amigo).first<Raw>();
      if (amigo && (amigo.telefone === fone || (cpf && amigo.cpf === cpf) || !participa(r, amigo))) amigo = null;
    }
    if (!m && !amigo && !avisos.length) return null;
    const pontos = m && !p.cupom ? Math.floor(Math.max(0, p.subtotal - p.desconto - pediu - p.pix) / 100) : 0;
    const dobro = pontos > 0 && (await extrasDoMes(env, r)).aberto ? pontosEmDobro(r, pontos, p.itens, t) : 0;
    await env.DB.prepare("INSERT OR IGNORE INTO clube_pedidos (pedido_id, membro_id, indicado_por, usou, credito, dobro, aviso, em) VALUES (?,?,?,?,?,?,?,?)")
      .bind(p.id, m?.id ?? null, amigo?.id ?? null, usou, credito, dobro, avisos.join(" ") || null, t).run();
    if (m?.teste) await env.DB.prepare("UPDATE pedidos SET teste=1 WHERE id=?").bind(p.id).run();
    return { membro: m?.id ?? null, usou, credito, aviso: avisos.join(" ") || null };
  } catch (e: any) {
    console.log("clube no pedido", p.id, String(e?.message ?? e).slice(0, 120));
    return null;
  }
}
/**
 * Compra refeita (26/12): o pedido em dinheiro que a tela não confirmou segura o crédito que o cliente quer usar no pedido novo.
 * Solta o crédito na hora, sem cancelar o antigo. Se ele for cancelado depois, a apuração não devolve de novo (mesma referência).
 */
export type CreditoSolto = { pedido: string; membro: number; pontos: number };
export async function soltarCredito(env: Env, pedido: string): Promise<CreditoSolto | null> {
  const c = await env.DB.prepare("SELECT membro_id, usou FROM clube_pedidos WHERE pedido_id=? AND usou>0 AND resolvido=0").bind(pedido).first<Raw>();
  if (!c?.membro_id) return null;
  const t = agora();
  await lancar(env, c.membro_id, "estorno", c.usou, pedido, t, t, "Compra refeita em outro pedido: crédito devolvido").run();
  return { pedido, membro: c.membro_id, pontos: c.usou };
}
/** O pedido novo não foi adiante: o antigo, que continua valendo, pega o crédito de volta. Se outro pedido usou nesse meio tempo, a loja é avisada. */
export async function prenderCredito(env: Env, s: CreditoSolto) {
  const g = await env.DB.prepare(`DELETE FROM clube_lancamentos WHERE membro_id=?1 AND tipo='estorno' AND ref=?3 AND ${SALDO}>=?4 AND EXISTS (SELECT 1 FROM pedidos WHERE id=?3 AND situacao NOT IN ${CANCELADOS})`)
    .bind(s.membro, agora(), s.pedido, s.pontos).run();
  if (!g.meta.changes) await env.DB.prepare(`UPDATE clube_pedidos SET usou=0, credito=0, aviso=TRIM(COALESCE(aviso,'')||' O crédito do clube deste pedido já foi usado em outro. Confira o total antes de cobrar.')
    WHERE pedido_id=?1 AND usou>0 AND EXISTS (SELECT 1 FROM pedidos WHERE id=?1 AND situacao NOT IN ${CANCELADOS})`).bind(s.pedido).run();
}
async function avisar(env: Env, id: string, membro: number | null, aviso: string, t: string) {
  await env.DB.prepare("INSERT OR IGNORE INTO clube_pedidos (pedido_id, membro_id, aviso, em) VALUES (?,?,?,?)").bind(id, membro, aviso, t).run();
  return aviso;
}

// ---------- apuração (a cada 5 minutos) ----------
export async function apurarClube(env: Env, t = agora(), completo = true) {
  const r = await lerRegras(env);
  if (r.modo === "desligado") return { pulou: true };
  if (!(await env.DB.prepare("SELECT 1 FROM clube_membros LIMIT 1").first())) return { pulou: true };
  const lib = (m: Raw, em: string) => (m.teste ? em : mais(em, r.carencia)); // no teste libera na hora, para dar para conferir
  const abertos = (await env.DB.prepare(`SELECT c.*, p.situacao, p.pagamento_status, p.subtotal, p.desconto, p.credito_clube, p.desconto_pix, p.cupom, p.cupom_digitado, p.criado_em, p.cliente_id, k.telefone AS fone, k.cpf AS doc,
      m.estado, m.teste AS mteste, m.entrada_extra, m.aceite_em, (SELECT MAX(e.em) FROM pedido_eventos e WHERE e.pedido_id=c.pedido_id AND e.para IN ${FINAIS}) AS fim
    FROM clube_pedidos c JOIN pedidos p ON p.id=c.pedido_id LEFT JOIN clientes k ON k.id=p.cliente_id LEFT JOIN clube_membros m ON m.id=c.membro_id
    WHERE c.resolvido=0 ORDER BY c.em LIMIT 200`).all<Raw>()).results;
  for (const p of abertos) {
    const morto = ["cancelado", "expirado"].includes(p.situacao) || ["estornado", "cancelado"].includes(p.pagamento_status);
    const st: D1PreparedStatement[] = [];
    if (morto) {
      if (p.usou > 0) st.push(lancar(env, p.membro_id, "estorno", p.usou, p.pedido_id, t, t, "Pedido cancelado: crédito devolvido"));
      st.push(env.DB.prepare("UPDATE clube_pedidos SET resolvido=1 WHERE pedido_id=?").bind(p.pedido_id));
      await env.DB.batch(st); continue;
    }
    // a loja falou com o cliente e confirmou o pedido: o cadastro no clube passa a valer
    if (p.membro_id && p.estado === "pendente" && !["novo", "aguardando_pagamento"].includes(p.situacao)) st.push(env.DB.prepare("UPDATE clube_membros SET estado='ativo' WHERE id=? AND estado='pendente'").bind(p.membro_id));
    if (["entregue", "retirado"].includes(p.situacao)) {
      const fim = p.fim ?? t, produtos = Math.max(0, p.subtotal - p.desconto - p.credito_clube - p.desconto_pix);
      if (p.membro_id && !p.cupom && !p.cupom_digitado && ["ativo", "pendente"].includes(p.estado)) {
        const l = lib({ teste: p.mteste }, fim), pts = Math.floor(produtos / 100);
        if (pts > 0) st.push(lancar(env, p.membro_id, "compra", pts, p.pedido_id, fim, l));
        if (p.dobro > 0) st.push(lancar(env, p.membro_id, "dobro", p.dobro, p.pedido_id, fim, l, "Pontos em dobro"));
      }
      if (p.membro_id && p.entrada_extra) st.push(lancar(env, p.membro_id, "entrada", r.extras.entrada, "entrada", fim, lib({ teste: p.mteste }, fim), "Boas-vindas ao clube"));
      if (p.indicado_por) { const l = await indicacao(env, r, p, fim); if (l) st.push(l); }
      st.push(env.DB.prepare("UPDATE clube_pedidos SET resolvido=1 WHERE pedido_id=?").bind(p.pedido_id));
    }
    if (st.length) await env.DB.batch(st);
  }
  if (!completo) return { pedidos: abertos.length }; // o resto lê o extrato inteiro: de hora em hora basta
  await lojaFisica(env, r, t);
  // pedido que foi estornado ou cancelado depois de contar: tira os pontos dele e devolve o crédito usado
  const voltou = (await env.DB.prepare(`SELECT l.membro_id, l.ref, SUM(l.pontos) AS n, MAX(l.libera_em) AS lib FROM clube_lancamentos l JOIN pedidos p ON p.id=l.ref
    WHERE l.tipo IN ('compra','dobro') AND (p.situacao IN ${CANCELADOS} OR p.pagamento_status IN ('estornado','cancelado'))
      AND NOT EXISTS (SELECT 1 FROM clube_lancamentos x WHERE x.membro_id=l.membro_id AND x.tipo='estorno' AND x.ref=l.ref||':pontos') GROUP BY l.membro_id, l.ref`).all<Raw>()).results;
  for (const v of voltou) await env.DB.batch([
    lancar(env, v.membro_id, "estorno", -v.n, v.ref + ":pontos", t, v.lib > t ? v.lib : t, "Compra devolvida: pontos retirados"),
    env.DB.prepare("INSERT OR IGNORE INTO clube_lancamentos (membro_id, tipo, pontos, ref, nota, em, libera_em, por) SELECT membro_id,'estorno',-pontos,ref,'Compra devolvida: crédito devolvido',?1,?1,'sistema' FROM clube_lancamentos WHERE membro_id=?2 AND tipo='uso' AND ref=?3").bind(t, v.membro_id, v.ref)]);
  await aniversarios(env, r, t);
  await expirar(env, r, t);
  return { pedidos: abertos.length };
}

async function indicacao(env: Env, r: Regras, p: Raw, fim: string) {
  const amigo = await env.DB.prepare("SELECT * FROM clube_membros WHERE id=? AND estado='ativo'").bind(p.indicado_por).first<Raw>();
  if (!amigo || p.subtotal - p.desconto - p.credito_clube - p.desconto_pix < r.extras.indicacaoMin) return null;
  // cupom de parceiro já paga comissão: não paga duas vezes pela mesma venda. Parceiro cadastrado também não ganha por indicar.
  const cod = p.cupom_digitado ?? p.cupom, f8 = (x: unknown) => soDigitos(x).slice(-8), fone = f8(p.fone);
  if (cod && (await env.DB.prepare("SELECT 1 FROM parceiros WHERE cupom=?").bind(cod).first())) return null;
  if ((await env.DB.prepare("SELECT telefone FROM parceiros WHERE telefone IS NOT NULL").all<Raw>()).results.some((x) => f8(x.telefone).length === 8 && f8(x.telefone) === f8(amigo.telefone))) return null;
  // primeira compra do amigo mesmo: nem no site, nem na loja física
  const doc = p.doc ?? "-", antes = await env.DB.prepare(`SELECT 1 FROM pedidos o JOIN clientes k ON k.id=o.cliente_id WHERE (k.id=?1 OR k.cpf=?2) AND o.id<>?3 AND o.criado_em<?4 AND o.teste=0 AND o.situacao NOT IN ${CANCELADOS} LIMIT 1`).bind(p.cliente_id, doc, p.pedido_id, p.criado_em).first();
  const noOlist = antes ? null : await env.DB.prepare(`SELECT 1 FROM olist_pedidos WHERE data<?1 AND COALESCE(situacao,'') NOT LIKE 'Cancel%' AND (cliente_doc=?2 OR substr(cliente_fone,-8)=?3) LIMIT 1`).bind(recife(p.criado_em).slice(0, 10), doc, fone).first();
  if (antes || noOlist) return null;
  const mes = recife(fim).slice(0, 7), n = await env.DB.prepare("SELECT COUNT(*) AS n FROM clube_lancamentos WHERE membro_id=? AND tipo='indicacao' AND substr(datetime(em,'-3 hours'),1,7)=?").bind(amigo.id, mes).first<{ n: number }>();
  if ((n?.n ?? 0) >= r.extras.indicacaoMes) return null;
  return lancar(env, amigo.id, "indicacao", r.extras.indicacao, "amigo:" + fone, fim, amigo.teste ? fim : mais(fim, r.carencia), "Amigo indicado");
}

// O CPF sozinho não prova quem é: sem a loja ter conferido, a venda do balcão só conta se o celular do cadastro no Olist for o mesmo.
// Sem isso, quem soubesse o CPF de outra pessoa ficaria com os pontos dela e veria quando ela compra.
const MESMO_FONE = "(length(COALESCE(o.cliente_fone,''))>=8 AND substr(o.cliente_fone,-8)=substr(m.telefone,-8))";
/** Vendas do balcão (PDV do Olist) com o CPF de quem participa. Só leitura do que o painel já guardou do Olist. */
async function lojaFisica(env: Env, r: Regras, t: string) {
  let vs: Raw[] = [];
  try {
    vs = (await env.DB.prepare(`SELECT o.olist_id, o.data, o.valor, o.itens, m.id, m.teste, m.entrada_extra FROM clube_membros m JOIN olist_pedidos o ON o.cliente_doc=m.cpf JOIN olist_pedido_origem g ON g.olist_id=o.olist_id
      WHERE g.origem=1 AND ((m.estado='ativo' AND m.cpf_ok=1) OR (m.estado IN ('ativo','pendente') AND ${MESMO_FONE})) ${r.modo === "teste" ? "AND m.teste=1" : ""} AND o.data>=substr(datetime(m.aceite_em,'-3 hours'),1,10) AND o.valor>=100
        AND COALESCE(o.situacao,'') NOT LIKE 'Cancel%' AND COALESCE(o.situacao,'') NOT LIKE 'Em aberto%' AND COALESCE(o.situacao,'') NOT LIKE 'Dados incompletos%'
        AND NOT EXISTS (SELECT 1 FROM clube_lancamentos l WHERE l.membro_id=m.id AND l.tipo='compra' AND l.ref='pdv:'||o.olist_id)
        AND NOT EXISTS (SELECT 1 FROM clube_pedidos c JOIN pedidos p ON p.id=c.pedido_id WHERE c.membro_id=m.id AND p.situacao NOT IN ${CANCELADOS} AND ABS(p.total-o.valor)<=MAX(500,p.total*0.05) AND ABS(julianday(o.data)-julianday(substr(p.criado_em,1,10)))<=3)
      LIMIT 100`).all<Raw>()).results;
  } catch { return; } // sem as tabelas do Olist: o clube vale só para o site
  for (const v of vs) {
    const em = v.data + "T15:00:00.000Z", l = v.teste ? t : mais(em, r.carencia), pts = Math.floor(v.valor / 100);
    const itens = (v.itens ? JSON.parse(v.itens) : []).map((i: Raw) => ({ skus: [i.sku, String(i.sku ?? "").replace(/-\d+$/, "")], total: (i.v ?? 0) * (i.q ?? 1) }));
    const dobro = (await extrasDoMes(env, r, t)).aberto ? pontosEmDobro(r, pts, itens, em) : 0;
    await env.DB.batch([env.DB.prepare("UPDATE clube_membros SET estado='ativo' WHERE id=? AND estado='pendente'").bind(v.id), lancar(env, v.id, "compra", pts, "pdv:" + v.olist_id, em, l, "Compra na loja"),
      ...(dobro ? [lancar(env, v.id, "dobro", dobro, "pdv:" + v.olist_id, em, l, "Pontos em dobro")] : []),
      ...(v.entrada_extra ? [lancar(env, v.id, "entrada", r.extras.entrada, "entrada", em, l, "Boas-vindas ao clube")] : [])]);
  }
  // venda do balcão cancelada depois de contar
  await env.DB.prepare(`INSERT OR IGNORE INTO clube_lancamentos (membro_id, tipo, pontos, ref, nota, em, libera_em, por)
    SELECT l.membro_id,'estorno',-SUM(l.pontos),l.ref||':pontos','Compra devolvida: pontos retirados',?1,MAX(?1,MAX(l.libera_em)),'sistema' FROM clube_lancamentos l JOIN olist_pedidos o ON l.ref='pdv:'||o.olist_id
    WHERE l.tipo IN ('compra','dobro') AND o.situacao LIKE 'Cancel%' GROUP BY l.membro_id, l.ref`).bind(t).run();
}

async function aniversarios(env: Env, r: Regras, t: string) {
  const hoje = recife(t).slice(0, 10), md = hoje.slice(5);
  // quem nasceu em 29/02 comemora em 28/02 nos anos sem o dia 29
  const ano = +hoje.slice(0, 4), bis = (ano % 4 === 0 && ano % 100 !== 0) || ano % 400 === 0, dias = md === "02-28" && !bis ? [md, "02-29"] : [md, md];
  if (!r.extras.aniversario || !(await extrasDoMes(env, r, t)).aberto) return;
  await env.DB.prepare(`INSERT OR IGNORE INTO clube_lancamentos (membro_id, tipo, pontos, ref, nota, em, libera_em, por)
    SELECT m.id,'aniversario',?1,?2,'Presente de aniversário',?3,?3,'sistema' FROM clube_membros m WHERE m.estado='ativo' ${r.modo === "teste" ? "AND m.teste=1" : ""} AND m.nascimento IN (?4,?5)
      AND (m.teste=1 OR m.nascimento_em<=?6) AND EXISTS (SELECT 1 FROM clube_lancamentos l WHERE l.membro_id=m.id AND l.tipo='compra' AND l.em>=?7)`)
    .bind(r.extras.aniversario, String(ano), t, dias[0], dias[1], mais(t, -30), mais(t, -365)).run();
}

/** Data em que o saldo vence: `validade` dias depois da última compra (contada de quando os pontos dela liberam). */
const VENCE = (dias: number) => `datetime(COALESCE((SELECT MAX(x.libera_em) FROM clube_lancamentos x WHERE x.membro_id=m.id AND x.tipo='compra'), m.aceite_em), '+${Math.floor(dias)} days')`;
async function expirar(env: Env, r: Regras, t: string) {
  await env.DB.prepare(`INSERT OR IGNORE INTO clube_lancamentos (membro_id, tipo, pontos, ref, nota, em, libera_em, por)
    SELECT m.id,'expira',-s.n,substr(?1,1,10),'Pontos vencidos',?1,?1,'sistema' FROM clube_membros m JOIN (SELECT membro_id, SUM(pontos) AS n FROM clube_lancamentos WHERE libera_em<=?1 GROUP BY membro_id) s ON s.membro_id=m.id
    WHERE s.n>0 AND ${VENCE(r.validade)}<datetime(?1) AND NOT EXISTS (SELECT 1 FROM clube_pedidos c WHERE c.membro_id=m.id AND c.resolvido=0)`).bind(t).run();
}

// ---------- lado do cliente (link pessoal) ----------
const semLink = () => new ErroUsuario("Este link do clube não está funcionando. Peça outro para a loja.", 404);
export async function regrasPublicas(env: Env, token?: unknown, previa?: unknown) {
  const r = await lerRegras(env), m = token ? await porToken(env, token) : null;
  if (r.modo !== "ligado" && !participa(r, m) && !ehPrevia(r, previa)) return { ativo: false };
  const { modo: _, previa: _p, extras, ...resto } = r, ab = (await extrasDoMes(env, r)).aberto;
  return { ativo: true, ...resto, extras: ab ? { entrada: extras.entrada, aniversario: extras.aniversario, indicacao: extras.indicacao, indicacaoMin: extras.indicacaoMin, indicacaoMes: extras.indicacaoMes } : null, dobro: ab ? r.dobro : { skus: [], dias: [] } };
}
export async function contaClube(env: Env, token: unknown) {
  const r = await lerRegras(env), m = await porToken(env, token);
  if (!m || !participa(r, m)) throw semLink();
  const t = agora();
  const [saldo, linhas, caminho, vence] = await Promise.all([
    saldoDe(env, m.id, t),
    env.DB.prepare("SELECT id, tipo, pontos, nota, em, libera_em FROM clube_lancamentos WHERE membro_id=? ORDER BY em DESC, id DESC LIMIT 30").bind(m.id).all<Raw>(),
    env.DB.prepare(`SELECT COALESCE(SUM((p.subtotal-p.desconto-p.credito_clube-p.desconto_pix)/100 + c.dobro),0) AS n FROM clube_pedidos c JOIN pedidos p ON p.id=c.pedido_id WHERE c.membro_id=? AND c.resolvido=0 AND p.cupom IS NULL AND p.cupom_digitado IS NULL AND p.situacao NOT IN ${CANCELADOS}`).bind(m.id).first<{ n: number }>(),
    env.DB.prepare(`SELECT ${VENCE(r.validade)} AS em FROM clube_membros m WHERE m.id=?`).bind(m.id).first<{ em: string }>(),
  ]);
  const presos = linhas.results.filter((l) => l.libera_em > t && l.pontos > 0).reduce((a, l) => a + l.pontos, 0);
  // comemoração: créditos novos desde a última visita (pontos liberados que ainda não foram vistos)
  const novos = await env.DB.prepare("SELECT COALESCE(SUM(pontos),0) AS n, COALESCE(MAX(id),0) AS id FROM clube_lancamentos WHERE membro_id=?1 AND id>?2 AND libera_em<=?3 AND tipo NOT IN ('uso','estorno','expira')").bind(m.id, m.credito_visto, t).first<{ n: number; id: number }>();
  const metas = Math.floor(Math.max(0, saldo) / r.meta), ganhou = Math.max(0, metas - Math.floor(Math.max(0, saldo - (novos?.n ?? 0)) / r.meta));
  return {
    regras: await regrasPublicas(env, token),
    nome: String(m.nome).trim().split(/\s+/)[0], final: String(m.telefone).slice(-4), estado: m.estado, codigo: m.codigo, aniversario: !!m.nascimento,
    saldo, credito: metas * r.valor, aCaminho: presos + Math.max(0, Math.floor(caminho?.n ?? 0)), falta: r.meta - (((saldo % r.meta) + r.meta) % r.meta),
    vence: saldo > 0 && vence?.em ? recife(vence.em.replace(" ", "T") + "Z").slice(0, 10) : null,
    comemora: ganhou > 0 ? { centavos: ganhou * r.valor, ate: novos!.id } : null,
    extrato: linhas.results.map((l) => ({ tipo: l.tipo, pontos: l.pontos, nota: l.nota, dia: recife(l.em).slice(0, 10), libera: l.libera_em > t ? recife(l.libera_em).slice(0, 10) : null })),
  };
}
export async function vistoClube(env: Env, token: unknown, ate: unknown) {
  const m = await porToken(env, token); if (!m) throw semLink();
  await env.DB.prepare("UPDATE clube_membros SET credito_visto=MAX(credito_visto, MIN(?1, (SELECT COALESCE(MAX(id),0) FROM clube_lancamentos WHERE membro_id=?2))) WHERE id=?2").bind(Math.max(0, Math.floor(Number(ate) || 0)), m.id).run();
  return { ok: true };
}
/**
 * Cadastro pela página do clube. A resposta é SEMPRE a mesma, exista ou não um cadastro com esse celular ou CPF: ninguém descobre
 * por aqui quem é cliente. O link pessoal também não volta; ele só sai pelo WhatsApp da loja, para o celular do cadastro.
 * Fica pendente até a primeira compra (ou até a loja liberar), e os pontos de boas-vindas só saem com ela.
 */
export async function cadastrarClube(env: Env, b: Raw, ip: string) {
  const r = await lerRegras(env), previa = ehPrevia(r, b.previa);
  if (r.modo !== "ligado" && !previa) throw new ErroUsuario("O clube não está aberto agora.", 409);
  const nome = String(b.nome ?? "").trim().replace(/\s+/g, " "), fone = foneClube(b.telefone), cpf = cpfValido(b.cpf), email = String(b.email ?? "").trim().toLowerCase();
  if (nome.length < 3 || !/\p{L}/u.test(nome)) throw new ErroUsuario("Escreva seu nome.", 400, "nome");
  if (!/^[1-9]\d9?\d{8}$/.test(fone)) throw new ErroUsuario("Confira o WhatsApp, com DDD.", 400, "telefone");
  if (!cpf) throw new ErroUsuario("Esse CPF não confere. Digite de novo.", 400, "cpf");
  const d = /^(\d{2})\/(\d{2})\/(\d{4})$/.exec(String(b.nascimento ?? "")), hoje = recife(agora()).slice(0, 10);
  const nasc = d && `${d[3]}-${d[2]}-${d[1]}`;
  if (!d || +d[3] < 1900 || nasc! > hoje || new Date(nasc + "T00:00:00Z").toISOString().slice(0, 10) !== nasc) throw new ErroUsuario("Confira a data de nascimento: dia, mês e ano.", 400, "nascimento");
  if (email && !/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email)) throw new ErroUsuario("Confira o e-mail, ou deixe em branco.", 400, "email");
  if (b.regras !== true) throw new ErroUsuario("Para entrar, aceite as regras do clube.", 400, "regras");
  const n = await env.DB.prepare("INSERT INTO tentativas_login (chave, falhas, bloqueado_ate) VALUES (?,1,NULL) ON CONFLICT(chave) DO UPDATE SET falhas=falhas+1 RETURNING falhas").bind(`rl:clube:${ip}:${agora().slice(0, 13)}`).first<{ falhas: number }>();
  if ((n?.falhas ?? 0) > 10) throw new ErroUsuario("Muitos cadastros agora. Tente de novo daqui a uma hora.", 429);
  const t = agora(), ja = await abrirVaga(env, fone, cpf, previa), um = ja.length === 1 && ja[0].telefone === fone && ja[0].cpf === cpf ? ja[0] : null;
  let id: number | null = null;
  try {
    if (!ja.length) id = (await criarMembro(env, { nome, telefone: fone, cpf, teste: previa, origem: "site", entrada: r.extras.entrada > 0 && (await extrasDoMes(env, r)).aberto }))!.id;
    else if (um?.estado === "saiu") id = (await env.DB.prepare("UPDATE clube_membros SET estado='pendente', aceite_em=?, entrada_extra=0, cpf_ok=0 WHERE id=? RETURNING id").bind(t, um.id).first<Raw>())!.id;
    else if (um?.solto) id = um.id; // repetiu o próprio cadastro antes de comprar: vale o que escreveu por último
  } catch (e: any) { if (!/UNIQUE/.test(String(e?.message))) throw e; } // dois envios juntos: o primeiro valeu
  if (id) await env.DB.prepare("UPDATE clube_membros SET nome=?, email=?, nascimento=?, nascimento_ano=?, nascimento_em=?, promo_em=?, promo_dito_em=? WHERE id=?").bind(nome.slice(0, 80), email.slice(0, 120) || null, nasc!.slice(5), +d[3], t, b.promo === true ? t : null, t, id).run();
  return { ok: true };
}
/** Quem se cadastrou pela página do clube respondeu à caixinha de promoções: a resposta vai junto da ficha em Clientes, para o painel
 *  deixar fora das ofertas quem não marcou. Quem entrou no fim de um pedido não viu a caixinha e segue como qualquer cliente.
 *  promo_dito_em = última vez que a pessoa enviou a página (repetir o cadastro não muda aceite_em). Quem saiu do clube conta como
 *  "não marcou", com a data dessa resposta: sair não desfaz um aceite mais novo dado na janela de desconto. */
export async function juntarPromoClube<T extends { itens: Raw[] }>(env: Env, lista: T): Promise<T> {
  let ms: Raw[], ns: Raw[]; // ns: quem contou o aniversário no clube (30/12); quem sai do clube tem a data apagada
  try {
    ms = (await env.DB.prepare("SELECT telefone, cpf, promo_em, COALESCE(promo_dito_em, aceite_em) AS dito FROM clube_membros WHERE teste=0 AND (origem='site' OR promo_dito_em IS NOT NULL)").all<Raw>()).results;
    ns = (await env.DB.prepare("SELECT telefone, cpf, nascimento, nascimento_ano FROM clube_membros WHERE teste=0 AND estado<>'saiu' AND nascimento IS NOT NULL").all<Raw>()).results;
  } catch (e) { console.log("clube promo", e); return lista; }
  if (!ms.length && !ns.length) return lista;
  // o Olist às vezes tem o celular sem o DDD ou sem o 9: compara os 8 últimos números, e o DDD quando os dois têm
  const ddd = (d: string) => (d.length >= 10 ? d.slice(0, 2) : ""), indice = (l: Raw[]) => {
    const porFone = new Map<string, Raw[]>(), porCpf = new Map<string, Raw>();
    for (const m of l) { const f = m.telefone.slice(-8); porFone.set(f, [...(porFone.get(f) ?? []), m]); porCpf.set(m.cpf, m); }
    return (x: Raw): Raw | undefined => { const d = foneClube(x.telefone); return (d.length >= 8 && porFone.get(d.slice(-8))?.find((k) => !ddd(d) || ddd(d) === ddd(k.telefone))) || (x.cpf && porCpf.get(String(x.cpf).replace(/\D/g, ""))) || undefined; };
  }, promo = indice(ms), niver = indice(ns);
  for (const x of lista.itens) {
    const m = promo(x), n = niver(x);
    if (m) x.clube = { promo: !!m.promo_em, em: m.dito };
    if (n) x.nascClube = `${String(n.nascimento_ano ?? 0).padStart(4, "0")}-${n.nascimento}`; // sem o ano: 0000-MM-DD
  }
  return lista;
}
/** Dia e mês, uma vez só (depois, só a loja muda). O ano não é pedido: não é preciso para o presente. */
export async function aniversarioClube(env: Env, token: unknown, dia: unknown, mes: unknown) {
  const m = await porToken(env, token); if (!m) throw semLink();
  const v = diaMes(dia, mes);
  const g = await env.DB.prepare("UPDATE clube_membros SET nascimento=?, nascimento_em=? WHERE id=? AND nascimento IS NULL").bind(v, agora(), m.id).run();
  if (!g.meta.changes) throw new ErroUsuario("Seu aniversário já está guardado. Para corrigir, fale com a loja.", 409);
  return { ok: true };
}
function diaMes(dia: unknown, mes: unknown) {
  const d = Number(dia), k = Number(mes);
  if (!Number.isInteger(d) || !Number.isInteger(k) || k < 1 || k > 12 || d < 1 || d > new Date(Date.UTC(2024, k, 0)).getUTCDate()) throw new ErroUsuario("Confira o dia e o mês.");
  return `${String(k).padStart(2, "0")}-${String(d).padStart(2, "0")}`;
}
/** Sair zera os pontos. O CPF e o celular ficam só para não repetir o presente de entrada. */
export async function sairClube(env: Env, token: unknown) {
  const m = await porToken(env, token); if (!m) throw semLink();
  await sairDe(env, m.id, "cliente");
  return { ok: true };
}
async function sairDe(env: Env, id: number, por: string) {
  const t = agora();
  await env.DB.batch([
    env.DB.prepare(`INSERT INTO clube_lancamentos (membro_id, tipo, pontos, ref, nota, em, libera_em, por) SELECT membro_id,'expira',-SUM(pontos),'saiu:'||?1,'Saiu do clube',?1,?1,?3 FROM clube_lancamentos WHERE membro_id=?2 GROUP BY membro_id HAVING SUM(pontos)<>0`).bind(t, id, por),
    // o que estava para liberar é zerado junto: passa a contar hoje, anulado pelo lançamento acima
    env.DB.prepare("UPDATE clube_lancamentos SET libera_em=?1 WHERE membro_id=?2 AND libera_em>?1").bind(t, id),
    env.DB.prepare("UPDATE clube_membros SET estado='saiu', nascimento=NULL, nascimento_em=NULL, nascimento_ano=NULL, email=NULL, promo_em=NULL, token=? WHERE id=?").bind(tokenAleatorio(), id),
  ]);
}

// ---------- lado da loja (painel) ----------
const linkDe = (env: Env, m: Raw) => `${env.SITE_URL}/?clube=${m.token}`;
export async function painelClube(env: Env) {
  const r = await lerRegras(env), t = agora();
  const [ms, ex, av] = await Promise.all([
    env.DB.prepare(`SELECT m.*, COALESCE(SUM(CASE WHEN l.libera_em<=?1 THEN l.pontos END),0) AS saldo, COALESCE(SUM(CASE WHEN l.libera_em>?1 THEN l.pontos END),0) AS presos,
      COALESCE(-SUM(CASE WHEN l.tipo='uso' OR (l.tipo='estorno' AND l.ref NOT LIKE '%:pontos') THEN l.pontos END),0) AS usou FROM clube_membros m LEFT JOIN clube_lancamentos l ON l.membro_id=m.id GROUP BY m.id ORDER BY m.id DESC LIMIT 2000`).bind(t).all<Raw>(),
    extrasDoMes(env, r, t),
    env.DB.prepare("SELECT c.pedido_id, c.aviso FROM clube_pedidos c JOIN pedidos p ON p.id=c.pedido_id WHERE c.aviso IS NOT NULL AND p.situacao IN ('novo','aguardando_pagamento','pago') ORDER BY c.em DESC LIMIT 50").all<Raw>(),
  ]);
  let conferir = new Set<number>(); // comprou na loja com o CPF do cadastro, mas o celular do Olist é outro
  try {
    conferir = new Set((await env.DB.prepare(`SELECT DISTINCT m.id FROM clube_membros m JOIN olist_pedidos o ON o.cliente_doc=m.cpf JOIN olist_pedido_origem g ON g.olist_id=o.olist_id WHERE g.origem=1 AND m.cpf_ok=0 AND m.estado IN ('ativo','pendente')
      AND o.data>=substr(datetime(m.aceite_em,'-3 hours'),1,10) AND COALESCE(o.situacao,'') NOT LIKE 'Cancel%' AND NOT ${MESMO_FONE}`).all<{ id: number }>()).results.map((x) => x.id));
  } catch { /* sem as tabelas do Olist */ }
  const itens = ms.results.map((m) => ({ conferir: conferir.has(m.id), site: m.origem === "site", promo: !!m.promo_em, email: m.email, nascimento: m.nascimento ? m.nascimento.split("-").reverse().join("/") + (m.nascimento_ano ? "/" + m.nascimento_ano : "") : null, id: m.id, nome: m.nome, telefone: m.telefone, estado: m.estado, teste: !!m.teste, saldo: m.saldo, credito: Math.floor(Math.max(0, m.saldo) / r.meta) * r.valor, presos: m.presos, usado: valorPontos(r, m.usou), desde: m.aceite_em, link: m.estado === "saiu" ? null : linkDe(env, m) }));
  const reais = itens.filter((m) => !m.teste && m.estado !== "saiu");
  return { regras: r, previa: r.modo === "teste" && r.previa ? `${env.SITE_URL}/?clube-teste=${r.previa}` : null, extras: ex, avisos: av.results, itens, total: { membros: reais.length, pontos: reais.reduce((a, m) => a + Math.max(0, m.saldo) + m.presos, 0), devendo: valorPontos(r, reais.reduce((a, m) => a + Math.max(0, m.saldo) + m.presos, 0)), usado: reais.reduce((a, m) => a + m.usado, 0) } };
}
export async function extratoClube(env: Env, id: number) {
  return { itens: (await env.DB.prepare("SELECT id, tipo, pontos, ref, nota, em, libera_em, por FROM clube_lancamentos WHERE membro_id=? ORDER BY em DESC, id DESC LIMIT 100").bind(id).all<Raw>()).results };
}
export async function salvarRegras(env: Env, b: Raw, por: string) {
  const r = validarRegras(b), antes = await lerRegras(env);
  r.previa = antes.previa ?? tokenAleatorio(18);
  await env.DB.prepare("INSERT INTO clube_regras (id, valor, atualizado_em, por) VALUES (1,?,?,?) ON CONFLICT(id) DO UPDATE SET valor=excluded.valor, atualizado_em=excluded.atualizado_em, por=excluded.por").bind(JSON.stringify(r), agora(), por).run();
  await auditar(env, por, "clube", "regras", "alterar", antes, r);
  return { ok: true, regras: r };
}
/** Cadastro feito pela loja: no balcão (com o aceite do cliente) ou de teste. */
export async function novoMembro(env: Env, b: Raw, por: string) {
  const nome = String(b.nome ?? "").trim(), fone = foneClube(b.telefone), cpf = cpfValido(b.cpf);
  if (!nome) throw new ErroUsuario("Falta o nome.", 400, "nome");
  if (fone.length < 10 || fone.length > 11) throw new ErroUsuario("Confira o celular com DDD.", 400, "telefone");
  if (!cpf) throw new ErroUsuario("Esse CPF não confere.", 400, "cpf");
  if (!b.teste && b.aceitou !== true) throw new ErroUsuario("Confirme que o cliente aceitou participar.", 400, "aceitou");
  const r = await lerRegras(env);
  try {
    const m = await criarMembro(env, { nome, telefone: fone, cpf, teste: !!b.teste, ativo: true, origem: "loja", cpfOk: true, entrada: r.extras.entrada > 0 && (!!b.teste || (await extrasDoMes(env, r)).aberto) });
    await auditar(env, por, "clube", String(m!.id), b.teste ? "cadastrar teste" : "cadastrar", null, null);
    return { ok: true, id: m!.id, link: linkDe(env, m!) };
  } catch (e: any) { if (/UNIQUE/.test(String(e?.message))) throw new ErroUsuario("Esse CPF ou celular já está no clube.", 409); throw e; }
}
/** link (troca o link) | bloquear | liberar | sair | ajuste (soma ou tira pontos, com motivo) | aniversario */
export async function mudarMembro(env: Env, id: number, b: Raw, por: string) {
  const m = await env.DB.prepare("SELECT * FROM clube_membros WHERE id=?").bind(id).first<Raw>();
  if (!m) throw new ErroUsuario("Participante não encontrado.", 404);
  const t = agora();
  if (b.acao === "link") await env.DB.prepare("UPDATE clube_membros SET token=? WHERE id=?").bind(tokenAleatorio(), id).run();
  else if (b.acao === "bloquear") await env.DB.prepare("UPDATE clube_membros SET estado='bloqueado' WHERE id=? AND estado<>'saiu'").bind(id).run();
  else if (b.acao === "liberar") await env.DB.prepare("UPDATE clube_membros SET estado='ativo' WHERE id=? AND estado IN ('bloqueado','pendente')").bind(id).run();
  else if (b.acao === "cpf") await env.DB.prepare("UPDATE clube_membros SET cpf_ok=1, estado=CASE WHEN estado='pendente' THEN 'ativo' ELSE estado END WHERE id=? AND estado<>'saiu'").bind(id).run();
  else if (b.acao === "sair") await sairDe(env, id, por);
  else if (b.acao === "aniversario") await env.DB.prepare("UPDATE clube_membros SET nascimento=?, nascimento_em=? WHERE id=?").bind(diaMes(b.dia, b.mes), t, id).run();
  else if (b.acao === "ajuste") {
    const n = Number(b.pontos), nota = String(b.nota ?? "").trim().slice(0, 120);
    if (!Number.isInteger(n) || !n || Math.abs(n) > 20_000) throw new ErroUsuario("Digite os pontos (até 20.000).", 400, "pontos");
    if (!nota) throw new ErroUsuario("Escreva o motivo do ajuste.", 400, "nota");
    const g = await env.DB.prepare(`INSERT INTO clube_lancamentos (membro_id, tipo, pontos, ref, nota, em, libera_em, por) SELECT ?1,'ajuste',?3,?4,?5,?2,?2,?6 WHERE ?3>0 OR ${SALDO}+?3>=0`).bind(id, t, n, "ajuste:" + tokenAleatorio(9), nota, por).run();
    if (!g.meta.changes) throw new ErroUsuario("O cliente não tem esses pontos para tirar.", 409);
  } else throw new ErroUsuario("Ação desconhecida.");
  await auditar(env, por, "clube", String(id), String(b.acao), null, b.acao === "ajuste" ? { pontos: Number(b.pontos), nota: b.nota } : null);
  const d = await env.DB.prepare("SELECT * FROM clube_membros WHERE id=?").bind(id).first<Raw>();
  return { ok: true, link: d!.estado === "saiu" ? null : linkDe(env, d!) };
}
