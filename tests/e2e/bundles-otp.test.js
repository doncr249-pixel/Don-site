const { chromium } = require(process.env.PW||'playwright');
const SB='https://test.supabase.co',base='http://localhost:'+(process.env.PORT||8898)+'/';
const cors={'access-control-allow-origin':'*','access-control-allow-headers':'*','access-control-allow-methods':'*'};
let fails=0;const ok=(n,c)=>{console.log(c?'PASS':'FAIL',n);if(!c)fails++};
(async()=>{
 const br=await chromium.launch({executablePath:process.env.CHROME||undefined,args:['--no-sandbox']});
 const ctx=await br.newContext({viewport:{width:420,height:900},serviceWorkers:'block'});
 const P=(id,price)=>({id,slug:'p'+id,name:'منتج '+id,descr:'x',cat:'c',price,emoji:'🧴',active:true,in_stock:true,stock:null,variants:[]});
 const calls=[];let otpNeeded=true;
 await ctx.route('**/config.js*',r=>r.fulfill({contentType:'application/javascript',body:'window.SUPABASE_CONFIG={url:"'+SB+'",key:"eyJhbGciOiJIUzI1NiJ9.eyJyb2xlIjoiYW5vbiJ9.x"};'}));
 await ctx.route(SB+'/**',async r=>{const q=r.request(),u=q.url(),m=q.method();
   if(m==='OPTIONS')return r.fulfill({status:204,headers:cors});
   const j=(b,s=200)=>r.fulfill({status:s,headers:{...cors,'content-type':'application/json'},body:JSON.stringify(b)});
   const body=q.postData()||'';
   if(u.includes('/rest/v1/products'))return j([P(1,1000),P(2,2000)]);
   if(u.includes('/rest/v1/bundles'))return j([{id:1,name:'خصم الكمية',name_fr:'',active:true,kind:'percent',product_ids:[1],min_qty:2,value:10}]);
   if(u.includes('/rest/v1/settings'))return j([]);
   if(u.includes('/rest/v1/shipping_rates'))return j([]);
   if(u.includes('/rpc/create_order')){calls.push('order');if(otpNeeded)return j({message:'أكّد رقم هاتفك برمز واتساب أولا'},400);return j({id:5,subtotal:2000,discount:200,shipping:600,total:2400})}
   if(u.includes('/rpc/request_otp')){calls.push('request_otp '+body);return j(true)}
   if(u.includes('/rpc/verify_otp')){calls.push('verify_otp '+body);otpNeeded=false;return j(JSON.parse(body).p_code==='123456')}
   if(u.includes('/rpc/log_error')){calls.push('log_error '+body);return j(null)}
   return j([]);});
 const pg=await ctx.newPage();const errs=[];pg.on('pageerror',e=>{if(!/localStorage/.test(String(e)))errs.push(String(e))});
 pg.on('dialog',d=>d.accept());await pg.addInitScript(()=>{window.open=()=>({closed:true,focus(){}});localStorage.setItem('cart',JSON.stringify([{id:1,q:2},{id:2,q:1}]))});
 await pg.goto(base);await pg.waitForTimeout(1200);
 await pg.click('#openCart');await pg.waitForTimeout(400);
 const txt=(await pg.locator('#drawer').innerText()).replace(/[\u202f\u00a0\s,٬.]/g,'');
 ok('bundle label shown',txt.includes('خصمالكمية'));
 ok('bundle discount 200 (10% of 2x1000)',txt.includes('-200')||txt.includes('200-'));
 
 await pg.click('#checkout');await pg.waitForTimeout(300);
 await pg.fill('#name','Ali Test');await pg.fill('#phone','0555123456');await pg.fill('#addr','rue 1 alger');
 const w=pg.locator('#wilaya');await w.selectOption({index:16}).catch(()=>{});
 await pg.click('#form button[type=submit], #form .full');await pg.waitForTimeout(700);
 ok('otp row appears when server demands it',await pg.locator('#otpRow').isVisible());
 await pg.click('#otpSend');await pg.waitForTimeout(300);
 ok('request_otp called',calls.some(c=>c.startsWith('request_otp')&&c.includes('0555123456')));
 await pg.fill('#otp','000000');await pg.click('#otpVerify');await pg.waitForTimeout(300);
 ok('bad code message',/غير صحيح/.test(await pg.locator('#otpMsg').innerText()));
 await pg.fill('#otp','123456');await pg.click('#otpVerify');await pg.waitForTimeout(300);
 ok('good code message',/تم تأكيد/.test(await pg.locator('#otpMsg').innerText()));
 await pg.click('#form button[type=submit], #form .full');await pg.waitForTimeout(700);
 ok('order sent after verification',calls.filter(c=>c==='order').length===2);
 console.log('errs',JSON.stringify(errs));if(errs.length)fails++;
 console.log('FAILS',fails);await br.close();process.exit(fails?1:0)})();
