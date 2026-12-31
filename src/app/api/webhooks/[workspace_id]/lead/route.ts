import {NextResponse} from 'next/server';import {db} from '@/lib/db';import {enqueueSequence} from '@/lib/enqueue';import {isEmailVerified} from '@/lib/verify';
import {cleanEmail,cleanText,isValidEmail,safeEqual} from '@/lib/security';
import {clientIp,hitLimit} from '@/lib/ratelimit';
import {audit} from '@/lib/audit';
export async function POST(req:Request,{params}:{params:{workspace_id:string}}){
 if(hitLimit(`webhook:${clientIp(req)}`,60,60000))return NextResponse.json({error:'Too many requests.'},{status:429});
 const ws=await db.workspace.findUnique({where:{id:params.workspace_id}});
 if(!ws)return NextResponse.json({error:'Workspace not found'},{status:404});
 // Secret is mandatory: previously a missing header bypassed the check.
 const secret=req.headers.get('x-webhook-secret')||'';
 if(!secret||!safeEqual(secret,ws.webhookSecret)){
  await audit('webhook_rejected',{workspaceId:ws.id,detail:'missing or bad secret'});
  return NextResponse.json({error:'Unauthorized'},{status:401});
 }
 const b=await req.json().catch(()=>({}));
 const email=cleanEmail(b.email||b.Email||'');
 if(!isValidEmail(email))return NextResponse.json({error:'A valid email is required.'},{status:400});
 const name=cleanText(b.name||b.Name||'',100);
 const phone=cleanText(b.phone||'',30);
 const c=await db.contact.upsert({where:{workspaceId_email:{workspaceId:ws.id,email}},update:{name,phone},create:{workspaceId:ws.id,email,name,phone,tags:'webhook'}});
 // Never silently re-subscribe someone who unsubscribed.
 const owner=await db.user.findFirst({where:{workspaceId:ws.id}});
 const gmailConnected=!!((ws as any).gmailEmail&&(ws as any).gmailAppPasswordEncrypted);
 const queued=c.status==='subscribed'&&gmailConnected&&owner&&(await isEmailVerified(owner))?await enqueueSequence(ws.id,c.id,b.sequence==='inquiry'?'inquiry':'welcome'):0;
 return NextResponse.json({ok:true,contactId:c.id,queued,...(gmailConnected?{}:{warning:'Client saved. First connect your email in Settings. We did not send anything.'})});}
