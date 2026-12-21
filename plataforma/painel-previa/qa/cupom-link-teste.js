const {chromium}=require('playwright');
(async()=>{const b=await chromium.launch();const errs=[];
for(const [nm,vp] of [['pc',{width:1280,height:900}],['cel',{width:390,height:844,isMobile:true,hasTouch:true}]]){
 const pg=await b.newPage({viewport:{width:vp.width,height:vp.height},isMobile:vp.isMobile,hasTouch:vp.hasTouch,deviceScaleFactor:2});
 pg.on('pageerror',e=>errs.push(nm+': '+e.message));await pg.route('https://wa.me/**',r=>r.fulfill({body:'wa'}));
 await pg.goto('file:///home/user/vt/index.html#compartilhar');await pg.waitForTimeout(500);const w=()=>pg.waitForTimeout(300);
 await pg.evaluate(()=>{const S=__qa.S;S.cupons.push({c:'VOLTA15',tipo:'15% de desconto',regra:'',on:true,usos:'—'});kitSheet([{p:S.produtos[0],q:2,sab:''},{p:S.produtos[3],q:1,sab:''}])});await w();
 await pg.selectOption('#kitCup','PRIMEIRA10');await w();
 await pg.click('details.edt summary');await w();
 const tx=await pg.inputValue('#shTxt');const href=await pg.getAttribute('.wa-big','href');const url=await pg.getAttribute('.sheet [data-shurl]','data-shurl');
 console.log(nm,'cupom na msg',/cupom \*PRIMEIRA10\*/.test(tx),'link ~',/[?]cupom=PRIMEIRA10#lista-/.test(url),'wa',decodeURIComponent(href).includes('PRIMEIRA10'));
 await pg.screenshot({path:`/home/user/vt/cupom/${nm}.png`});
 await pg.selectOption('#kitCup','VOLTA15');await w();const tx2=await pg.inputValue('#shTxt');console.log('troca',tx2.includes('VOLTA15')&&!tx2.includes('PRIMEIRA10'),(tx2.match(/Presente/g)||[]).length);
 await pg.selectOption('#kitCup','');await w();const tx3=await pg.inputValue('#shTxt');console.log('sem',!/Presente|cupom=/.test(tx3));
 await pg.selectOption('#kitCup','VOLTA15');await w();await pg.click('[data-act="saveKit"]');await w();
 const k=await pg.evaluate(()=>__qa.S.share.kits.at(-1).cup);console.log('kit salvo cup',k);
 await pg.close()}
console.log('ERROS',errs);await b.close()})();
