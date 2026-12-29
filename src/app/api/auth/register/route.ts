import {NextResponse} from 'next/server';import bcrypt from 'bcryptjs';import {db} from '@/lib/db';import {createSession,AuthConfigError} from '@/lib/auth';import {TEMPLATES} from '@/lib/templates';
import {clientIp,hitLimit} from '@/lib/ratelimit';
import {makeVerifyToken,sendVerificationEmail} from '@/lib/verify';
import {cleanEmail,cleanText,isValidEmail,sameOrigin,strongPassword,senderAllowed} from '@/lib/security';
import {audit} from '@/lib/audit';
export async function POST(req:Request){
 if(!sameOrigin(req))return NextResponse.json({error:'Bad request origin.'},{status:403});
 const retry=hitLimit(`register:${clientIp(req)}`,5,60*60*1000);
 if(retry)return NextResponse.json({error:'Too many accounts created from this connection. Please wait an hour and try again.'},{status:429,headers:{'Retry-After':String(retry)}});
 const b=await req.json().catch(()=>({}));
 const email=cleanEmail(b.email||'');
 const businessName=cleanText(b.businessName||'',100);
 if(b.agreePrivacy!==true)return NextResponse.json({error:'Please agree to the Privacy Policy to create your account.'},{status:400});
 if(!businessName)return NextResponse.json({error:'Please enter your business name.'},{status:400});
 if(!isValidEmail(email))return NextResponse.json({error:'Please enter a valid email address.'},{status:400});
 const weak=strongPassword(String(b.password||''));
 if(weak)return NextResponse.json({error:weak},{status:400});
 const fromEmail=cleanEmail(b.fromEmail||email);
 if(!senderAllowed(fromEmail,email))return NextResponse.json({error:'Sender Email must be your account email until your domain is verified with the email provider.'},{status:400});
 const existing=await db.user.findUnique({where:{email}});
 if(existing)return NextResponse.json({error:'An account with this email already exists. Please log in instead.'},{status:409});
 const vt=makeVerifyToken();
 try{
  const {user,ws}=await db.$transaction(async(tx:any)=>{
   const ws=await tx.workspace.create({data:{name:businessName,businessName,fromEmail,replyToEmail:email}});
   const user=await tx.user.create({data:{workspaceId:ws.id,email,name:cleanText(b.name||'',100),passwordHash:await bcrypt.hash(String(b.password),12),verifyTokenHash:vt.hash,verifyTokenExpires:vt.expires}});
   for(const t of TEMPLATES)await tx.sequence.create({data:{workspaceId:ws.id,type:t.type,name:t.name,steps:{create:t.steps.map((s,i)=>({stepOrder:i+1,...s}))}}});
   return {user,ws};
  });
  let verificationEmailSent=true;
  try{await sendVerificationEmail(email,vt.token);}catch{verificationEmailSent=false;}
  await audit('account_registered',{email,workspaceId:ws.id,userId:user.id});
  try{await createSession(user.id,ws.id);}
  catch(e:any){if(e instanceof AuthConfigError)return NextResponse.json({error:'Account created, but server login is not configured yet. Please contact the site owner.',workspaceId:ws.id,emailVerified:false,verificationEmailSent},{status:500});throw e;}
  return NextResponse.json({ok:true,workspaceId:ws.id,emailVerified:false,verificationEmailSent,
   message:verificationEmailSent?'Account created. We sent a verification email — please verify to unlock sending campaigns.':'Account created, but the verification email could not be sent yet. You can resend it from your dashboard.'});
 }catch(e:any){
  if(e?.code==='P2002')return NextResponse.json({error:'An account with this email already exists. Please log in instead.'},{status:409});
  return NextResponse.json({error:'Registration failed. Please try again.'},{status:500});
 }}
