const {chromium}=require('playwright');
(async()=>{const b=await chromium.launch();const errs=[];
for(const [nm,vp] of [['pc',{width:1280,height:900}],['cel',{width:390,height:844,isMobile:true,hasTouch:true}]]){
 const pg=await b.newPage({viewport:vp.width?{width:vp.width,height:vp.height}:undefined,isMobile:vp.isMobile,hasTouch:vp.hasTouch});
 pg.on('pageerror',e=>errs.push(nm+': '+e.message));
 await pg.goto('file:///home/user/vt/index.html#inicio');await pg.waitForTimeout(500);
 const n=await pg.$$eval('#main [data-go]',els=>els.length);
 for(let i=0;i<n;i++){
  await pg.evaluate(()=>{location.hash='inicio'});await pg.goto('file:///home/user/vt/index.html#inicio');await pg.waitForTimeout(250);
  const el=pg.locator('#main [data-go]').nth(i);const lab=((await el.innerText().catch(()=>''))||await el.getAttribute('aria-label')||'').replace(/\s+/g,' ').slice(0,40)+' → '+await el.getAttribute('data-go')+(await el.getAttribute('data-sub')?'/'+await el.getAttribute('data-sub'):'');
  await el.scrollIntoViewIfNeeded();await el.click();await pg.waitForTimeout(300);
  const back=pg.locator('#main .back[data-go]').first();const has=await back.count();
  let ok=false;if(has){const tgt=await back.getAttribute('data-go');await back.click();await pg.waitForTimeout(250);ok=tgt=='inicio'&&await pg.evaluate(()=>location.hash)=='#inicio'}
  console.log(nm,ok?'OK ':'XX ',lab,has?'':'(sem seta)');
 }
 await pg.close()}
console.log('ERROS',errs);await b.close()})();
