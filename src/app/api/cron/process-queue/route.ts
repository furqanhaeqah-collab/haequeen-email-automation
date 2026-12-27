import {NextResponse} from 'next/server';import {db} from '@/lib/db';import {sendEmail,emailHtml} from '@/lib/email';
export async function POST(req:Request){if(process.env.CRON_SECRET&&req.headers.get('x-cron-secret')!==process.env.CRON_SECRET)return NextResponse.json({error:'Unauthorized'},{status:401});
 const due=await db.scheduledEmail.findMany({where:{status:'pending',sendAt:{lte:new Date()}},include:{contact:true,workspace:true},take:50,orderBy:{sendAt:'asc'}});let sent=0,failed=0,skipped=0;
 for(const e of due){if(e.contact.status!=='subscribed'){await db.scheduledEmail.update({where:{id:e.id},data:{status:'skipped'}});skipped++;continue;}
 try{await sendEmail({from:`${e.workspace.businessName||e.workspace.name} <${e.workspace.fromEmail}>`,replyTo:e.workspace.replyToEmail||undefined,to:e.contact.email,subject:e.subject,html:emailHtml(e.body,e.id,e.contact.unsubscribeToken)});
 await db.scheduledEmail.update({where:{id:e.id},data:{status:'sent',sentAt:new Date(),attempts:{increment:1}}});sent++;}
 catch(err:any){const attempts=e.attempts+1;await db.scheduledEmail.update({where:{id:e.id},data:{attempts,error:String(err.message||err),status:attempts>=3?'failed':'pending',sendAt:new Date(Date.now()+attempts*600000)}});failed++;}}
 return NextResponse.json({processed:due.length,sent,failed,skipped});}
export const GET=POST;
