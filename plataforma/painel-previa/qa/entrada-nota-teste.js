const {chromium}=require('playwright');const fs=require('fs');
// uso: node entrada-nota-teste.js <index.html da prévia> <pasta p/ imagens>
const F=process.argv[2]||'/home/user/vt/index.html',OUT=process.argv[3]||'/tmp';
(async()=>{const b=await chromium.launch();const errs=[];const R=[];const ok=(c,m)=>R.push((c?'OK ':'FALHA ')+m);
for(const [nm,vp] of [['cel',{width:390,height:844,isMobile:true,hasTouch:true}],['pc',{width:1366,height:900}]]){
 const pg=await b.newPage({viewport:{width:vp.width,height:vp.height},isMobile:vp.isMobile,hasTouch:vp.hasTouch,deviceScaleFactor:nm=='cel'?2:1});
 pg.on('pageerror',e=>errs.push(nm+': '+e.message));
 const w=(n=300)=>pg.waitForTimeout(n),sh=k=>pg.screenshot({path:`${OUT}/${nm}-${k}.png`});
 const title=()=>pg.getAttribute('#layer [role=dialog]','aria-label').catch(()=>null);
 const st=(sku,v)=>pg.evaluate(([s,v])=>{const p=__qa.S.produtos.find(x=>x.sku==s);return p.v?p.v[v][1]:p.st},[sku,v]);
 await pg.goto('file://'+F);await w();
 await pg.evaluate(()=>{go('produtos');__qa.S.pview='estoque';render()});await w();
 await pg.click('[data-nfentrada]');await w();ok(await title()=='Dar entrada',nm+' botão Dar entrada abre escolha');await sh('0-dar-entrada');
 await pg.click('[data-nfstart]');await w();ok(await title()=='Entrada por nota',nm+' abre Entrada por nota');await sh('1-inicio');
 // XML de verdade pelo campo de arquivo
 const xml=await pg.evaluate(()=>nfExemploXml());fs.writeFileSync('/tmp/nota-exemplo.xml',xml);
 const c0=await st('BYO10',3),k0=await st('BYO10',7),l0=await st('BYO18',0),cu0=await pg.evaluate(()=>__qa.S.produtos.find(p=>p.sku=='BYO10').custo);
 await pg.setInputFiles('#nfFile','/tmp/nota-exemplo.xml');await w(500);
 ok(await title()=='Conferir a nota',nm+' XML lido abre a conferência');
 ok(await pg.locator('.nfi').count()==6,nm+' 6 itens da nota');
 ok(await pg.locator('.nfi.pend').count()==2,nm+' 2 itens sem ligação (sem código)');
 ok(await pg.isDisabled('[data-nfok]'),nm+' Dar entrada travado enquanto falta ligar');
 ok(await pg.inputValue('[data-nfq="4"]')=='12'&&await pg.inputValue('[data-nfc="4"]')=='52,00',nm+' caixa c/12 vira 12 un. a R$ 52,00');
 ok((await pg.textContent('.nfi >> nth=4')).includes('CX com 12'),nm+' mostra que veio por caixa');
 ok((await pg.textContent('.nfi >> nth=2')).includes('sem código de barras'),nm+' item sem código explica');
 await sh('2-conferir');
 // vencimento perto
 await pg.click('[data-nflig="2"]');await w();ok(await title()=='Ligar a um produto',nm+' abre ligar produto');
 await pg.fill('#nfpQ','cookies');await w();ok(await pg.locator('[data-nfpick]').count()==1,nm+' busca acha o sabor');await sh('3-ligar');
 await pg.click('[data-nfpick="BYO10|7"]');await w();ok(await title()=='Conferir a nota'&&await pg.locator('.nfi.pend').count()==1,nm+' ligado volta à conferência');
 ok((await pg.textContent('.nfi >> nth=2')).includes('dias'),nm+' alerta de validade perto');
 await pg.click('[data-nfign="5"]');await w();ok(!(await pg.isDisabled('[data-nfok]')),nm+' ignorar libera Dar entrada');
 await pg.fill('[data-nfq="0"]','5');await w();ok((await pg.textContent('[data-nfm="0"]')).includes(`${c0} → ${c0+5}`),nm+' muda qtd e atualiza a conta');
 await sh('4-pronto');
 await pg.click('[data-nfok]');await w();ok(await title()=='Confirmar entrada',nm+' confirmação antes de lançar');
 ok(await pg.locator('.sheet .pvr').count()==5,nm+' confirmação lista 5 itens');await sh('5-confirmar');
 await pg.click('[data-nfgo]');await w();
 ok(await st('BYO10',3)==c0+5&&await st('BYO10',7)==k0+3&&await st('BYO18',0)==l0+12,nm+' estoque somado (chocolate +5, cookies +3, lipo +12)');
 const cu1=await pg.evaluate(()=>__qa.S.produtos.find(p=>p.sku=='BYO10').custo);ok(cu1!==cu0,nm+' custo médio atualizado ('+cu0+'→'+cu1+')');
 ok(await pg.evaluate(()=>__qa.S.hist[0].o.includes('Entrada nota 48213')),nm+' histórico registra');
 // mesma nota de novo
 await pg.evaluate(()=>nfStart());await w();await sh('6-historico');await pg.click('[data-nfex]');await w();ok(await title()=='Essa nota já entrou',nm+' bloqueia nota repetida');
 await pg.click('[data-nfver]');await w();await sh('7-nota');await pg.click('[data-nfdesf]');await w();ok(await title()=='Desfazer a entrada?',nm+' desfazer pede confirmação');
 await pg.click('[data-nfdesfok]');await w();ok(await st('BYO10',3)==c0&&await st('BYO18',0)==l0,nm+' desfazer volta o estoque');
 ok(await pg.evaluate(()=>__qa.S.produtos.find(p=>p.sku=='BYO10').custo)===cu0,nm+' desfazer volta o custo');
 // ligação lembrada
 await pg.evaluate(()=>nfStart());await w();await pg.click('[data-nfex]');await w();ok(await pg.locator('.nfi.pend').count()==1&&(await pg.textContent('.nfi >> nth=2')).includes('Ligado na nota anterior'),nm+' lembra a ligação do fornecedor');
 await pg.click('[data-nfdesc]');await w();
 // chave
 await pg.evaluate(()=>nfStart());await w();await pg.click('[data-nfchave]');await w();await pg.fill('#nfCh','1234');await pg.click('[data-nfchok]');await w();ok((await pg.textContent('.toast')).includes('44'),nm+' chave curta avisa');
 const kk=await pg.evaluate(()=>nfParse(nfExemploXml()).chave);const bad=kk.slice(0,43)+((+kk[43]+1)%10);
 await pg.fill('#nfCh',bad);await pg.click('[data-nfchok]');await w();ok((await pg.textContent('.toast')).includes('não confere'),nm+' dígito errado avisa');
 const other=await pg.evaluate(()=>{const c='26261198765432000110550010000071231123456780'.slice(0,43);return c+nfDV(c)});
 await pg.fill('#nfCh',nfmt(other));await w();ok((await pg.textContent('#nfChMsg')).includes('confere'),nm+' conta os números ao digitar');await sh('8-chave');
 await pg.click('[data-nfchok]');await w();ok(await title()=='Chave conferida'&&(await pg.textContent('.sheet')).includes('98.765.432/0001-10'),nm+' chave válida mostra nota e CNPJ');await sh('9-chave-ok');
 await pg.evaluate(()=>nfChaveSheet());await w();await pg.fill('#nfCh',kk);await pg.click('[data-nfchok]');await w();ok(await title()=='Conferir a nota',nm+' chave da nota de exemplo abre a conferência');
 await pg.evaluate(()=>{__qa.S.nf.cur=null;closeSheet()});
 // arquivo que não é NF-e
 fs.writeFileSync('/tmp/nao-nfe.xml','<?xml version="1.0"?><pedido><x>1</x></pedido>');await pg.evaluate(()=>nfStart());await w();await pg.setInputFiles('#nfFile','/tmp/nao-nfe.xml');await w(400);ok((await pg.textContent('.toast')).includes('não é de uma NF-e'),nm+' XML errado avisa');
 // menu Criar
 await pg.evaluate(()=>{closeSheet();createSheet()});await w();ok(await pg.locator('.cr-i[data-nfstart]').count()==1,nm+' Criar tem Entrada por nota');
 // central do estoque
 await pg.evaluate(()=>{closeSheet();go('mais','estoque')});await w();ok((await pg.textContent('#main h1')).includes('Estoque e integração'),nm+' título Estoque e integração');await sh('a-central-olist');
 await pg.click('[data-central="sistema"]');await w();ok(await title()=='Mudar a central do estoque?',nm+' trocar central pede confirmação');await pg.click('[data-centralok]');await w();
 const tx=await pg.textContent('#main');ok(tx.includes('Como funciona sem ERP')&&!tx.includes('Atualizar do Olist'),nm+' sem ERP: some o Olist');await sh('b-central-sistema');
 await pg.evaluate(()=>{go('produtos');__qa.S.pview='estoque';render()});await w();ok((await pg.textContent('#main')).includes('Estoque próprio'),nm+' estoque mostra Estoque próprio');
 await pg.evaluate(()=>nfStart());await w();ok((await pg.textContent('.nfdest')).includes('deste sistema'),nm+' nota vai para este sistema');
 const ov=await pg.evaluate(()=>{const d=document.querySelector('#layer [role=dialog]');return d.scrollWidth-d.clientWidth});ok(ov<=1,nm+' sem estouro lateral');
 await pg.evaluate(()=>{closeSheet();go('mais','estoque')});await w();await pg.click('[data-central="olist"]');await pg.click('[data-centralok]');await w();ok((await pg.textContent('#main')).includes('Atualizar do Olist'),nm+' volta para Olist');
 await pg.close()}
function nfmt(s){return s.replace(/(\d{4})/g,'$1 ').trim()}
console.log(R.join('\n'));console.log('ERROS',errs.length,errs.slice(0,5).join('\n'));console.log(R.filter(r=>r.startsWith('OK')).length+'/'+R.length);await b.close()})();
