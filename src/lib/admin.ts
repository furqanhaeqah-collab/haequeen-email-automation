import {db} from '@/lib/db';import {getSession} from '@/lib/auth';import {cleanEmail,maskEmail} from '@/lib/security';

// Admin access is for the site owner only. The allowed email comes from the
// ADMIN_EMAIL server setting. If it is not set, Haeqah's account is used.
// This check always runs on the server. The browser can never grant itself
// admin access, and no password, token or App Password is ever returned here.
export function adminEmail():string{
 return cleanEmail(process.env.ADMIN_EMAIL||'furqanhaeqah@gmail.com');
}
export async function getAdminUser(){
 const s=await getSession();if(!s)return null;
 const me=await db.user.findUnique({where:{id:s.userId},select:{id:true,email:true,workspaceId:true}});
 if(!me)return null;
 if(cleanEmail(me.email)!==adminEmail())return null;
 return me;
}
export async function isAdminUser():Promise<boolean>{
 return !!(await getAdminUser());
}

function simpleReason(row:any,gmailConnected:boolean):string{
 const raw=String(row.error||'').replace(/\s+/g,' ').trim();
 if(row.status==='sent')return 'Sent.';
 if(row.status==='pending'&&!gmailConnected)
  return 'Waiting. This client has not connected Gmail yet.';
 if(row.status==='pending'&&new Date(row.sendAt).getTime()>Date.now())
  return 'Waiting for its send time.';
 if(row.status==='pending')return 'Waiting to send. The queue checks every minute.';
 if(row.status==='skipped')return 'Skipped. This person may have unsubscribed.';
 if(/connect your (gmail|email)/i.test(raw))
  return 'Gmail is not connected yet.';
 if(/invalid login|username and password|app password|authentication/i.test(raw))
  return 'Gmail sign-in failed. The client should connect Gmail again.';
 if(/rate|limit|quota|too many/i.test(raw))
  return 'Sending limit reached. It will try again later.';
 if(/unsubscrib/i.test(raw))return 'This person unsubscribed.';
 if(raw)return raw.slice(0,160);
 return row.status==='failed'?'Sending failed. Please check the client Gmail connection.':'';
}

export function formatPkt(value:any):string{
 if(!value)return '—';
 try{
  return new Intl.DateTimeFormat('en-GB',{
   timeZone:'Asia/Karachi',day:'2-digit',month:'short',year:'numeric',
   hour:'numeric',minute:'2-digit',hour12:true,
  }).format(new Date(value))+' PKT';
 }catch{return '—';}
}

// Read-only queue view across all clients. Only safe fields are selected:
// names, masked emails, status, times and a simple reason. App Passwords,
// password hashes, tokens and email bodies are never selected or returned.
export async function getAdminQueue(statusFilter:string=''){
 const allowed=['pending','sent','failed','skipped'];
 const where:any=allowed.includes(statusFilter)?{status:statusFilter}:{};
 const [grouped,rows,workspaces]=await Promise.all([
  db.scheduledEmail.groupBy({by:['status'],_count:{_all:true}}),
  db.scheduledEmail.findMany({
   where,
   orderBy:[{status:'asc'},{sendAt:'asc'}],
   take:200,
   select:{
    id:true,subject:true,status:true,sendAt:true,sentAt:true,attempts:true,error:true,createdAt:true,
    contact:{select:{name:true,email:true}},
    workspace:{select:{
     businessName:true,name:true,gmailEmail:true,gmailConnectedAt:true,
     // Only used to answer yes/no below. The value itself is never returned.
     gmailAppPasswordEncrypted:true,
     users:{select:{email:true},take:1,orderBy:{createdAt:'asc'}},
    }},
   },
  }),
  db.workspace.count(),
 ]);
 const counts:any={pending:0,sent:0,failed:0,skipped:0,total:0};
 for(const g of grouped as any[]){
  counts[g.status]=g._count._all;counts.total+=g._count._all;
 }
 const emails=(rows as any[]).map((r:any)=>{
  const gmailConnected=!!(r.workspace?.gmailEmail&&r.workspace?.gmailAppPasswordEncrypted);
  const ownerEmail=r.workspace?.users?.[0]?.email||'';
  return {
   id:r.id,
   subject:String(r.subject||'').slice(0,140),
   status:r.status,
   dueAt:r.sendAt,duePkt:formatPkt(r.sendAt),
   sentAt:r.sentAt,sentPkt:formatPkt(r.sentAt),
   attempts:r.attempts,
   clientName:r.workspace?.businessName||r.workspace?.name||'Client',
   clientEmailMasked:ownerEmail?maskEmail(ownerEmail):'—',
   recipientName:r.contact?.name||'—',
   recipientMasked:r.contact?.email?maskEmail(r.contact.email):'—',
   gmailConnected,
   gmailMasked:gmailConnected?maskEmail(r.workspace.gmailEmail):'',
   reason:simpleReason(r,gmailConnected),
  };
 });
 return {counts,workspaces,emails,shown:emails.length};
}
