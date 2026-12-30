// "Esqueci minha senha" pelo e-mail (Fernando, 28/12). Só existe com o e-mail da loja ligado (src/email.ts); sem ele, a prova é o código de instalação (auth.ts).
// O link é assinado com a senha atual da pessoa: trocar a senha, por qualquer caminho, cancela todos os links. Por isso vale uma vez só e não precisa de tabela.
import type { Env, Raw } from "./tipos";
import { ErroUsuario, auditar, iguaisSeguro } from "./util";
import { hashSenha, validarSenhaNova } from "./auth";
import { emailLigado, emailValido, esc, mandarEmail, moldura } from "./email";
import { contarPorRede } from "./pedidos";

const MINUTOS = 30, POR_REDE = 10, POR_PESSOA = 3; // por hora

export const senhaPorEmail = (env: Env) => emailLigado(env) && !!env.CHAVE_CRIPTO;

async function assinar(env: Env, id: number, vence: number, senhaHash: string) {
  const te = new TextEncoder(), k = await crypto.subtle.importKey("raw", te.encode(`senha-email|${env.CHAVE_CRIPTO}`), { name: "HMAC", hash: "SHA-256" }, false, ["sign"]);
  return [...new Uint8Array(await crypto.subtle.sign("HMAC", k, te.encode(`${id}|${vence}|${senhaHash}`)))].map((x) => x.toString(16).padStart(2, "0")).join("");
}

/** Limite por aparelho, antes de responder. O resto (`mandarLinkSenha`) roda depois da resposta. */
export async function aceitarPedidoSenha(env: Env, email: unknown, ip: string) {
  if (!senhaPorEmail(env)) throw new ErroUsuario("O envio por e-mail não está ligado. Use o código de instalação.", 409);
  if (!emailValido(String(email ?? "").trim())) throw new ErroUsuario("E-mail inválido.", 400, "email");
  if ((await contarPorRede(env, "senha-email", ip)) > POR_REDE) throw new ErroUsuario("Muitos pedidos agora. Espere uma hora ou use o código de instalação.", 429);
  return { ok: true, minutos: MINUTOS };
}

/** Não conta a quem pediu se o e-mail tem login: a resposta é a mesma e já saiu. */
export async function mandarLinkSenha(env: Env, email: unknown, origem: string) {
  const a = await env.DB.prepare("SELECT id, email, nome, senha_hash FROM admins WHERE email=? AND ativo=1").bind(String(email).trim().toLowerCase()).first<Raw>();
  if (!a || (await contarPorRede(env, "senha-pessoa", String(a.id))) > POR_PESSOA) return;
  const vence = Date.now() + MINUTOS * 60_000, link = `${origem}/instalar#nova=${a.id}.${vence}.${await assinar(env, a.id, vence, a.senha_hash)}`; // depois do #: não vai para registros de acesso
  const c = await env.DB.prepare("SELECT valor FROM config WHERE chave='loja'").first<{ valor: string }>(), l = c ? JSON.parse(c.valor) ?? {} : {}, loja = l.nome || "Painel da loja";
  const aviso = `O link vale por ${MINUTOS} minutos e uma vez só. Se não foi você que pediu, ignore este e-mail: a senha continua a mesma.`;
  const r = await mandarEmail(env, {
    para: a.email, nome: loja, assunto: "Criar uma senha nova para o painel",
    texto: `Oi, ${a.nome}!\n\nPara criar uma senha nova para o painel, abra:\n${link}\n\n${aviso}`,
    html: moldura({ loja, logo: l.logo ? `${env.SITE_URL}/${l.logo}` : null, rodape: "Não mande este link para ninguém. Quem tem o link consegue trocar a sua senha.",
      corpo: `<h1 style="font-size:22px;margin:0 0 10px">Senha nova para o painel</h1><p style="font-size:16px;line-height:1.5;margin:0 0 20px">Oi, ${esc(a.nome)}! Toque no botão para criar a senha nova.</p>
<a href="${esc(link)}" style="display:inline-block;background:#111;color:#fff;text-decoration:none;font-weight:bold;font-size:16px;padding:14px 26px;border-radius:10px">Criar senha nova</a><p style="font-size:14px;line-height:1.5;color:#555;margin:20px 0 0">${aviso}</p>` }),
  });
  await auditar(env, a.email, "admin", "senha", "pedir link por e-mail", null, { envio: r });
}

const INVALIDO = "Este link não vale mais. Peça outro em Esqueci minha senha.";
/** Sem `senha`, só confere o link e diz de quem é (a página mostra antes de pedir a senha). */
export async function senhaNovaPeloLink(env: Env, b: Raw, ip: string) {
  const m = /^(\d{1,9})\.(\d{13})\.([0-9a-f]{64})$/.exec(String(b?.link ?? "")), id = Number(m?.[1]), vence = Number(m?.[2]);
  const a = m && env.CHAVE_CRIPTO && vence > Date.now() ? await env.DB.prepare("SELECT id, email, senha_hash FROM admins WHERE id=? AND ativo=1").bind(id).first<Raw>() : null;
  if (!a || !iguaisSeguro(m![3], await assinar(env, id, vence, a.senha_hash))) throw new ErroUsuario(INVALIDO, 410);
  if (b.senha === undefined) return { email: a.email as string };
  validarSenhaNova(b.senha);
  const nova = await hashSenha(b.senha);
  // num lote só, e só se a senha ainda for a de quando o link foi conferido: dois usos ao mesmo tempo, só o primeiro vale
  const trocou = "EXISTS (SELECT 1 FROM admins WHERE id=? AND senha_hash=?)";
  const temConvites = await env.DB.prepare("SELECT 1 FROM sqlite_master WHERE type='table' AND name='convites'").first(); // código no ar antes da migração 0054: trocar a senha continua funcionando
  const r = await env.DB.batch([
    env.DB.prepare("UPDATE admins SET senha_hash=? WHERE id=? AND ativo=1 AND senha_hash=?").bind(nova, id, a.senha_hash),
    ...["sessoes", "avisos_aparelhos", ...(temConvites ? ["convites"] : [])].map((t) => env.DB.prepare(`DELETE FROM ${t} WHERE admin_id=? AND ${trocou}`).bind(id, id, nova)),
    env.DB.prepare(`DELETE FROM tentativas_login WHERE chave IN (?,?) AND ${trocou}`).bind(`email:${a.email}`, `ip:${ip}`, id, nova), // libera também o bloqueio do aparelho
  ]);
  if (!r[0].meta.changes) throw new ErroUsuario(INVALIDO, 410);
  await auditar(env, a.email, "admin", "senha", "redefinir por e-mail", null, { ip });
  return { ok: true, email: a.email as string };
}
