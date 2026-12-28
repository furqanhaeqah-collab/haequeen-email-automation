import {NextResponse} from 'next/server';import {db} from '@/lib/db';import {getSession} from '@/lib/auth';import {parseSendTime} from '@/lib/sendtime';import {processQueue} from '@/lib/processQueue';
export async function GET(){const s=await getSession();if(!s)return NextResponse.json({error:'Unauthorized'},{status:401});try{await processQueue(10);}catch{}return NextResponse.json(await db.contact.findMany({where:{workspaceId:s.workspaceId},orderBy:{createdAt:'desc'}}));}
export async function POST(req:Request){const s=await getSession();if(!s)return NextResponse.json({error:'Unauthorized'},{status:401});const b=await req.json();
 if(!b.email||!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(String(b.email)))return NextResponse.json({error:'Please enter a valid client email.'},{status:400});
 const t=b.sendMode==='schedule'?parseSendTime(b.sendAt||''):parseSendTime(b.sendAt||'');
 if(b.sendMode==='schedule'&&!t.date)return NextResponse.json({error:t.error||'Please choose the date and time to send.'},{status:400});
 const timing={sendAt:b.sendMode==='schedule'?t.date:null,sendAtError:''};
 const c=await db.contact.upsert({where:{workspaceId_email:{workspaceId:s.workspaceId,email:b.email.toLowerCase()}},update:{name:b.name||'',phone:b.phone||'',tags:b.tags||'',emailType:b.emailType||'welcome',campaignQueuedAt:null,...timing},create:{workspaceId:s.workspaceId,email:b.email.toLowerCase(),name:b.name||'',phone:b.phone||'',tags:b.tags||'',emailType:b.emailType||'welcome',campaignQueuedAt:null,...timing}});
return NextResponse.json(c);}
