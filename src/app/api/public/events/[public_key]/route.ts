import {NextResponse} from 'next/server';
import {db} from '@/lib/db';
import {cleanEmail} from '@/lib/security';
import {clientIp,hitLimit} from '@/lib/ratelimit';
import {audit} from '@/lib/audit';
import {handleBusinessEvent} from '@/lib/businessEvents';
import {processQueue} from '@/lib/processQueue';

// Public browser-event endpoint for the copy-paste website snippet.
// Uses the workspace PUBLIC key (safe in browser code), never the webhook
// secret. Abuse controls: allowed-domain origin check, per-IP and
// per-recipient rate limits, daily public-event cap, dedupe, unsubscribe
// and sender limits in the queue. Server-to-server order events should
// still prefer the secret webhook.
function cors(origin:string|null){
 return {
  'Access-Control-Allow-Origin':origin||'*',
  'Access-Control-Allow-Methods':'POST, OPTIONS',
  'Access-Control-Allow-Headers':'Content-Type',
  Vary:'Origin',
 };
}
export async function OPTIONS(req:Request){
 return new NextResponse(null,{status:204,headers:cors(req.headers.get('origin'))});
}
export async function POST(req:Request,{params}:{params:{public_key:string}}){
 const origin=req.headers.get('origin');
 const headers=cors(origin);
 const ip=clientIp(req);
 if(hitLimit(`public-event:${ip}`,20,3600000))
  return NextResponse.json({error:'Too many requests.'},{status:429,headers});
 const ws=params.public_key?await db.workspace.findFirst({where:{publicEventKey:params.public_key}}):null;
 if(!ws)return NextResponse.json({error:'Unknown public key.'},{status:404,headers});
 // Domain allowlist: owner sets their shop domain in AI Automations.
 const allowed=(ws.allowedDomains||'').split(',').map((d:string)=>d.trim().toLowerCase().replace(/^www\./,'')).filter(Boolean);
 let originHost='';
 try{originHost=origin?new URL(origin).hostname.toLowerCase().replace(/^www\./,''):'';}catch{originHost='';}
 if(allowed.length===0||!originHost||!allowed.includes(originHost)){
  await audit('public_event_rejected',{workspaceId:ws.id,detail:`domain not allowed: ${originHost||'no origin'}`});
  return NextResponse.json({error:'This domain is not allowed. Add your website domain in AI Automations settings.'},{status:403,headers});
 }
 const body=await req.json().catch(()=>null);
 if(!body||typeof body!=='object')
  return NextResponse.json({error:'JSON body is required.'},{status:400,headers});
 const email=cleanEmail(body.customer?.email||body.email||'');
 if(email&&hitLimit(`public-event-email:${ws.id}:${email}`,3,86400000))
  return NextResponse.json({error:'Too many events for this email today.'},{status:429,headers});
 const today=await (db as any).businessEvent.count({
  where:{workspaceId:ws.id,createdAt:{gte:new Date(Date.now()-86400000)}},
 });
 if(today>=200)
  return NextResponse.json({error:'Daily event limit reached.'},{status:429,headers});
 const result:any=await handleBusinessEvent(ws.id,body);
 if(!result.ok)return NextResponse.json({error:result.error},{status:result.status||400,headers});
 if(result.queued&&result.eventStatus==='queued')processQueue(10).catch(()=>{});
 return NextResponse.json({ok:true,duplicate:!!result.duplicate,eventStatus:result.eventStatus,queued:result.queued||0},{headers});
}
