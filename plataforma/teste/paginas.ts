// Páginas próprias do ambiente de teste: a central (/teste/) e a tela que fica no lugar do WhatsApp.
import type { Raw } from "../servidor/src/tipos";

const esc = (s: unknown) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]!);
const moldura = (titulo: string, corpo: string) => `<!DOCTYPE html><html lang="pt-BR"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${titulo}</title><style>
body{margin:0;background:#f4f4f2;color:#17171a;font:16px/1.5 system-ui,-apple-system,sans-serif}main{max-width:560px;margin:0 auto;padding:28px 18px 48px}
h1{font-size:25px;line-height:1.2;margin:0 0 8px}p{margin:0 0 14px;color:#55555c}section{background:#fff;border-radius:14px;padding:18px;margin-top:16px}section h2{font-size:17px;margin:0 0 6px}
a.b,button{display:block;box-sizing:border-box;width:100%;text-align:center;font:600 16px/1.2 system-ui,-apple-system,sans-serif;border:1px solid #111;border-radius:10px;padding:14px;margin-top:10px;background:#111;color:#fff;text-decoration:none;cursor:pointer}
a.c,button.c{background:#fff;color:#111}button:disabled{opacity:.6}ul{margin:0;padding-left:20px;color:#55555c}pre{white-space:pre-wrap;overflow-wrap:anywhere;font:15px/1.5 system-ui,-apple-system,sans-serif;margin:0}
a:focus-visible,button:focus-visible{outline:3px solid #d90429;outline-offset:2px}</style></head><body><main>${corpo}</main></body></html>`;

export function paginaTeste(v: Raw, email: string) {
  return moldura("Ambiente de teste", `<h1>Ambiente de teste</h1><p>Cópia separada da loja e do painel. O que você fizer aqui não muda a loja, os pedidos, o banco nem o Olist de verdade.</p>
<a class="b" href="/">Abrir a loja de teste</a><a class="b c" href="/painel/">Abrir o painel de teste</a><a class="b c" href="/teste/emails">Ver os e-mails de teste</a>
<section><h2>O que está aqui agora</h2><p style="margin:0">${esc(v.titulo)}<br>Versão ${esc(v.commit)}, de ${esc(v.branch)}. Produtos e preços copiados da loja em ${esc(v.dados)}.</p></section>
<section><h2>O que é de mentira</h2><ul><li>WhatsApp: mostra a mensagem numa tela, sem enviar.</li><li>E-mail: aparece em "Ver os e-mails de teste", sem enviar.</li><li>Olist, pagamento online e cópia no Google Drive: desligados.</li><li>Botão Publicar do painel: muda só a loja de teste.</li><li>Clientes e pedidos: só exemplos.</li></ul></section>
<section><h2>Recomeçar do zero</h2><p>Apaga os pedidos e as mudanças feitas no teste. Os produtos voltam para a cópia da loja. É preciso estar logado no painel de teste (${esc(email)}).</p>
<button class="c" id="r">Recomeçar do zero</button><p id="m" role="status" style="margin:12px 0 0"></p></section>
<script>(function(){var b=document.getElementById("r"),m=document.getElementById("m"),ok=0;b.onclick=function(){if(!ok){ok=1;b.textContent="Toque de novo para apagar o teste";return}
b.disabled=true;m.textContent="Recomeçando…";fetch("/api/teste/recomecar",{method:"POST"}).then(function(r){return r.json()}).then(function(j){m.textContent=j.ok?"Pronto: "+j.produtos+" produtos e "+j.pedidos+" pedidos de exemplo.":(j.erro||"Não deu certo.")},function(){m.textContent="Não deu certo. Tente de novo."}).then(function(){b.disabled=false;ok=0;b.textContent="Recomeçar do zero"})}})()</script>`);
}

/** E-mails que a loja mandaria. O conteúdo é isolado: nada dele roda nesta página. */
export function paginaEmails(l: Raw[]) {
  return moldura("E-mails de teste", `<h1>E-mails de teste</h1><p>Nenhum saiu de verdade. Aqui aparecem os últimos 10 que a loja mandaria.</p>${l.length ? l.map((m) => `<section><h2>${esc(m.assunto)}</h2><p>Para ${esc(m.para)}</p><iframe sandbox="allow-popups allow-popups-to-escape-sandbox" title="${esc(m.assunto)}" srcdoc="${esc(m.html.replace("<head>", '<head><base target="_blank">'))}" style="width:100%;height:560px;border:1px solid #e3e3e0;border-radius:10px"></iframe></section>`).join("") : "<section><p style=\"margin:0\">Nenhum ainda. Na loja de teste, toque em Avise-me num produto esgotado e deixe um e-mail. Depois ponha estoque nele pelo painel de teste.</p></section>"}<a class="b c" href="/teste/">Voltar</a>`);
}

export function paginaZap(numero: string, texto: string) {
  const n = numero.replace(/\D/g, "");
  return moldura("WhatsApp de teste", `<h1>Aqui abriria o WhatsApp</h1><p>É o ambiente de teste: nada foi enviado. ${n ? `A mensagem iria para ${esc(n)}:` : "O cliente escolheria o contato e mandaria:"}</p>
<section><pre>${esc(texto) || "(sem mensagem)"}</pre></section><button onclick="history.back()">Voltar</button><a class="b c" href="/">Início da loja de teste</a><a class="b c" href="/painel/">Painel de teste</a>`);
}
