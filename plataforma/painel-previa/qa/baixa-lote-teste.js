const {chromium}=require('playwright');
(async()=>{const b=await chromium.launch();const errs=[];
for(const [nm,vp] of [['pc',{width:1280,height:900}],['cel',{width:390,height:844,isMobile:true,hasTouch:true}]]){
 const pg=await b.newPage({viewport:{width:vp.width,height:vp.height},isMobile:vp.isMobile,hasTouch:vp.hasTouch,deviceScaleFactor:2});
 pg.on('pageerror',e=>errs.push(nm+': '+e.message));
 await pg.goto('file:///home/user/vt/index.html#receber');await pg.waitForTimeout(500);const w=()=>pg.waitForTimeout(300);
 await pg.click('[data-fngo^="ab|"]');await w();
 const ab=await pg.evaluate(()=>{const {S}=__qa;return S.pedidos.filter(p=>p.pg=='aguardando'&&p.st!=5).map(p=>[p.n,p.pag,p.comEnt||''])});console.log(nm,'abertas',JSON.stringify(ab));
 await pg.click('[data-fnselon]');await w();
 const pix=ab.filter(x=>/^Pix/.test(x[1])&&!x[2]).map(x=>x[0]);const outra=ab.find(x=>!/^Pix/.test(x[1])&&!x[2]);
 await pg.click(`[data-fnsel="${pix[0]}"]`);await w();
 console.log('apagadas',await pg.locator('.fnsl.fnoff').count(),'barra',await pg.textContent('.fnselb b'));
 if(outra){await pg.click(`[data-fnsel="${outra[0]}"]`,{force:true});await w();console.log('outra bloqueada',await pg.evaluate(()=>__qa.S.fnSel.length),await pg.textContent('.toast,#toast').catch(()=>''))}
 await pg.click(`[data-fnsel="${pix[1]}"]`);await w();
 await pg.screenshot({path:`/home/user/vt/lote/${nm}-sel.png`});
 const antes=await pg.evaluate(()=>__qa.S.recs.length);
 await pg.click('[data-fnlote]');await w();await pg.screenshot({path:`/home/user/vt/lote/${nm}-sheet.png`});
 await pg.click('[data-fnloteok]');await w();
 console.log('recs +',await pg.evaluate(()=>__qa.S.recs.length)-antes,'pagos',await pg.evaluate(p=>p.map(n=>__qa.S.pedidos.find(x=>x.n==n).pg),pix.slice(0,2)),'selOn',await pg.evaluate(()=>__qa.S.fnSelOn));
 await pg.close()}
console.log('ERROS',errs);await b.close()})();
