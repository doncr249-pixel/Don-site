import crypto from 'node:crypto';
const store={orders:{7:{id:7,total:2500,payment:'online',paid:false,status:'new',phone:'0555123456',payment_ref:null}},ps:{chargily_key:'test_sk_abc',turnstile_secret:'ts'},settings:{chargily_mode:'test'}};
let calls=[],handler;
globalThis.Deno={env:{get:k=>({SUPABASE_URL:'https://x.supabase.co',SUPABASE_SERVICE_ROLE_KEY:'svc'})[k]},serve:h=>{handler=h}};
globalThis.fetch=async(u,init={})=>{u=String(u);calls.push({u,init});
 const J=(b,s=200)=>new Response(JSON.stringify(b),{status:s});
 if(u.includes('private_settings')){const k=u.match(/key=eq\.(\w+)/)[1];return J(store.ps[k]?[{value:store.ps[k]}]:[])}
 if(u.includes('/settings?')){return J([{key:'chargily_mode',value:store.settings.chargily_mode}])}
 if(u.includes('/rest/v1/orders?id=eq.')&&(!init.method||init.method==='GET')){const m=u.match(/id=eq\.(\d+)&phone=eq\.(\d+)/);const o=store.orders[m[1]];return J(o&&o.phone===m[2]?[o]:[])}
 if(u.includes('/rest/v1/orders?payment_ref')){const r=decodeURIComponent(u.match(/payment_ref=eq\.([^&]+)/)[1]);return J(Object.values(store.orders).filter(o=>o.payment_ref===r))}
 if(u.includes('/rest/v1/orders?id=eq.')&&init.method==='PATCH'){const id=u.match(/id=eq\.(\d+)/)[1];Object.assign(store.orders[id],JSON.parse(init.body));return J([store.orders[id]])}
 if(u.includes('chargily.net')){return J({id:'chk_1',checkout_url:'https://pay.chargily.net/test/checkouts/chk_1/pay'})}
 if(u.includes('turnstile')){return J({success:String(init.body).includes('response=good')})}
 if(u.includes('rpc/create_order')){return J({id:9,total:1800})}
 return J({},404)};
let ok=0,fail=0;const t=(c,m)=>{console.log((c?'PASS ':'FAIL ')+m);c?ok++:fail++};
const req=(body,h={},method='POST')=>new Request('https://f/x',{method,body:typeof body==='string'?body:JSON.stringify(body),headers:h});
// pay-create
await import(new URL('../../supabase/functions/pay-create/index.ts',import.meta.url).href);let pc=handler;
let r=await pc(req({order_id:7,phone:'0555123456',return_url:'https://shop.example/Don-site/index.html',locale:'fr'},{origin:'https://shop.example'}));
let j=await r.json();t(r.status===200&&/chk_1/.test(j.checkout_url),'pay-create returns checkout url');
const call=calls.find(c=>c.u.includes('chargily.net'));const sent=JSON.parse(call.init.body);
t(call.u.includes('/test/')&&sent.amount===2500&&sent.currency==='dzd'&&sent.success_url==='https://shop.example/Don-site/track.html?paid=1&o=7'&&sent.metadata[0].order_id==='7'&&sent.locale==='fr'&&call.init.headers.Authorization==='Bearer test_sk_abc','chargily body: amount from DB, test endpoint, urls');
t(store.orders[7].payment_ref==='chk_1','payment_ref saved');
r=await pc(req({order_id:7,phone:'0000',return_url:'https://shop.example/'},{origin:'https://shop.example'}));t(r.status===404,'wrong phone rejected');
r=await pc(req({order_id:7,phone:'0555123456',return_url:'https://evil.com/'},{origin:'https://shop.example'}));t(r.status===400,'return_url origin mismatch rejected');
store.settings.chargily_mode='live';calls=[];await pc(req({order_id:7,phone:'0555123456',return_url:'https://shop.example/'},{origin:'https://shop.example'}));t(calls.find(c=>c.u.includes('chargily.net')).u.includes('pay.chargily.net/api/v2'),'live endpoint when mode=live');
// webhook
await import(new URL('../../supabase/functions/pay-webhook/index.ts',import.meta.url).href);let wh=handler;
const body=JSON.stringify({type:'checkout.paid',data:{id:'chk_1',amount:2500}});
const sign=(b,k='test_sk_abc')=>crypto.createHmac('sha256',k).update(b).digest('hex');
r=await wh(req(body,{signature:'bad'}));t(r.status===403,'webhook bad signature 403');
r=await wh(req(body,{}));t(r.status===403,'webhook missing signature 403');
r=await wh(req(body,{signature:sign(body,'other')}));t(r.status===403,'webhook wrong-key signature 403');
r=await wh(req(JSON.stringify({type:'checkout.paid',data:{id:'chk_1',amount:100}}),{signature:sign(JSON.stringify({type:'checkout.paid',data:{id:'chk_1',amount:100}}))}));
t(store.orders[7].paid===false&&/مبلغ/.test(store.orders[7].note||''),'amount mismatch not marked paid');
r=await wh(req(body,{signature:sign(body)}));t(r.status===200&&store.orders[7].paid===true&&store.orders[7].status==='confirmed','valid webhook marks paid + confirmed');
// order (turnstile)
await import(new URL('../../supabase/functions/order/index.ts',import.meta.url).href);let od=handler;
const ob={p_name:'A B',p_phone:'0555123456',p_wilaya:'16 - x',p_address:'rue',p_payment:'cod',p_items:[{id:1,q:1}],token:'bad'};
r=await od(req(ob,{'x-forwarded-for':'5.5.5.5'}));t(r.status===400,'bad turnstile token rejected');
calls=[];r=await od(req({...ob,token:'good'},{'x-forwarded-for':'5.5.5.5, 1.1.1.1'}));j=await r.json();
const rp=calls.find(c=>c.u.includes('rpc/create_order'));
t(r.status===200&&j.id===9&&JSON.parse(rp.init.body).p_ip==='5.5.5.5','good token creates order with client ip');
r=await od(req({...ob,token:undefined}));t(r.status===400,'missing token rejected');
store.ps.turnstile_secret='';r=await od(req({...ob,token:'good'}));t(r.status===503,'no secret configured -> 503');
console.log(ok,'passed',fail,'failed');

