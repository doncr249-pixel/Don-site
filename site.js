/* ====== إعدادات المتجر: بدّل هنا (ملف واحد لكل الصفحات) ====== */
const CONFIG = {
  whatsapp: "213000000000",     // رقمك بصيغة دولية بدون + ولا 0 في الأول
  phone: "0000000000",
  shipping: 600,                // سعر التوصيل بالدينار
  freeShippingFrom: 8000,       // توصيل مجاني فوق هذا المبلغ
  paymentLink: "",              // رابط الدفع الإلكتروني (مثلا Chargily Pay). فارغ = غير مفعّل
  gaId: "",                     // معرّف Google Analytics مثل G-XXXXXXXXXX (فارغ = غير مفعّل)
  tiktokId:"",metaTest:"",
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
  if(CONFIG.tiktokId){
    !function(w,d,t){w.TiktokAnalyticsObject=t;var ttq=w[t]=w[t]||[];ttq.methods=["page","track","identify","instances","debug","on","off","once","ready","alias","group","enableCookie","disableCookie"];ttq.setAndDefer=function(t,e){t[e]=function(){t.push([e].concat(Array.prototype.slice.call(arguments,0)))}};for(var i=0;i<ttq.methods.length;i++)ttq.setAndDefer(ttq,ttq.methods[i]);ttq.load=function(e){var n="https://analytics.tiktok.com/i18n/pixel/events.js";ttq._i=ttq._i||{};ttq._i[e]=[];ttq._i[e]._u=n;ttq._t=ttq._t||{};ttq._t[e]=+new Date;var o=d.createElement("script");o.type="text/javascript";o.async=!0;o.src=n+"?sdkid="+e+"&lib="+t;var a=d.getElementsByTagName("script")[0];a.parentNode.insertBefore(o,a)};ttq.load(CONFIG.tiktokId);ttq.page()}(window,document,"ttq");
  }
  // مشاهدة منتج (في صفحات المنتجات)
  try{if(typeof PID!=="undefined"&&typeof PRODUCTS!=="undefined"){const p=PRODUCTS.find(x=>x.id===PID);if(p)track("ViewContent",{value:p.price,currency:"DZD",content_ids:[String(PID)],content_type:"product",content_name:p.name})}}catch(e){}
}
function track(ev,data,eid){
  try{if(window.fbq)eid?fbq("track",ev,data||{},{eventID:eid}):fbq("track",ev,data||{})}catch(e){}
  try{if(window.ttq){const m={Purchase:"CompletePayment",AddToCart:"AddToCart",InitiateCheckout:"InitiateCheckout",ViewContent:"ViewContent"};
    const d=data||{};const ids=d.content_ids||[];
    ttq.track(m[ev]||ev,{value:d.value,currency:d.currency||"DZD",content_type:"product",content_id:ids[0],contents:ids.map(id=>({content_id:id,content_type:"product"})),content_name:d.content_name,event_id:eid||undefined})}}catch(e){}
  try{if(window.gtag){const g={AddToCart:"add_to_cart",Purchase:"purchase",ViewContent:"view_item",InitiateCheckout:"begin_checkout"}[ev]||ev;gtag("event",g,{value:data&&data.value,currency:"DZD",transaction_id:eid||undefined})}}catch(e){}
}
/* مصدر الزائر: UTM / fbclid / ttclid / الموقع المُحيل. يُحفظ عند أول زيارة ويُرسل مع الطلب */
function captureSource(){
  try{
    const q=new URLSearchParams(location.search),cur=JSON.parse(localStorage.getItem("_src")||"null");
    const has=["utm_source","utm_medium","utm_campaign","utm_content","fbclid","ttclid"].some(k=>q.get(k));
    let ref="";try{ref=document.referrer?new URL(document.referrer).hostname:""}catch(e){}
    if(ref===location.hostname)ref="";
    if(has||(!cur&&ref)||!cur){
      if(cur&&!has)return;                                   // نحتفظ بالمصدر الأول إلا إذا جاء حملة جديدة
      const o={landing:location.pathname.slice(0,160),ref};
      ["utm_source","utm_medium","utm_campaign","utm_content"].forEach(k=>{if(q.get(k))o[k]=q.get(k).slice(0,100)});
      if(q.get("fbclid"))o.fbclid=1;if(q.get("ttclid"))o.ttclid=1;
      localStorage.setItem("_src",JSON.stringify(o));
    }
  }catch(e){}
}
captureSource();
/* زر المشاركة (صفحات المنتجات): الرابط يحمل utm باش تعرف الطلبات الجاية من المشاركة */
function initShare(){const b=document.getElementById("share");if(!b)return;
  b.onclick=async()=>{const u=location.href.split("#")[0].split("?")[0]+"?utm_source=share&utm_medium=social&utm_campaign=product_share";
    try{if(navigator.share){await navigator.share({title:document.title,url:u});return}}catch(e){if(e&&e.name==="AbortError")return}
    window.open("https://wa.me/?text="+encodeURIComponent(document.title+"\n"+u),"_blank","noopener")}}
if(document.readyState==="loading")document.addEventListener("DOMContentLoaded",initShare);else initShare();
const getCookie=n=>{try{const m=document.cookie.match(new RegExp("(?:^|; )"+n+"=([^;]*)"));return m?decodeURIComponent(m[1]):""}catch(e){return ""}};
/* بعد الطلب: يحفظ المصدر ويرسل Purchase من السيرفر (Meta CAPI) بنفس event_id لتفادي التكرار */
function reportOrder(orderNo,phone,eid){
  if(!orderNo||typeof SB==="undefined"||!SB.on())return;
  let src={};try{src=JSON.parse(localStorage.getItem("_src")||"{}")||{}}catch(e){}
  try{SB.fn("capi",{order_id:orderNo,phone,event_id:eid,src,fbp:getCookie("_fbp"),fbc:getCookie("_fbc"),page:location.href.split("#")[0]}).catch(()=>{})}catch(e){}
}


/* ====== اللغة: العربية / الفرنسية (حسب lang في وسم html) ====== */
const LANG=document.documentElement.lang==="fr"?"fr":"ar";
const I18N={
  ar:{waHello:"السلام عليكم، حاب نطلب: ",cur:"دج",all:"الكل",add:"أضف للسلة",soldOut:"نفذت الكمية",left:n=>"بقي "+n+" فقط",empty:"السلة فارغة",free:"مجاني",pickWilaya:"اختار الولاية",
    shipCalc:"حسب الولاية",noOnline:"الدفع الإلكتروني غير مفعّل بعد. اختار الدفع عند الاستلام.",sending:"جاري تسجيل الطلب...",confirm:"تأكيد الطلب",
    done:n=>"تم تسجيل طلبك"+(n?" رقم #"+n:"")+". اضغط موافق لتأكيده عبر واتساب.",home:"للمنزل",desk:"للمكتب",
    waNew:"طلب جديد 🛒",waShip:"التوصيل",waTotal:"الإجمالي",waName:"الاسم",waPhone:"الهاتف",waWilaya:"الولاية",waAddr:"العنوان",waPay:"الدفع",
    waDelivery:"نوع التوصيل",coupon:"كود الخصم",couponApply:"تطبيق",couponBad:"كود غير صالح أو منتهي",couponOk:d=>"تم الخصم: -"+d,search:"ابحث عن منتج...",sortDef:"الترتيب",sortLow:"الأرخص أولا",sortHigh:"الأغلى أولا",noRes:"ما لقينا حتى منتج بهذا الاسم",policyH:"سياسة التوصيل والإرجاع",trackLink:"تتبع الشحنة عند شركة التوصيل",rvPhoto:"أضف صورة (اختياري)",otpAsk:"أكّد رقمك: أرسلنا رمزا من 6 أرقام عبر واتساب",otpSend:"أرسل الرمز",otpVerify:"تأكيد",otpOk:"تم تأكيد الرقم ✅. اضغط تأكيد الطلب",otpBad:"الرمز غير صحيح أو منتهي",otpFail:"تعذر إرسال الرمز. تواصل معنا عبر واتساب",otpSent:"تم إرسال الرمز عبر واتساب",discount:"الخصم",fsBar:n=>"بقي "+n+" للتوصيل المجاني",fsDone:"🎉 التوصيل مجاني",upsell:"قد يعجبك أيضا",choose:"اختر",reviews:"آراء الزبائن",noReviews:"لا توجد آراء بعد",paying:"جاري تحويلك لصفحة الدفع...",payFail:"تعذر فتح صفحة الدفع. سنكمل الطلب عبر واتساب.",payCod:"عند الاستلام",payOnline:"إلكتروني",payRedot:"RedotPay (دولار)",redotInfo:(a,id)=>"لإتمام الطلب حوّل "+a+" إلى RedotPay ID: "+id+"\nثم ابعث صورة وصل التحويل في واتساب (سنفتحه لك الآن) وسنؤكد طلبك.",
    waProduct:(n,d)=>"السلام عليكم، حاب نطلب: "+n+" ("+d+")",social:{instagram:"انستغرام",facebook:"فيسبوك",tiktok:"تيك توك"}},
  fr:{waHello:"Bonjour, je souhaite commander : ",cur:"DA",all:"Tout",add:"Ajouter au panier",soldOut:"Épuisé",left:n=>"Plus que "+n,empty:"Panier vide",free:"Gratuit",pickWilaya:"Choisir la wilaya",
    shipCalc:"selon la wilaya",noOnline:"Paiement en ligne non activé. Choisissez le paiement à la livraison.",sending:"Enregistrement...",confirm:"Confirmer la commande",
    done:n=>"Commande"+(n?" n°"+n:"")+" enregistrée. Appuyez sur OK pour la confirmer sur WhatsApp.",home:"À domicile",desk:"Au bureau (point relais)",
    waNew:"Nouvelle commande 🛒",waShip:"Livraison",waTotal:"Total",waName:"Nom",waPhone:"Téléphone",waWilaya:"Wilaya",waAddr:"Adresse",waPay:"Paiement",
    waDelivery:"Type de livraison",coupon:"Code promo",couponApply:"Appliquer",couponBad:"Code invalide ou expiré",couponOk:d=>"Réduction : -"+d,search:"Rechercher un produit...",sortDef:"Trier",sortLow:"Prix croissant",sortHigh:"Prix décroissant",noRes:"Aucun produit trouvé",policyH:"Livraison et retours",trackLink:"Suivre chez le transporteur",rvPhoto:"Ajouter une photo (facultatif)",otpAsk:"Confirmez votre numéro : code à 6 chiffres envoyé par WhatsApp",otpSend:"Envoyer le code",otpVerify:"Valider",otpOk:"Numéro confirmé ✅. Validez la commande",otpBad:"Code incorrect ou expiré",otpFail:"Envoi impossible. Contactez-nous sur WhatsApp",otpSent:"Code envoyé par WhatsApp",discount:"Réduction",fsBar:n=>"Plus que "+n+" pour la livraison gratuite",fsDone:"🎉 Livraison gratuite",upsell:"Vous aimerez aussi",choose:"Choisir",reviews:"Avis clients",noReviews:"Aucun avis pour le moment",paying:"Redirection vers le paiement...",payFail:"Impossible d’ouvrir le paiement. Nous continuons via WhatsApp.",payCod:"À la livraison",payOnline:"En ligne",payRedot:"RedotPay (USD)",redotInfo:(a,id)=>"Pour finaliser, envoyez "+a+" vers RedotPay ID : "+id+"\nPuis envoyez la photo du reçu sur WhatsApp (ouverture maintenant) et nous confirmerons votre commande.",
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
  const txt=v=>typeof v==="string"&&v.length<=2500?v:"";
  CONFIG.about=txt(m.about_text);CONFIG.aboutFr=txt(m.about_text_fr);CONFIG.policy=txt(m.policy_text);CONFIG.policyFr=txt(m.policy_text_fr);CONFIG.faq=String(m.faq_text||"").slice(0,4000);CONFIG.theme={main:m.color_main||"",accent:m.color_accent||"",logo:m.logo_url||""};CONFIG.offer={t:String(m.offer_text||"").slice(0,120),f:String(m.offer_text_fr||"").slice(0,120),end:Date.parse(m.offer_end||"")||0};CONFIG.trust=String(m.trust_text||"").slice(0,1000);CONFIG.trustFr=String(m.trust_text_fr||"").slice(0,1000);CONFIG.faqFr=String(m.faq_text_fr||"").slice(0,4000);
  if(m.courier_track_url&&/^https:\/\/[^\s{}]+\{code\}[^\s{}]*$/.test(m.courier_track_url))CONFIG.courierUrl=m.courier_track_url;
  if(m.whatsapp)CONFIG.whatsapp=String(m.whatsapp).replace(/\D/g,"");
  if(m.phone)CONFIG.phone=String(m.phone).replace(/[^0-9+]/g,"");
  if(m.payment_link&&/^https:\/\//.test(m.payment_link))CONFIG.paymentLink=m.payment_link;
  if(m.ga_id&&/^G-[A-Z0-9]+$/.test(m.ga_id))CONFIG.gaId=m.ga_id;
  if(m.pixel_id&&/^[0-9]{5,20}$/.test(m.pixel_id))CONFIG.pixelId=m.pixel_id;
  if(m.tiktok_pixel_id&&/^[A-Z0-9]{8,30}$/.test(m.tiktok_pixel_id))CONFIG.tiktokId=m.tiktok_pixel_id;
  if(num(m.shipping_fee)!==null)CONFIG.shipping=num(m.shipping_fee);
  if(num(m.free_shipping_from)!==null)CONFIG.freeShippingFrom=num(m.free_shipping_from);
  ["instagram","facebook","tiktok"].forEach(k=>{if(m[k]&&/^https:\/\//.test(m[k]))CONFIG.social[k]=m[k]});
}
let _remote;
/* ===== خيارات المنتج (الحجم/اللون): كل خيار له سعر ومخزون ===== */
function cleanVariants(a){
  if(!Array.isArray(a))return[];
  return a.filter(v=>v&&typeof v.id==="string"&&/^[a-z0-9_-]{1,20}$/i.test(v.id)&&Number.isFinite(Number(v.price))).slice(0,20).map(v=>({id:v.id,label:String(v.label||"").slice(0,60),label_fr:String(v.label_fr||"").slice(0,60),price:Number(v.price),old:Number(v.old)>0?Number(v.old):undefined,stock:v.stock==null||v.stock===""?null:Math.max(0,Number(v.stock)||0),in:v.in!==false}));
}
const vl=v=>LANG==="fr"&&v.label_fr?v.label_fr:v.label;
const vAvail=v=>v.in!==false&&(v.stock==null||v.stock>0);
const vMax=v=>v.stock==null?20:Math.max(0,Math.min(20,v.stock));
const getVar=(p,id)=>p&&p.variants&&id?p.variants.find(v=>v.id===id):null;
function priceFrom(p){const a=(p.variants||[]).filter(vAvail).map(v=>v.price);return a.length?Math.min(...a):p.price}
window.SELV="";
(function(){const st=document.createElement("style");st.textContent=".vlabel{font-weight:bold;margin:12px 0 6px}.vrow{display:flex;flex-wrap:wrap;gap:8px}.vbtn{border:1px solid #bbb;background:#fff;border-radius:10px;padding:8px 14px;font:inherit;cursor:pointer}.vbtn.on{border-color:var(--main,#1f6f5c);background:#e9f3ef;color:var(--main,#1f6f5c);font-weight:bold}.vbtn:disabled{opacity:.45;text-decoration:line-through;cursor:not-allowed}";document.head.appendChild(st)})();
/* يرسم أزرار الخيارات داخل #vars ويحدّث السعر وزر الإضافة. يستعملها صفحة المنتج الثابتة والديناميكية */
function initVariants(p){
  const box=document.getElementById("vars");if(!box)return;box.replaceChildren();window.SELV="";
  if(!p.variants||!p.variants.length)return;
  const priceEl=document.querySelector(".price"),addBtn=document.getElementById("add");
  const lab=document.createElement("div");lab.className="vlabel";lab.textContent=(LANG==="fr"?p.vLabelFr:p.vLabel)||(LANG==="fr"?"Choisir":"اختر الخيار");box.append(lab);
  const row=document.createElement("div");row.className="vrow";box.append(row);
  const pick=v=>{window.SELV=v.id;row.querySelectorAll(".vbtn").forEach(b=>b.classList.toggle("on",b.dataset.v===v.id));
    if(priceEl){priceEl.textContent=money(v.price);if(v.old&&v.old>v.price){const o=document.createElement("span");o.className="old";o.textContent=money(v.old);priceEl.append(o)}}
    if(addBtn&&p.inStock!==false){addBtn.disabled=false;addBtn.style.opacity="";addBtn.textContent=T("add")}};
  p.variants.forEach(v=>{const b=document.createElement("button");b.type="button";b.className="vbtn";b.dataset.v=v.id;b.textContent=vl(v);b.disabled=!vAvail(v);b.onclick=()=>pick(v);row.append(b)});
  if(priceEl)priceEl.textContent=(LANG==="fr"?"À partir de ":"من ")+money(priceFrom(p));
  const first=p.variants.find(vAvail);
  if(first)pick(first);else if(addBtn){addBtn.disabled=true;addBtn.style.opacity=".5";addBtn.textContent=T("soldOut")}
}
/* إضافة للسلة من صفحات المنتجات (تحفظ الخيار المختار) */
function addToStoredCart(pid){
  const p=PRODUCTS.find(x=>x.id===pid);let c=[];try{c=JSON.parse(localStorage.getItem("cart")||"[]")}catch(e){}
  const v=window.SELV||undefined;
  if(p&&p.variants&&p.variants.length&&!v)return false;
  const i=c.find(x=>x.id===pid&&x.v===v);i?i.q++:c.push(v?{id:pid,v,q:1}:{id:pid,q:1});
  try{localStorage.setItem("cart",JSON.stringify(c))}catch(e){}
  return true;
}
function loadRemote(){return _remote||(_remote=_load())}
/* الحزم والعروض: نفس منطق السيرفر (السيرفر هو المرجع عند الطلب) */
let BUNDLES=[];
function bundleBest(lines){
  let best=0,name="";
  for(const b of BUNDLES){
    let bd=0;const ids=b.product_ids||[];
    if(b.kind==="percent"){
      const el=lines.filter(l=>!ids.length||ids.includes(l.id));
      const q=el.reduce((s,l)=>s+l.q,0),sum=el.reduce((s,l)=>s+l.price*l.q,0);
      if(q>=b.min_qty)bd=Math.floor(sum*b.value/100);
    }else if(ids.length>=2){
      let sets=null,sumu=0;
      for(const id of ids){const ls=lines.filter(l=>l.id===id);const q=ls.reduce((s,l)=>s+l.q,0);const mn=ls.length?Math.min(...ls.map(l=>l.price)):0;sets=sets===null?q:Math.min(sets,q);sumu+=mn}
      if(sets>0&&sumu>b.value)bd=sets*(sumu-b.value);
    }
    if(bd>best){best=bd;name=(LANG==="fr"&&b.name_fr)?b.name_fr:b.name}
  }
  return{amount:best,name};
}
/* تسجيل أخطاء الواجهة (يصلنا تنبيه تلغرام). بحد أقصى 3 لكل صفحة */
let _errN=0;
function logErr(src,msg){try{if(_errN>=3||!SB.on())return;_errN++;SB.rpc("log_error",{p_src:String(src).slice(0,20),p_msg:String(msg).slice(0,300)}).catch(()=>{})}catch(e){}}
addEventListener("error",e=>{if(e&&e.filename&&e.filename.indexOf(location.origin)===0)logErr("js",(e.message||"")+" @"+(e.filename||"").split("/").pop()+":"+e.lineno)});
addEventListener("unhandledrejection",e=>{const m=e&&e.reason&&(e.reason.message||String(e.reason))||"";if(m&&!/Failed to fetch|NetworkError|Load failed|aborted/i.test(m))logErr("promise",m)});
/* ====== اختبار A/B للأسعار: نصف الزوار يرون السعر المعدّل؛ الخادم هو من يحسب السعر الفعلي ====== */
try{const o=window.SUPABASE_CONFIG&&window.SUPABASE_CONFIG.url;if(o&&/^https:\/\/[^\s\/]+$/.test(o)&&!document.querySelector("link[rel=preconnect]")){const l=document.createElement("link");l.rel="preconnect";l.href=o;l.crossOrigin="";document.head.appendChild(l)}}catch(e){}
/* شريط العرض بعدّاد حقيقي: يختفي تلقائيا عند انتهاء الوقت */
function offerBar(){
  try{
    const o=CONFIG.offer||{},txt=(LANG==="fr"?o.f:o.t)||o.t||"";
    const old=document.getElementById("offerBar");if(old)old.remove();
    if(!txt||!o.end||o.end<=Date.now()||!document.body)return;
    const bar=document.createElement("div");bar.id="offerBar";bar.setAttribute("role","status");
    bar.style.cssText="background:#b4472f;color:#fff;text-align:center;padding:8px 12px;font-weight:bold;font-size:.95rem;position:sticky;top:0;z-index:60";
    const t=document.createElement("span"),c=document.createElement("span");c.style.cssText="margin:0 10px;direction:ltr;display:inline-block;font-variant-numeric:tabular-nums";t.textContent=txt;bar.append(t,c);
    document.body.prepend(bar);
    const p=n=>String(n).padStart(2,"0");
    const tick=()=>{const s=Math.floor((o.end-Date.now())/1000);if(s<=0){bar.remove();clearInterval(iv);return}const d=Math.floor(s/86400);c.textContent=(d?d+(LANG==="fr"?"j ":"ي "):"")+p(Math.floor(s%86400/3600))+":"+p(Math.floor(s%3600/60))+":"+p(s%60)};
    const iv=setInterval(tick,1000);tick();
  }catch(e){}
}
const AB={on:false,v:"a",d:0};
const abTag=()=>AB.on&&AB.v==="b"?"b":undefined;
function abInit(sets){
  try{
    const m={};(sets||[]).forEach(r=>{if(r.key==="ab_on"||r.key==="ab_delta")m[r.key]=r.value});
    const d=Math.max(-30,Math.min(30,parseInt(m.ab_delta,10)||0));
    if(m.ab_on!=="1"||!d||window.IS_ADMIN||window.NO_TRACK)return;
    let v=null;try{v=localStorage.getItem("ab_v")}catch(e){}
    if(v!=="a"&&v!=="b"){v=Math.random()<.5?"a":"b";try{localStorage.setItem("ab_v",v)}catch(e){}}
    AB.on=true;AB.v=v;AB.d=d;
    if(v==="b"){const adj=n=>Math.max(10,Math.round(n*(100+d)/1000)*10);
      PRODUCTS.forEach(p=>{p.price=adj(p.price);if(p.old)p.old=adj(p.old);(p.variants||[]).forEach(x=>{x.price=adj(x.price);if(x.old)x.old=adj(x.old)})})}
    const k="ab_seen_"+new Date().toISOString().slice(0,10);
    let seen=false;try{seen=!!localStorage.getItem(k);if(!seen)localStorage.setItem(k,"1")}catch(e){}
    if(!seen)SB.rpc("ab_view",{p_variant:v}).catch(()=>{});
  }catch(e){}
}
async function _load(){
  if(!SB.on()){initTracking();return false}
  try{
    const [prods,sets,rates,bnd]=await Promise.all([SB.get("products?active=eq.true&order=id"),SB.get("settings?select=key,value"),SB.get("shipping_rates?select=*").catch(()=>[]),SB.get("bundles?active=eq.true&select=*").catch(()=>[])]);
    BUNDLES=Array.isArray(bnd)?bnd.filter(b=>b&&(b.kind==="percent"||b.kind==="set")):[];
    RATES={};(rates||[]).forEach(r=>{RATES[r.wilaya_code]={home:r.home,desk:r.desk}});
    if(Array.isArray(prods)&&prods.length){
      PRODUCTS=prods.map(r=>({imgs:(Array.isArray(r.images)?r.images:[]).filter(u=>typeof u==="string"&&/^https:\/\//.test(u)).slice(0,6),id:r.id,slug:r.slug,name:r.name,desc:r.descr||"",cat:r.cat||"",price:r.price,old:r.old_price||undefined,e:r.emoji||"🛍️",img:(r.image_url&&/^https:\/\//.test(r.image_url))?r.image_url:"",stock:r.stock==null?null:r.stock,nameFr:r.name_fr||"",descFr:r.descr_fr||"",catFr:r.cat_fr||"",inStock:r.in_stock!==false&&(r.stock==null||r.stock>0)||(Array.isArray(r.variants)&&r.variants.length>0&&r.in_stock!==false),variants:cleanVariants(r.variants),vLabel:r.variant_label||"",vLabelFr:r.variant_label_fr||""}));
    }
    applySettings(sets);abInit(sets);offerBar();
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
/* ====== الهوية البصرية من لوحة التحكم: ألوان وشعار ====== */
function applyTheme(){
  try{
    const C=CONFIG.theme||{},root=document.documentElement,hex=/^#[0-9a-fA-F]{6}$/;
    const dark=h=>"#"+[1,3,5].map(i=>Math.round(parseInt(h.slice(i,i+2),16)*.72).toString(16).padStart(2,"0")).join("");
    if(hex.test(C.main||"")){root.style.setProperty("--main",C.main);root.style.setProperty("--main-d",dark(C.main));
      const tc=document.querySelector("meta[name=theme-color]");if(tc)tc.content=C.main}
    if(hex.test(C.accent||""))root.style.setProperty("--accent",C.accent);
    if(/^https:\/\/[^\s"'<>]+$/.test(C.logo||"")&&document.body){
      document.querySelectorAll("a.logo").forEach(a=>{if(a.querySelector("img.brandlogo"))return;
        const im=document.createElement("img");im.className="brandlogo";im.src=C.logo;im.alt="";im.style.cssText="height:32px;width:auto;vertical-align:middle;margin-inline-end:8px;border-radius:6px";
        im.onerror=()=>im.remove();a.prepend(im);
        const f=a.childNodes[1];if(f&&f.nodeType===3)f.nodeValue=f.nodeValue.replace(/^\s*\p{Extended_Pictographic}\uFE0F?\s*/u,"")})
    }
  }catch(e){}
}
loadRemote().then(()=>{if(document.readyState==="loading")document.addEventListener("DOMContentLoaded",applyBrand);else applyBrand()});
loadRemote().then(()=>{if(document.readyState==="loading")document.addEventListener("DOMContentLoaded",applyTheme);else applyTheme()});


/* ====== تقييمات (للصفحات) ====== */
function initGallery(p){
  const pic=document.querySelector(".pic");const all=[p.img,...(p.imgs||[])].filter(Boolean);
  if(!pic||all.length<2)return;
  let row=document.getElementById("thumbs");
  if(!row){row=document.createElement("div");row.id="thumbs";row.style.cssText="display:flex;gap:6px;margin:8px 0;overflow-x:auto";pic.after(row)}
  row.replaceChildren();
  all.forEach((u,i)=>{const t=document.createElement("img");t.src=thumb(u);t.onerror=()=>{t.onerror=null;t.src=u};t.alt="";t.loading="lazy";t.decoding="async";t.width=56;t.height=56;
    t.style.cssText="width:56px;height:56px;object-fit:cover;border-radius:8px;cursor:pointer;border:2px solid "+(i?"transparent":"var(--main)");
    t.onclick=()=>{let im=pic.querySelector("img");if(!im){pic.textContent="";im=document.createElement("img");im.style.cssText="width:100%;height:100%;object-fit:cover";pic.append(im)}
      im.src=u;[...row.children].forEach(c=>c.style.borderColor="transparent");t.style.borderColor="var(--main)"};row.append(t)});
}
async function loadReviews(pid){
  if(!SB.on())return [];
  try{return await SB.get("reviews?select=id,name,rating,body,photo,created_at&approved=eq.true&product_id=eq."+encodeURIComponent(pid)+"&order=id.desc&limit=10")}catch(e){return []}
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
