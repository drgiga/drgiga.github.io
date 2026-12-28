/** Página de instalação (uma vez só): cria o login do dono com o código SETUP_TOKEN. Servida pelo próprio servidor (mesmo endereço da API).
 *  Também é a de "Esqueci minha senha": pelo e-mail, quando ele está ligado (`porEmail`), ou pelo código. O link do e-mail abre aqui com #nova=... */
export const paginaInstalar = (porEmail: boolean) => `<!doctype html><html lang="pt-BR"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<meta name="robots" content="noindex"><title>Login do painel</title>
<style>body{font:16px/1.45 system-ui,-apple-system,sans-serif;margin:0;background:#f4f4f2;color:#111}main{max-width:420px;margin:0 auto;padding:28px 20px}
h1{font-size:22px;margin:0 0 6px}p{color:#555;margin:0 0 18px}label{display:block;font-weight:600;margin:14px 0 6px}
input{width:100%;box-sizing:border-box;font-size:16px;padding:12px;border:1px solid #ccc;border-radius:10px;background:#fff}
button{margin-top:22px;width:100%;padding:14px;font-size:16px;font-weight:700;border:0;border-radius:10px;background:#111;color:#fff}
#msg{margin-top:16px;padding:12px;border-radius:10px;display:none}#msg.ok{display:block;background:#e7f7ec;color:#0a5c2b}#msg.erro{display:block;background:#fde8eb;color:#8a0018}[hidden]{display:none!important}</style></head>
<body><main><h1 id="tit">Criar login do painel</h1><p id="sub">Use uma vez só. Depois disso esta página não cria mais nenhum login.</p>
<form id="f"><div id="cSetup"><label for="setup">Código de instalação</label><input id="setup" autocomplete="off" required></div>
<div id="cNome"><label for="nome">Seu nome</label><input id="nome" autocomplete="name" required></div>
<div id="cEmail"><label for="email">E-mail</label><input id="email" type="email" autocomplete="username" required></div>
<div id="cSenha"><label for="senha" id="lSenha">Senha (mínimo 10 caracteres)</label><input id="senha" type="password" autocomplete="new-password" minlength="10" required>
<label for="senha2">Repita a senha</label><input id="senha2" type="password" autocomplete="new-password" minlength="10" required></div>
<button id="bt">Criar login</button><div id="msg" role="status"></div></form><p style="margin-top:22px"><a href="#" id="troca">Esqueci minha senha</a></p><p id="pVolta" hidden><a href="#" id="volta">Voltar</a></p></main>
<script>
// olhinho: mostrar/esconder a senha (começa escondida)
document.querySelectorAll('input[type=password]').forEach(i=>{const w=document.createElement('div');w.style.cssText='position:relative';i.before(w);w.append(i);i.style.paddingRight='48px';const b=document.createElement('button');b.type='button';b.setAttribute('aria-label','Mostrar senha');b.textContent='👁';b.style.cssText='position:absolute;right:4px;top:50%;transform:translateY(-50%);width:42px;height:38px;border:0;background:none;font-size:18px;cursor:pointer;padding:0;margin:0;opacity:.6';b.onclick=()=>{const m=i.type==='password';i.type=m?'text':'password';b.style.opacity=m?'1':'.6';b.setAttribute('aria-label',m?'Esconder senha':'Mostrar senha')};w.append(b)});
const $=(i)=>document.getElementById(i),m=$("msg"),porEmail=${porEmail},link=(/^#nova=(.+)$/.exec(location.hash)||[])[1];let modo,trava;
const NOVA="Nova senha (mínimo 10 caracteres)";
// campos de cada tela e o link de baixo (para qual tela ele leva)
const T={
 criar:{t:"Criar login do painel",s:"Use uma vez só. Depois disso esta página não cria mais nenhum login.",c:["Setup","Nome","Email","Senha"],l:"Senha (mínimo 10 caracteres)",b:"Criar login",p:"/api/admin/instalar",ok:()=>"Login criado. Guarde seu e-mail e senha.",vai:porEmail?"email":"codigo",v:"Esqueci minha senha"},
 codigo:{t:"Esqueci minha senha",s:"Use o código de instalação e o e-mail do dono. A senha muda e todos os aparelhos saem do painel. Nenhum outro dado é alterado."+(porEmail?" O código só serve para o dono: se você é da equipe, peça um link novo a ele.":""),c:["Setup","Email","Senha"],l:NOVA,b:"Trocar senha",p:"/api/admin/redefinir-senha",ok:()=>"Senha trocada. Entre no painel com a nova senha.",vai:porEmail?"email":"criar",v:porEmail?"Receber o link por e-mail":"Voltar para criar login"},
 email:{t:"Esqueci minha senha",s:"Digite o e-mail que você usa para entrar no painel. Vamos mandar um link para criar uma senha nova.",c:["Email"],b:"Mandar o link",p:"/api/admin/senha-email/pedir",ok:(j)=>"Se este e-mail tem login no painel, o link chega em instantes e vale por "+j.minutos+" minutos. Olhe também o spam. Se não chegar em alguns minutos, use o código de instalação.",vai:"codigo",v:"O e-mail não chega? Usar o código de instalação"},
 nova:{t:"Criar senha nova",s:"Conferindo o link...",c:["Senha"],l:NOVA,b:"Trocar senha",p:"/api/admin/senha-email/nova",ok:()=>"Senha trocada. Todos os aparelhos saíram do painel. Entre com a nova senha.",vai:porEmail?"email":"codigo",v:"Pedir outro link"}};
const mostra=(x)=>{modo=x;const t=T[x];m.className="";$("tit").textContent=t.t;$("sub").textContent=t.s;
 for(const c of ["Setup","Nome","Email","Senha"]){const tem=t.c.includes(c);$("c"+c).hidden=!tem;$("c"+c).querySelectorAll("input").forEach(i=>i.required=tem);}
 if(t.l)$("lSenha").textContent=t.l;$("bt").textContent=t.b;$("troca").textContent=t.v;$("pVolta").hidden=x!=="email"&&x!=="nova";libera(true);};
const libera=(v)=>$("f").querySelectorAll("input,button").forEach(x=>x.disabled=!v);
const diz=(ok,t)=>{m.className=ok?"ok":"erro";m.textContent=t;};
const manda=async(p,b)=>{let r;try{r=await fetch(p,{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify(b)});}catch{throw new Error("Sem conexão com o servidor. Tente de novo.");}
 const j=await r.json().catch(()=>({}));if(!r.ok)throw new Error(j.erro||"Não deu certo. Tente de novo.");return j;};
$("troca").onclick=(e)=>{e.preventDefault();mostra(T[modo].vai);};
$("volta").textContent="Voltar para o painel";$("volta").onclick=(e)=>{e.preventDefault();location.href="/painel/";};
mostra(link?"nova":location.hash==="#esqueci"?T.criar.vai:"criar");
addEventListener("hashchange",()=>{if(/^#nova=/.test(location.hash))location.reload();}); // link aberto com esta página já aberta
if(link){libera(false);manda(T.nova.p,{link}).then(j=>{$("email").value=j.email;$("sub").textContent="Escolha a senha nova de "+j.email+".";libera(true);}).catch(x=>{$("sub").textContent="";diz(false,x.message);});}
$("f").onsubmit=async(e)=>{e.preventDefault();const t=T[modo];m.className="";
 if(t.c.includes("Senha")&&$("senha").value!==$("senha2").value)return diz(false,"As duas senhas não são iguais.");
 if(trava)return;trava=true;$("bt").disabled=true;
 try{const j=await manda(t.p,modo==="email"?{email:$("email").value}:modo==="nova"?{link,senha:$("senha").value}:{setup:$("setup").value.trim(),nome:$("nome").value,email:$("email").value,senha:$("senha").value});
  if(t!==T[modo])return;
  diz(true,t.ok(j));if(modo==="nova")history.replaceState(null,"","/instalar");libera(false);
 }catch(x){if(t===T[modo]){diz(false,x.message);$("bt").disabled=false;}}finally{trava=false;}
};
</script></body></html>`;
