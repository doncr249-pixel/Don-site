/* ====== إعدادات المتجر: بدّل هنا (ملف واحد لكل الصفحات) ====== */
const CONFIG = {
  whatsapp: "213000000000",     // رقمك بصيغة دولية بدون + ولا 0 في الأول
  phone: "0000000000",
  shipping: 600,                // سعر التوصيل بالدينار
  freeShippingFrom: 8000,       // توصيل مجاني فوق هذا المبلغ
  paymentLink: "",              // رابط الدفع الإلكتروني (مثلا Chargily Pay). فارغ = غير مفعّل
  gaId: "",                     // معرّف Google Analytics مثل G-XXXXXXXXXX (فارغ = غير مفعّل)
  pixelId: ""                   // معرّف Meta Pixel (فارغ = غير مفعّل)
};
const PRODUCTS = [
  {id:1,slug:"habba-baraka",name:"زيت حبة البركة",desc:"100 مل",cat:"زيوت",price:1200,old:1500,e:"🫙"},
  {id:2,slug:"argan",name:"زيت الأركان",desc:"50 مل",cat:"زيوت",price:2200,e:"🌰"},
  {id:3,slug:"honey",name:"عسل طبيعي",desc:"500 غ",cat:"غذاء",price:2800,old:3200,e:"🍯"},
  {id:4,slug:"soap",name:"صابون طبيعي",desc:"قطعة",cat:"عناية",price:450,e:"🧼"},
  {id:5,slug:"hand-cream",name:"كريم اليدين",desc:"75 مل",cat:"عناية",price:900,e:"🧴"},
  {id:6,slug:"shampoo",name:"شامبو طبيعي",desc:"250 مل",cat:"عناية",price:1400,e:"🌿"}
];
/* ====== تتبع الزوار والمبيعات (يخدم برك إذا حطيت المعرّفات) ====== */
(function(){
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
})();
function track(ev,data){
  try{if(window.fbq)fbq("track",ev,data||{})}catch(e){}
  try{if(window.gtag)gtag("event",ev==="AddToCart"?"add_to_cart":ev==="Purchase"?"purchase":ev,{value:data&&data.value,currency:"DZD"})}catch(e){}
}
