import {NextResponse} from 'next/server';import {db} from '@/lib/db';import {getSession} from '@/lib/auth';
import {cleanEmail,isValidEmail,sameOrigin,maskEmail} from '@/lib/security';
import {encryptSecret,decryptSecret} from '@/lib/secretBox';
import {testGmailConnection,sendEmail} from '@/lib/email';
import {hitLimit,clientIp} from '@/lib/ratelimit';
import {audit} from '@/lib/audit';

// Per-workspace Gmail connection. Each business owner connects their OWN
// Gmail here — no Vercel/server access needed. The App Password is stored
// AES-256-GCM encrypted, is never returned to the browser, and is never
// logged. Status responses only ever show a masked address.

async function workspaceGmail(workspaceId:string){
 return (db as any).workspace.findUnique({
  where:{id:workspaceId},
  select:{gmailEmail:true,gmailAppPasswordEncrypted:true,gmailConnectedAt:true,fromEmail:true,replyToEmail:true},
 });
}
function statusOf(ws:any){
 const connected=!!(ws?.gmailEmail&&ws?.gmailAppPasswordEncrypted);
 return {connected,gmailMasked:connected?maskEmail(ws.gmailEmail):'',connectedAt:ws?.gmailConnectedAt||null};
}

export async function GET(){
 const s=await getSession();if(!s)return NextResponse.json({error:'Unauthorized'},{status:401});
 const ws=await workspaceGmail(s.workspaceId);
 return NextResponse.json(statusOf(ws));
}

// POST {action:'connect', gmailEmail, appPassword} — test, then save encrypted.
// POST {action:'test'} — re-test the saved connection. Sends nothing.
export async function POST(req:Request){
 const s=await getSession();if(!s)return NextResponse.json({error:'Unauthorized'},{status:401});
 if(!sameOrigin(req))return NextResponse.json({error:'Bad request origin.'},{status:403});
 if(hitLimit(`gmail-connect:${s.workspaceId}:${clientIp(req)}`,10,60*60*1000))
  return NextResponse.json({error:'Too many Gmail connection attempts. Please wait an hour and try again.'},{status:429});
 const b=await req.json().catch(()=>({}));
 const ws=await workspaceGmail(s.workspaceId);

 if(b.action==='test-email'){
  // Send one test email to the owner's own account email only.
  if(!ws?.gmailEmail||!ws?.gmailAppPasswordEncrypted)
   return NextResponse.json({error:'Connect your Gmail first, then send a test email.'},{status:400});
  const pass=decryptSecret(ws.gmailAppPasswordEncrypted);
  if(!pass)return NextResponse.json({error:'Saved Gmail connection could not be read. Please disconnect and connect again.'},{status:400});
  const me=await db.user.findUnique({where:{id:s.userId},select:{email:true}});
  if(!me)return NextResponse.json({error:'Unauthorized'},{status:401});
  try{
   await sendEmail({from:`HaeQueen Email <${ws.gmailEmail}>`,to:me.email,
    subject:'Test email — your Gmail is connected',
    html:'<div style="font-family:Arial,sans-serif;line-height:1.6"><h2>It works.</h2><p>This test email was sent from your own connected Gmail through HaeQueen Email Automation. Your clients will receive emails from this address.</p></div>',
    gmail:{user:ws.gmailEmail,pass}});
   await audit('gmail_test_email_sent',{workspaceId:s.workspaceId,userId:s.userId,email:me.email});
   return NextResponse.json({ok:true,...statusOf(ws),message:`Test email sent to ${maskEmail(me.email)}. Check your inbox (and spam folder).`});
  }catch(err:any){
   await audit('gmail_test_email_failed',{workspaceId:s.workspaceId,userId:s.userId,email:me.email});
   return NextResponse.json({error:String(err.message||'Test email could not be sent.')},{status:400});
  }
 }
 if(b.action==='test'){
  if(!ws?.gmailEmail||!ws?.gmailAppPasswordEncrypted)
   return NextResponse.json({error:'No Gmail is connected yet.'},{status:400});
  const pass=decryptSecret(ws.gmailAppPasswordEncrypted);
  if(!pass)return NextResponse.json({error:'Saved Gmail connection could not be read. Please disconnect and connect again.'},{status:400});
  try{
   await testGmailConnection(ws.gmailEmail,pass);
   await audit('gmail_test_ok',{workspaceId:s.workspaceId,userId:s.userId,email:ws.gmailEmail});
   return NextResponse.json({ok:true,...statusOf(ws),message:`Connection works — emails will send from ${maskEmail(ws.gmailEmail)}.`});
  }catch(err:any){
   await audit('gmail_test_failed',{workspaceId:s.workspaceId,userId:s.userId,email:ws.gmailEmail});
   return NextResponse.json({error:String(err.message||'Gmail connection test failed.')},{status:400});
  }
 }

 // Connect (or replace) the workspace Gmail.
 const gmailEmail=cleanEmail(b.gmailEmail||'');
 const appPassword=String(b.appPassword||'').replace(/\s+/g,'');
 if(!isValidEmail(gmailEmail))
  return NextResponse.json({error:'Please enter your Gmail address.'},{status:400});
 if(appPassword.length<12||appPassword.length>64)
  return NextResponse.json({error:'Please paste the 16-character Gmail App Password (not your account password). Create it in Google Account > Security > 2-Step Verification > App passwords.'},{status:400});
 try{
  await testGmailConnection(gmailEmail,appPassword);
 }catch(err:any){
  await audit('gmail_connect_failed',{workspaceId:s.workspaceId,userId:s.userId,email:gmailEmail});
  return NextResponse.json({error:String(err.message||'Gmail sign-in failed. Check the Gmail address and App Password, then try again.')},{status:400});
 }
 let encrypted:string;
 try{encrypted=encryptSecret(appPassword);}
 catch{return NextResponse.json({error:'Server encryption is not configured yet. Please contact the site owner.'},{status:500});}
 const updated=await (db as any).workspace.update({
  where:{id:s.workspaceId},
  data:{
   gmailEmail,
   gmailAppPasswordEncrypted:encrypted,
   gmailConnectedAt:new Date(),
   // Sender becomes this Gmail; replies default to it too.
   fromEmail:gmailEmail,
   replyToEmail:ws?.replyToEmail||gmailEmail,
  },
  select:{gmailEmail:true,gmailAppPasswordEncrypted:true,gmailConnectedAt:true},
 });
 await audit('gmail_connected',{workspaceId:s.workspaceId,userId:s.userId,email:gmailEmail});
 return NextResponse.json({ok:true,...statusOf(updated),fromEmail:gmailEmail,
  message:`Gmail connected — your emails will now send from ${maskEmail(gmailEmail)}.`});
}

export async function DELETE(req:Request){
 const s=await getSession();if(!s)return NextResponse.json({error:'Unauthorized'},{status:401});
 if(!sameOrigin(req))return NextResponse.json({error:'Bad request origin.'},{status:403});
 const ws=await workspaceGmail(s.workspaceId);
 await (db as any).workspace.update({
  where:{id:s.workspaceId},
  data:{gmailEmail:'',gmailAppPasswordEncrypted:null,gmailConnectedAt:null},
 });
 await audit('gmail_disconnected',{workspaceId:s.workspaceId,userId:s.userId,email:ws?.gmailEmail||''});
 return NextResponse.json({ok:true,connected:false,gmailMasked:'',message:'Gmail disconnected. Your App Password has been deleted from this tool.'});
}
