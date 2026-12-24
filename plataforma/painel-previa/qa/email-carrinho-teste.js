const {chromium}=require('playwright');
(async()=>{const b=await chromium.launch();const errs=[];
for(const [nm,vp] of [['pc',{width:1280,height:900}],['cel',{width:390,height:844,isMobile:true,hasTouch:true}]]){
 const pg=await b.newPage({viewport:{width:vp.width,height:vp.height},isMobile:vp.isMobile,hasTouch:vp.hasTouch,deviceScaleFactor:2});
 pg.on('pageerror',e=>errs.push(nm+': '+e.message));
 await pg.goto('file:///home/user/vt/index.html#clientes');await pg.waitForTimeout(500);const w=()=>pg.waitForTimeout(300);
 await pg.click('[data-clmodo="carr"]');await w();await pg.click('.clmh [data-sub="automaticas"]');await w();
 const card=pg.locator('.card:has-text("Aviso no site")');await card.scrollIntoViewIfNeeded();
 await pg.fill('[data-autltit]','Volta aqui, seu carrinho!');await pg.locator('[data-autltit]').dispatchEvent('change');await w();
 console.log(nm,'titulo',await pg.evaluate(()=>__qa.S.auto.ltit),await pg.textContent('.lembtx b'));
 await pg.selectOption('[data-autlmin]','60');await w();console.log('min',await pg.evaluate(()=>__qa.S.auto.lmin));
 await pg.locator('.card:has-text("Aviso no site")').scrollIntoViewIfNeeded();await pg.screenshot({path:`/home/user/vt/lojapainel/${nm}-auto.png`});
 await pg.click('[data-aut="lemb"]',{force:true});await w();console.log('lemb off',await pg.evaluate(()=>__qa.S.auto.lemb),await pg.locator('.lembpv').count());
 console.log('ok card só servidor',await pg.locator('.card:has-text("Precisa do seu ok") .r').count());
 await pg.goto('file:///home/user/vt/index.html#mais');await w();await pg.click('[data-sub="pedido"]');await w();
 console.log('obr visível',await pg.locator('[data-sw="ck_emailObr"]').count());
 await pg.$eval('[data-sw="ck_emailObr"]',e=>e.click());await w();console.log('obr',await pg.evaluate(()=>__qa.S.ped.emailObr));
 await pg.locator('.card:has-text("O que pedir")').scrollIntoViewIfNeeded();await pg.screenshot({path:`/home/user/vt/lojapainel/${nm}-pedido.png`});
 await pg.$eval('[data-sw="ck_email"]',e=>e.click());await w();console.log('email off -> obr some',await pg.locator('[data-sw="ck_emailObr"]').count());
 await pg.close()}
console.log('ERROS',errs);await b.close()})();
