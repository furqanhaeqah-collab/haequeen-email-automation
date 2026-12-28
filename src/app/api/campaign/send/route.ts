import {NextResponse} from 'next/server';import {db} from '@/lib/db';import {getSession} from '@/lib/auth';import {enqueueSequence} from '@/lib/enqueue';import {normalizeType} from '@/lib/csv';import {isEmailVerified} from '@/lib/verify';
// Send button: queue all ready clients, each email spaced by gapSeconds, optionally starting after delayDays.
export async function POST(req:Request){const s=await getSession();if(!s)return NextResponse.json({error:'Unauthorized'},{status:401});
 const b=await req.json().catch(()=>({}));
 const gapSeconds=Math.min(3600,Math.max(0,Number(b.gapSeconds??60)||0));
 const sendMode=b.sendMode==='delay'?'delay':'immediate';
 let delayDays=0;
 if(sendMode==='delay'){
  delayDays=Number(b.delayDays);
  if(!Number.isInteger(delayDays)||delayDays<0||delayDays>365)
   return NextResponse.json({error:'Please enter a delay between 0 and 365 days.'},{status:400});
 }
 const user=await db.user.findUnique({where:{id:s.userId}});
 if(!user||!(await isEmailVerified(user)))return NextResponse.json({error:'Please verify your email before sending campaigns. Check your inbox for the verification link, or resend it from your dashboard.'},{status:403});
 const ws=await db.workspace.findUnique({where:{id:s.workspaceId}});
 if(!ws?.businessName||!ws?.fromEmail)return NextResponse.json({error:'Please save your Sender Name and Sender Email in Settings first.'},{status:400});
 const contacts=await db.contact.findMany({where:{workspaceId:s.workspaceId,status:'subscribed',campaignQueuedAt:null},orderBy:{createdAt:'asc'}});
 if(!contacts.length)return NextResponse.json({error:'No ready clients to send to. Upload a sheet first (or they are already queued).'},{status:400});
 let queuedClients=0,queuedEmails=0;const startAt=Date.now()+delayDays*24*60*60*1000;
 for(let i=0;i<contacts.length;i++){const c=contacts[i];
  const n=await enqueueSequence(s.workspaceId,c.id,normalizeType(c.emailType),new Date(startAt+i*gapSeconds*1000));
  if(n>0){await db.contact.update({where:{id:c.id},data:{campaignQueuedAt:new Date()}});queuedClients++;queuedEmails+=n;}}
 const when=delayDays>0?` They will start after ${delayDays} day${delayDays===1?'':'s'}.`:' They will start now.';
 return NextResponse.json({queuedClients,queuedEmails,gapSeconds,sendMode,delayDays,firstSendAt:new Date(startAt).toISOString(),
  message:`${queuedClients} clients queued (${queuedEmails} emails).${when} Each email goes out ${gapSeconds} seconds apart.`});}
