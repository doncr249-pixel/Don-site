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
  brandFr: "",                  // الاسم بالفرنسية
  turnstileKey:"",onlinePay:"",stripeRate:0,stripeCur:"usd",redotId:"",redotRate:0,lowStock: 5,
  brand: "",                    // اسم المتجر: يتبدل من لوحة التحكم
  social: {}                    // روابط التواصل: تتعبى من لوحة التحكم
};
/* لوحة التحكم فقط: إذا config.js فارغ نستعمل الربط المحفوظ في متصفح المدير */
if(window.IS_ADMIN&&!CONFIG.supabaseUrl){try{CONFIG.supabaseUrl=localStorage.getItem("sb_url")||"";CONFIG.supabaseKey=localStorage.getItem("sb_key")||""}catch(e){}}
let PRODUCTS = [
  {id:1,slug:"habba-baraka",name:"زيت حبة البركة",desc:"100 مل",cat:"زيوت",price:1200,old:1500,e:"🫙",nameFr:"Huile de nigelle",descFr:"100 ml",catFr:"Huiles"},
  {id:2,slug:"argan",name:"زيت الأركان",desc:"50 مل",cat:"زيوت",price:2200,e:"🌰",nameFr:"Huile d'argan",descFr:"50 ml",catFr:"Huiles"},
  {id:3,slug:"honey",name:"عسل طبيعي",desc:"500 غ",cat:"غذاء",price:2800,old:3200,e:"🍯",nameFr:"Miel naturel",descFr:"500 g",catFr:"Alimentation"},
  {id:4,slug:"soap",name:"صابون طبيعي",desc:"قطعة",cat:"عناية",price:450,e:"🧼",nameFr:"Savon naturel",descFr:"1 pièce",catFr:"Soins"},
  {id:5,slug:"hand-cream",name:"كريم اليدين",desc:"75 مل",cat:"عناية",price:900,e:"🧴",nameFr:"Crème pour les mains",descFr:"75 ml",catFr:"Soins"},
  {id:6,slug:"shampoo",name:"شامبو طبيعي",desc:"250 مل",cat:"عناية",price:1400,e:"🌿",nameFr:"Shampooing naturel",descFr:"250 ml",catFr:"Soins"}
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


/* ====== اللغة: العربية / الفرنسية (حسب lang في وسم html) ====== */
const LANG=document.documentElement.lang==="fr"?"fr":"ar";
const I18N={
  ar:{waHello:"السلام عليكم، حاب نطلب: ",cur:"دج",all:"الكل",add:"أضف للسلة",soldOut:"نفذت الكمية",left:n=>"بقي "+n+" فقط",empty:"السلة فارغة",free:"مجاني",pickWilaya:"اختار الولاية",
    shipCalc:"حسب الولاية",noOnline:"الدفع الإلكتروني غير مفعّل بعد. اختار الدفع عند الاستلام.",sending:"جاري تسجيل الطلب...",confirm:"تأكيد الطلب",
    done:n=>"تم تسجيل طلبك"+(n?" رقم #"+n:"")+". اضغط موافق لتأكيده عبر واتساب.",home:"للمنزل",desk:"للمكتب",
    waNew:"طلب جديد 🛒",waShip:"التوصيل",waTotal:"الإجمالي",waName:"الاسم",waPhone:"الهاتف",waWilaya:"الولاية",waAddr:"العنوان",waPay:"الدفع",
    waDelivery:"نوع التوصيل",coupon:"كود الخصم",couponApply:"تطبيق",couponBad:"كود غير صالح أو منتهي",couponOk:d=>"تم الخصم: -"+d,discount:"الخصم",fsBar:n=>"بقي "+n+" للتوصيل المجاني",fsDone:"🎉 التوصيل مجاني",upsell:"قد يعجبك أيضا",reviews:"آراء الزبائن",noReviews:"لا توجد آراء بعد",paying:"جاري تحويلك لصفحة الدفع...",payFail:"تعذر فتح صفحة الدفع. سنكمل الطلب عبر واتساب.",payCod:"عند الاستلام",payOnline:"إلكتروني",payRedot:"RedotPay (دولار)",redotInfo:(a,id)=>"لإتمام الطلب حوّل "+a+" إلى RedotPay ID: "+id+"\nثم ابعث صورة وصل التحويل في واتساب (سنفتحه لك الآن) وسنؤكد طلبك.",
    waProduct:(n,d)=>"السلام عليكم، حاب نطلب: "+n+" ("+d+")",social:{instagram:"انستغرام",facebook:"فيسبوك",tiktok:"تيك توك"}},
  fr:{waHello:"Bonjour, je souhaite commander : ",cur:"DA",all:"Tout",add:"Ajouter au panier",soldOut:"Épuisé",left:n=>"Plus que "+n,empty:"Panier vide",free:"Gratuit",pickWilaya:"Choisir la wilaya",
    shipCalc:"selon la wilaya",noOnline:"Paiement en ligne non activé. Choisissez le paiement à la livraison.",sending:"Enregistrement...",confirm:"Confirmer la commande",
    done:n=>"Commande"+(n?" n°"+n:"")+" enregistrée. Appuyez sur OK pour la confirmer sur WhatsApp.",home:"À domicile",desk:"Au bureau (point relais)",
    waNew:"Nouvelle commande 🛒",waShip:"Livraison",waTotal:"Total",waName:"Nom",waPhone:"Téléphone",waWilaya:"Wilaya",waAddr:"Adresse",waPay:"Paiement",
    waDelivery:"Type de livraison",coupon:"Code promo",couponApply:"Appliquer",couponBad:"Code invalide ou expiré",couponOk:d=>"Réduction : -"+d,discount:"Réduction",fsBar:n=>"Plus que "+n+" pour la livraison gratuite",fsDone:"🎉 Livraison gratuite",upsell:"Vous aimerez aussi",reviews:"Avis clients",noReviews:"Aucun avis pour le moment",paying:"Redirection vers le paiement...",payFail:"Impossible d’ouvrir le paiement. Nous continuons via WhatsApp.",payCod:"À la livraison",payOnline:"En ligne",payRedot:"RedotPay (USD)",redotInfo:(a,id)=>"Pour finaliser, envoyez "+a+" vers RedotPay ID : "+id+"\nPuis envoyez la photo du reçu sur WhatsApp (ouverture maintenant) et nous confirmerons votre commande.",
    waProduct:(n,d)=>"Bonjour, je souhaite commander : "+n+" ("+d+")",social:{instagram:"Instagram",facebook:"Facebook",tiktok:"TikTok"}}
};
const T=(k,...a)=>{const v=I18N[LANG][k]!==undefined?I18N[LANG][k]:I18N.ar[k];return typeof v==="function"?v(...a):v};
const pn=p=>LANG==="fr"&&p.nameFr?p.nameFr:p.name;
const pd=p=>LANG==="fr"&&p.descFr?p.descFr:p.desc;
const pc=p=>LANG==="fr"&&p.catFr?p.catFr:p.cat;
const money=n=>Number(n).toLocaleString("fr-DZ")+" "+T("cur");
const ERR_FR={"الاسم غير صالح":"Nom invalide","رقم الهاتف غير صالح":"Numéro de téléphone invalide","الولاية غير صالحة":"Wilaya invalide","العنوان غير صالح":"Adresse invalide","السلة فارغة":"Panier vide","منتج غير متوفر":"Produit indisponible","تعذر تسجيل الطلب. تواصل معنا عبر واتساب":"Impossible d'enregistrer la commande. Contactez-nous sur WhatsApp.","وصلت الحد الأقصى من الطلبات اليوم. تواصل معنا عبر واتساب":"Limite de commandes atteinte aujourd'hui. Contactez-nous sur WhatsApp.","الموقع مشغول حاليا. حاول بعد قليل أو تواصل معنا عبر واتساب":"Site très sollicité. Réessayez plus tard ou contactez-nous sur WhatsApp.","التوصيل للمكتب غير متوفر في هذه الولاية":"Livraison au bureau indisponible dans cette wilaya."};
function errMsg(m){
  if(LANG!=="fr")return m;
  if(ERR_FR[m])return ERR_FR[m];
  let x=m.match(/^نفذت الكمية: (.+)$/);if(x)return "Épuisé : "+x[1];
  x=m.match(/^الكمية المتوفرة من (.+) هي (\d+)$/);if(x)return "Stock disponible pour "+x[1]+" : "+x[2];
  return m;
}
/* التوصيل: أسعار الولايات تجي من قاعدة البيانات */
let RATES={};
const wilayaCode=w=>parseInt(String(w||""),10)||0;
function shipFor(sub,wilaya,type){
  if(!sub)return 0;
  if(sub>=CONFIG.freeShippingFrom)return 0;
  const r=RATES[wilayaCode(wilaya)];
  if(!Object.keys(RATES).length)return CONFIG.shipping;     // بلا جدول: سعر موحد
  if(!r)return null;                                         // ولاية ما اختارتش بعد
  const v=type==="desk"?r.desk:r.home;
  return v===undefined?null:v;                               // null = غير متوفر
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
  async fn(name,body){                                   // Edge Function
    const r=await fetch(CONFIG.supabaseUrl+"/functions/v1/"+name,{method:"POST",headers:SB.headers(),body:JSON.stringify(body)});
    const j=await r.json().catch(()=>null);
    if(!r.ok){const e=new Error((j&&j.message)||("HTTP "+r.status));e.status=r.status;throw e}
    return j;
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
  if(m.store_name_fr&&m.store_name_fr.length>=2&&m.store_name_fr.length<=40&&!/[<>]/.test(m.store_name_fr))CONFIG.brandFr=m.store_name_fr;
  if(num(m.low_stock_at)!==null)CONFIG.lowStock=num(m.low_stock_at);
  if(m.turnstile_site_key&&/^[0-9A-Za-z_-]{10,60}$/.test(m.turnstile_site_key))CONFIG.turnstileKey=m.turnstile_site_key;
  if(["chargily","stripe","both","link"].includes(m.online_pay))CONFIG.onlinePay=m.online_pay;
  if(num(m.stripe_rate)>0)CONFIG.stripeRate=num(m.stripe_rate);
  if(m.stripe_currency==="eur")CONFIG.stripeCur="eur";
  if(m.redot_id&&/^[0-9A-Za-z_.@-]{3,40}$/.test(m.redot_id))CONFIG.redotId=m.redot_id;
  if(num(m.redot_rate)>0)CONFIG.redotRate=num(m.redot_rate);
  try{const on=document.getElementById("payOnL"),cd=document.getElementById("payCardL"),st=CONFIG.onlinePay==="stripe"||CONFIG.onlinePay==="both";
    if(cd)cd.style.display=(st&&CONFIG.stripeRate>0)?"":"none";
    if(on&&CONFIG.onlinePay==="stripe")on.style.display="none";
    const rd=document.getElementById("payRedotL");if(rd)rd.style.display=(CONFIG.redotId&&(CONFIG.redotRate||CONFIG.stripeRate)>0)?"":"none"}catch(e){}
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
    const [prods,sets,rates]=await Promise.all([SB.get("products?active=eq.true&order=id"),SB.get("settings?select=key,value"),SB.get("shipping_rates?select=*").catch(()=>[])]);
    RATES={};(rates||[]).forEach(r=>{RATES[r.wilaya_code]={home:r.home,desk:r.desk}});
    if(Array.isArray(prods)&&prods.length){
      PRODUCTS=prods.map(r=>({id:r.id,slug:r.slug,name:r.name,desc:r.descr||"",cat:r.cat||"",price:r.price,old:r.old_price||undefined,e:r.emoji||"🛍️",img:(r.image_url&&/^https:\/\//.test(r.image_url))?r.image_url:"",stock:r.stock==null?null:r.stock,nameFr:r.name_fr||"",descFr:r.descr_fr||"",catFr:r.cat_fr||"",inStock:r.in_stock!==false&&(r.stock==null||r.stock>0)}));
    }
    applySettings(sets);
    return true;
  }catch(e){return false}
  finally{initTracking()}
}
/* اسم المتجر: نبدّلو في النصوص الظاهرة (الزواحف لي ما تشغّلش JS تشوف الاسم الثابت: tools/rebrand.py) */
const DEFAULT_BRAND=LANG==="fr"?"Boutique Nature":"متجر الطبيعة";
function applyBrand(){
  const b=LANG==="fr"?CONFIG.brandFr:CONFIG.brand;if(!b||b===DEFAULT_BRAND||window.NO_TRACK||!document.body)return;
  const w=document.createTreeWalker(document.body,NodeFilter.SHOW_TEXT);let n;
  while((n=w.nextNode())){const t=n.parentNode.nodeName;if(t==="SCRIPT"||t==="STYLE")continue;if(n.nodeValue.includes(DEFAULT_BRAND))n.nodeValue=n.nodeValue.split(DEFAULT_BRAND).join(b)}
  document.title=document.title.split(DEFAULT_BRAND).join(b);
}
loadRemote().then(()=>{if(document.readyState==="loading")document.addEventListener("DOMContentLoaded",applyBrand);else applyBrand()});


/* ====== تقييمات (للصفحات) ====== */
async function loadReviews(pid){
  if(!SB.on())return [];
  try{return await SB.get("reviews?select=id,name,rating,body,created_at&approved=eq.true&product_id=eq."+encodeURIComponent(pid)+"&order=id.desc&limit=20")}catch(e){return []}
}
const stars=n=>"★".repeat(n)+"☆".repeat(5-n);

/* ====== Service Worker: يسرّع المتجر ويخدم الصفحات المفتوحة سابقا بلا نت ====== */
(function(){
  try{
    if(!("serviceWorker" in navigator)||window.IS_ADMIN||window.NO_TRACK)return;
    if(location.protocol!=="https:"&&location.hostname!=="localhost")return;
    const src=document.currentScript&&document.currentScript.src;if(!src)return;
    navigator.serviceWorker.register(new URL("sw.js",src).href).catch(()=>{});
  }catch(e){}
})();

/* مصغّرة 400px للقوائم (تُرفع تلقائيا من لوحة التحكم). إذا ما كانتش موجودة نرجعو للصورة الأصلية */
const thumb=u=>/\/product-images\/products\/[^/]+\.webp$/.test(u)&&!/-400\.webp$/.test(u)?u.replace(/\.webp$/,"-400.webp"):u;
