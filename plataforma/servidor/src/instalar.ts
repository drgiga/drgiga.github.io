/** Página de instalação (uma vez só): cria o login do dono com o código SETUP_TOKEN. Servida pelo próprio servidor (mesmo endereço da API). */
export const PAGINA_INSTALAR = `<!doctype html><html lang="pt-BR"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<meta name="robots" content="noindex"><title>Login do painel</title>
<style>body{font:16px/1.45 system-ui,-apple-system,sans-serif;margin:0;background:#f4f4f2;color:#111}main{max-width:420px;margin:0 auto;padding:28px 20px}
h1{font-size:22px;margin:0 0 6px}p{color:#555;margin:0 0 18px}label{display:block;font-weight:600;margin:14px 0 6px}
input{width:100%;box-sizing:border-box;font-size:16px;padding:12px;border:1px solid #ccc;border-radius:10px;background:#fff}
button{margin-top:22px;width:100%;padding:14px;font-size:16px;font-weight:700;border:0;border-radius:10px;background:#111;color:#fff}
#msg{margin-top:16px;padding:12px;border-radius:10px;display:none}#msg.ok{display:block;background:#e7f7ec;color:#0a5c2b}#msg.erro{display:block;background:#fde8eb;color:#8a0018}</style></head>
<body><main><h1 id="tit">Criar login do painel</h1><p id="sub">Use uma vez só. Depois disso esta página não cria mais nenhum login.</p>
<form id="f"><label for="setup">Código de instalação</label><input id="setup" autocomplete="off" required>
<div id="cNome"><label for="nome">Seu nome</label><input id="nome" autocomplete="name" required></div>
<label for="email">E-mail</label><input id="email" type="email" autocomplete="username" required>
<label for="senha" id="lSenha">Senha (mínimo 10 caracteres)</label><input id="senha" type="password" autocomplete="new-password" minlength="10" required>
<label for="senha2">Repita a senha</label><input id="senha2" type="password" autocomplete="new-password" minlength="10" required>
<button id="bt">Criar login</button><div id="msg" role="status"></div></form><p style="margin-top:22px"><a href="#" id="troca">Esqueci minha senha</a></p></main>
<script>
// olhinho: mostrar/esconder a senha (começa escondida)
document.querySelectorAll('input[type=password]').forEach(i=>{const w=document.createElement('div');w.style.cssText='position:relative';i.before(w);w.append(i);i.style.paddingRight='48px';const b=document.createElement('button');b.type='button';b.setAttribute('aria-label','Mostrar senha');b.textContent='👁';b.style.cssText='position:absolute;right:4px;top:50%;transform:translateY(-50%);width:42px;height:38px;border:0;background:none;font-size:18px;cursor:pointer;padding:0;margin:0;opacity:.6';b.onclick=()=>{const m=i.type==='password';i.type=m?'text':'password';b.style.opacity=m?'1':'.6';b.setAttribute('aria-label',m?'Esconder senha':'Mostrar senha')};w.append(b)});
const $=(i)=>document.getElementById(i),m=$("msg");let esqueci=false;
$("troca").onclick=(e)=>{e.preventDefault();esqueci=!esqueci;m.className="";
 $("tit").textContent=esqueci?"Esqueci minha senha":"Criar login do painel";
 $("sub").textContent=esqueci?"Use o código de instalação e o e-mail do dono. A senha muda e todos os aparelhos saem do painel. Nenhum outro dado é alterado.":"Use uma vez só. Depois disso esta página não cria mais nenhum login.";
 $("cNome").style.display=esqueci?"none":"";$("nome").required=!esqueci;$("lSenha").textContent=esqueci?"Nova senha (mínimo 10 caracteres)":"Senha (mínimo 10 caracteres)";
 $("bt").textContent=esqueci?"Trocar senha":"Criar login";$("troca").textContent=esqueci?"Voltar para criar login":"Esqueci minha senha";
 $("f").querySelectorAll("input,button").forEach(x=>x.disabled=false);};
if(location.hash==="#esqueci")$("troca").click();
$("f").onsubmit=async(e)=>{e.preventDefault();m.className="";
 if($("senha").value!==$("senha2").value){m.className="erro";m.textContent="As duas senhas não são iguais.";return;}
 try{const r=await fetch(esqueci?"/api/admin/redefinir-senha":"/api/admin/instalar",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({setup:$("setup").value.trim(),nome:$("nome").value,email:$("email").value,senha:$("senha").value})});
  const j=await r.json().catch(()=>({}));
  if(r.ok){m.className="ok";m.textContent=esqueci?"Senha trocada. Entre no painel com a nova senha.":"Login criado. Guarde seu e-mail e senha.";$("f").querySelectorAll("input,button").forEach(x=>x.disabled=true);}
  else{m.className="erro";m.textContent=j.erro||"Não deu certo. Tente de novo.";}
 }catch{m.className="erro";m.textContent="Sem conexão com o servidor. Tente de novo.";}
};
</script></body></html>`;
