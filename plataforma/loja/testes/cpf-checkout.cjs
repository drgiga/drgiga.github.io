const {chromium,devices}=require('playwright');const http=require('http'),fs=require('fs'),path=require('path');
// CPF opcional no checkout (23/12). Uso: ROOT=<cópia do site com o app.js novo> node cpf-checkout.cjs ; ON=0 testa sem a chave.
// O servidor real nunca é chamado (rotas simuladas).
const ROOT=process.env.ROOT||'.',ON=process.env.ON!=='0';
const T={'.html':'text/html','.js':'text/javascript','.css':'text/css','.json':'application/json','.webp':'image/webp','.png':'image/png','.svg':'image/svg+xml','.jpg':'image/jpeg'};
http.createServer((q,r)=>{let u=decodeURIComponent(q.url.split('?')[0]);let f=path.join(ROOT,u);if(fs.existsSync(f)&&fs.statSync(f).isDirectory())f=path.join(f,'index.html');if(!fs.existsSync(f)){r.writeHead(404);return r.end()}
 let b=fs.readFileSync(f);if(u==='/dados.json'&&ON){const d=JSON.parse(b);d.config.checkoutCpf={ativo:true};b=JSON.stringify(d)}
 r.writeHead(200,{'content-type':T[path.extname(f)]||'application/octet-stream'});r.end(b)}).listen(8099);
(async()=>{const b=await chromium.launch();const ok=(c,m)=>console.log(c?'ok   ':'FALHA',m);
for(const [modo,opt] of [['celular',devices['iPhone 13']],['pc',{viewport:{width:1366,height:768},deviceScaleFactor:2}]]){
 const c=await b.newContext(opt);const env=[],wa=[];
 await c.route(u=>u.hostname!=='localhost',async r=>{const u=r.request().url();
  if(/workers\.dev/.test(u)){if(/pedido\/site/.test(u))env.push(JSON.parse(r.request().postData()));return r.fulfill({status:200,contentType:'application/json',headers:{'Access-Control-Allow-Origin':'*'},body:'{"ativo":false}'})}
  if(/wa\.me|whatsapp/.test(u)){wa.push(decodeURIComponent(u));return r.fulfill({body:'ok'})}
  if(/fonts\./.test(u)){try{return await r.continue()}catch{}}return r.abort()});
 const p=await c.newPage();const errs=[];p.on('pageerror',e=>errs.push(e.message));p.setDefaultTimeout(8000);
 const D=p.locator('[role=dialog]');
 const cont=()=>D.locator('button:visible',{hasText:/^\s*(continuar|finalizar compra|ir para)/i}).last().click();
 const abrir=async()=>{await p.goto('http://localhost:8099/#produto-whey-2w-concentrado-e-isolado-907g-zero-lactose-byopure-byo10');await p.waitForTimeout(2000);
  await p.locator('button').filter({hasText:/^Chocolate$/}).first().click();await p.locator('button:visible').filter({hasText:/^\s*comprar(\s*[•·].*)?\s*$/i}).last().click();await p.waitForTimeout(1500);await cont();await p.waitForTimeout(900)};
 const escolher=async()=>{await D.locator('#co-receber button',{hasText:/Retirada/}).click();await p.waitForTimeout(400);await cont();await p.waitForTimeout(900)}; // 30/12: quem volta também escolhe
 await abrir();
 if(!ON){ok(await p.locator('#co-cpf').count()===0,modo+': sem a chave, campo não aparece');await D.locator('input[name=customerName]').fill('Maria Teste');await c.close();continue}
 await D.locator('input[name=customerName]').fill('Maria Silva');await D.locator('input[name=customerPhone]').pressSequentially('81999998888');
 const f=p.locator('#co-cpf');await f.pressSequentially('52998224724');ok(await f.inputValue()==='529.982.247-24',modo+': máscara');
 await cont();await p.waitForTimeout(900);ok(/CPF não confere/.test(await D.innerText()),modo+': CPF errado avisa');await p.screenshot({path:`${modo}-erro.png`});
 await f.fill('111.111.111-11');await cont();await p.waitForTimeout(500);ok(await f.isVisible(),modo+': 111... recusado');
 await f.fill('');await f.blur();await p.waitForTimeout(4000);await p.locator('#co-cpf').scrollIntoViewIfNeeded();await p.screenshot({path:`${modo}-campo.png`});
 await f.fill('52998224725');await cont();await p.waitForTimeout(900);
 await D.locator('label:visible,button:visible',{hasText:/Retirar|Retirada/i}).first().click();await p.waitForTimeout(400);await cont();await p.waitForTimeout(1200);
 ok(/CPF 529\.982\.247-25/.test(await D.innerText()),modo+': CPF na revisão');await p.screenshot({path:`${modo}-revisao.png`});
 const st=await p.evaluate(()=>JSON.stringify({...localStorage,...sessionStorage}));ok(!/529\D?982/.test(st),modo+': número não fica no aparelho');
 await D.locator('a:visible,button:visible',{hasText:/enviar pedido|prefiro finalizar pelo whatsapp/i}).last().click();await p.waitForTimeout(1500);
 ok(env.length===1&&env[0].cpf==='52998224725',modo+': painel recebe só dígitos');ok(wa.length>0&&!/529\D?982/.test(wa.join()),modo+': CPF fora do WhatsApp');
 // cliente que volta, já informou
 await abrir();await escolher();ok(!/Informar CPF/.test(await D.innerText())&&/3\. Pagamento|Contato/i.test(await D.innerText()),modo+': voltou e já informou, sem insistir');
 // cliente que volta sem CPF
 await p.evaluate(()=>{const k='drgiga-cliente',v=JSON.parse(localStorage[k]);delete v.cpfOk;localStorage[k]=JSON.stringify(v)});await p.reload();await abrir();
 ok(/Informar CPF/.test(await D.innerText()),modo+': voltou sem CPF, atalho aparece');await p.waitForTimeout(3500);await p.screenshot({path:`${modo}-volta.png`});
 await D.locator('button',{hasText:'Informar CPF'}).click();await p.waitForTimeout(900);ok(await p.evaluate(()=>document.activeElement?.id)==='co-cpf',modo+': atalho leva ao campo');
 console.log(modo,'erros JS',errs);await c.close()}
await b.close();process.exit()})().catch(e=>{console.error(e);process.exit(1)});
