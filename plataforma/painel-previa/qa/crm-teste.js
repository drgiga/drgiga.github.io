const {chromium}=require('playwright');
(async()=>{const b=await chromium.launch();const errs=[];
for(const [nm,vp] of [['pc',{width:1280,height:900}],['cel',{width:390,height:844,isMobile:true,hasTouch:true}]]){
 const pg=await b.newPage({viewport:{width:vp.width,height:vp.height},isMobile:vp.isMobile,hasTouch:vp.hasTouch,deviceScaleFactor:2});
 pg.on('pageerror',e=>errs.push(nm+': '+e.message));
 await pg.goto('file:///home/user/vt/index.html#clientes');await pg.waitForTimeout(500);
 const sh=k=>pg.screenshot({path:`/home/user/vt/crm/${nm}-${k}.png`});const rows=()=>pg.$$eval('.rclist .rcr',x=>x.length);const hd=()=>pg.textContent('.clmh').catch(()=>'-');
 const S=f=>pg.evaluate(f);const w=()=>pg.waitForTimeout(250);
 await sh('1home');console.log(nm,'listas',await pg.$$eval('.cllt',x=>x.map(e=>e.innerText.replace(/\n/g,' ')).join(' | ')));
 // filtros
 await pg.click('[data-clfx]');await w();await sh('2filtro');
 await pg.selectOption('[data-clf="bairro"]','Candeias');await w();
 await pg.fill('[data-clf="min"]','200');await pg.press('[data-clf="min"]','Tab');await w();
 const exp=await S(()=>__qa.S.cl.filter(c=>c.bairro=='Candeias'&&c.tot>=20000).length);
 console.log('filtro bairro+min',await pg.textContent('.clfxf b'),'esperado',exp);
 await pg.click('.clqk [data-clfq="dias|-30"]');await w();const exp2=await S(()=>__qa.S.cl.filter(c=>c.bairro=='Candeias'&&c.tot>=20000&&c.dias!=null&&c.dias<=30).length);console.log('+30d',await pg.textContent('.clfxf b'),exp2);
 await pg.click('.clqk [data-clfq="dias|-30"]');await w();
 await sh('3filtro2');
 // salvar como lista automática
 await pg.click('[data-clsalvarf]');await w();await pg.click('[data-clsalv2="auto"]');await w();await pg.fill('#clnN','Candeias 200+');await pg.click('[data-clnovaok]');await w();
 console.log('lista auto',await hd(),'rows',await rows());await sh('4listaauto');
 await pg.click('.clmh .back');await w();console.log('tiles',await pg.$$eval('.cllt',x=>x.length));
 // lista manual: nova
 await pg.click('.cllh [data-clnova]');await w();await sh('5nova');await pg.fill('#clnN','Time de futebol');await pg.click('[data-clnovaok]');await w();
 await pg.fill('#clpkQ','a');await w();for(const i of [0,1,2])await pg.locator('[data-clpkr]').nth(i*2).click();await pg.click('details.clcol summary');await pg.fill('#clpkT','9999\nYasmin');await pg.click('[data-clpkcol]');await w();await sh('6pick');
 console.log('marcados',await pg.textContent('#clpkN'));await pg.click('[data-clpkok]');await w();console.log('manual',await hd(),await rows());
 // seleção
 await pg.click('[data-clsel]');await w();await pg.locator('[data-clck]').nth(0).click();await w();await pg.locator('[data-clck]').nth(1).click();await w();await sh('7sel');console.log('selbar',await pg.textContent('.clselb b'));
 await pg.click('[data-clsa="nomsg"]');await w();await sh('8nomsg');const okb=await pg.$('[data-clnmok="1"]');if(okb){await okb.click();await w()}else await pg.click('[data-close]');
 console.log('optout total',await S(()=>__qa.S.cl.filter(c=>c.optout).length));
 await pg.click('[data-clsel]');await w();await pg.locator('[data-clck]').nth(0).click();await w();await pg.click('[data-clsa="tirar"]');await w();await pg.click('[data-cltirok]');await w();console.log('após tirar',await rows());
 // menu lista + excluir
 await pg.click('[data-cllmenu]');await w();await pg.click('#layer [data-cldell]');await w();await pg.click('[data-cldellok]');await w();console.log('home after del',!!await pg.$('.clgoals'),await pg.$$eval('.cllt',x=>x.length));
 // optout: marcar
 await pg.click('[data-clmodo="optout"]');await w();await sh('9optout');await pg.click('[data-clpkopen]');await w();await pg.click('[data-clpkso]');await w();await sh('10optpick');console.log('optpick',await pg.textContent('#clpkN'));await pg.click('[data-close]');await w();
 // auto list edit filter
 await pg.click('.clmh .back');await w();await pg.click('[data-clmodo="l:l300"]');await w();console.log('l300',await hd(),await rows(),await S(()=>__qa.S.cl.filter(c=>c.tot>=30000).length));await sh('11auto');
 await pg.click('[data-cllmenu]');await w();await pg.click('#layer [data-cleditf]');await w();await pg.fill('[data-clf="min"]','500');await pg.press('[data-clf="min"]','Tab');await w();await pg.click('[data-clsalvarf]');await w();console.log('l300 edit',await hd(),await S(()=>__qa.S.cl.filter(c=>c.tot>=50000).length));
 // mensagem p/ lista
 await pg.click('[data-clcamp]');await w();console.log('camp',(await pg.textContent('.sheet .sub')).slice(0,60));await pg.click('[data-close]');
 await pg.close()}
console.log('ERROS',errs);await b.close()})();
