const {chromium}=require('playwright');const O='/mnt/project-files/painel/menus-proposta/aplicado/';
(async()=>{const b=await chromium.launch();const R=[],errs=[];const ok=(c,m)=>R.push((c?'OK ':'FALHA ')+m);
const E={pedidos:['Pedidos','Vendas',3],receber:['Financeiro','Vendas',3],relatorios:['Relatórios','Vendas',3],clientes:['Clientes','Clientes',2],parceiros:['Parceiros','Clientes',2],vitrine:['Loja','Loja',5],compartilhar:['Compartilhar','Loja',5],cadastrar:['Cadastrar','Loja',5],produtos:['Gerenciar','Loja',5],mais:['Configurar','Loja',5],inicio:['Início','Início',0]};
for(const [nm,vp] of [['cel',{width:390,height:844}],['pc',{width:1366,height:860}]]){const pg=await b.newPage({viewport:vp,deviceScaleFactor:nm=='cel'?2:1});pg.on('pageerror',e=>errs.push(nm+' '+e.message));
 await pg.goto('file:///home/user/vt/index.html');await pg.waitForTimeout(300);
 for(const [t,[side,bot,nt]] of Object.entries(E)){await pg.evaluate(t=>{go(t);scrollTo(0,0)},t);await pg.waitForTimeout(250);
  if(nm=='pc'){const on=await pg.$$eval('#side button.on',x=>x.map(e=>e.textContent.trim()));ok(on.length==1&&on[0].startsWith(side),`pc ${t}: menu lateral marca ${side} (${on})`);const tl=await pg.locator('#main .ptiles').count();ok(tl==0||['vitrine','cadastrar','produtos','compartilhar','mais'].includes(t)&&tl<=1,`pc ${t}: sem blocos de grupo (${tl})`)}
  else{const on=await pg.$$eval('#bot button.on',x=>x.map(e=>e.textContent.trim()));ok(on.length==1&&on[0].startsWith(bot),`cel ${t}: barra marca ${bot} (${on})`);
   const n=await pg.locator('#main .ptiles').first().locator('.ptile').count().catch(()=>0);ok(n==nt,`cel ${t}: ${nt} blocos (${n})`)}
  const ov=await pg.evaluate(()=>document.documentElement.scrollWidth-innerWidth);ok(ov<=0,`${nm} ${t}: sem estouro`);
  if(['pedidos','clientes','compartilhar','receber'].includes(t))await pg.screenshot({path:`${O}${nm}-${t}.png`});}
 if(nm=='cel'){await pg.evaluate(()=>go('pedidos'));await pg.waitForTimeout(200);await pg.click('#main .ptiles [data-go="receber"]');await pg.waitForTimeout(250);ok((await pg.textContent('#main h1')).includes('Financeiro'),'cel bloco Financeiro abre');
  await pg.click('#bot [data-go="clientes"]');await pg.waitForTimeout(250);ok((await pg.textContent('#main h1')).includes('Clientes'),'cel barra Clientes abre');
  await pg.click('#main .ptiles [data-go="parceiros"]');await pg.waitForTimeout(250);ok((await pg.textContent('#main h1')).includes('Parceiros'),'cel bloco Parceiros abre');
  await pg.click('#bot [data-go="vitrine"]');await pg.waitForTimeout(250);await pg.click('#main .ptiles [data-go="compartilhar"]');await pg.waitForTimeout(250);ok((await pg.textContent('#main')).includes('Compartilhe sua loja'),'cel Loja > Compartilhar abre');}
 else{await pg.click('#side [data-go="parceiros"]');await pg.waitForTimeout(250);ok((await pg.textContent('#main h1')).includes('Parceiros'),'pc lateral Parceiros abre');}
 await pg.close()}
console.log(R.filter(r=>!r.startsWith('OK')).join('\n'));console.log(R.filter(r=>r.startsWith('OK')).length+'/'+R.length,'ERROS',errs);await b.close()})();
