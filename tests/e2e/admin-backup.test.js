const { chromium } = require(process.env.PW||'playwright');const crypto=require('crypto');const fs=require('fs');
const SB='https://test.supabase.co',base='http://localhost:'+(process.env.PORT||8898)+'/';
const cors={'access-control-allow-origin':'*','access-control-allow-headers':'*','access-control-allow-methods':'*'};
let fails=0;const ok=(n,c)=>{console.log(c?'PASS':'FAIL',n);if(!c)fails++};
(async()=>{
 const br=await chromium.launch({executablePath:process.env.CHROME||undefined,args:['--no-sandbox']});
 const ctx=await br.newContext({acceptDownloads:true,viewport:{width:420,height:1000},serviceWorkers:'block'});
 const orders=[{id:1,created_at:'2026-12-01T10:00:00Z',name:'=HYPERLINK("http://x")',phone:'0555000001',wilaya:'16',address:'a',delivery:'home',payment:'cod',paid:false,status:'delivered',discount:0,shipping:400,total:3000,items:[{name:'زيت',q:2,vl:'250 مل'}],source:{channel:'facebook'}},
  {id:2,created_at:'2026-12-02T10:00:00Z',name:'Ali',phone:'0555000001',wilaya:'16',address:'a',delivery:'home',payment:'cod',paid:false,status:'new',discount:0,shipping:400,total:1000,items:[],source:null}];
 const calls=[];
 await ctx.route('**/config.js*',r=>r.fulfill({contentType:'application/javascript',body:'window.SUPABASE_CONFIG={url:"'+SB+'",key:"eyJhbGciOiJIUzI1NiJ9.eyJyb2xlIjoiYW5vbiJ9.x"};'}));
 await ctx.route(SB+'/**',async r=>{const q=r.request(),u=q.url(),m=q.method();
   if(m==='OPTIONS')return r.fulfill({status:204,headers:cors});
   const j=b=>r.fulfill({status:200,headers:{...cors,'content-type':'application/json'},body:JSON.stringify(b)});
   if(u.includes('claim_admin'))return j('owner');
   if(u.includes('admin_set_private')){calls.push(JSON.parse(q.postData()));return j(null)}
   if(u.includes('admin_private_status'))return j({});
   if(u.includes('/rest/v1/orders')){const off=+(u.match(/offset=(\d+)/)||[0,0])[1];return j(off===0?orders:[])}
   return j([]);});
 const pg=await ctx.newPage();pg.on('dialog',d=>d.accept());const errs=[];pg.on('pageerror',e=>errs.push(String(e)));
 await pg.addInitScript(()=>{try{sessionStorage.setItem('tk','tok')}catch(e){}});
 await pg.goto(base+'admin.html');await pg.waitForSelector('button:has-text("الإعدادات")',{timeout:8000});
 await pg.click('button:has-text("الإعدادات")');await pg.waitForSelector('text=النسخ الاحتياطي والتصدير',{timeout:8000});
 await pg.click('button:has-text("توليد توكن")');await pg.waitForTimeout(600);
 const tk=await pg.locator('input[readonly]').last().inputValue();
 ok('token is 64 hex',/^[0-9a-f]{64}$/.test(tk));
 const c=calls.find(x=>x.p_key==='backup_token_hash');
 ok('only SHA-256 hash stored, not token',!!c&&c.p_value===crypto.createHash('sha256').update(tk).digest('hex')&&c.p_value!==tk);
 const [d1]=await Promise.all([pg.waitForEvent('download'),pg.click('button:has-text("الطلبات CSV")')]);
 const csv=fs.readFileSync(await d1.path(),'utf8');
 ok('CSV has BOM and header',csv.startsWith('\ufeffid,created_at'));
 ok('formula injection neutralised',csv.includes('"\'=HYPERLINK')&&!/,"=HYPERLINK/.test(csv));
 ok('items column readable',csv.includes('زيت (250 مل) x2'));
 const [d2]=await Promise.all([pg.waitForEvent('download'),pg.click('button:has-text("الزبائن CSV")')]);
 const cc=fs.readFileSync(await d2.path(),'utf8').split('\r\n');
 ok('customers aggregated per phone',cc.length===2&&cc[1].includes('"0555000001"')&&cc[1].includes('"4000"'));
 const [d3]=await Promise.all([pg.waitForEvent('download'),pg.click('button:has-text("نسخة كاملة JSON")')]);
 const bj=JSON.parse(fs.readFileSync(await d3.path(),'utf8'));
 ok('full backup has orders and no secrets',bj.orders.length===2&&!('private_settings' in bj)&&!('admins' in bj));
 console.log('errs',JSON.stringify(errs));if(errs.length)fails++;
 console.log('FAILS',fails);await br.close();process.exit(fails?1:0)})();
