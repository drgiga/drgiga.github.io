const { chromium, devices } = require('playwright');
const R=[];const ok=(c,m)=>R.push((c?'OK  ':'FALHA ')+m);
const CART=JSON.stringify([{key:'2|Abacaxi com Hortela',productId:2,flavor:'Abacaxi com Hortela',qty:1}]);
async function run(b,{ts,cfg,fn}){
 const ctx=await b.newContext({...devices['iPhone 13']});const pg=await ctx.newPage();
 await pg.route(/wa\.me/,r=>r.fulfill({body:'wa'}));
 if(cfg) await pg.route('**/dados.json*',async r=>{const res=await r.fetch();const j=await res.json();Object.assign(j.config,cfg);r.fulfill({response:res,body:JSON.stringify(j)})});
 await pg.addInitScript(([c,t])=>{if(!localStorage.getItem('s')){localStorage.setItem('s',1);localStorage.setItem('drgiga-carrinho',c);if(t)localStorage.setItem('drgiga-carrinho-ts',String(t));}},[CART,ts]);
 await pg.goto('http://127.0.0.1:8811/');await pg.waitForTimeout(2400);
 await fn(pg);await ctx.close();}
(async()=>{const b=await chromium.launch();
 await run(b,{ts:Date.now()-5*60e3,fn:async pg=>ok(await pg.locator('.drg-lemb').count()==0,'carrinho mexido há 5 min: sem faixa (padrão 30 min)')});
 await run(b,{ts:Date.now()-5*3600e3,fn:async pg=>{ok(await pg.locator('.drg-lemb').count()==1,'carrinho antigo: faixa');await pg.reload();await pg.waitForTimeout(2400);ok(await pg.locator('.drg-lemb').count()==0,'recarregar na mesma visita: não repete');}});
 await run(b,{ts:Date.now()-5*3600e3,fn:async pg=>{await pg.click('.drg-lemb-x');await pg.waitForTimeout(400);ok(await pg.locator('.drg-lemb').count()==0,'X fecha')}});
 await run(b,{ts:Date.now()-5*3600e3,cfg:{carrinhoEspera:{ativo:false}},fn:async pg=>ok(await pg.locator('.drg-lemb').count()==0,'desligado no painel: sem faixa')});
 await run(b,{ts:Date.now()-5*3600e3,cfg:{carrinhoEspera:{titulo:'Volta aqui!'}},fn:async pg=>ok((await pg.locator('.drg-lemb').innerText()).includes('Volta aqui!'),'título editável')});
 await run(b,{ts:0,fn:async pg=>{ // sem carrinho antigo? (sem ts = antigo)
   ok(await pg.locator('.drg-lemb').count()==1,'cliente antigo sem marca de hora: faixa');}});
 // e-mail opcional vazio passa
 const go=async(pg)=>{await pg.click('.drg-lemb-go').catch(()=>{});await pg.waitForTimeout(600);
   if(!(await pg.getByRole('button',{name:/Finalizar compra/i}).isVisible().catch(()=>false))){await pg.locator('button[aria-label^="Abrir pedido"]').first().click();await pg.waitForTimeout(600);}
   await pg.getByRole('button',{name:/Finalizar compra/i}).click();await pg.waitForTimeout(600);
   await pg.fill('#co-name','Ana');await pg.fill('#co-phone','81999990000');};
 await run(b,{ts:Date.now()-5*3600e3,fn:async pg=>{await go(pg);await pg.getByRole('button',{name:/^Continuar/}).click();await pg.waitForTimeout(700);
   ok(await pg.getByRole('button',{name:/Retirada/}).first().isVisible(),'e-mail vazio (opcional) passa');}});
 await run(b,{ts:Date.now()-5*3600e3,cfg:{checkoutEmail:{obrigatorio:true}},fn:async pg=>{await go(pg);
   ok(!(await pg.locator('label[for=co-email]').innerText()).includes('opcional'),'obrigatório: sem "(opcional)"');
   await pg.getByRole('button',{name:/^Continuar/}).click();await pg.waitForTimeout(700);
   ok(await pg.getByText('Coloque seu e-mail pra receber').count()>0,'obrigatório: pede e-mail');}});
 await run(b,{ts:Date.now()-5*3600e3,cfg:{checkoutEmail:{ativo:false}},fn:async pg=>{await go(pg);
   ok(await pg.locator('#co-email').count()==0,'e-mail desligado: campo some');}});
 console.log(R.join('\n'));await b.close();})();
