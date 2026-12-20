/* ====== إعدادات المتجر: بدّل هنا (ملف واحد لكل الصفحات) ====== */
const CONFIG = {
  whatsapp: "213000000000",     // رقمك بصيغة دولية بدون + ولا 0 في الأول
  phone: "0000000000",
  shipping: 600,                // سعر التوصيل بالدينار
  freeShippingFrom: 8000,       // توصيل مجاني فوق هذا المبلغ
  paymentLink: "",              // رابط الدفع الإلكتروني (مثلا Chargily Pay). فارغ = غير مفعّل
  gaId: "",                     // معرّف Google Analytics مثل G-XXXXXXXXXX (فارغ = غير مفعّل)
  pixelId: "",                  // معرّف Meta Pixel (فارغ = غير مفعّل)
  supabaseUrl: (window.SUPABASE_CONFIG&&SUPABASE_CONFIG.url)||"",   // يجي من config.js (تعبّيه من /admin.html)
  supabaseKey: (window.SUPABASE_CONFIG&&SUPABASE_CONFIG.key)||"",   // المفتاح العام فقط
  brand: "",                    // اسم المتجر: يتبدل من لوحة التحكم
  social: {}                    // روابط التواصل: تتعبى من لوحة التحكم
};
/* لوحة التحكم فقط: إذا config.js فارغ نستعمل الربط المحفوظ في متصفح المدير */
if(window.IS_ADMIN&&!CONFIG.supabaseUrl){try{CONFIG.supabaseUrl=localStorage.getItem("sb_url")||"";CONFIG.supabaseKey=localStorage.getItem("sb_key")||""}catch(e){}}
let PRODUCTS = [
  {id:1,slug:"habba-baraka",name:"زيت حبة البركة",desc:"100 مل",cat:"زيوت",price:1200,old:1500,e:"🫙"},
  {id:2,slug:"argan",name:"زيت الأركان",desc:"50 مل",cat:"زيوت",price:2200,e:"🌰"},
  {id:3,slug:"honey",name:"عسل طبيعي",desc:"500 غ",cat:"غذاء",price:2800,old:3200,e:"🍯"},
  {id:4,slug:"soap",name:"صابون طبيعي",desc:"قطعة",cat:"عناية",price:450,e:"🧼"},
  {id:5,slug:"hand-cream",name:"كريم اليدين",desc:"75 مل",cat:"عناية",price:900,e:"🧴"},
  {id:6,slug:"shampoo",name:"شامبو طبيعي",desc:"250 مل",cat:"عناية",price:1400,e:"🌿"}
];
/* ====== تتبع الزوار والمبيعات (يخدم برك إذا حطيت المعرّفات) ====== */
let _tr=false;
function initTracking(){
  if(_tr||window.NO_TRACK)return;_tr=true;
  if(CONFIG.gaId){
    var s=document.createElement("script");s.async=true;
    s.src="https://www.googletagmanager.com/gtag/js?id="+encodeURIComponent(CONFIG.gaId);
    document.head.appendChild(s);
    window.dataLayer=window.dataLayer||[];
    window.gtag=function(){dataLayer.push(arguments)};
    gtag("js",new Date());gtag("config",CONFIG.gaId);
  }
  if(CONFIG.pixelId){
    !function(f,b,e,v,n,t,s){if(f.fbq)return;n=f.fbq=function(){n.callMethod?n.callMethod.apply(n,arguments):n.queue.push(arguments)};if(!f._fbq)f._fbq=n;n.push=n;n.loaded=!0;n.version="2.0";n.queue=[];t=b.createElement(e);t.async=!0;t.src=v;s=b.getElementsByTagName(e)[0];s.parentNode.insertBefore(t,s)}(window,document,"script","https://connect.facebook.net/en_US/fbevents.js");
    fbq("init",CONFIG.pixelId);fbq("track","PageView");
  }
}
function track(ev,data){
  try{if(window.fbq)fbq("track",ev,data||{})}catch(e){}
  try{if(window.gtag)gtag("event",ev==="AddToCart"?"add_to_cart":ev==="Purchase"?"purchase":ev,{value:data&&data.value,currency:"DZD"})}catch(e){}
}

/* ====== قاعدة البيانات (Supabase): المنتجات والطلبات ====== */
const SB = {
  on(){return !!(CONFIG.supabaseUrl&&CONFIG.supabaseKey)},
  headers(){return {apikey:CONFIG.supabaseKey,Authorization:"Bearer "+CONFIG.supabaseKey,"Content-Type":"application/json"}},
  async get(path){
    const r=await fetch(CONFIG.supabaseUrl+"/rest/v1/"+path,{headers:SB.headers()});
    if(!r.ok)throw new Error("HTTP "+r.status);
    return r.json();
  },
  async rpc(fn,body){
    const r=await fetch(CONFIG.supabaseUrl+"/rest/v1/rpc/"+fn,{method:"POST",headers:SB.headers(),body:JSON.stringify(body)});
    const j=await r.json().catch(()=>null);
    if(!r.ok){const e=new Error((j&&j.message)||("HTTP "+r.status));e.status=r.status;throw e}
    return j;
  }
};
/* يطبّق إعدادات لوحة التحكم على CONFIG (أرقام وروابط عامة فقط) */
function applySettings(rows){
  const m={};(rows||[]).forEach(x=>{m[x.key]=x.value});
  const num=v=>{const n=Number(v);return isFinite(n)&&String(v).trim()!==""?n:null};
  if(m.store_name&&m.store_name.length>=2&&m.store_name.length<=40&&!/[<>]/.test(m.store_name))CONFIG.brand=m.store_name;
  if(m.whatsapp)CONFIG.whatsapp=String(m.whatsapp).replace(/\D/g,"");
  if(m.phone)CONFIG.phone=String(m.phone).replace(/[^0-9+]/g,"");
  if(m.payment_link&&/^https:\/\//.test(m.payment_link))CONFIG.paymentLink=m.payment_link;
  if(m.ga_id&&/^G-[A-Z0-9]+$/.test(m.ga_id))CONFIG.gaId=m.ga_id;
  if(m.pixel_id&&/^[0-9]{5,20}$/.test(m.pixel_id))CONFIG.pixelId=m.pixel_id;
  if(num(m.shipping_fee)!==null)CONFIG.shipping=num(m.shipping_fee);
  if(num(m.free_shipping_from)!==null)CONFIG.freeShippingFrom=num(m.free_shipping_from);
  ["instagram","facebook","tiktok"].forEach(k=>{if(m[k]&&/^https:\/\//.test(m[k]))CONFIG.social[k]=m[k]});
}
let _remote;
function loadRemote(){return _remote||(_remote=_load())}
async function _load(){
  if(!SB.on()){initTracking();return false}
  try{
    const [prods,sets]=await Promise.all([SB.get("products?active=eq.true&order=id"),SB.get("settings?select=key,value")]);
    if(Array.isArray(prods)&&prods.length){
      PRODUCTS=prods.map(r=>({id:r.id,slug:r.slug,name:r.name,desc:r.descr||"",cat:r.cat||"",price:r.price,old:r.old_price||undefined,e:r.emoji||"🛍️",img:(r.image_url&&/^https:\/\//.test(r.image_url))?r.image_url:"",inStock:r.in_stock!==false}));
    }
    applySettings(sets);
    return true;
  }catch(e){return false}
  finally{initTracking()}
}
/* اسم المتجر: نبدّلو في النصوص الظاهرة (الزواحف لي ما تشغّلش JS تشوف الاسم الثابت: tools/rebrand.py) */
const DEFAULT_BRAND="متجر الطبيعة";
function applyBrand(){
  const b=CONFIG.brand;if(!b||b===DEFAULT_BRAND||window.NO_TRACK||!document.body)return;
  const w=document.createTreeWalker(document.body,NodeFilter.SHOW_TEXT);let n;
  while((n=w.nextNode())){const t=n.parentNode.nodeName;if(t==="SCRIPT"||t==="STYLE")continue;if(n.nodeValue.includes(DEFAULT_BRAND))n.nodeValue=n.nodeValue.split(DEFAULT_BRAND).join(b)}
  document.title=document.title.split(DEFAULT_BRAND).join(b);
}
loadRemote().then(()=>{if(document.readyState==="loading")document.addEventListener("DOMContentLoaded",applyBrand);else applyBrand()});
