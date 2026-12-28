import {NextResponse} from 'next/server';import {db} from '@/lib/db';import {getSession} from '@/lib/auth';import {parseSendTime} from '@/lib/sendtime';import {processQueue} from '@/lib/processQueue';
export async function GET(){const s=await getSession();if(!s)return NextResponse.json({error:'Unauthorized'},{status:401});try{await processQueue(10);}catch{}return NextResponse.json(await db.contact.findMany({where:{workspaceId:s.workspaceId},orderBy:{createdAt:'desc'}}));}
export async function POST(req:Request){const s=await getSession();if(!s)return NextResponse.json({error:'Unauthorized'},{status:401});const b=await req.json();
 if(!b.email||!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(String(b.email)))return NextResponse.json({error:'Please enter a valid client email.'},{status:400});
 let timing:any={sendAt:null,sendDelayDays:0,sendTimingExplicit:true,sendAtError:''};
 if(b.sendMode==='delay'){
   const n=Number(b.delayDays);
   if(!Number.isInteger(n)||n<0||n>365)return NextResponse.json({error:'Please enter a delay between 0 and 365 days.'},{status:400});
   timing={sendAt:null,sendDelayDays:n,sendTimingExplicit:true,sendAtError:''};
 }else if(b.sendMode==='schedule'){
   const t=parseSendTime(b.sendAt||'');
   if(!t.date)return NextResponse.json({error:t.error||'Please choose the date and time to send.'},{status:400});
   timing={sendAt:t.date,sendDelayDays:null,sendTimingExplicit:true,sendAtError:''};
 }
 const c=await db.contact.upsert({where:{workspaceId_email:{workspaceId:s.workspaceId,email:String(b.email).toLowerCase()}},update:{name:b.name||'',phone:b.phone||'',tags:b.tags||'',emailType:b.emailType||'welcome',campaignQueuedAt:null,...timing},create:{workspaceId:s.workspaceId,email:String(b.email).toLowerCase(),name:b.name||'',phone:b.phone||'',tags:b.tags||'',emailType:b.emailType||'welcome',campaignQueuedAt:null,...timing}});
return NextResponse.json(c);}
