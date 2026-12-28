const { chromium } = require(process.env.PW||'playwright');
const SB='https://test.supabase.co',base='http://localhost:'+(process.env.PORT||8898)+'/';
const cors={'access-control-allow-origin':'*','access-control-allow-headers':'*','access-control-allow-methods':'*'};
let fails=0;const ok=(n,c)=>{console.log(c?'PASS':'FAIL',n);if(!c)fails++};
(async()=>{
 const br=await chromium.launch({executablePath:process.env.CHROME||undefined,args:['--no-sandbox']});
 const ctx=await br.newContext({viewport:{width:420,height:1000},serviceWorkers:'block'});
 const now=new Date().toISOString();const reqs=[];
 const orders=[{id:1,created_at:now,name:'علي',phone:'0555123456',wilaya:'16',address:'شارع 1',total:2500,subtotal:2500,shipping:0,discount:0,status:'delivered',payment:'cod',paid:false,delivery:'home',items:[{id:1,name:'زيت',price:2500,q:1}]}];
 const rep={days:7,orders:3,revenue:9000,delivered:2,cancelled:0,returned:1,aov:3000,top:[{name:'زيت',qty:4}],stale:['صابون'],low:[{name:'عسل',stock:2}],low_variants:[],threshold:5};
 await ctx.route('**/config.js*',r=>r.fulfill({contentType:'application/javascript',body:'window.SUPABASE_CONFIG={url:"'+SB+'",key:"eyJhbGciOiJIUzI1NiJ9.eyJyb2xlIjoiYW5vbiJ9.x"};'}));
 await ctx.route(SB+'/**',async r=>{const q=r.request(),u=q.url(),m=q.method();
   if(m==='OPTIONS')return r.fulfill({status:204,headers:cors});
   const j=b=>r.fulfill({status:200,headers:{...cors,'content-type':'application/json'},body:JSON.stringify(b)});
   if(u.includes('claim_admin'))return j('owner');
   if(u.includes('/rpc/weekly_report'))return j(rep);
   if(u.includes('/rpc/send_report')){reqs.push('send');return j(null)}
   if(u.includes('/rest/v1/settings')&&m==='POST'){reqs.push('set '+q.postData());return j([])}
   if(u.includes('/rpc/demo_counts'))return j({orders:4,carts:2,reviews:1,errors:0});
   if(u.includes('/rpc/admin_reset_demo')){reqs.push('reset '+q.postData());return j({orders:4,carts:2,reviews:1})}
   if(u.includes('/rest/v1/return_requests')){if(m==='PATCH'){reqs.push('patch '+q.postData());return j([])}return j([{id:3,order_id:1,phone:'0555123456',reason:'تالف',status:'pending',admin_note:null,orders:{name:'علي',items:[{name:'زيت',q:1}],total:2500}}])}
   if(u.includes('/rest/v1/orders'))return j(orders);
   return j([]);});
 const pg=await ctx.newPage();const errs=[];pg.on('pageerror',e=>errs.push(String(e)));
 await pg.addInitScript(()=>{try{sessionStorage.setItem('tk','tok')}catch(e){}});
 await pg.goto(base+'admin.html');await pg.waitForSelector('text=إحصائيات',{timeout:8000});
 await pg.click('button:has-text("إحصائيات")');await pg.waitForSelector('text=تقرير المتجر',{timeout:8000});
 const t=await pg.locator('body').innerText();
 ok('report shows top product and low stock',t.includes('زيت ×4')&&t.includes('عسل (2)')&&t.includes('صابون'));
 await pg.click('button:has-text("إرسال إلى تلغرام")');await pg.waitForTimeout(400);
 ok('send_report called',reqs.includes('send'));
 await pg.click('button:has-text("المرتجعات")');await pg.waitForSelector('text=طلبات الإرجاع',{timeout:5000});
 ok('return request listed',(await pg.locator('body').innerText()).includes('تالف'));
 await pg.selectOption('.o select','approved');await pg.fill('.o input','سنتصل بك');await pg.click('.o button:has-text("حفظ")');await pg.waitForTimeout(400);
 ok('return status patched',reqs.some(x=>x.startsWith('patch')&&x.includes('approved')&&x.includes('سنتصل بك')));
 await pg.click('button:has-text("الطلبات")');await pg.waitForSelector('text=#1',{timeout:5000});
 const [pop]=await Promise.all([ctx.waitForEvent('page'),pg.click('button:has-text("فاتورة")')]);await pop.waitForLoadState();
 ok('invoice opens with order data',(await pop.locator('body').innerText()).includes('فاتورة #1')&&(await pop.locator('body').innerText()).includes('علي'));
 await pg.click('button:has-text("الإعدادات")');await pg.waitForSelector('text=نمو وتشغيل',{timeout:5000});
 ok('growth settings card present',await pg.locator('text=كود الإحالة').count()>=1);
 ok('reset card shows counts',(await pg.locator('body').innerText()).includes('4 طلب'));
 pg.once('dialog',d=>d.dismiss());await pg.click('button:has-text("مسح البيانات التجريبية")');await pg.waitForTimeout(300);
 ok('cancelled prompt sends nothing',!reqs.some(x=>x.startsWith('reset')));
 pg.once('dialog',d=>d.accept('مسح'));await pg.click('button:has-text("مسح البيانات التجريبية")');await pg.waitForTimeout(400);
 ok('confirmed reset sends confirmation word',reqs.some(x=>x.startsWith('reset')&&x.includes('مسح')));
 ok('wizard shown first',(await pg.locator('#wizard').innerText()).includes('1/4'));
 await pg.fill('#wizard input >> nth=0','متجر تجريبي');
 await pg.fill('#wizard input >> nth=2','red');
 await pg.click('#wizard button:has-text("حفظ والتالي")');await pg.waitForTimeout(300);
 ok('invalid color blocks step',(await pg.locator('#wizard').innerText()).includes('1/4')&&!reqs.some(x=>x.startsWith('set')));
 await pg.fill('#wizard input >> nth=2','#aa0000');
 await pg.click('#wizard button:has-text("حفظ والتالي")');await pg.waitForTimeout(400);
 ok('valid step saves and moves on',(await pg.locator('#wizard').innerText()).includes('2/4')&&reqs.some(x=>x.startsWith('set')&&x.includes('#aa0000')&&x.includes('store_name')));
 for(const n of [2,3])await pg.click('#wizard button:has-text("حفظ والتالي")'),await pg.waitForTimeout(250);
 await pg.click('#wizard button:has-text("حفظ وإنهاء")');await pg.waitForTimeout(300);
 ok('wizard finishes',(await pg.locator('#wizard').innerText()).includes('انتهى الإعداد'));
 ok('no page errors',errs.length===0);if(errs.length)console.log(errs);
 await br.close();console.log('FAILS',fails);process.exit(fails?1:0);
})();
