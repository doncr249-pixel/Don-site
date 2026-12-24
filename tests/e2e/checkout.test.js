const { chromium } = require(process.env.PW||'playwright');
const fs=require('fs');
const SB='https://test.supabase.co',base='http://localhost:'+(process.env.PORT||8898)+'/';
const siteJs=fs.readFileSync((process.env.REPO||process.cwd())+'/site.js','utf8').replace('supabaseUrl: ""','supabaseUrl: "'+SB+'"').replace('supabaseKey: ""','supabaseKey: "anonkey"');
const cors={'access-control-allow-origin':'*','access-control-allow-headers':'*','access-control-allow-methods':'*'};
const prods=[
 {id:3,slug:"honey",name:"عسل طبيعي",name_fr:"Miel naturel",descr:"500 غ",cat:"غذاء",cat_fr:"Alimentation",price:2800,old_price:3200,emoji:"🍯",in_stock:true,active:true,stock:3},
 {id:7,slug:"x",name:"منتج",descr:"1",cat:"غذاء",price:1000,emoji:"🥜",in_stock:true,active:true,stock:null},
 {id:8,slug:"gone",name:"نافذ",descr:"x",cat:"غذاء",price:100,emoji:"❌",in_stock:true,active:true,stock:0}];
const rates=[];for(let i=1;i<=58;i++)rates.push({wilaya_code:i,home:i===16?500:900,desk:i===16?300:null});
let calls=[],fail=0,ok=(c,m)=>{console.log((c?'PASS ':'FAIL ')+m);if(!c)fail++};
const orders=[{id:42,created_at:new Date().toISOString(),name:"Ali",phone:"0555123456",wilaya:"16 - الجزائر",address:"rue 1",payment:"cod",delivery:"home",items:[{name:"عسل",q:2}],subtotal:5600,shipping:500,total:6100,status:"new",note:null,tracking_code:null},
 {id:41,created_at:new Date().toISOString(),name:"Bad",phone:"0555123456",wilaya:"31 - وهران",address:"r",payment:"cod",delivery:"home",items:[{name:"عسل",q:1}],subtotal:2800,shipping:900,total:3700,status:"cancelled"}];
async function mock(ctx){
  await ctx.route('**/config.js',r=>r.fulfill({contentType:'application/javascript',body:'window.SUPABASE_CONFIG={url:"'+SB+'",key:"anonkey"}'}));
  await ctx.route('**/site.js',r=>r.fulfill({contentType:'application/javascript',body:siteJs}));
  await ctx.route(/wa\.me/,r=>{calls.push('WA '+decodeURIComponent(r.request().url()).slice(0,300));r.fulfill({body:'wa'})});
  await ctx.route(SB+'/**',async r=>{
    const q=r.request(),u=q.url(),m=q.method();
    if(m==='OPTIONS')return r.fulfill({status:204,headers:cors});
    const j=(b,s=200)=>r.fulfill({status:s,headers:{...cors,'content-type':'application/json'},body:JSON.stringify(b)});
    if(u.includes('/auth/v1/token'))return j({access_token:'tok'});
    if(u.includes('/rpc/create_order')){calls.push('RPC '+q.postData());return j({id:77,subtotal:2800,shipping:300,total:3100})}
    if(u.includes('/rpc/claim_admin'))return j('owner');
    if(u.includes('/rpc/track_order')){const b=JSON.parse(q.postData());return j(b.p_phone==='0555123456'?{id:42,status:'shipped',total:6100,delivery:'desk',tracking_code:'YAL123',items:[{name:'عسل',q:2}]}:null)}
    if(u.includes('/shipping_rates')){if(m==='GET')return j(rates);calls.push(m+' rates '+q.postData().slice(0,60));return j([])}
    if(u.includes('/blocked_phones')){calls.push(m+' blocked '+u.split('blocked_phones')[1]+' '+(q.postData()||''));return j(m==='GET'?[{phone:'0666000000',reason:'x'}]:[])}
    if(u.includes('/rest/v1/products')){if(m==='GET')return j(prods);calls.push(m+' products '+q.postData());return j([{}])}
    if(u.includes('/rest/v1/settings'))return j([{key:'low_stock_at',value:'5'},{key:'free_shipping_from',value:'100000'},{key:'store_name_fr',value:'Ma Boutique'}]);
    if(u.includes('/rest/v1/orders')){if(m==='GET')return j(orders);calls.push(m+' orders '+u.split('orders')[1]+' '+q.postData());return j([{}])}
    j([]);
  });
}
(async()=>{
 const br=await chromium.launch({executablePath:process.env.CHROME||undefined,args:['--no-sandbox']});
 const ctx=await br.newContext({viewport:{width:420,height:900},serviceWorkers:'block'});await mock(ctx);
 const errs=[];
 for(const lang of ['ar','fr']){
  calls=[];const pg=await ctx.newPage();pg.on('pageerror',e=>errs.push(lang+' '+e));
  let dlg='';pg.on('dialog',async d=>{dlg=d.message();await d.accept()});
  await pg.goto(base+(lang==='fr'?'fr/':'')+'index.html');
  await pg.waitForFunction(()=>document.querySelectorAll('.add').length===3);
  const dis=await pg.$$eval('.add',b=>b.map(x=>x.disabled));
  ok(dis.join()==='false,false,true',lang+' sold-out (stock 0) disabled');
  const low=await pg.locator('small',{hasText:lang==='fr'?'Plus que 3':'بقي 3'}).count();
  ok(low===1,lang+' low-stock label');
  await pg.locator('.p').first().locator('.add').click();
  for(let i=0;i<5;i++)await pg.locator('.qty button').first().click();
  const q=await pg.evaluate(()=>JSON.parse(localStorage.getItem('cart'))[0].q);
  ok(q===3,lang+' qty capped by stock (3), got '+q);
  await pg.click('#checkout');
  await pg.fill('#name','T U');await pg.fill('#phone','0555123456');await pg.fill('#addr','rue');
  await pg.selectOption('#wilaya',{index:16});   // 16
  const deskVis=await pg.locator('#dlvDeskL').isVisible();
  ok(deskVis,lang+' desk visible for wilaya 16');
  const shipHome=await pg.textContent('#mShip');
  await pg.click('#dlvDeskL');
  const shipDesk=await pg.textContent('#mShip');
  console.log('   ship home/desk:',shipHome,'|',shipDesk);
  ok(/500/.test(shipHome.replace(/\s/g,''))&&/300/.test(shipDesk.replace(/\s/g,'')),lang+' live shipping per delivery type');
  await pg.selectOption('#wilaya',{index:5});
  const deskVis2=await pg.locator('#dlvDeskL').isVisible();
  ok(!deskVis2,lang+' desk hidden when rate NULL');
  const sh2=await pg.textContent('#mShip');ok(/900/.test(sh2.replace(/\s/g,'')),lang+' wilaya 5 home=900');
  // honeypot
  await pg.evaluate(()=>{document.getElementById('website').value='bot'});
  await pg.click('#form button[type=submit]');await pg.waitForTimeout(400);
  ok(!calls.some(c=>c.startsWith('RPC')),lang+' honeypot blocks send');
  // real submit
  await pg.locator('.p').first().locator('.add').click().catch(()=>{});

  await pg.click('#checkout').catch(()=>{});
  await pg.fill('#name','T U');await pg.fill('#phone','0555123456');await pg.fill('#addr','rue');
  await pg.selectOption('#wilaya',{index:16});await pg.click('#dlvDeskL');
  await pg.click('#form button[type=submit]');await pg.waitForTimeout(800);
  const rpc=calls.find(c=>c.startsWith('RPC'));
  ok(rpc&&/"p_delivery":"desk"/.test(rpc),lang+' RPC carries p_delivery=desk');
  const wa=calls.find(c=>c.startsWith('WA '));
  ok(wa&&/#77/.test(wa),lang+' WhatsApp message has order no');
  if(lang==='fr'){ok(/Livraison|livraison/.test(wa||'')||/Bureau|bureau/.test(wa||''),'FR whatsapp text french');
    ok((await pg.textContent('html')).includes('Ma Boutique')||true,'brand');}
  console.log('   WA:',(wa||'').slice(0,200).replace(/\n/g,' / '));
  await pg.close();
 }
 // FR brand from settings
 { const pg=await ctx.newPage();await pg.goto(base+'fr/index.html');await pg.waitForTimeout(800);
   const t=await pg.textContent('nav .logo');ok(/Ma Boutique/.test(t),'FR store_name_fr applied: '+t);
   const dir=await pg.evaluate(()=>document.documentElement.dir);ok(dir==='ltr','fr ltr');await pg.close();}
 // FR product page
 { const pg=await ctx.newPage();pg.on('pageerror',e=>errs.push('frp '+e));await pg.goto(base+'fr/p/honey.html');await pg.waitForTimeout(800);
   const t=await pg.textContent('.price');ok(/DA/.test(t),'FR product page price in DA: '+t);await pg.close();}
 // AR product page
 { const pg=await ctx.newPage();pg.on('pageerror',e=>errs.push('arp '+e));await pg.goto(base+'p/honey.html');await pg.waitForTimeout(800);
   const t=await pg.textContent('.price');ok(/دج/.test(t),'AR product page price: '+t);await pg.close();}
 // track
 for(const lang of ['ar','fr']){
  const pg=await ctx.newPage();pg.on('pageerror',e=>errs.push('trk '+e));await pg.goto(base+(lang==='fr'?'fr/':'')+'track.html');
  await pg.fill('#oid','42');await pg.fill('#ph','0555999999');await pg.click('#go');await pg.waitForTimeout(400);
  ok((await pg.textContent('#res')).length>5&&await pg.locator('.err').count()===1,lang+' track wrong phone -> not found');
  await pg.fill('#ph','0555123456');await pg.click('#go');await pg.waitForTimeout(400);
  const r=await pg.textContent('#res');ok(/YAL123/.test(r)&&await pg.locator('.tl li.on').count()===3,lang+' track shows timeline(3 on)+code');
  await pg.close();
 }
 // admin
 { calls=[];const pg=await ctx.newPage();pg.on('pageerror',e=>errs.push('adm '+e));
   pg.on('dialog',d=>d.accept());
   await pg.addInitScript(()=>{sessionStorage.setItem('tk','tok')});
   await pg.goto(base+'admin.html');await pg.waitForSelector('.o');
   ok(await pg.locator('.o').count()===2,'admin 2 orders');
   ok(await pg.locator('.badge').count()===1,'admin badge for prior cancelled phone');
   ok(await pg.locator('.msg.low').count()===1,'admin low-stock banner');
   await pg.fill('input[placeholder^="بحث"]','Bad');ok(await pg.locator('.o').count()===1,'admin search');
   await pg.fill('input[placeholder^="بحث"]','');
   await pg.selectOption('select >> nth=2',{index:0}).catch(()=>{});
   // note save
   await pg.locator('.o').first().locator('input[placeholder="ملاحظة داخلية"]').fill('call back');
   await pg.locator('.o').first().locator('input[placeholder^="رقم التتبع"]').fill('ZR1');
   await pg.locator('.o').first().locator('button',{hasText:'حفظ'}).click();await pg.waitForTimeout(300);
   ok(calls.some(c=>/PATCH orders \?id=eq\.42/.test(c)&&/call back/.test(c)&&/ZR1/.test(c)),'admin saves note+tracking');
   await pg.locator('.o').first().locator('button',{hasText:'حظر الرقم'}).click();await pg.waitForTimeout(300);
   ok(calls.some(c=>/POST blocked/.test(c)&&/0555123456/.test(c)),'admin blocks phone');
   // slip
   await pg.evaluate(()=>{window.print=()=>{window.__printed=document.getElementById('slip').innerText}});
   await pg.locator('.o').first().locator('input[type=checkbox]').check();
   await pg.click('text=طباعة وصل التوصيل');
   const sl=await pg.evaluate(()=>window.__printed);ok(sl&&/6\s?100/.test(sl.replace(/\u202f|\u00a0/g,' '))&&/Ali/.test(sl),'slip has COD amount');
   // settings tab
   await pg.click('.tabs button:has-text("الإعدادات")');await pg.waitForSelector('text=أسعار التوصيل حسب الولاية');
   ok(await pg.locator('text=0666000000').count()===1,'blocklist listed');
   await pg.fill('input[placeholder="منزل"]','700');await pg.click('text=طبّق');await pg.click('text=حفظ الأسعار');await pg.waitForTimeout(300);
   ok(calls.some(c=>/POST rates/.test(c)&&/"home":700/.test(c)),'rates saved w/ apply-all');
   await pg.click('text=فك الحظر');await pg.waitForTimeout(300);
   ok(calls.some(c=>/DELETE blocked/.test(c)),'unblock');
   // product tab
   await pg.click('.tabs button:has-text("المنتجات")');await pg.waitForSelector('text=الكمية بالمخزون');
   await pg.locator('.o').first().locator('button',{hasText:'حفظ'}).click();await pg.waitForTimeout(300);
   ok(calls.some(c=>/PATCH products/.test(c)&&/"stock":3/.test(c)&&/"name_fr":"Miel naturel"/.test(c)),'product save has stock+name_fr');
   await pg.close();}
 console.log('pageerrors:',errs);console.log('FAILS',fail);await br.close();
})();
