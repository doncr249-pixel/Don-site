const { chromium } = require(process.env.PW||'playwright');
(async()=>{const br=await chromium.launch({executablePath:process.env.CHROME||undefined,args:['--no-sandbox']});
const ctx=await br.newContext({serviceWorkers:'block'});const pg=await ctx.newPage();const errs=[];pg.on('pageerror',e=>errs.push(e.message));
let fails=0;const ok=(n,c)=>{console.log(c?'PASS':'FAIL',n);if(!c)fails++};
await ctx.route('**/config.js',r=>r.fulfill({contentType:'text/javascript',body:'window.SUPABASE_CONFIG={url:"https://x.supabase.co",key:"eyJhbGciOiJIUzI1NiJ9.eyJyb2xlIjoiYW5vbiJ9.x"}'}));
const prod={id:9,slug:'oil',name:'زيت الأركان',descr:'زيت',cat:'زيوت',price:1200,old_price:null,emoji:'🫒',image_url:null,active:true,in_stock:true,stock:null,variant_label:'الحجم',variant_label_fr:'Taille',
 variants:[{id:'v1',label:'100 مل',label_fr:'100 ml',price:1200,old:null,stock:null,in:true},{id:'v2',label:'250 مل',label_fr:'250 ml',price:2500,old:3000,stock:2,in:true},{id:'v3',label:'500 مل',label_fr:'500 ml',price:4500,old:null,stock:null,in:false}]};
const plain={id:1,slug:'p1',name:'صابون',descr:'x',cat:'c',price:500,old_price:null,emoji:'🧼',active:true,in_stock:true,stock:null,variants:[]};
let orderArgs=null;
await ctx.route('https://x.supabase.co/**',async r=>{const u=r.request().url();
 if(u.includes('/rpc/create_order')){orderArgs=JSON.parse(r.request().postData());return r.fulfill({json:{id:77,total:5000,phone:'0555'}})}
 if(u.includes('/products'))return r.fulfill({json:[prod,plain]});
 if(u.includes('/settings'))return r.fulfill({json:[{key:'store_name',value:'T'}]});
 return r.fulfill({json:[]})});
await pg.goto('http://localhost:'+(process.env.PORT||8898)+'/product.html?s=oil');await pg.waitForTimeout(1000);
const btns=pg.locator('#vars .vbtn');ok('3 variant buttons',await btns.count()===3);
ok('unavailable disabled',await btns.nth(2).isDisabled());
ok('first available preselected',await pg.locator('#vars .vbtn.on').count()===1&&/1.?.?200/.test(await pg.locator('#pr').innerText()));
await btns.nth(1).click();await pg.waitForTimeout(200);
ok('price updates to 2500',/2.?.?500/.test(await pg.locator('#pr').innerText()));
await pg.evaluate(()=>window.addEventListener('beforeunload',()=>sessionStorage.setItem('c',localStorage.getItem('cart'))));
await pg.click('#add');await pg.waitForTimeout(600);
ok('stored cart has v2',(await pg.evaluate(()=>sessionStorage.getItem('c')||'')).includes('"v":"v2"'));
await pg.goto('http://localhost:'+(process.env.PORT||8898)+'/product.html?s=oil');await pg.waitForTimeout(800);
ok('addToStoredCart blocks when no choice',await pg.evaluate(()=>{window.SELV="";return addToStoredCart(9)})===false);
// add 250ml via storage then second variant, check cart on home
await pg.evaluate(()=>{localStorage.setItem('cart',JSON.stringify([{id:9,v:'v1',q:1},{id:9,v:'v2',q:2},{id:1,q:1}]))});
await pg.goto('http://localhost:'+(process.env.PORT||8898)+'/#cart');await pg.waitForTimeout(1200);
const txt=await pg.locator('body').innerText();
ok('cart shows both variant labels',txt.includes('100 مل')&&txt.includes('250 مل'));
const total=1200+2500*2+500;
ok('total '+total,txt.replace(/[,٬\s.\u202f\u00a0]/g,'').includes(String(total)));
console.log('errs',JSON.stringify(errs));console.log('FAILS',fails);await br.close()})();
