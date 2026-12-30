// Business event handling: the owner's website/store sends events
// (account created, cart abandoned, order placed/dispatched/delivered)
// to the secure webhook, and this module queues the right email.
// AI writes the email when AI_API_KEY is set; templates otherwise.
import {db} from './db';
import {cleanEmail,cleanText,isValidEmail,stripHeader} from './security';
import {generateEventEmail,safeStoreUrl,EVENT_TYPES,EventType} from './aiEmail';
import {isEmailVerified} from './verify';
import {audit} from './audit';

export const CART_DELAY_MS=2*24*60*60*1000; // cart email after 2 days

const TOGGLE:Record<EventType,string>={
 account_created:'aiWelcomeEnabled',
 cart_abandoned:'aiCartEnabled',
 order_placed:'aiOrderEnabled',
 order_dispatched:'aiDispatchEnabled',
 order_delivered:'aiDeliveredEnabled',
};
// Welcome + cart are marketing (respect unsubscribe).
// Order updates are transactional.
const CATEGORY:Record<EventType,string>={
 account_created:'marketing',
 cart_abandoned:'marketing',
 order_placed:'transactional',
 order_dispatched:'transactional',
 order_delivered:'transactional',
};

export type EventPayload={
 type:string;
 event_id?:string;
 customer?:{name?:string,email?:string};
 name?:string;
 email?:string;
 order_id?:string;
 order_total?:string|number;
 cart_total?:string|number;
 items?:any;
 store_url?:string;
 occurred_at?:string;
};

function itemsSummary(items:any):string{
 if(typeof items==='string')return cleanText(items,300);
 if(Array.isArray(items)){
  return cleanText(items.slice(0,10).map((i:any)=>{
   if(typeof i==='string')return i;
   const n=cleanText(i?.name||i?.title||'',80);
   const q=i?.quantity?` x${cleanText(String(i.quantity),10)}`:'';
   return n?`${n}${q}`:'';
  }).filter(Boolean).join(', '),300);
 }
 return '';
}

export async function handleBusinessEvent(workspaceId:string,payload:EventPayload){
 const type=String(payload?.type||'') as EventType;
 if(!EVENT_TYPES.includes(type))return {ok:false,status:400,error:'Unknown event type. Use account_created, cart_abandoned, order_placed, order_dispatched or order_delivered.'};
 const email=cleanEmail(payload.customer?.email||payload.email||'');
 if(!isValidEmail(email))return {ok:false,status:400,error:'A valid customer email is required.'};
 const name=cleanText(payload.customer?.name||payload.name||'',100);
 const orderId=cleanText(payload.order_id||'',60);
 const total=cleanText(String(payload.order_total??payload.cart_total??''),40);
 const items=itemsSummary(payload.items);
 const storeUrl=safeStoreUrl(payload.store_url);
 const occurredAt=payload.occurred_at&&!isNaN(Date.parse(payload.occurred_at))?new Date(payload.occurred_at):null;
 // Idempotency: store's event_id, or a stable fallback per type+customer+order.
 const eventId=cleanText(payload.event_id||'',120)||`${type}:${email}:${orderId||'no-order'}`;

 const ws=await db.workspace.findUnique({where:{id:workspaceId}});
 if(!ws)return {ok:false,status:404,error:'Workspace not found.'};

 const existing=await (db as any).businessEvent.findUnique({where:{workspaceId_eventId:{workspaceId,eventId}}});
 if(existing)return {ok:true,status:200,duplicate:true,eventId:existing.id,eventStatus:existing.status,queued:0};

 const summary=cleanText([orderId?`Order ${orderId}`:'',total?`Total ${total}`:'',items].filter(Boolean).join(' · '),500);
 const event=await (db as any).businessEvent.create({data:{
  workspaceId,eventId,type,customerEmail:email,customerName:name,orderId,summary,
  status:'queued',occurredAt,
 }});

 const finish=async(status:string,extra:any={})=>{
  const dbExtra:any={};
  if(extra.scheduledEmailId)dbExtra.scheduledEmailId=extra.scheduledEmailId;
  if(extra.scheduledFor)dbExtra.scheduledFor=extra.scheduledFor;
  await (db as any).businessEvent.update({where:{id:event.id},data:{status,processedAt:new Date(),...dbExtra}}).catch(()=>{});
  await audit('business_event',{workspaceId,email,detail:`${type} ${status}`});
  return {ok:true,status:200,eventId:event.id,eventStatus:status,...extra,queued:extra.scheduledEmailId?1:0};
 };

 if(!(ws as any)[TOGGLE[type]])return finish('disabled');

 const owner=await db.user.findFirst({where:{workspaceId}});
 if(!owner||!(await isEmailVerified(owner)))return finish('skipped');
 if(!ws.fromEmail)return finish('skipped');

 const contact=await db.contact.upsert({
  where:{workspaceId_email:{workspaceId,email}},
  update:name?{name}:{},
  create:{workspaceId,email,name,tags:'store-event'},
 });
 const category=CATEGORY[type];
 if(category==='marketing'&&contact.status!=='subscribed')return finish('skipped');

 // A new order cancels any pending cart reminder for this customer.
 if(type==='order_placed'){
  const pendingCarts=await (db as any).businessEvent.findMany({
   where:{workspaceId,type:'cart_abandoned',customerEmail:email,status:'scheduled'},
  });
  for(const cart of pendingCarts){
   if(cart.scheduledEmailId)
    await db.scheduledEmail.updateMany({where:{id:cart.scheduledEmailId,status:'pending'},data:{status:'skipped'}});
   await (db as any).businessEvent.update({where:{id:cart.id},data:{status:'cancelled',processedAt:new Date()}});
  }
 }

 const generated=await generateEventEmail({
  type,businessName:ws.businessName||ws.name,customerName:name,
  orderId,orderTotal:total,itemsSummary:items,storeUrl,
 });
 const sendAt=type==='cart_abandoned'?new Date(Date.now()+CART_DELAY_MS):new Date();
 const scheduled=await db.scheduledEmail.create({data:{
  workspaceId,contactId:contact.id,
  subject:stripHeader(generated.subject).slice(0,300),
  body:generated.body.slice(0,20000),
  sendAt,category,businessEventId:event.id,
 }});
 return finish(type==='cart_abandoned'?'scheduled':'queued',{
  scheduledEmailId:scheduled.id,scheduledFor:sendAt,aiUsed:generated.aiUsed,
 });
}
