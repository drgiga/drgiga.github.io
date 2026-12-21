const {chromium}=require('playwright');
const ROUTES=process.argv[2].split(',');const VP=process.argv[3]=='cel'?[390,844]:[1366,800];
const SEL='button:visible, a:visible, [role=button]:visible, label.sw:visible, select:visible, summary:visible';
function dsc(e){const d=Object.entries(e.dataset||{}).map(([k,v])=>k+'='+v).join(' ');return (e.tagName+' '+(e.getAttribute('aria-label')||e.textContent||'').trim().replace(/\s+/g,' ').slice(0,40)+' ['+d.slice(0,60)+']'+(e.disabled?' DISABLED':''))}
(async()=>{const b=await chromium.launch();const out=[];
const page=async()=>{const p=await b.newPage({viewport:{width:VP[0],height:VP[1]}});p._errs=[];p.on('pageerror',e=>p._errs.push(e.message));p.on('popup',x=>{p._pop=x.url();x.close().catch(()=>{})});await p.route(u=>!u.toString().startsWith('file:'),r=>{const u=r.request().url();if(!/fonts.g/.test(u))p._nav=u;r.abort()});return p};
const state=p=>p.evaluate(()=>({h:location.hash,html:document.body.innerHTML.length+':'+document.body.innerText.length,sheet:document.querySelector('#layer .sheet h2')?.textContent||'',toast:[...document.querySelectorAll('.toast,#toast')].map(t=>t.textContent).join('|')}));
const open=async(r)=>{const [route,pv]=r.split(':');const p=await page();await p.goto('file:///home/user/vt/index.html#'+route);await p.waitForTimeout(250);if(pv){await p.click(`[data-pview="${pv}"]:visible`);await p.waitForTimeout(150)}return p};
const cands=async p=>{const els=await p.$$(SEL);const c=[];for(const e of els){if(!(await e.evaluate(x=>!!x.closest('nav.side,nav.bot,header,#pub'))))c.push(e)}return c};
for(const r of ROUTES){
 let p=await open(r);const items=[];for(const e of await cands(p))items.push(await e.evaluate(dsc));await p.close();
 for(let i=0;i<items.length;i++){if(/DISABLED/.test(items[i]))continue;p=await open(r);
  const s0=await state(p);const cand=await cands(p);
  try{const e=cand[i];if((await e.evaluate(x=>x.tagName))=='SELECT'){const v=await e.evaluate(x=>x.options[Math.min(1,x.options.length-1)].value);await e.selectOption(v)}else await e.click({timeout:2000})}catch(err){out.push(`${r} | ${items[i]} | CLICK FAIL ${err.message.split('\n')[0].slice(0,60)}`);await p.close();continue}
  await p.waitForTimeout(250);const s1=await state(p);
  const res=[];if(s1.h!=s0.h)res.push('hash->'+s1.h);if(s1.sheet&&s1.sheet!=s0.sheet)res.push('sheet:'+s1.sheet);if(s1.toast&&s1.toast!=s0.toast)res.push('toast:'+s1.toast.slice(0,60));if(p._pop)res.push('popup:'+p._pop.slice(0,50));if(p._nav)res.push('nav:'+p._nav.slice(0,50));if(!res.length&&s1.html!=s0.html)res.push('dom changed');if(!res.length)res.push('*** NOTHING ***');if(p._errs.length)res.push('ERR:'+p._errs.join(';'));
  out.push(`${r} | ${items[i]} | ${res.join(' ; ')}`);await p.close()}}
console.log(out.join('\n'));await b.close()})();
