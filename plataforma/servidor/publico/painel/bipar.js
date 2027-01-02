/* Separar bipando (desenho aprovado pelo Fernando em 02/01/2027): etapas do pedido em ícones, conferência pelo código de barras, pelo SKU ou à mão,
   etiqueta do cliente só depois que tudo bate, cartão do cliente e etiquetas de SKU para produto sem código.
   A página chama por BIP {etapas, itens, cliente, papel, topo, prox, falta, avisa, trava} e empresta as funções em BIP.p. Sem este arquivo fica a ficha antiga.
   Guarda em S.pedBip[nº] = { c: { posição: {b, s, m} }, por, em, imp }: unidades bipadas, pelo SKU e à mão. S.pedConf segue com os produtos completos. */
(() => {
"use strict";
const P=window.__painel,BIP=P.BIP,V=P.V,{$,FLOW,I,S,acharTodos,bipe,camAchou,clMesmoFone,clSheet,clTodos,closeSheet,codN,esc,fotoK,isAuto,isRet,itNome,pConf,pDin,pFalta,pedSheet,podeIr,scanSheet,sheet,stOf,toast,vP,waCli}=BIP.p();
const ped=n=>S.pedidos.find(p=>p.n==n),grava=()=>window.__painelReal?.conferirMudancas?.(),ligado=()=>S.bipCfg?.on!==false;
const svg=d=>`<svg class="i" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${d}</svg>`;
const IC={pago:'<path d="M12 3v18M16.500 7.500C15.500 6 14 5.500 12 5.500c-2.500 0-4.500 1-4.500 3.200 0 4.600 9.500 2 9.500 6.600 0 2.200-2 3.200-4.800 3.200-2.400 0-4.200-.8-5.200-2.500"/>',sep:'<path d="M3 7l9-4 9 4v10l-9 4-9-4z"/><path d="M3 7l9 4 9-4M12 11v10"/>',ok1:'<path d="M3 7l9-4 9 4v10l-9 4-9-4z"/><path d="M8 12l3 3 5-6"/>',rua:'<path d="M1 5h13v11H1zM14 9h4l3 3v4h-7"/><circle cx="5.500" cy="18" r="2"/><circle cx="17.500" cy="18" r="2"/>',fim:'<path d="M5 12l5 5L20 7"/>',cad:'<rect x="5" y="11" width="14" height="9" rx="2"/><path d="M8 11V8a4 4 0 0 1 8 0v3"/>',bar:'<path d="M4 6v12M7 6v12M11 6v12M14 6v12M17 6v12M20 6v12"/>'};
document.head.insertAdjacentHTML('beforeend',`<style>.bp-e{padding:14px 4px 4px}.bp-e>div{display:grid}.bp-e>div button{position:relative;border:0;background:none;padding:0;display:flex;flex-direction:column;align-items:center;gap:6px;font:600 12px/1.2 Inter,sans-serif;color:#66666e;white-space:nowrap}.bp-e i{width:44px;height:44px;box-sizing:border-box;border-radius:50%;display:grid;place-items:center;background:#fff;border:2px solid #d4d4d9;z-index:1}.bp-e i .i{width:20px;height:20px}
.bp-e>div button+button:before{content:"";position:absolute;height:3px;background:#d4d4d9;left:-50%;right:50%;top:21px}.bp-e button:not(:disabled){cursor:pointer}.bp-e .f i{background:#e8f7ee;border-color:#16a34a;color:#15803d}.bp-e .a i{background:#16a34a;border-color:#16a34a;color:#fff}.bp-e .f,.bp-e .a{color:var(--ink)}.bp-e .a{font-weight:800}.bp-e .f:before,.bp-e .a:before{background:#16a34a!important}.bp-e .p{color:#1d4ed8}.bp-e .p i{border-color:#2563eb}.bp-e .w{color:#8a4b00}.bp-e .w i{background:#fff4d6;border-color:#d97706}
.bp-e .vt-b{margin:2px 0 0 10px;padding:10px 4px}.bp-e.so{padding-bottom:12px}@media(max-width:350px){.bp-e>div button{font-size:9.5px;letter-spacing:-.2px}.bp-e i{width:38px;height:38px}.bp-e>div button+button:before{top:18px}}
.bp-f{width:44px;height:44px;object-fit:contain;border-radius:9px;background:#fff;box-shadow:0 0 0 1px var(--line2) inset;flex:none}.bp-q{display:inline-flex;align-items:center;gap:4px;flex:none;padding:5px 10px;border-radius:99px;background:#ececef;color:#55555d;font:700 13px Inter,sans-serif;white-space:nowrap}.bp-q.v{background:#dff4e7;color:#15803d}.bp-q .i{width:14px;height:14px;stroke-width:3}button.nv-ln{cursor:pointer}.bp-c{cursor:pointer}.bp-c small.g{color:#15803d;font-weight:600}
.st-m .bp-t{background:#ececef;color:#66666e;cursor:pointer}.st-m .bp-l{box-shadow:0 0 0 1.5px #16a34a inset;color:#15803d}
.bp-av{display:flex;gap:11px;align-items:center;border-radius:14px;padding:12px 14px;margin:0 0 10px;font:500 13.5px/1.4 Inter,sans-serif;color:#16161a}.bp-av b{display:block;font-size:16px;font-weight:700}.bp-av.ok{background:#cdf3da}.bp-av.ok>.i{width:26px;height:26px;color:#15803d;stroke-width:3;flex:none}.bp-av.er{background:#ffe9b0;display:block}.bp-cp{display:flex;align-items:center;justify-content:center;gap:8px;margin:9px 0}.bp-cp div{flex:1;min-width:0;background:#fff;border-radius:12px;padding:8px;text-align:center;overflow-wrap:anywhere}.bp-cp div:last-child{outline:3px solid #16a34a}.bp-cp small{display:block;color:#55555d}.bp-cp b{font-size:14.5px}.bp-cp img{width:58px;height:58px;object-fit:contain;display:block;margin:0 auto 4px}.bp-cp .i{width:20px;height:20px;flex:none}
.bp-at{background:#eff5ff;margin:0 -14px;padding-left:14px!important;padding-right:14px!important;width:auto!important}.camlist:has(.bp-l2){padding-bottom:4px}.bp-sku{letter-spacing:1px;font-size:18px!important;height:52px;text-transform:uppercase}
.bp-et{display:flex;flex-wrap:wrap;gap:2mm;justify-content:center}.bp-et>div{width:47mm;box-sizing:border-box;padding:2mm 1mm;text-align:center;font:11px/1.25 Arial,sans-serif;color:#000;background:#fff;break-inside:avoid;overflow:hidden}.bp-et b,.bp-et span{display:block;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}.bp-et svg{display:block;margin:1mm auto;height:11mm;width:auto;max-width:100%}.prt .bp-et>div{outline:1px dashed #b9b9c0}#printOut .bp-et>div{outline:0}
.bp-ql{display:flex;align-items:center;gap:10px;padding:10px 0;border-top:1px solid var(--line2)}.bp-ql>div{flex:1;min-width:0;font-weight:600;font-size:14px;overflow-wrap:anywhere}.bp-ql small{display:block;font-weight:400;color:var(--ink2)}.bp-ql input{width:68px;text-align:center}</style>`);

// ---------- o que já foi conferido ----------
const B=n=>{const o=(S.pedBip||{})[n];return o&&o.c?o:{c:{}}};
const soma=o=>(o?.b||0)+(o?.s||0)+(o?.m||0);
// produto completo sem contagem é o que foi marcado antes de existir a bipagem
const tem=(p,i)=>pConf(p).includes(i)?p.itens[i][1]:Math.min(p.itens[i][1],soma(B(p.n).c[i]));
const total=p=>p.itens.reduce((a,x)=>a+x[1],0),feitos=p=>p.itens.reduce((a,x,i)=>a+tem(p,i),0),pronto=p=>p.itens.length>0&&feitos(p)>=total(p);
const usa=p=>!!p?.real&&!p.ol&&ligado();
/** Produto do catálogo de cada linha do pedido: [produto, posição da variação]. null = saiu do catálogo ou mudou de nome: só à mão. */
function prodDe(p,i){const r=p.itens[i][3],x=r&&S.produtos.find(y=>y.id==r.id);if(!x)return null;if(!x.v)return r.vr?null:[x,-1];const k=x.v.findIndex(v=>v[0]==r.vr);return k<0?null:[x,k]}
const eanDe=([p,k])=>String((p.v?(p.ean||[])[k]:p.ean)||'').trim(),skuDe=([p,k])=>String((p.v?(p.vsku||[])[k]:p.sku)||'').trim();
const foto=f=>{const[p,k]=f||[];const u=p&&k>=0&&p.fs?.[p.v[k][0]];return `<img class="bp-f" src="${esc(u&&S.fotoUrl?.(u)||fotoK(p?.k))}" alt="" loading="lazy">`};
const nomeIt=(p,i)=>p.itens[i][0],igual=(a,b)=>a[0]===b[0]&&Math.max(0,a[1])===Math.max(0,b[1]);
/** Soma unidades conferidas de uma linha. como: b bipado, s pelo SKU, m à mão. */
function conta(p,i,como,q=1){const A=S.pedBip=S.pedBip||{},o=A[p.n]=JSON.parse(JSON.stringify(B(p.n))),c=o.c[i]=o.c[i]||{};q=Math.min(q,p.itens[i][1]-soma(c));if(q<=0)return;c[como]=(c[como]||0)+q;o.por=(S.eu?.nome||'').trim().split(/\s+/)[0];o.em=new Date().toISOString();
 if(soma(c)>=p.itens[i][1]){const C=S.pedConf=S.pedConf||{};C[p.n]=[...new Set([...(C[p.n]||[]),i])].sort((a,b)=>a-b)}
 grava();if(pronto(p))anota(p)}
function tira(p,i){const A=S.pedBip=S.pedBip||{},C=S.pedConf=S.pedConf||{},o=JSON.parse(JSON.stringify(B(p.n)));delete o.c[i];delete o.imp;if(Object.keys(o.c).length)A[p.n]=o;else delete A[p.n];C[p.n]=(C[p.n]||[]).filter(x=>x!=i);if(!C[p.n].length)delete C[p.n];grava()}
function zera(p){delete (S.pedBip||{})[p.n];delete (S.pedConf||{})[p.n];grava()}
function resumo(p){const r={bip:0,sku:0,mao:0,nomes:[]};p.itens.forEach((x,i)=>{const c=B(p.n).c[i]||{},m=Math.max(0,tem(p,i)-(c.b||0)-(c.s||0));r.bip+=c.b||0;r.sku+=c.s||0;if(m){r.mao+=m;r.nomes.push(`${m}x ${nomeIt(p,i)}`)}});return r}
function anota(p){const r=resumo(p);fetch(`/api/admin/pedidos/${p.id}/conferido`,{method:'POST',credentials:'same-origin',headers:{'Content-Type':'application/json'},body:JSON.stringify({bip:r.bip,sku:r.sku,mao:r.nomes})}).catch(()=>{})}

// ---------- etapas ----------
const voltaAntiga=S.vtBt;
S.vtBt=p=>BIP.etapas&&p.real?'':voltaAntiga?.(p)||'';
BIP.etapas=p=>{const s=stOf(p),ret=isRet(p),F=FLOW(p),seg=F[2],fim=F[F.length-1],cheio=s==1&&pronto(p),trava=p.sitS=='aguardando_pagamento',vai=e=>!trava&&!isAuto(p,e)&&podeIr(p,e);
 const pg=p.pg=='pago'||p.pg!='estornado'&&!pFalta(p)?['Pago']:p.pg=='estornado'?['Devolvido','w']:pDin(p)?[ret?'Na retirada':'Na entrega','w']:['A pagar',s==0?'p':'w'];
 const L=[[pg[0],'pago',pFalta(p)&&!trava&&p.pg!='estornado'?`data-rcb="${p.n}"`:''],['Separando','sep',vai(1)?`data-setst="${p.n}|1"`:'']];
 if(!ret)L.push(['Separado','ok1',s==1&&!cheio&&usa(p)?`data-bipa="${p.n}"`:'']);
 L.push(ret?['Pronto','ok1',vai(6)?`data-setst="${p.n}|6"`:'']:[seg==7?s==8?'Em trânsito':'Postado':'Na rua','rua',vai(seg)?`data-setst="${p.n}|${seg}"`:''],[ret?'Retirado':'Entregue','fim',vai(fim)?`data-setst="${p.n}|${fim}"`:'']);
 const pos=s==0?0:s==1?(cheio&&!ret?2:1):[3,4].includes(s)?L.length-1:L.length-2,cls=i=>i==0?pg[1]||(pos?'f':'a'):i<pos?'f':i==pos?'a':i==pos+1&&pg[1]!='p'?'p':'';
 const vb=!p.real?'':cheio&&usa(p)?`<button class="vt-b" data-bpz="${p.n}">${I('undo','s')}Voltar etapa</button>`:(voltaAntiga?.(p)||'').replace(/Voltar para [^<]*/,'Voltar etapa');
 return`<div class="nv-bx bp-e ${vb?'':'so'}"><div role="group" aria-label="Etapas do pedido" style="grid-template-columns:repeat(${L.length},1fr)">${L.map(([n,g,at],i)=>`<button class="${cls(i)}" ${at||'disabled'}${i==pos?' aria-current="step"':''}><i>${svg(IC[g])}</i>${n}</button>`).join('')}</div>${vb}</div>`};

// ---------- a ficha ----------
BIP.topo=(p,paga)=>{if(!usa(p))return null;const t=total(p),f=feitos(p),o=B(p.n),q=p.sitPor?'Separando com '+p.sitPor:'Separando';
 if(f<t)return['az',q,`${f} de ${t} ${t==1?'conferido':'conferidos'}`,`Bipe cada produto antes de fechar a sacola. ${paga}`];
 const r=resumo(p),h=o.em?new Date(o.em).toLocaleTimeString('pt-BR',{hour:'2-digit',minute:'2-digit'}):'';
 return['ok',isRet(p)?'Produtos conferidos':'Separado',`${t} de ${t} ${t==1?'conferido':'conferidos'}`,`${[r.bip&&`${r.bip} ${r.bip==1?'bipado':'bipados'}`,r.sku&&`${r.sku} pelo SKU`,r.mao&&`${r.mao} à mão`].filter(Boolean).join(', ')}${o.por?`, por ${o.por}`:''}${h?`, às ${h}`:''}. ${paga}`]};
const selo=(p,i)=>{const q=p.itens[i][1],f=tem(p,i);return`<span class="bp-q ${f>=q?'v':''}">${f>=q?I('check','s'):''}${f} de ${q}</span>`};
const semCod=f=>!f||!eanDe(f);
const comoFoi=(p,i)=>{const c=B(p.n).c[i];return !c?'':c.m?'à mão':c.s&&!c.b?'pelo SKU':''};
const trocas=p=>(p.trocas||[]).map(t=>`<p class="sub" style="margin:8px 0 0">${esc(t.nota)}${t.por?` (${esc(t.por.split(' ')[0])})`:''}.</p>`).join('')+(p.trocaOl?`<div class="bp-av er" style="margin:12px 0 0"><b>Troque também no Olist</b>${p.trocaOl.map(t=>`<div>${esc(t.replace(/^Falta trocar no Olist(, )?(: )?/,'').replace(/^./,c=>c.toUpperCase()))}</div>`).join('')}<button class="btn s" style="margin-top:10px" data-bptol="${p.n}">Já troquei no Olist</button></div>`:'');
BIP.itens=p=>{if(!usa(p))return'';const conf=stOf(p)==1,brl=c=>(c/100).toLocaleString('pt-BR',{style:'currency',currency:'BRL'});
 return p.itens.map(([nm,q,v],i)=>{const f=prodDe(p,i),x=`${foto(f)}<div>${q}x ${esc(nm)}<small>${q>1?brl(v)+' cada':''}${conf?[q>1?'':null,comoFoi(p,i)||(semCod(f)&&tem(p,i)<q?'sem código de barras':'')].filter(Boolean).map(t=>(q>1?' · ':'')+t).join(''):''}</small></div>`;
  return conf?`<button class="nv-ln" data-bpi="${p.n}|${i}" aria-label="Conferir ${esc(nm)}">${x}<span style="display:flex;flex-direction:column;align-items:flex-end;gap:5px">${selo(p,i)}<small style="font-variant-numeric:tabular-nums">${brl(q*v)}</small></span></button>`:`<div class="nv-ln">${x}<b>${brl(q*v)}</b></div>`}).join('')+trocas(p)};
BIP.papel=p=>{if(!usa(p)||p.st>1)return'';const l=`<button data-bplista="${p.n}">${I('print')}Lista</button>`;
 return l+(stOf(p)==1&&pronto(p)?`<button class="bp-l" data-pimp="${p.n}">${I('print')}Etiqueta</button>`:`<button class="bp-t" data-bptrava="${p.n}" aria-label="Etiqueta travada até conferir os produtos">${svg(IC.cad)}Etiqueta</button>`)};
BIP.prox=(p,ficha)=>{if(!usa(p)||stOf(p)!=1)return null;if(!pronto(p))return[ficha===undefined?'Bipar':'Bipar produtos',`data-bipa="${p.n}"`,ficha===undefined?'s':'p'];return ficha&&!B(p.n).imp?['Imprimir etiqueta',`data-pimp="${p.n}"`,'p']:null};
// sair da loja ou ficar pronto para retirar só depois de conferido
BIP.falta=(p,st)=>usa(p)&&[2,6,7].includes(+st)&&stOf(p)<2&&!pronto(p);
BIP.avisa=p=>{const n=total(p)-feitos(p),s=stOf(p)==0;sheet('Falta conferir',`<div class="sbody"><p style="margin:0 0 8px">${s?`O pedido <b>#${p.n}</b> ainda não foi separado.`:`${n==1?'Falta conferir <b>1 produto</b>':`Faltam conferir <b>${n} produtos</b>`} do pedido <b>#${p.n}</b> de ${esc(p.cli)}.`}</p><p class="sub" style="margin:0">A etiqueta do cliente e a próxima etapa liberam quando todos os produtos baterem com o pedido.</p></div>`,`<button class="btn s" data-ped="${p.n}">Voltar</button><span style="flex:1"></span>${s?`<button class="btn p" data-setst="${p.n}|1">Separar</button>`:`<button class="btn p" data-bipa="${p.n}">Bipar produtos</button>`}`)};
// papel do cliente de pedido ainda não conferido: no lugar sai a lista de separação
BIP.trava=p=>!usa(p)||p.st>1||stOf(p)==1&&pronto(p)?'':`<div class="prt-p pg tk"><p><b>SEPARAR · Pedido #${p.n}</b></p><p>${esc(p.cli)}</p><table>${p.itens.map(([n,q])=>`<tr><td>☐</td><td>${esc(n)}</td><td class="num">${q}×</td></tr>`).join('')}</table>${p.obs?`<p><b>Observação:</b> ${esc(p.obs)}</p>`:''}<p>A etiqueta do cliente libera depois de conferir os produtos.</p></div>`;

// ---------- cartão do cliente ----------
const acha=p=>{const d=String(p.tel||'').replace(/\D/g,'');return d.length<8?null:clTodos().find(c=>clMesmoFone(c.cel,p.tel)||c.fone&&clMesmoFone(c.fone,p.tel))};
BIP.cliente=p=>{if(!p.real)return'';const c=acha(p),n=c?.ped||0;return`<button class="nv-bx bp-c" style="display:block;width:100%;border:0;text-align:left" data-bpcli="${p.n}"><span class="nv-ln"><span style="flex:1;min-width:0"><b>${esc(p.cli)}</b>${c?.email?`<small style="overflow-wrap:anywhere">${esc(c.email)}</small>`:''}<small class="${n?'g':''}">${n>1?`${n} compras`:n==1?'1ª compra':'Ver os dados do cliente'}</small></span>${I('chev','s')}</span></button>`};
let deOnde=0; // pedido de onde a ficha do cliente foi aberta: o quadradinho de voltar leva para ele
const poeVolta=()=>{const h=$('#layer .sh');if(!deOnde||!$('#layer .crmtb,#layer .cjn')){deOnde=0;return}if(h&&!h.querySelector('[data-ped]')){h.querySelector('.shbk,.cjb')?.remove();h.insertAdjacentHTML('afterbegin',`<button class="btn t ic shbk" data-ped="${deOnde}" aria-label="Voltar ao pedido">${I('back')}</button>`)}};

// ---------- bipar ----------
let atual=0;
const lista=(n,ult)=>{const p=ped(n);return`<div class="nv-bx bp-l2">${p.itens.map(([nm],i)=>{const f=prodDe(p,i);return`<button class="nv-ln ${ult===i?'bp-at':''}" data-bpi="${n}|${i}">${foto(f)}<div>${esc(nm)}${semCod(f)&&tem(p,i)<p.itens[i][1]?'<small>Sem código: toque para conferir pelo SKU</small>':''}</div>${selo(p,i)}</button>`}).join('')}</div>`};
const mostra=(h,ult)=>{const l=$('#camList');if(l)l.innerHTML=h+lista(atual,ult);const m=$('#bpN'),p=ped(atual);if(m&&p)m.textContent=`${feitos(p)} de ${total(p)} conferidos`};
const aviso=(t,x)=>`<div class="bp-av er" role="alert"><b>${t}</b>${x}</div>`,treme=()=>{try{navigator.vibrate?.([40,60,40])}catch{}},zumbe=()=>{try{navigator.vibrate?.(60)}catch{}};
/** Uma unidade na mão, já sabendo qual é. true = bateu com o pedido. */
function bateu(f,como){const p=ped(atual);if(!p)return false;const M=p.itens.map((x,i)=>i).filter(i=>{const g=prodDe(p,i);return g&&igual(g,f)}),i=M.find(i=>tem(p,i)<p.itens[i][1]);
 if(i!==undefined){conta(p,i,como);zumbe();
  if(pronto(p)){pedSheet(p.n);toast('Tudo conferido. A etiqueta está liberada.');return true}
  const q=p.itens[i][1],t=tem(p,i);mostra(`<div class="bp-av ok" role="status">${I('check','s')}<div><b>Certo! ${esc(itNome(f))}</b>${t} de ${q}.${t<q?` Falta${q-t==1?'':'m'} bipar mais ${q-t}.`:''}</div></div>`,i);return true}
 treme();
 if(M.length){mostra(aviso('Este já está completo',`<div>O pedido tem só ${p.itens[M[0]][1]} de ${esc(itNome(f))}. Não coloque este na sacola.</div>`),M[0]);return false}
 const outro=p.itens.findIndex((x,i)=>tem(p,i)<x[1]&&prodDe(p,i)?.[0]===f[0]);
 if(outro>=0){const g=prodDe(p,outro),t=/cor/i.test(vP(f[0]))?'Cor errada':/sabor/i.test(vP(f[0]))?'Sabor errado':/tamanho/i.test(vP(f[0]))?'Tamanho errado':'Opção errada',lado=(x,y)=>`<div>${foto(x).replace('bp-f','')}<small>${y}</small><b>${esc(x[0].v[Math.max(0,x[1])][0])}</b></div>`;
  mostra(aviso(t,`<div class="bp-cp">${lado(f,'Você pegou')}${I('chev','s')}${lado(g,'O pedido é')}</div>Não contou. Troque o produto e bipe de novo.`),outro);return false}
 mostra(aviso('Este produto não é deste pedido',`<div style="display:flex;gap:10px;align-items:center;margin-top:8px">${foto(f)}<div>${esc(itNome(f))}<br>Não contou.</div></div>`));return false}
function leu(c){const p=ped(atual);if(!p)return false;let L=acharTodos(c);if(!L.length){camAchou(c,[]);treme();const l=$('#camList'),h=l?.innerHTML;if(l)mostra(`<div class="bp-av er" role="alert">${h}</div>`);return false}
 const como=L.every(f=>codN(eanDe(f))===codN(c))?'b':'s';
 L=L.flatMap(([x,k])=>x.v&&k<0?x.v.map((v,i)=>[x,i]):[[x,k]]); // SKU do produto inteiro não diz o sabor: pergunta
 if(L.length===1)return bateu(L[0],como);
 const no=L.filter(f=>p.itens.some((x,i)=>{const g=prodDe(p,i);return g&&igual(g,f)}));
 if(!no.length)return bateu(L[0],como);
 // código repetido: nunca adivinha
 treme();mostra(`<div class="bp-av er" role="alert"><b>Este código é de ${L.length} produtos. Qual está na sua mão?</b><div class="am" style="margin-top:8px">${L.map(([x,k])=>`<button class="am-i" data-bpq="${esc(x.sku)}|${k}|${como}"><span>${esc(itNome([x,k]))}</span>${I('chev','s')}</button>`).join('')}</div></div>`);return false}
// outra janela por cima não desliga a câmera sozinha: sem isto ela ficava acesa no celular
let vigia=0;const larga=()=>{clearInterval(vigia);S._stream?.getTracks().forEach(t=>t.stop());S._stream=null};
function abre(n){const p=ped(n);if(!p||stOf(p)!=1)return;if(pronto(p))return pedSheet(+n);atual=+n;larga();scanSheet('venda',leu);vigia=setInterval(()=>$('#camV')||larga(),400);const d=$('#layer [role=dialog]');if(!d)return;d.setAttribute('aria-label','Bipar produtos');
 $('#layer .sh').innerHTML=`<button class="btn t ic shbk" data-ped="${n}" aria-label="Voltar">${I('back')}</button><h2 style="flex:1">Pedido #${n}</h2><span class="bp-q" id="bpN"></span>`;
 const e=$('#camIn');if(e){e.inputMode='text';e.autocapitalize='characters';e.placeholder='Ou digite o código ou o SKU e aperte Enter'}
 const b=$('#layer .sfoot .btn.p');if(b){delete b.dataset.close;b.dataset.ped=n;b.textContent='Ver o pedido'}mostra('')}

// ---------- conferir um produto sem bipar ----------
function item(n,i,erro=''){const p=ped(n);if(!p||stOf(p)!=1)return;const[nm,q]=p.itens[i],f=prodDe(p,i),t=tem(p,i),sk=f&&skuDe(f),falta=q-t;atual=+n;
 sheet(falta?'Conferir produto':'Produto conferido',`<div class="sbody"><div class="nv-bx"><div class="nv-ln">${foto(f)}<div>${q}x ${esc(nm)}</div>${selo(p,i)}</div></div>
 ${falta?`${sk?`<label class="f" style="margin-top:16px">SKU que está no produto<input class="in bp-sku" id="bpS" autocomplete="off" autocapitalize="characters" spellcheck="false" data-bpse="${n}|${i}"></label><p class="tiny" id="bpE" role="alert" style="color:var(--ert);margin:-4px 0 6px">${erro}</p><p class="sub" style="margin:0 0 14px">A tela não mostra o SKU certo. Assim a conferência vale de verdade.${q>1?' Digite uma vez para cada unidade.':''}</p>`:`<p class="sub" style="margin:14px 0">${f?'Este produto está sem SKU no cadastro.':'Este produto não está mais no catálogo.'} Confira à mão.</p>`}<button class="btn lk" data-bpm="${n}|${i}">Não tem SKU no produto? Conferir à mão</button>${f&&f[1]>=0?`<p style="margin:12px 0 0"><button class="btn s" style="width:100%" data-bptr="${n}|${i}">Acabou? ${tit(f)}</button></p>`:''}`:`<p class="sub" style="margin:14px 0 0">${({'à mão':'Conferido à mão.','pelo SKU':'Conferido pelo SKU.'})[comoFoi(p,i)]||'Bateu com o pedido.'}</p>`}${t?`<p style="margin:12px 0 0"><button class="btn lk" data-bpx="${n}|${i}">Conferir este produto de novo</button></p>`:''}</div>`,
 `<button class="btn s" data-ped="${n}">Voltar</button>${falta?`<span style="flex:1"></span><button class="btn s" data-bipa="${n}">${svg(IC.bar)}Câmera</button>${sk?`<button class="btn p" data-bps="${n}|${i}">Conferir</button>`:''}`:''}`);if(falta&&sk)setTimeout(()=>$('#bpS')?.focus(),60)}
function pelaSku(n,i){const p=ped(n),f=p&&prodDe(p,i),v=$('#bpS')?.value.trim()||'',er=t=>{const e=$('#bpE');if(e)e.textContent=t;treme();bipe(false)};if(!f)return;if(!v)return er('Digite o SKU que está na etiqueta do produto.');
 const ean=eanDe(f)&&codN(v)===codN(eanDe(f)),rep=ean&&acharTodos(v).length>1;if(rep)return er('Este código é de mais de um produto. Use o SKU.');
 if(!ean&&codN(v)!==codN(skuDe(f)))return er('Este SKU não é deste produto. Confira se pegou o certo.');
 conta(p,i,ean?'b':'s');zumbe();bipe(true);if(pronto(p)){pedSheet(+n);return toast('Tudo conferido. A etiqueta está liberada.')}if(tem(p,i)<p.itens[i][1])return item(n,i);pedSheet(+n);toast('Produto conferido.')}
function aMao(n,i){const p=ped(n),q=p.itens[i][1]-tem(p,i);sheet('Conferir à mão?',`<div class="sbody"><div class="nv-bx"><div class="nv-ln">${foto(prodDe(p,i))}<div>${q}x ${esc(nomeIt(p,i))}</div></div></div><p style="margin:14px 0 6px">Você está com ${q==1?'este produto':`as ${q} unidades`} na mão e ${q==1?'é igual ao':'são iguais ao'} do pedido?</p><p class="sub" style="margin:0">Fica anotado no histórico do pedido que foi conferido à mão, e por quem.</p></div>`,`<button class="btn s" data-bpi="${n}|${i}">Voltar</button><span style="flex:1"></span><button class="btn p" data-bpmok="${n}|${i}">Conferi, é o certo</button>`)}
function zerar(n){const p=ped(n);sheet('Voltar para Separando?',`<div class="sbody"><p style="margin:0 0 8px">A conferência do pedido <b>#${n}</b> de ${esc(p.cli)} começa de novo e a etiqueta trava até bater tudo.</p><p class="tiny" style="margin:0">O estoque não muda e o cliente não é avisado.</p></div>`,`<button class="btn s" data-ped="${n}">Voltar</button><span style="flex:1"></span><button class="btn p" data-bpzok="${n}">Conferir de novo</button>`)}

// ---------- trocar o sabor ----------
const opc=f=>/cor/i.test(vP(f[0]))?'a cor':/tamanho/i.test(vP(f[0]))?'o tamanho':/sabor/i.test(vP(f[0]))?'o sabor':'a opção',tit=f=>'Trocar '+opc(f);
const reais=c=>(Math.abs(c)/100).toLocaleString('pt-BR',{style:'currency',currency:'BRL'});
const TXT='Oi, {nome}! Separando o seu pedido, vi que acabou o {produto} de {acabou}. Temos estes aqui: {opcoes}. Qual você prefere?';
let T=null; // troca em andamento: {n, i, r: resposta do servidor, para, q, fim}
const pede=async(n,rota,m,b)=>{const r=await fetch(`/api/admin/pedidos/${ped(n).id}/${rota}`,{method:m,credentials:'same-origin',headers:{'Content-Type':'application/json'},...(b?{body:JSON.stringify(b)}:{})}).catch(()=>null),j=await r?.json().catch(()=>null);if(!r?.ok)throw new Error(j?.erro||j?.error||'Sem conexão. Tente de novo.');return j};
async function troca(n,i){const p=ped(n),f=prodDe(p,i);if(!f)return;let r;try{r=await pede(n,'troca?pos='+i,'GET')}catch(x){return toast(x.message)}
 T={n,i,r,f,q:p.itens[i][1]-tem(p,i),fim:r.naLoja};const t=(S.bipCfg?.txt||TXT).replace(/\{(nome|produto|acabou|opcoes)\}/g,(_,k)=>({nome:String(p.cli||'').trim().split(/\s+/)[0],produto:f[0].n.split(' / ')[0],acabou:r.de,opcoes:r.opcoes.map(o=>o.sabor).join(', ')})[k]);
 sheet(tit(f),`<div class="sbody"><p style="margin:0 0 4px"><b>${esc(f[0].n.split(' / ')[0])}</b></p><p class="sub" style="margin:0 0 12px">No pedido: ${esc(r.de)}. Aqui só aparece o que tem estoque.</p>${r.opcoes.length?`${String(p.tel||'').replace(/\D/g,'').length>7?`<a class="btn s" style="width:100%;margin-bottom:12px;box-sizing:border-box" href="${waCli(p.tel,t)}">${I('zap','s')}Perguntar ao cliente</a>`:''}<div class="nv-bx">${r.opcoes.map((o,k)=>{const j=f[0].v.findIndex(v=>v[0]==o.sabor);return`<button class="nv-ln" data-bpto="${k}">${foto([f[0],j])}<div>${esc(o.sabor)}<small>${o.livre} em estoque${o.dif?` · ${reais(o.dif)} a ${o.dif>0?'mais':'menos'}`:''}</small></div>${I('chev','s')}</button>`}).join('')}</div>`:'<div class="bp-av er"><b>Nenhum outro com estoque</b>Fale com o cliente antes de seguir com o pedido.</div>'}</div>`,`<button class="btn s" data-bpi="${n}|${i}">Voltar</button>`)}
function trocaVer(){const{n,i,r,f,para:o,q,fim}=T,p=ped(n),mx=p.itens[i][1]-tem(p,i),j=f[0].v.findIndex(v=>v[0]==o.sabor),lado=(x,y)=>`<div>${foto(x).replace('bp-f','')}<small>${y}</small><b>${esc(x[0].v[x[1]][0])}</b></div>`,op=(k,v,t,on)=>`<button class="btn ${on?'p':'s'}" style="flex:1" data-${k}="${v}" aria-pressed="${on}">${t}</button>`;
 sheet('Confirmar a troca',`<div class="sbody"><div class="bp-cp" style="margin-top:0">${lado(f,'Sai')}${I('chev','s')}${lado([f[0],j],'Entra')}</div>${mx>1?`<p style="margin:14px 0 6px">Quantas trocar?</p><div style="display:flex;gap:8px;flex-wrap:wrap">${Array.from({length:mx},(_,k)=>op('bptq',k+1,k+1,q==k+1)).join('')}</div>`:''}
 ${o.dif?`<div class="bp-av er" style="margin-top:14px"><b>${reais(o.dif*q)} a ${o.dif>0?'mais':'menos'}</b>O valor do pedido não muda sozinho. Combine com o cliente se vai ${o.dif>0?'cobrar':'devolver'} a diferença.</div>`:''}
 ${r.naLoja?`<p style="margin:14px 0 6px">${esc(r.de)} acabou mesmo?</p><div style="display:flex;gap:8px">${op('bptf',1,'Sim, tirar da loja',fim)}${op('bptf',0,'Não, ainda tem',!fim)}</div>`:''}<p class="sub" style="margin:14px 0 0">Fica anotado no pedido o que era, o que virou e quem trocou.</p></div>`,`<button class="btn s" data-bptr="${n}|${i}">Voltar</button><span style="flex:1"></span><button class="btn p" data-bptok>O cliente aceitou, trocar</button>`)}
async function trocaOk(bt){const{n,i,r,f,para:o,q,fim}=T;bt.disabled=true;let x;try{x=await pede(n,'troca','POST',{pos:i,de:r.de,para:o.sabor,q,acabou:!!r.naLoja&&fim,aceitou:true})}catch(e){bt.disabled=false;return toast(e.message)}
 const p=ped(n),it=p.itens[i];f[0].v.forEach(v=>{if(x.estoque?.[v[0]]!=null)v[1]=x.estoque[v[0]]});
 await S.recarregarPedidos();const d=ped(n);
 if(q<it[1]&&d){const C=S.pedConf=S.pedConf||{};if(soma(B(n).c[i])>=d.itens[i][1]&&!C[n]?.includes(i)){C[n]=[...(C[n]||[]),i];grava()}} // o que já estava bipado do antigo continua valendo
 if(x.acertarNoOlist)acLe(1);
 toast(x.acertarNoOlist?`Trocado. ${r.de} saiu da loja. Acerte o estoque dele no Olist também.`:'Trocado. Agora bipe o novo.');abre(n)}

// ---------- etiquetas de SKU ----------
const C128='212222,222122,222221,121223,121322,131222,122213,122312,132212,221213,221312,231212,112232,122132,122231,113222,123122,123221,223211,221132,221231,213212,223112,312131,311222,321122,321221,312212,322112,322211,212123,212321,232121,111323,131123,131321,112313,132113,132311,211313,231113,231311,112133,112331,132131,113123,113321,133121,313121,211331,231131,213113,213311,213131,311123,311321,331121,312113,312311,332111,314111,221411,431111,111224,111422,121124,121421,141122,141221,112214,112412,122114,122411,142112,142211,241211,221114,413111,241112,134111,111242,121142,121241,114212,124112,124211,411212,421112,421211,212141,214121,412121,111143,111341,131141,114113,114311,411113,411311,113141,114131,311141,411131,211412,211214,211232,2331112'.split(',');
/** Code 128 (B) em SVG, com a margem branca que o leitor precisa. */
function barras(t){const v=[...t].map(c=>c.charCodeAt(0)-32);if(!v.length||v.some(x=>x<0||x>94))return'';let x=10,r='';const s=[104,...v,v.reduce((a,c,i)=>a+c*(i+1),104)%103,106].map(k=>C128[k]).join('');[...s].forEach((w,i)=>{if(i%2==0)r+=`<rect x="${x}" width="${w}" height="44"/>`;x+=+w});return`<svg viewBox="0 0 ${x+10} 44" style="width:${Math.min(45,(x+10)*.25).toFixed(2)}mm" preserveAspectRatio="none" shape-rendering="crispEdges" fill="#000">${r}</svg>`}
BIP.barras=barras;
let EQ={},papelEt='80'; // quantas etiquetas de cada um
function semCodigo(){const por={},R=[];S.produtos.forEach(p=>(p.v||[0]).forEach((v,i)=>{const f=[p,p.v?i:-1],e=codN(eanDe(f));if(e)(por[e]=por[e]||[]).push(f)}));const rep=new Set(Object.values(por).filter(L=>L.length>1).flat());
 S.produtos.forEach(p=>(p.v||[0]).forEach((v,i)=>{const f=[p,p.v?i:-1],q=p.v?v[1]:p.st;if(!(q>0))return;const r=[...rep].some(g=>igual(g,f));if(!eanDe(f)||r)R.push({f,q,r,sku:skuDe(f),id:p.sku+'|'+f[1]})}));return R}
function etiquetas(){const L=semCodigo(),ok=L.filter(x=>x.sku&&barras(x.sku)),no=L.filter(x=>!ok.includes(x));EQ=Object.fromEntries(ok.map(x=>[x.id,x.q]));
 sheet('Etiquetas de SKU',`<div class="sbody"><p class="sub" style="margin:0 0 8px">${L.length?'Produtos com estoque e sem código de barras, ou com código igual ao de outro. Cole a etiqueta uma vez e depois é só bipar.':'Nenhum produto com estoque está sem código de barras.'}</p>${ok.map(x=>`<div class="bp-ql">${foto(x.f)}<div>${esc(itNome(x.f))}<small>${esc(x.sku)}${x.r?' · código repetido':''}</small></div><input class="in" inputmode="numeric" maxlength="3" value="${x.q}" data-bpeq="${esc(x.id)}" aria-label="Quantas etiquetas de ${esc(itNome(x.f))}"></div>`).join('')}${no.length?`<p class="tiny" style="margin-top:12px">Sem SKU no cadastro, não dá para fazer a etiqueta: ${no.map(x=>esc(itNome(x.f))).join(', ')}.</p>`:''}</div>`,`<span style="flex:1"></span><button class="btn s" data-close>Fechar</button>${ok.length?'<button class="btn p" data-bpver>Ver etiquetas</button>':''}`)}
function verEtiquetas(){const L=semCodigo().filter(x=>EQ[x.id]>0),n=L.reduce((a,x)=>a+EQ[x.id],0);if(!n)return toast('Escolha quantas etiquetas quer.');if(n>300)return toast('São muitas de uma vez. Faça até 300.');
 const um=({f,sku})=>`<div><b>${esc(f[0].n.split(' / ')[0])}</b><span>${f[0].v?esc(f[0].v[f[1]][0]):'&nbsp;'}</span>${barras(sku)}<span>${esc(sku)}</span></div>`;
 sheet(`${n} etiqueta${n==1?'':'s'}`,`<div class="sbody"><div class="segm">${[['80','Papel de 80 mm'],['100','Etiqueta 10 x 15']].map(([k,t])=>`<button class="${papelEt==k?'on':''}" data-bppap="${k}">${t}</button>`).join('')}</div><div id="printArea" class="prt"><div class="bp-et">${L.flatMap(x=>Array(EQ[x.id]).fill(um(x))).join('')}</div></div></div>`,`<button class="btn s" data-bpetq>Voltar</button><span style="flex:1"></span><button class="btn p" data-pbprint data-bpprint>${I('print','s')}Imprimir</button>`)}
const prodAntes=V.produtos;
// sabor que acabou na separação com o Olist ainda contando: fica à vista aqui e na ficha do produto, com a volta
let AC=[],acEm=0;
async function acLe(ja){if(!S.real||!ja&&Date.now()-acEm<60000)return;acEm=Date.now();const r=await fetch('/api/admin/estoque/acabou',{credentials:'same-origin'}).catch(()=>null);if(!r?.ok)return;const L=(await r.json()).itens||[],mudou=JSON.stringify(L)!=JSON.stringify(AC);AC=L;if(mudou&&!$('#layer .sheet')&&$('#main [data-bpetq]'))P.render()}
const acCx=L=>!L.length?'':`<div class="bp-av er bp-ac" style="margin:0 0 12px"><b>Fora da loja: acabou na separação</b>${L.map(a=>`<div style="display:flex;gap:10px;align-items:center;margin-top:8px"><div style="flex:1;min-width:0">${esc(a.nome.split(' / ')[0])} · ${esc(a.sabor)}<br><small>No Olist ainda constam ${a.noOlist}. Ao acertar lá, este aviso sai sozinho.</small></div><button class="btn s" data-bpac="${a.produto}|${esc(a.sabor)}">Devolver à loja</button></div>`).join('')}</div>`;
document.addEventListener('click',e=>{const k=e.target.closest?.('[data-prod]')?.dataset.prod;if(k&&AC.length)setTimeout(()=>{const p=S.produtos.find(x=>x.sku==k),b=$('#layer .sbody'),L=AC.filter(a=>a.produto==p?.id);if(b&&L.length&&!b.querySelector('.bp-ac'))b.insertAdjacentHTML('afterbegin',acCx(L))})});
async function acVolta(k){const i=k.indexOf('|'),id=+k.slice(0,i),sabor=k.slice(i+1),r=await fetch('/api/admin/estoque/acabou',{method:'POST',credentials:'same-origin',headers:{'Content-Type':'application/json'},body:JSON.stringify({produto:id,sabor})}).catch(()=>null),j=await r?.json().catch(()=>null);if(!r?.ok)return toast(j?.erro||'Sem conexão. Tente de novo.');
 const v=S.produtos.find(p=>p.id==id)?.v?.find(v=>v[0]==sabor);if(v&&j.estoque!=null)v[1]=j.estoque;AC=AC.filter(a=>a.produto!=id||a.sabor!=sabor);document.querySelectorAll('#layer .bp-ac').forEach(x=>x.remove());P.render();toast(sabor+' voltou para a loja.')}
V.produtos=()=>(acLe(),S.pview!='interessados'?acCx(AC):'')+prodAntes()+(S.real&&S.pview!='interessados'?`<button class="btn s" style="margin-top:10px" data-bpetq>${svg(IC.bar)}Etiquetas de SKU</button>`:'');

// ---------- Configurar ----------
const menuAntes=V.menu,estado=()=>ligado()?'Ligado: a etiqueta só libera depois de conferir':'Desligado: a conferência é só marcar na tela';
V.menu=()=>menuAntes()+(S.real?P.card('',`<div class="rows"><div class="r click" data-bpcfg role="button" tabindex="0"><span class="ib">${svg(IC.bar)}</span><div class="t"><b>Separar bipando</b><small>${estado()}</small></div>${I('chev','s')}</div></div>`):'');
const ajuste=()=>sheet('Separar bipando',`<div class="sbody"><p class="sub" style="margin-top:0">Ligado, cada produto do pedido é conferido pelo código de barras. A etiqueta do cliente e a próxima etapa só liberam quando tudo bate. Produto sem código é conferido pelo SKU ou à mão, e fica anotado.</p><div role="group" aria-label="Separar bipando" style="display:flex;gap:8px">${[[1,'Ligado'],[0,'Desligado']].map(([v,t])=>`<button class="btn ${ligado()==!!v?'p':'s'}" style="flex:1" data-bpon="${v}" aria-pressed="${ligado()==!!v}">${t}</button>`).join('')}</div>${ligado()?`<label class="f" style="margin-top:16px">Mensagem para combinar a troca com o cliente<textarea class="in" rows="4" maxlength="400" id="bpTx">${esc(S.bipCfg?.txt||TXT)}</textarea></label><p class="tiny" style="margin:-4px 0 8px">O painel preenche {nome}, {produto}, {acabou} e {opcoes}.</p><button class="btn s" data-bptx>Salvar mensagem</button>`:''}<p style="margin:16px 0 0"><button class="btn s" data-bpetq>${svg(IC.bar)}Etiquetas de SKU</button></p></div>`,'<span style="flex:1"></span><button class="btn s" data-close>Fechar</button>');
async function liga(v,txt){const cfg={...S.bipCfg,on:!!v,...(txt!==undefined?{txt}:{})},r=await fetch('/api/admin/estado/pedBipCfg',{method:'PUT',credentials:'same-origin',headers:{'Content-Type':'application/json'},body:JSON.stringify({valor:cfg})}).catch(()=>null);if(!r?.ok)return toast('Não gravou. Tente de novo.');S.bipCfg=cfg;P.render();ajuste();toast(txt!==undefined?'Mensagem salva.':v?'Separar bipando ligado.':'Separar bipando desligado.')}

// ---------- toques ----------
const de=x=>x.split('|').map(Number);
document.addEventListener('click',e=>{
 const pr=e.target.closest?.('[data-pbprint]');
 if(pr){if(pr.dataset.bpprint!==undefined){$('#bpPag')?.remove();if(papelEt=='100'){document.head.insertAdjacentHTML('beforeend','<style id="bpPag">@page{size:100mm 150mm;margin:0}@media print{#printOut{width:100mm!important;padding:2mm!important;box-sizing:border-box}}</style>');addEventListener('afterprint',()=>$('#bpPag')?.remove(),{once:true})}}
  else if(S._pbp!='sep'&&$('#layer #printArea .tk'))(S._pbL||[]).forEach(n=>{const p=ped(n);if(usa(p)&&stOf(p)==1&&pronto(p)&&!B(n).imp){(S.pedBip=S.pedBip||{})[n]={...B(n),imp:new Date().toISOString()};grava()}})}
 const t=e.target.closest?.('[data-bipa],[data-bpi],[data-bps],[data-bpm],[data-bpmok],[data-bpx],[data-bpz],[data-bpzok],[data-bpq],[data-bplista],[data-bptrava],[data-bpcli],[data-bpetq],[data-bpver],[data-bppap],[data-bpcfg],[data-bpon],[data-bptr],[data-bpto],[data-bptq],[data-bptf],[data-bptok],[data-bptol],[data-bptx],[data-bpac]');if(!t)return;
 const d=t.dataset;e.preventDefault();e.stopPropagation();
 if(d.bipa)return abre(d.bipa);if(d.bpi)return item(...de(d.bpi));if(d.bps)return pelaSku(...de(d.bps));if(d.bpm)return aMao(...de(d.bpm));
 if(d.bpmok){const[n,i]=de(d.bpmok),p=ped(n);conta(p,i,'m',p.itens[i][1]-tem(p,i));pedSheet(n);return toast(pronto(p)?'Tudo conferido. A etiqueta está liberada.':'Conferido à mão.')}
 if(d.bpx){const[n,i]=de(d.bpx);tira(ped(n),i);return item(n,i)}
 if(d.bpz)return zerar(+d.bpz);if(d.bpzok){zera(ped(d.bpzok));pedSheet(+d.bpzok);return toast('Conferência recomeçada.')}
 if(d.bpac)return acVolta(d.bpac);if(d.bptr)return troca(...de(d.bptr));if(d.bpto){T.para=T.r.opcoes[d.bpto];T.q=Math.min(T.q,T.para.livre);return trocaVer()}if(d.bptq){T.q=Math.min(+d.bptq,T.para.livre);if(T.q<+d.bptq)toast(`Só tem ${T.q} de ${T.para.sabor}.`);return trocaVer()}if(d.bptf){T.fim=d.bptf=='1';return trocaVer()}if(d.bptok!==undefined)return trocaOk(t);
 if(d.bptol)return pede(d.bptol,'troca-olist','POST',{}).then(()=>{delete ped(d.bptol).trocaOl;pedSheet(+d.bptol);toast('Anotado.')},x=>toast(x.message));if(d.bptx!==undefined)return liga(1,$('#bpTx').value.trim());
 if(d.bpq){const[s,k,c]=d.bpq.split('|');return bipe(bateu([S.produtos.find(p=>p.sku==s),+k],c))}
 if(d.bplista){const b=document.createElement('button');b.dataset.pimp=d.bplista;b.hidden=true;t.after(b);b.click();document.querySelector('#layer [data-pbp="sep"]')?.click();return}
 if(d.bptrava)return BIP.avisa(ped(d.bptrava));
 if(d.bpcli){const p=ped(d.bpcli),c=acha(p);if(!c)return S.clEst?toast('Os clientes ainda estão carregando. Tente em alguns segundos.'):toast('Este cliente ainda não está em Clientes.');closeSheet();deOnde=p.n;clSheet(c.id,'dados');return poeVolta()}
 if(d.bpetq!==undefined)return etiquetas();if(d.bpver!==undefined)return verEtiquetas();if(d.bppap){papelEt=d.bppap;return verEtiquetas()}if(d.bpcfg!==undefined)return ajuste();if(d.bpon)return liga(+d.bpon)},true);
document.addEventListener('click',()=>{if(deOnde)setTimeout(poeVolta)});
document.addEventListener('input',e=>{const k=e.target.dataset?.bpeq;if(k)EQ[k]=Math.min(300,parseInt(e.target.value,10)||0)});
document.addEventListener('keydown',e=>{if(e.key=='Enter'&&e.target.dataset?.bpse){e.preventDefault();pelaSku(...de(e.target.dataset.bpse))}});
})();
