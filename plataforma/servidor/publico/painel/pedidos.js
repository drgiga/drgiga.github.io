/* PEDIDOS no padrão da tela de Clientes (desenho aceito pelo Fernando em 01/01/2027, 18h55; "coloque esse padrão" às 20h13): bolinha azul de filtrar dentro
   da busca, três pontinhos no quadrado azul clarinho, janela do filtro com Voltar e, nas listas grandes, "Selecionar todos" e "Ordem" na mesma linha.
   A página chama por PED {ord, arr, jan} e empresta as funções em PED.p. Usa os estilos .cj* de clientes.js: sem ele, ou sem este arquivo, fica a tela antiga. */
(() => {
"use strict";
const PED=window.__painel.PED,{$,CLI,I,S,PTT,inTab,pNaTela,pedBase,pedMatch,pBusca,pGrupos,pMix,pOlSo,pTds,render,rolTo,rolY,sheet}=PED.p(),CAL=window.__painel.CAL;
if(!CLI.tela)return;
const st=document.createElement('style');st.textContent=`.pxsearch:has([data-pfopen]){min-height:54px;border-radius:28px;padding:5px 6px 5px 17px}.pxsearch .pfbtn[data-pfopen],.pxsearch .pfbtn.on[data-pfopen]{width:44px;height:44px;padding:0;border-radius:50%;background:#1d4ed8;color:#fff;box-shadow:none}.pfbtn[data-pfopen] .i{width:23px;height:23px;color:#fff;stroke-width:2}
.pxsearch .pfbtn[data-pfopen] .pfn{top:-6px;right:-5px;min-width:22px;height:22px;box-sizing:border-box;padding:0;border:2px solid #fff;border-radius:11px;background:#16161a;font:700 12px/18px Inter,sans-serif;text-align:center}
.nv-b.ic[data-pdmenu]{background:#e3ecff;color:#1d4ed8;box-shadow:none}.nv-b.ic[data-pdmenu]:hover{background:#d3e0ff}.nv-b.ic[data-pdmenu] .i{width:24px;height:24px;color:#1d4ed8}.nv-bl>.nv-b.ic[data-pdmenu]{width:54px;height:54px;border-radius:17px}
.nv-top.jt .pxsearch:has([data-pfopen]){min-height:48px;padding:3px 4px 3px 16px}.nv-top.jt .pfbtn[data-pfopen],.nv-top.jt .pfbtn.on[data-pfopen]{width:40px;height:40px}.nv-top.jt .nv-b.ic[data-pdmenu]{width:48px;height:48px;border-radius:15px}
.pdl{position:relative;display:flex;align-items:center;justify-content:space-between;gap:8px;min-height:44px;margin:8px 0 2px}.pdl .pckh{display:flex;align-items:center;gap:11px;width:auto;height:44px;margin:0;padding:0 8px 0 12px;font:600 15px Inter,sans-serif;color:#1d4ed8;white-space:nowrap}.pdq{padding-left:4px;font:500 14.5px Inter,sans-serif;color:#3f3f47}.nv-g .pckh{font-size:14.5px}
.pdo{display:flex;align-items:center;gap:5px;min-height:44px;margin-left:auto;padding:0 2px;border:0;background:none;font:450 15px Inter,sans-serif;color:#5b5b64;white-space:nowrap;cursor:pointer}.pdo b{font-weight:650;color:#16161a}.pdo .i{width:17px;height:17px;transform:rotate(90deg)}
.pdm{position:absolute;right:0;top:46px;z-index:30;width:222px;padding:6px 0;border-radius:16px;background:#fff;box-shadow:0 12px 34px #00000038,0 0 0 1px #e0e0e6}.pdm button{display:flex;align-items:center;justify-content:space-between;width:100%;min-height:48px;padding:0 16px;border:0;background:none;font:450 16px Inter,sans-serif;color:#16161a;text-align:left;cursor:pointer}.pdm button+button{border-top:1px solid #ededf1}.pdm .on{font-weight:700;color:#1d4ed8}.pdm .i{width:19px;height:19px;stroke-width:2.6}
@media(max-width:350px){.pdo span{display:none}.nv-g .pckh{font-size:13.5px;gap:8px;padding-right:4px}.pbk-h button{padding:0 4px;font-size:12.5px}}
.pdf.pfbody{padding-top:14px}.pdf .pfb,.pdf .pfl{border-radius:0;box-shadow:none;padding:0}.pdf .pfb{margin:0 0 18px}.pdf .pfb h4{font-size:13.5px;color:#5b5b64;margin:0 0 8px}.pdf .pfc{gap:8px}.pdf .pfl .pfc{margin:2px 0 14px}.pdf .pfl>button{padding:0;border-top:1px solid #ededf1;font-size:16px}
.sheet .pdf .chip.pfo{min-height:44px;padding:0 15px;border-radius:22px;box-shadow:0 0 0 1px #dcdce2 inset;font-size:14.5px;color:#16161a}.sheet .pdf .chip.pfo.on{background:#16161a;color:#fff;box-shadow:none}.pdf .pfo.on small{color:#d5d5da}.sh .pdz{flex:none;min-height:44px;padding:0 4px 0 10px;border:0;background:none;font:600 15.5px Inter,sans-serif;color:#1d4ed8;cursor:pointer}
.sheet .sfoot:has(.cjo) .pfgo{min-height:50px;border-radius:14px;justify-content:center;font-size:16px}`;document.head.append(st);

// ---------- ordem: só nas listas grandes (Concluídos, Vendas do Olist, Todos os pedidos e resultado de busca). As etapas em andamento seguem por grupo.
const ORD={novo:'Mais novo',ant:'Mais antigo',valor:'Maior valor'},qual=()=>ORD[S.pOrd]?S.pOrd:'novo',vale=k=>['f','todos'].includes(k);
const poe=L=>{const o=qual();return o=='ant'?[...L].reverse():o=='valor'?[...L].sort((a,b)=>b.tot-a.tot):L}; // a lista já chega do mais novo para o mais antigo
let ab=false; // menu da ordem aberto: fica aberto quando os pedidos novos redesenham a tela
const menu=()=>`<div class="pdm" role="menu" aria-label="Ordem">${Object.entries(ORD).map(([k,l])=>`<button role="menuitemradio" aria-checked="${k==qual()}" class="${k==qual()?'on':''}" data-pdok="${k}">${l}${k==qual()?I('check'):''}</button>`).join('')}</div>`;
PED.ord=(k,L)=>{if(!vale(k))return null;const o=qual(),A=poe(L),m=pTds(A,'a lista');
 // por valor não há datas: o de maior valor tem que ser o primeiro. Nas outras, o que trava continua em cima
 let G=[['',A]];if(o!='valor'){const g=pGrupos(k,A);G=o=='ant'?[g[0],...g.slice(1).reverse()]:g}
 const n=L.length,esq=m?`${m}${m.includes('checked ')?'Desmarcar todos':'Selecionar todos'}</label>`:`<span class="pdq">${n} ${pOlSo()?'venda':'pedido'}${n==1?'':'s'}</span>`;
 return {G,h:`<div class="pdl">${esq}<button class="pdo" data-pdord aria-haspopup="menu" aria-expanded="${ab}" aria-label="Ordem: ${ORD[o]}. Toque para mudar"><span>Ordem:</span> <b>${ORD[o]}</b>${I('chev')}</button>${ab?menu():''}</div>`}};
// a planilha sai na ordem da tela
PED.arr=L=>vale(pBusca()?'todos':S.ofil)?poe(L):L;
// trocar de etapa desmarca, como já era entre site e Olist: marcado que saiu da tela não pode ser mudado nem excluído sem ninguém ver
document.addEventListener('click',e=>{const b=e.target.closest?.('[data-ofil],[data-pver],#side [data-go],#bot [data-go]'),k=b?.dataset.ofil;if(b&&(!k||k!=S.ofil||pBusca())){S.psel={};S.pselOn=false}},true);
const fecha=()=>{ab=false;$('.pdm')?.remove();$('.pdo')?.setAttribute('aria-expanded','false')};
document.addEventListener('click',e=>{const b=e.target.closest?.('[data-pdord]'),o=e.target.closest?.('[data-pdok]');
 if(o){e.preventDefault();e.stopPropagation();ab=false;S.pOrd=o.dataset.pdok;S.pLim=0;const y=rolY();render();rolTo(y);$('.pdo')?.focus({preventScroll:true});return}
 if(b){e.stopPropagation();if(ab)return fecha();ab=true;b.setAttribute('aria-expanded','true');b.insertAdjacentHTML('afterend',menu());return}
 if(ab){fecha();if(e.target.closest?.('.pcard')){e.preventDefault();e.stopPropagation()}}},true); // tocar fora só fecha: não abre o pedido que está embaixo
document.addEventListener('keydown',e=>{if(ab&&e.key=='Escape'){e.stopPropagation();fecha();$('.pdo')?.focus({preventScroll:true})}},true);

const onde=()=>pOlSo()?'Vendas do Olist':S.ofil=='ts'?'Pedidos de teste':pMix()?'Site e Olist':'Pedidos do site';
// ---------- janela do filtro: a mesma de sempre por dentro, com o quadradinho de voltar, "Limpar" no alto e os dois botões iguais embaixo
PED.jan=(t,corpo,pe)=>{const ver=(/<button class="btn p pfgo"[\s\S]*?<\/button>/.exec(pe)||[''])[0],lim=pe.includes('data-pfreset');
 sheet(t,corpo.replace('sbody pfbody','sbody pfbody cjn pdf'),`<button class="cjo" data-close>Voltar</button>${ver}`);
 $('#layer .sh').innerHTML=`<button class="cjb" data-close aria-label="Voltar">${I('back')}</button><div class="cjh"><h2>${t}</h2><small>${onde()}</small></div>${lim?'<button class="pdz" data-pfreset>Limpar</button>':''}`;
 const p=$('#layer .pdf .pfc'),on=!S._pfd.per;p?.insertAdjacentHTML('beforeend',`<button class="chip pfo ${on?'on':''}" data-pfk="per|" aria-pressed="${on}">Sem filtro</button>`);
 // com o calendário, as datas ficam no próprio botão e os dois campos saem
 if(CAL.tx){$('#pfDe')?.closest('.g2').remove();const b=$('#layer [data-pfk="per|datas"]');if(b&&S._pfd.per=='datas')b.lastChild.textContent=CAL.tx(S._pfd.de,S._pfd.ate)}};
CAL.t['[data-pfk="per|datas"]']=()=>{const F=S._pfd,com=(de,ate)=>({...F,per:de||ate?'datas':'',de,ate});return {onde:onde(),de:F.per=='datas'?F.de:'',ate:F.per=='datas'?F.ate:'',max:new Date(Date.now()-new Date().getTimezoneOffset()*6e4).toISOString().slice(0,10),
 conta:(de,ate)=>{const G=com(de,ate),n=pedBase().filter(p=>(PTT[S.ofil]?pNaTela(p):inTab(p,'todos'))&&pedMatch(p,G)).length;return n?`Ver ${n} pedido${n>1?'s':''}`:'Nenhum pedido'},
 ok:(de,ate)=>{S._pfd=com(de,ate);$('#layer [data-pfok]').click()}}};
})();
