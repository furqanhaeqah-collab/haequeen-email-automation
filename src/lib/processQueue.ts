import {db} from './db'; import {sendEmail,emailHtml} from './email';
import {sendingDisabled,stripHeader} from './security';
import {audit} from './audit';
import {decryptSecret} from './secretBox';
// Per-account abuse limits (env-tunable, safe defaults for a small tool).
const HOURLY_LIMIT=Math.max(1,Number(process.env.EMAIL_HOURLY_LIMIT||100));
const DAILY_LIMIT=Math.max(1,Number(process.env.EMAIL_DAILY_LIMIT||500));
async function underLimits(workspaceId:string):Promise<boolean>{
 const now=Date.now();
 const [hour,day]=await Promise.all([
  db.scheduledEmail.count({where:{workspaceId,status:'sent',sentAt:{gte:new Date(now-3600000)}}}),
  db.scheduledEmail.count({where:{workspaceId,status:'sent',sentAt:{gte:new Date(now-86400000)}}}),
 ]);
 return hour<HOURLY_LIMIT&&day<DAILY_LIMIT;
}
// Cart reminder check at send time: if the customer placed an order after
// abandoning the cart, the reminder must not go out.
async function cartReminderCancelled(e:any):Promise<boolean>{
 if(!e.businessEventId)return false;
 const event=await (db as any).businessEvent.findUnique({where:{id:e.businessEventId}}).catch(()=>null);
 if(!event||event.type!=='cart_abandoned')return false;
 const order=await (db as any).businessEvent.findFirst({
  where:{workspaceId:e.workspaceId,type:'order_placed',customerEmail:event.customerEmail,createdAt:{gt:event.createdAt}},
 });
 if(!order)return false;
 await (db as any).businessEvent.update({where:{id:event.id},data:{status:'cancelled',processedAt:new Date()}}).catch(()=>{});
 return true;
}
// Sends every pending email whose time has come. Called by cron route and
// opportunistically after queueing / opening contacts.
export async function processQueue(take=50){
 if(sendingDisabled())return {processed:0,sent:0,failed:0,skipped:0,disabled:true};
 const due=await db.scheduledEmail.findMany({where:{status:'pending',sendAt:{lte:new Date()}},include:{contact:true,workspace:true},take:Math.min(50,Math.max(1,take)),orderBy:{sendAt:'asc'}});
 let sent=0,failed=0,skipped=0;
 const limitCache=new Map<string,boolean>();
 for(const e of due){
  // Marketing respects unsubscribe; transactional order updates still go.
  if(e.contact.status!=='subscribed'&&(e as any).category!=='transactional'){await db.scheduledEmail.update({where:{id:e.id},data:{status:'skipped'}});skipped++;continue;}
  if(await cartReminderCancelled(e)){await db.scheduledEmail.update({where:{id:e.id},data:{status:'skipped'}});skipped++;continue;}
  // Clear guard: without this workspace's connected Gmail, leave the email
  // pending (no attempt burned, no failure) until the owner connects Gmail
  // in Settings; the next cron run then sends it.
  const wsGuard:any=e.workspace;
  if(!wsGuard.gmailEmail||!wsGuard.gmailAppPasswordEncrypted){
   const guardMsg='Connect your Gmail first in Settings — this email is waiting and will send after Gmail is connected.';
   if(e.error!==guardMsg)await db.scheduledEmail.update({where:{id:e.id},data:{error:guardMsg}});
   skipped++;continue;
  }
  if(!limitCache.has(e.workspaceId))limitCache.set(e.workspaceId,await underLimits(e.workspaceId));
  if(!limitCache.get(e.workspaceId)){
   // Leave pending; it will go out when the window allows. Audit once per run.
   await audit('send_rate_limited',{workspaceId:e.workspaceId,detail:'hourly/daily limit reached'});
   limitCache.set(e.workspaceId,false);
   continue;
  }
  // Claim the row before sending so two workers cannot send it twice.
  const claimed=await db.scheduledEmail.updateMany({where:{id:e.id,status:'pending'},data:{attempts:{increment:1}}});
  if(claimed.count===0)continue;
  try{
   // This workspace's own connected Gmail wins; server-env Gmail/Resend is
   // only a fallback (site owner's workspace).
   let gmailCreds:{user:string,pass:string}|undefined;
   const wsAny:any=e.workspace;
   if(wsAny.gmailEmail&&wsAny.gmailAppPasswordEncrypted){
    const pass=decryptSecret(wsAny.gmailAppPasswordEncrypted);
    if(!pass)throw new Error('Saved Gmail connection could not be read. Please reconnect your Gmail in Settings.');
    gmailCreds={user:wsAny.gmailEmail,pass};
   }
   await sendEmail({from:`${stripHeader(e.workspace.businessName||e.workspace.name)} <${e.workspace.fromEmail}>`,replyTo:e.workspace.replyToEmail||undefined,to:e.contact.email,subject:e.subject,html:emailHtml(e.body,e.id,e.contact.unsubscribeToken),gmail:gmailCreds});
   await db.scheduledEmail.update({where:{id:e.id},data:{status:'sent',sentAt:new Date(),error:null}});sent++;
   if((e as any).businessEventId)
    await (db as any).businessEvent.update({where:{id:(e as any).businessEventId},data:{status:'sent',processedAt:new Date()}}).catch(()=>{});
  }
  catch(err:any){const attempts=e.attempts+1;
   await db.scheduledEmail.update({where:{id:e.id},data:{error:String(err.message||'send failed').slice(0,300),status:attempts>=3?'failed':'pending',sendAt:new Date(Date.now()+attempts*600000)}});failed++;}
 }
 return {processed:due.length,sent,failed,skipped};
}
