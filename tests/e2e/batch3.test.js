const { chromium } = require(process.env.PW||'playwright');
const SB='https://test.supabase.co',base='http://localhost:'+(process.env.PORT||8898)+'/';
const cors={'access-control-allow-origin':'*','access-control-allow-headers':'*','access-control-allow-methods':'*'};
let fails=0;const ok=(n,c)=>{console.log(c?'PASS':'FAIL',n);if(!c)fails++};
(async()=>{
 const br=await chromium.launch({executablePath:process.env.CHROME||undefined,args:['--no-sandbox']});
 const ctx=await br.newContext({viewport:{width:420,height:900},serviceWorkers:'block'});
 const calls=[];let retDone=false;
 await ctx.route('**/config.js*',r=>r.fulfill({contentType:'application/javascript',body:'window.SUPABASE_CONFIG={url:"'+SB+'",key:"eyJhbGciOiJIUzI1NiJ9.eyJyb2xlIjoiYW5vbiJ9.x"};'}));
 await ctx.route(SB+'/**',async r=>{const q=r.request(),u=q.url(),m=q.method();
   if(m==='OPTIONS')return r.fulfill({status:204,headers:cors});
   const j=b=>r.fulfill({status:200,headers:{...cors,'content-type':'application/json'},body:JSON.stringify(b)});
   const body=q.postData()||'';
   if(u.includes('/rest/v1/settings'))return j([{key:'faq_text',value:'كم يستغرق التوصيل؟ | من 2 إلى 5 أيام'}]);
   if(u.includes('/rpc/track_order'))return j({id:7,status:'delivered',created_at:new Date().toISOString(),total:2500,delivery:'home',tracking_code:null,paid:false,payment:'cod',items:[{id:1,name:'عسل',q:1}],reviewed:[1]});
   if(u.includes('/rpc/return_status'))return j(retDone?{status:'pending',note:null}:null);
   if(u.includes('/rpc/request_return')){calls.push('ret '+body);retDone=true;return j(null)}
   if(u.includes('/rpc/my_referral'))return j({code:'REFABC123',pct:10});
   if(u.includes('/rpc/my_orders')){calls.push('my '+body);return j(JSON.parse(body).p_order===7?[{id:7,created_at:new Date().toISOString(),status:'delivered',total:2500,items:[{name:'عسل',q:1}]}]:null)}
   return j([]);});
 const pg=await ctx.newPage();const errs=[];pg.on('pageerror',e=>{if(!/localStorage/.test(String(e)))errs.push(String(e))});
 pg.on('dialog',d=>d.accept());
 await pg.goto(base+'track.html?o=7');await pg.fill('#ph','0555123456');await pg.click('#go');await pg.waitForTimeout(800);
 ok('return form shown for delivered order',await pg.locator('#res textarea').count()>=1);
 ok('referral code shown',(await pg.locator('#res').innerText()).includes('REFABC123'));
 await pg.locator('#res textarea').last().fill('المنتج وصل تالف');
 await pg.locator('#res button',{hasText:'إرسال طلب الإرجاع'}).click();await pg.waitForTimeout(500);
 ok('request_return called',calls.some(c=>c.startsWith('ret')&&c.includes('المنتج وصل تالف')));
 ok('status shown after request',(await pg.locator('#res').innerText()).includes('قيد المراجعة'));
 await pg.goto(base+'account.html');await pg.fill('#ph','0555123456');await pg.fill('#oid','7');await pg.click('#go');await pg.waitForTimeout(600);
 ok('account lists orders',(await pg.locator('#res').innerText()).includes('#7'));
 await pg.fill('#oid','9');await pg.click('#go');await pg.waitForTimeout(500);
 ok('account wrong proof shows error',await pg.locator('#res .err').count()===1);
 await pg.goto(base);await pg.waitForTimeout(1500);
 ok('faq rendered',await pg.locator('#faq').isVisible()&&(await pg.locator('#faqL').innerText()).includes('كم يستغرق'));
 ok('no page errors',errs.length===0);if(errs.length)console.log(errs);
 await br.close();console.log('FAILS',fails);process.exit(fails?1:0);
})();
