const { chromium } = require(process.env.PW||'playwright');
const SB='https://test.supabase.co',base='http://localhost:'+(process.env.PORT||8898)+'/';
const cors={'access-control-allow-origin':'*','access-control-allow-headers':'*','access-control-allow-methods':'*'};
let fails=0;const ok=(n,c)=>{console.log(c?'PASS':'FAIL',n);if(!c)fails++};
(async()=>{
 const br=await chromium.launch({executablePath:process.env.CHROME||undefined,args:['--no-sandbox']});
 const ctx=await br.newContext({viewport:{width:420,height:1000},serviceWorkers:'block'});
 const now=new Date().toISOString();
 const orders=[{id:1,created_at:now,total:3700,status:'delivered',wilaya:'16',payment:'cod',paid:false,discount:0,source:{channel:'facebook'},items:[{id:1,name:'زيت',price:1200,q:1,v:'v1'},{id:1,name:'زيت',price:2500,q:1,v:'v2'}]},
   {id:2,created_at:now,total:900,status:'cancelled',wilaya:'16',payment:'cod',paid:false,discount:0,source:null,items:[{id:1,name:'زيت',price:900,q:1,v:'v1'}]}];
 const prod={id:1,slug:'oil',name:'زيت',descr:'x',cat:'c',price:1200,emoji:'🫒',in_stock:true,active:true,variants:[{id:'v1',label:'100',price:1200,in:true},{id:'v2',label:'250',price:2500,in:true}],variant_label:'',variant_label_fr:''};
 let costs=[{product_id:1,variant_id:'v1',cost:700},{product_id:1,variant_id:'v2',cost:1500}];
 let ads=[{id:5,day:now.slice(0,10),channel:'facebook',amount:500}];
 const posts=[];
 await ctx.route('**/config.js*',r=>r.fulfill({contentType:'application/javascript',body:'window.SUPABASE_CONFIG={url:"'+SB+'",key:"eyJhbGciOiJIUzI1NiJ9.eyJyb2xlIjoiYW5vbiJ9.x"};'}));
 await ctx.route(SB+'/**',async r=>{const q=r.request(),u=q.url(),m=q.method();
   if(m==='OPTIONS')return r.fulfill({status:204,headers:cors});
   const j=(b,s=200)=>r.fulfill({status:s,headers:{...cors,'content-type':'application/json'},body:JSON.stringify(b)});
   if(u.includes('claim_admin'))return j('owner');
   if(u.includes('/rest/v1/orders'))return j(orders);
   if(u.includes('/rest/v1/product_costs')){if(m==='GET')return j(costs);if(m==='POST'){posts.push(['costs',JSON.parse(q.postData())]);return j([])}return j([])}
   if(u.includes('/rest/v1/ad_spend')){if(m==='GET')return j(ads);if(m==='POST'){const b=JSON.parse(q.postData());posts.push(['ad',b]);ads.unshift({id:9,...b});return j([b])}return j([])}
   if(u.includes('/rest/v1/products')){if(m==='GET')return j([prod]);posts.push(['prod',m,JSON.parse(q.postData()||'null')]);return j([prod])}
   return j([]);});
 const pg=await ctx.newPage();const errs=[];pg.on('pageerror',e=>errs.push(String(e)));
 await pg.addInitScript(()=>{try{sessionStorage.setItem('tk','tok')}catch(e){}});
 await pg.goto(base+'admin.html');await pg.waitForSelector('text=إحصائيات',{timeout:8000});
 await pg.click('button:has-text("إحصائيات")');await pg.waitForSelector('text=الربح الصافي',{timeout:8000});
 const t=(await pg.locator('body').innerText()).replace(/[\u202f\u00a0\s,٬.]/g,'');
 ok('revenue 3700 (cancelled excluded)',t.includes('3700'));
 ok('cost 2200',t.includes('2200'));
 ok('profit 1000',/1000\D*الربحالصافي/.test(t));
 ok('ROAS 7.4 shown',t.includes('ROAS74'));
 await pg.fill('input[placeholder^="القناة"]','tiktok');await pg.fill('input[placeholder="المبلغ دج"]','300');await pg.click('button:has-text("إضافة"):near(input[placeholder="المبلغ دج"])');await pg.waitForTimeout(500);
 ok('ad spend posted',posts.some(p=>p[0]==='ad'&&p[1].channel==='tiktok'&&p[1].amount===300));
 await pg.click('button:has-text("المنتجات")');await pg.waitForSelector('text=تكلفة المنتج الأساسي',{timeout:5000});
 const vc=pg.locator('input[placeholder="تكلفة"]');ok('variant cost inputs prefilled',await vc.count()===2&&await vc.nth(0).inputValue()==='700');
 await pg.locator('input[placeholder="سري"]').first().fill('400');
 await vc.nth(1).fill('1600');
 await pg.locator('button:has-text("حفظ")').first().click();await pg.waitForTimeout(700);
 const pc=posts.find(p=>p[0]==='costs');
 ok('costs saved separately',!!pc&&pc[1].some(c=>c.variant_id===''&&c.cost===400)&&pc[1].some(c=>c.variant_id==='v2'&&c.cost===1600));
 const pp=posts.find(p=>p[0]==='prod');
 ok('cost NOT in public product body',!!pp&&!JSON.stringify(pp[2]).includes('cost'));
 console.log('errs',JSON.stringify(errs));if(errs.length)fails++;
 console.log('FAILS',fails);await br.close();process.exit(fails?1:0)})();
