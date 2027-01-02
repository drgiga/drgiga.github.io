/* Pedido mais simples de mexer (desenho aprovado pelo Fernando em 02/01/2027, 13h52; referência: Vendizap).
   1. A pergunta aparece no centro da tela, com um salto curto, e o pedido continua à vista atrás, escurecido.
   2. Dentro do pedido: botão da próxima etapa junto das etapas; embaixo, só Voltar e Cancelar pedido; três pontinhos no alto.
   Não muda nenhuma regra: as janelas e os botões são os da página (mesmos data-*), aqui só trocam de lugar e de forma. Sem este arquivo fica como era. */
(() => {
"use strict";
const P=window.__painel,{$,S,esc,podeIr}=P.BIP.p(),camada=$('#layer');
document.head.insertAdjacentHTML('beforeend',`<style>.sheet.jc{align-items:center;justify-content:center;padding:20px;animation:jcF .14s ease-out}.sheet.jc.cf{padding-right:446px}.sheet.jc>div{width:min(100%,340px);max-height:calc(100dvh - 40px);border-radius:20px;background:#fff;text-align:center;animation:jcS .3s;outline:0}
.sheet.jc .grab,.sheet.jc .sh>.btn{display:none}.sheet.jc .sh{display:block;position:static;border:0;padding:24px 22px 0;background:none}.sheet.jc .sh h2{font:700 20px/1.25 Inter,sans-serif;color:#111}.sheet.jc .sbody{padding:8px 22px 0;font-size:15.5px;line-height:1.45}.sheet.jc .sbody p{text-wrap:balance}.sheet.jc .sbody>.sub,.sheet.jc .jc-t{font-size:15.5px;color:#33333a}.sheet.jc .palert{text-align:left}.sheet.jc .f{text-align:left}.sheet.jc .am,.sheet.jc .nv-bx{text-align:left}
.sheet.jc .sfoot{position:static;border:0;background:none;padding:18px 22px 22px;flex-direction:column;gap:10px}.sheet.jc .sfoot .btn{width:100%;min-height:50px;font-size:16px;border-radius:13px;flex:none;justify-content:center}.sheet.jc .sfoot .dg{background:#c1121f;color:#fff;border:0;box-shadow:none}.sheet.jc .sfoot .btn:disabled{opacity:.45}
.jc-ok{width:58px;height:58px;border-radius:50%;background:#16a34a;color:#fff;display:grid;place-items:center;margin:0 auto 12px;animation:jcS .35s .12s backwards}.jc-ok .i{width:32px;height:32px;stroke-width:3.2}
@keyframes jcS{0%{transform:scale(.7);opacity:0}45%{transform:scale(1.05);opacity:1}80%{transform:scale(.95)}100%{transform:scale(1)}}@keyframes jcF{from{background-color:#0000}}@keyframes jcX{to{transform:scale(.6);opacity:0}}@keyframes jcY{to{background-color:#0000}}
.sheet.jc-sai{z-index:62;pointer-events:none;background:none;animation:none}.sheet.jc-sai>div{animation:jcX .15s forwards}.sheet.jc-atras{z-index:59;animation:none}.sheet.jc-atras>div{animation:none}
.jc-r{display:flex;flex-wrap:wrap;align-items:center;justify-content:flex-end;gap:10px;padding:10px 8px 10px 4px}.bp-e .jc-r .vt-b{margin:0 auto 0 6px;padding:10px 4px;white-space:nowrap}.jc-r .btn{min-height:48px;padding:0 18px;font-size:15.5px;border-radius:12px;gap:8px;white-space:nowrap}.bp-e .jc-r .btn.p{color:#fff}.jc-r .btn>.i:last-child{width:18px;height:18px}.bp-e.jc-e{padding-bottom:0}
.sfoot .jc-f{display:flex;gap:10px;width:100%}.jc-f .btn{flex:1;min-height:48px;font-size:15px;border-radius:12px;padding:0 8px}.jc-f .jc-c{background:#fff;color:#c1121f;border:0;box-shadow:0 0 0 1.5px #e9a3a8 inset}
@media(max-width:350px){.jc-r{gap:6px}.jc-r .btn{padding:0 12px;font-size:14.5px}.bp-e .jc-r .vt-b{font-size:12px}}
@media(prefers-reduced-motion:reduce){.sheet.jc,.sheet.jc>div,.jc-ok,.sheet.jc-sai>div{animation:none}}</style>`);

// ---------- a pergunta no centro ----------
// [texto do "não"]. Só perguntas: janela com campos para preencher continua como é
const CENTRO={'Mudar situação?':'Não','Cancelar pedido?':'Não, manter','Cancelar esta venda?':'Não, manter','Voltar etapa?':'Não','Voltar para Separando?':'Não','Desligar a bipagem?':'Não','Conferir à mão?':'Não','Devolveu o dinheiro?':'Não','Cobrar de novo?':'Não','Este pedido já foi pago':'Agora não','Falta conferir':'Agora não','Tudo conferido':'Agora não'};
// o que a pergunta diz em cada etapa: [pergunta, nome da etapa]
const DIZ={0:['Voltar para Novos?','Novo'],1:['Separar o pedido?','Separando'],2:['O pedido saiu para entrega?','Na rua'],3:['O pedido foi entregue?','Entregue'],4:['O cliente retirou?','Retirado'],6:['Pronto para retirar?','Pronto'],7:['Postou nos Correios?','Postado'],8:['O pedido está em trânsito?','Em trânsito'],9:['A entrega não deu certo?','Não entregue']};
function centro(s,tit,repete){const d=s.firstElementChild,pe=s.querySelector('.sfoot'),seta=s.querySelector('.sh .shbk'),sim=pe?.querySelector('.btn.p,.btn.dg');if(!pe)return;
 s.classList.add('jc');if(repete)s.classList.add('noanim');
 pe.querySelectorAll(':scope>span').forEach(x=>x.remove());
 let nao=pe.querySelector('.btn.s');if(!nao){nao=document.createElement('button');nao.className='btn s';for(const a of seta?.attributes||[])if(a.name.startsWith('data-'))nao.setAttribute(a.name,a.value);if(!seta)nao.dataset.close='';pe.append(nao)}
 nao.textContent=CENTRO[tit];nao.dataset.jcnao='';pe.append(nao);
 const go=sim?.dataset.dost;if(go){const[n,st]=go.split('|').map(Number),p=S.pedidos.find(x=>x.n===n),t=DIZ[st],sub=s.querySelector('.sbody>.sub');s.querySelector('.cfm')?.remove();
  if(st===5){s.querySelector('h2').textContent='Cancelar o pedido?';sim.textContent='Sim, cancelar o pedido';if(sub)sub.innerHTML=`O pedido <b>#${n}</b> de ${esc(p.cli)} será cancelado.`}
  else if(t){s.querySelector('h2').textContent=t[0];sim.textContent='Sim';if(sub)sub.innerHTML=`O pedido <b>#${n}</b> de ${esc(p.cli)} passa para <b>${t[1]}</b>.`}
  if(sub)sub.style.margin='0';d.setAttribute('aria-label',s.querySelector('h2').textContent)}
 d.tabIndex=-1;if(!repete)setTimeout(()=>{if(s.isConnected&&!s.contains(document.activeElement))d.focus({preventScroll:true})},60)}

// ---------- dentro do pedido ----------
function arruma(s){const e=s.querySelector('.bp-e'),pe=s.querySelector('.st-f'),n=+String(S._fic||'').split('|')[1],p=S.pedidos.find(x=>x.n===n);if(!e||!pe||!p?.real||p.ol)return;
 const r=document.createElement('section');r.className='jc-r';const volta=e.querySelector('.vt-b');if(volta)r.append(volta);
 const canc=b=>b.dataset.setst===n+'|5',B=[...pe.querySelectorAll('.btn:not([data-pmais])')].filter(b=>!canc(b)),azul=B.find(b=>b.matches('.p'))||B[B.length-1];
 if(azul){azul.removeAttribute('style');azul.insertAdjacentHTML('beforeend','<svg class="i" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 12h16M14 6l6 6-6 6"/></svg>');B.filter(b=>b!==azul).concat(azul).forEach(b=>r.append(b))}
 if(r.children.length){e.append(r);e.classList.add('jc-e');e.classList.remove('so')}
 const x=s.querySelector('.sh>[data-close]');if(x){delete x.dataset.close;x.dataset.pmais=n;x.setAttribute('aria-label','Ações do pedido');x.innerHTML='<svg width="22" height="22" viewBox="0 0 24 24" style="fill:currentColor;stroke:none" aria-hidden="true"><circle cx="12" cy="5" r="2"/><circle cx="12" cy="12" r="2"/><circle cx="12" cy="19" r="2"/></svg>'}
 // pedido já entregue ou retirado: cancelar continua nos três pontinhos, sem destaque
 pe.className='jc-f';pe.innerHTML=`<button class="btn s" data-close>Voltar</button>${![3,4,5].includes(p.st)&&podeIr(p,5)?`<button class="btn jc-c" data-setst="${n}|5">Cancelar pedido</button>`:''}`}

// ---------- o pedido atrás da pergunta ----------
let fic=null,rol=0,atras=null,ultima='';
const solta=()=>{atras?.remove();atras=null},parado=(s,c)=>{s.classList.add('noanim',c);s.inert=true;s.setAttribute('aria-hidden','true');for(const x of [s,...s.querySelectorAll('*')])for(const a of [...x.attributes])if(a.name==='id'||a.name==='role'||a.name.startsWith('data-'))x.removeAttribute(a.name);return s};
document.addEventListener('scroll',ev=>{const t=ev.target;if(t.parentNode?.parentNode===camada&&t.querySelector?.('.nv-f'))rol=t.scrollTop},true);
new MutationObserver(L=>{
 const s=camada.querySelector('.sheet'),d=s?.firstElementChild,tit=d?.getAttribute('aria-label')||'',ehFic=!!d?.querySelector('.nv-f .bp-e');
 let saiu=null;for(const m of L)for(const x of m.removedNodes)if(x.classList?.contains('sheet')){if(x.querySelector('.nv-f .bp-e')&&!x.classList.contains('lat'))fic=x;if(x.classList.contains('jc'))saiu=x}
 if(s&&tit in CENTRO){const ch=tit+(s.querySelector('[data-dost]')?.dataset.dost||'');centro(s,tit,ultima===ch);ultima=ch;
  if(!atras&&fic&&!s.classList.contains('cf')){arruma(fic);atras=parado(fic,'jc-atras');document.body.append(atras);atras.firstElementChild.scrollTop=rol}
  return}
 ultima='';
 if(ehFic){arruma(s);if(!s.contains(document.activeElement)){d.tabIndex=-1;d.style.outline='0';d.focus({preventScroll:true})}if(atras){s.classList.add('noanim');d.scrollTop=rol}else if(!saiu&&!s.classList.contains('noanim'))rol=0}
 solta();if(!s||ehFic)fic=null;
 if(saiu&&!matchMedia('(prefers-reduced-motion:reduce)').matches){parado(saiu,'jc-sai').classList.remove('noanim');document.body.append(saiu);setTimeout(()=>saiu.remove(),170)}
}).observe(camada,{childList:true});
window.addEventListener('keydown',ev=>{const n=ev.key==='Escape'&&camada.querySelector('.sheet.jc [data-jcnao]');if(n){ev.preventDefault();ev.stopImmediatePropagation();n.click()}},true);
// tocar fora da pergunta é o mesmo que "não": volta para o pedido, não fecha tudo
window.addEventListener('click',ev=>{const s=ev.target;if(s.matches?.('.sheet.jc')&&s.parentNode===camada){ev.preventDefault();ev.stopImmediatePropagation();s.querySelector('[data-jcnao]')?.click()}},true);
})();
