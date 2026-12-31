import {NextResponse} from 'next/server';import {db} from '@/lib/db';import {getSession} from '@/lib/auth';import {enqueueSequence} from '@/lib/enqueue';import {normalizeType} from '@/lib/csv';import {isEmailVerified} from '@/lib/verify';import {processQueue} from '@/lib/processQueue';
import {sameOrigin,sendingDisabled} from '@/lib/security';
import {clientIp,hitLimit} from '@/lib/ratelimit';
import {audit} from '@/lib/audit';
// Send button: each ready client queues at their own timing from the sheet or
// manual entry. Clients without their own timing use the global default choice.
export async function POST(req:Request){const s=await getSession();if(!s)return NextResponse.json({error:'Unauthorized'},{status:401});
 if(!sameOrigin(req))return NextResponse.json({error:'Bad request origin.'},{status:403});
 if(sendingDisabled())return NextResponse.json({error:'Email sending is temporarily disabled by the administrator.'},{status:503});
 if(hitLimit(`campaign:${s.workspaceId}:${clientIp(req)}`,10,3600000))return NextResponse.json({error:'Too many send requests. Please wait before pressing Send again.'},{status:429});
 const b=await req.json().catch(()=>({}));
 const gapSeconds=Math.min(3600,Math.max(0,Number(b.gapSeconds??60)||0));
 let globalDelayDays=0;
 if(b.sendMode==='delay'){
   const n=Number(b.delayDays);
   if(!Number.isInteger(n)||n<0||n>365)return NextResponse.json({error:'Please enter a default delay between 0 and 365 days.'},{status:400});
   globalDelayDays=n;
 }
 const user=await db.user.findUnique({where:{id:s.userId}});
 if(!user||!(await isEmailVerified(user)))return NextResponse.json({error:'Please verify your email before sending campaigns. Check your inbox for the verification link, or resend it from your dashboard.'},{status:403});
 const ws=await db.workspace.findUnique({where:{id:s.workspaceId}});
 if(!(ws as any)?.gmailEmail||!(ws as any)?.gmailAppPasswordEncrypted)return NextResponse.json({error:'Connect your Gmail first in Settings before sending. Your emails send from your own Gmail, so nothing was queued.',code:'GMAIL_NOT_CONNECTED',settingsUrl:'/settings?setup=gmail#connect-gmail'},{status:403});
 if(!ws?.businessName||!ws?.fromEmail)return NextResponse.json({error:'Please save your Sender Name and Sender Email in Settings first.'},{status:400});
 // campaignQueuedAt is the idempotency guard: already-queued clients are
 // never queued again by a duplicate Send press.
 const contacts=await db.contact.findMany({where:{workspaceId:s.workspaceId,status:'subscribed',campaignQueuedAt:null},orderBy:{createdAt:'asc'},take:500});
 if(!contacts.length)return NextResponse.json({error:'No ready clients to send to. Upload a sheet first (or they are already queued).'},{status:400});
 const invalid=contacts.filter((c:any)=>c.sendAtError);
 const ready=contacts.filter((c:any)=>!c.sendAtError);
 if(!ready.length)return NextResponse.json({error:`All ready clients have an invalid send time (${invalid.length}). Please fix the timing in your sheet and upload it again, for example Immediately or After 3 days.`},{status:400});
 let queuedClients=0,queuedEmails=0,immediate=0,delayed=0,scheduled=0,relIndex=0;
 const now=Date.now();
 for(const c of ready){
  let startAt:Date;let kind:'immediate'|'delayed'|'scheduled';
  if(c.sendAt&&new Date(c.sendAt).getTime()>now){startAt=new Date(c.sendAt);kind='scheduled';}
  else{
    const delayDays=c.sendTimingExplicit?(c.sendDelayDays??0):globalDelayDays;
    startAt=new Date(now+delayDays*86400000+(relIndex++)*gapSeconds*1000);
    kind=delayDays>0?'delayed':'immediate';
  }
  const n=await enqueueSequence(s.workspaceId,c.id,normalizeType(c.emailType),startAt);
  if(n>0){await db.contact.update({where:{id:c.id},data:{campaignQueuedAt:new Date()}});queuedClients++;queuedEmails+=n;kind==='scheduled'?scheduled++:kind==='delayed'?delayed++:immediate++;}}
 await audit('campaign_queued',{workspaceId:s.workspaceId,userId:s.userId,email:user.email,detail:`clients=${queuedClients} emails=${queuedEmails}`});
 let sentNow=0;try{sentNow=(await processQueue(50)).sent;}catch{}
 const parts=[immediate?`${immediate} sending now (${sentNow} already sent, the rest follow with a ${gapSeconds} second gap)`:'',delayed?`${delayed} starting after their delay`:'',scheduled?`${scheduled} at their scheduled date and time`:''].filter(Boolean).join(', ');
 const warn=invalid.length?` ${invalid.length} client(s) had an invalid send time and were not queued. Fix their timing and upload again.`:'';
 return NextResponse.json({queuedClients,queuedEmails,immediate,delayed,scheduled,invalid:invalid.length,sentNow,gapSeconds,globalDelayDays,
  message:`${queuedClients} clients queued (${queuedEmails} emails): ${parts}.${warn}`});}
