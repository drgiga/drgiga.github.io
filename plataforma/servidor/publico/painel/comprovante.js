/* Comprovante da venda feita no Olist, pelo WhatsApp do cliente (Fernando, 30/12). O painel monta a mensagem; quem envia é a pessoa, uma por uma.
   Só o "Enviei" vira registro, na ficha do cliente, como conversa (não conta no descanso das promoções). Fica fora da página pelo limite de peso:
   a página chama por CMP {ficha, txt, clica} e empresta as funções em CMP.p. */
(() => {
"use strict";
const CMP=window.__painel.CMP,{$,I,S,brl,clMesmoFone,clTodos,closeSheet,copiaTxt,crmDia,crmHora,crmMsg,crmPor,esc,mVt,olPor,olSheet,sheet,tkTel,waCli,zapNum}=CMP.p();
const FORMA={credito:'Cartão de crédito',debito:'Cartão de débito',multiplas:'Mais de uma forma',deposito:'Depósito',crediario:'Crediário'};
const reg=p=>`Comprovante da venda nº ${p.n}`,anon=p=>/^\s*consumidor(\s+(final|n[ãa]o\s+identificado|padr[ãa]o))?\s*$/i.test(p.cli||'')||!(p.cli||'').trim();
// o nome vem como está no Olist, muitas vezes todo em maiúsculas
const nome1=p=>{const n=anon(p)?'':p.cli.trim().split(/\s+/)[0];return /^\p{L}{2,}$/u.test(n)&&!/^contato$/i.test(n)?n==n.toUpperCase()?n[0]+n.slice(1).toLowerCase():n:''};
const forma=p=>{const f=String(p.pag||'').trim();return FORMA[f.toLowerCase()]||f&&f[0].toUpperCase()+f.slice(1)};
// venda digitada ainda em aberto pode não ter sido paga: comprovante só depois de aprovada. No PDV, a venda já saiu paga do balcão
const vale=p=>p.ol&&!p.mkt&&!p.canc&&p.st!=5&&(p.or=='PDV'||p.st!=0);
const quando=p=>p._em?new Date(p._em).toLocaleString('pt-BR',{timeZone:'America/Recife',day:'2-digit',month:'2-digit',year:'numeric',...(/\d{2}:\d{2}/.test(p.quando)?{hour:'2-digit',minute:'2-digit'}:{})}).replace(', ',', às '):p.quando;
function txt(p){const n=nome1(p),df=p.tot-p.itens.reduce((a,[,q,v])=>a+Math.round(q*v),0),L=[`Oi${n?', '+n:''}! Obrigado pela compra na *${S.loja.nome}*. Aqui está o seu comprovante:`,'',`*Venda nº ${p.n}*`,quando(p),''];
 p.itens.forEach(([a,q,v])=>L.push(`${String(q).replace('.',',')}x ${a}: ${brl(Math.round(q*v))}`));if(p.itens.length)L.push('');
 if(p.itens.length&&Math.abs(df)>1)L.push(`${df>0?'Frete e outros':'Desconto'}: ${df>0?'':'− '}${brl(Math.abs(df))}`);
 L.push(`*Total: ${brl(p.tot)}*`);if(forma(p))L.push('Pagamento: '+forma(p));if(p.st==5)L.push('','*VENDA CANCELADA*');
 return L.concat('','Este comprovante não é nota fiscal. Se precisar da nota, é só pedir por aqui.').join('\n')}
const enviado=p=>(S.crm||[]).filter(r=>r.tipo=='conversa'&&r.txt==reg(p)).sort((a,b)=>a.em<b.em?1:-1)[0];
const av=(c,h)=>`<div class="cmp-a ${c}">${h}</div>`;
/** O que se sabe do envio. Enquanto o histórico não chega (internet lenta), a venda não pode parecer "nunca enviada": o cliente receberia duas vezes. */
function situacao(p){const r=enviado(p);if(r)return {r,h:`${I('check')}<div><b>Comprovante enviado</b><small>${crmDia(r.em)}, ${crmHora(r.em)}${r.por?', por '+esc(crmPor(r)):''}</small></div>`,c:'ok'};
 if(S.crmLendo){espera();return {c:'az',h:'<div role="status">Conferindo se este comprovante já foi enviado...</div>'}}
 return S.crmFalhou?{c:'nc',h:'<div><b>O histórico não carregou.</b> Não dá para saber se este comprovante já foi enviado.</div>'}:{}}
// o histórico chegou com a ficha ou a mensagem aberta: redesenha no mesmo ponto
let rel=0;
function espera(){if(rel)return;rel=setInterval(()=>{if(S.crmLendo)return;clearInterval(rel);rel=0;
 const d=$('#layer .sheet [role=dialog]'),v=d?.querySelector('[data-cmpv]')?.dataset.cmpv,id=v||d?.querySelector('.nv-f')&&/^o\|/.test(S._fic||'')&&S._fic.slice(2),p=id&&olPor(id);if(!p)return;
 const y=d.scrollTop;v?ver(p):olSheet(p.id);const n=$('#layer .sheet [role=dialog]');if(n)n.scrollTop=y},300)}
/** Pedaços da ficha da venda: o aviso, e o botão grande do pé quando dá para enviar. null = a ficha fica como sempre foi. */
function ficha(p){if(!vale(p))return null;
 if(anon(p))return {aviso:av('nc',`<div><b>Venda sem cliente.</b> Para enviar o comprovante, escolha o cliente ${p.or=='PDV'?'no PDV do Olist':'na venda, no Olist'}.</div>`)};
 if(!p.itens.length)return {aviso:av('nc','<div>O comprovante libera quando os produtos chegarem do Olist, em alguns minutos.</div>')};
 if(!zapNum(p.tel))return {aviso:av('nc','<div><b>Cliente sem celular.</b> Para enviar o comprovante, coloque o celular no cadastro do Olist.</div>')};
 const e=situacao(p);return {aviso:e.h?av(e.c,e.h):'',botao:`<button class="btn ${e.h?'s':'p'}" data-cmp="ver|${p.id}">${e.r?'Enviar de novo':'Enviar comprovante'}</button>`}}
const bolha=t=>esc(t).replace(/\*([^*\n]+)\*/g,'<b>$1</b>');
// confere de novo ao abrir a mensagem: pode ter sido enviado depois que a ficha abriu, por aqui ou em outro aparelho
function ver(p,perg){const t=txt(p),k='o|'+p.id,e=perg?{}:situacao(p),zap=(c,n)=>`<a class="btn ${c}" href="${esc(waCli(p.tel,t))}" data-cmp="zap|${p.id}" target="_blank" rel="noopener">${I('zap','s')}${n}</a>`;
 sheet('Enviar comprovante',`<div class="sbody"${perg?'':` data-cmpv="${p.id}"`}>${e.h?`<div class="cmp-t">${av(e.c,e.r?e.h.replace('Comprovante enviado','Este comprovante já foi enviado'):e.h)}</div>`:''}<div class="cmp-p">${I('zap')}<div>Para <b>${esc(p.cli)}</b><small>${esc(tkTel(p.tel))}</small></div><button class="cmp-c" data-cmp="cop|${p.id}">${I('copy')}Copiar</button></div><div class="cmp-z"><div>${bolha(t)}</div></div>${perg?`<div class="cmp-a az" role="status"><div><b>Você enviou o comprovante?</b><small>Só depois do seu "Enviei" fica anotado na ficha.</small></div></div>`:'<p class="tiny">O WhatsApp abre com esta mensagem pronta. Só vai quando você apertar enviar lá.</p>'}</div>`,
 mVt(k)+`<div class="st-f">${perg?zap('s','Abrir de novo')+`<button class="btn p" data-cmp="ok|${p.id}">${I('check','s')}Enviei</button>`:zap('p','Abrir WhatsApp')}</div>`);
 if(perg){const s=$('#layer .sheet:last-of-type [role=dialog]');if(s)s.scrollTop=s.scrollHeight}}
function clica(v){const [a,id]=v.split('|'),p=olPor(id);if(!p)return;
 if(a=='ver')return ver(p);
 if(a=='zap'){setTimeout(()=>ver(p,1),300);return} // o link abre primeiro
 // copiar só copia: a tela fica como está, com o WhatsApp à vista (Fernando se perdeu no teste de 30/12). A pergunta é só de quem abriu o WhatsApp
 if(a=='cop')return void copiaTxt(txt(p)).then(()=>window.__painel.toast('Mensagem copiada'),()=>window.__painel.toast('Não deu para copiar. Use "Abrir WhatsApp".'));
 // mesmo celular em mais de um cadastro: prefere o de mesmo nome. Sem cadastro na tela, o registro acha a ficha depois, pelo celular
 const L=clTodos().filter(c=>clMesmoFone(c.cel,p.tel)||c.fone&&clMesmoFone(c.fone,p.tel)),d=zapNum(p.tel).replace(/\D/g,'').replace(/^55(?=\d{10,11}$)/,''),nm=x=>String(x||'').trim().toLowerCase();
 crmMsg({...(L.find(c=>nm(c.nome)==nm(p.cli))||L[0]||{id:'novo:'+d,nome:p.cli}),cel:d},reg(p),'conversa');closeSheet();olSheet(p.id);window.__painel.toast('Anotado na venda e na ficha do cliente')}
document.head.insertAdjacentHTML('beforeend',`<style>.cmp-a{display:flex;gap:9px;align-items:center;border-radius:14px;padding:12px 14px;margin:12px 0 0;font:500 13.5px/1.45 Inter,sans-serif}.cmp-t .cmp-a{margin:0 0 12px}.cmp-a small{display:block;font-size:12.5px}.cmp-a .i{width:18px;height:18px;flex:none}.cmp-a.ok{background:#eefaf2;box-shadow:0 0 0 1px #bfe6cc inset;color:#14532d}.cmp-a.nc{background:#fff8e8;box-shadow:0 0 0 1px #f1dca8 inset;color:#5c3d00}.cmp-a.az{background:#eff5ff;box-shadow:0 0 0 1px #bcd0fb inset;color:#1e3a8a}
.cmp-p{display:flex;align-items:center;gap:10px;margin:0 0 12px;font:500 14px/1.35 Inter,sans-serif}.cmp-p .i{width:20px;height:20px;color:#128c4a;flex:none}
.cmp-p>div{flex:1;min-width:0}.cmp-c{display:flex;align-items:center;gap:6px;min-height:44px;padding:0 13px;border:1px solid #d5d9e0;border-radius:12px;background:#fff;color:#1f2937;font:600 13.5px Inter,sans-serif;cursor:pointer;flex:none}.cmp-c .i{width:16px;height:16px;color:inherit}.cmp-p small{display:block;color:var(--ink2);font-size:12.5px}.cmp-z{background:#efe7dd;border-radius:16px;padding:14px 12px}.cmp-z>div{background:#d9fdd3;border-radius:12px 12px 3px 12px;padding:11px 13px;font:450 14px/1.45 Inter,sans-serif;color:#111;white-space:pre-wrap;overflow-wrap:anywhere;user-select:text;-webkit-user-select:text}</style>`);
Object.assign(CMP,{ficha,txt,clica});
})();
