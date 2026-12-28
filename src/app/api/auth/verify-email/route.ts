import {NextResponse} from 'next/server';import {db} from '@/lib/db';import {hashToken} from '@/lib/verify';
import {clientIp,hitLimit} from '@/lib/ratelimit';
export async function POST(req:Request){
 const retry=hitLimit(`verify:${clientIp(req)}`,10,60*60*1000);
 if(retry)return NextResponse.json({error:'Too many verification attempts. Please wait and try again.'},{status:429,headers:{'Retry-After':String(retry)}});
 const b=await req.json().catch(()=>({}));
 const token=String(b.token||'').trim();
 if(!token)return NextResponse.json({error:'Verification link is missing its token.'},{status:400});
 const u=await db.user.findFirst({where:{verifyTokenHash:hashToken(token)}});
 if(!u)return NextResponse.json({error:'This verification link is invalid or already used. Please log in and resend a new one from your dashboard.'},{status:400});
 if(u.emailVerifiedAt)return NextResponse.json({ok:true,message:'Your email is already verified.'});
 if(!u.verifyTokenExpires||u.verifyTokenExpires<new Date())return NextResponse.json({error:'This verification link has expired. Please log in and resend a new one from your dashboard.'},{status:400});
 await db.user.update({where:{id:u.id},data:{emailVerifiedAt:new Date(),verifyTokenHash:null,verifyTokenExpires:null}});
 return NextResponse.json({ok:true,message:'Email verified. You can now send campaigns from your workspace.'});}
