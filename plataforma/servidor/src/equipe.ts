// Equipe do painel (Fernando, 28/12): cada pessoa com o seu login. O dono convida e a pessoa cria a própria senha pelo link.
// papel "completo" usa o painel inteiro; o que é só do dono (equipe, cópia de segurança, tirar o site do ar, chaves) continua só dele.
import type { Env, Raw } from "./tipos";
import { ErroUsuario, agora, auditar, sha256Hex, tokenAleatorio } from "./util";
import { bloqueado, emailOk, falhou, hashSenha, validarSenhaNova, type Admin } from "./auth";

const HORAS = 24, MAX = 20;

export const soDono = (a: Admin, o = "mexe na equipe") => { if (a.papel && a.papel !== "dono") throw new ErroUsuario(`Só o dono ${o}.`, 403); };

export async function listarEquipe(env: Env) {
  const r = await env.DB.prepare(`SELECT a.id, a.nome, a.email, a.papel, a.ativo, a.senha_hash='convite' AS nova, c.expira_em AS convite, (SELECT MAX(s.criado_em) FROM sessoes s WHERE s.admin_id=a.id) AS entrou
    FROM admins a LEFT JOIN convites c ON c.admin_id=a.id AND c.expira_em>? WHERE a.ativo=1 OR c.admin_id IS NOT NULL OR a.senha_hash='convite' ORDER BY a.papel='dono' DESC, a.id`).bind(agora()).all<Raw>();
  // à parte: sem a migração 0080 a equipe continua abrindo
  const v = await env.DB.prepare("SELECT id FROM admins WHERE ver_custo=1").all<{ id: number }>().catch(() => null), ve = new Set(v?.results.map((x) => x.id));
  return { pessoas: r.results.map((x) => ({ ...x, ativo: !!x.ativo, nova: !!x.nova, verCusto: x.papel === "dono" || ve.has(x.id) })) };
}

async function pessoa(env: Env, id: unknown) {
  const a = await env.DB.prepare("SELECT id, nome, email, papel, ativo, senha_hash FROM admins WHERE id=?").bind(Number(id) || 0).first<Raw>();
  if (!a) throw new ErroUsuario("Essa pessoa não está na equipe.", 404);
  if (a.papel === "dono") throw new ErroUsuario("O acesso do dono não muda por aqui.", 409);
  return a;
}

async function criarLink(env: Env, id: number, origem: string) {
  const token = tokenAleatorio(), t = Date.now();
  await env.DB.prepare("INSERT INTO convites (admin_id, token_hash, expira_em, criado_em) VALUES (?,?,?,?) ON CONFLICT(admin_id) DO UPDATE SET token_hash=excluded.token_hash, expira_em=excluded.expira_em, criado_em=excluded.criado_em")
    .bind(id, await sha256Hex(token), new Date(t + HORAS * 36e5).toISOString(), new Date(t).toISOString()).run();
  return { link: `${origem}/convite#${token}`, horas: HORAS }; // depois do #: não vai para o servidor nem para registros de acesso
}

export async function convidar(env: Env, b: Raw, por: string, origem: string) {
  const nome = String(b.nome ?? "").trim().replace(/\s+/g, " "), email = String(b.email ?? "").trim().toLowerCase();
  if (!nome || nome.length > 60) throw new ErroUsuario("Digite o nome da pessoa.", 400, "nome");
  if (!emailOk(email) || email.length > 120) throw new ErroUsuario("E-mail inválido.", 400, "email");
  const ja = await env.DB.prepare("SELECT id, papel, ativo FROM admins WHERE email=?").bind(email).first<Raw>();
  if (ja && (ja.ativo || ja.papel === "dono")) throw new ErroUsuario("Esse e-mail já tem acesso ao painel.", 409, "email");
  if (!ja && (await env.DB.prepare("SELECT COUNT(*) AS n FROM admins WHERE ativo=1 OR senha_hash='convite'").first<{ n: number }>())!.n >= MAX) throw new ErroUsuario(`A equipe pode ter até ${MAX} pessoas.`, 409);
  // quem saiu e voltou mantém o mesmo número: o histórico continua sendo dela
  if (ja) await env.DB.prepare("UPDATE admins SET nome=?, papel='completo', senha_hash='convite' WHERE id=?").bind(nome, ja.id).run();
  else await env.DB.prepare("INSERT INTO admins (email, nome, senha_hash, papel, ativo, criado_em) VALUES (?,?,'convite','completo',0,?)").bind(email, nome, agora()).run();
  const id = (await env.DB.prepare("SELECT id FROM admins WHERE email=?").bind(email).first<{ id: number }>())!.id;
  // o preço de custo só aparece se o dono marcou neste convite; quem volta não herda a permissão antiga
  await env.DB.prepare("UPDATE admins SET ver_custo=? WHERE id=?").bind(b.verCusto === true ? 1 : 0, id).run()
    .catch((e) => { if (b.verCusto === true || !/no such column/i.test(String(e))) throw e; }); // sem a 0080 ninguém vê o custo, e o convite segue
  await auditar(env, por, "equipe", String(id), "convidar", null, { nome, email, verCusto: b.verCusto === true });
  return criarLink(env, id, origem);
}

/** Link novo: convite vencido ou senha esquecida. A senha atual só cai quando a pessoa cria a outra. */
export async function linkNovo(env: Env, id: unknown, por: string, origem: string) {
  const a = await pessoa(env, id);
  if (!a.ativo && a.senha_hash !== "convite") throw new ErroUsuario("Essa pessoa saiu da equipe. Convide de novo.", 409);
  await auditar(env, por, "equipe", String(a.id), "link novo", null, null);
  return criarLink(env, a.id, origem);
}

/** Liberar ou não o preço de custo para uma pessoa. Vale na próxima vez que o painel dela buscar os produtos. */
export async function mudarVerCusto(env: Env, id: unknown, ver: boolean, por: string) {
  const a = await pessoa(env, id);
  await env.DB.prepare("UPDATE admins SET ver_custo=? WHERE id=?").bind(ver ? 1 : 0, a.id).run();
  await auditar(env, por, "equipe", String(a.id), ver ? "liberar o custo" : "tirar o custo", null, { nome: a.nome });
  return listarEquipe(env);
}

/** Tira o acesso na hora: sai de todos os aparelhos, para de receber avisos e o convite aberto deixa de valer. O nome fica no histórico. */
export async function tirarAcesso(env: Env, id: unknown, por: string) {
  const a = await pessoa(env, id);
  await env.DB.batch([
    env.DB.prepare("UPDATE admins SET ativo=0, senha_hash='sem acesso' WHERE id=?").bind(a.id),
    ...["sessoes", "avisos_aparelhos", "convites"].map((t) => env.DB.prepare(`DELETE FROM ${t} WHERE admin_id=?`).bind(a.id)),
  ]);
  await auditar(env, por, "equipe", String(a.id), "tirar acesso", { nome: a.nome }, null);
  return listarEquipe(env);
}

const INVALIDO = "Este link não vale mais. Peça um novo a quem convidou você.";
export async function aceitarConvite(env: Env, b: Raw, ip: string) {
  const chave = `convite:${ip}`, senha = b?.senha as string;
  if (await bloqueado(env, chave)) throw new ErroUsuario("Muitas tentativas. Espere 15 minutos e tente de novo.", 429);
  const h = await sha256Hex(String(b?.convite ?? ""));
  const c = await env.DB.prepare("SELECT a.id, a.nome, a.email FROM convites c JOIN admins a ON a.id=c.admin_id WHERE c.token_hash=? AND c.expira_em>? AND a.papel<>'dono'").bind(h, agora()).first<Raw>();
  if (!c) { await falhou(env, chave); throw new ErroUsuario(INVALIDO, 410); }
  if (senha === undefined) return { nome: c.nome, email: c.email }; // a página mostra para quem é antes de pedir a senha
  validarSenhaNova(senha);
  const nova = await hashSenha(senha);
  // tudo num lote só e só com o convite ainda de pé: usado duas vezes ou acesso tirado no meio do caminho, nada muda
  const t = agora(), vale = "EXISTS (SELECT 1 FROM convites WHERE admin_id=? AND token_hash=? AND expira_em>?)", v = [c.id, h, t];
  const r = await env.DB.batch([
    env.DB.prepare(`UPDATE admins SET senha_hash=?, ativo=1 WHERE id=? AND ${vale}`).bind(nova, c.id, ...v),
    ...["sessoes", "avisos_aparelhos"].map((x) => env.DB.prepare(`DELETE FROM ${x} WHERE admin_id=? AND ${vale}`).bind(c.id, ...v)),
    env.DB.prepare(`DELETE FROM tentativas_login WHERE chave IN (?,?) AND ${vale}`).bind(`email:${c.email}`, chave, ...v),
    env.DB.prepare("DELETE FROM convites WHERE admin_id=? AND token_hash=?").bind(c.id, h),
  ]);
  if (!r[0].meta.changes) throw new ErroUsuario(INVALIDO, 410);
  await auditar(env, c.email, "equipe", String(c.id), "criar senha", null, null);
  return { ok: true, email: c.email };
}

export const PAGINA_CONVITE = `<!doctype html><html lang="pt-BR"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<meta name="robots" content="noindex"><title>Criar senha do painel</title>
<style>body{font:16px/1.45 system-ui,-apple-system,sans-serif;margin:0;background:#f4f4f2;color:#111}main{max-width:420px;margin:0 auto;padding:28px 20px}
h1{font-size:22px;margin:0 0 6px}p{color:#555;margin:0 0 18px;overflow-wrap:anywhere}label{display:block;font-weight:600;margin:14px 0 6px}
input{width:100%;box-sizing:border-box;font-size:16px;padding:12px;border:1px solid #ccc;border-radius:10px;background:#fff}
button,.b{display:block;box-sizing:border-box;text-align:center;text-decoration:none;margin-top:22px;width:100%;padding:14px;font-size:16px;font-weight:700;border:0;border-radius:10px;background:#111;color:#fff}
.v{display:flex;gap:8px;align-items:center;font-weight:400;margin-top:12px}.v input{width:20px;height:20px}#msg{margin-top:16px;padding:12px;border-radius:10px;background:#fde8eb;color:#8a0018}[hidden]{display:none!important}</style></head>
<body><main><h1 id="tit">Criar sua senha</h1><p id="sub">Conferindo o link...</p>
<form id="f" hidden><input type="email" id="email" autocomplete="username" hidden><label for="s1">Senha (mínimo 10 caracteres)</label><input id="s1" type="password" autocomplete="new-password" minlength="10" required>
<label for="s2">Repita a senha</label><input id="s2" type="password" autocomplete="new-password" minlength="10" required><label class="v"><input type="checkbox" id="ver">Mostrar a senha</label><button id="bt">Criar senha</button></form>
<div id="msg" role="alert" hidden></div><a class="b" id="ir" href="/painel/" hidden>Entrar no painel</a></main>
<script>
const $=(i)=>document.getElementById(i),convite=location.hash.slice(1),erro=(t)=>{$("msg").textContent=t;$("msg").hidden=!t};
const manda=async(b)=>{let r,j;try{r=await fetch("/api/convite",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({convite,...b})});j=await r.json()}catch{throw new Error("Sem conexão com o servidor. Tente de novo.")}if(!r.ok)throw new Error(j.erro||"Não deu certo. Tente de novo.");return j};
manda({}).then((j)=>{$("sub").textContent="Oi, "+j.nome.split(" ")[0]+"! Seu e-mail para entrar é "+j.email+". Ele não muda por aqui: se estiver errado, peça outro convite. Agora escolha uma senha só sua.";$("email").value=j.email;$("f").hidden=false}).catch((e)=>{$("sub").textContent="";erro(e.message)});
$("ver").onchange=()=>{$("s1").type=$("s2").type=$("ver").checked?"text":"password"};
$("f").onsubmit=async(e)=>{e.preventDefault();erro("");if($("s1").value!==$("s2").value)return erro("As duas senhas não são iguais.");$("bt").disabled=true;
 try{await manda({senha:$("s1").value});$("f").hidden=true;$("tit").textContent="Senha criada";$("sub").textContent="Entre no painel com o seu e-mail e a senha nova.";$("ir").hidden=false;history.replaceState(null,"","/convite")}catch(x){erro(x.message)}$("bt").disabled=false};
</script></body></html>`;
