import {NextResponse} from 'next/server';import {db} from '@/lib/db';import {getSession} from '@/lib/auth';import {enqueueSequence} from '@/lib/enqueue';import {normalizeType} from '@/lib/csv';import {isEmailVerified} from '@/lib/verify';import {processQueue} from '@/lib/processQueue';
// Send button: each ready client queues at their own time — immediate ones now
// (spaced by gapSeconds), scheduled ones at their sendAt. No global delay.
export async function POST(req:Request){const s=await getSession();if(!s)return NextResponse.json({error:'Unauthorized'},{status:401});
 const b=await req.json().catch(()=>({}));
 const gapSeconds=Math.min(3600,Math.max(0,Number(b.gapSeconds??60)||0));
 const user=await db.user.findUnique({where:{id:s.userId}});
 if(!user||!(await isEmailVerified(user)))return NextResponse.json({error:'Please verify your email before sending campaigns. Check your inbox for the verification link, or resend it from your dashboard.'},{status:403});
 const ws=await db.workspace.findUnique({where:{id:s.workspaceId}});
 if(!ws?.businessName||!ws?.fromEmail)return NextResponse.json({error:'Please save your Sender Name and Sender Email in Settings first.'},{status:400});
 const contacts=await db.contact.findMany({where:{workspaceId:s.workspaceId,status:'subscribed',campaignQueuedAt:null},orderBy:{createdAt:'asc'}});
 if(!contacts.length)return NextResponse.json({error:'No ready clients to send to. Upload a sheet first (or they are already queued).'},{status:400});
 const invalid=contacts.filter((c:any)=>c.sendAtError);
 const ready=contacts.filter((c:any)=>!c.sendAtError);
 if(!ready.length)return NextResponse.json({error:`Sab ready clients ka time ghalat hai (${invalid.length}). Sheet mein time theek karke dobara upload karein — maslan now ya 2026-12-30 18:00.`},{status:400});
 let queuedClients=0,queuedEmails=0,immediate=0,scheduled=0,immIndex=0;
 const now=Date.now();
 for(const c of ready){
  const isScheduled=c.sendAt&&new Date(c.sendAt).getTime()>now;
  const startAt=isScheduled?new Date(c.sendAt):new Date(now+(immIndex++)*gapSeconds*1000);
  const n=await enqueueSequence(s.workspaceId,c.id,normalizeType(c.emailType),startAt);
  if(n>0){await db.contact.update({where:{id:c.id},data:{campaignQueuedAt:new Date()}});queuedClients++;queuedEmails+=n;isScheduled?scheduled++:immediate++;}}
 // Send anything already due right away (immediate + past-due scheduled).
 let sentNow=0;try{sentNow=(await processQueue(50)).sent;}catch{}
 const parts=[immediate?`${immediate} abhi bhejne ke liye queue hue (${sentNow} bhej diye gaye, baqi ${gapSeconds} seconds ke gap se jayenge)`:'',scheduled?`${scheduled} apne scheduled time par jayenge`:''].filter(Boolean).join(', ');
 const warn=invalid.length?` ${invalid.length} client(s) ka time ghalat tha, wo queue nahi hue — list mein ⚠ dekh kar time theek karein.`:'';
 return NextResponse.json({queuedClients,queuedEmails,immediate,scheduled,invalid:invalid.length,sentNow,gapSeconds,
  message:`${queuedClients} clients queued (${queuedEmails} emails): ${parts}.${warn}`});}
