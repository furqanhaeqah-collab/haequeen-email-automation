import {NextResponse} from 'next/server';import {db} from '@/lib/db';import {getSession} from '@/lib/auth';
import {makeVerifyToken,sendVerificationEmail,isEmailVerified} from '@/lib/verify';
import {hitLimit} from '@/lib/ratelimit';
export async function POST(){
 const s=await getSession();if(!s)return NextResponse.json({error:'Unauthorized'},{status:401});
 const retry=hitLimit(`resend-verify:${s.userId}`,3,60*60*1000);
 if(retry)return NextResponse.json({error:'Verification email already sent recently. Please wait before resending.'},{status:429,headers:{'Retry-After':String(retry)}});
 const u=await db.user.findUnique({where:{id:s.userId}});
 if(!u)return NextResponse.json({error:'Account not found.'},{status:404});
 if(await isEmailVerified(u))return NextResponse.json({ok:true,message:'Your email is already verified.'});
 const vt=makeVerifyToken();
 await db.user.update({where:{id:u.id},data:{verifyTokenHash:vt.hash,verifyTokenExpires:vt.expires}});
 try{await sendVerificationEmail(u.email,vt.token);}
 catch{return NextResponse.json({error:'Verification email could not be sent. Email sending (Resend) may not be configured yet — please contact the site owner.'},{status:502});}
 return NextResponse.json({ok:true,message:`Verification email sent to ${u.email}.`});}
