const {chromium}=require('playwright');
(async()=>{const b=await chromium.launch();const errs=[];
for(const [nm,vp] of [['pc',{width:1280,height:900}],['cel',{width:390,height:844,isMobile:true,hasTouch:true}]]){
 const pg=await b.newPage({viewport:{width:vp.width,height:vp.height},isMobile:vp.isMobile,hasTouch:vp.hasTouch,deviceScaleFactor:2});
 pg.on('pageerror',e=>errs.push(nm+': '+e.message));
 await pg.route('https://wa.me/**',r=>r.fulfill({body:'wa'}));
 await pg.goto('file:///home/user/vt/index.html#clientes');await pg.waitForTimeout(500);
 const sh=k=>pg.screenshot({path:`/home/user/vt/carr/${nm}-${k}.png`});const w=()=>pg.waitForTimeout(250);const rows=()=>pg.$$eval('.rclist .rcr',x=>x.length);
 await pg.evaluate(()=>scrollTo(0,500));await w();await sh('0home');await pg.evaluate(()=>scrollTo(0,0));
 await pg.click('[data-clmodo="carr"]');await w();await sh('1lista');console.log(nm,'esperando',await rows(),await pg.textContent('.pxbig'));
 await pg.click('[data-carf="rec"]');await w();console.log('rec',await rows());await pg.click('[data-carf="ab"]');await w();
 await pg.click('[data-carv]');await w();await pg.selectOption('#carCup','PRIMEIRA10');await w();await sh('2ficha');
 const href=await pg.getAttribute('#carWaBtn','href');const txt=decodeURIComponent(href.split('text=')[1]);const code=txt.match(/#lista-([\w-]+)/)[1];
 console.log('link decodifica:',Buffer.from(code.replace(/-/g,'+').replace(/_/g,'/'),'base64').toString(),'cupom',txt.includes('PRIMEIRA10'));
 await pg.click('[data-carrec]');await w();await pg.click('[data-carrecok]');await w();console.log('após rec',await rows());
 // optout
 const op=await pg.$('.rcr:has(em.er) [data-carv]');if(op){await op.click();await w();console.log('optout sem WA',!(await pg.$('#carWaBtn')));await pg.click('[data-close]').catch(()=>{});await pg.evaluate(()=>document.querySelector('#layer').innerHTML='')}
 await pg.click('.clmh [data-sub="automaticas"]');await w();await sh('3auto');console.log('auto',await pg.textContent('h1'));
 await pg.click('[data-aut="email"]',{force:true});await w();await pg.click('[data-autem="2"]');await w();await pg.fill('#aeT','Oi {nome}, sem link');await pg.click('[data-autemok]');await w();console.log('erro link?',!!await pg.$('#aeT.err'));
 await pg.fill('#aeT','Oi, {nome}! Cupom {cupom}.\n{itens}\n{link}');await w();await sh('4email');await pg.click('[data-autemok]');await w();console.log('salvo',await pg.evaluate(()=>__qa.S.auto.em[2].tx.slice(0,20)),'email on',await pg.evaluate(()=>__qa.S.auto.email));
 await pg.click('[data-carabrir]');await w();console.log('volta carr',await pg.evaluate(()=>__qa.S.clModo),!!await pg.$('.carf'));
 await pg.close()}
console.log('ERROS',errs);await b.close()})();
