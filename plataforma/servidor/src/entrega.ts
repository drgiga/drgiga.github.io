// Acompanhamento de entrega (Fernando, 20/12). Nada aqui usa a API oficial do WhatsApp:
// - o cliente recebe um link "Acompanhe seu pedido" (página pública, sem login, sem endereço nem telefone);
// - o motoboy recebe outro link para marcar "Saí para entrega" / "Entreguei" (foto e localização opcionais);
// - se a entrega for por app (Uber Flash, Lalamove, 99...), o link de rastreio do app aparece para o cliente;
// - o painel monta as mensagens e abre o WhatsApp (wa.me) já com o texto: a loja só toca em enviar.
import type { Env, Raw } from "./tipos";
import { ErroUsuario, agora, soDigitos, tokenAleatorio, auditar } from "./util";
import { SITUACOES, mudarSituacao, contexto } from "./pedidos";
import { eventosRastreio, linkRastreio } from "./rastreio";

const DIAS_LINK_ENTREGADOR = 3;          // o link do motoboy vence 3 dias depois de criado
const HORAS_DEPOIS_DE_ENTREGUE = 24;     // e 24 h depois de marcar "Entreguei"
const FOTO_MAX = 1_500_000;
const POS_MIN_S = 10;                    // posição ao vivo: no máximo 1 a cada 10 s
const POS_VALE_MIN = 15;                 // cliente só vê a posição se for dos últimos 15 min
export const LONGE_M = 1000;             // "Entreguei" a mais de 1 km do CEP → avisa a loja (CEP é aproximado)
const VEL_KMH = 22, FATOR_RUA = 1.35;    // previsão de chegada: linha reta x 1,35 a 22 km/h
/** Distância em metros entre dois pontos (fórmula de haversine). */
export function metros(a: { lat: number; lng: number }, b: { lat: number; lng: number }) {
  const R = 6371000, r = Math.PI / 180, dl = (b.lat - a.lat) * r, dg = (b.lng - a.lng) * r;
  const x = Math.sin(dl / 2) ** 2 + Math.cos(a.lat * r) * Math.cos(b.lat * r) * Math.sin(dg / 2) ** 2;
  return Math.round(2 * R * Math.asin(Math.sqrt(x)));
}
async function coordsCliente(env: Env, p: Raw) { const cep = String(end(p).cep || "").replace(/\D/g, ""); return cep.length === 8 ? contexto(env).coordsCep(cep).catch(() => null) : null; }
function lerPos(b: Raw) {
  const lat = Number(b?.lat), lng = Number(b?.lng);
  if (!(Number.isFinite(lat) && Number.isFinite(lng) && Math.abs(lat) <= 90 && Math.abs(lng) <= 180)) throw new ErroUsuario("Localização inválida.", 400, "local");
  return { lat: Math.round(lat * 1e5) / 1e5, lng: Math.round(lng * 1e5) / 1e5 };
}
const FOTO_TTL = 90 * 86400;             // foto da entrega some em 90 dias (LGPD: guardar só o necessário)

export const MSG_PADRAO = {
  cliente: "Oi, {nome}! Seu pedido #{numero} da Dr. Giga saiu para entrega. Acompanhe por aqui: {link}",
  entregador: "Entrega Dr. Giga #{numero} ({bairro}). Abra o link para ver o endereço e marcar Saí / Entreguei: {link}",
};
export async function mensagensEntrega(env: Env) {
  const v = await env.KV.get("ajuste:msgsEntrega", "json") as Raw;
  return { cliente: String(v?.cliente || MSG_PADRAO.cliente), entregador: String(v?.entregador || MSG_PADRAO.entregador) };
}
export async function salvarMensagensEntrega(env: Env, b: Raw, por: string) {
  const out: Raw = {};
  for (const k of ["cliente", "entregador"] as const) {
    const t = String(b?.[k] ?? "").trim();
    if (!t) { out[k] = MSG_PADRAO[k]; continue; }
    if (t.length > 600) throw new ErroUsuario("Mensagem muito longa (máximo 600 letras).", 400, k);
    if (!t.includes("{link}")) throw new ErroUsuario("A mensagem precisa ter {link}, senão a pessoa não recebe o endereço da página.", 400, k);
    out[k] = t;
  }
  const antes = await mensagensEntrega(env);
  await env.KV.put("ajuste:msgsEntrega", JSON.stringify(out));
  await auditar(env, por, "ajuste", "msgsEntrega", "alterar", antes, out);
  return out;
}

const preencher = (t: string, v: Record<string, string>) => t.replace(/\{(\w+)\}/g, (m, k) => (k in v ? v[k] : m));
const waLink = (tel: string, txt: string) => { const d = soDigitos(tel); const n = d.length >= 12 ? d : "55" + d; return `https://wa.me/${n}?text=${encodeURIComponent(txt)}`; };
const primeiroNome = (n: unknown) => String(n ?? "").trim().split(/\s+/)[0] || "";
const end = (p: Raw): Raw => { try { return JSON.parse(p.endereco || "null") || {}; } catch { return {}; } };

async function pedidoCompleto(env: Env, id: string) {
  const p = await env.DB.prepare("SELECT p.*, COALESCE(p.nome_pedido, c.nome) AS nome, c.telefone FROM pedidos p LEFT JOIN clientes c ON c.id=p.cliente_id WHERE p.id=?").bind(id).first<Raw>();
  if (!p) throw new ErroUsuario("Pedido não encontrado.", 404);
  return p;
}

/** Garante o link de acompanhamento do pedido (criado na primeira vez que o painel pede). */
export async function tokenAcompanhar(env: Env, id: string) {
  const p = await env.DB.prepare("SELECT acompanhar_token FROM pedidos WHERE id=?").bind(id).first<Raw>();
  if (!p) throw new ErroUsuario("Pedido não encontrado.", 404);
  if (p.acompanhar_token) return p.acompanhar_token as string;
  const t = tokenAleatorio(18);
  await env.DB.prepare("UPDATE pedidos SET acompanhar_token=? WHERE id=? AND acompanhar_token IS NULL").bind(t, id).run();
  return ((await env.DB.prepare("SELECT acompanhar_token FROM pedidos WHERE id=?").bind(id).first<Raw>())!.acompanhar_token) as string;
}

/** Painel: links e mensagens prontas do pedido. */
export async function entregaDoPedido(env: Env, id: string) {
  const p = await pedidoCompleto(env, id);
  const e = await env.DB.prepare("SELECT * FROM entregas WHERE pedido_id=?").bind(id).first<Raw>();
  const ta = await tokenAcompanhar(env, id);
  const msgs = await mensagensEntrega(env);
  const linkCliente = `${env.SITE_URL}/acompanhar/?c=${ta}`;
  const v = { nome: primeiroNome(p.nome), numero: String(p.numero), bairro: String(end(p).neighborhood || "sem bairro"), link: linkCliente };
  const txtCliente = preencher(msgs.cliente, v);
  const r: Raw = { pedido: id, situacao: p.situacao, entrega: p.entrega, linkCliente, mensagemCliente: txtCliente, whatsappCliente: p.telefone ? waLink(p.telefone, txtCliente) : null };
  if (e) {
    const linkEnt = `${env.SITE_URL}/entregador/?c=${e.token}`;
    const txtEnt = preencher(msgs.entregador, { ...v, link: linkEnt });
    Object.assign(r, { entregador: { nome: e.entregador_nome, telefone: e.entregador_tel }, linkApp: e.link_app, linkEntregador: linkEnt, mensagemEntregador: txtEnt,
      whatsappEntregador: e.entregador_tel ? waLink(e.entregador_tel, txtEnt) : `https://wa.me/?text=${encodeURIComponent(txtEnt)}`,
      saiuEm: e.saiu_em, entregueEm: e.entregue_em, recebidoPor: e.recebido_por, nota: e.nota, temFoto: !!e.foto, local: e.lat != null ? { lat: e.lat, lng: e.lng } : null, expiraEm: e.expira_em,
      aoVivo: e.pos_em && p.situacao === "saiu_entrega" ? { lat: e.pos_lat, lng: e.pos_lng, em: e.pos_em } : null,
      distanciaEntregaM: e.distancia_entrega_m ?? null, entregueLonge: e.distancia_entrega_m != null && e.distancia_entrega_m > LONGE_M });
  }
  return r;
}

const PODE_PREPARAR = ["novo", "pago", "separando", "saiu_entrega", "nao_entregue"];
/** Painel: quem vai entregar (motoboy particular ou app). Cria o link do entregador. */
export async function prepararEntrega(env: Env, id: string, b: Raw, por: string) {
  const p = await pedidoCompleto(env, id);
  if (p.entrega !== "entrega") throw new ErroUsuario("Esse pedido é para retirar na loja: não tem entregador.");
  if (!PODE_PREPARAR.includes(p.situacao)) throw new ErroUsuario(`O pedido está "${SITUACOES[p.situacao]?.nome ?? p.situacao}": não dá para mudar a entrega agora.`, 409);
  const nome = String(b?.nome ?? "").trim().slice(0, 60) || null;
  const tel = soDigitos(b?.telefone);
  if (tel && (tel.length < 10 || tel.length > 13)) throw new ErroUsuario("Confira o WhatsApp do entregador com DDD.", 400, "telefone");
  let link: string | null = String(b?.linkApp ?? "").trim() || null;
  if (link) {
    let u: URL; try { u = new URL(link); } catch { throw new ErroUsuario("Cole o link de rastreio completo, começando com https://", 400, "linkApp"); }
    if (u.protocol !== "https:" || link.length > 500) throw new ErroUsuario("Cole o link de rastreio completo, começando com https://", 400, "linkApp");
  }
  const t = agora(), expira = new Date(Date.now() + DIAS_LINK_ENTREGADOR * 86400_000).toISOString();
  const antes = await env.DB.prepare("SELECT * FROM entregas WHERE pedido_id=?").bind(id).first<Raw>();
  if (antes) {
    const novoToken = b?.novoLink ? tokenAleatorio(18) : antes.token;   // "gerar outro link" invalida o antigo (motoboy trocou)
    await env.DB.prepare("UPDATE entregas SET token=?, entregador_nome=?, entregador_tel=?, link_app=?, expira_em=?, atualizado_em=? WHERE pedido_id=?")
      .bind(novoToken, nome, tel || null, link, expira, t, id).run();
  } else {
    await env.DB.prepare("INSERT INTO entregas (pedido_id, token, entregador_nome, entregador_tel, link_app, expira_em, criado_em, atualizado_em) VALUES (?,?,?,?,?,?,?,?)")
      .bind(id, tokenAleatorio(18), nome, tel || null, link, expira, t, t).run();
  }
  await auditar(env, por, "pedido", id, "entrega", antes ? { nome: antes.entregador_nome, linkApp: antes.link_app } : null, { nome, linkApp: link, novoLink: !!b?.novoLink });
  return entregaDoPedido(env, id);
}

async function entregaPorToken(env: Env, tok: string) {
  if (!/^[\w-]{20,40}$/.test(tok)) return null;
  return env.DB.prepare("SELECT e.*, p.numero, p.situacao, p.entrega, p.endereco, p.pagamento_forma, p.pagamento_status, p.total, p.observacao, COALESCE(p.nome_pedido, c.nome) AS nome, c.telefone FROM entregas e JOIN pedidos p ON p.id=e.pedido_id LEFT JOIN clientes c ON c.id=p.cliente_id WHERE e.token=?").bind(tok).first<Raw>();
}
const ANTES_DE_SAIR = ["novo", "pago", "separando", "nao_entregue"];
/** Se a loja não marcou "Separando", o entregador saindo já conta como separado (baixa o estoque). */
async function garantirSaiu(env: Env, e: Raw, por: string) {
  if (e.situacao === "aguardando_pagamento") throw new ErroUsuario("Esse pedido ainda espera o pagamento. Fale com a loja antes de sair.", 409);
  if (e.situacao === "novo" || e.situacao === "pago") await mudarSituacao(env, e.pedido_id, "separando", por, { nota: "Separado (o entregador marcou que saiu)" });
  if (e.situacao !== "saiu_entrega") await mudarSituacao(env, e.pedido_id, "saiu_entrega", por, { nota: "Marcado pelo entregador" });
}
const vencido = (e: Raw) => Date.now() > Date.parse(e.expira_em) || (e.entregue_em && Date.now() > Date.parse(e.entregue_em) + HORAS_DEPOIS_DE_ENTREGUE * 3600_000);

/** Página pública "Acompanhe seu pedido". Mostra só o necessário: nada de endereço, telefone ou valores. */
export async function acompanhar(env: Env, tok: string) {
  if (!/^[\w-]{20,40}$/.test(tok)) throw new ErroUsuario("Link não encontrado. Confira se copiou inteiro.", 404);
  const p = await env.DB.prepare("SELECT p.id, p.numero, p.situacao, p.entrega, p.rastreio, p.rastreio_empresa, p.rastreio_url, p.criado_em, COALESCE(p.nome_pedido, c.nome) AS nome FROM pedidos p LEFT JOIN clientes c ON c.id=p.cliente_id WHERE acompanhar_token=?").bind(tok).first<Raw>();
  if (!p) throw new ErroUsuario("Link não encontrado. Confira se copiou inteiro.", 404);
  const ev = (await env.DB.prepare("SELECT para, em FROM pedido_eventos WHERE pedido_id=? ORDER BY id").bind(p.id).all<Raw>()).results;
  const e = await env.DB.prepare("SELECT link_app, entregador_nome, saiu_em, entregue_em, foto, pos_lat, pos_lng, pos_em FROM entregas WHERE pedido_id=?").bind(p.id).first<Raw>();
  // Mapa ao vivo: posição recente do motoboy + previsão de chegada (sem mandar o endereço do cliente).
  let aoVivo: Raw | null = null;
  if (p.situacao === "saiu_entrega" && e?.pos_em && Date.now() - Date.parse(e.pos_em) < POS_VALE_MIN * 60_000) {
    aoVivo = { lat: e.pos_lat, lng: e.pos_lng, em: e.pos_em, chegaMin: null as number | null };
    const pe = await env.DB.prepare("SELECT endereco FROM pedidos WHERE id=?").bind(p.id).first<Raw>();
    const alvo = pe ? await coordsCliente(env, pe) : null;
    if (alvo) aoVivo.chegaMin = Math.max(1, Math.round(metros({ lat: e.pos_lat, lng: e.pos_lng }, alvo) * FATOR_RUA / 1000 / VEL_KMH * 60));
  }
  const quando = (k: string) => ev.filter((x) => x.para === k).pop()?.em ?? null;
  // Transportadora/Correios: o pedido foi postado (tem código) → etapas do rastreio.
  const transp = p.entrega === "entrega" && (!!p.rastreio || ["postado", "em_transito"].includes(p.situacao));
  const rast = transp ? await eventosRastreio(env, p.id) : [];
  const primeiro = (t: string) => rast.filter((x) => x.tipo === t).map((x) => x.em).sort()[0] ?? null;
  type Passo = { k: string; nome: string; em: string | null; feito: boolean };
  let passos: Passo[];
  if (p.entrega === "retirada") {
    passos = [["recebido", "Pedido recebido"], ["separando", "Separando seu pedido"], ["pronto_retirada", "Pronto para retirar"], ["retirado", "Retirado"]].map(([k, nome]) => ({ k, nome, em: null, feito: false }));
  } else if (transp) {
    passos = [["recebido", "Pedido recebido"], ["separando", "Separando seu pedido"], ["postado", "Postado"], ["em_transito", "A caminho"], ["saiu", "Saiu para entrega"], ["entregue", "Entregue"]].map(([k, nome]) => ({ k, nome, em: null, feito: false }));
  } else {
    passos = [["recebido", "Pedido recebido"], ["separando", "Separando seu pedido"], ["saiu_entrega", "Saiu para entrega"], ["entregue", "Entregue"]].map(([k, nome]) => ({ k, nome, em: null, feito: false }));
  }
  const ordem = passos.map((x) => x.k);
  let atual = p.situacao === "pago" || p.situacao === "novo" || p.situacao === "aguardando_pagamento" ? "recebido" : p.situacao === "nao_entregue" ? "saiu_entrega" : p.situacao;
  if (transp && atual === "em_transito" && rast.some((x) => x.tipo === "saiu")) atual = "saiu";
  const idx = ordem.indexOf(atual);
  for (const [i, ps] of passos.entries()) {
    ps.feito = idx >= i;
    ps.em = ps.k === "recebido" ? p.criado_em
      : transp && ps.k === "postado" ? (quando("postado") ?? primeiro("postado"))
      : transp && ps.k === "em_transito" ? (primeiro("transito") ?? quando("em_transito"))
      : transp && ps.k === "saiu" ? primeiro("saiu")
      : transp && ps.k === "entregue" ? (primeiro("entregue") ?? quando("entregue"))
      : quando(ps.k);
  }
  // Aviso de problema só se for o evento mais recente (ex.: "destinatário ausente" e depois "saiu de novo" some).
  const problema = transp && rast[0]?.tipo === "problema" && p.situacao !== "entregue" ? rast[0].descricao : null;
  return {
    numero: p.numero, nome: primeiroNome(p.nome), entrega: p.entrega, situacao: p.situacao, nomeSituacao: SITUACOES[p.situacao]?.nome ?? p.situacao,
    passos, cancelado: p.situacao === "cancelado" || p.situacao === "expirado", tentativaFalhou: p.situacao === "nao_entregue",
    aguardandoPagamento: p.situacao === "aguardando_pagamento",
    rastreio: transp && p.rastreio ? { codigo: p.rastreio, empresa: p.rastreio_empresa || null, url: linkRastreio(p.rastreio, p.rastreio_url) } : null,
    historico: rast.filter((x) => x.tipo !== "info" || x.descricao).map((x) => ({ em: x.em, descricao: x.descricao, local: x.local, tipo: x.tipo })),
    problema,
    rastreioCorreios: p.rastreio || null, linkApp: e?.link_app || null, entregador: e?.entregador_nome ? primeiroNome(e.entregador_nome) : null,
    fotoEntrega: !!e?.foto && p.situacao === "entregue",
    aoVivo,
  };
}
export async function fotoAcompanhar(env: Env, tok: string) {
  if (!/^[\w-]{20,40}$/.test(tok)) return null;
  const r = await env.DB.prepare("SELECT e.foto FROM pedidos p JOIN entregas e ON e.pedido_id=p.id WHERE p.acompanhar_token=? AND p.situacao='entregue'").bind(tok).first<Raw>();
  if (!r?.foto) return null;
  const v = await env.KV.getWithMetadata<{ tipo: string }>(r.foto, "arrayBuffer");
  return v.value ? new Response(v.value, { headers: { "Content-Type": v.metadata?.tipo ?? "image/jpeg", "Cache-Control": "private, max-age=300" } }) : null;
}

/** Página do entregador: endereço, telefone do cliente e o que cobrar. Só com o link dele, e só enquanto vale. */
export async function verEntrega(env: Env, tok: string) {
  const e = await entregaPorToken(env, tok);
  if (!e) throw new ErroUsuario("Link não encontrado. Peça um novo à loja.", 404);
  if (vencido(e)) throw new ErroUsuario("Esse link já venceu. Peça um novo à loja.", 410);
  const a = end(e);
  const linha = [a.street && `${a.street}, ${a.number || a.addressNumber || "s/n"}`, a.complement, a.neighborhood, a.city && `${a.city}${a.state ? "/" + a.state : ""}`].filter(Boolean).join(" · ");
  const itens = (await env.DB.prepare("SELECT SUM(quantidade) AS n FROM pedido_itens WHERE pedido_id=?").bind(e.pedido_id).first<Raw>())?.n ?? 0;
  const pago = e.pagamento_status === "pago";
  const cobrar = pago ? null : e.pagamento_forma === "dinheiro" ? { forma: "Dinheiro", totalCents: e.total, obs: e.observacao || null } : e.pagamento_forma === "cartao" ? { forma: "Cartão (maquininha)", totalCents: e.total, obs: null } : { forma: "Pix", totalCents: e.total, obs: "Confirme com a loja se o Pix já caiu" };
  return {
    numero: e.numero, situacao: e.situacao, nomeSituacao: SITUACOES[e.situacao]?.nome ?? e.situacao, entregador: e.entregador_nome,
    cliente: { nome: e.nome, telefone: e.telefone, whatsapp: e.telefone ? `https://wa.me/${soDigitos(e.telefone).length >= 12 ? soDigitos(e.telefone) : "55" + soDigitos(e.telefone)}` : null },
    endereco: linha || null, referencia: a.reference || null, cep: a.cep || null,
    mapa: linha ? `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent([linha, a.cep].filter(Boolean).join(" "))}` : null,
    itens, cobrar, saiuEm: e.saiu_em, entregueEm: e.entregue_em,
    pode: { sair: ANTES_DE_SAIR.includes(e.situacao), entregar: [...ANTES_DE_SAIR, "saiu_entrega"].includes(e.situacao), naoEntregue: e.situacao === "saiu_entrega" },
  };
}

/** O entregador marca "saiu", "entregue" ou "nao_entregue". Usa as mesmas regras de situação do painel. */
export async function marcarEntrega(env: Env, tok: string, b: Raw) {
  const e = await entregaPorToken(env, tok);
  if (!e) throw new ErroUsuario("Link não encontrado. Peça um novo à loja.", 404);
  if (vencido(e)) throw new ErroUsuario("Esse link já venceu. Peça um novo à loja.", 410);
  const acao = String(b?.acao ?? ""), por = `entregador:${e.entregador_nome || "sem nome"}`, t = agora();
  if (acao === "saiu") {
    if (e.situacao === "saiu_entrega") return verEntrega(env, tok); // tocou duas vezes
    await garantirSaiu(env, e, por);
    await env.DB.prepare("UPDATE entregas SET saiu_em=?, atualizado_em=? WHERE pedido_id=?").bind(t, t, e.pedido_id).run();
    return verEntrega(env, tok);
  }
  if (acao === "posicao") {
    // Mapa ao vivo: só enquanto está "Saiu para entrega". Resposta curta (a página manda a cada ~15 s).
    if (e.situacao !== "saiu_entrega") return { ok: false, parado: true };
    const pos = lerPos(b);
    if (e.pos_em && Date.now() - Date.parse(e.pos_em) < POS_MIN_S * 1000) return { ok: true, ignorado: true };
    await env.DB.prepare("UPDATE entregas SET pos_lat=?, pos_lng=?, pos_em=? WHERE pedido_id=?").bind(pos.lat, pos.lng, t, e.pedido_id).run();
    return { ok: true };
  }
  if (acao === "entregue") {
    if (e.situacao === "entregue") return verEntrega(env, tok);
    let foto: string | null = null, tipo = "";
    if (b.foto != null) {
      const m = /^data:(image\/(jpeg|webp|png));base64,([A-Za-z0-9+/=]+)$/.exec(String(b.foto));
      if (!m) throw new ErroUsuario("A foto precisa ser JPG, PNG ou WEBP.", 400, "foto");
      const bytes = Uint8Array.from(atob(m[3]), (ch) => ch.charCodeAt(0));
      if (bytes.length > FOTO_MAX) throw new ErroUsuario("Foto muito grande. Tire de novo (a página já diminui sozinha).", 400, "foto");
      tipo = m[1]; foto = `entrega:${e.pedido_id}:${t}`;
      await env.KV.put(foto, bytes, { expirationTtl: FOTO_TTL, metadata: { tipo } });
    }
    let lat: number | null = null, lng: number | null = null;
    let dist: number | null = null;
    if (b.lat != null || b.lng != null) {
      ({ lat, lng } = lerPos(b));
      const alvo = await coordsCliente(env, e);
      if (alvo) dist = metros({ lat, lng }, alvo);
    }
    const recebido = String(b.recebidoPor ?? "").trim().slice(0, 60) || null;
    await garantirSaiu(env, e, por);
    const longe = dist != null && dist > LONGE_M ? ` · ATENÇÃO: marcado a ${(dist / 1000).toLocaleString("pt-BR", { maximumFractionDigits: 1 })} km do endereço (pelo CEP)` : "";
    await mudarSituacao(env, e.pedido_id, "entregue", por, { nota: (recebido ? `Recebido por ${recebido}` : "Marcado pelo entregador") + longe });
    await env.DB.prepare("UPDATE entregas SET saiu_em=COALESCE(saiu_em, ?), entregue_em=?, recebido_por=?, foto=COALESCE(?, foto), lat=?, lng=?, distancia_entrega_m=?, pos_lat=NULL, pos_lng=NULL, pos_em=NULL, atualizado_em=? WHERE pedido_id=?")
      .bind(t, t, recebido, foto, lat, lng, dist, t, e.pedido_id).run();
    return verEntrega(env, tok);
  }
  if (acao === "nao_entregue") {
    const nota = String(b.nota ?? "").trim().slice(0, 200);
    if (!nota) throw new ErroUsuario("Conte o que aconteceu (ex.: ninguém em casa).", 400, "nota");
    await mudarSituacao(env, e.pedido_id, "nao_entregue", por, { nota });
    await env.DB.prepare("UPDATE entregas SET nota=?, atualizado_em=? WHERE pedido_id=?").bind(nota, t, e.pedido_id).run();
    return verEntrega(env, tok);
  }
  throw new ErroUsuario("Ação desconhecida.");
}
