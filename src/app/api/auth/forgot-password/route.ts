import {NextResponse} from 'next/server';import {db} from '@/lib/db';
import {cleanEmail,isValidEmail,sameOrigin} from '@/lib/security';
import {clientIp,hitLimit} from '@/lib/ratelimit';
import {makeVerifyToken,hashToken} from '@/lib/verify';
import {sendEmail} from '@/lib/email';
import {audit} from '@/lib/audit';
export async function POST(req:Request){
 if(!sameOrigin(req))return NextResponse.json({error:'Bad request origin.'},{status:403});
 if(hitLimit(`forgot:${clientIp(req)}`,5,60*60*1000))return NextResponse.json({error:'Too many requests. Please wait and try again.'},{status:429});
 const b=await req.json().catch(()=>({}));
 const email=cleanEmail(b.email||'');
 // Always answer the same way so this cannot be used to probe accounts.
 const done=NextResponse.json({ok:true,message:'If an account exists for this email, a password reset link has been sent.'});
 if(!isValidEmail(email))return done;
 const u=await db.user.findUnique({where:{email}});
 if(!u)return done;
 const t=makeVerifyToken(); // 32 random bytes, only the SHA-256 hash is stored
 await db.user.update({where:{id:u.id},data:{resetTokenHash:hashToken(t.token),resetTokenExpires:new Date(Date.now()+60*60*1000)}});
 const app=(process.env.APP_URL||'https://haequeen-email-automation.vercel.app').replace(/\/$/,'');
 try{
  await sendEmail({from:process.env.VERIFY_FROM_EMAIL||'HaeQueen Email <onboarding@resend.dev>',to:email,subject:'Reset your password — HaeQueen Email Automation',
   html:`<div style="font-family:Arial,sans-serif;line-height:1.6"><h2>Password reset</h2><p>Use the link below within 1 hour to set a new password. It can be used only once.</p><p><a href="${app}/reset-password?token=${t.token}" style="background:#0038b8;color:#fff;padding:12px 20px;border-radius:10px;text-decoration:none;display:inline-block">Reset my password</a></p><p style="font-size:13px;color:#555">If you did not request this, ignore this email — your password stays unchanged.</p></div>`});
 }catch{/* generic response either way */}
 await audit('password_reset_requested',{email,workspaceId:u.workspaceId,userId:u.id});
 return done;
}
