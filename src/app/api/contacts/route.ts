import {NextResponse} from 'next/server';import {db} from '@/lib/db';import {getSession} from '@/lib/auth';import {parseSendTime} from '@/lib/sendtime';import {processQueue} from '@/lib/processQueue';
import {cleanEmail,cleanText,isValidEmail,sameOrigin} from '@/lib/security';
import {normalizeType} from '@/lib/csv';
export async function GET(){const s=await getSession();if(!s)return NextResponse.json({error:'Unauthorized'},{status:401});try{await processQueue(10);}catch{}return NextResponse.json(await db.contact.findMany({where:{workspaceId:s.workspaceId},orderBy:{createdAt:'desc'}}));}
export async function POST(req:Request){const s=await getSession();if(!s)return NextResponse.json({error:'Unauthorized'},{status:401});
 if(!sameOrigin(req))return NextResponse.json({error:'Bad request origin.'},{status:403});
 const b=await req.json().catch(()=>({}));
 const email=cleanEmail(b.email||'');
 if(!isValidEmail(email))return NextResponse.json({error:'Please enter a valid client email.'},{status:400});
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
 const data={name:cleanText(b.name||'',100),phone:cleanText(b.phone||'',30),tags:cleanText(b.tags||'',200),emailType:normalizeType(String(b.emailType||'welcome')),campaignQueuedAt:null,...timing};
 const c=await db.contact.upsert({where:{workspaceId_email:{workspaceId:s.workspaceId,email}},update:data,create:{workspaceId:s.workspaceId,email,...data}});
 return NextResponse.json(c);}
export async function DELETE(req:Request){const s=await getSession();if(!s)return NextResponse.json({error:'Unauthorized'},{status:401});
 if(!sameOrigin(req))return NextResponse.json({error:'Bad request origin.'},{status:403});
 const b=await req.json().catch(()=>({}));
 const id=String(b.id||'');
 if(!id)return NextResponse.json({error:'Contact id is required.'},{status:400});
 // Workspace-scoped delete: another account's contact can never be removed.
 const r=await db.contact.deleteMany({where:{id,workspaceId:s.workspaceId}});
 if(r.count===0)return NextResponse.json({error:'Contact not found.'},{status:404});
 return NextResponse.json({ok:true,message:'Contact deleted.'});}
