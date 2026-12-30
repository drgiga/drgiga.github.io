/* Janelas do Início (Fernando, 30/12): de onde são as vendas e os prazos do vermelho. Ficam fora da página para ela não passar do limite de peso;
   a página chama por INI {ror, cfg, ok} e empresta as funções em INI.p. */
(() => {
"use strict";
const INI=window.__painel.INI,{I,S,ROR,closeSheet,esc,horLoja,iniCfg,iniRor,recSet,render,sheet,toast}=INI.p();
function iniRorSheet(){const D={todas:'Site, presencial e digitadas. Marketplace fica fora',Site:'Pedidos feitos na loja online. Lançou no Olist depois, conta uma vez só',PDV:'Vendas do PDV do Olist, dos últimos 60 dias',Olist:'Lançadas à mão no Olist, dos últimos 60 dias',mkt:'Mercado Livre, Shopee e parecidos'};
 sheet('Vendas de onde?',`<div class="sbody"><div class="am">${ROR.concat((S.pedOl||[]).some(p=>p.mkt)?[['mkt','Marketplace']]:[]).map(([k,l])=>`<button class="am-i ${iniRor()==k?'on':''}" data-iror="${k}" aria-pressed="${iniRor()==k}"><span>${l}<small>${D[k]}</small></span>${iniRor()==k?I('check','s'):''}</button>`).join('')}</div></div>`)}
// prazos do vermelho: Configurar > Página inicial
function iniCfgSheet(){const c=iniCfg(),s=(k,l,o,f)=>`<label class="f">${l}<select class="in" data-inip="${k}">${o.map(n=>`<option value="${n}" ${c[k]==n?'selected':''}>${f(n)}</option>`).join('')}</select></label>`,H=n=>n<60?n+' minutos':n/60+(n==60?' hora':' horas'),m=[30,60,120,180,240,480,1440];
 sheet('Página inicial',`<div class="sbody"><p class="sub" style="margin:0 0 12px">Depois deste tempo parado, o pedido fica em vermelho no Início.</p>${s('sep','Pago, esperando separar',m,H)}${s('mon','Separando',m,H)}${s('rua','Saiu para entrega',m,H)}${s('ret','Pronto para retirar',m,H)}<p class="tiny" style="margin:0 0 14px">${horLoja(S.loja.hor)?`Conta só com a loja aberta: ${esc(S.loja.hor)}.`:'Não entendi o horário em Dados da loja, então conta o dia todo. Escreva como: Seg a sex 10h às 20h · Sáb 10h às 14h.'}</p>${s('zap','Combinado no WhatsApp, sem pagar',[2,6,12,24,48,72],n=>n+' horas corridas')}</div>`,`<span style="flex:1"></span><button class="btn p" data-inicfgok>Salvar</button>`)}
function iniOk(){const o={};document.querySelectorAll('#layer [data-inip]').forEach(e=>{o[e.dataset.inip]=+e.value});recSet('cfg',{...((S.rec||{}).cfg||{}),ini:o});closeSheet();toast('Prazos salvos');render()}
Object.assign(INI,{ror:iniRorSheet,cfg:iniCfgSheet,ok:iniOk});
})();
