/* ATALHOS, o botão do meio da barra de baixo no celular (Fernando, 01/01/2027: "coisas que o cliente pede rápido"): Produtos e Categorias abrem o
   Compartilhar, Cupom manda com um toque e Estoque busca pelo nome ou pelo código de barras, com preço, sabores e "Enviar ao cliente".
   O PDV Olist saiu daqui a pedido dele. Venda digitada é ideia para depois: entra como mais um quadrado em ITENS.
   Só lê e compartilha: nada aqui muda estoque, preço ou cupom. Sem este arquivo, a janela "Criar" antiga continua. */
(() => {
"use strict";
const ATL=window.__painel.ATL,{$,I,S,acharTodos,brl,camAchou,closeSheet,esc,fotoK,go,pN,prodTem,recLoc,scanSheet,shareSheet,sheet,stk,toast}=ATL.p();
const svg=d=>`<svg class="i" viewBox="0 0 24 24">${d}</svg>`;
const st=document.createElement('style');st.textContent=`.atg{display:grid;grid-template-columns:1fr 1fr;gap:10px;padding:16px}.atg button{border:0;background:#fff;border-radius:14px;box-shadow:0 0 0 1px var(--line) inset;padding:14px;min-height:124px;display:flex;flex-direction:column;align-items:flex-start;gap:10px;text-align:left;font:inherit;color:inherit;cursor:pointer}.atg button:active{background:#ececef}.atg i{width:44px;height:44px;border-radius:13px;background:#d904290d;color:#d90429;display:grid;place-items:center}.atg i svg{width:23px;height:23px}.atg b{display:block;font-size:15px}.atg small{display:block;font-size:13px;color:var(--ink2);margin-top:3px;line-height:1.3}
.atw{padding:14px 16px 16px}.atb{display:flex;gap:8px;margin-bottom:12px}.atb label{flex:1;min-width:0;display:flex;align-items:center;gap:10px;height:52px;box-sizing:border-box;border-radius:26px;background:#fff;box-shadow:0 0 0 1px #d5d5dc inset;padding:0 16px}.atb label:focus-within{box-shadow:0 0 0 2px #1d4ed8 inset}.atb label svg{width:20px;height:20px;flex:none}.atb input{flex:1;min-width:0;border:0;outline:0;background:none;font:500 16px Inter,sans-serif;color:#16161a;height:48px}.atb button{width:52px;height:52px;flex:none;border:0;border-radius:16px;background:#fff;box-shadow:0 0 0 1px #d5d5dc inset;display:grid;place-items:center;color:#16161a;cursor:pointer}.atb button svg{width:26px;height:26px}
.atc{background:#fff;border-radius:16px;box-shadow:0 0 0 1px var(--line) inset;padding:14px}.atc+.atc{margin-top:12px}.ath{display:flex;gap:12px;align-items:center}.ath img{width:54px;height:54px;object-fit:contain;border-radius:10px;flex:none}.ath p{margin:0;min-width:0;overflow-wrap:anywhere}.ath b{display:block;font-size:15px;line-height:1.3}.ath span{display:block;font-size:14px;color:var(--ink2);margin-top:3px}.ath strong{color:#16161a;font-size:15px}
.atv{display:flex;flex-wrap:wrap;gap:6px;margin-top:12px}.atv span{background:#f2f2f5;border-radius:9px;padding:6px 10px;font-size:13.5px;max-width:100%;box-sizing:border-box}.atv .z{color:#a11;background:#fdf0f0}.atv .ach{background:#fff3cf;box-shadow:0 0 0 2px #f0b429 inset}.atf{display:flex;align-items:center;justify-content:space-between;gap:10px;margin-top:13px;font-size:14px}.atf .btn,.atk .btn{min-height:44px;padding:0 15px;font-size:14.5px;flex:none}.atn{margin:10px 2px;color:var(--ink2);font-size:14.5px;line-height:1.4}
.atk{background:#fff;border-radius:14px;box-shadow:0 0 0 1px var(--line) inset;margin-bottom:12px}.atk>div{display:flex;align-items:center;gap:10px;padding:12px 14px;min-height:64px;box-sizing:border-box}.atk>div+div{border-top:1px solid var(--line2)}.atk p{flex:1;min-width:0;margin:0;overflow-wrap:anywhere}.atk b{display:block;font-size:15.5px}.atk small{font-size:13px;color:var(--ink2)}.atw>.btn{width:100%;min-height:48px;justify-content:center;font-size:15px}`;document.head.append(st);

const ITENS=[['produtos','Produtos','Mandar para o cliente',I('produtos')],['categorias','Categorias','Mandar para o cliente',svg('<rect x="4" y="4" width="6.5" height="6.5" rx="1.5"/><rect x="13.5" y="4" width="6.5" height="6.5" rx="1.5"/><rect x="4" y="13.5" width="6.5" height="6.5" rx="1.5"/><rect x="13.5" y="13.5" width="6.5" height="6.5" rx="1.5"/>')],
 ['cupom','Cupom','Mandar um desconto',I('pct')],['estoque','Estoque','Digitar ou ler o código',I('box')]];
const VOLTA='<button class="btn s" data-atl="abre">Voltar</button>'; // a página leva este botão para o alto da janela
ATL.n='Atalhos';ATL.i=svg('<path d="M13 2.5L4.5 13.5H11l-1 8 8.5-11H12z"/>');
ATL.abre=()=>sheet('Atalhos',`<div class="atg">${ITENS.map(([k,t,d,ic])=>`<button data-atl="${k}"><i>${ic}</i><span><b>${t}</b><small>${d}</small></span></button>`).join('')}</div>`);

// ---------- cupom: só o que o cliente consegue usar agora; o resto fica na tela de Cupons
function cupom(){const hoje=recLoc(Date.now()),L=S.cupons.map((c,i)=>[c,i]).filter(([c])=>c.on&&!(c._cfg?.validade&&c._cfg.validade<hoje)),novo=c=>S.real&&(!c._cfg||c._cfg.ativo===false);
 sheet('Mandar cupom',`<div class="atw">${L.length?`<div class="atk">${L.map(([c,i])=>`<div><p><b>${esc(c.c)}</b><small>${esc([c.tipo,c.regra!='Todos os clientes'?c.regra:'',c.ate?'até '+c.ate:''].filter(Boolean).join(' · '))}</small></p>${novo(c)?'<small>Falta publicar</small>':`<button class="btn go" data-sh="cup" data-key="${i}" aria-label="Enviar o cupom ${esc(c.c)}">${I('compartilhar','s')}Enviar</button>`}</div>`).join('')}</div>`:'<p class="atn">Nenhum cupom ligado agora.</p>'}<button class="btn s" data-act="novoCupom">${I('plus','s')}Criar cupom novo</button></div>`,VOLTA)}

// ---------- estoque: digitando ou pelo código, a mesma tela
const LIM=15;let lidos=null; // lidos: o que a câmera achou, [[produto, variação]]
// Sabor escondido da loja não existe para o cliente: aparece com o número, marcado, e não entra na conta de "em estoque"
const fora=(p,v)=>(p.vh||[]).includes(v[0]),vende=p=>p.v?p.v.reduce((a,v)=>a+(fora(p,v)?0:v[1]),0):stk(p);
function cartao(p,ach){const pr=p.pp||p.pr,t=vende(p);
 return`<section class="atc"><div class="ath"><img src="${fotoK(p.k)}" alt="" loading="lazy"><p><b>${esc(pN(p))}</b><span>${p.pp?`<s>${brl(p.pr)}</s> `:''}<strong>${brl(pr)}</strong>${S.pix?` · Pix ${brl(Math.round(pr*(1-S.pix/100)))}`:''}</span></p></div>${p.v?`<div class="atv">${p.v.map((v,i)=>{const a=p.vpr?.[i]??(p.va?.[i]?pr+p.va[i]:0);return`<span class="${v[1]>0?'':'z'}${ach.includes(i)?' ach':''}">${esc(v[0])}${a&&a!=pr?` (${brl(a)})`:''} <b>${v[1]>0?v[1]:'esgotado'}</b>${fora(p,v)?' · fora do site':''}</span>`}).join('')}</div>`:''}
 <div class="atf"><span>${t>0?`<b>${t}</b> em estoque`:'<b>Esgotado</b>'}</span>${p.site?`<button class="btn go" data-sh="p" data-key="${esc(p.sku)}">${I('compartilhar','s')}Enviar ao cliente</button>`:'<small>Fora do site</small>'}</div></section>`}
function lista(){const q=($('#atq')?.value||'').trim();
 if(lidos){const P=[...new Set(lidos.map(x=>x[0]))];return(lidos.length>1?'<p class="atn">Este código está em mais de um item. Confira qual é.</p>':'')+P.map(p=>cartao(p,lidos.filter(x=>x[0]==p).map(x=>x[1]))).join('')}
 if(!q)return'<p class="atn">Digite o nome do produto ou toque no leitor ao lado.</p>';
 const L=S.produtos.filter(p=>prodTem(p,q)).sort((a,b)=>(vende(b)>0)-(vende(a)>0));
 return L.length?L.slice(0,LIM).map(p=>cartao(p,[])).join('')+(L.length>LIM?`<p class="atn">Mais ${L.length-LIM}. Escreva mais do nome para achar.</p>`:''):'<p class="atn">Nenhum produto com esse nome.</p>'}
function estoque(R,q=''){lidos=R||null;
 sheet('Ver estoque',`<div class="atw"><div class="atb"><label>${I('search')}<input id="atq" value="${esc(q)}" placeholder="Nome ou SKU" aria-label="Buscar produto no estoque" autocomplete="off" enterkeyhint="search"></label><button data-atl="ler" aria-label="Ler código de barras">${I('bar')}</button></div><div id="atr"></div></div>`,VOLTA);$('#atr').innerHTML=lista();
 if(!R&&!q)$('#atq').focus()} // no toque, para o teclado do iPhone abrir junto
function leu(c){const R=acharTodos(c);if(!R.length){camAchou(c,[]);return false}
 try{navigator.vibrate?.(60)}catch(e){}closeSheet();estoque(R);return R.length<2}

document.addEventListener('input',e=>{if(e.target.id!='atq')return;lidos=null;$('#atr').innerHTML=lista()});
document.addEventListener('keydown',e=>{if(e.target.id=='atq'&&e.key=='Enter')e.target.blur()});
// O que abre a partir daqui (enviar, criar cupom, câmera) ganha a setinha de voltar para a janela de onde saiu, com a busca do jeito que estava
let volta=null;
function seta(f){const h=$('#layer .sh');if(!h||$('#layer .atw')||h.querySelector('.shbk'))return;volta=f;h.insertAdjacentHTML('afterbegin',`<button class="btn t ic shbk" data-atl="volta" aria-label="Voltar">${I('back')}</button>`)}
document.addEventListener('click',e=>{const t=e.target,b=t.closest?.('[data-atl]'),k=b?.dataset.atl,de=t.closest?.('.atw');
 // a página já trocou a janela quando este toque chega aqui; a busca antiga continua no pedaço que saiu da tela
 const volto=()=>{const q=de.querySelector('#atq');if(!q)return cupom;const R=lidos,v=q.value;return()=>estoque(R,v)};
 if(!k){if(de&&t.closest('[data-sh],[data-act="novoCupom"]'))seta(volto());return}
 if(k=='abre')ATL.abre();else if(k=='volta')fecha(volta);else if(k=='cupom')cupom();else if(k=='estoque')estoque();else if(k=='ler'){const f=volto();scanSheet('busca',leu);seta(f)}
 else{S.share.tab=k;closeSheet();go('compartilhar')}});
const fecha=f=>{closeSheet();f?.()}; // fechar antes desliga a câmera
})();
