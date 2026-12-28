const { chromium } = require(process.env.PW||'playwright');
const SB='https://test.supabase.co',base='http://localhost:'+(process.env.PORT||8898)+'/';
const cors={'access-control-allow-origin':'*','access-control-allow-headers':'*','access-control-allow-methods':'*'};
const fs=require('fs');
let fails=0;const ok=(n,c)=>{console.log(c?'PASS':'FAIL',n);if(!c)fails++};
(async()=>{
 const br=await chromium.launch({executablePath:process.env.CHROME||undefined,args:['--no-sandbox']});
 const mk=async(SET,extra)=>{const ctx=await br.newContext({viewport:{width:420,height:900},serviceWorkers:'block'});
  const P=(id,slug,price)=>({id,slug,name:'منتج '+id,descr:'x',cat:'c',price,emoji:'🧴',active:true,in_stock:true,stock:null,variants:[]});
  await ctx.route('**/config.js*',r=>r.fulfill({contentType:'application/javascript',body:'window.SUPABASE_CONFIG={url:"'+SB+'",key:"eyJhbGciOiJIUzI1NiJ9.eyJyb2xlIjoiYW5vbiJ9.x"};'}));
  await ctx.route(SB+'/**',async r=>{const q=r.request(),u=q.url(),m=q.method();
   if(m==='OPTIONS')return r.fulfill({status:204,headers:cors});
   const j=b=>r.fulfill({status:200,headers:{...cors,'content-type':'application/json'},body:JSON.stringify(b)});
   if(extra&&extra(u,m,q,j))return;
   if(u.includes('/rest/v1/products'))return j([P(1,'p1',1000),P(2,'p2',2000)]);
   if(u.includes('/rest/v1/settings'))return j(SET);
   return j([]);});
  return ctx};
 const errs=[];
 // 1) عرض + ثقة + رابط الشراء
 const soon=new Date(Date.now()+3*3600e3+5000).toISOString();
 let ctx=await mk([{key:'offer_text',value:'🔥 عرض الأسبوع'},{key:'offer_end',value:soon},{key:'trust_text',value:'🚚|التوصيل لـ58 ولاية\n💵|الدفع عند الاستلام'}]);
 let pg=await ctx.newPage();pg.on('pageerror',e=>{if(!/localStorage/.test(String(e)))errs.push(String(e))});
 await pg.goto(base+'index.html?buy=p2');await pg.waitForTimeout(1600);
 ok('offer bar with live countdown',await pg.locator('#offerBar').isVisible()&&/0[23]:\d\d:\d\d/.test(await pg.locator('#offerBar').innerText()));
 ok('trust badges rendered',(await pg.locator('#trust').innerText()).includes('الدفع عند الاستلام'));
 ok('buy link adds product and opens cart',await pg.locator('#drawer.show').count()===1&&(await pg.locator('#drawer').innerText()).includes('منتج 2'));
 await pg.reload();await pg.waitForTimeout(1200);
 ok('buy link not re-added on reload',(await pg.locator('#drawer').innerText()).split('منتج 2').length===2);
 await ctx.close();
 // 2) عرض منتهي: لا شريط
 ctx=await mk([{key:'offer_text',value:'منتهي'},{key:'offer_end',value:new Date(Date.now()-1000).toISOString()}]);
 pg=await ctx.newPage();await pg.goto(base+'index.html');await pg.waitForTimeout(1200);
 ok('expired offer hidden',await pg.locator('#offerBar').count()===0);
 ok('no trust section when empty',!(await pg.locator('#trust').isVisible()));
 await ctx.close();
 // 2b) هوية بصرية من الإعدادات
 ctx=await mk([{key:'color_main',value:'#aa0000'},{key:'color_accent',value:'#00aa00'},{key:'logo_url',value:'https://img.test/logo.png'}]);
 await ctx.route('https://img.test/**',r=>r.fulfill({contentType:'image/gif',body:Buffer.from('R0lGODlhAQABAAAAACH5BAEKAAEALAAAAAABAAEAAAICTAEAOw==','base64')}));
 pg=await ctx.newPage();await pg.goto(base+'index.html');await pg.waitForTimeout(1500);
 ok('theme main color applied',(await pg.evaluate(()=>document.documentElement.style.getPropertyValue('--main')))==='#aa0000'&&(await pg.evaluate(()=>document.documentElement.style.getPropertyValue('--main-d')))==='#7a0000');
 ok('theme accent applied',(await pg.evaluate(()=>document.documentElement.style.getPropertyValue('--accent')))==='#00aa00');
 ok('logo image added once',await pg.locator('a.logo img.brandlogo').count()===1);
 await pg.goto(base+'track.html');await pg.waitForTimeout(1200);
 ok('theme reaches other pages (button color)',(await pg.evaluate(()=>getComputedStyle(document.querySelector('button')).backgroundColor))==='rgb(170, 0, 0)');
 await ctx.close();
 ctx=await mk([{key:'color_main',value:'red;}</style>'},{key:'logo_url',value:'javascript:alert(1)'}]);
 pg=await ctx.newPage();await pg.goto(base+'index.html');await pg.waitForTimeout(1200);
 ok('invalid color/logo ignored',(await pg.evaluate(()=>document.documentElement.style.getPropertyValue('--main')))===''&&await pg.locator('a.logo img').count()===0);
 await ctx.close();
 // 3) استيراد CSV في الأدمين
 const posted=[];
 ctx=await mk([],(u,m,q,j)=>{
   if(u.includes('claim_admin')){j('owner');return true}
   if(u.includes('/rest/v1/products')&&m==='POST'){posted.push(JSON.parse(q.postData()));j([]);return true}
   if(u.includes('/rest/v1/products')){j([{id:1,slug:'p1',name:'قديم',descr:'',cat:'',price:100,emoji:'🧴',active:true,in_stock:true,variants:[]}]);return true}
   return false});
 pg=await ctx.newPage();pg.on('pageerror',e=>errs.push(String(e)));pg.on('dialog',d=>d.accept());
 await pg.addInitScript(()=>{try{sessionStorage.setItem('tk','tok')}catch(e){}});
 await pg.goto(base+'admin.html');await pg.waitForSelector('button:has-text("المنتجات")',{timeout:8000});await pg.click('button:has-text("المنتجات")');
 await pg.waitForSelector('text=استيراد / تصدير',{timeout:5000});
 fs.writeFileSync('/tmp/imp.csv','\uFEFFslug,name,price,stock\np1,"منتج, معدّل",1500,5\nnew-item,جديد,800,\n');
 await pg.setInputFiles('input[type=file][accept=".csv,text/csv"]',{name:'imp.csv',mimeType:'text/csv',buffer:fs.readFileSync('/tmp/imp.csv')});
 await pg.waitForTimeout(800);
 const body=posted.flat();
 ok('csv import posts 2 rows with quoted comma name',body.length===2&&body[0].name==='منتج, معدّل'&&body[0].price===1500&&body[1].slug==='new-item'&&body[1].stock===null&&!('descr_fr' in body[0]));
 fs.writeFileSync('/tmp/bad.csv','slug,name,price\nBad Slug!,x,abc\n');
 posted.length=0;
 await pg.setInputFiles('input[type=file][accept=".csv,text/csv"]',{name:'bad.csv',mimeType:'text/csv',buffer:fs.readFileSync('/tmp/bad.csv')});
 await pg.waitForTimeout(500);
 ok('invalid csv rejected, nothing posted',posted.length===0&&(await pg.locator('body').innerText()).includes('أسطر غير صالحة'));
 posted.length=0;
 await pg.click('button:has-text("نسخ")');await pg.waitForTimeout(600);
 const cp=posted.flat()[0]||{};
 ok('duplicate creates hidden copy',cp.active===false&&/\(نسخة\)/.test(cp.name||'')&&/^p1-copy-/.test(cp.slug||'')&&!('id' in cp));
 ok('no page errors',errs.length===0);if(errs.length)console.log(errs);
 await br.close();console.log('FAILS',fails);process.exit(fails?1:0);
})();
