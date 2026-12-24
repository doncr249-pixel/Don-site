import crypto from 'node:crypto';
const store={orders:{7:{id:7,name:'Ali Ben',total:1800,items:[{id:1,q:2},{id:3,q:1}],source:null,phone:'0555123456',created_at:new Date().toISOString()},8:{id:8,name:'Old',total:100,items:[],source:null,phone:'0666',created_at:new Date(Date.now()-3600e3).toISOString()}},ps:{meta_capi_token:'EAAtok'},settings:[{key:'pixel_id',value:'123456789'},{key:'meta_test_event_code',value:'TEST1'}],products:[
{id:1,slug:'a',name:'زيت <1>',name_fr:'Huile',descr:'100 مل',descr_fr:'100 ml',cat:'زيوت',cat_fr:'Huiles',price:1200,old_price:1500,image_url:'https://img/x.jpg',active:true,in_stock:true,stock:null},
{id:2,slug:'b',name:'عسل',descr:'',cat:'',price:2800,active:true,in_stock:false,stock:0}]};
let calls=[],handler;
globalThis.Deno={env:{get:k=>({SUPABASE_URL:'https://x.supabase.co',SUPABASE_SERVICE_ROLE_KEY:'svc'})[k]},serve:h=>{handler=h}};
globalThis.fetch=async(u,init={})=>{u=String(u);calls.push({u,init});const J=(b,s=200)=>new Response(JSON.stringify(b),{status:s});
 if(u.includes('private_settings')){const k=u.match(/key=eq\.(\w+)/)[1];return J(store.ps[k]?[{value:store.ps[k]}]:[])}
 if(u.includes('/rest/v1/settings?')){return J(store.settings)}
 if(u.includes('/rest/v1/products?')){return J(store.products)}
 if(u.includes('/rest/v1/orders?id=eq.')&&(!init.method||init.method==='GET')){const m=u.match(/id=eq\.(\d+)&phone=eq\.(\d+)/);const o=store.orders[m[1]];return J(o&&o.phone===m[2]?[o]:[])}
 if(u.includes('/rest/v1/orders?id=eq.')&&init.method==='PATCH'){const id=u.match(/id=eq\.(\d+)/)[1];Object.assign(store.orders[id],JSON.parse(init.body));return J([store.orders[id]])}
 if(u.includes('graph.facebook.com'))return J({events_received:1});
 return J({},404)};
let fail=0;const t=(c,m)=>{console.log((c?'PASS ':'FAIL ')+m);if(!c)fail++};
const post=(b,h={})=>new Request('https://f/x',{method:'POST',body:JSON.stringify(b),headers:{'user-agent':'UA/1','x-forwarded-for':'41.1.2.3',...h}});
await import(new URL('../../supabase/functions/capi/index.ts',import.meta.url).href);let cp=handler;
let r=await cp(post({order_id:7,phone:'0000'}));t(r.status===404,'wrong phone 404');
r=await cp(post({order_id:8,phone:'0666'}));t(r.status===410,'old order 410');
r=await cp(post({order_id:7,phone:'0555123456',event_id:'o7',fbp:'fb.1.2',src:{utm_source:'Facebook',utm_campaign:'promo<script>',fbclid:1,landing:'/p/a.html',evil:'x'},page:'https://s/'}));
t(r.status===200&&store.orders[7].source.channel==='facebook'&&!/[<>]/.test(store.orders[7].source.utm_campaign)&&!('evil' in store.orders[7].source),'source stored + sanitized');
const g=calls.find(c=>c.u.includes('graph.facebook.com'));const body=JSON.parse(g.init.body);const ev=body.data[0];
t(g.u.includes('/123456789/events')&&g.u.includes('access_token=EAAtok')&&body.test_event_code==='TEST1','CAPI url/token/test code');
t(ev.event_name==='Purchase'&&ev.event_id==='o7'&&ev.custom_data.value===1800&&ev.custom_data.currency==='DZD'&&ev.custom_data.num_items===3&&ev.custom_data.content_ids.join()==='1,3','CAPI event data');
t(ev.user_data.ph[0]===crypto.createHash('sha256').update('213555123456').digest('hex')&&ev.user_data.client_ip_address==='41.1.2.3'&&ev.user_data.fbp==='fb.1.2','user_data hashed phone E.164, ip, fbp');
calls=[];r=await cp(post({order_id:7,phone:'0555123456'}));t((await r.json()).dup===true&&!calls.some(c=>c.u.includes('graph')),'second call is a no-op');
// no token -> source only
store.ps={};store.orders[9]={id:9,name:'Z',total:500,items:[],source:null,phone:'0777',created_at:new Date().toISOString()};calls=[];
r=await cp(post({order_id:9,phone:'0777',src:{}}));t(r.status===200&&store.orders[9].source.channel==='direct'&&!calls.some(c=>c.u.includes('graph')),'no token: stores source, no CAPI');
// feed
await import(new URL('../../supabase/functions/feed/index.ts',import.meta.url).href);let fd=handler;
r=await fd(new Request('https://f/x?base='+encodeURIComponent('https://shop.example/Don-site/index.html')));let x=await r.text();
t(r.status===200&&x.includes('<g:link>https://shop.example/Don-site/p/a.html</g:link>')&&x.includes('&lt;1&gt;'),'feed link + xml escaped');
t(x.includes('<g:price>1500.00 DZD</g:price>')&&x.includes('<g:sale_price>1200.00 DZD</g:sale_price>'),'old price as price, current as sale_price');
t(x.includes('out of stock')&&x.includes('/og/b.png'),'out of stock + fallback image');
r=await fd(new Request('https://f/x?base=http://insecure.com/'));t(r.status===400,'http base rejected');
r=await fd(new Request('https://f/x?base='+encodeURIComponent('https://shop.example/Don-site/')+'&lang=fr'));x=await r.text();t(x.includes('/fr/p/a.html')&&x.includes('<g:title>Huile</g:title>'),'fr feed');
console.log('FAILS',fail);

