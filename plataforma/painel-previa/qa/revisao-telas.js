const {chromium}=require('playwright');
const R='inicio pedidos produtos estoque relatorios clientes receber lucro vitrine cadastrar mais compartilhar entrega pagamento pedido loja avaliacoes acesso automaticas historico menu'.split(' ');
(async()=>{const b=await chromium.launch();
for(const [nm,vp] of [['cel',{width:390,height:844,isMobile:true,hasTouch:true}],['pc',{width:1366,height:800}]]){
 for(const r of R){const pg=await b.newPage({viewport:{width:vp.width,height:vp.height},isMobile:vp.isMobile,hasTouch:vp.hasTouch});const errs=[];pg.on('pageerror',e=>errs.push(e.message));
  await pg.goto('file:///home/user/vt/index.html#'+r);await pg.waitForTimeout(400);
  const info=await pg.evaluate(()=>{const W=innerWidth,out=[];
   const h1=document.querySelector('#main h1')?.textContent||'';const bk=document.querySelector('#main .back');
   const sw=document.documentElement.scrollWidth;
   document.querySelectorAll('#main *').forEach(e=>{const r=e.getBoundingClientRect();if(r.width&&r.right>W+1){let p=e.parentElement,sc=false;while(p&&p.id!='main'){const s=getComputedStyle(p);if(/(auto|scroll|hidden)/.test(s.overflowX)){sc=true;break}p=p.parentElement}if(!sc)out.push((e.className||e.tagName)+':'+Math.round(r.right))}});
   const txt=document.querySelector('#main').innerText;const bad=(txt.match(/undefined|NaN|\[object|null\b/g)||[]);
   const botV=[...document.querySelectorAll('#main button,#main a')].filter(x=>/^\s*Voltar/.test(x.textContent)&&x.offsetParent).length;
   return{h1,back:bk?bk.dataset.go+(bk.dataset.sub?'/'+bk.dataset.sub:''):'',sw:sw>W+1?sw:0,ov:[...new Set(out)].slice(0,4),bad,botV}});
  console.log(nm,r.padEnd(12),JSON.stringify(info),errs.length?'ERR '+errs.join(';'):'');await pg.close()}}
await b.close()})();
