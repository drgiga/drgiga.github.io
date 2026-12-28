// Janela de desconto da loja (28/12, Fernando): o cliente escolhe o objetivo, deixa o WhatsApp e leva o cupom.
// O contato vira ficha normal em Clientes, sem lista própria nem repetir quem já existe. Regras de exibição: loja/src/JanelaDesconto.tsx.
import type { Env, Raw } from "./tipos";
import { ErroUsuario, agora } from "./util";
import { foneClube } from "./clube";
import { contarPorRede } from "./pedidos";

export const OBJETIVOS = ["massa-muscular", "emagrecimento", "energia", "qualidade-de-vida"];
const recife = (ms = Date.now()) => new Date(ms - 3 * 3600_000).toISOString().slice(0, 10);
const lerConfig = async (env: Env): Promise<Raw | null> => {
  const r = await env.DB.prepare("SELECT valor FROM config WHERE chave='janelaDesconto'").first<{ valor: string }>();
  const c = r ? JSON.parse(r.valor) : null;
  return c?.ativo ? c : null;
};

const somar = (env: Env, chave: string) => env.DB.prepare("INSERT INTO tentativas_login (chave, falhas, bloqueado_ate) VALUES (?,1,NULL) ON CONFLICT(chave) DO UPDATE SET falhas=falhas+1").bind(chave).run();

/** Texto da caixinha, igual ao da loja (loja/src/JanelaDesconto.tsx): fica guardado junto da data do aceite. */
export const textoAceite = (loja: string, email: boolean) => `Quero receber ofertas da ${loja} por WhatsApp${email ? " e e-mail" : ""}. Posso sair quando quiser.`;

/** Mais um aparelho viu a janela (a loja avisa uma vez a cada vez que ela abre sozinha). Só o total do dia, sem dado de ninguém. */
export async function contarJanela(env: Env, ip: string) {
  if (!(await lerConfig(env)) || (await contarPorRede(env, "janela", ip)) > 20) return;
  await somar(env, `janela:viu:${recife()}`);
}

/** A resposta é sempre a mesma: a loja não conta se o celular já é de cliente. */
export async function guardarContatoJanela(env: Env, b: Raw, ip: string) {
  if (!b || typeof b !== "object" || Array.isArray(b)) throw new ErroUsuario("Dados inválidos.");
  const c = await lerConfig(env);
  if (!c) throw new ErroUsuario("Essa oferta não está aberta agora.", 409);
  const fone = foneClube(b.telefone), email = String(b.email ?? "").trim().toLowerCase();
  if (!/^[1-9]\d9\d{8}$/.test(fone)) throw new ErroUsuario("Confira o WhatsApp, com DDD.", 400, "telefone");
  if (email && (email.length > 120 || !/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email))) throw new ErroUsuario("Confira o e-mail, ou deixe em branco.", 400, "email");
  if (!OBJETIVOS.includes(b.objetivo)) throw new ErroUsuario("Escolha o objetivo.", 400, "objetivo");
  if ((await contarPorRede(env, "janela-contato", ip)) > 10) { // no 4G muita gente divide a mesma rede: o cliente leva o cupom, e o painel mostra quantos contatos ficaram de fora
    await somar(env, `janela:fora:${recife()}`);
    throw new ErroUsuario("Muitos pedidos agora. Tente de novo daqui a uma hora.", 429);
  }
  const t = agora(), sim = b.aceite === true;
  const loja = sim ? JSON.parse((await env.DB.prepare("SELECT valor FROM config WHERE chave='loja'").first<{ valor: string }>())?.valor ?? "{}").nome : "";
  // ninguém confirma que o celular é de quem digitou: o segundo envio não troca o primeiro e-mail.
  // pediu de novo: vale o objetivo mais novo; o aceite que já existe não some por deixar a caixinha vazia, e guarda a primeira data
  await env.DB.prepare(`INSERT INTO janela_contatos (telefone, email, objetivo, cupom, aceite_em, aceite_texto, criado_em, atualizado_em) VALUES (?,?,?,?,?,?,?,?)
    ON CONFLICT(telefone) DO UPDATE SET email=COALESCE(email, excluded.email), objetivo=excluded.objetivo, cupom=excluded.cupom,
      aceite_texto=CASE WHEN aceite_em IS NULL THEN excluded.aceite_texto ELSE aceite_texto END, aceite_em=COALESCE(aceite_em, excluded.aceite_em), atualizado_em=excluded.atualizado_em`)
    .bind(fone, email || null, b.objetivo, c.cupom, sim ? t : null, sim ? textoAceite(loja || "loja", c.email !== false) : null, t, t).run();
  return { ok: true };
}

/** Números do mês (horário da loja) para o painel. Compraram = pedido com o cupom, do mesmo celular, depois de pegar o cupom. */
export async function resultadoJanela(env: Env) {
  const mes = recife().slice(0, 7), desde = new Date(`${mes}-01T03:00:00.000Z`).toISOString();
  const [v, f, p, c] = await Promise.all([
    env.DB.prepare("SELECT COALESCE(SUM(falhas),0) n FROM tentativas_login WHERE chave LIKE ?").bind(`janela:viu:${mes}-%`).first<{ n: number }>(),
    env.DB.prepare("SELECT COALESCE(SUM(falhas),0) n FROM tentativas_login WHERE chave LIKE ?").bind(`janela:fora:${mes}-%`).first<{ n: number }>(),
    env.DB.prepare("SELECT COUNT(*) n FROM janela_contatos WHERE criado_em>=?").bind(desde).first<{ n: number }>(),
    env.DB.prepare(`SELECT COUNT(DISTINCT j.id) n FROM janela_contatos j JOIN clientes c ON c.telefone IN (j.telefone, '55'||j.telefone) JOIN pedidos p ON p.cliente_id=c.id
      WHERE p.teste=0 AND p.criado_em>=? AND p.criado_em>=j.criado_em AND UPPER(p.cupom)=UPPER(j.cupom) AND p.situacao NOT IN ('cancelado','expirado')`).bind(desde).first<{ n: number }>(),
  ]);
  return { viram: Number(v?.n ?? 0), pegaram: Number(p?.n ?? 0), compraram: Number(c?.n ?? 0), fora: Number(f?.n ?? 0) };
}

/** Põe os contatos na lista de clientes: quem já existe (mesmo celular) ganha o objetivo e o aceite; os outros viram ficha nova.
 *  O e-mail não é confirmado: vai à parte (janela.email) e nunca vira o e-mail da ficha, para nenhum aviso ir à pessoa errada. */
export async function juntarContatosJanela<T extends { itens: Raw[] }>(env: Env, lista: T): Promise<T> {
  let cs: Raw[];
  try { cs = (await env.DB.prepare("SELECT id, telefone, email, objetivo, cupom, aceite_em, criado_em FROM janela_contatos").all<Raw>()).results; }
  catch (e) { console.log("janela", e); return lista; } // o código pode subir antes da migração
  if (!cs.length) return lista;
  // mesma regra que junta o site com o Olist (8 últimos números), mais o DDD quando os dois têm
  const num = (t: unknown) => foneClube(t), fim = (t: unknown) => { const d = num(t); return d.length >= 8 ? d.slice(-8) : ""; }, ddd = (t: unknown) => { const d = num(t); return d.length >= 10 ? d.slice(0, 2) : ""; };
  const porFone = new Map<string, Raw[]>();
  for (const x of lista.itens) { const f = fim(x.telefone); if (f) porFone.set(f, [...(porFone.get(f) ?? []), x]); }
  for (const c of cs) {
    const janela = { id: c.id, objetivo: c.objetivo, cupom: c.cupom, em: c.criado_em, email: c.email, aceite: c.aceite_em };
    const dono = (porFone.get(fim(c.telefone)) ?? []).find((x) => !ddd(x.telefone) || ddd(x.telefone) === ddd(c.telefone));
    if (dono) { dono.janela = janela; continue; }
    lista.itens.push({ id: -c.id, nome: "Contato do site", telefone: c.telefone, email: null, criado_em: c.criado_em, cpf: null, cpfOutro: null, endereco: null, site: true, pedidos: [], janela });
  }
  return lista;
}
