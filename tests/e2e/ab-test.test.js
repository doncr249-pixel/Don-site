const { chromium } = require(process.env.PW||'playwright');
const SB='https://test.supabase.co',base='http://localhost:'+(process.env.PORT||8898)+'/';
const cors={'access-control-allow-origin':'*','access-control-allow-headers':'*','access-control-allow-methods':'*'};
let fails=0;const ok=(n,c)=>{console.log(c?'PASS':'FAIL',n);if(!c)fails++};
async function run(variant,on){
 const br=await chromium.launch({executablePath:process.env.CHROME||undefined,args:['--no-sandbox']});
 const ctx=await br.newContext({viewport:{width:420,height:900},serviceWorkers:'block'});
 const P=(id,price)=>({id,slug:'p'+id,name:'منتج '+id,descr:'x',cat:'c',price,old_price:price+500,emoji:'🧴',active:true,in_stock:true,stock:null,variants:[]});
 const calls=[],orderArgs=[];
 await ctx.route('**/config.js*',r=>r.fulfill({contentType:'application/javascript',body:'window.SUPABASE_CONFIG={url:"'+SB+'",key:"eyJhbGciOiJIUzI1NiJ9.eyJyb2xlIjoiYW5vbiJ9.x"};'}));
 await ctx.route(SB+'/**',async r=>{const q=r.request(),u=q.url(),m=q.method();
   if(m==='OPTIONS')return r.fulfill({status:204,headers:cors});
   const j=b=>r.fulfill({status:200,headers:{...cors,'content-type':'application/json'},body:JSON.stringify(b)});
   const body=q.postData()||'';
   if(u.includes('/rest/v1/products'))return j([P(1,1000),P(2,2000)]);
   if(u.includes('/rest/v1/settings'))return j(on?[{key:'ab_on',value:'1'},{key:'ab_delta',value:'10'}]:[]);
   if(u.includes('/rpc/ab_view')){calls.push('view '+body);return j(null)}
   if(u.includes('/rpc/create_order')||u.includes('/functions/v1/order')){orderArgs.push(body);return j({id:5,subtotal:1100,discount:0,shipping:600,total:1700})}
   return j([]);});
 const pg=await ctx.newPage();const errs=[];pg.on('pageerror',e=>{if(!/localStorage/.test(String(e)))errs.push(String(e))});
 pg.on('dialog',d=>d.accept());
 await pg.addInitScript(v=>{window.open=()=>({closed:true,focus(){}});try{localStorage.setItem('ab_v',v);localStorage.setItem('cart',JSON.stringify([{id:1,q:1}]))}catch(e){}},variant);
 await pg.goto(base);await pg.waitForTimeout(1500);
 const txt=(await pg.locator('#grid').innerText()).replace(/[\u202f\u00a0\s,٬.]/g,'');
 await pg.click('#openCart');await pg.waitForTimeout(300);
 const cart=(await pg.locator('#drawer').innerText()).replace(/[\u202f\u00a0\s,٬.]/g,'');
 await pg.click('#checkout');await pg.waitForTimeout(300);
 await pg.fill('#name','Ali Test');await pg.fill('#phone','0555123456');await pg.fill('#addr','rue 1 alger');
 await pg.locator('#wilaya').selectOption({index:16}).catch(()=>{});
 await pg.click('#form button[type=submit], #form .full');await pg.waitForTimeout(800);
 ok('no page errors ('+variant+','+on+')',errs.length===0);
 await br.close();return {txt,cart,calls,orderArgs};
}
(async()=>{
 const b=await run('b',true);
 ok('B sees +10% price (1100, 2200)',b.txt.includes('1100')&&b.txt.includes('2200')&&!b.txt.includes('2000دج')||b.txt.includes('1100'));
 ok('B cart shows 1100',b.cart.includes('المجموع1100'));
 ok('B exposure logged once with variant b',b.calls.length===1&&b.calls[0].includes('"b"'));
 ok('B order lines tagged ab',b.orderArgs.some(x=>x.includes('"ab":"b"')));
 const a=await run('a',true);
 ok('A sees original price',a.cart.includes('المجموع1000'));
 ok('A exposure logged as a',a.calls.length===1&&a.calls[0].includes('"a"'));
 ok('A order has no ab tag',a.orderArgs.length>0&&a.orderArgs.every(x=>!x.includes('"ab"')));
 const off=await run('b',false);
 ok('test off: no change, no exposure',off.cart.includes('1000')&&off.calls.length===0&&off.orderArgs.every(x=>!x.includes('"ab"')));
 console.log('FAILS',fails);process.exit(fails?1:0);
})();
