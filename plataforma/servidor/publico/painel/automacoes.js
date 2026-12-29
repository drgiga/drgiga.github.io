/* AUTOMAÇÕES (desenho aprovado pelo Fernando em 29/12): cinco envios por e-mail pelo histórico de compra. Por enquanto só ajuste e conta: NADA é enviado
   e nenhum envio liga, porque falta a conta no serviço de e-mail de promoções (o da Cloudflare só aceita aviso de serviço), que depende do ok dele.
   Ajustes em S.rec.cfg.auto: {rec:{d,cup,as,tx},...,lim}. Só recebe por e-mail quem marcou a caixinha que fala em e-mail (a da janela de desconto; a do clube fala só de WhatsApp).
   Quando o envio existir, tem que gravar em crm_registros (tipo msg) e seguir crmDescansa.
   Fica fora da página para ela não passar do limite de peso; a página chama por AUTOM {tela, clica, quem} e empresta as funções em AUTOM.p. */
(() => {
"use strict";
const AUTOM=window.__painel.AUTOM,{$,I,IMG,S,brl,closeSheet,crmDias,crmLevou,crmN1,esc,fieldErr,fotoK,pN,podeMsg,recBase,recCfg,recCups,recHoje,recIso,recNome,recSet,recTem,render,sheet,toast}=AUTOM.p();
const AUTO_EMAIL=.06,AUTO_WA=32.17; // centavos por mensagem: Amazon SES US$ 0,10 por mil com dólar a R$ 6; WhatsApp promoção R$ 0,3217 (tabela de 01/10/2026)
const AUTO=[['rec','Produto acabando','clock','wa',[[0,'No dia em que acaba'],[3,'3 dias antes de acabar'],[5,'5 dias antes de acabar'],[7,'7 dias antes de acabar']],3,'{nome}, está acabando?','Oi, {nome}! Pelas nossas contas, {produto} deve estar acabando. Quer garantir o próximo?\nUse o cupom {cupom} e ganhe {desconto}.'],
 ['uma','Depois da primeira compra','sync','ok',[[15,'15 dias depois'],[30,'30 dias depois'],[45,'45 dias depois']],15,'{nome}, gostou da sua compra?','Oi, {nome}! O que você achou de {produto}? Se quiser repetir ou conhecer algo que combina, estamos aqui.\nUse o cupom {cupom} e ganhe {desconto}.'],
 ['boas','Boas-vindas','cadastrar','inf',[[1,'1 dia depois de deixar o contato'],[3,'3 dias depois de deixar o contato']],1,'Seu cupom ainda está te esperando','Oi! Você deixou seu contato na {loja} e ainda não usou o seu desconto.\nUse o cupom {cupom} e ganhe {desconto}.'],
 ['volta','Trazer de volta','clientes','mu',[[90,'3 meses sem comprar'],[120,'4 meses sem comprar'],[180,'6 meses sem comprar']],120,'{nome}, faz um tempo que você não aparece','Oi, {nome}! Faz um tempo que você não passa na {loja}. Muita coisa nova chegou.\nUse o cupom {cupom} e ganhe {desconto}.'],
 ['aniv','Aniversário','gift','ok',[[0,'No dia do aniversário']],0,'Feliz aniversário, {nome}!','Oi, {nome}! A {loja} te deseja um feliz aniversário.\nSeu presente: use o cupom {cupom} e ganhe {desconto}.']];
const AUTO_LIM=[10,20,50,100];
const autoDef=k=>AUTO.find(x=>x[0]==k),autoCfg=()=>recCfg().auto||{},autoLim=()=>AUTO_LIM.includes(+autoCfg().lim)?+autoCfg().lim:20;
const autoDe=k=>{const D=autoDef(k),c=autoCfg()[k]||{};return {d:D[4].some(o=>o[0]===c.d)?c.d:D[5],cup:autoCups(k).some(x=>x.c==c.cup)?c.cup:'',as:c.as||D[6],tx:c.tx||D[7]}};
// cupom de primeira compra só nas boas-vindas: quem já comprou não consegue usar
const autoCups=k=>recCups().filter(x=>k=='boas'||!(x._cfg?x._cfg.primeira:/primeira/i.test(x.regra)));
const autoAceitou=c=>!!(c.janela&&c.janela.aceite&&c.janela.email);
/** Quem entraria em 30 dias. Boas-vindas olha para trás (não dá para prever contato novo); os outros olham para a frente. */
function autoQuem(k,d){const L=S.cl.filter(podeMsg),em=n=>n>=0&&n<30;
 if(k=='rec'){const R=recBase().cli;return L.filter(c=>(R.get(c)||[]).some(x=>!x.u.mk&&em(x.falta-d)))}
 if(k=='uma')return L.filter(c=>c.ped==1&&em(d-c.dias));
 if(k=='boas')return L.filter(c=>!c.ped&&c.janela&&c.janela.aceite&&crmDias(c.janela.em)<30);
 if(k=='volta')return L.filter(c=>c.ped>=2&&em(d-c.dias));
 return L.filter(c=>{if(!c.nasc)return false;for(let i=0;i<30;i++)if(recIso(recHoje()+i*864e5).slice(5)==c.nasc.slice(5,10))return true;return false})}
const autoRS=v=>v>0&&v<1?'menos de R$ 0,01':brl(v),autoCli=n=>`${n} cliente${n==1?'':'s'}`;
function autoTela(){let tot=0;
 const F=AUTO.map(([k,n,ic,cor,op])=>{const A=autoDe(k),q=autoQuem(k,A.d).length;tot+=q;
  return `<div class="aur"><button class="auo" data-autov="${k}"><span class="crmi ${cor}">${I(ic,'s')}</span><span class="t"><b>${n}</b><small>${op.find(o=>o[0]===A.d)[1]}</small><small>${autoCli(q)} em 30 dias</small></span>${I('chev','s')}</button><label class="sw"><input type="checkbox" data-autolig="${k}" aria-label="Ligar ${n}"><i></i></label></div>`}).join('');
 const P=S.cl.filter(podeMsg),ok=P.filter(autoAceitou).length,kv=(a,b)=>`<div class="clkv"><span>${a}</span><b>${b}</b></div>`;
 return `<p class="ljwarn auav">${I('alert','s')}Nada está sendo enviado. Falta a conta de e-mail para promoções. Por enquanto, deixe cada mensagem do seu jeito.</p>
 <div class="aug"><section class="card aul">${F}</section><div><section class="card aux"><h3>Gasto estimado em 30 dias</h3>${kv(`${tot} por e-mail`,autoRS(tot*AUTO_EMAIL))}${kv('Os mesmos no WhatsApp oficial',autoRS(tot*AUTO_WA))}<label class="f">Parar ao chegar em<select class="in" id="autoLim">${AUTO_LIM.map(v=>`<option value="${v}" ${v==autoLim()?'selected':''}>R$ ${v},00 por mês</option>`).join('')}</select></label></section>
 <section class="card aux"><h3>Quem pode receber</h3>${kv('Aceitou e tem e-mail',ok)}${kv('Falta o e-mail ou o aceite',P.length-ok)}<p>Quem falta continua em Atender, para você chamar.</p></section></div></div>`}
const autoLe=()=>({d:+$('#auD').value,cup:$('#auC').value,as:$('#auA').value.trim(),tx:$('#auT').value.trim()});
function autoSheet(k,v){const D=autoDef(k),A=v||autoDe(k),q=autoQuem(k,A.d),n=q.filter(autoAceitou).length,ds=+recCfg().desc,s=(i,t,p,x='')=>`<div class="aust"><i>${i}</i><div><b>${t}</b>${p?`<p>${p}</p>`:''}${x}</div></div>`;
 sheet(D[1],`<div class="sbody">${s(1,'Quando','',`<select class="in" id="auD" aria-label="Quando">${D[4].map(o=>`<option value="${o[0]}" ${o[0]===A.d?'selected':''}>${o[1]}</option>`).join('')}</select><p>${autoCli(q.length)} em 30 dias. Hoje, ${n==1?'1 deles pode':n+' deles podem'} receber por e-mail.</p>`)}
 ${s(2,'Manda um e-mail','',`<select class="in" id="auC" aria-label="Cupom"><option value="">Sem cupom</option>${autoCups(k).map(x=>`<option value="${esc(x.c)}" ${x.c==A.cup?'selected':''}>${esc(x.c)} · ${esc(x.tipo)}</option>`).join('')}</select><label class="f">Assunto<input class="in" id="auA" maxlength="90" value="${esc(A.as)}"></label><label class="f">Mensagem<textarea class="in" id="auT" rows="5" maxlength="600">${esc(A.tx)}</textarea></label><p>{nome}, {loja}${k=='rec'||k=='uma'?', {produto}':''}, {cupom} e {desconto} são trocados sozinhos. Sem cupom, a linha dele não vai.</p>`)}
 ${k=='aniv'?s(3,'Uma vez por ano','Cada cliente recebe um só.'):s(3,'Se comprar','Para na hora.')+s(4,ds?`Se não comprar em ${ds} dia${ds==1?'':'s'}`:'Se não comprar','O nome aparece em Atender, para você chamar no WhatsApp.')}</div>`,
 `<button class="btn s" data-autover="${k}">Ver a mensagem</button><span style="flex:1"></span><button class="btn p" data-autook="${k}">Salvar</button>`)}
function autoErro(k,A){if(!A.as)return fieldErr('#auA','Escreva o assunto'),true;if(!A.tx)return fieldErr('#auT','Escreva a mensagem'),true;
 if(!(k=='rec'||k=='uma')&&/\{produto\}/.test(A.as+A.tx))return fieldErr('#auT','{produto} só vale em Produto acabando e Depois da primeira compra'),true;
 if(/\{(cupom|desconto)\}/.test(A.as))return fieldErr('#auA','Ponha o cupom na mensagem, não no assunto'),true;return false}
function autoVer(k){const A=autoLe();if(autoErro(k,A))return;S._auR=A;const c=autoQuem(k,A.d)[0],cp=autoCups(k).find(x=>x.c==A.cup),R=c&&k=='rec'?(recBase().cli.get(c)||[]).filter(x=>!x.u.mk).sort((a,b)=>a.falta-b.falta)[0]:null,
  it=R&&R.u.it.find(recTem),D={nome:c&&k!='boas'?crmN1(c):'Camila',loja:S.loja.nome,produto:R?recNome([R]):c&&k=='uma'&&crmLevou(c)||'seu produto',cupom:cp?cp.c:'',desconto:cp?cp.tipo:''};
 const tr=t=>esc(t.split('\n').filter(l=>cp||!/\{(cupom|desconto)\}/.test(l)).join('\n').replace(/\{(nome|loja|produto|cupom|desconto)\}/g,(_,x)=>D[x])).replace(/\n/g,'<br>');
 sheet('Como o cliente vê',`<div class="sbody"><div class="aum"><div class="aumc"><b>${tr(A.as)}</b><small>${esc(S.loja.nome)}</small></div><div class="aumx"><div class="auml"><img src="${IMG.logo}" alt="${esc(S.loja.nome)}"></div><p>${tr(A.tx)}</p>${it?`<img class="aumf" src="${fotoK(it.p.k)}" alt=""><b class="aumn">${esc(pN(it.p))}</b><b class="aump">${brl(it.p.pp||it.p.pr)}</b>`:''}<span class="aumb">${it?'COMPRAR DE NOVO':'VER A LOJA'}</span></div><small>Você recebe porque aceitou nossas promoções.<br><u>Parar de receber</u></small></div></div>`,`<button class="btn s" data-autovolta="${k}">Voltar</button><span style="flex:1"></span><button class="btn p" data-close>Fechar</button>`)}
const autoSet=o=>recSet('cfg',{...((S.rec||{}).cfg||{}),auto:{...autoCfg(),...o}});
function autoSalva(k){const A=autoLe(),D=autoDef(k);if(autoErro(k,A))return;autoSet({[k]:{d:A.d,cup:A.cup,...(A.as!=D[6]?{as:A.as}:{}),...(A.tx!=D[7]?{tx:A.tx}:{})}});closeSheet();toast('Mensagem salva. Nada é enviado ainda');render()}
document.addEventListener('change',e=>{if(e.target.dataset&&e.target.dataset.autolig){e.target.checked=false;toast('Ainda não dá para ligar: falta a conta de e-mail para promoções')}else if(e.target.id=='autoLim'){autoSet({lim:+e.target.value});toast('Limite salvo')}});
function clica(d){
 if(d.autov){autoSheet(d.autov);return true}
 if(d.autover){autoVer(d.autover);return true}
 if(d.autovolta){autoSheet(d.autovolta,S._auR);return true}
 if(d.autook){autoSalva(d.autook);return true}
 return false}
const st=document.createElement('style');st.textContent=`.aug{display:grid;grid-template-columns:minmax(0,1fr) 320px;gap:16px;align-items:start}.auav{margin:0 0 14px}.aul{padding:0;overflow:hidden}.aur{display:flex;align-items:center;gap:12px;padding-right:18px}.aur+.aur{border-top:1px solid var(--line)}.auo{flex:1;min-width:0;display:flex;align-items:center;gap:14px;border:0;background:none;text-align:left;font:inherit;color:inherit;padding:16px 0 16px 18px;cursor:pointer}.auo .t{flex:1;min-width:0}.auo b{display:block;font-size:15px}.auo small{display:block;color:var(--ink2);font-size:13px;margin-top:2px;line-height:1.4}.auo>.i{color:#8a8a8a}.aux{padding:16px 18px;margin-bottom:14px}.aux h3{font-size:14.5px;margin:0 0 6px}.aux p{font-size:13px;line-height:1.45;color:var(--ink2);margin:10px 0 0}.aux .clkv b{white-space:nowrap}.aux .f{margin:12px 0 0}
.aust{display:flex;gap:14px;align-items:flex-start;position:relative;padding-bottom:20px}.aust>i{font:700 13px Inter,sans-serif;width:26px;height:26px;border-radius:50%;background:#16161a;color:#fff;display:grid;place-items:center;flex:none}.aust:not(:last-child):before{content:"";position:absolute;left:12.5px;top:26px;bottom:0;width:1px;background:#d5d5da}.aust>div{flex:1;min-width:0;padding-top:3px}.aust b{font-size:14.5px}.aust p{margin:6px 0 0;font-size:13px;line-height:1.45;color:var(--ink2)}.aust .in{margin-top:8px;width:100%}.aust .f{margin:12px 0 0;gap:0}
.aum{background:#f3f3f1;border-radius:14px;overflow:hidden;text-align:center;box-shadow:0 0 0 1px var(--line)}.aumc{background:#fff;text-align:left;padding:14px 16px;border-bottom:1px solid var(--line)}.aumc b{display:block;font-size:15.5px;overflow-wrap:anywhere}.aumc small{color:var(--ink2)}.aumx{background:#fff;margin:14px;border-radius:14px;overflow:hidden}.auml{background:#000;padding:14px}.auml img{height:46px;display:block;margin:auto}.aumx p{font-size:15px;line-height:1.55;margin:18px 16px;overflow-wrap:anywhere}.aumf{width:150px;height:150px;object-fit:contain;display:block;margin:0 auto 6px}.aumn,.aump{display:block;margin:0 16px;line-height:1.35}.aump{color:#d90429;font-size:21px;margin:6px 0 16px}.aumb{display:block;background:#00a651;color:#fff;font-weight:700;padding:14px;border-radius:12px;margin:0 16px 18px}.aum>small{display:block;color:#66666c;line-height:1.6;padding:0 16px 16px}
@media(max-width:860px){.aug{grid-template-columns:1fr}}`;document.head.append(st);
Object.assign(AUTOM,{tela:autoTela,clica,quem:autoQuem});
if(document.querySelector('.crmtabs'))render(); // CRM já na tela quando este arquivo chegou
})();
