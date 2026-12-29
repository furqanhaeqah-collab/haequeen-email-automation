import {NextResponse} from 'next/server';import bcrypt from 'bcryptjs';import {db} from '@/lib/db';
import {sameOrigin,strongPassword} from '@/lib/security';
import {clientIp,hitLimit} from '@/lib/ratelimit';
import {hashToken} from '@/lib/verify';
import {audit} from '@/lib/audit';
export async function POST(req:Request){
 if(!sameOrigin(req))return NextResponse.json({error:'Bad request origin.'},{status:403});
 if(hitLimit(`reset:${clientIp(req)}`,10,60*60*1000))return NextResponse.json({error:'Too many requests. Please wait and try again.'},{status:429});
 const b=await req.json().catch(()=>({}));
 const token=String(b.token||'').trim();
 const password=String(b.password||'');
 const weak=strongPassword(password);
 if(weak)return NextResponse.json({error:weak},{status:400});
 if(!token||token.length>200)return NextResponse.json({error:'This reset link is invalid or has expired.'},{status:400});
 const u=await db.user.findFirst({where:{resetTokenHash:hashToken(token)}});
 if(!u||!u.resetTokenExpires||u.resetTokenExpires.getTime()<Date.now())
  return NextResponse.json({error:'This reset link is invalid or has expired. Please request a new one.'},{status:400});
 // Single use: clear the token in the same update that sets the password.
 await db.user.update({where:{id:u.id},data:{passwordHash:await bcrypt.hash(password,12),resetTokenHash:null,resetTokenExpires:null}});
 await audit('password_reset_done',{email:u.email,workspaceId:u.workspaceId,userId:u.id});
 return NextResponse.json({ok:true,message:'Password updated. Please log in with your new password.'});
}
