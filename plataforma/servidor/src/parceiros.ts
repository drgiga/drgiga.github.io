// Parceiros da loja (22/12): cada venda feita com o cupom do parceiro vira CRÉDITO NA LOJA para ele, contado em reais.
// Quem indica a loja (influenciador, academia, personal) recebe a comissão em PIX (parceiros.recebe); a conta é a mesma e o painel só registra o que foi pago.
// Base do crédito e da comissão = produtos pagos que o cupom cobre (pedidos.base_cupom: já sem cupom e Pix), sem frete. Libera quando o pedido é entregue ou retirado.
// Nada é gravado por venda: o crédito é calculado dos pedidos, então cancelar um pedido tira o crédito sozinho.
import type { Env, Raw } from "./tipos";
import { ErroUsuario, agora, auditar, soDigitos } from "./util";
import { limparPcts } from "./validar";
import { Est } from "./estado-sync";

export const TIPOS_PARCEIRO = ["nutri", "infl", "acad", "pers"];
/** Link único para clientes antigos (Fernando, 22/12): mesma página e desconto, sem crédito para ninguém. Fica sem linha em parceiro_taxas. */
export const CLIENTES = "cli";
/** Quem indica a loja: comissão em Pix e um padrão só para os três (Fernando, 22/12). */
export const INDICAM = ["infl", "acad", "pers"];
const LIBERADO = ["entregue", "retirado"];
/** Compra do próprio nutricionista não gera crédito (regra da parceria, 28/12). Vale para pedidos desta data em diante; os de antes não mudam sozinhos. */
const PROPRIO_DESDE = "2026-12-28T00:00:00.000Z";
/** DDD + 8 últimos números: o mesmo celular com ou sem o 55 e com ou sem o 9 da frente. */
const semPais = (t: unknown) => { const d = soDigitos(t), n = d.length >= 12 && d.startsWith("55") ? d.slice(2) : d; return n.length === 11 && n[2] === "9" ? n.slice(0, 2) + n.slice(3) : n; };
const NAO_CONTA = ["cancelado", "expirado", "aguardando_pagamento"];

const validarPct = (v: unknown) => {
  const n = Number(v);
  if (!(n > 0 && n <= 40)) throw new ErroUsuario("O ganho do parceiro precisa ser um percentual maior que 0 e até 40.", 400, "pct");
  return n;
};
function validarDados(b: Raw) {
  const nome = String(b.nome ?? "").trim().slice(0, 60);
  if (nome.length < 3) throw new ErroUsuario("Escreva o nome do parceiro.", 400, "nome");
  if (b.tipo !== CLIENTES && !TIPOS_PARCEIRO.includes(b.tipo)) throw new ErroUsuario("Escolha o tipo de parceiro.", 400, "tipo");
  const telefone = soDigitos(b.telefone);
  if (telefone && (telefone.length < 10 || telefone.length > 13)) throw new ErroUsuario("Coloque o WhatsApp com DDD.", 400, "telefone");
  return { nome, tipo: b.tipo as string, telefone: telefone || null };
}
/** Como o parceiro recebe e a chave Pix dele. Campo que não veio continua como estava; cadastro novo segue o tipo. */
function validarRecebe(b: Raw, tipo: string, antes?: Raw) {
  const recebe = tipo === CLIENTES ? "credito" : b.recebe ?? antes?.recebe ?? (INDICAM.includes(tipo) ? "pix" : "credito");
  if (!["credito", "pix"].includes(recebe)) throw new ErroUsuario("Escolha como o parceiro recebe.", 400, "recebe");
  const chave = b.chavePix === undefined ? antes?.chave_pix ?? null : String(b.chavePix ?? "").trim().slice(0, 100) || null;
  return { recebe: recebe as "credito" | "pix", chave };
}
async function buscar(env: Env, id: number) {
  const p = await env.DB.prepare("SELECT * FROM parceiros WHERE id=?").bind(id).first<Raw>();
  if (!p) throw new ErroUsuario("Parceiro não encontrado.", 404);
  return p;
}

/** Percentual que valia na data do pedido. Venda anterior ao cadastro usa o primeiro percentual. */
export function taxaEm(taxas: { pct: number; desde: string }[], data: string) {
  let pct = taxas[0]?.pct ?? 0;
  for (const t of taxas) if (t.desde <= data) pct = t.pct;
  return pct;
}

export async function listarParceiros(env: Env, so?: number) {
  const f = so ? "WHERE id=?" : "", fp = so ? "WHERE parceiro_id=?" : "", arg = so ? [so] : [];
  const [ps, ts, us, vs, cs, as] = await Promise.all([
    env.DB.prepare(`SELECT * FROM parceiros ${f} ORDER BY nome`).bind(...arg).all<Raw>(),
    env.DB.prepare(`SELECT * FROM parceiro_taxas ${fp} ORDER BY desde`).bind(...arg).all<Raw>(),
    env.DB.prepare(`SELECT * FROM parceiro_usos ${fp} ORDER BY id DESC`).bind(...arg).all<Raw>(),
    env.DB.prepare(`SELECT r.id AS parceiro_id, p.id, p.numero, p.situacao, p.subtotal, p.desconto, p.desconto_pix, p.base_cupom, p.criado_em, COALESCE(p.nome_pedido, c.nome) AS cliente, c.telefone AS tel
      FROM parceiros r JOIN pedidos p ON (p.cupom=r.cupom OR p.cupom_digitado=r.cupom) LEFT JOIN clientes c ON c.id=p.cliente_id
      WHERE p.teste=0 AND p.situacao NOT IN (${NAO_CONTA.map(() => "?").join(",")}) ${so ? "AND r.id=?" : ""} ORDER BY p.numero DESC`).bind(...NAO_CONTA, ...arg).all<Raw>(),
    env.DB.prepare("SELECT r.id FROM parceiros r WHERE EXISTS (SELECT 1 FROM pedidos p WHERE p.cupom=r.cupom) OR EXISTS (SELECT 1 FROM pedidos p WHERE p.cupom_digitado=r.cupom)").all<{ id: number }>(),
    env.DB.prepare(`SELECT parceiro_id, pedido_id, devolvido, proprio FROM parceiro_ajustes ${fp}`).bind(...arg).all<Raw>(),
  ]);
  const ajustes = new Map(as.results.map((a) => [`${a.parceiro_id}/${a.pedido_id}`, a]));
  const comPedido = new Set(cs.results.map((x) => x.id)); // até pedido cancelado: ele pode voltar
  return ps.results.map((p) => {
    const taxas = ts.results.filter((t) => t.parceiro_id === p.id) as any[];
    const vendas = vs.results.filter((v) => v.parceiro_id === p.id && v.base_cupom !== 0).map((v) => {
      // pedido anterior à lista de produtos no cupom (base_cupom nulo): conta o pedido inteiro, como antes
      const pago = v.base_cupom ?? Math.max(0, v.subtotal - v.desconto - v.desconto_pix), pct = taxaEm(taxas, v.criado_em), aj = ajustes.get(`${p.id}/${v.id}`);
      const devolvido = Math.min(pago, aj?.devolvido ?? 0), base = pago - devolvido;
      const mesmoTel = p.tipo === "nutri" && !!p.telefone && v.criado_em >= PROPRIO_DESDE && semPais(p.telefone) === semPais(v.tel), proprio = aj?.proprio == null ? mesmoTel : !!aj.proprio;
      return { id: v.id, numero: v.numero, situacao: v.situacao, cliente: v.cliente, em: v.criado_em, pago, devolvido, proprio, base, pct, credito: proprio ? 0 : Math.round((base * pct) / 100), liberado: LIBERADO.includes(v.situacao) };
    });
    const usos = us.results.filter((u) => u.parceiro_id === p.id).map((u) => ({ id: u.id, valor: u.valor, forma: u.forma ?? "credito", nota: u.nota, por: u.por, em: u.em, desfeito: !!u.desfeito_em }));
    const soma = (l: number[]) => l.reduce((a, x) => a + x, 0);
    const liberado = soma(vendas.filter((v) => v.liberado).map((v) => v.credito)), usado = soma(usos.filter((u) => !u.desfeito).map((u) => u.valor));
    return { id: p.id, nome: p.nome, tipo: p.tipo, telefone: p.telefone, recebe: (p.recebe ?? "credito") as "credito" | "pix", chavePix: (p.chave_pix ?? null) as string | null, cupom: p.cupom, temPedido: comPedido.has(p.id), criado_em: p.criado_em, pct: taxas[taxas.length - 1]?.pct ?? 0,
      vendido: soma(vendas.map((v) => v.base)), aLiberar: soma(vendas.filter((v) => !v.liberado).map((v) => v.credito)), liberado, usado, saldo: liberado - usado, vendas, usos };
  });
}

function codigoValido(v: unknown) {
  const cupom = String(v ?? "").trim().toUpperCase();
  if (!/^[A-Z0-9]{3,20}$/.test(cupom)) throw new ErroUsuario("O cupom precisa ter de 3 a 20 letras ou números, sem espaço nem acento.", 400, "cupom");
  return cupom;
}
/** Tudo que pode dar errado no cadastro, conferido antes de mexer no site. */
async function conferirNovo(env: Env, b: Raw) {
  const d = validarDados(b), pct = d.tipo === CLIENTES ? null : validarPct(b.pct);
  const cupom = codigoValido(b.cupom);
  if (await env.DB.prepare("SELECT 1 FROM parceiros WHERE cupom=?").bind(cupom).first()) throw new ErroUsuario("Já existe um parceiro com esse cupom.", 409, "cupom");
  return { d, pct, cupom, rec: validarRecebe(b, d.tipo) };
}
export async function criarParceiro(env: Env, b: Raw, por: string) {
  const { d, pct, cupom, rec } = await conferirNovo(env, b), t = agora();
  await env.DB.batch([
    env.DB.prepare("INSERT INTO parceiros (nome, tipo, telefone, cupom, criado_em, recebe, chave_pix) VALUES (?,?,?,?,?,?,?)").bind(d.nome, d.tipo, d.telefone, cupom, t, rec.recebe, rec.chave),
    ...(pct == null ? [] : [env.DB.prepare("INSERT INTO parceiro_taxas (parceiro_id, pct, desde) SELECT id, ?, ? FROM parceiros WHERE cupom=?").bind(pct, t, cupom)]),
  ]);
  const p = (await env.DB.prepare("SELECT id FROM parceiros WHERE cupom=?").bind(cupom).first<{ id: number }>())!;
  await auditar(env, por, "parceiro", String(p.id), "criar", null, { ...d, cupom, pct, recebe: rec.recebe });
  return { ok: true, id: p.id };
}

async function conferirMudanca(env: Env, id: number, b: Raw) {
  const antes = await buscar(env, id), d = validarDados(b), pct = d.tipo === CLIENTES ? null : validarPct(b.pct);
  // com crédito e sem crédito não se misturam: mudar o tipo apagaria ou criaria crédito das vendas que já aconteceram
  if ((antes.tipo === CLIENTES) !== (d.tipo === CLIENTES)) throw new ErroUsuario("O link dos clientes antigos não vira parceiro, nem o contrário. Crie um cadastro novo.", 400, "tipo");
  // o código só muda enquanto nenhum pedido o usou: as vendas e o crédito do parceiro são achados por ele
  const cupom: string = b.cupom == null ? antes.cupom : codigoValido(b.cupom);
  if (cupom !== antes.cupom) {
    if (await env.DB.prepare("SELECT 1 FROM pedidos WHERE cupom=? OR cupom_digitado=? LIMIT 1").bind(antes.cupom, antes.cupom).first()) throw new ErroUsuario("Esse cupom já tem pedidos, então o código não muda mais.", 409, "cupom");
    if (await env.DB.prepare("SELECT 1 FROM parceiros WHERE cupom=?").bind(cupom).first()) throw new ErroUsuario("Já existe um parceiro com esse cupom.", 409, "cupom");
  }
  return { antes, d, pct, cupom, rec: validarRecebe(b, d.tipo, antes) };
}
export async function alterarParceiro(env: Env, id: number, b: Raw, por: string) {
  const { antes, d, pct, cupom, rec } = await conferirMudanca(env, id, b);
  const atual = await env.DB.prepare("SELECT pct FROM parceiro_taxas WHERE parceiro_id=? ORDER BY desde DESC LIMIT 1").bind(id).first<{ pct: number }>();
  const st = [env.DB.prepare("UPDATE parceiros SET nome=?, tipo=?, telefone=?, cupom=?, recebe=?, chave_pix=? WHERE id=?").bind(d.nome, d.tipo, d.telefone, cupom, rec.recebe, rec.chave, id)];
  if (pct != null && atual?.pct !== pct) st.push(env.DB.prepare("INSERT INTO parceiro_taxas (parceiro_id, pct, desde) VALUES (?,?,?)").bind(id, pct, agora()));
  await env.DB.batch(st);
  await auditar(env, por, "parceiro", String(id), "alterar", { nome: antes.nome, tipo: antes.tipo, telefone: antes.telefone, cupom: antes.cupom, pct: atual?.pct, recebe: antes.recebe }, { ...d, cupom, pct, recebe: rec.recebe, ...(rec.chave !== antes.chave_pix ? { chavePix: "alterada" } : {}) }); // a chave em si não vai para o histórico
  return { ok: true };
}

/** Cadastro e cupom de uma vez (22/12): confere tudo, publica o cupom e só então grava o parceiro. Se o site não aceitar,
 *  nada fica salvo pela metade. Mexe só no cupom deste parceiro: os outros são os que estão no banco agora.
 *  cupomSite = { valor, skus?, pcts?, pagina?, substituir? }; sem ele, muda só o cadastro. trocar grava e publica os cupons. */
export async function salvarParceiro(env: Env, id: number | null, b: Raw, por: string, cupons: Raw[], trocar: (novos: Raw[]) => Promise<void>, fotoExiste: (f: string) => Promise<boolean>) {
  const mudanca = id ? await conferirMudanca(env, id, b) : null, codigo = mudanca?.cupom ?? (await conferirNovo(env, b)).cupom, s = b.cupomSite;
  const acharCupom = (k: string) => cupons.find((c) => String(c.codigo).toUpperCase() === k), velho: string = mudanca?.antes.cupom ?? codigo;
  if (codigo !== velho && acharCupom(codigo)) throw new ErroUsuario(`O cupom ${codigo} já existe na loja. Escolha outro código.`, 409, "cupom");
  if (codigo !== velho && !s && acharCupom(velho)) throw new ErroUsuario("Para mudar o código, o desconto precisa ir junto.", 400, "cupom");
  let publicado = false;
  if (s) {
    const atual = acharCupom(velho);
    if (atual && atual.tipo !== "percent") throw new ErroUsuario(`O cupom ${codigo} dá desconto em reais. Mude em Cupons.`, 409, "cupom");
    if (!id && atual && !s.substituir) throw new ErroUsuario(`O cupom ${codigo} já existe na loja. Escolha outro código.`, 409, "cupom_existe");
    if (s.pagina?.foto && s.pagina.foto !== atual?.pagina?.foto && !(await fotoExiste(s.pagina.foto))) throw new ErroUsuario("A foto não chegou. Escolha a foto de novo.", 400, "foto");
    const { skus, pcts, pagina, ...resto } = atual ?? { codigo, tipo: "percent", min: null, primeira: false, ativo: true };
    const novo = { ...resto, codigo, valor: s.valor, ...(s.skus ? { skus: s.skus } : {}), ...(s.pcts ? { pcts: s.pcts } : {}), ...(s.pagina ? { pagina: s.pagina } : {}) };
    await trocar(atual ? cupons.map((c) => (c === atual ? novo : c)) : [...cupons, novo]);
    publicado = true;
  }
  const r = id ? { ...(await alterarParceiro(env, id, b, por)), id } : await criarParceiro(env, b, por);
  return { ...r, publicado };
}

/** Padrão por tipo: só preenche o cadastro novo (o que já existe não muda). */
export async function padroesParceiro(env: Env): Promise<Raw> {
  const r = await env.DB.prepare("SELECT tipo, valor FROM parceiro_padrao").all<{ tipo: string; valor: string }>();
  return Object.fromEntries(r.results.map((x) => [x.tipo, JSON.parse(x.valor)]));
}
export async function salvarPadrao(env: Env, tipo: string, b: Raw, por: string) {
  const tipos = tipo === "indica" ? INDICAM : [tipo]; // "indica" = o padrão único de quem indica a loja
  if (!tipos.every((t) => TIPOS_PARCEIRO.includes(t))) throw new ErroUsuario("Escolha o tipo de parceiro.", 400, "tipo");
  const desconto = Number(b.desconto), credito = validarPct(b.credito), marca = String(b.marca ?? "").trim().slice(0, 80);
  if (!(desconto > 0 && desconto <= 90)) throw new ErroUsuario("O desconto do cliente precisa ser maior que 0 e até 90.", 400, "desconto");
  const skus = marca ? b.skus : [];
  if (!Array.isArray(skus) || skus.length > 500 || !skus.every((s: unknown) => typeof s === "string" && !!s)) throw new ErroUsuario("Lista de produtos inválida.", 400, "skus");
  if (marca && !skus.length) throw new ErroUsuario("Marque pelo menos um produto para o cupom.", 400, "skus");
  const pcts = limparPcts(b.pcts ?? {}, skus, desconto, "Padrão");
  const v = { desconto, credito, marca, titulo: String(b.titulo ?? "").trim().slice(0, 40), skus, ...(Object.keys(pcts).length ? { pcts } : {}) }, antes = (await padroesParceiro(env))[tipos[0]] ?? null;
  await env.DB.batch(tipos.map((t) => env.DB.prepare("INSERT INTO parceiro_padrao (tipo, valor, atualizado_em, por) VALUES (?,?,?,?) ON CONFLICT(tipo) DO UPDATE SET valor=excluded.valor, atualizado_em=excluded.atualizado_em, por=excluded.por")
    .bind(t, JSON.stringify(v), agora(), por)));
  await auditar(env, por, "parceiro", "padrão " + tipo, "alterar padrão", antes, v);
  return { ok: true };
}

/** Liga ou desliga a página e o desconto do parceiro, sem mexer no resto do cupom. */
export async function ligarLink(env: Env, id: number, ligar: boolean, cupons: Raw[], trocar: (novos: Raw[]) => Promise<void>) {
  const p = await buscar(env, id), c = cupons.find((x) => String(x.codigo).toUpperCase() === p.cupom);
  if (!c) throw new ErroUsuario("O cupom ainda não está no site. Toque em Editar e depois em Salvar.", 409);
  if ((c.ativo !== false) !== ligar) await trocar(cupons.map((x) => (x === c ? { ...c, ativo: ligar } : x)));
  return { ok: true, ligado: ligar };
}

/** Só para cadastro feito errado: com venda ou crédito usado, o histórico fica. A página e o cupom dela saem do site junto,
 *  senão o desconto continuaria valendo para quem tem o link. Cupom comum da loja (sem página) fica. */
export async function excluirParceiro(env: Env, id: number, por: string, cupons: Raw[], trocar: (novos: Raw[]) => Promise<void>) {
  const p = await buscar(env, id), [r] = await listarParceiros(env, id);
  if (r.vendas.length || r.usos.length) throw new ErroUsuario("Esse parceiro já tem vendas ou pagamento registrado, então não dá para excluir. Para parar, desligue o cupom dele.", 409);
  const resto = cupons.filter((c) => !(c.pagina && String(c.codigo).toUpperCase() === p.cupom));
  if (resto.length !== cupons.length) await trocar(resto);
  await env.DB.batch([env.DB.prepare("DELETE FROM parceiro_taxas WHERE parceiro_id=?").bind(id), env.DB.prepare("DELETE FROM parceiros WHERE id=?").bind(id)]);
  await auditar(env, por, "parceiro", String(id), "excluir", p, null);
  return { ok: true };
}

export async function usarCredito(env: Env, id: number, b: Raw, por: string) {
  const pix = (await buscar(env, id)).recebe === "pix", valor = Number(b.valor);
  if (!Number.isInteger(valor) || valor <= 0) throw new ErroUsuario(pix ? "Digite o valor do Pix que você pagou." : "Digite o valor do crédito usado.", 400, "valor");
  const [p] = await listarParceiros(env, id);
  if (valor > p.saldo) throw new ErroUsuario(`${pix ? "A comissão a pagar" : "O crédito disponível"} é R$ ${(Math.max(0, p.saldo) / 100).toFixed(2).replace(".", ",")}.`, 409, "valor");
  // o total usado que esta conta viu precisa continuar igual: dois toques ao mesmo tempo não gastam o crédito duas vezes
  const r = await env.DB.prepare(`INSERT INTO parceiro_usos (parceiro_id, valor, nota, por, em, forma) SELECT ?,?,?,?,?,?
    WHERE (SELECT COALESCE(SUM(valor),0) FROM parceiro_usos WHERE parceiro_id=? AND desfeito_em IS NULL)=?`)
    .bind(id, valor, String(b.nota ?? "").trim().slice(0, 120) || null, por, agora(), pix ? "pix" : "credito", id, p.usado).run();
  if (!r.meta.changes) throw new ErroUsuario("O saldo mudou agora há pouco. Confira o saldo e tente de novo.", 409);
  await auditar(env, por, "parceiro", String(id), pix ? "comissão paga em Pix" : "crédito usado", { saldo: p.saldo }, { valor, saldo: p.saldo - valor });
  return { ok: true };
}

/** Devolução ou compra própria em uma venda: muda só a conta do parceiro. Pedido, estoque e dinheiro do cliente são resolvidos fora daqui. */
export async function ajustarVenda(env: Env, id: number, pedido: string, b: Raw, por: string) {
  const [p] = await listarParceiros(env, id), v = p?.vendas.find((x) => x.id === pedido);
  if (!p || !v) throw new ErroUsuario("Venda não encontrada.", 404);
  if (p.tipo === CLIENTES) throw new ErroUsuario("Esse link não gera crédito, então não há o que ajustar.", 400);
  const devolvido = b.devolvido === undefined ? v.devolvido : Number(b.devolvido);
  if (!Number.isInteger(devolvido) || devolvido < 0 || devolvido > v.pago) throw new ErroUsuario(`O valor devolvido vai de zero até R$ ${(v.pago / 100).toFixed(2).replace(".", ",")}.`, 400, "devolvido");
  if (b.proprio !== undefined && typeof b.proprio !== "boolean") throw new ErroUsuario("Diga se a compra é do próprio parceiro.", 400, "proprio");
  const proprio = b.proprio === undefined || b.proprio === v.proprio ? null : Number(b.proprio); // null: fica como estava
  await env.DB.prepare(`INSERT INTO parceiro_ajustes (parceiro_id, pedido_id, devolvido, proprio, por, em) VALUES (?,?,?,?,?,?)
    ON CONFLICT(parceiro_id, pedido_id) DO UPDATE SET devolvido=excluded.devolvido, proprio=COALESCE(excluded.proprio, proprio), por=excluded.por, em=excluded.em`).bind(id, pedido, devolvido, proprio, por, agora()).run();
  await auditar(env, por, "parceiro", String(id), "ajustar venda", { pedido, devolvido: v.devolvido, proprio: v.proprio }, { devolvido, proprio: b.proprio ?? v.proprio });
  return { ok: true };
}

export async function desfazerUso(env: Env, id: number, uso: number, por: string) {
  const r = await env.DB.prepare("UPDATE parceiro_usos SET desfeito_em=? WHERE id=? AND parceiro_id=? AND desfeito_em IS NULL").bind(agora(), uso, id).run();
  if (!r.meta.changes) throw new ErroUsuario("Esse registro já foi desfeito.", 409);
  await auditar(env, por, "parceiro", String(id), "desfazer pagamento ou crédito usado", { uso }, null);
  return { ok: true };
}

const COMPLETAR = "parceiros:completar";
/** Cadastro que ficou sem o cupom no site (22/12): a fila diz quais são ({ id, foto? }) e o servidor cria o cupom com o
 *  padrão do tipo, pela mesma gravação do botão Salvar. Tenta até 5 vezes e guarda o motivo. Quem já tem cupom não é tocado. */
export async function completarCadastros(env: Env, lerCupons: () => Promise<Raw[]>, trocar: (novos: Raw[]) => Promise<void>, fotoExiste: (f: string) => Promise<boolean>) {
  const txt = await Est.get(env, COMPLETAR);
  if (!txt) return 0;
  const { itens, vez = 0 } = JSON.parse(txt) as { itens: { id: number; foto?: string }[]; vez?: number }, faltam: typeof itens = [];
  let feitos = 0, erro = "";
  if (vez >= 5) return 0;
  for (const x of itens) {
    try {
      const [p] = await listarParceiros(env, x.id), cupons = await lerCupons(), padroes = await padroesParceiro(env), cli = p?.tipo === CLIENTES;
      // clientes antigos: descontos iguais aos dos nutricionistas, com o nome e a frase próprios da página (como na tela de cadastro)
      const pad = cli ? padroes.nutri && { ...padroes.nutri, ...padroes.cli } : p && padroes[p.tipo];
      if (!p || !pad?.marca || cupons.some((c) => String(c.codigo).toUpperCase() === p.cupom)) continue;
      await salvarParceiro(env, p.id, { nome: p.nome, tipo: p.tipo, telefone: p.telefone, pct: p.pct || pad.credito,
        cupomSite: { valor: pad.desconto, skus: pad.skus, pcts: pad.pcts, pagina: { nome: (cli && pad.nome) || p.nome, titulo: pad.titulo, marca: pad.marca, ...(p.tipo === "nutri" ? {} : { tipo: p.tipo }), ...(x.foto ? { foto: x.foto } : {}) } } }, "sistema (cadastro que ficou sem cupom)", cupons, trocar, fotoExiste);
      feitos++;
    } catch (e: any) { faltam.push(x); erro = String(e?.message ?? e).slice(0, 300); }
  }
  if (faltam.length) await Est.put(env, COMPLETAR, JSON.stringify({ itens: faltam, vez: vez + 1, erro })); else await Est.delete(env, COMPLETAR);
  return feitos;
}
