import {NextResponse} from 'next/server';
import {db} from '@/lib/db';
import {safeEqual} from '@/lib/security';
import {clientIp,hitLimit} from '@/lib/ratelimit';
import {audit} from '@/lib/audit';
import {handleBusinessEvent} from '@/lib/businessEvents';
import {processQueue} from '@/lib/processQueue';

// Secure business-event webhook. The owner's website/store calls this when
// something happens (account created, cart abandoned, order placed,
// dispatched, delivered). Secret header is mandatory (fail closed).
export async function POST(req:Request,{params}:{params:{workspace_id:string}}){
 if(hitLimit(`event-webhook:${clientIp(req)}`,120,60000))
  return NextResponse.json({error:'Too many requests.'},{status:429});
 const ws=await db.workspace.findUnique({where:{id:params.workspace_id}});
 if(!ws)return NextResponse.json({error:'Workspace not found'},{status:404});
 const secret=req.headers.get('x-webhook-secret')||'';
 if(!secret||!safeEqual(secret,ws.webhookSecret)){
  await audit('event_webhook_rejected',{workspaceId:ws.id,detail:'missing or bad secret'});
  return NextResponse.json({error:'Unauthorized'},{status:401});
 }
 const body=await req.json().catch(()=>null);
 if(!body||typeof body!=='object')
  return NextResponse.json({error:'JSON body is required.'},{status:400});
 const result:any=await handleBusinessEvent(ws.id,body);
 if(!result.ok)return NextResponse.json({error:result.error},{status:result.status||400});
 // Send immediately-due event emails without waiting for the next cron tick.
 if(result.queued&&result.eventStatus==='queued')processQueue(10).catch(()=>{});
 return NextResponse.json({
  ok:true,duplicate:!!result.duplicate,eventStatus:result.eventStatus,
  queued:result.queued||0,
  scheduledFor:result.scheduledFor?new Date(result.scheduledFor).toISOString():undefined,
 });
}
