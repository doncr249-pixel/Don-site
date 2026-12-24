import crypto from 'node:crypto';
const store={orders:{7:{id:7,total:5000,payment:'online',paid:false,status:'new',phone:'0555123456',payment_ref:null}},ps:{stripe_key:'sk_test_1',stripe_whsec:'whsec_abc',chargily_key:'ck'},settings:[{key:'online_pay',value:'stripe'},{key:'stripe_currency',value:'usd'},{key:'stripe_rate',value:'250'}]};
let calls=[],handler;
globalThis.Deno={env:{get:k=>({SUPABASE_URL:'https://x.supabase.co',SUPABASE_SERVICE_ROLE_KEY:'svc'})[k]},serve:h=>{handler=h}};
globalThis.fetch=async(u,init={})=>{u=String(u);calls.push({u,init});const J=(b,s=200)=>new Response(JSON.stringify(b),{status:s});
 if(u.includes('private_settings')){const k=u.match(/key=eq\.(\w+)/)[1];return J(store.ps[k]?[{value:store.ps[k]}]:[])}
 if(u.includes('/settings?')){return J(store.settings)}
 if(u.includes('/rest/v1/orders?id=eq.')&&(!init.method||init.method==='GET')){const m=u.match(/id=eq\.(\d+)&phone=eq\.(\d+)/);const o=store.orders[m[1]];return J(o&&o.phone===m[2]?[o]:[])}
 if(u.includes('/rest/v1/orders?payment_ref')){const r=decodeURIComponent(u.match(/payment_ref=eq\.([^&]+)/)[1]);return J(Object.values(store.orders).filter(o=>o.payment_ref===r))}
 if(u.includes('/rest/v1/orders?id=eq.')&&init.method==='PATCH'){const id=u.match(/id=eq\.(\d+)/)[1];Object.assign(store.orders[id],JSON.parse(init.body));return J([store.orders[id]])}
 if(u.includes('api.stripe.com')){return J({id:'cs_1',url:'https://checkout.stripe.com/c/pay/cs_1'})}
 return J({},404)};
let fail=0;const t=(c,m)=>{console.log((c?'PASS ':'FAIL ')+m);if(!c)fail++};
const req=(body,h={})=>new Request('https://f/x',{method:'POST',body:typeof body==='string'?body:JSON.stringify(body),headers:h});
await import(new URL('../../supabase/functions/pay-create/index.ts',import.meta.url).href);let pc=handler;
let r=await pc(req({order_id:7,phone:'0555123456',return_url:'https://shop.example/Don-site/index.html',locale:'ar'},{origin:'https://shop.example'}));
let j=await r.json();t(r.status===200&&/stripe/.test(j.checkout_url),'stripe checkout url returned');
const c=calls.find(x=>x.u.includes('api.stripe.com'));const f=new URLSearchParams(String(c.init.body));
t(c.init.headers.Authorization==='Bearer sk_test_1','bearer key');
t(f.get('line_items[0][price_data][unit_amount]')==='2000'&&f.get('line_items[0][price_data][currency]')==='usd','5000DZD/250 = 20.00 USD = 2000 cents');
t(f.get('metadata[order_id]')==='7'&&f.get('success_url')==='https://shop.example/Don-site/track.html?paid=1&o=7'&&f.get('mode')==='payment','metadata + urls');
t(store.orders[7].payment_ref==='cs_1','payment_ref saved');
r=await pc(req({order_id:7,phone:'0000',return_url:'https://shop.example/'},{origin:'https://shop.example'}));t(r.status===404,'wrong phone rejected');
store.settings=store.settings.filter(x=>x.key!=='stripe_rate');r=await pc(req({order_id:7,phone:'0555123456',return_url:'https://shop.example/'},{origin:'https://shop.example'}));t(r.status===503,'no rate => 503');
store.settings.push({key:'stripe_rate',value:'250'});
await import(new URL('../../supabase/functions/pay-webhook-stripe/index.ts',import.meta.url).href);let wh=handler;
const ev=(amt,extra={})=>JSON.stringify({type:'checkout.session.completed',data:{object:{id:'cs_1',payment_status:'paid',amount_total:amt,currency:'usd',...extra}}});
const sig=(b,k='whsec_abc',ts=Math.floor(Date.now()/1000))=>`t=${ts},v1=${crypto.createHmac('sha256',k).update(`${ts}.${b}`).digest('hex')}`;
let b=ev(2000);
r=await wh(req(b,{}));t(r.status===403,'missing signature 403');
r=await wh(req(b,{'stripe-signature':sig(b,'wrong')}));t(r.status===403,'wrong secret 403');
r=await wh(req(b,{'stripe-signature':sig(b,'whsec_abc',1000)}));t(r.status===403,'old timestamp 403');
b=ev(100);r=await wh(req(b,{'stripe-signature':sig(b)}));t(store.orders[7].paid===false&&/مبلغ/.test(store.orders[7].note||''),'amount mismatch not paid');
b=ev(2000,{payment_status:'unpaid'});r=await wh(req(b,{'stripe-signature':sig(b)}));t(store.orders[7].paid===false,'unpaid session ignored');
b=ev(2000);r=await wh(req(b,{'stripe-signature':sig(b)}));t(r.status===200&&store.orders[7].paid===true&&store.orders[7].status==='confirmed','valid => paid+confirmed');
store.settings=store.settings.map(x=>x.key==='online_pay'?{key:'online_pay',value:'both'}:x);
store.orders[7].paid=false;store.orders[7].status='new';calls=[];await pc(req({order_id:7,phone:'0555123456',return_url:'https://shop.example/',provider:'stripe'},{origin:'https://shop.example'}));
t(calls.some(x=>x.u.includes('api.stripe.com')),'both + provider=stripe -> Stripe');
store.orders[7].paid=false;store.orders[7].payment_ref=null;calls=[];
globalThis.__x=1;
console.log('FAILS',fail);

