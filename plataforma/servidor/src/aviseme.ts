// Avise-me quando chegar (27/12, aprovado por Fernando): o cliente deixa e-mail ou WhatsApp no sabor ou produto esgotado e é avisado
// quando ele volta. O e-mail sai sozinho; quem só deixou WhatsApp aparece no painel para a loja avisar com um toque.
// Só LÊ o estoque deste banco: serve com o Olist, com este sistema como central ou com a cópia do site.
import type { Env, Raw } from "./tipos";
import { ErroUsuario, agora, auditar, soDigitos, tokenAleatorio, siteArquivos } from "./util";
import { emailLigado, emailValido, esc, mandarEmail, moldura } from "./email";
import { avisarLoja } from "./avisos";
import { Est } from "./estado-sync";

const ENDERECO = "avise:endereco";

export const TEXTO_PADRAO = "{produto} voltou! Você pediu para a gente avisar. Enquanto durar o estoque.";
export interface Ajuste { ativo: boolean; lista: boolean; email: boolean; celular: boolean; texto: string }
const CHAVE = "ajuste:avise", MIN = 60_000, DIA = 86400_000;
const TENTATIVAS = 6, POR_VEZ = 40, POR_HORA = 20, POR_CONTATO = 20;
/** Estoque que volta e some (reserva desfeita, contagem no meio) não avisa ninguém: precisa continuar lá por 5 minutos. */
const FIRME = (env: Env) => (env.AMBIENTE === "teste" ? 0 : 5 * MIN);

export async function ajusteAvise(env: Env): Promise<Ajuste> {
  let v: Raw = {};
  try { v = JSON.parse((await env.KV.get(CHAVE)) ?? "{}") ?? {}; } catch { /* padrão */ }
  return { ativo: v.ativo !== false, lista: v.lista !== false, email: v.email !== false, celular: v.celular !== false, texto: typeof v.texto === "string" && v.texto.trim() ? v.texto : TEXTO_PADRAO };
}
export async function salvarAjusteAvise(env: Env, b: Raw, por: string) {
  const antes = await ajusteAvise(env), novo: Raw = { ...antes };
  for (const k of ["ativo", "lista", "email", "celular"]) if (b?.[k] !== undefined) {
    if (typeof b[k] !== "boolean") throw new ErroUsuario("Escolha ligado ou desligado.", 400, k);
    novo[k] = b[k];
  }
  if (b?.texto !== undefined) {
    const t = String(b.texto).trim();
    if (t.length > 400) throw new ErroUsuario("Use até 400 letras no texto do aviso.", 400, "texto");
    novo.texto = t || TEXTO_PADRAO;
  }
  await env.KV.put(CHAVE, JSON.stringify(novo));
  await auditar(env, por, "ajuste", "avise", "alterar", antes, novo);
  return novo as Ajuste;
}
/** O que a loja precisa saber. Sem isto (servidor fora do ar), ela continua como sempre: o aviso fica só no aparelho. */
export async function avisePublico(env: Env) {
  const a = await ajusteAvise(env);
  return { ativo: a.ativo, email: a.email && emailLigado(env), lista: a.lista };
}

// Tem para vender agora? Sem controle de estoque conta como sim; produto com sabores vale se algum tiver. (a = avise_pedidos)
const LIVRE = (t: string) => `(${t}.estoque IS NULL OR ${t}.estoque - ${t}.reservado > 0)`;
const TEM = `EXISTS (SELECT 1 FROM produtos p WHERE p.id=a.produto_id AND p.ativo=1 AND CASE
  WHEN a.rotulo<>'' THEN EXISTS (SELECT 1 FROM variacoes v WHERE v.produto_id=p.id AND v.rotulo=a.rotulo AND v.ativo=1 AND ${LIVRE("v")})
  WHEN EXISTS (SELECT 1 FROM variacoes v WHERE v.produto_id=p.id) THEN EXISTS (SELECT 1 FROM variacoes v WHERE v.produto_id=p.id AND v.ativo=1 AND ${LIVRE("v")})
  ELSE ${LIVRE("p")} END)`;

const foneLimpo = (v: unknown) => { const d = soDigitos(v); return d.length >= 12 && d.startsWith("55") ? d.slice(2) : d; };

/** Pedido feito na loja. A resposta é a mesma se a pessoa já tinha pedido: não conta quem é cliente. Repetido vira um aviso só no envio. */
export async function pedirAviso(env: Env, b: Raw, ip: string, endereco: string) {
  const aj = await ajusteAvise(env);
  if (!aj.ativo) throw new ErroUsuario("O aviso não está disponível agora.", 409);
  const comEmail = aj.email && emailLigado(env);
  const email = comEmail ? String(b?.email ?? "").trim().toLowerCase() : "", fone = foneLimpo(b?.telefone);
  if (!email && !fone) throw new ErroUsuario(comEmail ? "Deixe seu e-mail ou seu WhatsApp." : "Deixe seu WhatsApp.", 400, comEmail ? "email" : "telefone");
  if (email && !emailValido(email)) throw new ErroUsuario("Confira o e-mail.", 400, "email");
  if (fone && !/^[1-9]\d9\d{8}$/.test(fone)) throw new ErroUsuario("Confira o WhatsApp, com DDD.", 400, "telefone");
  const id = Number(b?.produto), rotulo = String(b?.sabor ?? "");
  const existe = Number.isInteger(id) && await env.DB.prepare(rotulo ? "SELECT 1 AS x FROM variacoes v JOIN produtos p ON p.id=v.produto_id WHERE v.produto_id=? AND v.rotulo=? AND p.ativo=1" : "SELECT 1 AS x FROM produtos WHERE id=? AND ?='' AND ativo=1").bind(id, rotulo).first();
  if (!existe) throw new ErroUsuario("Não achei esse produto na loja. Atualize a página.", 404);
  const n = await env.DB.prepare("INSERT INTO tentativas_login (chave, falhas, bloqueado_ate) VALUES (?,1,NULL) ON CONFLICT(chave) DO UPDATE SET falhas=falhas+1 RETURNING falhas").bind(`rl:avise:${ip}:${agora().slice(0, 13)}`).first<{ falhas: number }>();
  if ((n?.falhas ?? 0) > POR_HORA) throw new ErroUsuario("Muitos pedidos de aviso agora. Tente de novo daqui a uma hora.", 429);
  // de internets diferentes, o mesmo contato também tem limite: ninguém enche a caixa de outra pessoa
  const doContato = await env.DB.prepare("SELECT COUNT(*) AS n FROM avise_pedidos WHERE (email=?1 OR telefone=?2) AND criado_em>=?3").bind(email || null, fone || null, new Date(Date.now() - DIA).toISOString()).first<{ n: number }>();
  if ((doContato?.n ?? 0) >= POR_CONTATO) throw new ErroUsuario("Muitos pedidos de aviso hoje. Tente de novo amanhã.", 429);
  const token = tokenAleatorio(18);
  if ((await Est.get(env, ENDERECO)) !== endereco) await Est.put(env, ENDERECO, endereco); // o e-mail sai pela tarefa do minuto, que não sabe o próprio endereço
  await env.DB.prepare("INSERT INTO avise_pedidos (produto_id, rotulo, email, telefone, token, criado_em) VALUES (?,?,?,?,?,?)").bind(id, rotulo, email || null, fone || null, token, agora()).run();
  return { ok: true, token };
}
/** Dos pedidos guardados no aparelho, quais ainda valem? Depois de avisado (ou apagado), o cliente precisa pedir de novo. */
export async function aindaEsperam(env: Env, tokens: unknown) {
  const l = (Array.isArray(tokens) ? tokens : []).slice(0, 40).map(String);
  if (!l.length) return { esperando: [] };
  const r = await env.DB.prepare(`SELECT token FROM avise_pedidos WHERE token IN (${l.map(() => "?").join(",")}) AND estado IN ('esperando','chegou')`).bind(...l).all<Raw>();
  return { esperando: r.results.map((x) => x.token as string) };
}
/** Cancelar na loja apaga aquele pedido; pelo e-mail (`todos`), apaga tudo que aquele endereço espera. */
export async function cancelarAviso(env: Env, token: unknown, todos = false) {
  const t = String(token ?? "");
  if (todos) await env.DB.prepare("DELETE FROM avise_pedidos WHERE email=(SELECT email FROM avise_pedidos WHERE token=?1) AND estado IN ('esperando','chegou')").bind(t).run();
  await env.DB.prepare("DELETE FROM avise_pedidos WHERE token=? AND estado IN ('esperando','chegou')").bind(t).run();
  return { ok: true };
}
/** Página do "Não quero mais avisos". Abrir não apaga nada (leitores de e-mail abrem links sozinhos): só o botão. */
export function paginaSair(token: string, feito = false) {
  const h = feito ? "<h1>Pronto</h1><p>Você não vai mais receber avisos de produto da loja.</p>"
    : `<h1>Parar os avisos?</h1><p>Você deixa de ser avisado de todos os produtos que está esperando.</p><form method="post" action="/api/avise/sair?t=${encodeURIComponent(token)}"><button>Parar os avisos</button></form>`;
  return new Response(`<!DOCTYPE html><html lang="pt-BR"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Avisos de produto</title><style>body{margin:0;background:#f4f4f2;color:#17171a;font:16px/1.5 system-ui,sans-serif}main{max-width:420px;margin:12vh auto 0;padding:0 20px}h1{font-size:26px;line-height:1.2;margin:0 0 8px}button{width:100%;min-height:52px;border:0;border-radius:12px;background:#111;color:#fff;font:700 16px system-ui,sans-serif;margin-top:10px}</style></head><body><main>${h}</main></body></html>`,
    { headers: { "Content-Type": "text/html; charset=utf-8", "Cache-Control": "no-store", "X-Robots-Tag": "noindex", "X-Frame-Options": "DENY", "Referrer-Policy": "no-referrer", "Content-Security-Policy": "default-src 'none'; style-src 'unsafe-inline'; form-action 'self'; base-uri 'none'; frame-ancestors 'none'" } });
}

const slug = (s: string) => s.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "");
const reais = (c: number) => "R$ " + (c / 100).toFixed(2).replace(".", ",").replace(/\B(?=(\d{3})+(?!\d))/g, ".");
/** Nome, foto, preço e link como estão NO AR (dados.json publicado): o e-mail nunca mostra um preço que a loja ainda não mostra. */
export function fichaDoSite(dados: Raw, site: string, id: number, rotulo: string) {
  const p = dados?.produtos?.find((x: Raw) => x.id === id);
  if (!p || p.at === false) return null;
  const v = rotulo ? p.v?.find((x: Raw) => x.l === rotulo) : null, preco = v?.pp ?? v?.pr ?? p.pp ?? p.pr;
  const pg = dados.config?.pagamento, pct = pg?.metodosAceitos?.pix && pg?.condicoes?.visivel !== false ? Number(pg?.condicoes?.descontoPixPercentual ?? 0) : 0;
  const foto = v?.img || p.img, base = slug(p.n).slice(0, 80).replace(/-+$/, "") || "produto";
  return { nome: String(p.n).split(" / ")[0].trim(), foto: foto ? new URL(foto, site + "/").href : null, preco: preco - Math.round((preco * pct) / 100), noPix: pct > 0, link: `${site}/produto/${base}-${slug(p.sku ?? "") || p.id}/` };
}
export const textoAvise = (t: string, nome: string, rotulo: string) => t.replaceAll("{produto}", rotulo ? `${nome}, ${rotulo},` : nome).replace(/,\s*([.!?,])/g, "$1").replaceAll("{sabor}", rotulo || nome);

function montarEmail(env: Env, base: string, dados: Raw, f: NonNullable<ReturnType<typeof fichaDoSite>>, rotulo: string, token: string, texto: string) {
  const loja = dados.config?.loja?.nome || "Nossa loja", logo = dados.config?.loja?.logo, sair = `${base}/api/avise/sair?t=${encodeURIComponent(token)}`, corpo = textoAvise(texto, f.nome, rotulo);
  return {
    nome: loja, sair, assunto: `Chegou! ${f.nome}${rotulo ? `, ${rotulo}` : ""}`,
    texto: `${corpo}\n\n${f.nome}${rotulo ? ` - ${rotulo}` : ""}\n${reais(f.preco)}${f.noPix ? " no Pix" : ""}\n${f.link}\n\nNão quer mais avisos? ${sair}`,
    html: moldura({ loja, logo: logo ? new URL(logo, env.SITE_URL + "/").href : null,
      corpo: `<div style="font-size:26px;line-height:1.15;font-weight:bold">${esc(rotulo || f.nome)} voltou!</div><p style="font-size:16px;line-height:1.5;color:#444;margin:10px 0">${esc(corpo)}</p>
${f.foto ? `<img src="${esc(f.foto)}" alt="" height="190" style="display:block;height:190px;border:0;margin:0 auto">` : ""}<div style="font-size:16px;font-weight:bold;margin-top:10px">${esc(f.nome)}</div>
<div style="font-size:25px;font-weight:bold;margin:4px 0 16px">${reais(f.preco)}${f.noPix ? ' <span style="font-size:15px;font-weight:normal">no Pix</span>' : ""}</div>
<a href="${esc(f.link)}" style="display:block;background:#00a651;color:#fff;font-size:17px;font-weight:bold;text-decoration:none;border-radius:14px;padding:17px">COMPRAR AGORA</a>`,
      rodape: `Aviso único, a seu pedido. <a href="${esc(sair)}" style="color:#6a6a70">Não quero mais avisos</a>` }),
  };
}

const lerSite = (env: Env): Promise<Raw> => fetch(`${siteArquivos(env)}/dados.json`, { headers: { "User-Agent": "plataforma-loja" }, signal: AbortSignal.timeout(10_000) }).then((r) => (r.ok ? r.json() : null)).catch(() => null);

/** Histórico do CRM: quem já é cliente fica com a linha do aviso na ficha. É anotação, não mensagem de venda: não conta no descanso. */
const anotarNoCrm = (env: Env, a: Raw, canal: string) => env.DB.prepare(`INSERT OR IGNORE INTO crm_registros (id, tipo, cliente, fone, nome, texto, por, criado_em, atualizado_em)
  SELECT ?1, 'nota', CAST(c.id AS TEXT), substr(c.telefone, -8), COALESCE(NULLIF(c.nome, ''), 'Cliente'), ?2, 'Avise-me', ?3, ?3 FROM clientes c WHERE (?4 IS NOT NULL AND lower(c.email)=?4) OR (?5 IS NOT NULL AND substr(c.telefone, -11)=?5) LIMIT 1`)
  .bind(`avise-me-${a.id}`, `Avise-me: avisado por ${canal} que voltou ao estoque: ${a.nome}${a.rotulo ? ", " + a.rotulo : ""}`.slice(0, 500), agora(), a.email ?? null, a.telefone ?? null).run().then(() => {}, (e) => console.log("avise-me no CRM", e));

/** A cada minuto: vê o que voltou e avisa. Pode rodar em paralelo: cada pedido é separado por um só. */
export async function rodarAvise(env: Env, t = Date.now()) {
  const iso = (ms: number) => new Date(ms).toISOString(), t0 = iso(t);
  // quase sempre não há ninguém esperando produto que voltou: uma consulta e acabou
  const mudou = await env.DB.prepare(`SELECT 1 AS x FROM avise_pedidos a WHERE a.estado IN ('esperando','chegou') AND (a.chegou_em IS NOT NULL OR ${TEM}) LIMIT 1`).first();
  if (!mudou) return { emails: 0, chegou: 0 };
  await env.DB.batch([
    // acabou de novo antes do aviso: volta a esperar
    env.DB.prepare(`UPDATE avise_pedidos AS a SET estado='esperando', chegou_em=NULL, tentar_em=NULL, tentativas=0 WHERE a.estado IN ('esperando','chegou') AND a.chegou_em IS NOT NULL AND NOT ${TEM}`),
    env.DB.prepare(`UPDATE avise_pedidos AS a SET chegou_em=? WHERE a.estado='esperando' AND a.chegou_em IS NULL AND ${TEM}`).bind(t0),
  ]);
  const aj = await ajusteAvise(env), comEmail = aj.email && emailLigado(env), firme = iso(t - FIRME(env));
  // vira "chegou" (falta a loja avisar) quem não tem e-mail automático
  const manual = (await env.DB.prepare(`UPDATE avise_pedidos SET estado='chegou' WHERE estado='esperando' AND chegou_em<=? AND (email IS NULL OR ?=0) RETURNING produto_id, rotulo`).bind(firme, comEmail ? 1 : 0).all<Raw>()).results;
  const conta = new Map<string, { id: number; rotulo: string; email: number; manual: number }>();
  const soma = (x: Raw, k: "email" | "manual") => { const c = `${x.produto_id}|${x.rotulo}`, o = conta.get(c) ?? { id: x.produto_id, rotulo: x.rotulo, email: 0, manual: 0 }; o[k]++; conta.set(c, o); };
  manual.forEach((x) => soma(x, "manual"));
  let dados: Raw = null, emails = 0;
  const doSite = async () => (dados ??= await lerSite(env));
  if (comEmail) {
    // separa a leva: quem gravar tentar_em primeiro manda; se o servidor cair no meio, sai na próxima
    const leva = (await env.DB.prepare(`UPDATE avise_pedidos SET tentar_em=?, tentativas=tentativas+1 WHERE id IN (SELECT id FROM avise_pedidos WHERE estado='esperando' AND email IS NOT NULL AND chegou_em<=? AND (tentar_em IS NULL OR tentar_em<=?) ORDER BY id LIMIT ${POR_VEZ}) RETURNING *`).bind(iso(t + 10 * MIN), firme, t0).all<Raw>()).results;
    const d = leva.length ? await doSite() : null, base = leva.length ? (await Est.get(env, ENDERECO)) ?? "" : "", feitos = new Map<string, string>();
    for (const a of leva) {
      const k = `${a.produto_id}|${a.rotulo}|${a.email}`;
      let r = feitos.get(k);
      const novo = r === undefined;
      if (novo) {
        // o mesmo endereço pediu duas vezes e uma já saiu agora há pouco (outra leva): não repete
        const ja = await env.DB.prepare("SELECT 1 AS x FROM avise_pedidos WHERE produto_id=? AND rotulo=? AND email=? AND estado='avisado' AND canal='email' AND avisado_em>=?").bind(a.produto_id, a.rotulo, a.email, a.chegou_em).first();
        const f = d && fichaDoSite(d, env.SITE_URL, a.produto_id, a.rotulo);
        r = ja ? "ok" : f ? await mandarEmail(env, { para: a.email, ...montarEmail(env, base, d, f, a.rotulo, a.token, aj.texto) }) : "falhou";
        feitos.set(k, r);
      }
      if (r === "ok") { await env.DB.prepare("UPDATE avise_pedidos SET estado='avisado', avisado_em=?, canal='email', tentar_em=NULL WHERE id=?").bind(t0, a.id).run(); if (novo) { emails++; soma(a, "email"); await anotarNoCrm(env, { ...a, nome: fichaDoSite(d, env.SITE_URL, a.produto_id, a.rotulo)?.nome ?? "o produto" }, "e-mail"); } }
      else if (r === "recusado" || a.tentativas >= TENTATIVAS) { await env.DB.prepare("UPDATE avise_pedidos SET estado='chegou', tentar_em=NULL WHERE id=?").bind(a.id).run(); if (novo) soma(a, "manual"); }
      else await env.DB.prepare("UPDATE avise_pedidos SET tentar_em=? WHERE id=?").bind(iso(t + 10 * MIN * 2 ** (a.tentativas - 1)), a.id).run();
    }
  }
  if (aj.celular && conta.size) {
    const nomes = new Map((await env.DB.prepare(`SELECT id, nome FROM produtos WHERE id IN (${[...conta.values()].map(() => "?").slice(0, 90).join(",")})`).bind(...[...conta.values()].slice(0, 90).map((x) => x.id)).all<Raw>()).results.map((x) => [x.id, String(x.nome).split(" / ")[0]]));
    const l = [...conta.values()], tot = (k: "email" | "manual") => l.reduce((s, x) => s + x[k], 0), m = tot("manual"), e = tot("email");
    const partes = [e ? `${e} ${e === 1 ? "cliente avisado" : "clientes avisados"} por e-mail` : "", m ? `${m} para você avisar` : ""].filter(Boolean).join(", ");
    await avisarLoja(env, { titulo: l.length === 1 ? `Voltou ao estoque: ${nomes.get(l[0].id) ?? "produto"}${l[0].rotulo ? `, ${l[0].rotulo}` : ""}` : `${l.length} produtos esperados voltaram ao estoque`, texto: partes, tag: "avise", url: "/painel/?avise=1" }).catch((x) => console.log("avise celular", x));
  }
  return { emails, chegou: manual.length };
}

/** "Mandar um teste": o mesmo e-mail do cliente, com um produto da loja, só para quem está no painel. O link de sair é de verdade; não conta nos números. */
export async function testarAviso(env: Env, para: string, base: string) {
  if (!emailLigado(env)) throw new ErroUsuario("O e-mail da loja ainda não está ligado.", 409);
  const n = await env.DB.prepare("INSERT INTO tentativas_login (chave, falhas, bloqueado_ate) VALUES (?,1,NULL) ON CONFLICT(chave) DO UPDATE SET falhas=falhas+1 RETURNING falhas").bind(`rl:avise-teste:${para}:${agora().slice(0, 13)}`).first<{ falhas: number }>();
  if ((n?.falhas ?? 0) > 5) throw new ErroUsuario("Já foram 5 testes nesta hora. Tente mais tarde.", 429);
  const d = await lerSite(env), p = d?.produtos?.find((x: Raw) => x.at !== false && x.img), f = p && fichaDoSite(d, env.SITE_URL, p.id, "");
  if (!f) throw new ErroUsuario("Não consegui ler os produtos da loja. Tente de novo.", 503);
  const token = tokenAleatorio(18), m = montarEmail(env, base, d, f, "", token, (await ajusteAvise(env)).texto), t = agora();
  const r = await mandarEmail(env, { para, ...m, assunto: `Teste: ${m.assunto}` });
  if (r !== "ok") throw new ErroUsuario(r === "recusado" ? "Esse endereço não aceita os e-mails da loja." : "O e-mail não saiu agora. Tente de novo em alguns minutos.", 502);
  await env.DB.prepare("INSERT INTO avise_pedidos (produto_id, rotulo, email, telefone, token, criado_em, estado, avisado_em, canal) VALUES (?,'',?,NULL,?,?,'avisado',?,'teste')").bind(p.id, para, token, t, t).run();
  await auditar(env, para, "avise", "teste", "mandar e-mail de teste", null, null);
  return { ok: true, para };
}

/** Tela do painel: quem espera, o que chegou e falta avisar, e o resultado de 30 dias. */
export async function painelAvise(env: Env, t = Date.now()) {
  const mes = new Date(t - 30 * DIA).toISOString(), quem = "COALESCE(a.email, a.telefone)";
  const [ajuste, esperando, faltam, feitos, compras, lista] = await Promise.all([
    ajusteAvise(env),
    // e = pessoas com e-mail; pessoas repetidas contam uma vez
    env.DB.prepare(`SELECT a.produto_id, a.rotulo, p.nome, p.sku, COALESCE(v.foto, json_extract(p.extra,'$.img')) AS img, COUNT(DISTINCT ${quem}) AS n, COUNT(DISTINCT a.email) AS e, MIN(a.criado_em) AS desde
      FROM avise_pedidos a LEFT JOIN produtos p ON p.id=a.produto_id LEFT JOIN variacoes v ON v.produto_id=a.produto_id AND v.rotulo=a.rotulo WHERE a.estado='esperando' GROUP BY a.produto_id, a.rotulo ORDER BY n DESC, desde LIMIT 300`).all<Raw>(),
    env.DB.prepare(`SELECT MAX(a.id) AS id, a.produto_id, a.rotulo, a.email, a.telefone, p.nome, p.sku, COALESCE(v.foto, json_extract(p.extra,'$.img')) AS img, MIN(a.chegou_em) AS chegou_em
      FROM avise_pedidos a LEFT JOIN produtos p ON p.id=a.produto_id LEFT JOIN variacoes v ON v.produto_id=a.produto_id AND v.rotulo=a.rotulo WHERE a.estado='chegou' GROUP BY a.produto_id, a.rotulo, ${quem} ORDER BY chegou_em DESC LIMIT 200`).all<Raw>(),
    env.DB.prepare(`SELECT COUNT(DISTINCT produto_id||'|'||rotulo||'|'||${quem}) AS n FROM avise_pedidos a WHERE estado='avisado' AND canal<>'teste' AND avisado_em>=?`).bind(mes).first<{ n: number }>(),
    // comprou o mesmo produto depois do aviso, com o mesmo e-mail ou celular
    env.DB.prepare(`SELECT COUNT(DISTINCT a.produto_id||'|'||a.rotulo||'|'||${quem}) AS n FROM avise_pedidos a JOIN pedido_itens i ON i.produto_id=a.produto_id JOIN pedidos d ON d.id=i.pedido_id AND d.criado_em>a.avisado_em AND d.teste=0 AND d.situacao NOT IN ('cancelado','expirado')
      JOIN clientes c ON c.id=d.cliente_id AND ((a.telefone IS NOT NULL AND substr(c.telefone,-11)=a.telefone) OR (a.email IS NOT NULL AND lower(c.email)=a.email)) WHERE a.estado='avisado' AND a.canal<>'teste' AND a.avisado_em>=?`).bind(mes).first<{ n: number }>(),
    // quem já foi avisado, um por pessoa e produto, o mais novo primeiro (o contato some 90 dias depois do aviso)
    env.DB.prepare(`SELECT a.rotulo, a.email, a.telefone, a.canal, p.nome, COALESCE(v.foto, json_extract(p.extra,'$.img')) AS img, MAX(a.avisado_em) AS em
      FROM avise_pedidos a LEFT JOIN produtos p ON p.id=a.produto_id LEFT JOIN variacoes v ON v.produto_id=a.produto_id AND v.rotulo=a.rotulo WHERE a.estado='avisado' AND a.canal<>'teste' GROUP BY a.produto_id, a.rotulo, ${quem} ORDER BY em DESC LIMIT 200`).all<Raw>(),
  ]);
  const link = (x: Raw) => `${env.SITE_URL}/produto/${slug(x.nome ?? "").slice(0, 80).replace(/-+$/, "") || "produto"}-${slug(x.sku ?? "") || x.produto_id}/`;
  return {
    ajuste, padrao: TEXTO_PADRAO, emailLigado: emailLigado(env), total: esperando.results.reduce((s, x) => s + x.n, 0), avisados: feitos?.n ?? 0, compraram: compras?.n ?? 0,
    esperando: esperando.results.map((x) => ({ ...x, nome: String(x.nome ?? "Produto fora do catálogo").split(" / ")[0] })),
    feitos: lista.results.map((x) => ({ ...x, nome: String(x.nome ?? "Produto fora do catálogo").split(" / ")[0] })),
    faltam: faltam.results.map((x) => ({ ...x, nome: String(x.nome ?? "Produto").split(" / ")[0], texto: `Oi! ${textoAvise(ajuste.texto, String(x.nome ?? "O produto").split(" / ")[0], x.rotulo)} ${link(x)}` })),
  };
}
/** A loja avisou (ou tirou da lista): vale para os pedidos repetidos da mesma pessoa. */
export async function marcarAvisado(env: Env, b: Raw, por: string) {
  const a = await env.DB.prepare("SELECT * FROM avise_pedidos WHERE id=?").bind(Number(b?.id) || 0).first<Raw>();
  if (!a) throw new ErroUsuario("Esse pedido de aviso não existe mais. Atualize a tela.", 404);
  const alvo = "produto_id=? AND rotulo=? AND COALESCE(email,telefone)=? AND estado='chegou'", v = [a.produto_id, a.rotulo, a.email ?? a.telefone];
  if (b.tirar === true) await env.DB.prepare(`DELETE FROM avise_pedidos WHERE ${alvo}`).bind(...v).run();
  else await env.DB.prepare(`UPDATE avise_pedidos SET estado='avisado', avisado_em=?, canal='whatsapp' WHERE ${alvo}`).bind(agora(), ...v).run();
  if (b.tirar !== true) await anotarNoCrm(env, { ...a, nome: String((await env.DB.prepare("SELECT nome FROM produtos WHERE id=?").bind(a.produto_id).first<Raw>())?.nome ?? "o produto").split(" / ")[0] }, a.telefone ? "WhatsApp" : "e-mail");
  await auditar(env, por, "avise", String(a.id), b.tirar === true ? "tirar da lista" : "avisado", null, null); // sem o contato no registro
  return { ok: true };
}
/** LGPD: depois do aviso, o contato fica 90 dias (para contar quem comprou); sem o produto voltar, um ano. */
export const limparAvise = (env: Env, t = Date.now()) => env.DB.batch([
  env.DB.prepare("DELETE FROM avise_pedidos WHERE estado='avisado' AND avisado_em<?").bind(new Date(t - 90 * DIA).toISOString()),
  env.DB.prepare("DELETE FROM avise_pedidos WHERE estado IN ('esperando','chegou') AND criado_em<?").bind(new Date(t - 365 * DIA).toISOString()),
]);
