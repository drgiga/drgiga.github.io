// Pedidos: registro no banco, reserva de estoque, situações com transições permitidas.
import { conferirPessoal, cupomEDoCliente } from "./presente-aniversario";
import { conferirValor, conferirCadastro, conferirAtraso, conferirPrimeiraCompra } from "./conferir-pedido";
import type { Env, Raw } from "./tipos";
import { ErroUsuario, agora, iguaisSeguro, soDigitos, auditar, siteArquivos } from "./util";
import { calcularPedido, dinheiroOnde, baseDoCupom, cupomDe, type PedidoEntrada, type Contexto } from "./preco";
import { exportar } from "./catalogo";
import { guardarCpf } from "./cpf";
import { Est } from "./estado-sync";
import { clubeNoPedido, conferirCredito, soltarCredito, prenderCredito, type CreditoSolto } from "./clube";
import { tokenAcompanhar } from "./entrega";

/** Situações e para onde cada uma pode ir. "sistema" = só o servidor muda (pagamento, prazo, rastreio). */
export const SITUACOES: Record<string, { nome: string; vai: string[]; final?: boolean }> = {
  aguardando_pagamento: { nome: "Aguardando pagamento", vai: ["cancelado"] },
  novo: { nome: "Novo", vai: ["separando", "cancelado"] },
  pago: { nome: "Pago", vai: ["separando", "cancelado"] },
  separando: { nome: "Separando", vai: ["saiu_entrega", "pronto_retirada", "postado", "cancelado"] },
  saiu_entrega: { nome: "Saiu para entrega", vai: ["entregue", "nao_entregue"] },
  nao_entregue: { nome: "Não entregue", vai: ["saiu_entrega", "cancelado"] },
  postado: { nome: "Postado", vai: ["em_transito", "entregue"] },
  em_transito: { nome: "Em trânsito", vai: ["entregue"] }, // normalmente muda sozinho pelo rastreio (src/rastreio.ts)
  pronto_retirada: { nome: "Pronto para retirar", vai: ["retirado", "cancelado"] },
  entregue: { nome: "Entregue", vai: [], final: true },
  retirado: { nome: "Retirado", vai: [], final: true },
  cancelado: { nome: "Cancelado", vai: [], final: true },
  expirado: { nome: "Expirado (não pago)", vai: [], final: true },
};
/** Situações em que o estoque já foi baixado. */
export const EM_ANDAMENTO = ["separando", "saiu_entrega", "nao_entregue", "postado", "em_transito", "pronto_retirada", "entregue", "retirado"];
/** Cupom aplicado pelo cliente, guardado à parte: se o "leve mais" vencer, a venda ainda conta para o parceiro. */
const cupomDigitado = (v: unknown) => String(v ?? "").trim().toUpperCase().replace(/\s+/g, "").slice(0, 30) || null;
export const RESERVA_ONLINE_MIN = 60;          // checkout do Asaas expira em 60 min
export const RESERVA_WHATSAPP_HORAS_PADRAO = 24; // Fernando 20/12: 24 h; ele muda no painel (Configurar > Pedido e checkout)
/** Horas que o pedido pelo WhatsApp segura o estoque. Fica no KV (ajuste do servidor, não vai para o dados.json da loja). */
export async function horasReservaWhatsapp(env: Env) {
  const v = Number(await env.KV.get("ajuste:reservaWhatsappHoras"));
  return Number.isInteger(v) && v >= 1 && v <= 168 ? v : RESERVA_WHATSAPP_HORAS_PADRAO;
}

export const hojeRecife = () => new Intl.DateTimeFormat("en-CA", { timeZone: "America/Recife" }).format(new Date());

const MESMO_PONTO = 5; // tantas ruas no mesmo ponto = a base só sabia o meio do bairro
/** O que a base de CEP do site sabe de um CEP: rua e ponto no mapa. Nada sai para outro serviço. */
export async function linhaDoCep(env: Env, cep: string): Promise<{ rua: string; bairro: string; cidade: string; lat: number | null; lng: number | null; aproximada: boolean } | null> {
  const nome = `${cep.slice(0, 2)}${Number(cep[2]) < 5 ? "a" : "b"}`;
  const cache = await env.KV.get(`cep:${nome}`, "json") as Raw;
  let d = cache;
  if (!d) {
    try {
      const r = await fetch(`${siteArquivos(env)}/cep/${nome}.json`);
      if (!r.ok) return null;
      d = await r.json();
    } catch (e) {
      // Site fora do ar ou rede instável: segue com "frete a combinar" em vez de derrubar o pedido (auditoria F-006).
      console.log("base de CEP indisponível", nome, String(e));
      return null;
    }
    await env.KV.put(`cep:${nome}`, JSON.stringify(d), { expirationTtl: 86400 * 7 }).catch((e) => console.log("cache de CEP", String(e))); // é só cache
  }
  const row = d?.r?.[cep.slice(2)];
  if (!row) return null;
  const nomes = { rua: row[0] ?? "", bairro: d!.b?.[row[1]] ?? "", cidade: d!.m?.[row[2]] ?? "" };
  if (typeof row[3] !== "number") return { ...nomes, lat: null, lng: null, aproximada: true };
  let iguais = 0;
  for (const x of Object.values(d!.r) as any[]) if (x[3] === row[3] && x[4] === row[4]) iguais++;
  return { ...nomes, lat: row[3] / 1e4, lng: row[4] / 1e4, aproximada: iguais >= MESMO_PONTO };
}

export function contexto(env: Env): Contexto {
  return {
    hoje: hojeRecife(),
    pagamentoOnline: env.PAGAMENTO_ONLINE === "ligado" && temEmpresaPagamento(env),
    // últimos 8 números, como o aviso do painel: o mesmo WhatsApp com ou sem o 9 ou o 55 conta como o mesmo (29/12)
    jaComprou: async (tel) => !!(await env.DB.prepare("SELECT 1 FROM pedidos p JOIN clientes c ON c.id=p.cliente_id WHERE substr(c.telefone,-8)=? AND (p.pagamento_status='pago' OR p.situacao IN ('separando','saiu_entrega','postado','em_transito','pronto_retirada','entregue','retirado')) LIMIT 1").bind(String(tel).replace(/\D/g, "").slice(-8)).first()),
    cupomDoCliente: (code, tel) => cupomEDoCliente(env, code, tel),
    usosCupom: async (code) => (await env.DB.prepare("SELECT COUNT(*) AS n FROM cupom_usos WHERE cupom=?").bind(code).first<{ n: number }>())?.n ?? 0,
    coordsCep: async (cep) => { const l = await linhaDoCep(env, cep); return l?.lat != null ? { lat: l.lat, lng: l.lng! } : null; },
  };
}

/** Catálogo como o site vê, mas com o estoque já descontando reservas de outros pedidos. */
async function catalogoDisponivel(env: Env) {
  const d = await exportar(env);
  const res = (await env.DB.prepare("SELECT id, reservado FROM produtos WHERE reservado>0").all<Raw>()).results;
  const resV = (await env.DB.prepare("SELECT produto_id, rotulo, reservado FROM variacoes WHERE reservado>0").all<Raw>()).results;
  for (const p of d.produtos) {
    const r = res.find((x) => x.id === p.id); if (r && p.st != null) p.st = p.st - r.reservado;
    for (const v of p.v ?? []) { const rv = resV.find((x) => x.produto_id === p.id && x.rotulo === v.l); if (rv && v.st != null) v.st = v.st - rv.reservado; }
  }
  return d;
}

export interface EntradaPedido extends PedidoEntrada { name: string; online?: boolean; address?: Raw; note?: string; typedCoupon?: string; cpf?: string; clube?: Raw }

/** Chave de idempotência enviada pelo site (cabeçalho Idempotency-Key). Formato livre, 8–100 caracteres seguros. */
export function chaveIdempotencia(v: string | null) {
  if (v == null || v === "") return null;
  if (!/^[\w.:-]{8,100}$/.test(v)) throw new ErroUsuario("Chave do pedido inválida. Atualize a página e tente de novo.", 400);
  return v;
}
/** Se a chave já foi usada, devolve a resposta da 1ª vez (ou avisa que ainda está em andamento). */
export async function respostaRepetida(env: Env, chave: string | null): Promise<Raw | null> {
  if (!chave) return null;
  const r = await env.DB.prepare("SELECT pedido_id, resposta FROM pedido_chaves WHERE chave=?").bind(chave).first<Raw>();
  if (!r) return null;
  if (!r.resposta) throw new ErroUsuario("Seu pedido já está sendo registrado. Aguarde alguns segundos.", 409);
  return { ...JSON.parse(r.resposta), repetido: true };
}
export async function guardarResposta(env: Env, chave: string | null, resposta: Raw) {
  if (chave) await env.DB.prepare("UPDATE pedido_chaves SET resposta=? WHERE chave=?").bind(JSON.stringify(resposta), chave).run();
}

// Limites do pedido com pagamento online. Por IP é folgado porque celulares da mesma operadora dividem o mesmo IP.
export const LIMITE_PEDIDOS = { ipHora: 30, telefoneHora: 6, telefoneAbertos: 3 };
export type LimitesPedido = typeof LIMITE_PEDIDOS;
// Empresa que recebe cada forma de pagamento online (Fernando 28/12: Pix e cartão pela InfinitePay por enquanto; Asaas e
// Mercado Pago ficam prontos como opção no painel). Fica no KV (ajuste do servidor). `aviso`: a loja avisa, antes do botão,
// que o cliente vai pagar na página da empresa e depois volta (Fernando 28/12; sem a chave = ligado). `zap`: botão menor
// "Prefiro finalizar pelo WhatsApp" embaixo do Pagar, para a loja cobrar por lá (Fernando 28/12 15h34; sem a chave = ligado).
export const EMPRESAS_PAGAMENTO = ["infinitepay", "asaas", "mercadopago"] as const;
export type EmpresaPagamento = (typeof EMPRESAS_PAGAMENTO)[number];
export const EMPRESAS_PADRAO: { pix: EmpresaPagamento; cartao: EmpresaPagamento } = { pix: "infinitepay", cartao: "infinitepay" };
export async function empresasPagamento(env: Env): Promise<{ pix: EmpresaPagamento; cartao: EmpresaPagamento; aviso: boolean; zap: boolean }> {
  let v: Raw = null;
  try { v = JSON.parse((await env.KV.get("ajuste:empresasPagamento")) ?? "null"); } catch { /* padrão */ }
  const ok = (x: unknown): x is EmpresaPagamento => (EMPRESAS_PAGAMENTO as readonly string[]).includes(String(x));
  return { pix: ok(v?.pix) ? v.pix : EMPRESAS_PADRAO.pix, cartao: ok(v?.cartao) ? v.cartao : EMPRESAS_PADRAO.cartao, aviso: v?.aviso !== false, zap: v?.zap !== false };
}
/** Empresas prontas para pedido de cliente: InfinitePay com a chave; Asaas só na conta real (ASAAS_ENV=producao). */
export const empresasProntas = (env: Env): Record<EmpresaPagamento, boolean> => ({ infinitepay: !!env.INFINITEPAY_API_KEY, asaas: env.ASAAS_ENV === "producao" && !!env.ASAAS_API_KEY_PRODUCAO, mercadopago: !!env.MERCADOPAGO_ACCESS_TOKEN && !!env.MERCADOPAGO_PUBLIC_KEY });
/** Alguma empresa de pagamento online tem chave (para o pagamento poder ser ligado). */
export const temEmpresaPagamento = (env: Env) => !!env.INFINITEPAY_API_KEY || (!!env.MERCADOPAGO_ACCESS_TOKEN && !!env.MERCADOPAGO_PUBLIC_KEY) || !!(env.ASAAS_ENV === "producao" ? env.ASAAS_API_KEY_PRODUCAO : env.ASAAS_API_KEY);
export const FAIXA_LIMITES: Record<keyof LimitesPedido, [number, number]> = { ipHora: [5, 500], telefoneHora: [1, 50], telefoneAbertos: [1, 20] };
/** Limites do pedido online (Fernando ajusta em Configurar > Pedido e checkout). Fica no KV; valor fora da faixa = padrão. */
export async function limitesPedido(env: Env): Promise<LimitesPedido> {
  let v: Raw = null;
  try { v = JSON.parse((await env.KV.get("ajuste:limitesPedido")) ?? "null"); } catch { /* padrão */ }
  const out = { ...LIMITE_PEDIDOS };
  for (const k of Object.keys(FAIXA_LIMITES) as (keyof LimitesPedido)[]) {
    const n = Number(v?.[k]), [a, b] = FAIXA_LIMITES[k];
    if (Number.isInteger(n) && n >= a && n <= b) out[k] = n;
  }
  return out;
}
/** Conta mais um pedido desta rede na hora atual e devolve quantos já foram. */
export async function contarPorRede(env: Env, tipo: string, ip: string) {
  const rede = ip.includes(":") ? ip.split(":").slice(0, 4).join(":") : ip; // IPv6: a casa inteira conta como um
  return (await env.DB.prepare("INSERT INTO tentativas_login (chave, falhas, bloqueado_ate) VALUES (?,1,NULL) ON CONFLICT(chave) DO UPDATE SET falhas=falhas+1 RETURNING falhas")
    .bind(`rl:${tipo}:${rede}:${agora().slice(0, 13)}`).first<{ falhas: number }>())?.falhas ?? 0;
}
export async function limitarPedidos(env: Env, ip: string, telefone: unknown) {
  const muitos = (m: string) => new ErroUsuario(m, 429);
  const L = await limitesPedido(env);
  if ((await contarPorRede(env, "pedido", ip)) > L.ipHora) throw muitos("Muitos pedidos agora. Tente de novo daqui a uma hora ou mande pelo WhatsApp.");
  const tel = soDigitos(telefone), sem55 = tel.length >= 12 && tel.startsWith("55") ? tel.slice(2) : tel;
  const r = await env.DB.prepare(`SELECT COALESCE(SUM(p.criado_em>?1),0) hora, COALESCE(SUM(p.reserva_ativa=1 AND p.controla_estoque=1 AND p.situacao IN ('aguardando_pagamento','novo')),0) abertos
    FROM pedidos p JOIN clientes c ON c.id=p.cliente_id WHERE c.telefone IN (?2,?3) AND p.teste=0`).bind(new Date(Date.now() - 3600_000).toISOString(), sem55, "55" + sem55).first<{ hora: number; abertos: number }>();
  if ((r?.abertos ?? 0) >= L.telefoneAbertos || (r?.hora ?? 0) >= L.telefoneHora) throw muitos("Você já tem pedidos em aberto. Fale com a loja pelo WhatsApp para continuar.");
}

const TENTATIVAS_NUMERO = 5;
export async function proximoNumero(env: Env) {
  const r = await env.DB.prepare("UPDATE contadores SET valor=MAX(valor, (SELECT COALESCE(MAX(numero),1000) FROM pedidos))+1 WHERE nome='pedido' RETURNING valor").first<{ valor: number }>();
  if (r) return r.valor;
  await env.DB.prepare("INSERT OR IGNORE INTO contadores (nome, valor) SELECT 'pedido', COALESCE(MAX(numero),1000) FROM pedidos").run();
  return proximoNumero(env);
}

export async function criarPedido(env: Env, inp: EntradaPedido, chave: string | null = null, opc: { teste?: boolean } = {}) {
  const nome = String(inp.name ?? "").trim().slice(0, 80);
  const tel = soDigitos(inp.phone);
  if (!nome) throw new ErroUsuario("Preencha seu nome.", 400, "name");
  if (tel.length < 10 || tel.length > 13) throw new ErroUsuario("Confira o WhatsApp com DDD.", 400, "phone");
  const dados = await catalogoDisponivel(env);
  if (!dados.produtos?.length) throw new ErroUsuario("A loja online está em manutenção. Mande o pedido pelo WhatsApp.", 503);
  const calc = await calcularPedido(dados, { ...inp, phone: tel, creditoClube: Number(inp.clube?.credito) || 0 }, contexto(env));
  await conferirCredito(env, inp.clube, tel, { produtos: calc.subtotalCents - calc.discountCents, comCupom: !!(inp.typedCoupon || inp.couponCode), leveMais: calc.leveMais });
  if (inp.delivery === "entrega" && calc.shippingStatus === "to-confirm" && inp.online) throw new ErroUsuario("O frete pro seu endereço é combinado pelo WhatsApp. Mande o pedido por lá.");
  // Fernando (22/12): com o pagamento online ligado, não há cartão na maquininha (nem na retirada); cartão só pelo site.
  if (((env.PAGAMENTO_ONLINE === "ligado" && temEmpresaPagamento(env)) || opc.teste) && inp.paymentMethod === "cartao" && !inp.online)
    throw new ErroUsuario("O cartão é pago pelo site. Escolha Cartão de crédito.", 400, "paymentMethod");
  const online = !!inp.online && inp.paymentMethod !== "dinheiro";
  const t = agora();
  const expira = new Date(Date.now() + (online ? RESERVA_ONLINE_MIN * 60_000 : (await horasReservaWhatsapp(env)) * 3600_000)).toISOString();
  // cliente (um por telefone)
  await env.DB.prepare("INSERT INTO clientes (telefone, nome, criado_em) VALUES (?,?,?) ON CONFLICT(telefone) DO NOTHING").bind(tel, nome, t).run();
  const cli = await env.DB.prepare("SELECT id FROM clientes WHERE telefone=?").bind(tel).first<{ id: number }>();
  if (inp.cpf) await guardarCpf(env, cli!.id, inp.cpf);
  // Número sequencial vem de um contador atômico (auditoria 21/12: antes era MAX+1 e dois pedidos simultâneos
  // pegavam o mesmo número; o cliente via "acabou o último item"). Se o número já existir (pedido inserido à mão),
  // o UNIQUE do banco barra e tenta o próximo.
  const digitado = cupomDigitado(inp.typedCoupon || inp.couponCode);
  const skusDe = (id: number) => { const p = dados.produtos.find((x: Raw) => x.id === id); return [p?.sku, ...(p?.v ?? []).map((v: Raw) => v.sku)]; };
  const baseCupom = digitado ? baseDoCupom(cupomDe(dados.config.cupons, digitado), calc.linhas.map((l) => ({ skus: skusDe(l.productId), total: l.unit * l.qty })),
    { desconto: calc.discountCents, pix: calc.pixDiscountCents, aplicado: calc.couponCode === digitado }) : null;
  for (let tentativa = 1; ; tentativa++) {
    const num = await proximoNumero(env);
    try {
      const p = await gravarPedido(env, { num, cli: cli!.id, online, inp, calc, expira, t, chave, baseCupom, teste: !!opc.teste });
      const k = await clubeNoPedido(env, inp.clube, { id: p.id, telefone: tel, nome, cpf: inp.cpf, subtotal: calc.subtotalCents, desconto: calc.discountCents, pix: calc.pixDiscountCents,
        cupom: digitado, leveMais: calc.leveMais, itens: calc.linhas.map((l) => ({ skus: skusDe(l.productId), total: l.unit * l.qty })) });
      // dois pedidos ao mesmo tempo com o mesmo crédito: este não pode ser cobrado com desconto que não existe
      if (calc.creditoClubeCents > 0 && k?.credito !== calc.creditoClubeCents) {
        await mudarSituacao(env, p.id, "cancelado", "sistema", { nota: "Crédito do clube já usado em outro pedido" });
        if (chave) await env.DB.prepare("DELETE FROM pedido_chaves WHERE chave=?").bind(chave).run();
        throw new ErroUsuario("Seu crédito do clube já foi usado em outro pedido. Atualize a página e confira o total.", 409, "clube");
      }
      return p;
    }
    catch (e: any) {
      const msg = String(e?.message ?? e);
      // mesma chave chegando duas vezes ao mesmo tempo: só uma grava; a outra é avisada (repetição depois disso devolve a 1ª resposta)
      if (chave && /UNIQUE constraint failed: pedido_chaves/.test(msg)) throw new ErroUsuario("Seu pedido já está sendo registrado. Aguarde alguns segundos.", 409);
      if (/UNIQUE constraint failed: pedidos\.(numero|id)/.test(msg) && tentativa < TENTATIVAS_NUMERO) continue;
      if (/CHECK constraint/.test(msg)) throw new ErroUsuario("Alguém acabou de comprar o último item. Atualize o carrinho e tente de novo.", 409);
      throw e;
    }
  }
}

async function gravarPedido(env: Env, a: { num: number; cli: number; online: boolean; inp: EntradaPedido; calc: Awaited<ReturnType<typeof calcularPedido>>; expira: string; t: string; chave: string | null; baseCupom: number | null; teste?: boolean }) {
  const { num, online, inp, calc, expira, t } = a;
  const id = `DG${num}`;
  const st: D1PreparedStatement[] = [
    env.DB.prepare(`INSERT INTO pedidos (id, numero, cliente_id, situacao, pagamento_forma, parcelas, entrega, endereco, subtotal, desconto, cupom, cupom_digitado, base_cupom, desconto_pix, frete, total, observacao, reserva_expira_em, nome_pedido, criado_em, atualizado_em)
      VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)`).bind(id, num, a.cli, online ? "aguardando_pagamento" : "novo", inp.paymentMethod, calc.installments, inp.delivery,
      inp.address ? JSON.stringify(inp.address).slice(0, 2000) : null, calc.subtotalCents, calc.discountCents, calc.couponCode || null, cupomDigitado(inp.typedCoupon || inp.couponCode), a.baseCupom, calc.pixDiscountCents,
      calc.shippingFeeCents, calc.totalCents, String(inp.note ?? "").slice(0, 500) || null, expira, String(inp.name ?? "").trim().slice(0, 80), t, t),
    env.DB.prepare("INSERT INTO pedido_eventos (pedido_id, de, para, nota, por, em) VALUES (?,?,?,?,?,?)").bind(id, null, online ? "aguardando_pagamento" : "novo", online ? "Pedido com pagamento online" : "Pedido pelo WhatsApp", "cliente", t),
  ];
  calc.linhas.forEach((l, i) => {
    st.push(env.DB.prepare("INSERT INTO pedido_itens (pedido_id, linha, produto_id, variacao, sku, nome, quantidade, unitario) VALUES (?,?,?,?,?,?,?,?)").bind(id, i + 1, l.productId, l.flavor, l.sku, l.nome, l.qty, l.unit));
    // Reserva: o CHECK do banco (reservado <= estoque) derruba o lote inteiro se faltar estoque.
    // Pedido de teste (teste final de pagamento, 22/12): não reserva nem baixa estoque.
    if (!a.teste) st.push(l.flavor
      ? env.DB.prepare("UPDATE variacoes SET reservado=reservado+? WHERE produto_id=? AND rotulo=?").bind(l.qty, l.productId, l.flavor)
      : env.DB.prepare("UPDATE produtos SET reservado=reservado+? WHERE id=?").bind(l.qty, l.productId));
  });
  if (a.teste) st.push(env.DB.prepare("UPDATE pedidos SET teste=1, controla_estoque=0, reserva_ativa=0 WHERE id=?").bind(id));
  if (calc.creditoClubeCents > 0) st.push(env.DB.prepare("UPDATE pedidos SET credito_clube=? WHERE id=?").bind(calc.creditoClubeCents, id));
  if (a.chave) st.push(env.DB.prepare("INSERT INTO pedido_chaves (chave, pedido_id, criado_em) VALUES (?,?,?)").bind(a.chave, id, t));
  await env.DB.batch(st); // erros (estoque, número repetido, chave repetida) são tratados em criarPedido
  return { id, numero: num, situacao: online ? "aguardando_pagamento" : "novo", calc };
}

// Concorrência (auditoria 21/12): as instruções de estoque são preparadas antes do lote rodar. Duas mudanças ao
// mesmo tempo (dois cliques, painel + cron) podiam baixar ou devolver o estoque duas vezes. Cada instrução agora
// só age se o pedido ainda está na situação lida ("de") e se a reserva ainda está ativa, conferido DENTRO do lote.
const GUARDA = "EXISTS (SELECT 1 FROM pedidos WHERE id=?5 AND situacao=?6)";
const ATIVA = "(SELECT reserva_ativa FROM pedidos WHERE id=?5)";

function liberarReserva(env: Env, id: string, de: string, itens: Raw[]): D1PreparedStatement[] {
  return [...itens.map((i) => i.variacao
    ? env.DB.prepare(`UPDATE variacoes SET reservado=MAX(0,reservado-?1) WHERE produto_id=?2 AND rotulo=?3 AND ${ATIVA}=1 AND ${GUARDA}`).bind(i.quantidade, i.produto_id, i.variacao, 0, id, de)
    : env.DB.prepare(`UPDATE produtos SET reservado=MAX(0,reservado-?1) WHERE id=?2 AND ${ATIVA}=1 AND ${GUARDA}`).bind(i.quantidade, i.produto_id, 0, 0, id, de)),
    env.DB.prepare("UPDATE pedidos SET reserva_ativa=0 WHERE id=? AND situacao=?").bind(id, de)];
}
/** Baixa de estoque: tira do estoque e da reserva ao mesmo tempo (quando o pedido é confirmado). */
function baixarEstoque(env: Env, id: string, de: string, itens: Raw[]): D1PreparedStatement[] {
  // só tira da reserva se este pedido ainda está reservado (lido dentro do lote)
  return [...itens.map((i) => i.variacao
    ? env.DB.prepare(`UPDATE variacoes SET reservado=MAX(0,reservado-?1*${ATIVA}), estoque=CASE WHEN estoque IS NULL THEN NULL ELSE MAX(0,estoque-?1) END WHERE produto_id=?2 AND rotulo=?3 AND ${GUARDA}`).bind(i.quantidade, i.produto_id, i.variacao, 0, id, de)
    : env.DB.prepare(`UPDATE produtos SET reservado=MAX(0,reservado-?1*${ATIVA}), estoque=CASE WHEN estoque IS NULL THEN NULL ELSE MAX(0,estoque-?1) END WHERE id=?2 AND ${GUARDA}`).bind(i.quantidade, i.produto_id, 0, 0, id, de)),
    env.DB.prepare("UPDATE pedidos SET reserva_ativa=0 WHERE id=? AND situacao=?").bind(id, de)];
}
/** Cancelado depois de separado: o que foi baixado volta para a venda (decisão do Fernando, 28/12). */
function devolverEstoque(env: Env, id: string, de: string, itens: Raw[]): D1PreparedStatement[] {
  return itens.map((i) => i.variacao
    ? env.DB.prepare("UPDATE variacoes SET estoque=estoque+?1 WHERE produto_id=?2 AND rotulo=?3 AND estoque IS NOT NULL AND EXISTS (SELECT 1 FROM pedidos WHERE id=?4 AND situacao=?5)").bind(i.quantidade, i.produto_id, i.variacao, id, de)
    : env.DB.prepare("UPDATE produtos SET estoque=estoque+?1 WHERE id=?2 AND estoque IS NOT NULL AND EXISTS (SELECT 1 FROM pedidos WHERE id=?3 AND situacao=?4)").bind(i.quantidade, i.produto_id, id, de));
}
export const itensDoPedido = async (env: Env, id: string) => (await env.DB.prepare("SELECT produto_id, variacao, quantidade FROM pedido_itens WHERE pedido_id=?").bind(id).all<Raw>()).results;

export const TEM_RECEBIMENTO = "Este pedido tem recebimento registrado. Devolva o dinheiro e desfaça o recebimento no Financeiro antes de cancelar.";
export async function mudarSituacao(env: Env, id: string, para: string, por: string, extra: { rastreio?: string; nota?: string; sistema?: boolean; devolucao?: boolean; foraDaLoja?: boolean } = {}) {
  const p = await env.DB.prepare("SELECT * FROM pedidos WHERE id=?").bind(id).first<Raw>();
  if (!p) throw new ErroUsuario("Pedido não encontrado.", 404);
  const de = p.situacao;
  if (de === para) return { ok: true, igual: true };
  const regra = SITUACOES[de];
  if (!SITUACOES[para]) throw new ErroUsuario("Situação desconhecida.");
  const sistema = extra.sistema && ((de === "aguardando_pagamento" && (para === "pago" || para === "expirado")) || ((de === "postado" || de === "em_transito") && (para === "em_transito" || para === "entregue")));
  // devolução (28/12 e 29/12): cancelar o que já saiu da loja, só depois de alguém dizer se o produto voltou
  const devolucao = extra.devolucao === true && para === "cancelado" && EM_ANDAMENTO.includes(de);
  if (!sistema && !devolucao && !regra.vai.includes(para)) throw new ErroUsuario(`Não dá para ir de "${regra.nome}" para "${SITUACOES[para].nome}".`, 409);
  if (para === "postado" && !String(extra.rastreio ?? "").trim()) throw new ErroUsuario("Digite o código de rastreio para marcar como postado.", 400, "rastreio");
  if (para === "cancelado" && p.pagamento_status === "pago") throw new ErroUsuario("Esse pedido já foi pago. Devolva o dinheiro ao cliente e marque \"Devolvi o dinheiro\" no pedido antes de cancelar.", 409);
  // parte já recebida: cancelar deixaria dinheiro ativo em pedido cancelado (29/12)
  if (para === "cancelado" && (await env.DB.prepare("SELECT COALESCE(SUM(valor),0) AS v FROM recebimentos WHERE pedido_id=? AND desfeito_em IS NULL").bind(id).first<{ v: number }>())!.v > 0) throw new ErroUsuario(TEM_RECEBIMENTO, 409);
  const t = agora();
  const st: D1PreparedStatement[] = [];
  const baixou = EM_ANDAMENTO.includes(de);
  // pedido "espelho" do site (controla_estoque=0): o estoque é controlado fora do painel, então nada de reserva/baixa aqui
  const itens = p.controla_estoque === 0 ? [] : await itensDoPedido(env, id);
  if (p.controla_estoque !== 0) {
    if (para === "cancelado" || para === "expirado") {
      if (!baixou) st.push(...liberarReserva(env, id, de, itens));
      else if (!extra.foraDaLoja) st.push(...devolverEstoque(env, id, de, itens)); // com o cliente ainda: não volta para a venda
    }
    if (para === "separando" && !baixou) st.push(...baixarEstoque(env, id, de, itens));
  }
  st.push(env.DB.prepare("UPDATE pedidos SET situacao=?, rastreio=COALESCE(?, rastreio), reserva_expira_em=CASE WHEN ? IN ('separando','cancelado','expirado') THEN NULL ELSE reserva_expira_em END, pagamento_status=CASE WHEN ?='pago' THEN 'pago' WHEN ?='expirado' THEN 'expirado' ELSE pagamento_status END, atualizado_em=? WHERE id=? AND situacao=?")
    .bind(para, extra.rastreio?.trim() || null, para, para, para, t, id, de));
  // evento e uso do cupom só entram se a mudança acima realmente aconteceu (changes()=1 logo após o UPDATE do pedido)
  st.push(env.DB.prepare("INSERT INTO pedido_eventos (pedido_id, de, para, nota, por, em) SELECT ?,?,?,?,?,? WHERE changes()=1").bind(id, de, para, extra.nota ?? null, por, t));
  if ((para === "pago" || para === "separando") && p.cupom) st.push(env.DB.prepare("INSERT OR IGNORE INTO cupom_usos (cupom, pedido_id, telefone, em) SELECT ?, ?, telefone, ? FROM clientes WHERE id=? AND EXISTS (SELECT 1 FROM pedidos WHERE id=? AND situacao=? AND atualizado_em=?)").bind(p.cupom, id, t, p.cliente_id, id, para, t));
  let res: D1Result[];
  try { res = await env.DB.batch(st); }
  catch (e: any) {
    if (/CHECK constraint/.test(String(e?.message))) throw new ErroUsuario("Não há estoque livre para confirmar este pedido (outros pedidos já reservaram). Confira o estoque.", 409);
    throw e;
  }
  const mudou = res[st.length - ((para === "pago" || para === "separando") && p.cupom ? 3 : 2)]?.meta?.changes ?? 0;
  if (!mudou) throw new ErroUsuario("Este pedido acabou de ser alterado por outra pessoa ou pelo sistema. Atualize a tela e confira.", 409);
  if (!sistema) await auditar(env, por, "pedido", id, "situacao", { situacao: de }, { situacao: para });
  if (de === "aguardando_pagamento" && para === "pago") await avisarPagoEmDobro(env, id);
  if (de === "aguardando_pagamento") await resolverTroca(env, id, para).catch((e) => console.log("troca", id, String(e))); // nunca atrapalha o pagamento
  return { ok: true, de, para };
}

/** Cron: pedidos com reserva vencida e sem pagamento viram "expirado" e devolvem o estoque. */
/** `pagoLa`: antes de expirar um pedido online, confere na empresa de pagamento (true = pago ou sem resposta: não expira agora). */
export async function expirarReservas(env: Env, pagoLa?: (id: string) => Promise<boolean>) {
  const vencidos = (await env.DB.prepare("SELECT id, situacao FROM pedidos WHERE reserva_expira_em IS NOT NULL AND reserva_expira_em < ? AND situacao IN ('aguardando_pagamento','novo')").bind(agora()).all<Raw>()).results;
  for (const v of vencidos) {
    if (v.situacao === "aguardando_pagamento" && pagoLa && (await pagoLa(v.id).catch(() => true))) continue;
    if (v.situacao === "aguardando_pagamento") {
      // pago no mesmo instante (aviso chegando): não expira e segue para os outros
      try { await mudarSituacao(env, v.id, "expirado", "sistema", { sistema: true, nota: "Pagamento não feito no prazo" }); } catch (e) { console.log("expirar", v.id, e); }
      continue;
    }
    // Pedido pelo WhatsApp não é cancelado sozinho (regra comercial: decisão do Fernando); só devolve o estoque reservado.
    const horas = await horasReservaWhatsapp(env);
    await env.DB.batch([...liberarReserva(env, v.id, v.situacao, await itensDoPedido(env, v.id)),
      env.DB.prepare("UPDATE pedidos SET reserva_expira_em=NULL, atualizado_em=? WHERE id=? AND situacao=? AND reserva_expira_em IS NOT NULL").bind(agora(), v.id, v.situacao),
      env.DB.prepare("INSERT INTO pedido_eventos (pedido_id, de, para, nota, por, em) SELECT ?,?,?,?,?,? WHERE changes()=1").bind(v.id, v.situacao, v.situacao, `Reserva de estoque liberada após ${horas} h sem confirmação`, "sistema", agora())]);
  }
  return vencidos.length;
}

/** O aparelho que comprou guarda este código para mostrar o convite de avaliação (27/12). Vai só na criação do pedido, nunca na repetição; sem ele o pedido vale igual. */
const linkDoAparelho = (env: Env, id: string) => tokenAcompanhar(env, id).catch(() => undefined);

/**
 * O cliente finalizou em dinheiro, a tela não confirmou, e ele refez a compra de outro jeito: o pedido novo diz qual substitui.
 * Só vale para pedido direto (sem WhatsApp), com número e telefone, das últimas 2 horas. O antigo só sai DEPOIS que o novo está
 * garantido (gravado e, se for pago pelo site, com a página de pagamento aberta): se o novo falhar, a loja não perde a venda.
 */
/** A migração 0047 ainda não entrou no banco (a subida pula migrações quando ele está no limite diário). */
const semColuna = (e: unknown) => /no such column/i.test(String(e));
export type Troca = { antigos: { ref: string; tel: string }[]; creditos: CreditoSolto[] };
const doSite = (env: Env, x: { ref: string; tel: string }) => env.DB.prepare("SELECT p.id, p.numero, p.situacao, p.pagamento_status FROM pedidos p JOIN clientes c ON c.id=p.cliente_id WHERE p.ref_site=? AND c.telefone=? AND p.direto=1 AND p.criado_em>?")
  .bind(x.ref, x.tel, new Date(Date.now() - 2 * 3600_000).toISOString()).first<Raw>()
  .catch((e: unknown) => { if (semColuna(e)) return null; throw e; });
const antigosDe = (lista: unknown) => (Array.isArray(lista) ? lista.slice(0, 3) : []).map((x) => ({ ref: String(x?.ref ?? "").replace(/\D/g, "").slice(0, 12), tel: soDigitos(x?.phone) }))
  .filter((x) => x.ref && x.tel.length >= 10 && x.tel.length <= 13);
const refsTrocadas = (lista: unknown) => antigosDe(lista).map((x) => x.ref);
/** Antes de criar o novo: nada muda no antigo; só solta o crédito do clube, se o novo também usa. */
export async function prepararTroca(env: Env, lista: unknown, usaCredito: boolean): Promise<Troca> {
  const antigos = antigosDe(lista);
  const creditos: CreditoSolto[] = [];
  if (usaCredito) for (const x of antigos) {
    const p = await doSite(env, x), c = p?.situacao === "novo" ? await soltarCredito(env, p.id) : null;
    if (c) creditos.push(c);
  }
  return { antigos, creditos };
}
/** O novo não foi adiante (recusado, ou o pagamento não abriu): o antigo continua valendo, com o crédito, e a loja fica sabendo. */
export async function desfazerTroca(env: Env, tr: Troca, novoId: string | null, aviso = "") {
  if (novoId) await soltarCredito(env, novoId);
  for (const c of tr.creditos) await prenderCredito(env, c);
  if (aviso) for (const x of tr.antigos) {
    const p = await doSite(env, x);
    if (p?.situacao === "novo") await env.DB.prepare("UPDATE pedidos SET aviso=CASE WHEN COALESCE(aviso,'')='' THEN ?1 ELSE ?1||char(10)||aviso END WHERE id=?2 AND instr(COALESCE(aviso,''),?1)=0").bind(aviso, p.id).run();
  }
}
/** O novo está garantido: cancela o antigo, e o que chegar atrasado não entra. Se a loja já começou a separar, não mexe: o novo leva um aviso. */
export async function concluirTroca(env: Env, tr: Troca, novoId: string) {
  for (const x of tr.antigos) {
    // primeiro a chave (o que chegar daqui em diante já encontra o novo), depois o que já tinha entrado
    await env.DB.prepare("INSERT OR IGNORE INTO pedido_chaves (chave, pedido_id, criado_em) VALUES (?,?,?)").bind(`site:${x.ref}:${x.tel}`, novoId, agora()).run();
    const p = await doSite(env, x);
    if (!p || p.id === novoId || p.situacao === "cancelado") continue;
    const saiu = p.situacao === "novo" && p.pagamento_status !== "pago" && await mudarSituacao(env, p.id, "cancelado", "cliente", { nota: "A tela do cliente mostrou erro e ele refez a compra de outro jeito" }).then(() => true, () => false);
    if (!saiu) await env.DB.prepare("UPDATE pedidos SET aviso=CASE WHEN COALESCE(aviso,'')='' THEN ?1 ELSE ?1||char(10)||aviso END WHERE id=?2").bind(`Confira se é a mesma compra: o pedido nº ${p.numero}, em dinheiro, já estava em andamento.`, novoId).run();
  }
}
/** Cartão digitado na loja (Mercado Pago): a troca espera a resposta do cartão, até o prazo do pedido. */
export const guardarTroca = async (env: Env, tr: Troca, novoId: string) => { if (tr.antigos.length) await Est.put(env, `troca:${novoId}`, JSON.stringify(tr)); };
/** O pedido novo deixou de esperar o pagamento: pago = troca; expirado ou cancelado = o antigo continua valendo. */
async function resolverTroca(env: Env, novoId: string, para: string) {
  const v = await Est.get(env, `troca:${novoId}`);
  if (!v) return;
  const tr: Troca = JSON.parse(v);
  if (para === "pago") await concluirTroca(env, tr, novoId); else await desfazerTroca(env, tr, novoId, AVISO_TENTOU_PAGAR);
  await Est.delete(env, `troca:${novoId}`);
}
const porAviso = (env: Env, id: string, aviso: string) => env.DB.prepare("UPDATE pedidos SET aviso=CASE WHEN COALESCE(aviso,'')='' THEN ?1 ELSE ?1||char(10)||aviso END WHERE id=?2 AND instr(COALESCE(aviso,''),?1)=0").bind(aviso, id).run();
/**
 * O pedido novo refaz a compra de um pedido online sem pagamento confirmado (27/12). O Pix da InfinitePay não dá para conferir antes de
 * encerrar: se o cliente pagou, o aviso chega depois. Com os dois ligados, a loja fica sabendo nos dois pedidos e não cobra duas vezes.
 */
export async function ligarPedidos(env: Env, novoId: string, antigoId: string) {
  const a = await env.DB.prepare("SELECT numero, pagamento_forma, situacao FROM pedidos WHERE id=?").bind(antigoId).first<Raw>();
  if (!a || novoId === antigoId) return;
  await env.DB.batch([
    env.DB.prepare("UPDATE pedidos SET substitui=? WHERE id=?").bind(antigoId, novoId),
    env.DB.prepare("INSERT INTO pedido_eventos (pedido_id, de, para, nota, por, em) SELECT id, situacao, situacao, ?, 'sistema', ? FROM pedidos WHERE id=?")
      .bind(`Refaz a compra do pedido nº ${a.numero} (${a.pagamento_forma === "cartao" ? "cartão" : "Pix"} pelo site, sem confirmação de pagamento)`, agora(), novoId),
  ]);
  // o pagamento de algum dos anteriores pode ter chegado enquanto este era gravado, ou na tentativa do meio
  for (let id: string | null = antigoId, n = 0; id && n < 10; n++) {
    const p: Raw = await env.DB.prepare("SELECT pagamento_status, substitui FROM pedidos WHERE id=?").bind(id).first<Raw>();
    if (p?.pagamento_status === "pago") await avisarPagoEmDobro(env, id);
    id = p?.substitui ?? null;
  }
}
/** Entrou o pagamento de um pedido que o cliente já tinha refeito: avisa nos dois. Nunca atrapalha a confirmação do pagamento. */
export async function avisarPagoEmDobro(env: Env, pagoId: string) {
  try {
    let novo: Raw = null;
    for (let id = pagoId, n = 0; n < 10; n++) { // a última tentativa da mesma compra
      const p = await env.DB.prepare("SELECT id, numero, situacao, pagamento_status FROM pedidos WHERE substitui=? ORDER BY numero DESC LIMIT 1").bind(id).first<Raw>();
      if (!p) break;
      novo = p; id = p.id;
    }
    if (!novo || (["expirado", "cancelado"].includes(novo.situacao) && novo.pagamento_status !== "pago")) return; // ninguém mais vai cobrar
    const pago = await env.DB.prepare("SELECT numero, total FROM pedidos WHERE id=?").bind(pagoId).first<Raw>();
    await porAviso(env, novo.id, `NÃO COBRE sem conferir: o cliente já pagou ${reais(pago!.total)} pelo site no pedido nº ${pago!.numero}, da mesma compra. Se este também for pago, estorne um dos dois.`);
    await porAviso(env, pagoId, `Pago, mas o cliente refez esta compra no pedido nº ${novo.numero}. Entregue só um e não cobre os dois.`);
  } catch (e) { console.log("pago em dobro", pagoId, String(e)); }
}
type PagoLa = (id: string) => Promise<"pago" | "nao" | "erro" | "analise">;
/** Pedido online que o aparelho deixou aberto (ou já pagou). null = não há ou não é dele. `encerrado` = já não espera pagamento. */
async function pedidoOnlineAberto(env: Env, ant: Raw, pagoLa?: PagoLa) {
  if (typeof ant?.id !== "string" || typeof ant.c !== "string" || ant.c.length < 16) return null;
  const p = await env.DB.prepare("SELECT id, numero, situacao, pagamento_status, total, acompanhar_token, asaas_checkout_id FROM pedidos WHERE id=? AND teste=0").bind(ant.id).first<Raw>();
  if (!p?.acompanhar_token || !iguaisSeguro(ant.c, p.acompanhar_token)) return null;
  const x = { id: p.id as string, numero: p.numero as number, total: p.total as number, pago: p.pagamento_status === "pago", duvida: false, analise: false, encerrado: p.situacao !== "aguardando_pagamento",
    linkAberto: !p.asaas_checkout_id && !(await Est.get(env, `mp:usou:${p.id}`)) }; // InfinitePay: a página dela não fecha e não dá para conferir antes
  if (x.pago || x.encerrado) return x;
  const la = pagoLa ? await pagoLa(p.id).catch(() => "erro" as const) : "nao";
  return { ...x, pago: la === "pago", duvida: la === "erro" || la === "analise", analise: la === "analise" };
}
export const AVISO_TENTOU_PAGAR = "Chame o cliente: depois deste pedido ele tentou pagar pelo site e não conseguiu.";

const AVISO_DIRETO = "Chame o cliente: este pedido veio direto do site, sem mensagem no WhatsApp.";
const AVISO_ERRO = "Confirme com o cliente: a tela dele mostrou um erro ao enviar, e ele pode achar que o pedido não chegou.";
const reais = (c: number) => (c / 100).toLocaleString("pt-BR", { style: "currency", currency: "BRL" }).replace(/\u00a0/g, " ");
/**
 * Pedido em dinheiro que NÃO passa pelo WhatsApp (Fernando, 26/12): ninguém mandou mensagem, então o painel precisa dizer tudo.
 * Se a loja não recebe em dinheiro ali, recusa: a tela do cliente oferece o WhatsApp.
 */
async function conferirDireto(env: Env, b: Raw, entrega: "entrega" | "retirada", tel: string, ip: string): Promise<string> {
  // sem as colunas da 0047 a compra refeita não cancelaria este pedido: a loja oferece o WhatsApp até a migração entrar
  await env.DB.prepare("SELECT direto, substitui FROM pedidos LIMIT 0").all().catch((e: unknown) => { throw semColuna(e) ? new ErroUsuario("Não deu para receber o pedido direto agora. Mande pelo WhatsApp.", 503) : e; });
  await limitarPedidos(env, ip, tel);
  const pag = await env.DB.prepare("SELECT valor FROM config WHERE chave='pagamento'").first<{ valor: string }>();
  if (pag && !dinheiroOnde(JSON.parse(pag.valor), !!contexto(env).pagamentoOnline)[entrega]) throw new ErroUsuario(`A loja não recebe em dinheiro na ${entrega}. Mande o pedido pelo WhatsApp.`, 400, "paymentMethod");
  return [b.unconfirmed === true ? AVISO_ERRO : AVISO_DIRETO,
    b.freightToConfirm === true ? "Combine o frete: este endereço ficou sem valor de entrega." : ""].filter(Boolean).join("\n");
}

/**
 * Pedido feito no site e mandado pelo WhatsApp: o site manda uma cópia para o painel (22/12).
 * Os valores gravados são os que o cliente viu na mensagem; o servidor refaz a conta e deixa um aviso se não bater (conferir-pedido.ts).
 * Não reserva nem baixa estoque (controla_estoque=0) e não cobra nada: é o registro do que chegou no WhatsApp.
 * Repetição (mesmo número do site + mesmo telefone) devolve o pedido já registrado; quem garante é a chave única no banco.
 */
/** `pagoLa`: confere na empresa de pagamento se o pedido online que este substitui já foi pago ("erro" = não deu para saber; "analise" = o cartão ainda pode ser aprovado).
 *  `fecharPagina`: fecha a página de pagamento do pedido encerrado, para ela não aceitar mais pagamento. */
export async function registrarPedidoSite(env: Env, b: Raw, ip: string, pagoLa?: PagoLa, fecharPagina?: (id: string) => Promise<unknown>) {
  const nome = String(b.name ?? "").trim().slice(0, 80);
  const tel = soDigitos(b.phone);
  const ref = String(b.ref ?? "").replace(/\D/g, "").slice(0, 12);
  if (!nome) throw new ErroUsuario("Falta o nome.", 400, "name");
  if (tel.length < 10 || tel.length > 13) throw new ErroUsuario("Telefone inválido.", 400, "phone");
  if (!ref) throw new ErroUsuario("Falta o número do pedido.", 400, "ref");
  const inteiro = (v: unknown, max = 100_000_000) => { const n = Number(v); if (!Number.isInteger(n) || n < 0 || n > max) throw new ErroUsuario("Valores inválidos."); return n; };
  if (!Array.isArray(b.items) || !b.items.length || b.items.length > 60) throw new ErroUsuario("Itens inválidos.");
  const itens = b.items.map((i: Raw) => ({ produto_id: inteiro(i.productId, 10_000_000), variacao: i.flavor ? String(i.flavor).slice(0, 80) : null, nome: String(i.name ?? "").slice(0, 160),
    sku: i.sku ? String(i.sku).slice(0, 40) : null, quantidade: Math.max(1, inteiro(i.qty, 999)), unitario: inteiro(i.unitCents) }));
  const valores = { subtotal: inteiro(b.subtotalCents), desconto: inteiro(b.discountCents), pix: inteiro(b.pixDiscountCents), frete: inteiro(b.shippingFeeCents), total: inteiro(b.totalCents), clube: inteiro(b.clube?.credito ?? 0) };
  const forma = ["pix", "cartao", "dinheiro"].includes(b.paymentMethod) ? b.paymentMethod : "pix";
  const entrega = b.delivery === "entrega" ? "entrega" : "retirada";
  // só para mostrar e imprimir: valor estranho vira "não informado", nunca recusa o pedido
  const tr = Number(b.changeForCents ?? 0), troco = forma === "dinheiro" && "changeForCents" in b && Number.isInteger(tr) && tr >= 0 && tr <= 100_000_000 ? tr : null;
  const freteAConfirmar = entrega === "entrega" && b.freightToConfirm === true && valores.frete === 0;
  const registrado = async () => {
    const ja = await env.DB.prepare("SELECT p.id, p.numero FROM pedidos p JOIN clientes c ON c.id=p.cliente_id WHERE p.ref_site=? AND c.telefone=?").bind(ref, tel).first<Raw>()
      ?? await env.DB.prepare("SELECT p.id, p.numero FROM pedido_chaves k JOIN pedidos p ON p.id=k.pedido_id WHERE k.chave=?").bind(`site:${ref}:${tel}`).first<Raw>(); // trocado por outro
    return ja && { ok: true, id: ja.id, numero: ja.numero, repetido: true };
  };
  const repetido = await registrado();
  if (repetido) {
    // gravou, mas a resposta demorou e a tela do cliente desistiu
    if (b.direct === true && b.unconfirmed === true) await env.DB.prepare("UPDATE pedidos SET aviso=REPLACE(aviso,?,?) WHERE id=? AND direto=1 AND situacao='novo'").bind(AVISO_DIRETO, AVISO_ERRO, repetido.id).run().catch((e: unknown) => console.log("aviso do pedido repetido", String(e))); // o pedido já está gravado
    return repetido;
  }
  const direto = b.direct === true && forma === "dinheiro";
  // O cliente abriu o Pix ou o cartão no site, desistiu e fez a mesma compra em dinheiro ou pelo WhatsApp: encerra o pedido online
  // DESTE aparelho (número e código que ele guardou), para não segurar o estoque nem ser pago duas vezes.
  const ant = await pedidoOnlineAberto(env, b.anterior, pagoLa);
  if (ant?.pago && direto) { // já estava pago: não existe pedido em dinheiro
    await concluirTroca(env, await prepararTroca(env, b.substitui, false), ant.id).catch((e) => console.log("troca", String(e)));
    return { ok: true, id: ant.id, numero: ant.numero, jaPago: true, totalCents: ant.total };
  }
  const chamar = direto ? await conferirDireto(env, b, entrega, tel, ip) : "";
  // limite contra abuso: 30 pedidos por hora por IP (a repetição do mesmo pedido não conta)
  if (!direto && (await contarPorRede(env, "site", ip)) > 30) throw new ErroUsuario("Muitos pedidos seguidos. Tente de novo mais tarde.", 429);
  // nomes do próprio catálogo quando o produto existe (não confia no texto do navegador para isso)
  const ids = [...new Set(itens.map((i: Raw) => i.produto_id))];
  const cat = ids.length ? (await env.DB.prepare(`SELECT id, nome, sku FROM produtos WHERE id IN (${ids.map(() => "?").join(",")})`).bind(...ids).all<Raw>()).results : [];
  for (const i of itens) { const c = cat.find((x) => x.id === i.produto_id); if (c) { i.nome = c.nome; i.sku = i.sku ?? c.sku; } if (!i.nome) i.nome = "Produto " + i.produto_id; }
  const digitado = cupomDigitado(b.typedCoupon || b.couponCode);
  const cfgCupons = digitado ? await env.DB.prepare("SELECT valor FROM config WHERE chave='cupons'").first<{ valor: string }>() : null;
  const baseCupom = digitado ? baseDoCupom(cupomDe(cfgCupons ? JSON.parse(cfgCupons.valor) : [], digitado),
    itens.map((i: Raw) => ({ skus: [i.sku, cat.find((x) => x.id === i.produto_id)?.sku], total: i.unitario * i.quantidade })),
    { desconto: valores.desconto, pix: valores.pix, aplicado: cupomDigitado(b.couponCode) === digitado }) : null;
  const t = agora();
  const email = /^[^\s@]{1,64}@[^\s@]{1,190}\.[^\s@]{2,}$/.test(String(b.email ?? "").trim()) ? String(b.email).trim().toLowerCase() : null;
  const antes = await env.DB.prepare("SELECT nome, email FROM clientes WHERE telefone=?").bind(tel).first<{ nome: string | null; email: string | null }>();
  await env.DB.prepare("INSERT INTO clientes (telefone, nome, email, criado_em, primeira_compra_em) VALUES (?,?,?,?,?) ON CONFLICT(telefone) DO UPDATE SET email=COALESCE(clientes.email, excluded.email)").bind(tel, nome, email, t, t).run();
  const cli = await env.DB.prepare("SELECT id FROM clientes WHERE telefone=?").bind(tel).first<{ id: number }>();
  if (b.cpf) await guardarCpf(env, cli!.id, b.cpf);
  const end = entrega === "entrega" && b.address && typeof b.address === "object" ? JSON.stringify(b.address).slice(0, 2000) : null;
  const usado = valores.desconto > 0 && cupomDigitado(b.couponCode) === digitado && digitado ? cupomDe(cfgCupons ? JSON.parse(cfgCupons.valor) : [], digitado) : null; // só o cupom que deu desconto
  const obs = String(b.notes ?? "").trim().slice(0, 500) || null; // o troco vai na coluna dele (troco_para)
  const avisoAnt = !ant ? "" : ant.pago ? `Este cliente já pagou o pedido nº ${ant.numero} pelo site. Confira se é a mesma compra antes de cobrar.`
    : ant.analise ? `Confira antes de cobrar: o pedido nº ${ant.numero}, da mesma compra, está com o pagamento do cartão em análise. Se for aprovado, não cobre este.`
    : ant.duvida ? `Confira se é a mesma compra: o pedido nº ${ant.numero} estava com o pagamento aberto no site, e não deu para saber se foi pago.`
    : ant.linkAberto ? `Confira antes de cobrar: o cliente abriu o pagamento do pedido nº ${ant.numero} (${reais(ant.total)}) no site, da mesma compra, e voltou sem confirmação. O link ainda pode ser pago; se cair, o aviso aparece aqui.` : "";
  const aviso = [avisoAnt, chamar, await conferirValor(env, { ...b, paymentMethod: forma, delivery: entrega }, valores, tel, contexto(env)), conferirCadastro(antes, nome, email), await conferirPrimeiraCompra(env, usado, tel, { id: ant?.id, refs: refsTrocadas(b.substitui) }), await conferirPessoal(env, usado, tel), conferirAtraso(b.atraso)].filter(Boolean).join("\n") || null;
  const troca = await prepararTroca(env, b.substitui, valores.clube > 0);
  const encerrar = ant && !ant.pago && !ant.duvida && !ant.encerrado ? ant : null;
  if (encerrar && valores.clube > 0) { const c = await soltarCredito(env, encerrar.id); if (c) troca.creditos.push(c); }
  for (let tentativa = 1; ; tentativa++) {
    const num = await proximoNumero(env), id = `DG${num}`;
    try {
      await env.DB.batch([
        env.DB.prepare(`INSERT INTO pedidos (id, numero, cliente_id, situacao, pagamento_forma, parcelas, entrega, endereco, subtotal, desconto, cupom, cupom_digitado, base_cupom, desconto_pix, frete, total, observacao,
          reserva_expira_em, reserva_ativa, controla_estoque, ref_site, aviso, nome_pedido, criado_em, atualizado_em) VALUES (?,?,?,'novo',?,?,?,?,?,?,?,?,?,?,?,?,?,NULL,0,0,?,?,?,?,?)`)
          .bind(id, num, cli!.id, forma, Math.min(12, Math.max(1, Number(b.installments) || 1)), entrega, end, valores.subtotal, valores.desconto, b.couponCode ? String(b.couponCode).slice(0, 30) : null, digitado, baseCupom,
            valores.pix, valores.frete, valores.total, obs, ref, aviso, nome, t, t),
        ...(direto ? [env.DB.prepare("UPDATE pedidos SET direto=1 WHERE id=?").bind(id)] : []),
        env.DB.prepare("INSERT INTO pedido_chaves (chave, pedido_id, criado_em) VALUES (?,?,?)").bind(`site:${ref}:${tel}`, id, t),
        ...itens.map((i: Raw, k: number) => env.DB.prepare("INSERT INTO pedido_itens (pedido_id, linha, produto_id, variacao, sku, nome, quantidade, unitario) VALUES (?,?,?,?,?,?,?,?)")
          .bind(id, k + 1, i.produto_id, i.variacao, i.sku, i.nome, i.quantidade, i.unitario)),
        env.DB.prepare("INSERT INTO pedido_eventos (pedido_id, de, para, nota, por, em) VALUES (?,?,?,?,?,?)").bind(id, null, "novo", `Pedido do site ${direto ? "em dinheiro, direto para o painel" : "pelo WhatsApp"} (nº ${ref})`, "cliente", t),
        ...(valores.clube > 0 ? [env.DB.prepare("UPDATE pedidos SET credito_clube=? WHERE id=?").bind(valores.clube, id)] : []),
      ]);
      // fora do lote: se a migração 0065 ainda não entrou no banco, o pedido fica gravado do mesmo jeito, só sem estes dois dados
      if (troco !== null || freteAConfirmar) await env.DB.prepare("UPDATE pedidos SET troco_para=?, frete_a_confirmar=? WHERE id=?").bind(troco, freteAConfirmar ? 1 : 0, id).run()
        .catch((e: unknown) => console.log("troco e frete do pedido", id, String(e).slice(0, 200)));
      await clubeNoPedido(env, b.clube, { id, telefone: tel, nome, cpf: b.cpf, subtotal: valores.subtotal, desconto: valores.desconto, pix: valores.pix, cupom: digitado, leveMais: b.clube?.leveMais === true,
        itens: itens.map((i: Raw) => ({ skus: [i.sku, cat.find((x) => x.id === i.produto_id)?.sku], total: i.unitario * i.quantidade })) });
      if (encerrar) await mudarSituacao(env, encerrar.id, "expirado", "sistema", { sistema: true, nota: `Cliente refez a compra ${direto ? "em dinheiro" : "pelo WhatsApp"} (pedido nº ${num})` }).then(() => fecharPagina?.(encerrar.id)).catch(async (e) => {
        console.log("anterior", encerrar.id, String(e)); // foi pago neste instante
        await env.DB.prepare("UPDATE pedidos SET aviso=?1||CASE WHEN COALESCE(aviso,'')='' THEN '' ELSE char(10)||aviso END WHERE id=?2").bind(`Confira antes de cobrar: o pedido nº ${encerrar.numero}, da mesma compra, pode ter sido pago pelo site agora.`, id).run().catch(() => {});
      });
      if (ant && !ant.pago) await ligarPedidos(env, id, ant.id).catch((e) => console.log("ligar", String(e)));
      await concluirTroca(env, troca, id).catch((e) => console.log("troca", String(e))); // o pedido já está gravado: o cliente não pode ver erro
      return { ok: true, id, numero: num, c: await linkDoAparelho(env, id) };
    } catch (e: any) {
      // o mesmo pedido chegou duas vezes ao mesmo tempo: só um grava, os outros recebem o que ficou
      if (/UNIQUE constraint failed: pedido_chaves/.test(String(e?.message))) { const r = await registrado(); if (r) return r; }
      if (/UNIQUE constraint failed: pedidos\.(numero|id)/.test(String(e?.message)) && tentativa < TENTATIVAS_NUMERO) continue;
      await desfazerTroca(env, troca, null);
      throw e;
    }
  }
}

// Funil do pagamento online (Fernando 28/12: medir quantos chegam ao pagamento e quantos pagam). A loja avisa uma vez por
// visita quando o cliente está na etapa Pagamento com Pix ou cartão escolhido (pagamento online ligado); o resto sai dos pedidos.
const diaRecife = (ms = Date.now()) => new Date(ms - 3 * 3600_000).toISOString().slice(0, 10);
// Contador no D1, somado num comando só (dois clientes juntos não se perdem; o KV tem cota pequena de gravação), e no máximo
// 20 por hora por rede (supervisor, 28/12).
export async function contarChegadaPagamento(env: Env, ip: string, etapa: "pagamento" | "whatsapp" = "pagamento") {
  if ((await contarPorRede(env, "funil", ip)) > 20) return;
  await env.DB.prepare("INSERT INTO tentativas_login (chave, falhas, bloqueado_ate) VALUES (?,1,NULL) ON CONFLICT(chave) DO UPDATE SET falhas=falhas+1").bind(`funil:${etapa}:${diaRecife()}`).run();
}
export async function funilPagamento(env: Env, dias: number) {
  const hoje = Date.now(), lista = Array.from({ length: dias }, (_, i) => diaRecife(hoje - i * 86400_000));
  const ch = await env.DB.prepare(`SELECT COALESCE(SUM(falhas),0) n FROM tentativas_login WHERE chave IN (${lista.map(() => "?").join(",")})`).bind(...lista.map((d) => `funil:pagamento:${d}`)).first<{ n: number }>();
  const chegaram = Number(ch?.n ?? 0);
  // 28/12 (supervisor): quem tocou em "Prefiro finalizar pelo WhatsApp" conta à parte, não como "chegou e não pagou"
  const zp = await env.DB.prepare(`SELECT COALESCE(SUM(falhas),0) n FROM tentativas_login WHERE chave IN (${lista.map(() => "?").join(",")})`).bind(...lista.map((d) => `funil:whatsapp:${d}`)).first<{ n: number }>();
  const desde = new Date(Date.parse(lista[lista.length - 1] + "T03:00:00.000Z")).toISOString();
  const r = await env.DB.prepare(`SELECT COUNT(*) abriram, COUNT(DISTINCT cliente_id) clientes,
      COUNT(DISTINCT CASE WHEN pagamento_status IN ('pago','estornado') THEN id END) pagaram,
      COALESCE(SUM(CASE WHEN pagamento_status IN ('pago','estornado') THEN total END),0) valor
    FROM pedidos p WHERE teste=0 AND criado_em>=? AND EXISTS (SELECT 1 FROM pedido_eventos e WHERE e.pedido_id=p.id AND e.de IS NULL AND e.para='aguardando_pagamento')`).bind(desde).first<Raw>();
  return { dias, desde: lista[lista.length - 1], chegaram, whatsapp: Number(zp?.n ?? 0), abriram: Number(r?.abriram ?? 0), clientes: Number(r?.clientes ?? 0), pagaram: Number(r?.pagaram ?? 0), valorPagoCents: Number(r?.valor ?? 0) };
}
