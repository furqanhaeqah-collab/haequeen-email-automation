import {createHash,randomBytes} from 'crypto';
import {db} from '@/lib/db';
import {sendEmail} from '@/lib/email';
export function makeVerifyToken(){
 const token=randomBytes(32).toString('hex');
 return {token,hash:hashToken(token),expires:new Date(Date.now()+24*60*60*1000)};
}
export function hashToken(token:string){return createHash('sha256').update(token).digest('hex');}
export async function sendVerificationEmail(email:string,token:string){
 const app=process.env.APP_URL||'https://haequeen-email-automation.vercel.app';
 const link=`${app}/verify-email?token=${token}`;
 const from=process.env.VERIFY_FROM_EMAIL||'HaeQueen Email <onboarding@resend.dev>';
 await sendEmail({from,to:email,subject:'Verify your email — HaeQueen Email Automation',
  html:`<div style="font-family:Arial,sans-serif;line-height:1.6"><h2>Welcome to HaeQueen Email Automation 👑</h2><p>Please verify your email address to unlock sending campaigns from your workspace.</p><p><a href="${link}" style="background:#0038b8;color:#fff;padding:12px 20px;border-radius:10px;text-decoration:none;display:inline-block">Verify my email</a></p><p style="font-size:13px;color:#555">This link expires in 24 hours. If you did not create this account, you can ignore this email.</p></div>`});
}
// Accounts created before email verification existed have no token and no
// verified date: grandfather them in as verified so existing users are not locked out.
export async function isEmailVerified(user:{id:string,emailVerifiedAt:Date|null,verifyTokenHash:string|null}):Promise<boolean>{
 if(user.emailVerifiedAt)return true;
 if(!user.verifyTokenHash){
  await db.user.update({where:{id:user.id},data:{emailVerifiedAt:new Date()}}).catch(()=>{});
  return true;
 }
 return false;
}
