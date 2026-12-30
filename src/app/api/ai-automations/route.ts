import {NextResponse} from 'next/server';
import {db} from '@/lib/db';
import {getSession} from '@/lib/auth';
import {cleanText,sameOrigin} from '@/lib/security';
import {aiConfigured} from '@/lib/aiEmail';
import {handleBusinessEvent} from '@/lib/businessEvents';
import {processQueue} from '@/lib/processQueue';
import {audit} from '@/lib/audit';
import {randomBytes} from 'crypto';

const TOGGLES=['aiWelcomeEnabled','aiCartEnabled','aiOrderEnabled','aiDispatchEnabled','aiDeliveredEnabled'];

export async function GET(){
 const s=await getSession();
 if(!s)return NextResponse.json({error:'Unauthorized'},{status:401});
 let ws=await db.workspace.findUnique({where:{id:s.workspaceId}});
 if(!ws)return NextResponse.json({error:'Workspace not found'},{status:404});
 if(!ws.publicEventKey){
  ws=await db.workspace.update({where:{id:ws.id},data:{publicEventKey:'pk_'+randomBytes(18).toString('base64url')}});
 }
 const app=(process.env.APP_URL||'https://haequeen-email-automation.vercel.app').replace(/\/$/,'');
 const events=await (db as any).businessEvent.findMany({
  where:{workspaceId:s.workspaceId},orderBy:{createdAt:'desc'},take:30,
  select:{id:true,type:true,customerEmail:true,customerName:true,orderId:true,summary:true,status:true,scheduledFor:true,createdAt:true},
 });
 return NextResponse.json({
  aiConfigured:aiConfigured(),
  aiModel:aiConfigured()?(process.env.AI_MODEL||'gpt-4o-mini'):'',
  webhookUrl:`${app}/api/webhooks/${ws.id}/event`,
  // Shown only to the logged-in owner, for their server/store settings.
  webhookSecret:ws.webhookSecret,
  publicEventKey:ws.publicEventKey,
  publicEventUrl:`${app}/api/public/events/${ws.publicEventKey}`,
  allowedDomains:ws.allowedDomains||'',
  toggles:Object.fromEntries(TOGGLES.map((k:string)=>[k,!!(ws as any)[k]])),
  senderReady:!!ws.fromEmail,
  events,
 });
}

export async function PATCH(req:Request){
 const s=await getSession();
 if(!s)return NextResponse.json({error:'Unauthorized'},{status:401});
 if(!sameOrigin(req))return NextResponse.json({error:'Bad request origin.'},{status:403});
 const b=await req.json().catch(()=>({}));
 const data:any={};
 for(const k of TOGGLES)if(typeof b[k]==='boolean')data[k]=b[k];
 if(typeof b.allowedDomains==='string'){
  // Keep only plain hostnames, comma separated.
  const domains=b.allowedDomains.split(',').map((d:string)=>cleanText(d,100).toLowerCase()
   .replace(/^https?:\/\//,'').replace(/\/.*$/,'').replace(/^www\./,''))
   .filter((d:string)=>/^[a-z0-9.-]+\.[a-z]{2,}$/.test(d));
  data.allowedDomains=[...new Set(domains)].slice(0,10).join(',');
 }
 if(Object.keys(data).length===0)return NextResponse.json({error:'Nothing to update.'},{status:400});
 const ws=await db.workspace.update({where:{id:s.workspaceId},data});
 await audit('ai_automations_updated',{workspaceId:s.workspaceId,userId:s.userId,detail:Object.keys(data).join(',')});
 return NextResponse.json({
  allowedDomains:ws.allowedDomains||'',
  toggles:Object.fromEntries(TOGGLES.map((k:string)=>[k,!!(ws as any)[k]])),
  message:'Saved.',
 });
}

// Test event: always to the owner's own account email, never a customer.
export async function POST(req:Request){
 const s=await getSession();
 if(!s)return NextResponse.json({error:'Unauthorized'},{status:401});
 if(!sameOrigin(req))return NextResponse.json({error:'Bad request origin.'},{status:403});
 const b=await req.json().catch(()=>({}));
 const user=await db.user.findUnique({where:{id:s.userId},select:{email:true,name:true}});
 if(!user)return NextResponse.json({error:'Unauthorized'},{status:401});
 const type=cleanText(b.type||'order_placed',40);
 const result:any=await handleBusinessEvent(s.workspaceId,{
  type,
  event_id:`test-${type}-${Date.now()}`,
  customer:{name:user.name||'Test Customer',email:user.email},
  order_id:'TEST-1001',order_total:'Rs 2,500',
  items:[{name:'Test Product',quantity:1}],
 });
 if(!result.ok)return NextResponse.json({error:result.error},{status:result.status||400});
 if(result.queued&&result.eventStatus==='queued')await processQueue(10).catch(()=>{});
 return NextResponse.json({
  message:result.eventStatus==='scheduled'
   ?'Test cart event saved. The reminder email is scheduled after 2 days (it cancels if an order is placed).'
   :result.queued?'Test email queued to your own email address. Check your inbox in a minute.'
   :`Test event recorded with status: ${result.eventStatus}. Check sender settings and that your account email is verified.`,
  eventStatus:result.eventStatus,queued:result.queued||0,
 });
}
