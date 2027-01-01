import { anotarGasto, podeGastar, LIMITE_FUNDO, LIMITE_ESTOQUE } from "./gasto-d1";
import { porcoesDaLoja } from "./recompra";
import { guardarArte, lerArte, gravarFila } from "./envio-arte";
import { apurarJuntos, juntosDaLoja, juntosDoPainel } from "./junto";
import { criarLinkInfinitePay, conferirInfinitePay, avisoInfinitePay } from "./infinitepay";
import { criarPixMercadoPago, dadosCartaoMercadoPago, pagarCartaoMercadoPago, conferirPixDoPedido, avisoMercadoPago, pagoNoMercadoPago, cancelarPixMercadoPago } from "./mercadopago";
import { temEsquema } from "./esquema";
import { avaliacoesDaLoja, avaliacoesDoProduto, avaliar, convidar as convidarAvaliar, decidirAvaliacao, fotoAvaliacao, painelAvaliacoes, paraAvaliar, salvarRegrasAvaliacao, MAX_FOTO, MAX_FOTOS, pedirPorEmail, paginaSairAvaliacao, sairDosPedidos, testarConvite } from "./avaliacoes";
import { avisarPedidos, avisoDeTeste, esquecerAparelhosDoDono, ligarAparelho, marcaPedidos, removerAparelho, salvarTiposAviso, situacaoAvisos } from "./avisos";
import { aindaEsperam, avisePublico, cancelarAviso, limparAvise, marcarAvisado, paginaSair, painelAvise, pedirAviso, rodarAvise, salvarAjusteAvise, testarAviso } from "./aviseme";
import { Est } from "./estado-sync";
// Servidor da plataforma Dr. Giga. Rotas públicas (loja) e do painel (com login).
import { paginaInstalar } from "./instalar";
import { centralPrecos, lerPrecosAgora, custosVoltamAoOlist, mudarCentralPrecos, precosDoOlist, precosDoPar, salvarCusto, validarPreco } from "./precos";
import { PAGINA_CONVITE, aceitarConvite, convidar, linkNovo, listarEquipe, mudarVerCusto, soDono, tirarAcesso } from "./equipe";
import { custosDoPar, devolverCusto, estadoSemCusto, pareador, podeVerCusto } from "./custos";
import { limparRegistrosAntigos } from "./retencao";
import { SEM_DONO, marketplaceDaVenda } from "./olist-v2-clientes";
import { entregarCopia, confirmarCopia, ligarCopia, desligarCopia, situacaoCopia } from "./copia";
import { codigoDoDrive } from "./copia-drive";
import { registrarRastreio, salvarInfoRastreio } from "./rastreio";
import { tokenAcompanhar, acompanhar, fotoAcompanhar, verEntrega, marcarEntrega, entregaDoPedido, prepararEntrega, mensagensEntrega, salvarMensagensEntrega, MSG_PADRAO } from "./entrega";
import type { Env, Raw } from "./tipos";
import { ErroUsuario, json, cors, lerJson, agora, auditar, auditarVarios, iguaisSeguro } from "./util";
import { soltarCredito, apurarClube, aniversarioClube, cadastrarClube, contaClube, extratoClube, mudarMembro, novoMembro, painelClube, regrasPublicas, sairClube, salvarRegras, vistoClube } from "./clube";
import { criarDono, redefinirSenhaDono, entrar, sair, hashSessao, adminDaSessao, cookieSessao, type Admin } from "./auth";
import { listarRecebimentos, registrarRecebimento, marcarDevolvido, cobrarDeNovo, resolverAviso, desfazerRecebimento, combinarVencimento, clientesCompletos, lerEstado, gravarEstado, mudarEstado } from "./financeiro";
import { listarParceiros, padroesParceiro, salvarPadrao, salvarParceiro, ligarLink, completarCadastros, excluirParceiro, usarCredito, desfazerUso } from "./parceiros";
import { acessosParceiros, mudarAcesso, portaParceiro, entrarParceiro, cookieParceiro, sairParceiro, contaDoParceiro } from "./parceiro-acesso";
import { copiarDoSite, espelhoAtivo, situacaoEspelho } from "./espelho-site";
import { estadoLoja, situacaoManutencao, mudarManutencao, recusarSeManutencao } from "./manutencao";
import { criarPedidoTeste, marcarTeste, apagarPedidoTeste, apagarPedidosTeste, testeAsaas } from "./pedido-teste";
import { avisarLembretes, listarCrm, salvarCrm } from "./crm";
import { passoClientesOlist, situacaoClientesOlist } from "./olist-v2-clientes";
import { limiteOlist } from "./olist-v2";
import { escritaOlistV2, parOlistV2, passoComplementoOlist, codigosDoOlist } from "./olist-v2";
import { codigosDoPainel, salvarCodigos } from "./codigos";
import { passoOlistV2, conferirOlistV2, aplicarOlistV2, situacaoOlistV2, cronOlistV2, avisoEstoqueOlist, lerAvisoOlist, enderecoAvisoOlist } from "./olist-v2";
import { voltarEtapa, duplicarPedido, historicoDoPedido } from "./voltar-pedido";
import { EM_ANDAMENTO, prepararTroca, desfazerTroca, concluirTroca, guardarTroca, ligarPedidos, AVISO_TENTOU_PAGAR, criarPedido, registrarPedidoSite, mudarSituacao, expirarReservas, SITUACOES, horasReservaWhatsapp, chaveIdempotencia, respostaRepetida, guardarResposta, limitarPedidos, limitesPedido, FAIXA_LIMITES, LIMITE_PEDIDOS, empresasPagamento, EMPRESAS_PAGAMENTO, EMPRESAS_PADRAO, empresasProntas, contarChegadaPagamento, funilPagamento } from "./pedidos";
import { criarCheckout, webhookAsaas, pagamentoOnlineAtivo, pagoNoAsaas, cancelarCheckoutAsaas } from "./asaas";
import { linkConectar, retornoOAuth, sincronizarDoOlist, webhookOlist, tokenAcesso, chaveTokens } from "./olist";
import { provaOlistV3, origensPedidosV3 } from "./olist-v3-prova";
import { minutoOlistV3 } from "./olist-v3-varredura";
import { medirOlist } from "./olist-v3-medir";
import { andarCancelamentos, barrarSoAqui, cancelamentosAbertos, cancelarExiste, cancelarPedido, cancelarVenda, cfgCancelar, mudarCancelar, preverCancelar, resolverCancelar, situacaoCancelar } from "./cancelar-olist";
import { cadastrosDoPedido, enviarPedidosOlist, enviosDosPedidos, mudarPedidosOlist, opcoesPedidosOlist, pedidosOlistExiste, resolverEnvio, situacaoPedidosOlist } from "./olist-envio";
import { aprovarVendasOlist, resolverAprovacao } from "./olist-aprovar";
import { apagarChaveAssistente, criarChaveAssistente, mudarAssistente, portaAssistente, situacaoAssistente } from "./assistente";
import { linkMapa } from "./mapa";
import { mesclarCupons } from "./mesclar";
import { contarJanela, guardarContatoJanela, resultadoJanela } from "./janela";
import { criarPresente, lerPresente, salvarPresente } from "./presente-aniversario";
import { publicar, fotoExiste, cupomNoAr } from "./publicar";
import { chegouAoSite, conferirSiteNoAr, siteAtrasado } from "./site-no-ar";
import { ajustarEstoque, historicoEstoque, enviarPendentes, zerarAjusteLocal, mudarPromocao, mudarPromocoes, enviarPromosPendentes, desfazerPromoSoSite, resolverIncerto, listarIncertos } from "./estoque";
import { tipoVariacao } from "./tipo-variacao";
import { aceitarPedidoSenha, mandarLinkSenha, senhaNovaPeloLink, senhaPorEmail } from "./senha-email";
import { salvarVariacoes, fotoVariacao, guardarFoto, salvarFotos, fotosVistas } from "./variacoes";
import { empresasDevolvidas } from "./devolvidos";
import { validarCupons, validarFrete, validarPagamento, validarLetreiro, validarLoja, validarAparencia, validarBanners, validarBannersMeio, validarMarcas, validarTemas, validarCompreJunto, validarBusca, validarBotaoWhatsapp, validarRodape, validarJanelaDesconto, validarBeneficios, validarParcerias, validarObjetivos, validarProdutoPatch } from "./validar";

type Ctx = { env: Env; req: Request; url: URL; admin: Admin | null; ip: string; depois: (p: Promise<unknown>) => unknown };
const rota = (m: string, p: string) => (c: Ctx) => c.req.method === m && c.url.pathname === p;

/** Pedido online aberto: confere na empresa (Mercado Pago ou Asaas) se já foi pago antes de encerrar (27/12).
 *  InfinitePay não entra: o link dela só tem número de transação depois de pago (o aviso traz). */
async function pagoNaEmpresa(env: Env, id: string): Promise<"pago" | "nao" | "erro" | "analise"> {
  const mp = await pagoNoMercadoPago(env, id);
  if (mp !== "nao") return mp;
  return pagoNoAsaas(env, id);
}
async function configChave(env: Env, k: string) {
  const r = await env.DB.prepare("SELECT valor FROM config WHERE chave=?").bind(k).first<{ valor: string }>();
  return r ? JSON.parse(r.valor) : null;
}
async function gravarConfig(env: Env, k: string, v: unknown, por: string) {
  const antes = await configChave(env, k);
  await env.DB.prepare("INSERT INTO config (chave, valor, atualizado_em, atualizado_por) VALUES (?,?,?,?) ON CONFLICT(chave) DO UPDATE SET valor=excluded.valor, atualizado_em=excluded.atualizado_em, atualizado_por=excluded.atualizado_por").bind(k, JSON.stringify(v), agora(), por).run();
  await auditar(env, por, "config", k, "alterar", antes, v);
}

/** Grava os cupons e publica; se o site não aceitar, o banco volta como estava. */
async function trocarCupons(env: Env, lista: Raw[], por: string) {
  if (!env.GITHUB_TOKEN) throw new ErroUsuario("Para publicar no site falta a chave do GitHub (LOJA_GITHUB_TOKEN). Nada foi alterado.", 503);
  const antes = await configChave(env, "cupons");
  await gravarConfig(env, "cupons", validarCupons(lista), por);
  try { recusarConflito(await publicar(env, "aplicar", por, true)); }
  catch (e: any) {
    await gravarConfig(env, "cupons", antes, por + " (desfeito: não publicou)");
    await auditar(env, por, "site", "dados.json", "não publicou", null, { motivo: String(e?.message ?? e).slice(0, 500) }); // sem isso não dava para saber por quê
    throw e;
  }
}
function recusarConflito(r: { conflitos?: string[] }) {
  if (r.conflitos?.length) throw new ErroUsuario(`O site mudou por fora nestas partes: ${r.conflitos.slice(0, 5).join(", ")}. Atualize o painel e tente de novo.`, 409);
}

/** Lista completa para o painel: produto + sabores + categoria principal + foto (uma chamada só). */
async function produtosCompletos(env: Env, verCusto = false) {
  const [cod, ps, vs, cs, gs, fora, extras, par, central] = await Promise.all([
    codigosDoPainel(env),
    env.DB.prepare("SELECT id, sku, nome, marca, categoria, preco, preco_promo, preco_local, estoque, reservado, ativo, extra, ean FROM produtos ORDER BY ordem").all<Raw>(),
    env.DB.prepare("SELECT produto_id, rotulo, preco, estoque, reservado, ativo, sku, ean, json_extract(extra,'$.img') AS img FROM variacoes ORDER BY produto_id, ordem").all<Raw>(),
    env.DB.prepare("SELECT chave, nome, pai, json_extract(extra,'$.grupo') AS grupo, json_extract(extra,'$.marca') AS marca, json_extract(extra,'$.textoTipos') AS textoTipos FROM categorias ORDER BY ordem").all<Raw>(),
    env.DB.prepare("SELECT p.id, MAX(o.grade_tipo) AS g FROM produtos p JOIN olist_itens o ON o.codigo=p.sku WHERE o.grade_tipo IS NOT NULL GROUP BY p.id").all<Raw>(),
    Est.get(env, "olist2:fora"),
    configChave(env, "subcategoriasExtrasPorSku"),
    pareador(env), centralPrecos(env),
  ]);
  const noOlist = precosDoPar(par), custos = verCusto ? custosDoPar(par) : null; // quem não pode ver nem recebe o número
  const grade = new Map(gs.results.map((x) => [x.id, x.g as string]));
  const pai: Record<string, string> = {};
  for (const c of cs.results) if (c.pai) pai[c.chave] = c.pai;
  const porProduto: Record<number, Raw[]> = {};
  for (const v of vs.results) (porProduto[v.produto_id] ??= []).push({ rotulo: v.rotulo, estoque: v.estoque, reservado: v.reservado, ativo: v.ativo, sku: v.sku ?? null, ean: cod.de(v.produto_id, v.rotulo, v.ean), ...(v.preco != null ? { preco: v.preco } : {}), ...(v.img ? { img: v.img } : {}), ...(custos ? { custo: custos.de(v.produto_id, v.rotulo, v.sku) } : {}) });
  const itens = ps.results.map((p) => {
    let x: Raw = {};
    try { x = JSON.parse(p.extra || "{}"); } catch { /* produto sem extra */ }
    return { id: p.id, sku: p.sku, nome: p.nome, marca: p.marca, sub: p.categoria, extras: Array.isArray(extras?.[p.sku]) ? extras[p.sku] : [], cat: pai[p.categoria] ?? p.categoria, preco: p.preco, preco_promo: p.preco_promo, precoAqui: !!p.preco_local, precoOlist: noOlist(p.id, porProduto[p.id]),
      estoque: p.estoque, reservado: p.reservado, ativo: p.ativo, ean: cod.de(p.id, "", p.ean), img: x.img ?? null, fotos: Array.isArray(x.g) ? x.g : [], destaque: !!x.mv, semCat: !!x.pc, descricao: !!x.d, variacoes: porProduto[p.id] ?? [],
      tipo: porProduto[p.id] ? tipoVariacao(porProduto[p.id].map((v) => v.rotulo), grade.get(p.id), (pai[p.categoria] ?? p.categoria) === "acessorios") : null,
      ...(custos ? { custo: custos.de(p.id) } : {}) };
  });
  return { itens, precos: { central, lidoEm: await Est.get(env, "olist2:extraEm") }, categorias: cs.results, estoqueFora: JSON.parse(fora ?? "[]") };
}
/** Categorias em que um produto pode ficar: as subcategorias, e a principal que não tem nenhuma.
 *  Acessórios e Outros têm uma subcategoria com a mesma chave da principal: entram por ela. */
async function categoriasDeProduto(env: Env) {
  const l = (await env.DB.prepare("SELECT chave FROM categorias c WHERE c.pai<>'' OR NOT EXISTS (SELECT 1 FROM categorias s WHERE s.pai=c.chave)").all<{ chave: string }>()).results;
  return new Set(l.map((x) => x.chave));
}

/** Pedidos para o painel (os 300 mais recentes) já com itens, endereço e prazo da reserva: uma chamada só. */
async function pedidosCompletos(env: Env) {
  const lista = (extras: string) => env.DB.prepare(`SELECT p.id, p.numero, p.situacao, p.pagamento_forma, p.pagamento_status, p.parcelas, p.entrega, p.endereco, p.subtotal, p.desconto, p.cupom,
      p.desconto_pix, p.frete, p.total, p.observacao, p.rastreio, p.reserva_expira_em, p.reserva_ativa, p.controla_estoque, p.ref_site, p.vence_em, p.teste, p.criado_em, p.atualizado_em, p.credito_clube, CASE WHEN p.asaas_pagamento_id LIKE 'ip:%' THEN 'InfinitePay' WHEN p.asaas_pagamento_id LIKE 'mp:%' THEN 'Mercado Pago' WHEN p.asaas_pagamento_id IS NOT NULL THEN 'Asaas' END AS pago_empresa, ${extras}p.aviso, k.aviso AS clube_aviso, COALESCE(p.nome_pedido, c.nome) AS nome, c.telefone
      FROM pedidos p LEFT JOIN clientes c ON c.id=p.cliente_id LEFT JOIN clube_pedidos k ON k.pedido_id=p.id ORDER BY p.numero DESC LIMIT 300`).all<Raw>();
  const [ps, its] = await Promise.all([
    // a migração pode subir depois do código (0047, 0065, 0085): sai só a coluna que falta, e a lista abre do mesmo jeito
    (async () => {
      for (let cols = ["direto", "troco_para", "frete_a_confirmar", "prevista_em"]; ;) {
        try { return await lista(cols.map((c) => `p.${c}, `).join("")); }
        catch (e) {
          const falta = /no such column:\s*(?:p\.)?(\w+)/i.exec(String(e))?.[1];
          if (!falta || !cols.includes(falta)) throw e;
          cols = cols.filter((c) => c !== falta);
        }
      }
    })(),
    env.DB.prepare(`SELECT i.pedido_id, i.nome, i.variacao, i.sku, i.quantidade, i.unitario FROM pedido_itens i
      WHERE i.pedido_id IN (SELECT id FROM pedidos ORDER BY numero DESC LIMIT 300) ORDER BY i.pedido_id, i.linha`).all<Raw>(),
  ]);
  const porPedido: Record<string, Raw[]> = {};
  for (const i of its.results) (porPedido[i.pedido_id] ??= []).push(i);
  const site = ps.results.map((p) => ({ ...p, endereco: p.endereco ? JSON.parse(p.endereco) : null, itens: porPedido[p.id] ?? [] }));
  // cancelamento ligado ao Olist (28/12): mostra o que falta resolver. Cancelar vale em qualquer etapa (Fernando, 29/12):
  // o que já saiu da loja pergunta antes se o produto voltou
  const canc = await cancelamentosAbertos(env);
  for (const p of site as Raw[]) if (canc.has(p.id)) p.canc = canc.get(p.id);
  const envios = await enviosDosPedidos(env); // pedido do site -> Olist (28/12)
  for (const p of site as Raw[]) if (envios.has(p.id)) p.envio = envios.get(p.id);
  // tela nova de Pedidos (28/12): desde quando está na etapa, por que a entrega não deu certo, quando pagou e quando o dinheiro voltou
  const h = await historicoDosPedidos(env);
  for (const p of site as Raw[]) { const x = h.get(p.id); if (x) Object.assign(p, x.sit?.para === p.situacao ? { sit_em: x.sit.em, sit_nota: x.sit.nota, sit_por: x.sit.por } : {}, { pago_em: x.pago_em, devolvido_em: x.devolvido_em, devolvido_empresa: x.devolvido_empresa, devolvido_por: x.devolvido_por, atencao: x.atencao }); }
  const situacoes = Object.fromEntries(Object.entries(SITUACOES).map(([k, s]) => [k, EM_ANDAMENTO.includes(k) && !s.vai.includes("cancelado") ? { ...s, vai: [...s.vai, "cancelado"] } : s]));
  const olist = (await vendasOlist(env, site)).map((o) => canc.has("OL" + o.olist_id) ? { ...o, canc: canc.get("OL" + o.olist_id) } : o);
  return { itens: site, olist, situacoes, agora: agora() };
}
/** O que o histórico conta sobre cada pedido da lista: a última mudança de situação, o pagamento e a devolução. */
async function historicoDosPedidos(env: Env) {
  const ev = (await env.DB.prepare(`SELECT pedido_id, de, para, nota, COALESCE((SELECT nome FROM admins WHERE email=por), por) AS por, em FROM pedido_eventos WHERE pedido_id IN (SELECT id FROM pedidos ORDER BY numero DESC LIMIT 300)
    AND (de IS NOT para OR nota LIKE '%estornado%' OR nota LIKE 'Contestação%' OR nota LIKE 'Dinheiro devolvido%' OR nota LIKE 'ATENÇÃO%' OR nota LIKE '%não deu para confirmar%' OR nota LIKE 'Aviso conferido%') ORDER BY id`).all<Raw>()).results;
  const m = new Map<string, Raw>(), dev = await empresasDevolvidas(env);
  for (const e of ev) {
    const x = m.get(e.pedido_id) ?? {}; m.set(e.pedido_id, x);
    if (e.de !== e.para) { x.sit = { para: e.para, em: e.em, nota: e.nota, por: e.por }; if (e.para === "pago" && e.de !== "separando") x.pago_em = e.em; }
    else if (e.nota.startsWith("Aviso conferido")) delete x.atencao; // "Já resolvi" no painel
    else if (/^ATENÇÃO|não deu para confirmar/.test(e.nota)) { x.atencao = e.nota; if (/pagamento confirmado/.test(e.nota)) x.pago_em = e.em; } // cobrança dupla, pago fora do prazo: antes ficava só no histórico
    else { // de qual empresa era o pagamento: o aviso dela diz no texto; no "Devolvi o dinheiro", vale o pagamento aposentado naquela hora
      const avisou = /Mercado Pago|InfinitePay|Asaas/.exec(e.nota)?.[0];
      Object.assign(x, { devolvido_em: e.em, devolvido_empresa: avisou ?? dev.get(e.pedido_id + e.em) ?? null, devolvido_por: avisou ? null : e.por }); delete x.atencao;
    }
  }
  return m;
}
const pedidosParaJuntar = async (env: Env) => (await env.DB.prepare("SELECT p.id, p.numero, p.ref_site, p.criado_em, p.total, p.frete, p.teste, p.situacao, p.pagamento_status, COALESCE(p.nome_pedido, c.nome) AS nome, c.telefone FROM pedidos p LEFT JOIN clientes c ON c.id=p.cliente_id ORDER BY p.numero DESC LIMIT 300").all<Raw>()).results;
/** Venda do Olist ligada a cada pedido, pela mesma regra da tela Pedidos. */
async function vendaDosPedidos(env: Env) { const m = new Map<string, Raw>(); await vendasOlist(env, await pedidosParaJuntar(env), m); return m; }
/** Para o envio (30/12): a ligação certa e, na falta dela, o palpite (balcão ou sem telefone). O palpite só faz parar e perguntar à loja. */
export async function vendaAntesDeEnviar(env: Env) { const m = new Map<string, Raw>(), palpites = new Map<string, Raw>(); await vendasOlist(env, await pedidosParaJuntar(env), m, palpites); return new Map([...m, ...palpites]); }
/** As vendas que aparecem na tela como feitas direto no Olist. */
const vendasDiretas = async (env: Env): Promise<Raw[]> => vendasOlist(env, await pedidosParaJuntar(env));

const f8 = (t: unknown) => String(t ?? "").replace(/\D/g, "").slice(-8);
const dia = (t: unknown) => Date.parse(String(t ?? "").slice(0, 10) + "T12:00:00Z");
type VendaLida = { o: Raw; t: number; d: number; f: string; mkt: string; canc: boolean };
const nomeCompleto = (t: unknown) => { const n = String(t ?? "").normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().trim().split(/\s+/); return n.length > 1 ? n.join(" ") : ""; };
/** Palpite (29/12): a venda do Olist que parece ser este pedido do site, digitado pela loja. Nunca serve para cancelar nem ligar sozinho.
 *  Pedido que não foi pago no prazo (ou ainda espera) não junta: o cliente pode ter desistido do site e comprado igual no balcão. */
export function vendaParecida(p: Raw, vendas: VendaLida[]): VendaLida | undefined {
  const v = Number(p.total ?? 0), dp = dia(p.criado_em), fp = f8(p.telefone), np = nomeCompleto(p.nome);
  if (!(v > 0) || ["expirado", "aguardando_pagamento", "cancelado"].includes(p.situacao)) return undefined;
  return vendas.filter(({ o, t, d, f, mkt, canc }) => !mkt && !canc && t === v && Math.abs(d - dp) <= 86_400_000
    && (f.length === 8 && fp.length === 8 ? f === fp : !!np && np === nomeCompleto(o.nome))).sort((a, b) => Math.abs(a.d - dp) - Math.abs(b.d - dp))[0];
}
/** WhatsApp do cadastro ligado à venda (30/12, Fernando: venda do PDV sem número). A venda do Olist só copia o campo "telefone" do
 *  cadastro, e o número quase sempre está em "celular". Só para MOSTRAR: a junção com o pedido do site segue pelo número da própria venda. */
function foneDoCadastro(o: Raw): string | null {
  if (SEM_DONO.test(o.cad_nome ?? "")) return null; // cadastro de balcão: não é uma pessoa
  return [o.cad_celular, o.cad_fone].map((x) => String(x ?? "").replace(/\D/g, "")).find((x) => x.length >= 8) ?? null;
}
/** Vendas do Olist para a tela Pedidos (23/12, imagem aprovada por Fernando): últimos 60 dias, só leitura.
 *  Origem pela API v3 (1 = PDV). Venda do site já lançada no Olist conta uma vez só: some quando o nº do e-commerce
 *  é o do pedido do site, ou quando celular (8 últimos dígitos), data (até 3 dias) e valor (até 5% ou R$ 5) batem. */
export async function vendasOlist(env: Env, site: Raw[], ligadas?: Map<string, Raw>, palpites?: Map<string, Raw>): Promise<Raw[]> {
  const de = new Date(Date.now() - 60 * 86_400_000).toISOString().slice(0, 10);
  const vinculo = await temEsquema(env, "vinculo");
  const r = await env.DB.prepare(`SELECT o.olist_id, o.numero, o.data, o.nome, o.valor, o.situacao, o.forma, o.cliente_fone, o.itens, o.itens_ok, o.obs_nums, o.canal, g.origem, g.ecommerce, g.criado${vinculo ? ", k.nome AS cad_nome, k.celular AS cad_celular, k.fone AS cad_fone" : ""}
    FROM olist_pedidos o LEFT JOIN olist_pedido_origem g ON g.olist_id=o.olist_id${vinculo ? " LEFT JOIN olist_contatos k ON k.olist_id=g.contato_id AND COALESCE(k.situacao,'') NOT LIKE 'E%'" : ""} WHERE o.data >= ? ORDER BY o.data DESC, o.olist_id DESC LIMIT 3000`).bind(de).all<Raw>().catch(() => ({ results: [] as Raw[] }));
  const reais = site.filter((p) => !p.teste && p.situacao !== "cancelado");
  // nº do e-commerce sozinho não basta: o Olist tem 151 vendas de outros canais com esse número (23/12), que podem coincidir.
  // Cada pedido do site esconde no máximo UMA venda do Olist, a melhor (24/12, verificação): primeiro a que traz o nº do site
  // (nas observações, mesmo celular, até 7 dias; ou no nº do e-commerce com data e valor), depois a de valor mais próximo
  // (mesmo celular, até 3 dias, total igual ou menor só no frete do site). PDV (balcão) só junta pelo número, ou no fim, por palpite estreito.
  // Pedido que não foi pago (expirou, ou o Pix ainda está aberto) não esconde venda ativa: o cliente pode ter desistido do site e comprado de
  // outro jeito, e a venda sumia dos totais (30/12, supervisor). Por celular e valor nem junta; pelo nº do site junta (`ligadas`), mas ela aparece.
  const semPagar = (p: Raw) => ["expirado", "aguardando_pagamento"].includes(p.situacao) && p.pagamento_status !== "pago";
  const usadas = new Set<number>(), aVista = new Set<number>(), juntados = new Set<Raw>();
  // calculado uma vez por venda (24/12, verificação: o laço ficava lento com muitos pedidos)
  const ol = r.results.map((o) => ({ o, t: Number(o.valor ?? 0), d: dia(o.data), f: f8(o.cliente_fone), mkt: o.origem === 1 ? "" : marketplaceDaVenda(o.canal, o.ecommerce), canc: /^cancel/i.test(String(o.situacao ?? "")) }));
  // venda que saiu daqui (olist-envio.ts): a ligação é certa, sem palpite. Cancelada lá, volta a valer a regra comum
  const enviadas = new Map((await env.DB.prepare("SELECT pedido_id, olist_id, olist_numero FROM olist_envios WHERE olist_id IS NOT NULL").all<Raw>().catch(() => ({ results: [] as Raw[] }))).results.map((x) => [x.pedido_id, x]));
  const certas = new Set<string>(), porId = new Map(ol.map((x) => [Number(x.o.olist_id), x]));
  for (const p of reais) {
    const e = enviadas.get(p.id); if (!e) continue;
    const x = porId.get(Number(e.olist_id)); if (x?.canc) continue;
    // recém-lançada: a cópia das vendas demora uns minutos, e o cancelamento não pode deixar de enxergar (28/12, supervisor)
    const o = x?.o ?? { olist_id: Number(e.olist_id), numero: e.olist_numero, nome: p.nome, valor: p.total, data: String(p.criado_em).slice(0, 10), situacao: "Em aberto" };
    usadas.add(o.olist_id); ligadas?.set(p.id, o); certas.add(p.id);
  }
  for (const p of reais) {
    if (certas.has(p.id)) continue;
    const v = Number(p.total ?? 0), nums = [String(p.numero), String(p.ref_site ?? "")].filter((x) => x.length >= 3), dp = dia(p.criado_em), fp = f8(p.telefone);
    let melhor: Raw | null = null, nota = Infinity;
    for (const { o, t, d, f, canc, mkt } of ol) {
      if (mkt || usadas.has(o.olist_id)) continue; // venda de marketplace nunca é o pedido do site
      const dias = Math.abs(d - dp), fone = f.length === 8 && f === fp;
      const valor = Math.abs(t - v) <= Math.max(500, v * 0.05) || (t < v && v - t <= Number(p.frete ?? 0) + Math.max(500, v * 0.05));
      const numObs = !!o.obs_nums && nums.some((n) => String(o.obs_nums).includes(" " + n + " "));
      const numEc = !!o.ecommerce && nums.includes(String(o.ecommerce).replace(/^#/, ""));
      let n = Infinity;
      if ((fone && numObs && dias <= 7 * 86_400_000) || (numEc && valor && dias <= 3 * 86_400_000)) n = 0;
      else if (o.origem !== 1 && !semPagar(p) && fone && valor && dias <= 3 * 86_400_000) n = 1 + Math.abs(t - v) / Math.max(1, v);
      if (canc) n += 10; // cancelada só como último recurso: a venda relançada tem a vez (24/12, verificação)
      if (n < nota) { nota = n; melhor = o; }
    }
    if (melhor) { usadas.add(melhor.olist_id); if (semPagar(p) && !/^cancel/i.test(String(melhor.situacao ?? ""))) aVista.add(melhor.olist_id); ligadas?.set(p.id, melhor); juntados.add(p); }
  }
  // Lançada no balcão, ou sem telefone no Olist (29/12, Fernando: a mesma venda aparecia duas vezes): só com valor igual até no centavo,
  // até 1 dia, e o mesmo celular ou, faltando o telefone num dos lados, o mesmo nome completo. É palpite: vale só para não repetir na
  // tela e nos totais, por isso não entra em `ligadas` (quem cancela não age por palpite). O envio usa `palpites` só para parar e perguntar.
  for (const p of reais) {
    // no envio, a venda ligada mas cancelada não encerra a busca: a loja pode ter relançado no balcão
    if (certas.has(p.id) || (juntados.has(p) && !(palpites && /^cancel/i.test(String(ligadas?.get(p.id)?.situacao ?? ""))))) continue;
    const x = vendaParecida(p, ol.filter((x) => !usadas.has(x.o.olist_id)));
    if (x) { usadas.add(x.o.olist_id); palpites?.set(p.id, x.o); }
  }
  const mesmo = (o: Raw) => usadas.has(o.olist_id) && !aVista.has(o.olist_id);
  // mkt (28/12, Fernando): venda de marketplace sai da lista de Pedidos do painel; o estoque continua contando
  return ol.filter(({ o }) => !mesmo(o)).map(({ o, mkt }) => ({
    olist_id: o.olist_id, numero: o.numero, data: o.data, criado: o.criado ?? null, nome: o.nome, telefone: o.cliente_fone || (mkt ? null : foneDoCadastro(o)), total: o.valor, situacao: o.situacao, forma: o.forma,
    origem: o.origem === 1 ? "PDV" : "Olist", mkt, itens: o.itens_ok && o.itens ? JSON.parse(o.itens) : [],
  }));
}

async function publicas(c: Ctx): Promise<Response | null> {
  const { env, req, url } = c;
  if (rota("GET", "/instalar")(c)) return new Response(paginaInstalar(senhaPorEmail(env)), { headers: { "Content-Type": "text/html; charset=utf-8", "Cache-Control": "no-store", "Referrer-Policy": "no-referrer", "X-Frame-Options": "DENY", "Content-Security-Policy": "default-src 'none'; script-src 'unsafe-inline'; style-src 'unsafe-inline'; connect-src 'self'; form-action 'none'; frame-ancestors 'none'" } });
  if (rota("GET", "/convite")(c)) return new Response(PAGINA_CONVITE, { headers: { "Content-Type": "text/html; charset=utf-8", "Cache-Control": "no-store", "Referrer-Policy": "no-referrer", "X-Frame-Options": "DENY", "Content-Security-Policy": "default-src 'none'; script-src 'unsafe-inline'; style-src 'unsafe-inline'; connect-src 'self'; form-action 'none'; frame-ancestors 'none'" } });
  if (rota("POST", "/api/convite")(c)) {
    if ((req.headers.get("Origin") ?? url.origin) !== url.origin) return json({ erro: "Origem não permitida." }, 403);
    return json(await aceitarConvite(env, await lerJson(req, 2_000), c.ip), 200, { "Cache-Control": "no-store" });
  }
  if (rota("GET", "/api/saude")(c)) return json({ ok: true, servico: "drgiga-plataforma", pagamentoOnline: pagamentoOnlineAtivo(env), asaas: env.ASAAS_ENV });
  // Estoque ao vivo para a loja (22/12): só quando o painel é o dono do estoque; senão a loja fica com o do dados.json.
  if (rota("GET", "/api/estoque")(c)) {
    if ((await env.KV.get("dono:estoque")) !== "plataforma") return json({ ativo: false, clube: await regrasPublicas(env), juntos: await juntosDaLoja(env), avise: await avisePublico(env) }, 200, { "Cache-Control": "public, max-age=60" });
    if (cacheEstoque && Date.now() - cacheEstoque.t < 15_000) return json(cacheEstoque.corpo, 200, { "Cache-Control": "public, max-age=10" });
    const [ps, vs] = await Promise.all([
      env.DB.prepare("SELECT id, estoque, reservado FROM produtos").all<Raw>(),
      env.DB.prepare("SELECT produto_id, rotulo, estoque, reservado FROM variacoes WHERE ativo=1").all<Raw>(),
    ]);
    const livre = (e: unknown, r: unknown) => (e == null ? null : Math.max(0, Number(e) - Number(r ?? 0)));
    const p: Record<number, Raw> = {};
    for (const x of ps.results) p[x.id] = { st: livre(x.estoque, x.reservado) };
    for (const v of vs.results) ((p[v.produto_id] ??= {}).v ??= {})[v.rotulo] = livre(v.estoque, v.reservado);
    cacheEstoque = { t: Date.now(), corpo: { ativo: true, em: agora(), p, clube: await regrasPublicas(env), juntos: await juntosDaLoja(env), avise: await avisePublico(env) } }; // clube e juntos: uma consulta só para a loja saber de tudo
    return json(cacheEstoque.corpo, 200, { "Cache-Control": "public, max-age=10" });
  }
  // Cópia de segurança (24/12): o Drive da loja busca com a chave dele
  if (rota("POST", "/api/copia")(c)) return await entregarCopia(env, req);
  // Loja (28/12): qual empresa recebe cada forma (para o aviso "você vai pagar na página segura da ...") e o funil do pagamento
  if (rota("GET", "/api/pagamento/empresas")(c)) { const e = await empresasPagamento(env); return json({ pix: e.pix, cartao: e.cartao, aviso: e.aviso, zap: e.zap }, 200, { "Cache-Control": "public, max-age=60" }); }
  if (rota("POST", "/api/funil")(c)) {
    const b = await lerJson(req).catch(() => ({}));
    if ((b?.etapa === "pagamento" || b?.etapa === "whatsapp") && pagamentoOnlineAtivo(env)) await contarChegadaPagamento(env, c.ip, b.etapa).catch((e) => console.log("funil", e));
    return json({ ok: true });
  }
  // Janela de desconto (28/12): quantas vezes abriu e o contato de quem pediu o cupom
  if (rota("POST", "/api/janela/viu")(c)) { await contarJanela(env, c.ip).catch((e) => console.log("janela", e)); return json({ ok: true }); }
  if (rota("POST", "/api/janela/contato")(c)) return json(await guardarContatoJanela(env, await lerJson(req, 2_000), c.ip));
  if (rota("POST", "/api/copia/guardada")(c)) return json(await confirmarCopia(env, req, await lerJson(req, 1_000)));
  // Site em manutenção (22/12): a loja pergunta; cache curto para sair e voltar rápido
  if (rota("GET", "/api/loja/estado")(c)) return json(await estadoLoja(env, url.searchParams.get("ver")), 200, { "Cache-Control": "public, max-age=5" });
  // Avise-me quando chegar (27/12)
  if (rota("POST", "/api/avise")(c)) return json(await pedirAviso(env, await lerJson(req, 2_000), c.ip, url.origin));
  if (rota("POST", "/api/avise/esperando")(c)) return json(await aindaEsperam(env, (await lerJson(req, 3_000)).tokens));
  if (rota("POST", "/api/avise/cancelar")(c)) return json(await cancelarAviso(env, (await lerJson(req, 1_000)).token));
  if (rota("GET", "/api/avise/sair")(c)) return paginaSair(url.searchParams.get("t") ?? "");
  if (rota("POST", "/api/avise/sair")(c)) { await cancelarAviso(env, url.searchParams.get("t"), true); return paginaSair("", true); }
  // Clube de pontos (23/12): quem tem o link pessoal vê a própria conta (as regras vão junto do estoque ao vivo)
  if (url.pathname.startsWith("/api/clube/")) {
    const b = req.method === "POST" ? await lerJson(req, 2_000) : {};
    if (rota("POST", "/api/clube/conta")(c)) return json(await contaClube(env, b.token));
    if (rota("POST", "/api/clube/regras")(c)) return json(await regrasPublicas(env, null, b.previa));
    if (rota("POST", "/api/clube/cadastro")(c)) return json(await cadastrarClube(env, b, c.ip));
    if (rota("POST", "/api/clube/visto")(c)) return json(await vistoClube(env, b.token, b.ate));
    if (rota("POST", "/api/clube/aniversario")(c)) return json(await aniversarioClube(env, b.token, b.dia, b.mes));
    if (rota("POST", "/api/clube/sair")(c)) return json(await sairClube(env, b.token));
  }
  if (rota("POST", "/api/pedido/site")(c)) { await recusarSeManutencao(env); return json(await registrarPedidoSite(env, await lerJson(req, 32_000), c.ip, (id) => pagoNaEmpresa(env, id), async (id) => c.depois(Promise.all([cancelarCheckoutAsaas(env, id), cancelarPixMercadoPago(env, id)]).catch((e) => console.log("fechar pagamento antigo", id, String(e)))))); }
  if (rota("POST", "/api/pedido")(c)) {
    // termina de criar o pedido mesmo se o celular desistir da chamada ("Tentar de novo"); senão a chave ficaria
    // gravada sem resposta e o servidor responderia "sendo registrado" para sempre (supervisor 29/12)
    const feito = (async (): Promise<Response> => {
      await recusarSeManutencao(env);
      if (!pagamentoOnlineAtivo(env)) throw new ErroUsuario("O pagamento online ainda não está ligado. Mande o pedido pelo WhatsApp.", 503);
      const inp = await lerJson(req);
      const chave = chaveIdempotencia(req.headers.get("Idempotency-Key"));
      const repetido = await respostaRepetida(env, chave);
      if (repetido) return json(repetido);
      // Tentou de novo (voltou da página de pagamento sem pagar): encerra antes o pedido aberto DESTE aparelho, que devolve
      // a reserva. Só com o número e o código que o aparelho guardou; nunca pelo telefone.
      const ant = inp.anterior;
      let refeito: string | null = null; // o pedido online que este substitui: fica ligado a ele, porque o Pix da InfinitePay pode confirmar depois
      if (ant && typeof ant.id === "string" && typeof ant.c === "string" && ant.c.length >= 16) {
        const velho = await env.DB.prepare("SELECT id, situacao, pagamento_status, total, acompanhar_token FROM pedidos WHERE id=? AND teste=0").bind(ant.id).first<Raw>();
        if (velho?.acompanhar_token && iguaisSeguro(ant.c, velho.acompanhar_token)) {
          const jaPago = async () => {
            // a compra já está paga: o pedido em dinheiro sem confirmação, feito no meio do caminho, é a mesma compra
            await concluirTroca(env, await prepararTroca(env, inp.substitui, false), velho.id).catch((e) => console.log("troca", String(e)));
            return { id: velho.id, jaPago: true, totalCents: velho.total, acompanharUrl: `${env.SITE_URL}/acompanhar/?c=${velho.acompanhar_token}` };
          };
          // o pedido velho já foi pago (o aviso chegou, ou o Mercado Pago diz agora): não cria outro, para não cobrar de novo
          const mpVelho = velho.situacao === "aguardando_pagamento" && velho.pagamento_status !== "pago" ? await pagoNaEmpresa(env, velho.id) : "nao";
          if (mpVelho === "analise") throw new ErroUsuario("O seu pagamento anterior está em análise no Asaas. Espere alguns minutos: se for aprovado, o pedido é confirmado sozinho.", 409);
          if (mpVelho === "erro") throw new ErroUsuario("Não deu para conferir o seu pagamento anterior agora. Espere um minuto e tente de novo.", 503);
          if (velho.pagamento_status === "pago" || mpVelho === "pago") return json(await jaPago());
          refeito = velho.id;
          if (velho.situacao === "aguardando_pagamento") {
            try { await mudarSituacao(env, velho.id, "expirado", "sistema", { sistema: true, nota: "Cliente tentou pagar de novo pelo site" }); } catch (e) {
              // o aviso do pagamento chegou no mesmo instante e marcou pago: responde "já pago" em vez de erro
              const agoraPed = await env.DB.prepare("SELECT pagamento_status FROM pedidos WHERE id=?").bind(velho.id).first<Raw>();
              if (agoraPed?.pagamento_status === "pago") return json(await jaPago());
              throw e;
            }
            await soltarCredito(env, velho.id); // o crédito do clube volta agora, para valer no pedido novo (fora do trabalho por trás)
            // a página antiga não aceita mais pagamento, e o Pix antigo, já copiado no banco, também não. Roda por trás:
            // o pedido velho já está encerrado e o cliente não espera por isso (Fernando 29/12: abrir o pagamento mais rápido)
            await c.depois(Promise.all([cancelarCheckoutAsaas(env, velho.id), cancelarPixMercadoPago(env, velho.id)]).then(() => {}, (e) => console.log("cancelar anterior", e)));
          }
        }
      }
      await limitarPedidos(env, c.ip, inp.phone);
      // compra refeita depois de um pedido em dinheiro sem confirmação: o antigo só sai quando este estiver garantido (26/12)
      const troca = await prepararTroca(env, inp.substitui, Number(inp.clube?.credito) > 0);
      const p = await criarPedido(env, inp, chave).catch(async (e) => { await desfazerTroca(env, troca, null, AVISO_TENTOU_PAGAR); throw e; });
      if (refeito) await ligarPedidos(env, p.id, refeito).catch((e) => console.log("ligar", String(e)));
      let checkoutUrl: string | null = null, mp: Raw = null; // mp: pagamento dentro da loja (Mercado Pago)
      if (p.situacao === "aguardando_pagamento") {
        try {
          const cfg = await configChave(env, "pagamento");
          const resumo = p.calc.linhas.map((l) => `${l.qty}x ${l.sku ?? ""} ${l.nome}${l.flavor ? " - " + l.flavor : ""}`).join("; ");
          // empresa de cada forma escolhida no painel (padrão: tudo pela InfinitePay, Fernando 26/12)
          const emp = await empresasPagamento(env), semJuros = cfg?.condicoes?.parcelasSemJurosMaximas ?? 3;
          const cartao = inp.paymentMethod === "cartao", empresa = cartao ? emp.cartao : emp.pix;
          const pedMp = { id: p.id, total: p.calc.totalCents, nome: String(inp.name).trim(), telefone: String(inp.phone).replace(/\D/g, ""), email: inp.email, cpf: inp.cpf, resumo };
          if (empresa === "mercadopago") mp = cartao ? await dadosCartaoMercadoPago(env, pedMp, semJuros) : await criarPixMercadoPago(env, url.origin, pedMp);
          else checkoutUrl = empresa === "infinitepay"
            ? await criarLinkInfinitePay(env, url.origin, { id: p.id, total: p.calc.totalCents, descontoPix: p.calc.pixDiscountCents, resumo, cliente: { nome: pedMp.nome, telefone: pedMp.telefone, email: pedMp.email } }, `${env.SITE_URL}/?pagamento=ok`, cartao ? { semJuros } : undefined)
            : await criarCheckout(env, { id: p.id, total: p.calc.totalCents, parcelas: p.calc.installments, forma: inp.paymentMethod, nome: String(inp.name).trim(), telefone: String(inp.phone).replace(/\D/g, ""), resumo }, semJuros);
        } catch (e) {
          await mudarSituacao(env, p.id, "expirado", "sistema", { sistema: true, nota: "Não foi possível abrir o pagamento online" });
          await desfazerTroca(env, troca, p.id, AVISO_TENTOU_PAGAR);
          if (chave) await env.DB.prepare("DELETE FROM pedido_chaves WHERE chave=?").bind(chave).run(); // deixa o cliente tentar de novo
          throw e;
        }
      }
      // cartão do Mercado Pago: os campos abriram, mas nada foi pago ainda. O antigo só sai quando o cartão for aprovado (mudarSituacao)
      await (mp?.forma === "cartao" ? guardarTroca(env, troca, p.id) : concluirTroca(env, troca, p.id)).catch((e) => console.log("troca", String(e))); // o pagamento já abriu: nada daqui pode impedir o cliente de pagar
      const acompanharUrl = `${env.SITE_URL}/acompanhar/?c=${await tokenAcompanhar(env, p.id)}`; // botão "Acompanhar meu pedido" na tela final (Fernando, 20/12)
      const resposta = { id: p.id, numero: p.numero, situacao: p.situacao, checkoutUrl, acompanharUrl, ...(mp ? { mp } : {}), ...p.calc };
      await guardarResposta(env, chave, resposta);
      return json(resposta);
    })();
    c.depois(feito.catch(() => {}));
    return await feito;
  }
  // Teste final de pagamento (22/12): página escondida drgiga.github.io/teste-pagamento/, igual à loja. Pedido marcado
  // como teste (fora de vendas/relatórios, sem reservar estoque), cartão no sandbox do Asaas, ou na CONTA REAL com ASAAS_ENV="producao"
  // (27/12: compra pequena com estorno), Pix pela InfinitePay
  // (não tem sandbox: Pix real de poucos reais). Funciona com PAGAMENTO_ONLINE desligado. Limite: 10 por hora por IP.
  if (rota("POST", "/api/pedido/teste")(c)) {
    const inp = await lerJson(req);
    const hora = new Date().toISOString().slice(0, 13), chaveIp = `pedteste:${c.ip}:${hora}`;
    const n = await env.DB.prepare("INSERT INTO tentativas_login (chave, falhas, bloqueado_ate) VALUES (?,1,NULL) ON CONFLICT(chave) DO UPDATE SET falhas=falhas+1 RETURNING falhas").bind(chaveIp).first<{ falhas: number }>();
    if ((n?.falhas ?? 0) > 10) throw new ErroUsuario("Muitos pedidos de teste agora. Espere uma hora.", 429);
    const chave = chaveIdempotencia(req.headers.get("Idempotency-Key"));
    const repetido = await respostaRepetida(env, chave);
    if (repetido) return json(repetido);
    if (inp.paymentMethod !== "pix" && inp.paymentMethod !== "cartao") throw new ErroUsuario("No teste, escolha Pix ou cartão.");
    const p = await criarPedido(env, { ...inp, online: true }, chave, { teste: true });
    const base = `${env.SITE_URL}/teste-pagamento/`;
    let checkoutUrl: string | null = null, mp: Raw = null;
    try {
      const resumo = p.calc.linhas.map((l) => `${l.qty}x ${l.nome}${l.flavor ? " - " + l.flavor : ""}`).join("; ");
      // cartão: segue a empresa escolhida no painel. InfinitePay = cartão de verdade (não tem sandbox); Asaas = sandbox.
      // Mercado Pago (26/12): se for a empresa escolhida para a forma, o teste também é por ele, com dinheiro de verdade.
      const emp = await empresasPagamento(env), empresa = inp.paymentMethod === "cartao" ? emp.cartao : emp.pix;
      const cartaoIp = inp.paymentMethod === "cartao" && emp.cartao === "infinitepay";
      const pedMp = { id: p.id, total: p.calc.totalCents, nome: String(inp.name).trim(), telefone: String(inp.phone).replace(/\D/g, ""), email: inp.email, cpf: inp.cpf, resumo };
      if (empresa === "mercadopago") mp = inp.paymentMethod === "cartao" ? await dadosCartaoMercadoPago(env, pedMp, 3) : await criarPixMercadoPago(env, url.origin, pedMp);
      // Asaas (27/12): com ASAAS_ENV=producao o teste usa a conta REAL (compra de poucos reais e estorno), Pix ou cartão;
      // no sandbox, só o cartão vai pelo Asaas de testes, como antes.
      else if (empresa === "asaas" && env.ASAAS_ENV === "producao") checkoutUrl = await criarCheckout(env, { id: p.id, total: p.calc.totalCents, parcelas: p.calc.installments, forma: inp.paymentMethod, nome: String(inp.name).trim(), telefone: String(inp.phone).replace(/\D/g, ""), resumo }, 3, false, base, true);
      else checkoutUrl = inp.paymentMethod === "pix" || cartaoIp
        ? await criarLinkInfinitePay(env, url.origin, { id: p.id, total: p.calc.totalCents, descontoPix: p.calc.pixDiscountCents, resumo, cliente: { nome: pedMp.nome, telefone: pedMp.telefone, email: pedMp.email } }, `${base}?pagamento=ok`, cartaoIp ? { semJuros: 3 } : undefined)
        : await criarCheckout(env, { id: p.id, total: p.calc.totalCents, parcelas: p.calc.installments, forma: "cartao", nome: String(inp.name).trim(), telefone: String(inp.phone).replace(/\D/g, ""), resumo }, 3, true, base);
    } catch (e) {
      await mudarSituacao(env, p.id, "expirado", "sistema", { sistema: true, nota: "Teste: não abriu o pagamento" });
      if (chave) await env.DB.prepare("DELETE FROM pedido_chaves WHERE chave=?").bind(chave).run();
      throw e;
    }
    const acompanharUrl = `${env.SITE_URL}/acompanhar/?c=${await tokenAcompanhar(env, p.id)}`;
    const resposta = { id: p.id, numero: p.numero, situacao: p.situacao, checkoutUrl, acompanharUrl, teste: true, ...(mp ? { mp } : {}), ...p.calc };
    await guardarResposta(env, chave, resposta);
    return json(resposta);
  }
  // InfinitePay: aviso (com segredo na URL) e conferência pela página de volta (sempre confirma na própria InfinitePay)
  const mip = url.pathname.match(/^\/api\/infinitepay\/aviso\/([\w-]+)$/);
  if (req.method === "POST" && mip) { const r = await avisoInfinitePay(env, mip[1], req); return json(r.corpo, r.status); }
  if (rota("POST", "/api/infinitepay/conferir")(c)) return json(await conferirInfinitePay(env, await lerJson(req)));
  // Mercado Pago (26/12): cartão pago pela própria loja (token dos campos do Mercado Pago), conferência do Pix pela tela
  // e aviso assinado. Sempre confirma no próprio Mercado Pago antes de marcar pago.
  if (rota("POST", "/api/mercadopago/cartao")(c)) return json(await pagarCartaoMercadoPago(env, url.origin, await lerJson(req, 8_000)));
  if (rota("POST", "/api/mercadopago/conferir")(c)) return json(await conferirPixDoPedido(env, await lerJson(req, 2_000)));
  if (rota("POST", "/api/mercadopago/aviso")(c)) { const r = await avisoMercadoPago(env, req); return json(r.corpo, r.status); }
  const m = url.pathname.match(/^\/api\/pedido\/(DG\d+)$/);
  if (req.method === "GET" && m) {
    // Exige o código do link "Acompanhar meu pedido" (?c=): o número é sequencial e qualquer um poderia
    // consultar situação e valor de pedidos de outros clientes (auditoria 21/12).
    const c = url.searchParams.get("c") ?? "";
    const p = /^[\w-]{20,40}$/.test(c) ? await env.DB.prepare("SELECT id, situacao, pagamento_status, total FROM pedidos WHERE id=? AND acompanhar_token=?").bind(m[1], c).first<Raw>() : null;
    return p ? json({ id: p.id, situacao: p.situacao, pagamento: p.pagamento_status, totalCents: p.total }) : json({ erro: "Pedido não encontrado." }, 404);
  }
  const ma = url.pathname.match(/^\/api\/acompanhar\/([\w-]+)(\/foto)?$/);
  if (ma && req.method === "GET") {
    if (ma[2]) return (await fotoAcompanhar(env, ma[1])) ?? json({ erro: "Sem foto." }, 404);
    return json(await acompanhar(env, ma[1]), 200, { "Cache-Control": "no-store" });
  }
  // Avaliações (27/12): a loja lê as aprovadas; o cliente avalia pelo link do pedido entregue
  if (rota("GET", "/api/avaliacoes")(c)) return json(await avaliacoesDaLoja(env), 200, { "Cache-Control": "public, max-age=30" });
  const mav = url.pathname.match(/^\/api\/avaliacoes\/(foto\/)?(\d{1,9})$/);
  if (mav && req.method === "GET") return mav[1] ? await fotoAvaliacao(env, Number(mav[2])) : json(await avaliacoesDoProduto(env, Number(mav[2])), 200, { "Cache-Control": "public, max-age=30" });
  if (rota("GET", "/api/avaliar/sair")(c)) return paginaSairAvaliacao(url.searchParams.get("t") ?? "");
  if (rota("POST", "/api/avaliar/sair")(c)) return sairDosPedidos(env, url.searchParams.get("t") ?? "");
  const mal = url.pathname.match(/^\/api\/avaliar\/([\w-]+)$/);
  if (mal && req.method === "GET") return json(await paraAvaliar(env, mal[1]));
  if (mal && req.method === "POST") return json(await avaliar(env, mal[1], await lerJson(req, MAX_FOTOS * (MAX_FOTO + 50) + 8_000)));
  const men = url.pathname.match(/^\/api\/entregador\/([\w-]+)$/);
  if (men && req.method === "GET") return json(await verEntrega(env, men[1]), 200, { "Cache-Control": "no-store" });
  if (men && req.method === "POST") return json(await marcarEntrega(env, men[1], await lerJson(req, 2_200_000)));
  if (rota("POST", "/api/asaas/webhook")(c)) return webhookAsaas(env, req);
  const w = url.pathname.match(/^\/api\/olist\/webhook\/([\w-]+)$/);
  if (req.method === "POST" && w) return webhookOlist(env, req, w[1]);
  if (rota("GET", "/api/olist/retorno")(c)) {
    // volta direto para o painel, que mostra o resultado (22/12)
    let destino = "/painel/?olist=ok";
    try { await retornoOAuth(env, url); if (env.OLIST_V3 !== "ligado") { await provaOlistV3(env); destino = "/painel/?olist=teste"; } } catch (e: any) { console.log("olist retorno", e?.message); destino = "/painel/?olist=erro&m=" + encodeURIComponent(String(e?.message ?? "erro").slice(0, 160)); }
    return new Response(null, { status: 302, headers: { Location: new URL(destino, url.origin).toString(), "Cache-Control": "no-store" } });
  }
  // painel do parceiro (22/12): só da própria página do servidor, nunca de outro site
  if (url.pathname.startsWith("/api/parceiro/") && req.method === "POST") {
    if ((req.headers.get("Origin") ?? url.origin) !== url.origin) return json({ erro: "Origem não permitida." }, 403);
    const b = await lerJson(req, 2_000);
    if (url.pathname === "/api/parceiro/porta") return json(await portaParceiro(env, b.a));
    if (url.pathname === "/api/parceiro/entrar") return json({ ok: true }, 200, { "Set-Cookie": cookieParceiro(await entrarParceiro(env, b.a, b.pin)) });
    if (url.pathname === "/api/parceiro/conta") return json(await contaDoParceiro(env, req, b.a));
    if (url.pathname === "/api/parceiro/sair") { await sairParceiro(env, req); return json({ ok: true }, 200, { "Set-Cookie": cookieParceiro("", 0) }); }
  }
  if (rota("POST", "/api/admin/instalar")(c)) { const b = await lerJson(req); await criarDono(env, b.setup, b.email, b.nome, b.senha, c.ip); return json({ ok: true }); }
  if (rota("POST", "/api/admin/redefinir-senha")(c)) { const b = await lerJson(req); await redefinirSenhaDono(env, b.setup, b.email, b.senha, c.ip); await esquecerAparelhosDoDono(env, b.email).catch((e) => console.log("avisos", e)); await auditar(env, String(b.email ?? "").trim().toLowerCase(), "admin", "senha", "redefinir", null, { ip: c.ip }); return json({ ok: true }, 200, { "Set-Cookie": cookieSessao("", 0) }); }
  // esqueci minha senha pelo e-mail (28/12): só da própria página do servidor
  if (req.method === "POST" && url.pathname.startsWith("/api/admin/senha-email/")) {
    if ((req.headers.get("Origin") ?? url.origin) !== url.origin) return json({ erro: "Origem não permitida." }, 403);
    const b = await lerJson(req, 2_000);
    if (url.pathname === "/api/admin/senha-email/pedir") {
      const r = await aceitarPedidoSenha(env, b.email, c.ip);
      await c.depois(mandarLinkSenha(env, b.email, url.origin).catch((e) => console.log("senha por e-mail", e?.message)));
      return json(r);
    }
    if (url.pathname === "/api/admin/senha-email/nova") { const r = await senhaNovaPeloLink(env, b, c.ip); return json(r, 200, "ok" in r ? { "Set-Cookie": cookieSessao("", 0) } : {}); }
  }
  if (rota("POST", "/api/admin/entrar")(c)) { const b = await lerJson(req); const t = await entrar(env, b.email, b.senha, c.ip); return json({ ok: true }, 200, { "Set-Cookie": cookieSessao(t) }); }
  return null;
}

async function painel(c: Ctx): Promise<Response | null> {
  const { env, req, url } = c;
  const a = c.admin!;
  const por = a.email;
  if (rota("POST", "/api/admin/sair")(c)) { await sair(env, req); return json({ ok: true }, 200, { "Set-Cookie": cookieSessao("", 0) }); }
  if (rota("GET", "/api/admin/eu")(c)) return json({ ...a, verCusto: await podeVerCusto(env, a) });
  // Equipe (28/12): só o dono vê, convida e tira
  if (url.pathname.startsWith("/api/admin/equipe")) {
    soDono(a);
    if (rota("GET", "/api/admin/equipe")(c)) return json(await listarEquipe(env));
    if (rota("POST", "/api/admin/equipe")(c)) return json(await convidar(env, await lerJson(req), por, url.origin));
    if (rota("POST", "/api/admin/equipe/link")(c)) return json(await linkNovo(env, (await lerJson(req)).id, por, url.origin));
    if (rota("POST", "/api/admin/equipe/custo")(c)) { const b = await lerJson(req); return json(await mudarVerCusto(env, b.id, b.ver === true, por)); }
    if (rota("POST", "/api/admin/equipe/tirar")(c)) return json(await tirarAcesso(env, (await lerJson(req)).id, por));
  }
  if (rota("POST", "/api/admin/importar")(c)) {
    // só na instalação, com o painel vazio: depois disso quem manda no catálogo é o painel, e importar apagaria o que só existe aqui
    if (await env.DB.prepare("SELECT 1 FROM produtos LIMIT 1").first()) throw new ErroUsuario("O catálogo já está no painel. A importação é só para a primeira vez.", 409);
    const r = await copiarDoSite(env, por, true);
    // estoque já segue o Olist: o catálogo do site não pode trazer de volta o número antigo do estoque
    if ((await Est.get(env, "olist2:auto")) === "1" && (await Est.get(env, "olist2:fase")) === "pronto") await aplicarOlistV2(env, por);
    return json({ produtos: r.produtos });
  }
  if (rota("GET", "/api/admin/espelho")(c)) return json(await situacaoEspelho(env));
  if (rota("GET", "/api/admin/avise")(c)) return json(await painelAvise(env));
  if (rota("PUT", "/api/admin/avise")(c)) { const ajuste = await salvarAjusteAvise(env, await lerJson(req), por); cacheEstoque = null; return json({ ajuste }); }
  if (rota("POST", "/api/admin/avise/teste")(c)) return json(await testarAviso(env, por, url.origin));
  if (rota("POST", "/api/admin/avise/avisado")(c)) return json(await marcarAvisado(env, await lerJson(req), por));
  if (rota("GET", "/api/admin/clube")(c)) return json(await painelClube(env));
  if (rota("PUT", "/api/admin/clube/regras")(c)) {
    if (a.papel && a.papel !== "dono") throw new ErroUsuario("Só o dono muda as regras do clube.", 403);
    const b = await lerJson(req);
    if (b.modo === "ligado" && !String(b.politica ?? "").trim()) throw new ErroUsuario("Para abrir ao público, coloque o endereço da política de privacidade.");
    return json(await salvarRegras(env, b, por));
  }
  if (rota("POST", "/api/admin/clube/membros")(c)) return json(await novoMembro(env, await lerJson(req), por));
  if (rota("POST", "/api/admin/clube/apurar")(c)) { await apurarClube(env); return json(await painelClube(env)); }
  const mcl = url.pathname.match(/^\/api\/admin\/clube\/membros\/(\d+)$/);
  if (mcl && req.method === "GET") return json(await extratoClube(env, Number(mcl[1])));
  if (mcl && req.method === "POST") return json(await mudarMembro(env, Number(mcl[1]), await lerJson(req), por));
  if (rota("GET", "/api/admin/janela")(c)) return json(await resultadoJanela(env));
  if (rota("GET", "/api/admin/avaliacoes")(c)) return json(await painelAvaliacoes(env));
  if (rota("PUT", "/api/admin/avaliacoes/regras")(c)) return json({ regras: await salvarRegrasAvaliacao(env, await lerJson(req), por, url.origin) });
  if (rota("POST", "/api/admin/avaliacoes/teste")(c)) return json(await testarConvite(env, por, url.origin, (await lerJson(req, 4_000)).emailTexto));
  const maa = url.pathname.match(/^\/api\/admin\/avaliacoes\/(foto\/|convite\/)?(DG\d+|\d+)$/);
  if (maa?.[1] === "foto/" && req.method === "GET") return fotoAvaliacao(env, Number(maa[2]), true);
  if (maa?.[1] === "convite/" && req.method === "POST") { const b = await lerJson(req); return json(await convidarAvaliar(env, maa[2], b.marcar === true, por, b.enviou === true)); }
  if (maa && !maa[1] && req.method === "POST") return json(await decidirAvaliacao(env, Number(maa[2]), await lerJson(req), por));
  if (rota("GET", "/api/admin/clientes")(c)) return json(await clientesCompletos(env));
  if (rota("GET", "/api/admin/crm")(c)) return json(await listarCrm(env));
  if (rota("PUT", "/api/admin/crm")(c)) return json(await salvarCrm(env, await lerJson(req, 210_000), por));
  if (rota("POST", "/api/admin/envio/arte")(c)) return json(await guardarArte(env, (await lerJson(req, 2_200_000)).foto));
  if (rota("PUT", "/api/admin/envio/fila")(c)) { const b = await lerJson(req, 210_000); return json(await gravarFila(env, b.de ?? null, b.fila ?? null, por)); }
  const mea = url.pathname.match(/^\/api\/admin\/envio\/arte\/([0-9a-f]{16})$/);
  if (mea && req.method === "GET") return json(await lerArte(env, mea[1]));
  if (rota("GET", "/api/admin/recompra/porcoes")(c)) return json(await porcoesDaLoja(env));
  if (rota("GET", "/api/admin/juntos")(c)) return json(await juntosDoPainel(env));
  if (rota("GET", "/api/admin/recebimentos")(c)) return json({ itens: await listarRecebimentos(env) });
  if (rota("POST", "/api/admin/recebimentos")(c)) return json(await registrarRecebimento(env, await lerJson(req), por));
  const mdv = url.pathname.match(/^\/api\/admin\/pedidos\/(DG\d+)\/(devolvido|cobrar-de-novo)$/);
  if (mdv && req.method === "POST") return json(await (mdv[2] === "devolvido" ? marcarDevolvido : cobrarDeNovo)(env, mdv[1], por));
  const mav = url.pathname.match(/^\/api\/admin\/pedidos\/(DG\d+)\/aviso-conferido$/);
  if (mav && req.method === "POST") return json(await resolverAviso(env, mav[1], (await lerJson(req)).aviso, por));
  const mrd = url.pathname.match(/^\/api\/admin\/recebimentos\/(\d+)\/desfazer$/);
  if (mrd && req.method === "POST") return json(await desfazerRecebimento(env, Number(mrd[1]), por));
  const mvc = url.pathname.match(/^\/api\/admin\/pedidos\/(DG\d+)\/vencimento$/);
  if (mvc && req.method === "POST") return json(await combinarVencimento(env, mvc[1], (await lerJson(req)).vence, por));
  if (rota("GET", "/api/admin/estado")(c)) { const e = await lerEstado(env); return json(e.nfNotas && !(await podeVerCusto(env, a)) ? estadoSemCusto(e) : e); }
  const mes = url.pathname.match(/^\/api\/admin\/estado\/(\w+)$/);
  if (mes && ["PATCH", "PUT"].includes(req.method)) {
    const b = await lerJson(req, 210_000), k = req.method === "PATCH" ? "itens" : "valor";
    // quem não vê o custo recebeu as notas sem ele: ao gravar, o custo guardado continua lá
    if (mes[1] === "nfNotas" && b[k] && typeof b[k] === "object" && !Array.isArray(b[k]) && !(await podeVerCusto(env, a))) b[k] = devolverCusto(b[k], (await lerEstado(env)).nfNotas ?? {});
    return json(await (req.method === "PATCH" ? mudarEstado : gravarEstado)(env, mes[1], b[k], por));
  }
  if (rota("GET", "/api/admin/produtos")(c)) {
    const q = `%${(url.searchParams.get("busca") ?? "").trim()}%`;
    if (url.searchParams.get("completo") === "1") return json(await produtosCompletos(env, await podeVerCusto(env, a)));
    const rows = (await env.DB.prepare("SELECT id, sku, nome, marca, categoria, preco, preco_promo, estoque, reservado, ativo FROM produtos WHERE nome LIKE ?1 OR sku LIKE ?1 ORDER BY ordem LIMIT 500").bind(q).all()).results;
    return json({ itens: rows });
  }
  const mp = url.pathname.match(/^\/api\/admin\/produtos\/(\d+)$/);
  if (mp && req.method === "PATCH") {
    const id = Number(mp[1]);
    const atual = await env.DB.prepare("SELECT * FROM produtos WHERE id=?").bind(id).first<Raw>();
    if (!atual) throw new ErroUsuario("Produto não encontrado.", 404);
    const cats = await categoriasDeProduto(env);
    const corpo = await lerJson(req);
    const mud = validarProdutoPatch(corpo, cats, atual.preco);
    // promoção segue a regra do estoque: vai ao Olist, salvo "só no site"
    let promo: Raw | undefined;
    if ("preco_promo" in mud) { promo = await mudarPromocao(env, id, mud.preco_promo, !!corpo.soSite, por); delete mud.preco_promo; }
    const cols = Object.keys(mud);
    if (!cols.length) return json({ ok: true, promocao: promo });
    await env.DB.prepare(`UPDATE produtos SET ${cols.map((k) => `${k}=?`).join(", ")}, atualizado_em=? WHERE id=?`).bind(...cols.map((k) => mud[k]), agora(), id).run();
    await auditar(env, por, "produto", String(id), "alterar", Object.fromEntries(cols.map((k) => [k, atual[k]])), mud);
    return json({ ok: true, promocao: promo });
  }
  const mco = url.pathname.match(/^\/api\/admin\/produtos\/(\d+)\/codigos$/);
  if (mco && req.method === "PUT") return json(await salvarCodigos(env, Number(mco[1]), await lerJson(req), por));
  // preço e custo com ou sem o Olist (28/12)
  const mcu = url.pathname.match(/^\/api\/admin\/produtos\/(\d+)\/custo$/);
  if (mcu && req.method === "PUT") {
    if (!(await podeVerCusto(env, a))) throw new ErroUsuario("Você não tem acesso ao preço de custo. Quem libera é o dono, em Equipe e login.", 403);
    return json(await salvarCusto(env, Number(mcu[1]), (await lerJson(req)).custo ?? null, por));
  }
  if (rota("POST", "/api/admin/custos/olist")(c)) {
    if (!(await podeVerCusto(env, a))) throw new ErroUsuario("Você não tem acesso ao preço de custo. Quem libera é o dono, em Equipe e login.", 403);
    return json(await custosVoltamAoOlist(env, (await lerJson(req, 200_000)).produtos, por));
  }
  if (rota("PUT", "/api/admin/precos/central")(c)) { soDono(a, "muda quem define os preços"); return json(await mudarCentralPrecos(env, (await lerJson(req)).central, por)); }
  if (rota("POST", "/api/admin/precos/ler")(c)) return json(await lerPrecosAgora(env, String((await lerJson(req)).inicio ?? "")));
  const mvs = url.pathname.match(/^\/api\/admin\/produtos\/(\d+)\/variacoes$/);
  if (mvs && req.method === "PATCH") return json(await salvarVariacoes(env, Number(mvs[1]), await lerJson(req), por));
  const mvf = url.pathname.match(/^\/api\/admin\/produtos\/(\d+)\/variacoes\/foto$/);
  if (mvf && req.method === "PUT") { const b = await lerJson(req, 2_200_000); return json(await fotoVariacao(env, Number(mvf[1]), String(b.rotulo ?? ""), b.foto ?? null, por)); }
  const mft = url.pathname.match(/^\/api\/admin\/produtos\/(\d+)\/foto$/);
  if (mft && req.method === "POST") return json({ foto: await guardarFoto(env, (await lerJson(req, 2_200_000)).foto, `v/${Number(mft[1])}-`, 1_500_000) });
  const mpd = url.pathname.match(/^\/api\/admin\/produtos\/(\d+)\/promo-desfazer-so-site$/);
  if (mpd && req.method === "POST") return json(await desfazerPromoSoSite(env, Number(mpd[1]), por));
  // parceiros: vendas pelo cupom e crédito na loja (22/12)
  if (rota("GET", "/api/admin/parceiros")(c)) {
    const [itens, padroes, acessos] = await Promise.all([listarParceiros(env), padroesParceiro(env), acessosParceiros(env, url.origin)]);
    return json({ itens: itens.map((p) => ({ ...p, acesso: acessos[p.id] ?? null })), padroes });
  }
  const mpa = url.pathname.match(/^\/api\/admin\/parceiros\/(\d+)\/acesso$/);
  if (mpa && req.method === "POST") return json(await mudarAcesso(env, Number(mpa[1]), String((await lerJson(req)).acao ?? ""), por, url.origin));
  const mpad = url.pathname.match(/^\/api\/admin\/parceiros\/padrao\/([a-z]+)$/);
  if (mpad && req.method === "PUT") return json(await salvarPadrao(env, mpad[1], await lerJson(req), por));
  if (rota("POST", "/api/admin/parceiros/foto")(c)) return json({ foto: await guardarFoto(env, (await lerJson(req, 450_000)).foto, "parceiros/", 300_000) });
  // imagem de banner (23/12): fica guardada e sobe para o site junto com a publicação
  if (rota("POST", "/api/admin/banners/foto")(c)) return json({ foto: await guardarFoto(env, (await lerJson(req, 2_200_000)).foto, "banners/", 1_500_000) });
  if (rota("GET", "/api/admin/parceiros/no-ar")(c)) { const cod = (url.searchParams.get("cupom") ?? "").toUpperCase(); return json({ noAr: await cupomNoAr(env, ((await configChave(env, "cupons")) ?? []).find((x: Raw) => x.codigo === cod)) }); }
  const comCupom = async (id: number | null) => json(await salvarParceiro(env, id, await lerJson(req), por, (await configChave(env, "cupons")) ?? [], (l) => trocarCupons(env, l, por), (f) => fotoExiste(env, f)));
  if (rota("POST", "/api/admin/parceiros")(c)) return comCupom(null);
  const mpar = url.pathname.match(/^\/api\/admin\/parceiros\/(\d+)(?:\/link|\/usos(?:\/(\d+)\/desfazer)?)?$/);
  if (mpar) {
    const id = Number(mpar[1]), usos = url.pathname.includes("/usos");
    if (!usos && req.method === "PATCH") return comCupom(id);
    if (url.pathname.endsWith("/link") && req.method === "POST") return json(await ligarLink(env, id, (await lerJson(req)).ligar === true, (await configChave(env, "cupons")) ?? [], (l) => trocarCupons(env, l, por)));
    if (!usos && req.method === "DELETE") return json(await excluirParceiro(env, id, por, (await configChave(env, "cupons")) ?? [], (l) => trocarCupons(env, l, por)));
    if (usos && req.method === "POST") return json(mpar[2] ? await desfazerUso(env, id, Number(mpar[2]), por) : await usarCredito(env, id, await lerJson(req), por));
  }
  if (rota("GET", "/api/admin/cupons")(c)) return json({ itens: (await configChave(env, "cupons")) ?? [] });
  if (rota("PUT", "/api/admin/cupons")(c)) { const b = await lerJson(req); await gravarConfig(env, "cupons", validarCupons(b.itens), por); return json({ ok: true }); }
  // configurações da loja que o painel publica no site (22/12): grava e publica na mesma hora, para o site e o painel não divergirem
  if (rota("GET", "/api/admin/config")(c)) {
    const rows = (await env.DB.prepare("SELECT chave, valor FROM config WHERE chave IN ('cupons','frete','pagamento','letreiroTopo','loja','aparencia','checkoutEmail','checkoutCpf','bannersCampanha','bannersMeio','marcas','temas','compreJunto','busca','botaoWhatsapp','rodape','janelaDesconto','faixaBeneficios','bannersParceria','objetivos','curadoriaObjetivos')").all<{ chave: string; valor: string }>()).results;
    return json({ config: Object.fromEntries(rows.map((r) => [r.chave, JSON.parse(r.valor)])), publicar: !!env.GITHUB_TOKEN && env.PUBLICAR_SITE === "ligado" });
  }
  // o que acabou de ser publicado já chegou à loja que o cliente abre? (24/12: o painel acompanha e avisa) null = não deu para conferir
  if (rota("GET", "/api/admin/site/chegou")(c)) return json({ chegou: await chegouAoSite(env, (url.searchParams.get("config") ?? "").split(",").filter(Boolean), (url.searchParams.get("produtos") ?? "").split(",").filter(Boolean).map(Number)) });
  if (rota("POST", "/api/admin/config/publicar")(c)) {
    if (!env.GITHUB_TOKEN) throw new ErroUsuario("Para publicar no site falta a chave do GitHub (LOJA_GITHUB_TOKEN). Nada foi alterado.", 503);
    const b = await lerJson(req, 200_000);
    const cuponsHoje = (await configChave(env, "cupons")) ?? [], rodapeHoje = (await configChave(env, "rodape")) as Raw;
    const val: Record<string, (v: Raw) => Raw> = { cupons: (v) => validarCupons(v as any), frete: validarFrete, pagamento: validarPagamento, letreiroTopo: validarLetreiro, loja: validarLoja, aparencia: validarAparencia, checkoutEmail: (v) => ({ ...v, ativo: !!v?.ativo, obrigatorio: !!v?.ativo && !!v?.obrigatorio, obrigatorioOnline: v?.obrigatorioOnline !== false }), checkoutCpf: (v) => ({ ativo: !!v?.ativo, ...(typeof v?.dica === "string" && v.dica.trim() ? { dica: v.dica.trim().slice(0, 160) } : {}) }), bannersCampanha: validarBanners, bannersMeio: validarBannersMeio, marcas: validarMarcas, temas: validarTemas, compreJunto: validarCompreJunto, busca: validarBusca, botaoWhatsapp: validarBotaoWhatsapp, rodape: validarRodape, janelaDesconto: (v) => validarJanelaDesconto(v, (b.config?.cupons ?? cuponsHoje) as Raw[], !!String((b.config?.rodape ?? rodapeHoje)?.privacidade ?? "").trim()), faixaBeneficios: validarBeneficios, bannersParceria: validarParcerias, objetivos: validarObjetivos };
    const novos: [string, unknown][] = [];
    for (const [k, v] of Object.entries(b.config ?? {})) { if (!val[k]) throw new ErroUsuario(`Ajuste desconhecido: ${k}.`); novos.push([k, val[k](v as Raw)]); }
    // produtos: mostrar/esconder no site, preço, promoção, categoria e fotos (estoque não: tem tela própria)
    const prods: Raw[] = Array.isArray(b.produtos) ? b.produtos.slice(0, 400) : [];
    const antesProd: Raw[] = [];
    let extras: Raw | null = null;
    const cats = prods.some((x) => "categoria" in x || "extras" in x) ? await categoriasDeProduto(env) : null;
    const comPreco = prods.some((x) => "preco" in x || "precoDe" in x), noOlist = comPreco ? await precosDoOlist(env) : null, central = comPreco ? await centralPrecos(env) : "olist";
    // lê e grava tudo de uma vez: o banco aceita um número limitado de consultas por chamada, e a loja inteira tem de caber (28/12)
    const ids = JSON.stringify(prods.map((x) => Number(x.id))), noBanco = new Map<number, Raw>(), sabDe = new Map<number, Raw[]>();
    if (prods.length) {
      for (const p of (await env.DB.prepare("SELECT id, sku, nome, preco, preco_promo, preco_local, promo_local, promo_olist_status, ativo, categoria, extra FROM produtos WHERE id IN (SELECT value FROM json_each(?))").bind(ids).all<Raw>()).results) noBanco.set(Number(p.id), p);
      if (comPreco || prods.some((x) => "ordem" in x || "ocultos" in x || "fotos" in x))
        for (const v of (await env.DB.prepare("SELECT produto_id, rotulo, sku, ordem, ativo, extra, foto FROM variacoes WHERE produto_id IN (SELECT value FROM json_each(?)) ORDER BY ordem").bind(ids).all<Raw>()).results) sabDe.set(Number(v.produto_id), [...(sabDe.get(Number(v.produto_id)) ?? []), v]);
    }
    for (const x of prods) {
      const a = noBanco.get(Number(x.id));
      if (!a) throw new ErroUsuario("Produto não encontrado: " + x.id, 404);
      if ("preco" in x || "precoDe" in x) a.novoPreco = validarPreco(x, a, central, noOlist!(a.id, (sabDe.get(a.id) ?? []) as { rotulo: string; sku: string | null }[]));
      if ("preco_promo" in x && x.preco_promo != null && !(Number.isInteger(x.preco_promo) && x.preco_promo > 0 && x.preco_promo < (a.novoPreco?.preco ?? a.preco))) throw new ErroUsuario(`${a.nome}: a promoção precisa ser maior que zero e menor que o preço normal.`);
      if ("categoria" in x && !cats!.has(x.categoria)) throw new ErroUsuario(`${a.nome}: escolha uma categoria que existe na loja (com a subcategoria, quando houver).`, 400, "categoria");
      a.mudaCat = "categoria" in x;
      if ("extras" in x) { // características (zero lactose): moram na configuração, por SKU; cada publicação só mexe nos SKUs que mudaram
        if (!Array.isArray(x.extras) || x.extras.length > 10 || x.extras.some((k: unknown) => !cats!.has(String(k)))) throw new ErroUsuario(`${a.nome}: característica que não existe na loja.`, 400, "extras");
        extras ??= { ...((await configChave(env, "subcategoriasExtrasPorSku")) ?? {}) } as Raw;
        if (x.extras.length) extras[a.sku] = [...new Set(x.extras.map(String))]; else delete extras[a.sku];
      }
      a.mudaFotos = "fotos" in x;
      a.sabores = "ordem" in x || "ocultos" in x || a.mudaFotos ? sabDe.get(a.id) ?? [] : [];
      // painel aberto em dois aparelhos: não apaga a troca de fotos que o outro publicou nesse meio tempo
      if (a.mudaFotos && typeof x.fotos?.vistas === "string" && x.fotos.vistas !== fotosVistas(JSON.parse(a.extra), a.sabores.map((v: Raw) => ({ rotulo: v.rotulo, extra: JSON.parse(v.extra) }))))
        throw new ErroUsuario(`${a.nome}: outra tela do painel mudou as fotos deste produto há pouco. Toque em Atualizar para ver como ficou e tente de novo.`, 409);
      antesProd.push(a);
    }
    if (extras) novos.push(["subcategoriasExtrasPorSku", extras]);
    if (!novos.length && !prods.length) return json({ publicado: false, muda: false });
    const antes = await Promise.all(novos.map(([k]) => configChave(env, k)));
    const kl = novos.findIndex(([k]) => k === "loja"); // é para onde vão os pedidos e o Pix combinado
    if (kl >= 0 && (antes[kl] as Raw)?.whatsappNumero !== (novos[kl][1] as Raw).whatsappNumero) soDono(a, "muda o WhatsApp da loja");
    // painel aberto em dois aparelhos (22/12): a tela manda a lista inteira de cupons. cuponsVistos = a lista que ela conhecia;
    // cupom criado ou mudado em outro lugar nesse meio tempo não é apagado.
    const kc = novos.findIndex(([k]) => k === "cupons");
    if (kc >= 0 && Array.isArray(b.cuponsVistos)) {
      const conf: string[] = [];
      novos[kc][1] = validarCupons(mesclarCupons(b.cuponsVistos, antes[kc] ?? [], novos[kc][1], conf) as Raw[]);
      if (conf.length) throw new ErroUsuario(`Outra tela do painel mudou isto há pouco: ${conf.join(", ")}. Atualize e tente de novo.`, 409);
    }
    try {
      for (const [k, v] of novos) await gravarConfig(env, k, v, por);
      const de = new Map(antesProd.map((y) => [Number(y.id), y])), grava: D1PreparedStatement[] = [];
      const cada = (sql: string, l: Raw[]) => env.DB.prepare(sql).bind(agora(), JSON.stringify(l));
      const ol = prods.filter((x) => "ativo" in x).map((x) => ({ id: Number(x.id), v: x.ativo ? 1 : 0 }));
      if (ol.length) grava.push(cada("UPDATE produtos SET ativo=json_extract(j.value,'$.v'), atualizado_em=?1 FROM json_each(?2) j WHERE produtos.id=json_extract(j.value,'$.id')", ol),
        auditarVarios(env, por, "produto", ol.map((x) => ({ chave: x.id, acao: x.v ? "mostrar no site" : "esconder do site", antes: null, depois: null }))));
      const ct = prods.filter((x) => "categoria" in x).map((x) => ({ id: Number(x.id), v: x.categoria })); // "pc" = importado sem categoria, a loja esconde; quem recebe uma categoria deixa de estar sem
      if (ct.length) grava.push(cada("UPDATE produtos SET categoria=json_extract(j.value,'$.v'), extra=CASE WHEN json_extract(extra,'$.pc') THEN json_set(extra,'$.pc',json('false')) ELSE extra END, atualizado_em=?1 FROM json_each(?2) j WHERE produtos.id=json_extract(j.value,'$.id')", ct),
        auditarVarios(env, por, "produto", ct.map((x) => ({ chave: x.id, acao: "categoria", antes: { categoria: de.get(x.id)!.categoria }, depois: { categoria: x.v } }))));
      const pr = antesProd.filter((y) => y.novoPreco).map((y) => ({ id: Number(y.id), ...y.novoPreco })); // antes da promoção, que é conferida contra o preço
      if (pr.length) grava.push(cada("UPDATE produtos SET preco=json_extract(j.value,'$.preco'), preco_local=json_extract(j.value,'$.preco_local'), preco_promo=CASE WHEN preco_promo>=json_extract(j.value,'$.preco') THEN NULL ELSE preco_promo END, atualizado_em=?1 FROM json_each(?2) j WHERE produtos.id=json_extract(j.value,'$.id')", pr),
        auditarVarios(env, por, "produto", pr.map((x) => ({ chave: x.id, acao: x.preco_local ? "preço definido no painel" : "preço do Olist", antes: { preco: de.get(x.id)!.preco, preco_local: de.get(x.id)!.preco_local }, depois: { preco: x.preco, preco_local: x.preco_local } }))));
      if (grava.length) await env.DB.batch(grava);
      const pm = prods.filter((x) => "preco_promo" in x).map((x) => ({ id: Number(x.id), promo: x.preco_promo ?? null }));
      if (pm.length) await mudarPromocoes(env, pm, false, por);
      for (const x of prods) {
        if ("ordem" in x || "ocultos" in x) await salvarVariacoes(env, Number(x.id), { ordem: x.ordem, ocultos: x.ocultos }, por);
        if ("fotos" in x) await salvarFotos(env, Number(x.id), x.fotos ?? {}, por);
      }
      const r = await publicar(env, "aplicar", por);
      recusarConflito(r);
      return json(r);
    } catch (e) {
      // não publicou: volta o banco como estava, para o painel não mostrar algo que o site não tem
      // (produtos primeiro e em um lote só: ou volta tudo, ou nada; não gasta uma consulta por produto)
      const volta: D1PreparedStatement[] = [], um = (sql: string, l: Raw[]) => { if (l.length) volta.push(env.DB.prepare(sql).bind(JSON.stringify(l))); }, NOP = "FROM json_each(?1) j WHERE produtos.id=json_extract(j.value,'$.id')", v = (c: string) => `json_extract(j.value,'$.${c}')`;
      const so = (o: Raw, ks: string[]) => Object.fromEntries(ks.map((k) => [k, o[k] ?? null]));
      um(`UPDATE produtos SET ativo=${v("ativo")}, preco_promo=${v("preco_promo")}, preco=${v("preco")}, preco_local=${v("preco_local")}, promo_local=${v("promo_local")}, promo_olist_status=${v("promo_olist_status")} ${NOP}`, antesProd.map((a) => so(a, ["id", "ativo", "preco_promo", "preco", "preco_local", "promo_local", "promo_olist_status"])));
      um(`UPDATE produtos SET categoria=${v("categoria")}, extra=${v("extra")} ${NOP}`, antesProd.filter((a) => a.mudaCat || a.mudaFotos).map((a) => so(a, ["id", "categoria", "extra"])));
      um(`UPDATE variacoes SET ordem=${v("ordem")}, ativo=${v("ativo")}, extra=${v("extra")}, foto=${v("foto")} FROM json_each(?1) j WHERE variacoes.produto_id=${v("produto_id")} AND variacoes.rotulo=${v("rotulo")}`, antesProd.flatMap((a) => a.sabores).map((x: Raw) => so(x, ["produto_id", "rotulo", "ordem", "ativo", "extra", "foto"])));
      if (volta.length) await env.DB.batch(volta);
      for (const [i, [k]] of novos.entries()) await gravarConfig(env, k, antes[i], por + " (desfeito: não publicou)");
      throw e;
    }
  }
  if (rota("PUT", "/api/admin/config/frete")(c)) { const b = await lerJson(req); await gravarConfig(env, "frete", validarFrete(b), por); return json({ ok: true }); }
  if (rota("GET", "/api/admin/pedidos")(c)) {
    if (url.searchParams.get("completo") === "1") return json(await pedidosCompletos(env));
    const sit = url.searchParams.get("situacao");
    const rows = (await env.DB.prepare(`SELECT p.id, p.numero, p.situacao, p.pagamento_forma, p.pagamento_status, p.entrega, p.total, p.criado_em, COALESCE(p.nome_pedido, c.nome) AS nome, c.telefone FROM pedidos p LEFT JOIN clientes c ON c.id=p.cliente_id ${sit ? "WHERE p.situacao=?" : ""} ORDER BY p.numero DESC LIMIT 200`).bind(...(sit ? [sit] : [])).all()).results;
    return json({ itens: rows, situacoes: SITUACOES });
  }
  const mmp = url.pathname.match(/^\/api\/admin\/pedidos\/(DG\d+)\/mapa$/);
  if (mmp && req.method === "GET") {
    const p = await env.DB.prepare("SELECT endereco FROM pedidos WHERE id=?").bind(mmp[1]).first<Raw>();
    if (!p) throw new ErroUsuario("Pedido não encontrado.", 404);
    let a: Raw = {}; try { a = JSON.parse(p.endereco || "null") || {}; } catch { /* endereço ilegível: sem mapa */ }
    return json({ url: await linkMapa(env, a) });
  }
  const mpe = url.pathname.match(/^\/api\/admin\/pedidos\/(DG\d+)(\/situacao)?$/);
  if (mpe && req.method === "GET" && !mpe[2]) {
    const p = await env.DB.prepare("SELECT p.*, COALESCE(p.nome_pedido, c.nome) AS nome, c.telefone FROM pedidos p LEFT JOIN clientes c ON c.id=p.cliente_id WHERE p.id=?").bind(mpe[1]).first();
    if (!p) throw new ErroUsuario("Pedido não encontrado.", 404);
    const itens = (await env.DB.prepare("SELECT * FROM pedido_itens WHERE pedido_id=? ORDER BY linha").bind(mpe[1]).all()).results;
    const eventos = (await env.DB.prepare("SELECT * FROM pedido_eventos WHERE pedido_id=? ORDER BY id").bind(mpe[1]).all()).results;
    return json({ pedido: p, itens, eventos, podeIrPara: SITUACOES[(p as Raw).situacao]?.vai ?? [] });
  }
  if (mpe && mpe[2] && req.method === "POST") {
    const b = await lerJson(req);
    if (b.para === "cancelado") await barrarSoAqui(env, () => vendaDosPedidos(env), mpe[1]);
    // já saiu da loja: só cancela com a resposta se o produto voltou (29/12)
    const saiu = b.para === "cancelado" && !!(await env.DB.prepare("SELECT 1 FROM pedidos WHERE id=? AND situacao IN ('saiu_entrega','postado','em_transito','entregue','retirado')").bind(mpe[1]).first());
    if (saiu && typeof b.voltou !== "boolean") throw new ErroUsuario("Diga se o produto já voltou para a loja.", 400, "voltou");
    const r = await mudarSituacao(env, mpe[1], b.para, por, { rastreio: b.rastreio, ...(saiu ? { devolucao: true, foraDaLoja: !b.voltou } : {}), nota: saiu ? (b.voltou ? "Cancelado; o produto já voltou para a loja" : "Cancelado; o produto não voltou para a loja") : typeof b.nota === "string" ? b.nota.trim().slice(0, 200) || undefined : undefined });
    // já estava nessa situação: diz quem mudou e quando, para duas pessoas não separarem o mesmo pedido (30/12)
    if ("igual" in r) {
      const u = await env.DB.prepare("SELECT por, em, (SELECT nome FROM admins WHERE email=por) AS nome FROM pedido_eventos WHERE pedido_id=? AND para=? AND de IS NOT para ORDER BY id DESC LIMIT 1").bind(mpe[1], String(b.para)).first<Raw>();
      return json({ ...r, quem: u?.nome ?? (/@/.test(u?.por ?? "@") ? null : u!.por), em: u?.em ?? null, eu: u?.por === por });
    }
    if (b.para === "postado" && (b.empresa || b.url)) await salvarInfoRastreio(env, mpe[1], b, por);
    return json(r);
  }
  // voltar uma etapa, duplicar o cancelado e ver o histórico (Fernando, 30/12)
  const mvd = url.pathname.match(/^\/api\/admin\/pedidos\/(DG\d+)\/(voltar|duplicar|historico)$/);
  if (mvd && req.method === "GET" && mvd[2] === "historico") return json(await historicoDoPedido(env, mvd[1]));
  if (mvd && req.method === "POST" && mvd[2] === "voltar") return json(await voltarEtapa(env, mvd[1], (await lerJson(req)).de, por));
  if (mvd && req.method === "POST" && mvd[2] === "duplicar") return json(await duplicarPedido(env, mvd[1], por));
  // data combinada de entrega ou retirada (29/12): só a loja vê; vazio tira
  const mprev = url.pathname.match(/^\/api\/admin\/pedidos\/(DG\d+)\/prevista$/);
  if (mprev && req.method === "PUT") {
    const v = (await lerJson(req)).data ?? null, ok = v === null || (/^\d{4}-\d{2}-\d{2}$/.test(String(v)) && Number.isFinite(Date.parse(v)) && new Date(v).toISOString().slice(0, 10) === v && v >= "2026-01-01" && v < "2100");
    if (!ok) throw new ErroUsuario("Escolha uma data válida.", 400, "data");
    if (!(await env.DB.prepare("UPDATE pedidos SET prevista_em=? WHERE id=?").bind(v, mprev[1]).run()).meta.changes) throw new ErroUsuario("Pedido não encontrado.", 404);
    await auditar(env, por, "pedido", mprev[1], "data prevista", null, { data: v });
    return json({ ok: true, data: v });
  }
  // Rastreio de transportadora/Correios: a loja lança evento à mão (o automático usa a mesma função).
  const mrs = url.pathname.match(/^\/api\/admin\/pedidos\/(DG\d+)\/rastreio(-info)?$/);
  if (mrs && !mrs[2] && req.method === "POST") { const b = await lerJson(req); return json(await registrarRastreio(env, mrs[1], Array.isArray(b.eventos) ? b.eventos : [b], "loja", por)); }
  if (mrs && mrs[2] && req.method === "PUT") return json(await salvarInfoRastreio(env, mrs[1], await lerJson(req), por));
  const men2 = url.pathname.match(/^\/api\/admin\/pedidos\/(DG\d+)\/entrega$/);
  if (men2 && req.method === "GET") return json(await entregaDoPedido(env, men2[1]));
  if (men2 && req.method === "PUT") return json(await prepararEntrega(env, men2[1], await lerJson(req), por));
  if (rota("GET", "/api/admin/ajustes/mensagens-entrega")(c)) return json({ ...(await mensagensEntrega(env)), padrao: MSG_PADRAO });
  if (rota("PUT", "/api/admin/ajustes/mensagens-entrega")(c)) return json(await salvarMensagensEntrega(env, await lerJson(req), por));
  if (rota("GET", "/api/admin/ajustes/reserva")(c)) return json({ horas: await horasReservaWhatsapp(env) });
  if (rota("PUT", "/api/admin/ajustes/reserva")(c)) {
    const b = await lerJson(req);
    const h = Number(b.horas);
    if (!Number.isInteger(h) || h < 1 || h > 168) throw new ErroUsuario("Use um número inteiro de horas, de 1 a 168 (7 dias).", 400, "horas");
    const antes = await horasReservaWhatsapp(env);
    await env.KV.put("ajuste:reservaWhatsappHoras", String(h));
    await auditar(env, por, "ajuste", "reservaWhatsappHoras", "alterar", antes, h);
    return json({ ok: true, horas: h });
  }
  // Empresa que recebe o Pix e o cartão (26/12): Fernando escolhe no painel
  if (rota("GET", "/api/admin/ajustes/empresas-pagamento")(c)) return json({ ...(await empresasPagamento(env)), opcoes: EMPRESAS_PAGAMENTO, padrao: EMPRESAS_PADRAO, prontas: empresasProntas(env) });
  if (rota("GET", "/api/admin/funil-pagamento")(c)) return json({ semana: await funilPagamento(env, 7), mes: await funilPagamento(env, 30) });
  if (rota("PUT", "/api/admin/ajustes/empresas-pagamento")(c)) {
    soDono(a, "muda a empresa que recebe o pagamento");
    const b = await lerJson(req), antes = await empresasPagamento(env), novo = { ...antes };
    if (b.aviso !== undefined) novo.aviso = b.aviso !== false;
    if (b.zap !== undefined) novo.zap = b.zap !== false;
    for (const k of ["pix", "cartao"] as const) {
      if (b[k] === undefined) continue;
      if (!(EMPRESAS_PAGAMENTO as readonly string[]).includes(String(b[k]))) throw new ErroUsuario("Escolha uma das empresas da lista.", 400, k);
      if (b[k] !== antes[k] && !empresasProntas(env)[b[k] as keyof ReturnType<typeof empresasProntas>]) throw new ErroUsuario(`${b[k] === "asaas" ? "O Asaas" : b[k] === "mercadopago" ? "O Mercado Pago" : "A InfinitePay"} ainda não está configurado para receber dos clientes. Fale com o suporte do site antes de escolher.`, 400, k);
      novo[k] = b[k];
    }
    await env.KV.put("ajuste:empresasPagamento", JSON.stringify(novo));
    await auditar(env, por, "ajuste", "empresasPagamento", "alterar", JSON.stringify(antes), JSON.stringify(novo));
    return json({ ok: true, ...novo });
  }
  // Aviso no celular (26/12): fica na janela do sino
  if (rota("GET", "/api/admin/avisos")(c)) return json(await situacaoAvisos(env, await hashSessao(req)));
  if (rota("GET", "/api/admin/avisos/marca")(c)) return json(await marcaPedidos(env));
  if (rota("PUT", "/api/admin/avisos")(c)) return json({ tipos: await salvarTiposAviso(env, await lerJson(req), por) });
  if (rota("POST", "/api/admin/avisos/aparelho")(c)) return json(await ligarAparelho(env, await lerJson(req), a, await hashSessao(req)));
  if (rota("POST", "/api/admin/avisos/remover")(c)) return json(await removerAparelho(env, await lerJson(req), por));
  if (rota("POST", "/api/admin/avisos/teste")(c)) return json(await avisoDeTeste(env, await lerJson(req)));
  // Presente de aniversário (30/12): nasce desligado; desconto e prazo são regra comercial, só o dono muda
  if (rota("GET", "/api/admin/aniversario/presente")(c)) return json({ ...(await lerPresente(env)), dono: !a.papel || a.papel === "dono" });
  if (rota("PUT", "/api/admin/aniversario/presente")(c)) { soDono(a, "muda o presente de aniversário"); return json({ ...(await salvarPresente(env, await lerJson(req), por)), dono: true }); }
  if (rota("POST", "/api/admin/aniversario/cupom")(c)) return json(await criarPresente(env, await lerJson(req), por, async () => (await configChave(env, "cupons")) ?? [], (l) => trocarCupons(env, l, por)));
  // Limites do pedido online (25/12): Fernando ajusta no painel
  if (rota("GET", "/api/admin/ajustes/limites-pedido")(c)) return json({ ...(await limitesPedido(env)), padrao: LIMITE_PEDIDOS, faixa: FAIXA_LIMITES });
  if (rota("PUT", "/api/admin/ajustes/limites-pedido")(c)) {
    const b = await lerJson(req), antes = await limitesPedido(env), novo = { ...antes };
    const nomes = { ipHora: "pedidos por hora da mesma internet", telefoneHora: "pedidos por hora do mesmo WhatsApp", telefoneAbertos: "pedidos em aberto do mesmo WhatsApp" };
    for (const k of Object.keys(FAIXA_LIMITES) as (keyof typeof FAIXA_LIMITES)[]) {
      if (b[k] === undefined) continue;
      const n = Number(b[k]), [a, z] = FAIXA_LIMITES[k];
      if (!Number.isInteger(n) || n < a || n > z) throw new ErroUsuario(`Use um número inteiro de ${a} a ${z} para ${nomes[k]}.`, 400, k);
      novo[k] = n;
    }
    await env.KV.put("ajuste:limitesPedido", JSON.stringify(novo));
    await auditar(env, por, "ajuste", "limitesPedido", "alterar", JSON.stringify(antes), JSON.stringify(novo));
    return json({ ok: true, ...novo });
  }
  if (rota("GET", "/api/admin/auditoria")(c)) return json({ itens: (await env.DB.prepare("SELECT * FROM auditoria ORDER BY id DESC LIMIT 200").all()).results });
  if (rota("GET", "/api/admin/integracoes")(c)) {
    const est = Object.fromEntries((await env.DB.prepare("SELECT nome, estado, detalhe, ultima_execucao FROM integracoes").all<Raw>()).results.map((r) => [r.nome, r]));
    return json({
      asaas: { ambiente: env.ASAAS_ENV, chave: !!env.ASAAS_API_KEY, webhook: !!env.ASAAS_WEBHOOK_TOKEN, chaveProducao: !!env.ASAAS_API_KEY_PRODUCAO, webhookProducao: !!env.ASAAS_WEBHOOK_TOKEN_PRODUCAO, ligado: pagamentoOnlineAtivo(env) },
      olist: { app: !!(env.OLIST_CLIENT_ID && env.OLIST_CLIENT_SECRET), conectado: !!(await env.KV.get(chaveTokens(env))), v3: env.OLIST_V3 === "ligado" ? "ligado" : "teste", escrita: env.OLIST_ESCRITA === "ligado", ...(est.olist ?? {}) },
      site: { token: !!env.GITHUB_TOKEN, publicar: env.PUBLICAR_SITE === "ligado", repo: env.GITHUB_REPO, donoEstoque: (await env.KV.get("dono:estoque")) ?? "outro_projeto", atrasadoDesde: await siteAtrasado(env) },
      ...(env.TESTE_URL && (!a.papel || a.papel === "dono") ? { teste: env.TESTE_URL } : {}),
    });
  }
  // Estoque do Olist pela API v2 (token): ler aos poucos, conferir, aplicar (22/12)
  if (rota("GET", "/api/admin/olist2")(c)) return json(await situacaoOlistV2(env));
  if (rota("POST", "/api/admin/olist2/ler")(c)) { const r = await passoOlistV2(env); return json({ ...r, ...(await situacaoOlistV2(env)) }); }
  if (rota("GET", "/api/admin/copia")(c)) return json(await situacaoCopia(env));
  if (rota("POST", "/api/admin/copia")(c)) {
    if (a.papel && a.papel !== "dono") throw new ErroUsuario("Só o dono mexe na cópia de segurança.", 403);
    if ((await lerJson(req)).ligar !== true) { await desligarCopia(env, por); return json(await situacaoCopia(env)); }
    const chave = await ligarCopia(env, por);
    return json({ ...(await situacaoCopia(env)), codigo: codigoDoDrive(url.origin, chave, String((await configChave(env, "loja"))?.nome || "Loja")) });
  }
  if (rota("GET", "/api/admin/loja/manutencao")(c)) return json(await situacaoManutencao(env));
  if (rota("POST", "/api/admin/loja/manutencao")(c)) {
    if (a.papel && a.papel !== "dono") throw new ErroUsuario("Só o dono tira o site do ar.", 403);
    const b = await lerJson(req);
    return json(await mudarManutencao(env, b.ligar === true, b.confirmacao, por));
  }
  if (rota("GET", "/api/admin/olist2/escrita")(c)) return json({ modo: env.OLIST_ESCRITA || "desligado", teste: JSON.parse((await Est.get(env, "olist2:escritaTeste")) ?? "[]") });
  if (rota("POST", "/api/admin/olist2/escrita")(c)) {
    if (a.papel && a.papel !== "dono") throw new ErroUsuario("Só o dono escolhe isso.", 403);
    const b = await lerJson(req);
    const l = (Array.isArray(b.codigos) ? b.codigos : []).map((x: unknown) => String(x).trim().toUpperCase().slice(0, 60)).filter(Boolean).slice(0, 20);
    await Est.put(env, "olist2:escritaTeste", JSON.stringify(l)); await auditar(env, por, "olist", "escrita-teste", "códigos do teste de envio", null, l);
    return json({ modo: env.OLIST_ESCRITA || "desligado", teste: l });
  }
  // Claude -> Olist (27/12): só o dono liga e cria a chave
  if (url.pathname === "/api/admin/assistente" || url.pathname === "/api/admin/assistente/chave") {
    if (a.papel && a.papel !== "dono") throw new ErroUsuario("Só o dono mexe nisso.", 403);
    if (rota("GET", "/api/admin/assistente")(c)) return json(await situacaoAssistente(env));
    if (rota("PUT", "/api/admin/assistente")(c)) return json(await mudarAssistente(env, await lerJson(req), por));
    if (rota("POST", "/api/admin/assistente/chave")(c)) return json(await criarChaveAssistente(env, por));
    if (rota("DELETE", "/api/admin/assistente/chave")(c)) return json(await apagarChaveAssistente(env, por));
  }
  if (rota("GET", "/api/admin/olist2/aviso")(c)) { if (a.papel && a.papel !== "dono") throw new ErroUsuario("Só o dono vê este endereço.", 403); return json({ url: await enderecoAvisoOlist(env, url.origin) }); }
  // pedido de teste (22/12): criar, marcar/desmarcar, apagar (só os de teste)
  if (rota("POST", "/api/admin/pedidos/teste")(c)) return json(await criarPedidoTeste(env, por));
  if (rota("POST", "/api/admin/pedidos/apagar-testes")(c)) return json(await apagarPedidosTeste(env, (await lerJson(req)).ids, por));
  if (rota("POST", "/api/admin/asaas/teste")(c)) { const b = await lerJson(req); return json(await testeAsaas(env, String(b.forma ?? "pix"), por)); }
  // pedido do site -> Olist (28/12), desligado: PEDIDOS_OLIST + botão do dono
  if (url.pathname === "/api/admin/pedidos-olist" || url.pathname === "/api/admin/pedidos-olist/opcoes") {
    if (rota("GET", "/api/admin/pedidos-olist")(c)) return json(await situacaoPedidosOlist(env));
    if (a.papel && a.papel !== "dono") throw new ErroUsuario("Só o dono mexe nisso.", 403);
    if (rota("GET", "/api/admin/pedidos-olist/opcoes")(c)) return json(await opcoesPedidosOlist(env));
    if (rota("PUT", "/api/admin/pedidos-olist")(c)) return json(await mudarPedidosOlist(env, await lerJson(req), por));
  }
  const men = url.pathname.match(/^\/api\/admin\/pedidos\/(DG\d+)\/envio-olist$/);
  if (men && !pedidosOlistExiste(env)) throw new ErroUsuario("Esta função ainda não foi liberada.", 409);
  if (men && req.method === "GET") return json(await cadastrosDoPedido(env, men[1]));
  if (men && req.method === "POST") {
    const b = await lerJson(req);
    if (!(await resolverEnvio(env, men[1], b.acao, por, b.contatoId))) throw new ErroUsuario("Este envio já mudou. Atualize a tela.", 409);
    return json({ ok: true });
  }
  const map = url.pathname.match(/^\/api\/admin\/pedidos\/(DG\d+)\/aprovacao-olist$/);
  if (map && req.method === "POST") { if (!pedidosOlistExiste(env)) throw new ErroUsuario("Esta função ainda não foi liberada.", 409); return json(await resolverAprovacao(env, map[1], (await lerJson(req)).acao, por)); }
  // cancelar também no Olist (28/12), desligado: CANCELAR_OLIST + botão do dono
  if (url.pathname === "/api/admin/cancelar-olist") {
    if (req.method === "GET") return json(await situacaoCancelar(env));
    if (req.method === "PUT") { if (a.papel && a.papel !== "dono") throw new ErroUsuario("Só o dono mexe nisso.", 403); return json(await mudarCancelar(env, (await lerJson(req)).modo, por)); }
  }
  if (rota("GET", "/api/admin/cancelar-olist/prever")(c)) return json(await preverCancelar(env, (url.searchParams.get("ids") ?? "").split(","), await vendaDosPedidos(env), () => vendasDiretas(env)));
  const mcol = url.pathname.match(/^\/api\/admin\/pedidos\/((?:DG|OL)\d+)\/cancelar-olist(\/resolver)?$/);
  if (req.method === "POST" && mcol && mcol[2]) return json(await resolverCancelar(env, mcol[1], (await lerJson(req)).acao, por));
  if (req.method === "POST" && mcol && mcol[1].startsWith("OL")) return json(await cancelarVenda(env, mcol[1], await lerJson(req), () => vendasDiretas(env), por));
  if (req.method === "POST" && mcol) return json(await cancelarPedido(env, mcol[1], await lerJson(req), (await vendaDosPedidos(env)).get(mcol[1]), por));
  const mte = url.pathname.match(/^\/api\/admin\/pedidos\/(DG\d+)\/teste$/);
  if (req.method === "POST" && mte) { const b = await lerJson(req); return json(await marcarTeste(env, mte[1], !!b.teste, por)); }
  const mdel = url.pathname.match(/^\/api\/admin\/pedidos\/(DG\d+)$/);
  if (req.method === "DELETE" && mdel) return json(await apagarPedidoTeste(env, mdel[1], por, url.searchParams.get("estornado") === "1"));
  if (rota("GET", "/api/admin/olist2/clientes")(c)) return json(await situacaoClientesOlist(env));
  if (rota("POST", "/api/admin/olist2/clientes/ler")(c)) { const r = await passoClientesOlist(env, 15); return json({ ...r, ...(await situacaoClientesOlist(env)) }); }
  if (rota("GET", "/api/admin/olist2/conferir")(c)) { const { pares: _, ...k } = await conferirOlistV2(env); return json(k); }
  if (rota("POST", "/api/admin/olist2/aplicar")(c)) {
    const b = await lerJson(req);
    if (b.confirmo !== true) throw new ErroUsuario("Confirme antes de aplicar.", 400);
    return json(await aplicarOlistV2(env, por));
  }
  if (rota("POST", "/api/admin/olist2/fora")(c)) {
    const b = await lerJson(req);
    const l = (Array.isArray(b.categorias) ? b.categorias : []).map((x: unknown) => String(x).slice(0, 60)).filter(Boolean).slice(0, 50);
    await Est.put(env, "olist2:fora", JSON.stringify(l)); return json({ fora: l });
  }
  if (rota("POST", "/api/admin/olist2/auto")(c)) { soDono(a, "liga ou desliga o seguir sozinho"); const b = await lerJson(req); await Est.put(env, "olist2:auto", b.ligado ? "1" : "0"); return json(await situacaoOlistV2(env)); }
  if (rota("GET", "/api/admin/olist/conectar")(c)) { soDono(a, "conecta o Olist"); return json({ url: await linkConectar(env) }); }
  if (rota("POST", "/api/admin/olist/sincronizar")(c)) { const b = await lerJson(req); return json(await sincronizarDoOlist(env, b.modo === "aplicar" ? "aplicar" : "simular", { estoque: b.estoque, precos: b.precos, skus: Array.isArray(b.skus) ? b.skus : undefined }, por)); }
  if (rota("POST", "/api/admin/estoque")(c)) {
    // estoque copiado do site: mudar aqui seria apagado na próxima cópia e não chegaria ao site; melhor avisar do que fingir
    if (await espelhoAtivo(env)) throw new ErroUsuario("Por enquanto o estoque vem do Olist para o site. Ajuste no Olist: o painel copia em até 5 minutos.", 409);
    const corpo = await lerJson(req);
    // estoque lido do Olist pelo token: ajuste normal seria desfeito na próxima leitura (1 min); só "só no site" fica
    if (!corpo.soSite && (await Est.get(env, "olist2:auto")) === "1" && !(await env.KV.get("olist:tokens"))
      && !(await escritaOlistV2(env, (await parOlistV2(env, Number(corpo.produtoId), corpo.rotulo ? String(corpo.rotulo) : null))?.codigo)))
      throw new ErroUsuario("O estoque vem do Olist (conferido a cada minuto). Ajuste no Olist, ou marque \"Só no site\" para valer só na loja.", 409);
    return json(await ajustarEstoque(env, corpo, por));
  }
  if (rota("POST", "/api/admin/estoque/desfazer-so-site")(c)) { const b = await lerJson(req); return json(await zerarAjusteLocal(env, Number(b.produtoId), b.rotulo ?? null, por)); }
  if (rota("GET", "/api/admin/estoque/incertos")(c)) return json({ itens: await listarIncertos(env) });
  const minc = url.pathname.match(/^\/api\/admin\/estoque\/incertos\/(\d+)$/);
  if (minc && req.method === "POST") { const b = await lerJson(req); return json(await resolverIncerto(env, Number(minc[1]), String(b.acao ?? ""), por)); }
  if (rota("POST", "/api/admin/estoque/enviar-pendentes")(c)) return json({ estoque: await enviarPendentes(env), promocoes: await enviarPromosPendentes(env) });
  const mh = url.pathname.match(/^\/api\/admin\/estoque\/(\d+)\/historico$/);
  if (mh && req.method === "GET") return json({ itens: await historicoEstoque(env, Number(mh[1]), url.searchParams.get("sabor")) });
  if (rota("POST", "/api/admin/publicar")(c)) { const b = await lerJson(req); return json(await publicar(env, b.modo === "aplicar" ? "aplicar" : "simular", por)); }
  return null;
}

// cache por isolate do estoque público (cada visita à loja lia ~1.100 linhas do banco)
let cacheEstoque: { t: number; corpo: Raw } | null = null;

/** Pago ou passado para Separando: a venda vai ao Olist logo depois da resposta (29/12, Fernando: "quase instantâneo"). É a mesma
 *  fila de cada minuto, que pega a vez no banco: os dois juntos não mandam duas vezes. Falha aqui não chega ao pedido; a fila tenta de novo. */
const vendasNoOlist = async (env: Env) => {
  let andou = 0;
  try { andou = (await enviarPedidosOlist(env, 2, () => vendaAntesDeEnviar(env))).andou; } catch (e) { console.log("pedidos olist", e); }
  // o Cloudflare deixa 50 chamadas por vez, divididas com a leitura do estoque: se o envio já usou muitas, a aprovação fica para o próximo minuto
  if (andou <= 2) try { await aprovarVendasOlist(env); } catch (e) { console.log("aprovar olist", e); } // paga: aprova em seguida (29/12)
};
const logoAoOlist = (env: Env, ctx: ExecutionContext) => { if (pedidosOlistExiste(env)) ctx.waitUntil(vendasNoOlist(env)); };

export default {
  async fetch(req: Request, env: Env, ctx?: ExecutionContext): Promise<Response> {
    const url = new URL(req.url);
    const h = url.pathname.startsWith("/api/parceiro/") ? {} : cors(env, req);
    if (req.method === "OPTIONS") return new Response(null, { status: 204, headers: h });
    // Aviso do Olist "estoque mudou" (tempo real, 22/12): responde na hora e lê o que mudou logo em seguida
    const av = url.pathname.match(/^\/api\/olist\/estoque\/([\w-]{20,})$/);
    if (req.method === "POST" && av) {
      const r = await avisoEstoqueOlist(env, av[1]);
      if (r.ok) { const p = lerAvisoOlist(env); ctx ? ctx.waitUntil(p) : await p; }
      return json({ status: r.ok ? "processado" : "recusado" }, r.ok ? 200 : 401);
    }
    const c: Ctx = { env, req, url, admin: null, ip: req.headers.get("CF-Connecting-IP") ?? "local", depois: (p) => (ctx ? ctx.waitUntil(p) : p) };
    try {
      const pub = await publicas(c);
      // entrou pedido ou aviso de pagamento: avisa o celular da loja depois de responder (a cada minuto confere de novo)
      if (pub && ctx && req.method === "POST" && /^\/api\/(pedido|infinitepay|asaas|mercadopago)(\/|$)/.test(url.pathname)) ctx.waitUntil(avisarPedidos(env).then(() => {}, (e) => console.log("avisos", e)));
      if (pub && ctx && pub.status < 400 && req.method === "POST" && /^\/api\/(infinitepay|asaas|mercadopago)(\/|$)/.test(url.pathname)) logoAoOlist(env, ctx);
      if (pub) { for (const [k, v] of Object.entries(h)) pub.headers.set(k, v); return pub; }
      if (url.pathname.startsWith("/api/assistente/")) return await portaAssistente(env, req, url); // chave própria, sem CORS: não é para navegador
      if (url.pathname.startsWith("/api/admin/")) {
        c.admin = await adminDaSessao(env, req);
        if (!c.admin) return json({ erro: "Entre no painel de novo." }, 401, h);
        // contra CSRF: escrita só vinda do próprio painel (servido pelo próprio servidor em /painel/, ou de uma origem liberada)
        const origem = req.headers.get("Origin");
        if (req.method !== "GET" && origem && origem !== url.origin && !env.ALLOWED_ORIGINS.split(",").map((s) => s.trim()).includes(origem)) return json({ erro: "Origem não permitida." }, 403, h);
        const r = await painel(c);
        if (r && ctx && r.status < 400 && req.method === "POST" && /^\/api\/admin\/(recebimentos|pedidos\/DG\d+\/(situacao|envio-olist|aprovacao-olist))$/.test(url.pathname)) logoAoOlist(env, ctx);
        if (r) { for (const [k, v] of Object.entries(h)) r.headers.set(k, v); return r; }
      }
      return json({ erro: "Não encontrado." }, 404, h);
    } catch (e: any) {
      if (e instanceof ErroUsuario) return json({ erro: e.message, campo: e.campo }, e.status, h);
      console.log("erro interno", e?.stack ?? e);
      return json({ erro: "Erro inesperado no servidor. Tente de novo; se continuar, avise o suporte." }, 500, h);
    }
  },
  async scheduled(ev: ScheduledEvent, env: Env, ctx: ExecutionContext) {
    if (ev.cron === "* * * * *") ctx.waitUntil(avisarPedidos(env).then(() => {}, (e) => console.log("avisos", e)));
    if (ev.cron === "* * * * *") ctx.waitUntil(pedirPorEmail(env).then(() => {}, (e) => console.log("pedir avaliação", String(e))));
    if (ev.cron === "* * * * *") ctx.waitUntil(rodarAvise(env).then(() => {}, (e) => console.log("avise-me", e)));
    if (ev.cron === "* * * * *") ctx.waitUntil(avisarLembretes(env).then(() => {}, (e) => console.log("lembretes", e)));
    // medição do Olist (23/12), só leitura e só dentro da janela pedida no banco; à parte, para não atrasar o resto
    if (ev.cron === "* * * * *" && env.OLIST_CLIENT_ID) ctx.waitUntil(medirOlist(env).then(() => {}, (e) => console.log("medir olist", e)));
    if (ev.cron === "* * * * *" && pedidosOlistExiste(env)) ctx.waitUntil(vendasNoOlist(env));
    if (ev.cron === "* * * * *" && cancelarExiste(env)) ctx.waitUntil(andarCancelamentos(env).then(() => {}, (e) => console.log("cancelar olist", e)));
    if (ev.cron === "* * * * *" && env.OLIST_CLIENT_ID) ctx.waitUntil(minutoOlistV3(env).then(() => {}, (e) => console.log("olist v3 varredura", e)));
    ctx.waitUntil((async () => {
      const minuto = new Date(ev.scheduledTime || Date.now()).getUTCMinutes();
      if (ev.cron !== "* * * * *" || minuto % 5 === 0) { try { await copiarDoSite(env); } catch (e) { console.log("copiar do site", e); } }
      if (ev.cron === "* * * * *" && minuto % 5 === 2) { try { await conferirSiteNoAr(env); } catch (e) { console.log("site no ar", e); } }
      try { const n = await completarCadastros(env, async () => (await configChave(env, "cupons")) ?? [], (l) => trocarCupons(env, l, "sistema (cadastro que ficou sem cupom)"), (f) => fotoExiste(env, f));
        // aproveita e anota se alguma outra parte da loja está em conflito e travaria o botão Publicar
        if (n) await Est.put(env, "publicar:conflitos", JSON.stringify((await publicar(env, "simular", "sistema")).conflitos)); } catch (e) { console.log("completar parceiros", e); }
      // Olist pelo token, só leitura (22/12). Até 15 consultas por minuto no total (o plano do Olist limita 20 a 120/min;
      // sobra para o aviso em tempo real e o botão do painel): estoque primeiro, clientes e pedidos com o que sobrar.
      // metade do limite do plano (o Olist informa: 20 a 120 por minuto); sem saber ainda, 10
      // 1ª carga do estoque: quase todo o limite (para Fernando conferir logo); depois, metade
      const lim = await limiteOlist(env), cargaEstoque = (await Est.get(env, "olist2:fase")) !== "pronto";
      // 22/12: pronto, o estoque relê em rodízio (a lista do Olist vem vazia): volta completa em ~35 min com ~18 por minuto
      const orc = lim ? Math.max(5, lim - 5) : 10;
      const espera = await Est.get(env, "olist2:espera");
      if (!espera || Date.now() - Date.parse(espera) > 60_000) {
        let usadas = 0;
        // ajustes do painel que ainda não chegaram ao Olist (só com envio ligado/teste): antes da leitura, para ela já vir certa
        if (env.OLIST_ESCRITA && env.OLIST_ESCRITA !== "desligado") { try { usadas += (await enviarPendentes(env)).enviados; } catch (e) { console.log("olist envio", e); } }
        // aplicativo do Olist (v3) autorizado: a lista do que mudou põe esses itens na frente da releitura (~1 min)
        // (23/12: o filtro de data não vê venda nem ajuste; com a leitura completa ligada, essa pergunta só gastaria limite)
        if (!cargaEstoque && env.OLIST_CLIENT_ID && (await Est.get(env, "olist3:leitura")) !== "ligado" && (await env.KV.get(chaveTokens(env)))) {
          // 23/12: a lista "o que mudou" do estoque (v3) não traz movimento de estoque (venda do PDV não apareceu); trocada
          // pela origem das vendas (pedido de venda x PDV), que a tela Pedidos usa. O estoque segue pela leitura de pedidos.
          try { await origensPedidosV3(env); } catch (e) { console.log("olist v3 origens", e); }
          // prova de novo uma vez quando ela muda de versão (23/12: sonda do PDV)
          if ((await Est.get(env, "olist3:prova_v")) !== "2") { await Est.put(env, "olist3:prova_v", "2"); try { await provaOlistV3(env); } catch (e) { console.log("olist v3 prova", e); } }
        }
        if (await podeGastar(env, LIMITE_ESTOQUE)) try { const r = await cronOlistV2(env, cargaEstoque ? orc : Math.min(orc, 18)); usadas += r.chamadas ?? 0; await anotarGasto(env, (r as Raw).lidas ?? 0); } catch (e) { console.log("olist v2", e); usadas = orc; }
        // tarefas de fundo só com folga no banco grátis (trava do limite diário, src/gasto-d1.ts)
        const folga = await podeGastar(env, LIMITE_FUNDO);
        const [temGtin, temPend] = await Promise.all([temEsquema(env, "gtin"), temEsquema(env, "pend_pedidos")]);
        if (folga && temGtin && usadas < orc) { try { const n = await passoComplementoOlist(env, orc - usadas); usadas += n; await anotarGasto(env, n * 10); if (n > 0 || minuto % 30 === 0) await anotarGasto(env, await codigosDoOlist(env)); } catch (e) { console.log("olist complemento", e); } }
        if (folga && temPend && usadas < orc) { try { const r = await passoClientesOlist(env, orc - usadas); await anotarGasto(env, (r as Raw).lidas ?? 0); } catch (e) { console.log("olist clientes", e); } }
        await limiteOlist(env);
      }
      // clube de pontos: pedidos a cada 5 min; balcão, aniversário e validade de hora em hora (não faz nada desligado)
      if (minuto % 5 === 0 && ev.cron === "* * * * *") { try { if (await podeGastar(env, LIMITE_FUNDO)) await apurarClube(env, undefined, minuto === 0); } catch (e) { console.log("clube", e); } }
      if (ev.cron === "* * * * *") return; // a cada minuto só isso; o resto roda no de 3 em 3 horas
      try { await limparAvise(env); } catch (e) { console.log("limpar avise-me", e); }
      await expirarReservas(env, async (id) => (await pagoNaEmpresa(env, id)) !== "nao");
      // Leve junto: refaz os pares das vendas de 3 em 3 horas, se o banco tem folga
      try { if (await podeGastar(env, LIMITE_FUNDO)) await apurarJuntos(env); } catch (e) { console.log("compram junto", e); }
      try { await limparRegistrosAntigos(env); } catch (e) { console.log("limpar registros", e); }
      // aplicativo em teste (23/12): só renova o token (o de renovação vence em 1 dia) e refaz a prova de leitura
      if (env.OLIST_V3 !== "ligado" && (await env.KV.get(chaveTokens(env)))) {
        try { await tokenAcesso(env, true); await provaOlistV3(env); } catch (e) { console.log("olist v3 teste", e); }
      }
      if (await env.KV.get("olist:tokens")) {
        try { await tokenAcesso(env, true); } catch (e) { console.log("olist renovar", e); }
        // dois sentidos: manda os ajustes do painel (estoque e promoção) e traz estoque, preço e promoção do Olist
        try { await enviarPendentes(env); await enviarPromosPendentes(env); } catch (e) { console.log("olist enviar", e); }
        if ((await env.KV.get("olist:auto")) !== "0") { try { await sincronizarDoOlist(env, "aplicar", { estoque: true, precos: true }); } catch (e) { console.log("olist sync", e); } }
      }
    })());
  },
};
