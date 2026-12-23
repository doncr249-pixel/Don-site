// يولّد صور معاينة 1200x630 لكل منتج (عربي + فرنسي) في og/
const { chromium } = require(process.env.PW||'playwright');
const fs=require('fs');
const path=require('path');const ROOT=path.resolve(__dirname,'..','..');
const P=JSON.parse(fs.readFileSync(path.join(__dirname,'products.json'),'utf8')).map(p=>({...p,nameFr:p.nfr||p.name,descFr:p.dfr||p.desc}));
const B=JSON.parse(fs.readFileSync(path.join(ROOT,'brand.json'),'utf8'));const brand={ar:B.name,fr:B.name_fr||'Boutique Nature'};
const fmt=(n,l)=>n.toLocaleString('fr-DZ').replace(/\u202f|\u00a0/g,' ')+(l==='fr'?' DA':' دج');
(async()=>{
 fs.mkdirSync(path.join(ROOT,'og'),{recursive:true});
 const br=await chromium.launch({executablePath:process.env.CHROME||undefined,args:['--no-sandbox']});
 const pg=await br.newPage({viewport:{width:1200,height:630}});
 for(const p of P) for(const l of ['ar','fr']){
  const name=l==='fr'?p.nameFr:p.name, desc=l==='fr'?p.descFr:p.desc;
  const html=`<html dir="${l==='ar'?'rtl':'ltr'}"><body style="margin:0;width:1200px;height:630px;background:linear-gradient(135deg,#1f6f5c,#0f3f34);font-family:'Noto Sans Arabic','Noto Sans',Arial,sans-serif;color:#fff;display:flex;align-items:center;justify-content:space-between;padding:0 90px;box-sizing:border-box">
  <div style="flex:1"><div style="font-size:34px;opacity:.85;margin-bottom:18px">${brand[l]}</div>
  <div style="font-size:84px;font-weight:700;line-height:1.15">${name}</div>
  <div style="font-size:38px;opacity:.9;margin-top:12px">${desc}</div>
  <div style="display:inline-block;margin-top:34px;background:#e8a33d;color:#222;font-size:56px;font-weight:700;padding:8px 34px;border-radius:18px">${fmt(p.price,l)}</div></div>
  ${p.img&&/^https:\/\//.test(p.img)?`<img src="${p.img}" style="width:420px;height:420px;object-fit:cover;border-radius:28px;margin-${l==='ar'?'right':'left'}:60px;box-shadow:0 20px 40px rgba(0,0,0,.35)">`:`<div style="font-size:260px;line-height:1;margin-${l==='ar'?'right':'left'}:60px">${p.e}</div>`}</body></html>`;
  await pg.setContent(html,{waitUntil:'load',timeout:20000}).catch(()=>{});await pg.waitForTimeout(150);
  await pg.screenshot({path:path.join(ROOT,'og',`${p.slug}${l==='fr'?'-fr':''}.png`)});
 }
 await br.close();console.log('made',P.length*2);
})();
