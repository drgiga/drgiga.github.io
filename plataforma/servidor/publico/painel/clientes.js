/* TELA CLIENTES NOVA (desenho aprovado pelo Fernando em 01/01/2027): abas Lista, Grupos e Carrinhos; busca com o botão azul "Filtrar" ao lado;
   janela "Filtrar e ordenar", que só vale depois de "Ver N clientes"; no celular, o cliente abre em linhas largas, cada parte numa janela com Voltar.
   Quem tem cadastro e nunca comprou não é cliente: sai desta tela e fica em CRM > A conquistar. Ninguém é apagado.
   Fica fora da página para ela não passar do limite de peso; a página chama por CLI {tela, ordem, ficha, clica, conq, conta} e empresta as funções em CLI.p.
   Se este arquivo não carregar, a tela antiga continua valendo. */
(() => {
"use strict";
const CLI=window.__painel.CLI,{$,BARRA,CAD,JN_OBJ,CATS,CLCP,CLM,I,MESES,NIV,S,SEG,bkB,brl,carInit,carTot,carView,card,clAte,clBusca,clCadPoe,clCampos,clCrmClick,clDuvida,clFAtivos,clFLabel,clFora,clIni,clLMembros,clLinha,clLista,clLst,clLug,clLugares,clMaisBt,clMatch,clMk,clModoDef,clNum,clSelBar,clSheet,clUlt,closeSheet,crmCli,crmDe,crmHist,crmHoje,crmIx,crmPeds,crmTela,esc,foraLs,go,lembAb,pN,ph,planBt,podeMsg,pseg,rcDataBR,recHoje,recSet,render,respBar,rfmSeg,rolTo,segDef,sheet,toast,waCli,zapNum}=CLI.p(),CAL=window.__painel.CAL;
const st=document.createElement('style');st.textContent=`.cjt{margin:0 0 12px}.cjt .pxsearch{margin:0;min-height:54px;border-radius:28px;padding:5px 6px 5px 17px}.cjt .pxsearch input{min-width:0;flex:1}
.cjf{position:relative;flex:none;width:44px;height:44px;border:0;border-radius:50%;display:grid;place-items:center;color:#fff;background:#1d4ed8;cursor:pointer}.cjf svg{width:23px;height:23px;stroke-width:2}.cjf em{position:absolute;top:-6px;right:-5px;min-width:22px;height:22px;box-sizing:border-box;border:2px solid #fff;border-radius:11px;background:#16161a;color:#fff;font:700 12px/18px Inter,sans-serif;text-align:center}
.cjtb{display:grid!important;grid-auto-flow:column;grid-auto-columns:1fr;grid-template-columns:none!important;margin:0 0 14px;max-width:620px}.cjtb button{min-height:44px;font-size:14px!important}
.cjl{display:flex;align-items:center;gap:8px;justify-content:space-between;margin:0 0 6px}.cjl button{min-height:44px;border:0;background:none;font:600 15px Inter,sans-serif;color:#1d4ed8;display:inline-flex;align-items:center;gap:12px;padding:0 4px 0 8px;cursor:pointer;white-space:nowrap}.cjl .cjo2{gap:5px;color:#5b5b64;font-weight:450;margin-left:auto;padding:0 2px}.cjo2 b{color:#16161a;font-weight:650}.cjo2 .i{width:17px;height:17px;transform:rotate(90deg)}
.cjx{flex:none;width:40px;height:52px;margin:0 -8px 0 4px;border:0;background:none;display:grid;place-items:center;padding:0;cursor:pointer}.cjx i,.cjl i{width:22px;height:22px;box-sizing:border-box;border-radius:6px;border:1.5px solid #8a8a94;background:#fff;display:grid;place-items:center;color:#fff}.cjx i .i,.cjl i .i{width:14px;height:14px;stroke-width:3;opacity:0}.clon .cjx i,.cjl .on i{background:#1d4ed8;border-color:#1d4ed8}.clon .cjx .i,.cjl .on .i{opacity:1}.cjct{margin:0 2px 8px;font-size:14px;color:#5b5b64}.cjct b{color:#16161a}@media(max-width:350px){.cjl button{font-size:13.5px;gap:8px}.cjl .cjo2 span{display:none}}
.cja{display:flex;gap:8px;margin:0 0 12px;flex-wrap:wrap}.cja .btn{min-height:44px}.cja+.cjl{margin-top:0}.cjp{margin:-2px 0 12px;font-size:14px;color:#5b5b64;line-height:1.4}
.sheet .sh:has(.cjb){gap:12px;padding:12px 16px}.cjb{width:44px;height:44px;border-radius:13px;border:1px solid #cfcfd6;background:#fff;color:#16161a;display:grid;place-items:center;flex:none;cursor:pointer}.cjb svg{width:22px;height:22px;stroke-width:2.3}.sh .cjh{flex:1;min-width:0}.sh .cjh h2{margin:0;font-size:19px;line-height:1.25}.cjh small{display:block;color:#5b5b64;font-size:13.5px;margin-top:1px}
.sheet>div:has(.cjn),.sheet .cjn{background:#fff}.sheet .sh:has(.cjb){background:#f5f5f6}.cjn h4{font-size:13.5px;font-weight:700;color:#5b5b64;margin:16px 0 8px}.cjn h4:first-child{margin-top:2px}.cjr{display:flex;align-items:center;gap:12px;width:100%;min-height:48px;border:0;border-bottom:1px solid #ededf1;background:none;font:450 16px Inter,sans-serif;color:#16161a;text-align:left;padding:0;cursor:pointer}.cjr i{width:22px;height:22px;border-radius:50%;box-shadow:inset 0 0 0 1.6px #b9b9c3;flex:none}.cjr.on{font-weight:650}.cjr.on i{box-shadow:inset 0 0 0 7px #1d4ed8}
.cjq{display:flex;flex-wrap:wrap;gap:8px;margin-bottom:14px}.cjq button{min-height:44px;padding:0 15px;border-radius:22px;border:1px solid #dcdce2;font:600 14.5px Inter,sans-serif;background:#fff;color:#16161a;cursor:pointer}.cjq .on{background:#16161a;color:#fff;border-color:#16161a}
.cjv{display:flex;align-items:center;gap:10px;width:100%;min-height:52px;border:0;border-top:1px solid #ededf1;background:none;font:600 16px Inter,sans-serif;color:#16161a;text-align:left;padding:0;cursor:pointer}.cjv span{flex:1}.cjv small{font-weight:500;font-size:14px;color:#1d4ed8;max-width:55%;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}.cjv .i{width:18px;height:18px;color:#8a8a94}
.sheet .sfoot:has(.cjo){display:grid;grid-template-columns:1fr 1fr;gap:10px;padding:12px 16px}.sheet .sfoot:has(.cjo:only-child){grid-template-columns:1fr}.cjo{min-height:50px;border-radius:14px;font:650 16px Inter,sans-serif;border:1.5px solid #16161a;background:#fff;color:#16161a;cursor:pointer}.cjo.a{background:#1d4ed8;border-color:#1d4ed8;color:#fff}.cjo:disabled{opacity:.5}
.sheet .am.cjm{background:none;box-shadow:none;border-radius:0;overflow:visible}.cjm>button,.cjm>a{display:flex;align-items:center;gap:13px;width:100%;min-height:52px;padding:6px 16px;margin-top:9px;border:0;border-radius:15px;background:#f0f0f3;font:600 16px Inter,sans-serif;color:#16161a;text-align:left;text-decoration:none;cursor:pointer;box-sizing:border-box}.cjm .i{width:22px;height:22px;flex:none}.cjm .i:last-child{width:18px;height:18px;opacity:.6}.cjm span{flex:1;min-width:0}.cjm span small{display:block;font-weight:500;font-size:13px;color:#5b5b64}.cjm em{font-style:normal;font-size:12.5px;font-weight:600;background:#fff1cc;color:#7a5200;padding:4px 9px;border-radius:10px}.cjm .az{background:#1d4ed8;color:#fff}
.cjk{display:flex;gap:22px;padding:0 2px 6px;flex-wrap:wrap}.cjk small{display:block;color:#5b5b64;font-size:13px}.cjk b{font-size:18px}.cjn .cjd{display:flex;align-items:center;gap:10px;width:100%;min-height:52px;padding:8px 0;border:0;border-bottom:1px solid #ededf1;background:none;font:inherit;text-align:left;color:inherit;cursor:pointer}.cjd span{flex:1;min-width:0}.cjd small{display:block;color:#5b5b64;font-size:13px}.cjd b{font-size:15px}.cjd .i{width:18px;height:18px;color:#8a8a94;flex:none}
.cjc .t small{display:block}.cjc small+small{margin-top:3px}`;document.head.append(st);
const DIA=864e5,cel=()=>innerWidth<=860&&!BARRA,mil=n=>n.toLocaleString('pt-BR'),pl=(n,s='cliente')=>`<b>${mil(n)}</b> ${s}${n==1?'':'s'}`;
const ORD={ult:'Última compra primeiro',gasto:'Quem mais gastou',nome:'Nome, de A a Z',novo:'Cadastro mais novo'};
const criado=c=>/^(19|20)\d\d-\d\d-\d\d/.test(c.criado||'')?c.criado.slice(0,10):c.janela&&c.janela.em?String(c.janela.em).slice(0,10):'';
/* Grupos com ordem própria: Top 20 é sempre por valor; os outros seguem o que a pessoa escolheu. */
const ordDe=m=>m=='top'?'gasto':S.clOrd||(m=='fieis'?'gasto':'ult');
CLI.ordem=L=>{const m=S.clModo||'',o=ordDe(m);if(m=='aniv'||(m=='fieis'||m=='top')&&o=='gasto')return L;
 const K={ult:(a,b)=>(a.dias??9e4)-(b.dias??9e4),gasto:(a,b)=>b.tot-a.tot,nome:(a,b)=>a.nome.localeCompare(b.nome,'pt-BR'),novo:(a,b)=>criado(a)<criado(b)?1:criado(a)>criado(b)?-1:0}[o];return [...L].sort(K)};
// ---------- janela no padrão novo: quadradinho de voltar e nome em cima, Voltar embaixo; volta = atributo do botão (fechar ou voltar uma janela)
function jan(tit,sub,corpo,{volta='data-close',ok='',am=''}={}){const tinha=!!$('#layer .cjn');
 sheet(tit,`<div class="sbody cjn ${am}">${corpo}</div>`,`<button class="cjo" ${volta}>Voltar</button>${ok}`);
 if($('#layer .shbk')&&volta=='data-close'){volta='data-shpop';$('#layer .cjo').outerHTML='<button class="cjo" data-shpop>Voltar</button>'} // aberta por cima de outro menu: volta para ele
 $('#layer .sh').innerHTML=`<button class="cjb" ${volta} aria-label="Voltar">${I('back')}</button><div class="cjh"><h2>${esc(tit)}</h2>${sub?`<small>${esc(sub)}</small>`:''}</div>`;if(tinha)$('#layer .sheet').classList.add('noanim')}
const PES='<svg class="i" viewBox="0 0 24 24"><circle cx="12" cy="8" r="4"/><path d="M4.500 20.500c.8-4 3.700-6 7.500-6s6.700 2 7.500 6"/></svg>';
const lin=(at,ic,t,s='',em='',c='')=>`<button ${at} class="${c}">${ic=='user'?PES:I(ic)}<span>${t}${s?`<small>${s}</small>`:''}</span>${em?`<em>${em}</em>`:''}${I('chev')}</button>`;
// ---------- filtro: rascunho; a tela só muda em "Ver N clientes"
let D=null;
const nAt=F=>{const k=clFAtivos(F);return k.length-(k.includes('dmin')&&k.includes('dmax')?1:0)-(k.includes('de')&&k.includes('ate')?1:0)};
const eLst=()=>S._editL&&clLst(S._editL);
function conta(){if(eLst())return S.cl.filter(c=>clMatch(c,D.F)).length;const F=S.clF;S.clF=D.F;const n=clLista().length;S.clF=F;return n}
const okTxt=()=>{const n=conta();return eLst()?'Salvar na lista':`Ver ${mil(n)} cliente${n==1?'':'s'}`};
const okBt=()=>`<button class="cjo a" data-clifok>${okTxt()}</button>`;
const PER=[['hoje','Hoje',{dmax:0}],['7','7 dias',{dmax:7}],['30','30 dias',{dmax:30}],['60','+60 dias',{dmin:60}]],LIMPA={dmin:'',dmax:'',de:'',ate:'',nunca:false};
const perOn=(F,x)=>(F.dmin??'')===(x.dmin??'')&&(F.dmax??'')===(x.dmax??'')&&!F.de&&!F.ate;
const MAIS=['min','max','pmin','pmax','cat','soMarca','cidade','mes','orig','tipo','marc','msg','nunca'];
function fAbre(){const F=D.F,eL=eLst(),dd=(F.dmin!==''&&F.dmin!=null||F.dmax!==''&&F.dmax!=null)&&!PER.some(p=>perOn(F,p[2])),qts=MAIS.filter(k=>clFAtivos(F).includes(k)).length+(CAL.tx&&dd?1:0),at=nAt(F),dt=F.de||F.ate||!CAL.tx&&dd;
 const v=(k,t,s)=>`<button class="cjv" data-clifw="${k}"><span>${t}</span>${s?`<small>${esc(s)}</small>`:''}${I('chev')}</button>`,L=ks=>ks.filter(k=>F[k]).map(k=>clFLabel(k,F).replace(/^(Comprou|Marca:) /,'')).join(', ');
 jan('Filtrar e ordenar',eL?'Lista '+eL.nome:'Clientes',`${eL?'':`<h4>Ordem</h4><div role="radiogroup" aria-label="Ordem">${Object.entries(ORD).map(([k,l])=>`<button class="cjr ${D.o==k?'on':''}" role="radio" aria-checked="${D.o==k}" data-clifo="${k}"><i></i>${l}</button>`).join('')}</div>`}
 <h4>Última compra</h4><div class="cjq">${PER.map(([k,l,x])=>`<button class="${perOn(F,x)?'on':''}" aria-pressed="${perOn(F,x)}" data-clifp="${k}">${l}</button>`).join('')}<button class="${dt?'on':''}" aria-pressed="${!!dt}" data-clifw="datas">${dt&&CAL.tx?CAL.tx(F.de,F.ate):'Escolher datas'} ›</button><button class="${at?'':'on'}" aria-pressed="${!at}" data-clifp="">Sem filtro</button></div>
 ${v('prod','Produto ou marca',L(['prod','marca']))}${v('bairro','Bairro',L(['bairro']))}${v('mais','Mais filtros',qts?qts+(qts==1?' ligado':' ligados'):'')}`,{ok:okBt()})}
const sel=(k,lab,ops,all='Qualquer')=>`<label class="f">${lab}<select class="in" data-clif="${k}"><option value="">${all}</option>${ops.map(o=>{const [v,t]=Array.isArray(o)?o:[o,o],F=D.F;return `<option value="${esc(String(v))}" ${(['bairro','cidade'].includes(k)?clLug(F[k]||'')==clLug(String(v)):String(F[k]??'')==String(v))?'selected':''}>${esc(t)}</option>`}).join('')}</select></label>`;
const rng=(lab,a,b)=>`<div class="f">${lab}<div class="clrg"><input class="in" data-clif="${a}" inputmode="numeric" value="${D.F[a]??''}" placeholder="de" aria-label="${lab} de"><span>a</span><input class="in" data-clif="${b}" inputmode="numeric" value="${D.F[b]??''}" placeholder="até" aria-label="${lab} até"></div></div>`;
const NUM=['min','max','pmin','pmax','dmin','dmax'];
function fSub(w){const marcas=()=>[...new Set(S.produtos.map(clMk).filter(Boolean))].sort(),CP=clCampos(),eL=eLst(),hj=crmHoje();D.w=w;
 const T={datas:['Escolher datas',`<label class="f">Última compra de<input class="in" type="date" data-clif="de" max="${hj}" value="${D.F.de||''}"></label><label class="f">até<input class="in" type="date" data-clif="ate" max="${hj}" value="${D.F.ate||''}"></label>${rng('Ou última compra há (dias)','dmin','dmax')}`],
  prod:['Produto ou marca',()=>sel('prod','Produto que comprou',S.produtos.map(p=>[p.sku,pN(p)]))+sel('marca','Marca que comprou',marcas())],
  bairro:['Bairro',()=>sel('bairro','Bairro',clLugares('bairro'),'Todos')],
  mais:['Mais filtros',()=>(CAL.tx?rng('Última compra há (dias)','dmin','dmax'):'')+rng('Gastou no total (R$)','min','max')+rng('Número de pedidos','pmin','pmax')+sel('cat','Categoria que comprou',CATS.map(([k,l])=>[k,l]))+sel('soMarca','Só comprou a marca',marcas())+sel('cidade','Cidade',clLugares('cidade'),'Todas')+sel('mes','Aniversário no mês',MESES.map((m,i)=>[i+1,m]))+sel('orig','Comprou por',['Site',['Balcão','Olist'],'WhatsApp'],'Todos')+sel('tipo','Tipo de pessoa',[['Física','Pessoa física'],['Jurídica','Empresa (CNPJ)']],'Todas')+sel('marc','Marcador do Olist',[...new Set(S.cl.flatMap(c=>c.marc))],'Todos')+sel('msg','Mensagem',[['sim','Aceita receber'],['nao','Não quer receber']],'Todos')
   +(D.F.nunca?sel('nunca','Compras',[['true','Nunca comprou']]):'')+(eL?'':`<h4>O que aparece em cada cliente</h4><div class="rows">${CLCP.map(([k,l])=>`<div class="r ljsw"><div class="t"><b style="font-weight:550">${l}</b></div><label class="sw"><input type="checkbox" data-clcp="${k}" ${CP.includes(k)?'checked':''} aria-label="${l}"><i></i></label></div>`).join('')}</div>`)]}[w];
 jan(T[0],'Filtrar e ordenar',typeof T[1]=='function'?T[1]():T[1],{volta:'data-clifv',ok:okBt()})}
CAL.t['[data-clifw="datas"]']=()=>({onde:'Clientes · Última compra',de:D.F.de||'',ate:D.F.ate||'',max:crmHoje(),
 conta:(de,ate)=>{const g=D.F;D.F=fDat(de,ate);const t=eLst()?'Usar essas datas':okTxt();D.F=g;return t},
 ok:(de,ate)=>{D.F=fDat(de,ate);eLst()?fAbre():$('#layer [data-clifok]').click()}});
const fDat=(de,ate)=>de||ate?{...D.F,...LIMPA,de,ate}:{...D.F,de:'',ate:''};
function fPoe(t){const k=t.dataset.clif,F=D.F;
 if(NUM.includes(k)){const v=clNum(t.value);F[k]=v===''?'':+v}else F[k]=k=='mes'?+t.value||'':k=='nunca'?!!t.value:t.value;
 if(['dmin','dmax'].includes(k)){F.de=F.ate='';F.nunca=false;document.querySelectorAll('#layer [data-clif=de],#layer [data-clif=ate]').forEach(x=>x.value='')}
 if(['de','ate'].includes(k)){F.dmin=F.dmax='';F.nunca=false;document.querySelectorAll('#layer [data-clif=dmin],#layer [data-clif=dmax]').forEach(x=>x.value='')}
 const b=$('#layer [data-clifok]');if(b)b.textContent=okTxt()}
for(const ev of ['input','change'])document.addEventListener(ev,e=>{if(D&&e.target.dataset?.clif)fPoe(e.target)});
const fNovo=F=>{D={F:JSON.parse(JSON.stringify(F||{})),o:ordDe(S.clModo||'')};delete D.F.pill;fAbre()};
// ---------- a tela
const cliN=()=>S.cl.filter(c=>c.ped);
const abAb=()=>{carInit();return (S.carr||[]).filter(c=>c.st=='ab')};
function topo(a){const n=abAb().length,T=[['','Lista'],['grupos','Grupos'],...(n||a=='carr'?[['carr','Carrinhos',n]]:[])];
 return ph('Clientes',planBt('clientes'))+pseg('clientes')+`<div class="crmtabs cjtb" role="group" aria-label="Partes de Clientes">${T.map(([k,l,q])=>`<button class="${a==k?'on':''}" aria-pressed="${a==k}" data-clitab="${k}">${l}${q?`<em>${q}</em>`:''}</button>`).join('')}</div>`}
// o botão de filtrar mora só aqui e em .cjf: bolinha azul dentro da busca, com os 3 tracinhos (Fernando, 01/01, 18h53)
const busca=(fl=1,ph2)=>{const n=nAt(S.clF);return `<div class="cjt"><div class="pxsearch">${I('search','s')}<input id="clQ" placeholder="${ph2||`Buscar em ${mil(cliN().length)} clientes`}" value="${esc(S.clQ||'')}" autocomplete="off" aria-label="Buscar clientes por nome, telefone, bairro ou e-mail">${fl?`<button class="cjf" data-clifab aria-label="Filtrar e ordenar${n?', '+n+(n==1?' filtro ligado':' filtros ligados'):''}" title="Filtrar e ordenar">${I('mais')}${n?`<em>${n}</em>`:''}</button>`:''}</div></div>`};
CLI.tds=L=>{const A=new Set(S.clSel||[]);return L.length>0&&L.every(c=>A.has(c.id))};
const ORC={ult:'Última compra',gasto:'Mais gastou',nome:'Nome',novo:'Cadastro novo'};
function grupos(){const cnt=k=>S.cl.filter(CLM[k][3]).length,L=cliN();
 const b=(k,ic,c,t,d,n)=>`<button data-clmodo="${k}"><span class="pxi ${c}">${I(ic,'s')}</span><span class="t"><b>${esc(t)}</b><small>${esc(d)}</small></span><em>${typeof n=='number'?mil(n):n}</em>${I('chev','s')}</button>`;
 const seg=SEG.map(([k,l,c,ic,d])=>b('s:'+k,ic,c,l,d,S.cl.filter(x=>rfmSeg(x)==k).length)).join('');
 const GP=[['top','star','ok','Top 20','Os que mais gastaram',Math.min(20,cnt('top'))],['aniv','gift','wa','Aniversariantes',NIV.n?'Nos próximos 7 dias':'Fazem aniversário este mês',NIV.n?NIV.n():cnt('aniv')],['optout','nomsg','mu','Não querem mensagem','Ficam fora das promoções',cnt('optout')]];
 const lst=(S.clListas||[]).map(l=>b('l:'+l.id,l.tipo=='auto'?'filtro':'list',l.cor,l.nome,l.tipo=='auto'?'Automática, por filtro':'Você escolhe quem entra',l.tipo=='auto'&&!l.F?'–':clLMembros(l).length)).join('');
 return `<div class="cnres"><span>${pl(L.length)}</span><span><b>${mil(L.filter(c=>c.dias!=null&&c.dias<=90).length)}</b> compraram em 90 dias</span><button data-clsync aria-label="Atualizar do ${esc(S.clSync?.fonte||'Olist')}"><i></i>${esc(String(S.clSync?.quando||'').replace(/^Hoje, /,''))}${I('sync','s')}</button></div>
 <div class="cnseg"><div><div class="cllh"><h2 class="clgh">Por jeito de comprar</h2></div><section class="card cng">${seg}</section></div><div><div class="cllh"><h2 class="clgh">Listas</h2><button class="btn lk" data-clnova>${I('plus','s')}Nova lista</button></div><section class="card cng">${lst}${GP.map(x=>b(...x)).join('')}</section></div></div>
 ${clFora().length?`<div class="cllh"><h2 class="clgh">Fora da lista de clientes</h2></div><section class="card cng">${b('fora','estoque','mu','Fornecedores e outros','Sem lista e sem mensagem',clFora().length)}</section>`:''}`}
CLI.tela=()=>{if(BARRA||S.clEst)return '';let m=S.clModo||'';if(m=='todos')m=S.clModo='';
 if(m=='fora')return '';const q=S.clQ||'',F=S.clF||{},at=clFAtivos(F);
 // quem pede o filtro de outro lugar (CRM, editar lista) liga S.clFx: aqui ele é a janela
 if(S.clFx){S.clFx=false;const eL=eLst(),F0=F;if(eL){S.clF={};m=S.clModo='l:'+eL.id}setTimeout(()=>fNovo(F0),0);if(eL)return CLI.tela()}
 if(m=='carr'){const C=abAb();if(!C.length&&S.real)return '';const T=S.carr;if(q)S.carr=T.filter(c=>clBusca({fone:'',email:'',bairro:'',doc:'',marc:[],...c},q));let h='';try{h=carView()}finally{S.carr=T}
  return topo('carr')+busca(0,'Buscar nos carrinhos')+h.slice(h.indexOf('<section class="pxhero"'))} // da tela de carrinhos sai só o alto, que aqui são as abas
 if(!m&&(q||at.length))S.clTab='';
 if(!m&&S.clTab=='grupos')return topo('grupos')+busca()+grupos();
 if(m=='aniv'&&NIV.tela){if(q||at.length||S.clSel)S.nivSeg='mes';const t=NIV.tela();if(t)return topo('grupos')+t}
 const L=clLista(),SL=S.clSel||[],M=clModoDef(m),lId=m.startsWith('l:')?m.slice(2):'',lst=lId&&clLst(lId),CP=clCampos(),lim=clAte(L),podem=L.filter(podeMsg).length;
 const X=q&&!m&&!at.length?S.cl.filter(c=>!c.ped&&clBusca(c,q)).slice(0,20):[],Fo=q&&!m&&!at.length?clFora().filter(c=>clBusca(c,q)).slice(0,20):[];
 const dH=new Date().getDate(),nv=c=>{const d=+c.nasc.slice(8,10);return d==dH?'Faz aniversário hoje':d<dH?`Fez aniversário dia ${d}`:`Faz aniversário dia ${d}`};
 const fld=c=>(m=='aniv'?[nv(c)]:[]).concat(CP.map(k=>k=='ult'?c.ped?clUlt(c):conqTx(c):k=='ped'?(c.ped?`${c.ped} pedido${c.ped>1?'s':''}`:''):k=='bairro'?esc(c.bairro):k=='cel'?esc(c.cel||''):k=='nasc'?(c.nasc&&m!='aniv'?'Aniv. '+rcDataBR(c.nasc).slice(0,5):''):k=='email'?esc(c.email||''):'')).concat(c.janela&&c.id<0&&!CP.includes('cel')?[esc(c.cel)]:[]).concat(c.janela&&JN_OBJ[c.janela.objetivo]&&c.id<0?[JN_OBJ[c.janela.objetivo]]:[]).filter(Boolean).join(' · ');
 const bt={sumidos:'Chamar de volta',aniv:'Mandar parabéns',top:'Agradecer',fieis:'Agradecer'}[m]||'Mandar mensagem';
 const msg=podem&&!SL.length&&m!='optout'?`<button class="btn p" data-clcamp>${I('zap','s')}${bt}</button>`:'',salva=at.length&&!SL.length?`<button class="btn s" data-clsalvarf>${I('list','s')}Salvar como lista</button>`:'';
 const head=m?`<div class="clmh">${bkB('data-clmodo=""','Clientes')}<div><b>${esc(M[0])}</b><small>${mil(L.length)} cliente${L.length==1?'':'s'}${m=='top'?' que mais gastaram':''}${podem!=L.length&&m!='optout'?` · ${mil(podem)} pode${podem==1?'':'m'} receber mensagem`:''}</small></div>${lst?`<button class="btn s ic" data-cllmenu="${lId}" aria-label="Opções da lista" title="Opções da lista">${I('dots','s')}</button>`:''}</div>`:'';
 const acts=m||at.length?[m=='optout'?`<button class="btn p" data-clpkopen="nomsg">${I('plus','s')}Marcar clientes</button>`:'',msg,salva].join(''):'';
 const chips=at.length?`<div class="clach">${at.map(k=>`<button class="chip on" data-clfx1="${k}">${esc(clFLabel(k,F))}${I('x','s')}</button>`).join('')}<button class="btn lk" data-clfclr>Limpar</button></div>`:'';
 const tds=CLI.tds(L),linha=L.length?`<div class="cjl"><button data-clitds class="${tds?'on':''}" aria-pressed="${!!tds}"><i>${I('check')}</i>${tds?'Desmarcar todos':'Selecionar todos'}</button>${m=='aniv'||m=='top'?'':`<button class="cjo2" data-clior="" aria-label="Ordem: ${ORD[ordDe(m)]}. Toque para mudar"><span>Ordem:</span> <b>${ORC[ordDe(m)]}</b>${I('chev')}</button>`}</div>`:'';
 const qts=!m&&(q||at.length)?`<p class="cjct">${pl(L.length)}${X.length?` e <b>${X.length}</b> a conquistar`:''}</p>`:'';
 const caixa=(c,h)=>h.replace('<div class="rcr ',`<div class="rcr ${SL.includes(c.id)?'clon ':''}`).replace('<button class="rco"',`<button class="cjx" data-clck="${c.id}" aria-pressed="${SL.includes(c.id)}" aria-label="Selecionar ${esc(c.nome)}"><i>${I('check')}</i></button><button class="rco"`);
 const vz=lst&&lst.tipo!='auto'&&!q&&!at.length?`<p class="sub">Lista vazia.</p><button class="btn p" data-claddl="${lId}">${I('plus','s')}Adicionar clientes</button>`:`<p class="sub">${q?`Ninguém com "${esc(q)}" ${m||at.length?'aqui':'no cadastro'}.`:'Nenhum cliente aqui.'}</p>${q&&(m||at.length)?'<button class="btn s" data-cltodosq>Procurar em todos os clientes</button>':''}`;
 return topo(m?'grupos':'')+head+busca(1,m?'Buscar neste grupo':'')+(m=='aniv'&&NIV.abas?NIV.abas():'')+chips+(lst&&lst.tipo=='auto'?`<p class="tiny cllauto">${I('filtro','s')}Automática: ${lst.F?clFAtivos(lst.F).map(k=>esc(clFLabel(k,lst.F))).join(' · '):'sem filtro ainda'} · <button class="btn lk" data-cleditf="${lId}">Editar filtro</button></p>${clDuvida(lst.F)}`:'')
  +(acts?`<div class="cja">${acts}</div>`:'')+qts+(SL.length?clSelBar():'')+linha
  +(L.length?`<section class="card rclist cnl">${L.slice(0,lim).map((c,i)=>caixa(c,clLinha(c,{i,modo:m,CP,fld}))).join('')}${clMaisBt(L,lim)}</section>`:X.length||Fo.length?'':card('',`<div class="clvz">${vz}</div>`))
  +(X.length?`<div class="cllh" style="margin-top:20px"><h2 class="clgh">Ainda não compraram</h2></div><section class="card rclist cnl">${X.map(c=>clLinha(c,{CP:[],fld:conqTx})).join('')}</section>`:'')
  +(Fo.length?`<div class="cllh" style="margin-top:20px"><h2 class="clgh">Fora da lista de clientes</h2></div>${foraLs(Fo)}`:'')
  +(m=='optout'?'<p class="tiny">Eles ficam de fora de toda mensagem em massa. Para tirar alguém daqui, toque em "Marcar clientes" e desmarque, ou ligue "Aceita receber promoções" no cadastro. Toda promoção já vai com "Se não quiser mais receber, responda SAIR": marque aqui quem responder.</p>':'')};
// ---------- cliente em linhas largas (celular); no computador continua a ficha inteira
const chg=(id,p)=>`data-crmaba="${esc(id)}|${p}"`;
CLI.ficha=(c,p,P)=>{if(!cel())return false;const id=esc(c.id),conq=!c.ped&&!c.soMkt&&!clFora().includes(c),fora=conq&&saiu(c);
 const sub=[clFora().includes(c)?CAD[c.cad][0]:P.k?segDef(P.k)[1]:conq&&!fora?'A conquistar':'',c.ped?clUlt(c).replace(/^C/,'c').replace(/^Ú/,'ú'):cad(c).replace(/^./,x=>x.toLowerCase())].filter(Boolean).join(' · ');
 if(!p){const ab=lembAb().filter(r=>crmIx().dono.get(r.id)===c),hj=ab.filter(r=>r.quando<=crmHoje());
  jan(c.nome||'Cliente',(sub[0]||'').toUpperCase()+sub.slice(1),`${c.ped?`<div class="cjk"><div><small>Total comprado</small><b>${brl(c.tot)}</b></div><div><small>Pedidos</small><b>${c.ped}</b></div><div><small>Por pedido</small><b>${brl(Math.round(c.tot/c.ped))}</b></div></div>`:''}<div class="am cjm">${P.wa?`<a class="az" href="${waCli(c.cel,conq&&podeMsg(c)?oi(c):'Oi, '+c.nome.split(' ')[0]+'!')}" data-crmwa="${id}">${I('zap')}<span>Enviar WhatsApp</span>${I('chev')}</a>`:''}${c.ped||c.compras.length?lin(chg(c.id,'prod'),'pedidos','Pedidos e produtos'):''}${lin(chg(c.id,'hist'),'list','Histórico','',hj.length?'Lembrete para hoje':ab.length?ab.length+' lembrete'+(ab.length==1?'':'s'):'')}${c.av?'':lin(chg(c.id,'dados'),'user','Cadastro')}${lin(chg(c.id,'anot'),'clock','Anotar ou lembrar')}${respBar(c)?lin(chg(c.id,'resp'),'edit','Respostas prontas'):''}${c.soMkt?'':lin(`data-negnova="${id}"`,'money','Abrir negociação')}${c.ped&&S.cl.includes(c)?lin(`data-clisel="${id}"`,'check','Selecionar cliente'):''}${fora?lin(`data-clivolta="${id}"`,'undo','Pôr em A conquistar'):conq?lin(`data-clitira="${id}"`,'x','Tirar deste grupo','Fornecedor, outro cadastro...'):''}</div>`);return true}
 const peds=()=>{const A=crmPeds(c),L=A.map((x,i)=>[x,i]).filter(([x])=>!x.m||c.soMkt).sort((a,b)=>a[0].em<b[0].em?1:-1);return L.length?`<h4>Pedidos</h4>${L.slice(0,40).map(([x,i])=>`<button class="cjd" data-clped="${id}|${i}"><span>${rcDataBR(String(x.em).slice(0,10))}<small>${esc(x.it.slice(0,2).join(', ')+(x.it.length>2?` e mais ${x.it.length-2}`:''))}</small></span><b>${brl(x.tot)}</b>${I('chev')}</button>`).join('')}<div style="height:16px"></div>`:''};
 const J={prod:['Pedidos e produtos',()=>peds()+P.prods()],hist:['Histórico',()=>`<div class="cja"><button class="btn s" data-crmnota="${id}">${I('edit','s')}Anotar</button><button class="btn s" data-crmlemb="${id}">${I('clock','s')}Lembrar</button></div>`+crmHist(c)],dados:['Cadastro',P.dados],resp:['Respostas prontas',()=>respBar(c)],anot:['Anotar ou lembrar',()=>`<div class="am cjm">${lin(`data-crmnota="${id}"`,'edit','Anotar','Fica no histórico, para toda a equipe')}${lin(`data-crmlemb="${id}"`,'clock','Lembrar','Aparece na fila no dia marcado')}</div>`]}[p];
 if(!J)return false;jan(J[0],c.nome,J[1](),{volta:chg(c.id,'')});return true};
// ---------- A conquistar: tem cadastro (ou perguntou) e ainda não comprou
const dias=iso=>Math.max(0,Math.round((recHoje()-Date.parse(iso+'T00:00:00Z'))/DIA)),ha=d=>d==0?'hoje':d==1?'ontem':'há '+(d<30?d+' dias':d<360?(n=>n+(n==1?' mês':' meses'))(Math.round(d/30.44)||1):(n=>n+(n==1?' ano':' anos'))(Math.round(d/365.25)||1));
const quando=c=>criado(c)||(c.av?crmDe(c).reduce((a,r)=>!a||r.em<a?r.em:a,'').slice(0,10):'');
const cad=c=>{const q=quando(c);return q?(c.av?'Perguntou ':'Cadastro ')+ha(dias(q)):'Sem data de cadastro'};
const saiu=c=>!!(S.rec||{})['q:'+c.id];
const conqTx=c=>saiu(c)?'Nunca comprou':`<em class="inf">A conquistar</em> ${cad(c).replace(/^./,x=>x.toLowerCase())}`;
const oi=c=>CLM.nunca[4].replace(/\{nome\}/g,(c.nome||'').trim().split(/\s+/)[0]||'tudo bem');
const pessoas=()=>S.cl.filter(c=>!c.ped&&!/^consumidor\b/i.test(c.nome||'')).concat([...crmIx().av.values()].filter(c=>crmDe(c).some(r=>r.tipo=='neg')));
const conqL=()=>pessoas().filter(c=>!saiu(c));
CLI.conta=()=>conqL().length;
CLI.conq=()=>{const T=pessoas(),sai=T.filter(saiu),vF=S._cliF&&sai.length,can=new Set((S.pedidos||[]).filter(p=>p.st==5&&!p.teste).map(p=>clNum(p.tel).slice(-8)).filter(x=>x.length==8));
 const por=c=>crmDe(c).some(r=>r.tipo=='neg')?'Perguntou e não comprou':can.has(clNum(c.cel).slice(-8))?'Pedido cancelado':c.janela?'Pegou o cupom da loja':'Só cadastro';
 const L=(vF?sai:T.filter(c=>!saiu(c))).map(c=>[c,quando(c)]).sort((a,b)=>a[1]<b[1]?1:a[1]>b[1]?-1:0).map(x=>x[0]),lim=clAte(L);
 const row=c=>{const id=esc(c.id);return `<div class="rcr"><button class="rco" data-clv="${id}"><span class="clav">${clIni(c.nome||'?')}</span><span class="t"><b>${esc(c.nome||'Sem nome')}</b><small><em class="inf">${por(c)}</em>${c.optout?' <em class="er">não quer mensagem</em>':''}</small><small>${cad(c)}${c.janela&&JN_OBJ[c.janela.objetivo]?' · '+JN_OBJ[c.janela.objetivo]:''}</small></span></button>${vF?`<button class="btn s" data-clivolta="${id}">Pôr de volta</button>`:(cel()?'':`<button class="btn s" data-clitira="${id}">Tirar</button>`)+(podeMsg(c)?`<a class="btn t ic" href="${waCli(c.cel,oi(c))}" data-crmwa="${id}" aria-label="WhatsApp de ${esc(c.nome)}" title="Abrir WhatsApp">${I('zap','s')}</a>`:'<span class="rclem"></span>')}</div>`};
 return `<div class="crmh"><div class="cllh"><h2 class="clgh">${vF?'Tirados de A conquistar':'A conquistar'}</h2>${sai.length?`<button class="btn lk" data-clifora>${vF?'Ver o grupo':`Tirados (${sai.length})`}${I('chev','s')}</button>`:''}</div><p class="cjp">${vF?'Não aparecem no grupo nem na mensagem dele. O cadastro continua guardado.':'Têm cadastro e ainda não compraram. Quem compra passa sozinho para Clientes.'}</p>${L.length?`<section class="card rclist cnl cjc">${L.slice(0,lim).map(row).join('')}${clMaisBt(L,lim)}</section>`:card('','<div class="clvz"><p class="sub" style="margin:0">Ninguém aqui agora.</p></div>')}</div>`};
const grava=()=>window.__painelReal?.conferirMudancas?.();
// ---------- toques
CLI.clica=(d,t)=>{
 if(d.clitab!==undefined){const k=d.clitab;Object.assign(S,{clTab:k=='carr'?'':k,clModo:k=='carr'?'carr':'',clQ:'',clF:{},clSel:null,clMais:0,_editL:null,nivSeg:''});render();rolTo(0);return true}
 if(d.go=='clientes')S.clTab='';
 if(d.clifab!==undefined){S._editL=null;fNovo(S.clF);return true}
 if(d.clifv!==undefined){fAbre();return true}
 if(d.clifw){fSub(d.clifw);return true}
 if(d.clitds!==undefined||d.clsa=='all'){const L=clLista(),ids=L.map(c=>c.id),I2=new Set(ids),A=S.clSel||[],R=CLI.tds(L)?A.filter(x=>!I2.has(x)):[...new Set([...A,...ids])];S.clSel=R.length?R:null;render();return true} // soma e tira só os que estão na tela: quem foi marcado em outra busca fica

 if(d.clck){const id=+d.clck,A=S.clSel||[];S.clSel=A.includes(id)?A.filter(x=>x!=id):[...A,id];if(!S.clSel.length)S.clSel=null;render();return true}
 if(d.clior!==undefined){if(d.clior){S.clOrd=d.clior;S.clMais=0;closeSheet();render()}else jan('Ordem','Clientes',`<div role="radiogroup" aria-label="Ordem">${Object.entries(ORD).map(([k,l])=>{const on=ordDe(S.clModo||'')==k;return `<button class="cjr ${on?'on':''}" role="radio" aria-checked="${on}" data-clior="${k}"><i></i>${l}</button>`}).join('')}</div>`);return true}
 if(d.clifo){D.o=d.clifo;document.querySelectorAll('#layer [data-clifo]').forEach(b=>{const on=b.dataset.clifo==D.o;b.classList.toggle('on',on);b.setAttribute('aria-checked',on)});return true}
 if(d.clifp!==undefined){const x=PER.find(p=>p[0]==d.clifp),y=$('#layer .sheet>div').scrollTop;D.F=x?{...D.F,...LIMPA,...x[2]}:{};fAbre();$('#layer .sheet>div').scrollTop=y;return true}
 if(d.clifok!==undefined){if(eLst()){if(!clFAtivos(D.F).length)return toast('Escolha pelo menos um filtro'),true;S.clF=D.F;closeSheet();return clCrmClick(t,{clsalvarf:''})}
  S.clF=D.F;if(D.o!=ordDe(S.clModo||''))S.clOrd=D.o;S.clMais=0;S.clSel=null;closeSheet();render();rolTo(0);return true}
 // lista automática feita aqui guarda só quem já comprou, como na tela
 if(d.clsalv2=='auto'&&!S.clF?.nunca&&!(S.clF?.pmin>0)){S.clF={...S.clF,pmin:1};return false}
 if(d.clisel){const c=crmCli(d.clisel);closeSheet();if(crmTela())go('clientes');if(S.clModo&&!clLista().includes(c))S.clModo='';S.clTab='';S.clSel=[...new Set([...(S.clSel||[]),c.id])];render();return true}
 if(d.clifora!==undefined){S._cliF=!S._cliF;S.clMais=0;render();return true}
 if(d.clitira){const c=crmCli(d.clitira);if(!c)return true;jan('Tirar deste grupo',c.nome,`<p class="cjp" style="margin:0">O que é este cadastro? Nada é apagado, e dá para pôr de volta.</p><div class="am cjm">${c.av?'':lin(`data-clicad="${esc(c.id)}|forn"`,'estoque','Fornecedor','Sai das listas e das mensagens')+lin(`data-clicad="${esc(c.id)}|uso"`,'pdv','Despesa ou uso interno','Sai das listas e das mensagens')}${lin(`data-clitirok="${esc(c.id)}"`,'x','Outro motivo','Só sai deste grupo. Continua na busca')}</div>`,cel()?{volta:`data-clv="${esc(c.id)}"`}:{});return true}
 if(d.clicad){const [id,v]=d.clicad.split('|'),c=crmCli(id);closeSheet();clCadPoe(c,v);grava();return true}
 if(d.clitirok){recSet('q:'+d.clitirok,crmHoje());closeSheet();toast('Fora de A conquistar');render();grava();return true}
 if(d.clivolta){recSet('q:'+d.clivolta,null);closeSheet();toast('De volta em A conquistar');render();grava();return true}
 return false};
if(crmTela()||/^#clientes/.test(location.hash))render();
})();
