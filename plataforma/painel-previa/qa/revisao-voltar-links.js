const {chromium}=require('playwright');
const R='inicio pedidos produtos estoque relatorios clientes receber lucro vitrine cadastrar mais compartilhar entrega pagamento pedido loja avaliacoes acesso automaticas historico'.split(' ');
const vp=process.argv[2]=='pc'?{width:1366,height:800}:{width:390,height:844,isMobile:true,hasTouch:true};
(async()=>{const b=await chromium.launch();const pg=await b.newPage({viewport:{width:vp.width,height:vp.height},isMobile:vp.isMobile,hasTouch:vp.hasTouch});const errs=[];pg.on('pageerror',e=>errs.push(e.message));
let tot=0,bad=0;
for(const r of R){await pg.goto('file:///home/user/vt/index.html#'+r);await pg.waitForTimeout(200);
 const L=await pg.$$eval('#main [data-go]',els=>els.filter(e=>!e.closest('nav,.ptiles,.seg,.segm,.back,.ltabs')&&e.offsetParent).map((e,i)=>[i,e.dataset.go,e.dataset.sub||'',(e.textContent||e.getAttribute('aria-label')||'').trim().replace(/\s+/g,' ').slice(0,30)]));
 const all=await pg.$$eval('#main [data-go]',els=>els.map(e=>!e.closest('nav,.ptiles,.seg,.segm,.back,.ltabs')&&!!e.offsetParent));
 const idx=all.map((v,i)=>v?i:-1).filter(i=>i>=0);
 for(const i of idx){await pg.goto('file:///home/user/vt/index.html#'+r);await pg.reload();await pg.waitForTimeout(200);
  const h0=await pg.evaluate(()=>location.hash);const el=pg.locator('#main [data-go]').nth(i);const lab=(await el.innerText().catch(()=>'')).replace(/\s+/g,' ').slice(0,30)+'→'+await el.getAttribute('data-go')+'/'+(await el.getAttribute('data-sub')||'');
  try{await el.scrollIntoViewIfNeeded({timeout:1500});await el.click({timeout:1500})}catch(e){continue}
  await pg.waitForTimeout(200);const h1=await pg.evaluate(()=>location.hash);if(h1==h0)continue;tot++;
  const bk=pg.locator('#main .ph .back').first();
  if(!(await bk.count())){console.log('SEM SETA',r,'|',lab,'→',h1);bad++;continue}
  await bk.click();await pg.waitForTimeout(200);const h2=await pg.evaluate(()=>location.hash);
  if(h2!=h0){console.log('VOLTA ERRADO',r,'|',lab,'→',h1,'voltou',h2);bad++}}}
console.log(process.argv[2],'links testados',tot,'problemas',bad,'erros',errs);await b.close()})();
