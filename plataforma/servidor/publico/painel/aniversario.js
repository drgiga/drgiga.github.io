/* ANIVERSARIANTES (desenho aprovado pelo Fernando em 30/12): quem faz nos próximos 7 dias, no mês e quem está sem a data; a data anotada na ficha,
   sem precisar do ano; e o parabéns com presente (cupom de um cliente só), que nasce DESLIGADO e só o dono liga, depois de escolher desconto e prazo.
   Nada é enviado sozinho. Fica fora da página para ela não passar do limite de peso; a página chama por NIV {tela, abas, dia, campo, botao, linhaCfg, clica}
   e empresta as funções em NIV.p. Data sem ano = 0000-MM-DD. */
(() => {
"use strict";
const NIV=window.__painel.NIV,{$,BARRA,CRM_ANIV,I,MESES,S,SITE,bkB,clAte,clMaisBt,clSheet,closeSheet,copPerg,copiaTxt,crmCli,crmDe,crmFoiTela,crmMsg,crmN1,crmPoe,crmTexto,crmWa,esc,fieldErr,fmtWa,nivEm,podeMsg,recHoje,recIso,render,sheet,toast,waCli}=NIV.p();
const API=(c,m='GET',b)=>fetch('/api/admin/aniversario/'+c,{method:m,credentials:'same-origin',headers:{'Content-Type':'application/json'},...(b?{body:JSON.stringify(b)}:{})}).then(async r=>{const j=await r.json().catch(()=>({}));if(!r.ok)throw new Error(j.erro||'Não deu certo. Tente de novo.');return j});
const DIA=864e5,DIAS=['Domingo','Segunda','Terça','Quarta','Quinta','Sexta','Sábado'],SEM_D=90; // "compraram há pouco" = últimos 90 dias
const st=document.createElement('style');st.textContent=`.anb{display:grid;grid-template-columns:repeat(3,1fr);gap:4px;background:#e9e9ec;border-radius:12px;padding:4px;margin:0 0 12px;max-width:620px}.anb button{border:0;background:none;text-align:center;min-height:40px;padding:4px;border-radius:9px;font:600 13px Inter,sans-serif;color:#5b5b62;cursor:pointer}.anb .on{background:#fff;color:#111;box-shadow:0 1px 3px #0002}
.anf{display:flex;width:100%;align-items:center;gap:12px;background:#fff;border:0;border-radius:16px;box-shadow:0 0 0 1px #e6e6ea inset;padding:13px 14px;margin:14px 0;text-align:left;font:inherit;color:inherit;cursor:pointer}.anf .t{flex:1}.anf b{display:block;font-size:14px}.anf small{color:#6b6b72;font-size:12.5px;line-height:1.35;display:block}
.anh{font-size:14px;font-weight:700;margin:14px 2px 8px}.ang>div:first-child .anh{margin-top:0}.anl{background:#fff;border-radius:16px;box-shadow:0 0 0 1px #e6e6ea inset;overflow:hidden}.anr{display:flex;align-items:center;gap:8px;padding:0 14px 0 0;border-top:1px solid #eee}.anr:first-child{border-top:0}
.anrb{flex:1;min-width:0;display:flex;align-items:center;gap:12px;padding:12px 0 12px 14px;border:0;background:none;text-align:left;font:inherit;color:inherit;cursor:pointer}.and{width:46px;height:46px;border-radius:12px;background:#f3f3f5;display:grid;place-items:center;text-align:center;font-weight:800;font-size:17px;line-height:1;flex:none}.and small{display:block;font-size:10.5px;font-weight:600;color:#6b6b72;margin-top:3px}.and.hj,.and.hj small{color:#0a7a3d}.and.hj{background:#e3f6ea}
.anrb .t{flex:1;min-width:0}.anrb .t b{display:block;font-size:14px;overflow-wrap:anywhere}.anrb .t small{color:#6b6b72;font-size:12.5px}.anw{border:0;border-radius:11px;background:#e3f6ea;color:#0a7a3d;font:600 13px Inter,sans-serif;min-height:44px;padding:0 13px;display:inline-flex;gap:6px;align-items:center;white-space:nowrap;cursor:pointer;flex:none}.anok{color:#0a7a3d;font-weight:600;font-size:12.5px;white-space:nowrap}.anno{color:#6b6b72;font-size:12.5px;text-align:right;max-width:96px;line-height:1.3}
.andt{display:grid;grid-template-columns:1fr 1.5fr auto;gap:8px;align-items:end;margin-top:4px}.andt .f{margin:0}.andt .btn{height:44px}.anmsg{background:#dcf8c6;border-radius:14px;padding:13px 14px;font-size:14px;line-height:1.45;overflow-wrap:anywhere}.an2{display:grid;grid-template-columns:1fr 1fr;gap:10px}
@media(min-width:861px){.ang{display:grid;grid-template-columns:1fr 1fr;gap:16px;align-items:start}.ang .anh{margin-top:0}}`;document.head.append(st);

/* ---------- quem é quando ---------- */
const falta=c=>{const h=recHoje();for(let i=0;i<7;i++)if(nivEm(c,h+i*DIA))return i;return -1};
const deu=c=>crmDe(c).some(r=>r.tipo=='msg'&&r.txt==CRM_ANIV&&Date.now()-Date.parse(r.em)<300*DIA);
const prox=()=>S.cl.map(c=>[c,falta(c)]).filter(x=>x[1]>=0).sort((a,b)=>a[1]-b[1]);
const mes=()=>S.cl.filter(c=>c.nasc&&+c.nasc.slice(5,7)==new Date().getMonth()+1);
const sem=()=>S.cl.filter(c=>!c.nasc&&c.dias!=null&&c.dias<=SEM_D);
const vezes=n=>`comprou ${n} ${n==1?'vez':'vezes'}`,ult=d=>d==0?'hoje':d==1?'ontem':`há ${d} dias`;
const cx=(iso,hj)=>`<span class="and ${hj?'hj':''}"><span>${iso.slice(8,10)}<small>${MESES[+iso.slice(5,7)-1].slice(0,3).toLowerCase()}</small></span></span>`;
const linha=(c,cxa,t,x)=>`<div class="anr"><button class="anrb" data-clv="${esc(c.id)}">${cxa}<span class="t"><b>${esc(c.nome)}</b><small>${t}</small></span></button>${x||''}</div>`;
const nao=c=>`<span class="anno">${c.optout?'Não quer mensagem':'Sem WhatsApp'}</span>`;
const dar=c=>deu(c)?`<span class="anok">Parabéns enviado</span>`:podeMsg(c)?`<button class="anw" data-nivpar="${esc(c.id)}">${I('zap','s')}Dar parabéns</button>`:nao(c);
const seg=()=>S.nivSeg||'';
const abas=()=>`<div class="anb" role="group" aria-label="Aniversariantes">${[['','7 dias',prox()],['mes','Este mês',mes()],['sem','Sem data',sem()]].map(([k,l,L])=>`<button data-nivseg="${k}" class="${seg()==k?'on':''}" aria-pressed="${seg()==k}">${l} · ${L.length.toLocaleString('pt-BR')}</button>`).join('')}</div>`;
const cab=s=>`<div class="clmh">${bkB('data-clmodo=""','Clientes')}<div><b>Aniversariantes</b><small>${s}</small></div></div>`;
/** Próximos 7 dias e Sem data. "Este mês" devolve '' e fica com a lista de sempre, que busca, seleciona e manda para vários. */
function tela(){if(seg()=='mes')return '';saber();
 if(seg()=='sem'){const L=sem().sort((a,b)=>a.dias-b.dias),lim=clAte(L);
  return cab(`${L.length.toLocaleString('pt-BR')} ${L.length==1?'comprou':'compraram'} nos últimos ${SEM_D} dias`)+abas()+(L.length?`<div class="anl">${L.slice(0,lim).map(c=>linha(c,'',`Comprou ${ult(c.dias)}`,`${crmWa(c)&&!BARRA?`<a class="btn t ic" href="${waCli(c.cel,perg(c))}" data-crmwa="${esc(c.id)}" target="_blank" rel="noopener" aria-label="Perguntar a data para ${esc(c.nome)}" title="Perguntar pelo WhatsApp">${I('zap','s')}</a>`:''}<button class="btn s" data-nivnota="${esc(c.id)}">${I('edit','s')}Anotar</button>`)).join('')}${clMaisBt(L,lim)}</div><p class="tiny">O botão do WhatsApp abre a conversa com a pergunta pronta. Respondeu? Toque em Anotar.</p>`:`<div class="anl"><div class="clvz"><p class="sub" style="margin:0">Todo mundo que comprou há pouco já está com a data.</p></div></div>`)}
 const P=prox(),H=P.filter(x=>!x[1]),C=P.filter(x=>x[1]),n=sem().length,vz=t=>`<div class="anl"><div class="clvz"><p class="sub" style="margin:0">${t}</p></div></div>`;
 return cab('Quem faz aniversário nesta semana')+abas()+`<div class="ang"><div><h3 class="anh">Hoje</h3>${H.length?`<div class="anl">${H.map(([c])=>linha(c,cx(recIso(recHoje()),1),c.ped?`${vezes(c.ped).replace('c','C')}, a última ${ult(c.dias)}`:'Ainda não comprou',dar(c))).join('')}</div>`:vz('Ninguém hoje.')}</div><div><h3 class="anh">Chegando</h3>${C.length?`<div class="anl">${C.map(([c,i])=>{const d=recHoje()+i*DIA;return linha(c,cx(recIso(d)),`${i==1?'Amanhã':DIAS[new Date(d).getUTCDay()]} · ${c.ped?vezes(c.ped):'ainda não comprou'}`,podeMsg(c)?'':nao(c))}).join('')}</div>`:vz('Ninguém nos próximos 6 dias.')}</div></div>`
  +(n?`<button class="anf" data-nivseg="sem"><span class="crmi wa" style="flex:none">${I('edit','s')}</span><span class="t"><b>${n.toLocaleString('pt-BR')} ${n==1?'cliente comprou há pouco e está':'clientes compraram há pouco e estão'} sem a data</b><small>Pergunte na conversa e anote em dois toques</small></span>${I('chev','s')}</button>`:'')}
const perg=c=>`Oi, ${crmN1(c)}! Aqui é da ${S.loja.nome}. Que dia é o seu aniversário? Quero deixar anotado aqui.`;

/* ---------- a data na ficha ---------- */
const op=(v,t,s)=>`<option value="${v}" ${v===s?'selected':''}>${t}</option>`;
function campo(c){const [,m,d]=(c.nasc||'--').split('-'),dd=n=>String(n).padStart(2,'0');
 return `<div class="clg" style="border-top:0"><h3>Aniversário</h3><div class="andt"><label class="f">Dia<select class="in" id="nivD">${op('','–',d||'')}${Array.from({length:31},(_,i)=>op(dd(i+1),i+1,d)).join('')}</select></label><label class="f">Mês<select class="in" id="nivM">${op('','–',m||'')}${MESES.map((x,i)=>op(dd(i+1),x,m)).join('')}</select></label><button class="btn p" data-nivsalva="${esc(c.id)}">Salvar</button></div><p class="tiny" style="margin:8px 0 12px">Não precisa do ano. Se a data vier do Olist ou do clube, ela já aparece preenchida.</p></div>`}
function salva(id){const c=crmCli(id);if(!c)return;const d=$('#nivD').value,m=$('#nivM').value,ficha=!!$('#layer .crmtb,#layer .cjn');
 if(!d!=!m)return fieldErr(d?'#nivM':'#nivD',d?'Escolha o mês':'Escolha o dia');
 if(d&&+d>new Date(Date.UTC(2024,+m,0)).getUTCDate())return fieldErr('#nivD',`${MESES[m-1]} não tem dia ${+d}`);
 if(!d&&!c.nasc)return fieldErr('#nivD','Escolha o dia');
 const novo=d?`${(c.nasc||'0000').slice(0,4)}-${m}-${d}`:'';
 if(novo!=c.nasc){c.nasc=novo;S.hist.unshift({o:`${c.nome}: aniversário ${novo?`anotado, ${d}/${m}`:'apagado'}`,q:'agora',por:NIV.p().EU});window.__painelReal?.conferirMudancas()}
 toast(novo?`Aniversário anotado: ${+d} de ${MESES[m-1].toLowerCase()}`:'Data apagada');render();if(ficha)clSheet(c.id,'dados');else closeSheet()}

/* ---------- o presente: nasce desligado ---------- */
let D=null,lendo=null,G=null; // D = {ativo,pct,dias,dono}; G = o parabéns aberto
const saber=()=>D?Promise.resolve(D):lendo||(lendo=(S.real?API('presente'):Promise.resolve({ativo:false,pct:null,dias:null,dono:true})).then(r=>{D=r;return r}).finally(()=>{lendo=null}));
const calar=p=>p.catch(()=>{});
const br=iso=>iso.slice(8,10)+'/'+iso.slice(5,7),ate=n=>recIso(recHoje()+n*DIA),dTx=n=>n+(n==1?' dia':' dias');
const PCT=[5,10,15,20,25,30],PRZ=[3,5,7,10,15,30];
const tem=()=>!!(D&&D.ativo&&D.pct&&D.dias);
const texto=c=>crmTexto(c,{g:'aniv'})+(G.on&&tem()?`\n\nSeu presente: ${G.pct}% de desconto com o cupom *${G.cup?G.cup.codigo:'•••••'}*, até ${br(G.cup?G.cup.validade:ate(G.dias))}. Vale para uma compra no site: ${S.lojaUrl||SITE}`:'');
function par(id){const c=crmCli(id);if(!c)return;G={id:c.id,on:false,pct:0,dias:0,cup:null,cop:false,cria:false};pinta();saber().then(()=>{if(!G||G.id!=c.id||!$('#nivPar'))return;if(tem()){G.on=true;G.pct=D.pct;G.dias=D.dias}pinta()},()=>{})}
function pinta(){const c=G&&crmCli(G.id);if(!c)return;const i=falta(c),q=i==0?'que faz aniversário hoje':i>0?`que faz aniversário ${i==1?'amanhã':DIAS[new Date(recHoje()+i*DIA).getUTCDay()].toLowerCase()}`:c.nasc?`que faz aniversário em ${br(c.nasc)}`:'',falC=G.on&&tem()&&!G.cup,t=texto(c);
 const pres=!D?'<p class="sub">Carregando o presente...</p>':tem()?`<div class="r ljsw" style="padding:0 0 12px!important"><div class="t"><b>Mandar um presente</b><small>Um cupom só para este cliente, usado uma vez</small></div><label class="sw"><input type="checkbox" data-nivon ${G.on?'checked':''} aria-label="Mandar um presente"><i></i></label></div>${G.on?G.cup?`<p class="tiny" style="margin:0 0 12px">${G.cup.repetido?'Este cliente já tinha o presente deste ano: é o mesmo cupom.':`Cupom ${esc(G.cup.codigo)} criado. Começa a valer no site em alguns minutos.`}</p>`:`<div class="an2"><label class="f">Desconto<select class="in" data-nivpct>${lst(PCT,D.pct).map(n=>op(n,n+'%',G.pct)).join('')}</select></label><label class="f">Vale por<select class="in" data-nivdias>${lst(PRZ,D.dias).map(n=>op(n,dTx(n),G.dias)).join('')}</select></label></div>`:''}`
  :`<div class="r ljsw" style="padding:0 0 12px!important"><div class="t"><b>Mandar um presente</b><small>${D.dono?'Desligado. Escolha o desconto e o prazo para ligar.':'Desligado pelo dono da loja.'}</small></div>${D.dono?'<button class="btn s" data-nivcfg>Escolher</button>':''}</div>`;
 sheet('Dar parabéns',`<div class="sbody" id="nivPar"><p class="sub" style="margin-top:0">Para <b>${esc(c.nome)}</b>${q?', '+q:''}.</p>${pres}<div class="anmsg">${fmtWa(t)}</div>${G.cop?copPerg(c,'data-nivfoi','data-nivnao'):''}</div>`,
  `<span style="flex:1"></span>${falC?`<button class="btn p" data-nivcria ${G.cria?'disabled':''}>${I('gift','s')}${G.cria?'Criando...':'Criar o cupom'}</button>`:G.cop?'':`<button class="btn ${BARRA?'p':'s'}" data-nivcop>${I('copy','s')}Copiar</button>${BARRA?'':`<a class="btn p" href="${waCli(c.cel,t)}" data-nivabre target="_blank" rel="noopener">${I('zap','s')}Abrir WhatsApp</a>`}`}`)}
const lst=(L,mx)=>[...L.filter(n=>n<mx),mx]; // quem atende pode dar menos do que o dono definiu, nunca mais
function cria(){const g=G,c=crmCli(g.id);if(g.cria)return;g.cria=true;pinta();
 API('cupom','POST',{cliente:String(c.id),nome:crmN1(c),telefone:c.cel,pct:g.pct,dias:g.dias}).then(r=>{g.cup=r;g.pct=r.pct;if(!r.repetido)crmPoe(c,'nota',`Presente de aniversário: ${r.pct}% com o cupom ${r.codigo}, até ${br(r.validade)}`)}).catch(e=>toast(e.message)).finally(()=>{g.cria=false;if(G===g&&$('#nivPar'))pinta()})}
const foi=()=>{const c=crmCli(G.id);crmMsg(c,CRM_ANIV);return c};

/* ---------- ajuste do presente (Ajustar o CRM) ---------- */
const resumo=()=>!D?'Um cupom por cliente, com desconto e prazo':tem()?`${D.pct}% de desconto, vale por ${dTx(D.dias)}`:'Desligado. Falta escolher o desconto e o prazo';
const linhaCfg=()=>{calar(saber());return `<button class="am-i" data-nivcfg><span class="ai">${I('gift','s')}</span><span>Presente de aniversário<small>${resumo()}</small></span>${I('chev','s')}</button>`};
function cfg(){saber().then(()=>{const so=!D.dono,s=so?'disabled':'',com=(L,v)=>v&&!L.includes(v)?[...L,v].sort((a,b)=>a-b):L;
 sheet('Presente de aniversário',`<div class="sbody"><div class="r ljsw" style="padding:0 0 12px!important"><div class="t"><b>Oferecer presente no parabéns</b><small>Você ainda decide em cada cliente, na hora de mandar</small></div><label class="sw"><input type="checkbox" id="nivA" ${D.ativo?'checked':''} ${s} aria-label="Oferecer presente no parabéns"><i></i></label></div>
 <div class="an2"><label class="f">Desconto<select class="in" id="nivP" ${s}>${op('','Escolha',D.pct||'')}${com(PCT,D.pct).map(n=>op(n,n+'%',D.pct)).join('')}</select></label><label class="f">Vale por<select class="in" id="nivV" ${s}>${op('','Escolha',D.dias||'')}${com(PRZ,D.dias).map(n=>op(n,dTx(n),D.dias)).join('')}</select></label></div>
 <p class="tiny" style="margin:0">Um cupom por cliente a cada ano, usado uma vez no site. Soma com o desconto do Pix e não soma com o "leve mais, pague menos": vale o maior. Desligar não cancela os cupons já mandados.${so?' Só o dono da loja muda.':''}</p></div>`,`<span style="flex:1"></span>${so?'<button class="btn p" data-close>Fechar</button>':'<button class="btn p" data-nivcfgok>Salvar</button>'}`)},e=>toast(e.message))}
function cfgOk(t){const a=$('#nivA').checked,p=+$('#nivP').value,v=+$('#nivV').value;if(a&&!p)return fieldErr('#nivP','Escolha o desconto');if(a&&!v)return fieldErr('#nivV','Escolha por quantos dias vale');
 const b={ativo:a,pct:p||null,dias:v||null};t.disabled=true;(S.real?API('presente','PUT',b):Promise.resolve({...b,dono:true})).then(r=>{D=r;toast(tem()?'Presente ligado':'Presente desligado');if(G&&G.volta){par(G.id)}else{closeSheet();render()}},e=>{t.disabled=false;toast(e.message)})}

function clica(d,t){
 if(d.nivseg!==undefined){S.nivSeg=d.nivseg;S.clMais=0;S.clQ='';S.clF={};S.clFx=false;S.clSel=null;render();return true}
 if(d.nivnota){const c=crmCli(d.nivnota);if(c)sheet(c.nome,`<div class="sbody">${campo(c)}</div>`);return true}
 if(d.nivsalva){salva(d.nivsalva);return true}
 if(d.nivpar){par(d.nivpar);return true}
 if(d.nivcfg!==undefined){if(G)G.volta=!!$('#nivPar');cfg();return true}
 if(d.nivcfgok!==undefined){cfgOk(t);return true}
 if(d.nivcria!==undefined){cria();return true}
 if(d.nivcop!==undefined){copiaTxt(texto(crmCli(G.id))).then(()=>{G.cop=true;pinta()},()=>toast('Não deu para copiar'));return true}
 if(d.nivnao!==undefined){G.cop=false;pinta();return true}
 if(d.nivfoi!==undefined){crmFoiTela(foi());closeSheet();toast('Parabéns no histórico');return true}
 if(d.nivabre!==undefined){const c=foi();setTimeout(()=>{closeSheet();crmFoiTela(c)},300);return 'abre'}
 return false}
document.addEventListener('change',e=>{const d=e.target.dataset;if(!d||!G)return;if(d.nivon!==undefined)G.on=e.target.checked;else if(d.nivpct!==undefined)G.pct=+e.target.value;else if(d.nivdias!==undefined)G.dias=+e.target.value;else return;pinta()});
/** No CRM, ao lado da mensagem pronta de aniversário: só aparece com o presente ligado. */
const botao=c=>{if(!D)calar(saber().then(()=>{if(tem()&&!$('#layer .sheet'))render()}));return tem()?`<button class="btn s" data-nivpar="${esc(c.id)}">${I('gift','s')}Com presente</button>`:''};
Object.assign(NIV,{tela,abas,campo,botao,linhaCfg,clica,n:()=>prox().length,dia:c=>cx(c.nasc,nivEm(c,recHoje()))});
if(S.cl)render();
})();
