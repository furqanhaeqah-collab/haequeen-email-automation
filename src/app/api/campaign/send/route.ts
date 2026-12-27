import {NextResponse} from 'next/server';import {db} from '@/lib/db';import {getSession} from '@/lib/auth';import {enqueueSequence} from '@/lib/enqueue';import {normalizeType} from '@/lib/csv';
// Send button: saare ready clients ko queue mein dalo, har email gapSeconds ke faslay se (ahista ahista).
export async function POST(req:Request){const s=await getSession();if(!s)return NextResponse.json({error:'Unauthorized'},{status:401});
 const b=await req.json().catch(()=>({}));
 const gapSeconds=Math.min(3600,Math.max(0,Number(b.gapSeconds??60)||0));
 const ws=await db.workspace.findUnique({where:{id:s.workspaceId}});
 if(!ws?.businessName||!ws?.fromEmail)return NextResponse.json({error:'Pehle Settings mein Sender Name aur Sender Email save karein.'},{status:400});
 const contacts=await db.contact.findMany({where:{workspaceId:s.workspaceId,status:'subscribed',campaignQueuedAt:null},orderBy:{createdAt:'asc'}});
 if(!contacts.length)return NextResponse.json({error:'Send ke liye koi ready client nahi. Sheet upload karein (ya pehle hi queued hain).'},{status:400});
 let queuedClients=0,queuedEmails=0;const now=Date.now();
 for(let i=0;i<contacts.length;i++){const c=contacts[i];
  const n=await enqueueSequence(s.workspaceId,c.id,normalizeType(c.emailType),new Date(now+i*gapSeconds*1000));
  if(n>0){await db.contact.update({where:{id:c.id},data:{campaignQueuedAt:new Date()}});queuedClients++;queuedEmails+=n;}}
 return NextResponse.json({queuedClients,queuedEmails,gapSeconds,
  message:`${queuedClients} clients queue mein lag gaye (${queuedEmails} emails). Har email ${gapSeconds} second ke gap se jayegi.`});}
