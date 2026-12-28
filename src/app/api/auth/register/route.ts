import {NextResponse} from 'next/server';import bcrypt from 'bcryptjs';import {db} from '@/lib/db';import {createSession,AuthConfigError} from '@/lib/auth';import {TEMPLATES} from '@/lib/templates';
import {clientIp,hitLimit} from '@/lib/ratelimit';
import {makeVerifyToken,sendVerificationEmail} from '@/lib/verify';
const EMAIL_RE=/^[^\s@]+@[^\s@]+\.[^\s@]+$/;
export async function POST(req:Request){
 const retry=hitLimit(`register:${clientIp(req)}`,5,60*60*1000);
 if(retry)return NextResponse.json({error:'Too many accounts created from this connection. Please wait an hour and try again.'},{status:429,headers:{'Retry-After':String(retry)}});
 const b=await req.json().catch(()=>({}));
 const email=String(b.email||'').trim().toLowerCase();
 const businessName=String(b.businessName||'').trim();
 if(b.agreePrivacy!==true)return NextResponse.json({error:'Please agree to the Privacy Policy to create your account.'},{status:400});
 if(!businessName)return NextResponse.json({error:'Please enter your business name.'},{status:400});
 if(!EMAIL_RE.test(email))return NextResponse.json({error:'Please enter a valid email address.'},{status:400});
 if(!b.password||String(b.password).length<6)return NextResponse.json({error:'Password must be at least 6 characters.'},{status:400});
 const existing=await db.user.findUnique({where:{email}});
 if(existing)return NextResponse.json({error:'An account with this email already exists. Please log in instead.'},{status:409});
 const vt=makeVerifyToken();
 try{
  const {user,ws}=await db.$transaction(async(tx:any)=>{
   const ws=await tx.workspace.create({data:{name:businessName,businessName,fromEmail:String(b.fromEmail||email).trim().toLowerCase(),replyToEmail:email}});
   const user=await tx.user.create({data:{workspaceId:ws.id,email,name:String(b.name||'').trim(),passwordHash:await bcrypt.hash(String(b.password),10),verifyTokenHash:vt.hash,verifyTokenExpires:vt.expires}});
   for(const t of TEMPLATES)await tx.sequence.create({data:{workspaceId:ws.id,type:t.type,name:t.name,steps:{create:t.steps.map((s,i)=>({stepOrder:i+1,...s}))}}});
   return {user,ws};
  });
  let verificationEmailSent=true;
  try{await sendVerificationEmail(email,vt.token);}catch{verificationEmailSent=false;}
  try{await createSession(user.id,ws.id);}
  catch(e:any){if(e instanceof AuthConfigError)return NextResponse.json({error:'Account created, but server login is not configured yet (JWT_SECRET). Please contact the site owner.',workspaceId:ws.id,emailVerified:false,verificationEmailSent},{status:500});throw e;}
  return NextResponse.json({ok:true,workspaceId:ws.id,emailVerified:false,verificationEmailSent,
   message:verificationEmailSent?'Account created. We sent a verification email — please verify to unlock sending campaigns.':'Account created, but the verification email could not be sent yet. You can resend it from your dashboard.'});
 }catch(e:any){
  if(e?.code==='P2002')return NextResponse.json({error:'An account with this email already exists. Please log in instead.'},{status:409});
  return NextResponse.json({error:'Registration failed. Please try again.'},{status:500});
 }}
