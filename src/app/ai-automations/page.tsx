'use client';import {useEffect,useState} from 'react';import Nav from '@/components/Nav';

const EVENTS=[
 ['aiWelcomeEnabled','account_created','👋 Welcome email','When a customer creates an account on your website. Sent immediately.'],
 ['aiCartEnabled','cart_abandoned','🛒 Cart reminder','When a cart is abandoned. Email goes after 2 days, and cancels automatically if the customer orders.'],
 ['aiOrderEnabled','order_placed','🧾 Thank-you email','When an order is placed. Sent immediately.'],
 ['aiDispatchEnabled','order_dispatched','🚚 Dispatched email','When the order is dispatched / shipped.'],
 ['aiDeliveredEnabled','order_delivered','📦 Delivered email','When the order is delivered.'],
] as const;

export default function Page(){
 const [d,setD]=useState<any>(null);const [msg,setMsg]=useState('');
 const [domains,setDomains]=useState('');
 useEffect(()=>{load();},[]);
 async function load(){
  const r=await fetch('/api/ai-automations');
  if(r.status===401){window.location.href='/login';return;}
  const data=await r.json().catch(()=>null);
  if(data){setD(data);setDomains(data.allowedDomains||'');}
 }
 async function toggle(key:string,value:boolean){
  setD({...d,toggles:{...d.toggles,[key]:value}});
  await fetch('/api/ai-automations',{method:'PATCH',headers:{'Content-Type':'application/json'},body:JSON.stringify({[key]:value})});
 }
 async function saveDomains(){
  const r=await fetch('/api/ai-automations',{method:'PATCH',headers:{'Content-Type':'application/json'},body:JSON.stringify({allowedDomains:domains})});
  const data=await r.json().catch(()=>({}));
  if(data.allowedDomains!==undefined)setDomains(data.allowedDomains);
  setMsg(data.message||data.error||'Saved.');
 }
 async function test(type:string){
  setMsg('Sending test…');
  const r=await fetch('/api/ai-automations',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({type})});
  const data=await r.json().catch(()=>({}));
  setMsg(data.message||data.error||'Done.');
  load();
 }
 function copy(text:string,label:string){
  navigator.clipboard?.writeText(text).then(()=>setMsg(`${label} copied.`)).catch(()=>setMsg('Copy failed — select and copy manually.'));
 }

 if(!d)return <div className='flex flex-col md:flex-row min-h-screen'><Nav/><main className='flex-1 p-6'>Loading AI Automations…</main></div>;

 const snippet=`<!-- HaeQueen AI Email Automations: paste before </body> on your website -->
<script>
window.HaeQueenAI=(function(){
  var url="${d.publicEventUrl}";
  function send(type,data){
    data=data||{};
    return fetch(url,{method:"POST",headers:{"Content-Type":"application/json"},
      body:JSON.stringify({type:type,
        event_id:data.eventId||(type+"-"+Date.now()),
        customer:{name:data.name||"",email:data.email||""},
        order_id:data.orderId||"",order_total:data.total||"",
        items:data.items||[],store_url:location.origin})})
      .then(function(r){return r.json();}).catch(function(){});
  }
  return {
    accountCreated:function(d){return send("account_created",d);},
    cartAbandoned:function(d){return send("cart_abandoned",d);},
    orderPlaced:function(d){return send("order_placed",d);},
    orderDispatched:function(d){return send("order_dispatched",d);},
    orderDelivered:function(d){return send("order_delivered",d);}
  };
})();
</script>`;

 const buttonExample=`<!-- Example: call after signup / checkout in your website code -->
<script>
  // After a customer creates an account:
  HaeQueenAI.accountCreated({name:"Ali Khan", email:"ali@example.com"});

  // After an order is placed:
  HaeQueenAI.orderPlaced({name:"Ali Khan", email:"ali@example.com",
    orderId:"1001", total:"Rs 2,500",
    items:[{name:"Shoes", quantity:1}]});
</script>

<!-- Or with a button click: -->
<button onclick="HaeQueenAI.cartAbandoned({name:'Ali Khan',email:'ali@example.com',total:'Rs 2,500'})">
  Save my cart
</button>`;

 const serverExample=`// Server-to-server (recommended for orders): keep the secret on YOUR server only.
// POST ${d.webhookUrl}
// Header: x-webhook-secret: YOUR_WEBHOOK_SECRET
{
  "type": "order_placed",
  "event_id": "order-1001-placed",
  "customer": {"name": "Ali Khan", "email": "ali@example.com"},
  "order_id": "1001",
  "order_total": "Rs 2,500",
  "items": [{"name": "Shoes", "quantity": 1}]
}`;

 return <div className='flex flex-col md:flex-row min-h-screen'><Nav/><main className='flex-1 min-w-0 w-full p-4 sm:p-6 md:p-8 space-y-4'>
  <section className='hero'><span className='chip'>🤖 AI Automations</span>
   <h1 className='mt-3'>Your store events, emails sent automatically 👑</h1>
   <p className='mt-2'>Connect your website or store once. When a customer creates an account, abandons a cart, or an order is placed, dispatched or delivered, the email is written and sent for you.</p>
  </section>
  {msg&&<p className='card'>{msg}</p>}
  {!d.senderReady&&<p className='card'>⚠️ First save your Sender Name and Sender Email in Settings, otherwise event emails cannot go out.</p>}

  <section className='card space-y-3'>
   <h2 className='text-lg font-semibold'>AI status</h2>
   {d.aiConfigured
    ?<p>✅ AI is active ({d.aiModel}). Emails are written by AI, with safe templates as backup if AI fails.</p>
    :<p>ℹ️ AI key is not set yet, so professional built-in templates are writing the emails. To turn AI on, the site owner adds <code>AI_API_KEY</code> in Vercel Environment Variables (server only, never in browser code) and redeploys.</p>}
  </section>

  <section className='card space-y-3'>
   <h2 className='text-lg font-semibold'>1) Choose which emails are on</h2>
   {EVENTS.map(([key,type,title,desc])=><div key={key} className='flex items-start justify-between gap-4 border-b pb-3'>
    <div><p className='font-semibold'>{title}</p><p className='text-sm'>{desc}</p></div>
    <div className='flex flex-col items-end gap-2 shrink-0'>
     <label className='flex items-center gap-2 text-sm'>
      <input type='checkbox' checked={!!d.toggles[key]} onChange={e=>toggle(key,e.target.checked)}/> On
     </label>
     <button className='btn' onClick={()=>test(type)}>Send test to me</button>
    </div>
   </div>)}
   <p className='text-sm'>Test emails always go to your own account email, never to a customer.</p>
  </section>

  <section className='card space-y-3'>
   <h2 className='text-lg font-semibold'>2) Easy connect — copy-paste code for any website</h2>
   <p>First add your website domain. Only this domain can send browser events.</p>
   <div className='flex flex-col sm:flex-row gap-2'>
    <input className='input flex-1' placeholder='yourshop.com' value={domains} onChange={e=>setDomains(e.target.value)}/>
    <button className='btn' onClick={saveDomains}>Save domain</button>
   </div>
   <p>Then copy this code and paste it on your website just before <code>&lt;/body&gt;</code>. It contains only a public key — safe in browser code. Never put the webhook secret in browser code.</p>
   <pre className='p-3 rounded-xl overflow-x-auto text-xs' style={{background:'#0a1430',color:'#dbeafe'}}>{snippet}</pre>
   <button className='btn' onClick={()=>copy(snippet,'Website code')}>Copy website code</button>
   <p className='font-semibold pt-2'>Then call it from your buttons / pages:</p>
   <pre className='p-3 rounded-xl overflow-x-auto text-xs' style={{background:'#0a1430',color:'#dbeafe'}}>{buttonExample}</pre>
   <button className='btn' onClick={()=>copy(buttonExample,'Button examples')}>Copy button examples</button>
  </section>

  <section className='card space-y-3'>
   <h2 className='text-lg font-semibold'>3) Shopify / WooCommerce / server connect (recommended for orders)</h2>
   <p><strong>Shopify:</strong> Settings → Notifications → Webhooks, or use Shopify Flow / a webhook app to POST order events to the webhook URL below with the secret header. Map: customer created → <code>account_created</code>, checkout abandoned → <code>cart_abandoned</code>, order created → <code>order_placed</code>, fulfillment created → <code>order_dispatched</code>, fulfillment delivered → <code>order_delivered</code>. Send a unique <code>event_id</code> per event so duplicates never email twice.</p>
   <p><strong>WooCommerce:</strong> WooCommerce → Settings → Advanced → Webhooks, or a small code snippet on order status change, POSTing the same JSON below. Map order processing → <code>order_placed</code>, shipped status → <code>order_dispatched</code>, completed → <code>order_delivered</code>.</p>
   <p><strong>Webhook URL</strong> (server only):</p>
   <p className='p-2 rounded break-all' style={{background:'#f3f4f6',fontFamily:'monospace',fontSize:12}}>{d.webhookUrl}</p>
   <button className='btn' onClick={()=>copy(d.webhookUrl,'Webhook URL')}>Copy webhook URL</button>
   <p><strong>Webhook secret</strong> (keep private, server/store settings only — never in browser code or chat):</p>
   <p className='p-2 rounded break-all' style={{background:'#fff7e0',fontFamily:'monospace',fontSize:12}}>{d.webhookSecret}</p>
   <button className='btn' onClick={()=>copy(d.webhookSecret,'Webhook secret')}>Copy secret</button>
   <pre className='p-3 rounded-xl overflow-x-auto text-xs' style={{background:'#0a1430',color:'#dbeafe'}}>{serverExample}</pre>
  </section>

  <section className='card space-y-3'>
   <h2 className='text-lg font-semibold'>Recent store events</h2>
   {(!d.events||d.events.length===0)&&<p>No events yet. Connect your store or send a test above.</p>}
   {d.events?.map((e:any)=><div key={e.id} className='border-b pb-2 text-sm'>
    <p><strong>{e.type}</strong> · {e.customerEmail} · <span>{e.status}</span></p>
    <p>{e.summary||''} {e.scheduledFor?`· scheduled ${new Date(e.scheduledFor).toLocaleString()}`:''}</p>
    <p className='text-xs'>{new Date(e.createdAt).toLocaleString()}</p>
   </div>)}
  </section>
 </main></div>;
}
