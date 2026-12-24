const {chromium}=require('playwright');(async()=>{const b=await chromium.launch();const R=[],errs=[];const ok=(c,m)=>R.push((c?'OK ':'FALHA ')+m);
for(const [nm,vp] of [['cel',{width:390,height:844}],['pc',{width:1366,height:900}]]){const pg=await b.newPage({viewport:vp,deviceScaleFactor:2});pg.on('pageerror',e=>errs.push(e.message));
await pg.goto('file:///home/user/vt/index.html');await pg.waitForTimeout(300);await pg.evaluate(()=>{go('parceiros');pcInit();__qa.S.pc.modo='rank';render()});await pg.waitForTimeout(300);
const n0=await pg.locator('.pcrk').count();ok(n0==8,nm+' todos (sem convite) '+n0);
await pg.click('[data-pcrkt="infl"]');await pg.waitForTimeout(200);ok(await pg.locator('.pcrk').count()==3,nm+' influenciadores 3');
const f1=await pg.textContent('.pcrk .num');await pg.click('[data-pcrkp="ano"]');await pg.waitForTimeout(200);ok(await pg.textContent('.pcrk .num')!=f1,nm+' período muda valores');
await pg.click('[data-pcrkt="nutri"]');await pg.waitForTimeout(200);ok(await pg.locator('.pcrk').count()==2,nm+' nutricionistas 2');
const ov=await pg.evaluate(()=>document.documentElement.scrollWidth-innerWidth);ok(ov<=0,nm+' sem estouro');
await pg.click('[data-pcrkt=""]');await pg.waitForTimeout(200);await pg.screenshot({path:'/mnt/project-files/painel/parceiros/'+nm+'-rank-filtro.png'});await pg.close()}
console.log(R.join('\n'),'\nERROS',errs);await b.close()})();
