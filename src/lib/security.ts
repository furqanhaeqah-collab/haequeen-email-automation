import {createHmac,timingSafeEqual} from 'crypto';
export const EMAIL_RE=/^[^\s@<>()[\]\\.,;:"']+@[^\s@<>()[\]\\.,;:"']+\.[^\s@<>()[\]\\.,;:"']{2,}$/;
export function cleanText(v:any,max:number):string{return String(v??'').replace(/[\u0000-\u001f\u007f]/g,' ').replace(/\s+/g,' ').trim().slice(0,max);}
export function cleanEmail(v:any):string{return String(v??'').replace(/[\r\n\s]/g,'').trim().toLowerCase().slice(0,254);}
export function isValidEmail(v:string):boolean{return v.length<=254&&EMAIL_RE.test(v);}
export function stripHeader(v:string):string{return v.replace(/[\r\n]+/g,' ').replace(/[<>]/g,'').trim().slice(0,200);}
export function escapeHtml(v:string):string{return v.replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;').replace(/'/g,'&#39;');}
export function maskEmail(v:string):string{const[a,b]=v.split('@');if(!b)return '***';return `${(a||'').slice(0,2)}***@${b}`;}
export function strongPassword(p:string):string|null{
 if(p.length<10)return 'Password must be at least 10 characters.';
 if(p.length>128)return 'Password is too long.';
 if(!/[A-Za-z]/.test(p)||!/[0-9]/.test(p))return 'Password must include at least one letter and one number.';
 return null;
}
// CSRF defence-in-depth: mutating browser requests must come from our own origin.
// SameSite=Lax cookie is the first layer; this rejects cross-site form/fetch posts.
export function sameOrigin(req:Request):boolean{
 const origin=req.headers.get('origin');
 if(!origin)return true; // non-browser clients (no Origin) rely on auth + SameSite
 try{
  const o=new URL(origin);
  const host=req.headers.get('x-forwarded-host')||req.headers.get('host')||'';
  const app=process.env.APP_URL?new URL(process.env.APP_URL).host:'';
  return o.host===host||(!!app&&o.host===app);
 }catch{return false;}
}
export function safeEqual(a:string,b:string):boolean{
 const ba=Buffer.from(a),bb=Buffer.from(b);
 if(ba.length!==bb.length)return false;
 return timingSafeEqual(ba,bb);
}
function linkSecret():string{return process.env.TRACKING_SECRET||process.env.JWT_SECRET||process.env.CRON_SECRET||'';}
export function signClick(id:string,url:string):string{
 const s=linkSecret();if(!s)return '';
 return createHmac('sha256',s).update(`${id}\n${url}`).digest('hex').slice(0,32);
}
export function verifyClick(id:string,url:string,sig:string):boolean{
 const expected=signClick(id,url);
 return !!expected&&!!sig&&safeEqual(expected,sig);
}
export function sendingDisabled():boolean{return process.env.EMAIL_SENDING_DISABLED==='true';}
// Which email provider the server is configured to send through.
// 'gmail' = Gmail SMTP with an App Password (server env only).
// 'smtp'  = generic SMTP. Anything else = Resend.
export function emailProvider():string{
 return String(process.env.EMAIL_PROVIDER||'resend').trim().toLowerCase();
}
export function gmailUser():string{return cleanEmail(process.env.GMAIL_USER||'');}
export function senderAllowed(fromEmail:string,accountEmail:string,workspaceGmail?:string|null):boolean{
 const from=cleanEmail(fromEmail);
 // Each owner connects their OWN Gmail in Settings: once connected, the
 // sender must be that exact Gmail address — no impersonation.
 if(workspaceGmail)return from===cleanEmail(workspaceGmail);
 // Not connected yet: the account email is always allowed so owners can
 // save settings and register before connecting Gmail. Sending then needs
 // the Gmail connection (or the site owner's server-env fallback).
 if(from===cleanEmail(accountEmail))return true;
 if(emailProvider()==='gmail'){
  const gu=gmailUser();
  return !!gu&&from===gu;
 }
 if(from===cleanEmail(accountEmail))return true;
 if(from==='onboarding@resend.dev')return true; // Resend testing sender
 const domains=(process.env.ALLOWED_SENDER_DOMAINS||'').split(',').map(d=>d.trim().toLowerCase()).filter(Boolean);
 const domain=from.split('@')[1]||'';
 return domains.includes(domain);
}
export function senderErrorMessage():string{
 if(emailProvider()==='gmail')
  return 'Sender Email must be your account email or the exact Gmail address you connect in Settings. Gmail cannot send as any other address.';
 return 'Sender Email must be your account email, the Resend testing sender (onboarding@resend.dev, which only reaches your own inbox), or an address on a domain verified with the email provider. A Gmail address cannot be verified in Resend.';
}
