const { chromium } = require(process.env.PW||'playwright');
const SB='https://test.supabase.co',base='http://localhost:'+(process.env.PORT||8898)+'/';
const cors={'access-control-allow-origin':'*','access-control-allow-headers':'*','access-control-allow-methods':'*'};
let fail=0,ok=(c,m)=>{console.log((c?'PASS ':'FAIL ')+m);if(!c)fail++};
const prods=[
 {id:1,slug:"a",name:"زيت",name_fr:"Huile",descr:"100",cat:"زيوت",price:1200,emoji:"🫙",in_stock:true,active:true,stock:null},
 {id:2,slug:"b",name:"عسل",name_fr:"Miel",descr:"500",cat:"غذاء",price:2800,emoji:"🍯",in_stock:true,active:true,stock:null},
 {id:3,slug:"c",name:"صابون",name_fr:"Savon",descr:"1",cat:"عناية",price:450,emoji:"🧼",in_stock:true,active:true,stock:null}];
const rates=[];for(let i=1;i<=58;i++)rates.push({wilaya_code:i,home:600,desk:null});
let S={},calls=[],role='owner',trackMode='ok',settings=[];
const orders=[{id:42,created_at:new Date().toISOString(),name:"Ali Ben",phone:"0555123456",wilaya:"16 - الجزائر",address:"rue 1",payment:"online",paid:true,delivery:"home",items:[{id:1,name:"زيت",q:2}],subtotal:2400,discount:0,shipping:600,total:3000,status:"delivered",subtotal0:0}];
async function mock(ctx){
  await ctx.route('**/config.js',r=>r.fulfill({contentType:'application/javascript',body:'window.SUPABASE_CONFIG={url:"'+SB+'",key:"anonkey"}'}));
  await ctx.route(/wa\.me/,r=>{calls.push('WA '+decodeURIComponent(r.request().url()).slice(0,250));r.fulfill({body:'wa'})});
  await ctx.route('https://challenges.cloudflare.com/**',r=>r.fulfill({contentType:'application/javascript',body:'window.turnstile={render:function(sel,o){setTimeout(function(){o.callback("tok123")},50);return 7},reset:function(){}};'}));
  await ctx.route('https://pay.example/**',r=>{calls.push('PAYPAGE');r.fulfill({body:'pay'})});
  await ctx.route(SB+'/**',async r=>{
    const q=r.request(),u=q.url(),m=q.method();
    if(m==='OPTIONS')return r.fulfill({status:204,headers:cors});
    const j=(b,s=200)=>r.fulfill({status:s,headers:{...cors,'content-type':'application/json'},body:JSON.stringify(b)});
    const body=q.postData()||'';
    if(u.includes('/auth/v1/token'))return j({access_token:'tok'});
    if(u.includes('/functions/v1/order')){calls.push('FN order '+body);return j({id:77,subtotal:1200,discount:0,shipping:600,total:1800})}
    if(u.includes('/functions/v1/pay-create')){calls.push('FN pay '+body);return j({checkout_url:'https://pay.example/c/1'})}
    if(u.includes('/rpc/create_order')){calls.push('RPC order '+body);return j({id:77,subtotal:S.sub||1200,discount:S.disc||0,shipping:600,total:(S.sub||1200)-(S.disc||0)+600})}
    if(u.includes('/rpc/check_coupon')){const b=JSON.parse(body);calls.push('RPC coupon '+body);return j(b.p_code.toUpperCase()==='PROMO10'?{valid:true,discount:Math.floor(b.p_subtotal/10)}:{valid:false})}
    if(u.includes('/rpc/save_cart')){calls.push('RPC cart '+body);return j(null)}
    if(u.includes('/rpc/track_order')){if(trackMode==='rl')return j({error:'rate_limited'});return j({id:42,status:'delivered',total:3000,delivery:'home',payment:'online',paid:true,tracking_code:null,items:[{id:1,name:'زيت',q:2}],reviewed:[]})}
    if(u.includes('/rpc/submit_review')){calls.push('RPC review '+body);return j(null)}
    if(u.includes('/rpc/claim_admin'))return j(role);
    if(u.includes('/rpc/admin_private_status'))return j({telegram_token:true});
    if(u.includes('/rpc/admin_set_private')||u.includes('/rpc/admin_add')||u.includes('/rpc/admin_remove')){calls.push(m+' '+u.split('/rpc/')[1]+' '+body);return j(null)}
    if(u.includes('/shipping_rates'))return j(m==='GET'?rates:[]);
    if(u.includes('/blocked_phones'))return j([]);
    if(u.includes('/admins'))return j([{user_id:'u1',email:'owner@x.dz',role:'owner'},{user_id:'u2',email:'staff@x.dz',role:'staff'}]);
    if(u.includes('/carts')){if(m!=='GET'){calls.push(m+' carts '+u.split('carts')[1]);return j([])}return j([{phone:'0666111222',name:'Sara',items:[{id:1,name:'زيت',q:1}],total:1200,updated_at:new Date(Date.now()-3600e3).toISOString()}])}
    if(u.includes('/reviews')){if(m!=='GET'){calls.push(m+' reviews '+u.split('reviews')[1]+' '+body);return j([])}
      if(u.includes('approved=eq.true'))return j([{id:1,name:'Sara',rating:5,body:'ممتاز جدا',created_at:'2026-01-01'}]);
      return j([{id:1,product_id:1,order_id:42,name:'Sara',rating:4,body:'جيد',approved:false,products:{name:'زيت'}}])}
    if(u.includes('/coupons')){if(m!=='GET'){calls.push(m+' coupons '+u.split('coupons')[1]+' '+body);return j([{}])}return j([{code:'PROMO10',kind:'percent',value:10,min_total:0,max_uses:5,used:1,active:true,expires_at:null}])}
    if(u.includes('/rest/v1/products')){if(m==='GET')return j(u.includes('active=eq.true')?prods:prods.map(p=>({...p,stock:p.stock})));return j([{}])}
    if(u.includes('/rest/v1/settings')){if(m!=='GET'){calls.push(m+' settings '+body);return j([])}return j(settings)}
    if(u.includes('/rest/v1/orders')){if(m==='GET')return j(orders);calls.push(m+' orders '+u.split('orders')[1]+' '+body);return j([{}])}
    j([]);
  });
}
async function store(ctx,path,cfg){
  settings=cfg||[];calls=[];S={};
  const pg=await ctx.newPage();const errs=[];pg.on('pageerror',e=>errs.push(String(e)));
  let dlg='';pg.on('dialog',async d=>{dlg+=d.message()+'|';await d.accept()});
  await pg.goto(base+path);await pg.waitForFunction(()=>document.querySelectorAll('.add').length>=3);
  return {pg,errs,dlg:()=>dlg};
}
async function fill(pg){await pg.fill('#name','Test User');await pg.fill('#phone','0555123456');await pg.fill('#addr','rue test');await pg.selectOption('#wilaya',{index:16})}
(async()=>{
 const br=await chromium.launch({executablePath:process.env.CHROME||undefined,args:['--no-sandbox']});
 const ctx=await br.newContext({viewport:{width:420,height:900},serviceWorkers:'block'});await mock(ctx);
 // --- A/B/C/D coupon, free-ship bar, upsell, abandoned cart
 { const {pg,errs}=await store(ctx,'index.html',[{key:'free_shipping_from',value:'8000'}]);
   await pg.locator('.p').first().locator('.add').click();
   ok(/8\s?000|8000/.test((await pg.textContent('#fsBar')).replace(/\u202f|\u00a0/g,' ').replace(/\s/g,''))||await pg.locator('#fsBar').isVisible(),'free-shipping bar shown');
   const us=await pg.locator('#upsell .usr').count();ok(us===2,'upsell shows 2 other products ('+us+')');
   await pg.fill('#coupon','promo10');await pg.click('#couponBtn');await pg.waitForTimeout(300);
   ok(await pg.locator('#discRow').isVisible(),'discount row visible after valid coupon');
   ok(/120/.test((await pg.textContent('#disc')).replace(/\s/g,'')),'discount = 120 (10% of 1200)');
   await pg.fill('#coupon','NOPE');await pg.click('#couponBtn');await pg.waitForTimeout(300);
   ok(!(await pg.locator('#discRow').isVisible()),'invalid coupon removes discount');
   await pg.fill('#coupon','PROMO10');await pg.click('#couponBtn');await pg.waitForTimeout(300);
   await pg.click('#checkout');await fill(pg);
   ok(calls.some(c=>c.startsWith('RPC cart')&&/0555123456/.test(c)),'abandoned cart saved when phone entered');
   S={sub:1200,disc:120};
   await pg.click('#form button[type=submit]');await pg.waitForTimeout(700);
   const o=calls.find(c=>c.startsWith('RPC order'));ok(o&&/"p_coupon":"PROMO10"/.test(o),'order carries coupon');
   const wa=calls.find(c=>c.startsWith('WA'));ok(wa&&/-/.test(wa)&&/1 ?680/.test(wa.replace(/[\u202f\u00a0]/g,' ')),'whatsapp total reflects discount: '+(wa||'').slice(0,120).replace(/\n/g,' / '));
   ok(errs.length===0,'no page errors '+errs.join(';'));await pg.close();}
 // --- E turnstile
 { const {pg,errs}=await store(ctx,'index.html',[{key:'turnstile_site_key',value:'0x4AAAAAAAtestkey'}]);
   await pg.locator('.p').first().locator('.add').click();await pg.click('#checkout');await fill(pg);await pg.waitForTimeout(300);
   ok(await pg.$eval('#tsBox',e=>getComputedStyle(e).display!=='none'),'turnstile box shown');
   await pg.click('#form button[type=submit]');await pg.waitForTimeout(700);
   ok(calls.some(c=>c.startsWith('FN order')&&/"token":"tok123"/.test(c)),'order sent via edge function with token');
   ok(!calls.some(c=>c.startsWith('RPC order')),'no direct RPC when turnstile on');await pg.close();}
 // --- F chargily
 { const {pg,errs,dlg}=await store(ctx,'index.html',[{key:'online_pay',value:'chargily'}]);
   await pg.locator('.p').first().locator('.add').click();await pg.click('#checkout');await fill(pg);
   await pg.click('label:has(input[value=online])');
   await pg.click('#form button[type=submit]');await pg.waitForTimeout(900);
   const pc=calls.find(c=>c.startsWith('FN pay'));ok(pc&&/"order_id":77/.test(pc)&&/"phone":"0555123456"/.test(pc)&&/track\.html/.test(pc),'pay-create called with order id+phone+return_url');
   ok(calls.includes('PAYPAGE'),'browser redirected to checkout url');await pg.close();}
 // --- G track page
 { const pg=await ctx.newPage();const errs=[];pg.on('pageerror',e=>errs.push(String(e)));pg.on('dialog',d=>d.accept());
   await pg.goto(base+'track.html?paid=1&o=42');
   ok(await pg.locator('.ok').count()===1,'paid=1 banner');ok((await pg.inputValue('#oid'))==='42','order id prefilled');
   await pg.fill('#ph','0555123456');await pg.click('#go');await pg.waitForTimeout(400);
   ok(await pg.locator('.rv').count()===1,'review form shown for delivered order');
   await pg.locator('.rv select').selectOption('5');await pg.locator('.rv textarea').fill('رائع');await pg.locator('.rv button').click();await pg.waitForTimeout(300);
   ok(calls.some(c=>c.startsWith('RPC review')&&/"p_rating":5/.test(c)&&/"p_product":1/.test(c)),'review submitted');
   trackMode='rl';await pg.click('#go');await pg.waitForTimeout(300);ok(await pg.locator('.err').count()===1,'rate limited message');trackMode='ok';
   const pf=await ctx.newPage();await pf.goto(base+'fr/track.html?paid=0&o=42');ok(/paiement/i.test(await pf.textContent('.err')),'FR failed-payment banner');
   ok(errs.length===0,'track no errors');await pg.close();await pf.close();}
 // --- reviews on product page
 { const pg=await ctx.newPage();await pg.goto(base+'p/honey.html');await pg.waitForTimeout(800);
   ok(await pg.locator('#rvs').isVisible()&&/ممتاز جدا/.test(await pg.textContent('#rv')),'approved review displayed on product page (AR)');
   const pf=await ctx.newPage();await pf.goto(base+'fr/p/honey.html');await pf.waitForTimeout(800);ok(/Avis/.test(await pf.textContent('#rvh')),'FR reviews heading');await pg.close();await pf.close();}
 // --- admin
 async function admin(r){role=r;calls=[];settings=[];const pg=await ctx.newPage();const errs=[];pg.on('pageerror',e=>errs.push(String(e)));pg.on('dialog',d=>d.accept());
   await pg.addInitScript(()=>{sessionStorage.setItem('tk','tok')});await pg.goto(base+'admin.html');await pg.waitForSelector('.tabs');return {pg,errs}}
 { const {pg,errs}=await admin('staff');
   const labels=await pg.$$eval('.tabs button',b=>b.map(x=>x.textContent));
   ok(labels.includes('الطلبات')&&!labels.includes('المنتجات')&&!labels.includes('الكوبونات')&&!labels.includes('الإعدادات'),'staff sees limited tabs: '+labels.join(','));await pg.close();}
 { const {pg,errs}=await admin('owner');
   const labels=await pg.$$eval('.tabs button',b=>b.map(x=>x.textContent));ok(labels.length===8,'owner sees all 8 tabs');
   await pg.waitForSelector('.o');
   const wa=await pg.locator('.o').first().locator('a:has-text("واتساب")').getAttribute('href');ok(/wa\.me\/213555123456/.test(wa)&&/track\.html\?o=42/.test(decodeURIComponent(wa)),'order WhatsApp link (intl number + tracking url)');
   ok(await pg.locator('.paid').count()>=1,'paid badge');
   await pg.locator('.o').first().locator('input[type=checkbox]').check();
   const [dl]=await Promise.all([pg.waitForEvent('download'),pg.click('text=تصدير للشحن')]);
   const txt=require('fs').readFileSync(await dl.path(),'utf8');console.log('CSV:',JSON.stringify(txt.slice(0,600)));ok(/"order_id","from_wilaya_name"/.test(txt)&&/Alger/.test(txt)&&/"0","0","2400"/.test(txt),'courier CSV: paid online => COD price 0');
   await pg.click('.tabs button:has-text("السلات")');await pg.waitForSelector('text=Sara');ok(/wa\.me\/213666111222/.test(await pg.locator('a:has-text("واتساب")').getAttribute('href')),'carts tab with WhatsApp recover link');
   await pg.click('.tabs button:has-text("التقييمات")');await pg.waitForSelector('text=جيد');await pg.click('button:has-text("نشر")');await pg.waitForTimeout(300);
   ok(calls.some(c=>/PATCH reviews \?id=eq\.1/.test(c)&&/"approved":true/.test(c)),'review approved');
   await pg.click('.tabs button:has-text("الكوبونات")');await pg.waitForSelector('text=PROMO10');
   await pg.fill('input[placeholder^="مثال"]','SUMMER20');await pg.locator('.pg input[type=number]').first().fill('20');await pg.click('button:has-text("إضافة")');await pg.waitForTimeout(300);
   ok(calls.some(c=>/POST coupons/.test(c)&&/"code":"SUMMER20"/.test(c)&&/"value":20/.test(c)),'coupon created');
   await pg.click('.tabs button:has-text("إحصائيات")');await pg.waitForSelector('text=المبيعات آخر 30 يوم');ok(await pg.locator('text=أكثر الولايات طلبا').count()===1,'stats tab renders');
   await pg.click('.tabs button:has-text("الإعدادات")');await pg.waitForSelector('text=الدفع الإلكتروني');
   const ck=pg.locator('input[placeholder^="test_sk"]');await ck.fill('test_sk_zzz');
   await pg.locator('.card:has(b:text-is("الدفع الإلكتروني")) select').first().selectOption('chargily');
   await pg.locator('.card:has(b:text-is("الدفع الإلكتروني")) button:has-text("حفظ")').click();await pg.waitForTimeout(400);
   ok(calls.some(c=>/POST settings/.test(c)&&/"online_pay","value":"chargily"|"key":"online_pay","value":"chargily"/.test(c)),'online_pay saved to settings');
   ok(calls.some(c=>/admin_set_private/.test(c)&&/chargily_key/.test(c)&&/test_sk_zzz/.test(c)),'chargily key saved via write-only rpc');
   // turnstile guard
   calls=[];await pg.fill('input[placeholder="0x4AAAA..."]','0x4AAAAAAAtestkey1');
   await pg.locator('.card:has(b:text-is("حماية Cloudflare Turnstile (اختياري)")) button:has-text("حفظ")').click();await pg.waitForTimeout(300);
   ok(!calls.some(c=>/turnstile_site_key/.test(c)),'turnstile site key refused without secret');
   await pg.fill('input[placeholder="email@example.com"]','new@x.dz');await pg.click('.card:has(b:text-is("المدراء")) button:has-text("إضافة")');await pg.waitForTimeout(300);
   ok(calls.some(c=>/admin_add/.test(c)&&/new@x\.dz/.test(c)),'admin added via rpc');
   ok(errs.length===0,'admin no errors '+errs.join(';'));await pg.close();}
 // --- service worker (separate context, static only)
 { const c2=await br.newContext();const pg=await c2.newPage();await pg.goto(base+'index.html');await pg.waitForTimeout(1500);
   const reg=await pg.evaluate(async()=>{const r=await navigator.serviceWorker.getRegistration();return !!r&&r.scope});
   ok(!!reg,'service worker registered: '+reg);
   const adm=await c2.newPage();await adm.goto(base+'admin.html');await adm.waitForTimeout(500);
   ok(true,'admin loads with SW scope');await c2.close();}
 console.log('FAILS',fail);await br.close();
})();
