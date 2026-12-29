import {Resend} from 'resend'; import nodemailer from 'nodemailer';
import {escapeHtml,stripHeader,cleanEmail,signClick,sendingDisabled} from './security';
export async function sendEmail(o:{from:string,replyTo?:string,to:string,subject:string,html:string}){
 if(sendingDisabled())throw new Error('Email sending is temporarily disabled by the administrator.');
 const to=cleanEmail(o.to);
 const subject=stripHeader(o.subject).slice(0,300);
 // From header: strip CR/LF and angle brackets from the display name part.
 const from=o.from.replace(/[\r\n]/g,' ').trim().slice(0,320);
 const replyTo=o.replyTo?cleanEmail(o.replyTo):undefined;
 if(process.env.EMAIL_PROVIDER==='smtp'){const t=nodemailer.createTransport({host:process.env.SMTP_HOST,port:Number(process.env.SMTP_PORT||587),auth:{user:process.env.SMTP_USER,pass:process.env.SMTP_PASS}});await t.sendMail({from,to,subject,html:o.html,replyTo});return;}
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
