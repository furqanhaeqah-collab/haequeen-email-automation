import {Resend} from 'resend'; import nodemailer from 'nodemailer';
import {escapeHtml,stripHeader,cleanEmail,signClick,sendingDisabled,emailProvider,gmailUser} from './security';
// Extract the bare address from a "Name <email>" From header.
function fromAddress(from:string):string{
 const m=from.match(/<([^<>]+)>/);
 return cleanEmail(m?m[1]:from);
}
function fromDisplayName(from:string):string{
 const m=from.match(/^\s*"?([^"<]+?)"?\s*</);
 return stripHeader(m?m[1]:'HaeQueen Email').slice(0,100)||'HaeQueen Email';
}
// System emails (verification / password reset) must also go through the
// configured provider, so their From follows the same rules as campaigns.
export function systemFrom():string{
 if(emailProvider()==='gmail'){
  const gu=gmailUser();
  if(gu)return `HaeQueen Email <${gu}>`;
 }
 return process.env.VERIFY_FROM_EMAIL||'HaeQueen Email <onboarding@resend.dev>';
}
// Provider errors are mapped to safe, credential-free messages: queue rows
// store err.message, so it must never contain keys, passwords or raw SMTP
// transcripts.
function safeProviderError(err:any,provider:string):Error{
 const code=String(err?.code||'');
 const responseCode=Number(err?.responseCode||0);
 if(provider==='gmail'){
  if(code==='EAUTH'||responseCode===535)
   return new Error('Gmail sign-in failed. Check GMAIL_USER and GMAIL_APP_PASSWORD in the server environment (use a Gmail App Password, not the account password).');
  if(code==='ECONNECTION'||code==='ETIMEDOUT'||code==='ESOCKET'||code==='EDNS')
   return new Error('Could not connect to Gmail SMTP. The email will retry.');
  if(responseCode===550||responseCode===553)
   return new Error('Gmail rejected the sender or recipient address.');
  if(responseCode>=400)
   return new Error('Gmail rejected the message. It may be a daily sending limit — Gmail limits how many emails an account can send per day.');
  return new Error('Gmail sending failed. The email will retry.');
 }
 return new Error('Email provider rejected the message.');
}
// Verify Gmail credentials without sending anything (SMTP AUTH check).
// Throws a safe, credential-free error on failure.
export async function testGmailConnection(user:string,pass:string):Promise<void>{
 const t=nodemailer.createTransport({host:'smtp.gmail.com',port:465,secure:true,auth:{user:cleanEmail(user),pass:String(pass||'').replace(/\s+/g,'')}});
 try{await t.verify();}catch(err:any){throw safeProviderError(err,'gmail');}
}
export async function sendEmail(o:{from:string,replyTo?:string,to:string,subject:string,html:string,gmail?:{user:string,pass:string}}){
 if(sendingDisabled())throw new Error('Email sending is temporarily disabled by the administrator.');
 const to=cleanEmail(o.to);
 const subject=stripHeader(o.subject).slice(0,300);
 // From header: strip CR/LF and angle brackets from the display name part.
 const from=o.from.replace(/[\r\n]/g,' ').trim().slice(0,320);
 const replyTo=o.replyTo?cleanEmail(o.replyTo):undefined;
 const provider=o.gmail?'gmail':emailProvider();
 if(provider==='gmail'){
  // Gmail SMTP, server-side only. GMAIL_APP_PASSWORD is a Gmail App Password
  // (Google Account > Security > 2-Step Verification > App passwords) stored
  // in the server environment — never in the browser or database.
  // Per-workspace credentials (each owner connects their own Gmail in
  // Settings) win; server env is only a fallback for the site owner's
  // own workspace.
  const user=o.gmail?cleanEmail(o.gmail.user):gmailUser();
  const pass=String(o.gmail?o.gmail.pass:(process.env.GMAIL_APP_PASSWORD||'')).replace(/\s+/g,'');
  if(!user||!pass)throw new Error('Gmail is not connected yet. Connect your Gmail in Settings to start sending.');
  // No impersonation: Gmail sends only as the authenticated account, so the
  // workspace sender must be that exact address.
  if(fromAddress(from)!==user)
   throw new Error('Sender Email does not match the connected Gmail account. Connect your Gmail in Settings, or set Sender Email to that exact Gmail address.');
  const t=nodemailer.createTransport({host:'smtp.gmail.com',port:465,secure:true,auth:{user,pass}});
  try{
   await t.sendMail({from:`${fromDisplayName(from)} <${user}>`,to,subject,html:o.html,replyTo});
  }catch(err:any){throw safeProviderError(err,'gmail');}
  return;
 }
 if(provider==='smtp'){
  const t=nodemailer.createTransport({host:process.env.SMTP_HOST,port:Number(process.env.SMTP_PORT||587),secure:Number(process.env.SMTP_PORT||587)===465,auth:{user:process.env.SMTP_USER,pass:process.env.SMTP_PASS}});
  try{await t.sendMail({from,to,subject,html:o.html,replyTo});}
  catch(err:any){throw safeProviderError(err,'smtp');}
  return;
 }
 if(!process.env.RESEND_API_KEY)throw new Error('Email service is not configured.');
 const r=new Resend(process.env.RESEND_API_KEY);const {error}=await r.emails.send({from,to,subject,html:o.html,reply_to:replyTo});if(error)throw new Error('Email provider rejected the message.');}
export function emailHtml(body:string,id:string,token:string){
 const app=(process.env.APP_URL||'http://localhost:3000').replace(/\/$/,'');
 // Escape everything first (names/business names come from user input), then
 // linkify only http/https URLs with an HMAC signature so the click endpoint
 // cannot be used as an open redirect.
 const escaped=escapeHtml(body.slice(0,20000));
 const linked=escaped.replace(/https?:\/\/[^\s<]+/g,u=>{
  const raw=u.replace(/&amp;/g,'&');
  const sig=signClick(id,raw);
  return `<a href="${app}/api/track/click/${encodeURIComponent(id)}?url=${encodeURIComponent(raw)}&sig=${sig}">${u}</a>`;
 });
 return `<div style="font-family:Arial,sans-serif;line-height:1.6">${linked.replace(/\n/g,'<br>')}<hr><p style="font-size:12px;color:#666"><a href="${app}/api/unsubscribe/${encodeURIComponent(token)}">Unsubscribe</a></p><img src="${app}/api/track/open/${encodeURIComponent(id)}" width="1" height="1" alt=""></div>`;
}
