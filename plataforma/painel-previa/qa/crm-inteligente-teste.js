const {chromium}=require('playwright');(async()=>{const b=await chromium.launch();const errs=[];const pg=await b.newPage({viewport:{width:390,height:844},isMobile:true,hasTouch:true});pg.on('pageerror',e=>errs.push(e.message));
await pg.goto('file:///home/user/vt/index.html#clientes');await pg.waitForTimeout(400);
const segs=await pg.$$eval('.clli',x=>x.map(e=>e.dataset.clmodo+'='+e.querySelector('em').textContent));console.log(segs.join(' '));
const tot=await pg.evaluate(()=>{const S=__qa.S;return S.cl.filter(c=>c.ped).length});console.log('soma segs',segs.reduce((a,s)=>a+ +s.split('=')[1],0),'compradores',tot);
for(const m of await pg.$$eval('.clfi [data-clmodo]',x=>x.map(e=>e.dataset.clmodo))){await pg.click(`.clfi [data-clmodo="${m}"]`);await pg.waitForTimeout(200);console.log(m,await pg.textContent('.clmh b'),await pg.$$eval('.rclist .rcr',x=>x.length));await pg.click('.clmh .back');await pg.waitForTimeout(200)}
await pg.click('[data-clmodo="s:campeoes"]');await pg.click('[data-clv]');await pg.waitForTimeout(200);console.log('ficha',await pg.textContent('.clia'));
console.log('ERROS',errs);await b.close()})();
