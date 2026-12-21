const {chromium}=require('playwright');
(async()=>{const b=await chromium.launch();const errs=[];const R=[];const ok=(c,m)=>R.push((c?'OK ':'FALHA ')+m);
for(const [nm,vp] of [['cel',{width:390,height:844,isMobile:true,hasTouch:true}],['pc',{width:1366,height:900}]]){
 const pg=await b.newPage({viewport:{width:vp.width,height:vp.height},isMobile:vp.isMobile,hasTouch:vp.hasTouch,deviceScaleFactor:2});
 pg.on('pageerror',e=>errs.push(nm+': '+e.message));await pg.route('https://wa.me/**',r=>r.fulfill({body:'wa'}));
 const w=()=>pg.waitForTimeout(300),sh=k=>pg.screenshot({path:`/home/user/vt/pc/${nm}-${k}.png`,fullPage:k=='home'});
 await pg.goto('file:///home/user/vt/index.html#pedidos');await w();await pg.click(nm=='pc'?'#side [data-go="parceiros"]':'#bot [data-go="clientes"]');await w();if(nm=='cel')await pg.click('.ptiles [data-go="parceiros"]');await w();
 ok((await pg.textContent('#main h1'))=='Parceiros',nm+' abre Parceiros pela aba');await sh('home');
 await pg.click('[data-pclista="nutri"]');await w();ok(await pg.locator('.pcrow').count()==2,nm+' filtro nutricionistas');await sh('lista');
 await pg.click('.pcrow >> nth=0');await w();await sh('ficha');await pg.click('[data-pcpag]');await w();await sh('pagina');await pg.click('[data-close],.sheet .x').catch(()=>{});await pg.evaluate(()=>closeSheet());
 await pg.click('.clmh .back');await w();await pg.click('[data-pcmodo="regras"]');await w();
 await pg.selectOption('#pcSP','BYO10');await pg.selectOption('#pcSPar','3');await w();ok((await pg.textContent('#pcSimR')).includes('Parceiro: Lucas Fit'),nm+' simula: regra do parceiro vence');
 await pg.selectOption('#pcSPar','4');await w();const t4=await pg.textContent('#pcSimR');ok(t4.includes('Produto:'),nm+' simula: produto vence categoria ('+t4.slice(0,90)+')');
 await pg.selectOption('#pcSPar','1');await w();ok((await pg.textContent('#pcSimR')).includes('Crédito'),nm+' nutri = crédito');
 await sh('regras');
 await pg.click('[data-pctipo="nutri"]');await w();ok(await pg.locator('.pcalert').count()==1,nm+' alerta CFN');await sh('nutri');await pg.selectOption('#pctB','desconto');await pg.click('[data-pctok]');await w();
 await pg.selectOption('#pcSPar','1');await w();ok((await pg.textContent('#pcSimR')).includes('Sem comissão'),nm+' nutri só desconto');
 await pg.click('[data-pcregra="0"]');await w();await pg.selectOption('#prE','marca');await w();await pg.selectOption('#prA','Byopure');await pg.fill('#prP','7');await pg.click('[data-prok]');await w();ok(!!(await pg.$('.toast'))&&(await pg.textContent('.toast')).includes('Já existe')||await pg.evaluate(()=>__qa.S.pc.regras.filter(r=>r.alvo=='Byopure').length)==1,nm+' regra duplicada barrada');
 await pg.evaluate(()=>closeSheet());await pg.click('.clmh .back');await w();
 await pg.click('[data-pcmodo="camps"]');await w();await sh('camps');await pg.click('[data-pccamp="0"]');await w();await pg.fill('#pcN','Teste');await pg.fill('#pcAte','2026-12-30');await pg.fill('#pcX','4');await pg.click('[data-pccok]');await w();ok(await pg.evaluate(()=>__qa.S.pc.camps.length)==3,nm+' campanha criada');
 await pg.click('.clmh .back');await w();await pg.click('[data-pcmodo="pagar"]');await w();await sh('pagar');const n0=await pg.locator('[data-pcpay]').count();await pg.click('[data-pcpay] >> nth=0');await w();await pg.click('[data-pcpayok]');await w();ok(await pg.locator('[data-pcpay]').count()==n0-1,nm+' pagar com confirmação');
 await pg.click('.clmh .back');await w();await pg.click('[data-pcmodo="rank"]');await w();await sh('rank');
 await pg.click('.clmh .back');await w();await pg.click('[data-pcnovo]');await w();await pg.fill('#pnN','Dra. Paula');await pg.fill('#pnW','81999990000');await pg.fill('#pnC','LUCASFIT');await pg.click('[data-pnok]');await w();ok(await pg.evaluate(()=>__qa.S.pc.lista.length)==9,nm+' cupom repetido barrado');
 await pg.fill('#pnC','PAULANUTRI');await pg.click('[data-pnok]');await w();ok(await pg.evaluate(()=>__qa.S.pc.lista.length)==10,nm+' novo parceiro');
 await pg.close()}
console.log(R.join('\n'));console.log('ERROS',errs);await b.close()})();
