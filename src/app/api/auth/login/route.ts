import {NextResponse} from 'next/server';import bcrypt from 'bcryptjs';import {db} from '@/lib/db';import {createSession,createMfaPending,AuthConfigError} from '@/lib/auth';
import {clientIp,checkLimit,recordHit,clearLimit} from '@/lib/ratelimit';
import {isEmailVerified} from '@/lib/verify';
import {cleanEmail,isValidEmail,sameOrigin} from '@/lib/security';
import {audit} from '@/lib/audit';
const WINDOW=15*60*1000,MAX_FAILS=5;
export async function POST(req:Request){
 if(!sameOrigin(req))return NextResponse.json({error:'Bad request origin.'},{status:403});
 const b=await req.json().catch(()=>({}));
 const email=cleanEmail(b.email||'');
 if(!isValidEmail(email))return NextResponse.json({error:'Please enter a valid email address.'},{status:400});
 if(!b.password||String(b.password).length>128)return NextResponse.json({error:'Please enter your password.'},{status:400});
 const key=`login:${clientIp(req)}:${email}`;
 const retry=checkLimit(key,MAX_FAILS);
 if(retry)return NextResponse.json({error:`Too many failed login attempts. Please wait ${Math.ceil(retry/60)} minute(s) and try again.`},{status:429,headers:{'Retry-After':String(retry)}});
 const u=await (db as any).user.findUnique({where:{email}});
 // Compare against a dummy hash when the user does not exist, so response
 // timing does not reveal whether an account exists.
 const hash=u?u.passwordHash:'$2a$10$invalidinvalidinvalidinvalidinvalidinvalidinvalidinv';
 const ok=await bcrypt.compare(String(b.password),hash).catch(()=>false);
 if(!u||!ok){recordHit(key,WINDOW);await audit('login_failed',{email,workspaceId:u?.workspaceId,userId:u?.id});return NextResponse.json({error:'Invalid email or password. Please check and try again.'},{status:401});}
 clearLimit(key);
 // Optional MFA: correct password alone does not create a session.
 // Issue only a 5-minute pending cookie; /api/auth/mfa/verify completes login.
 if(u.mfaEnabled){
  try{await createMfaPending(u.id,u.workspaceId);}
  catch(e:any){if(e instanceof AuthConfigError)return NextResponse.json({error:'Server login is not configured yet. Please contact the site owner.'},{status:500});throw e;}
  await audit('login_mfa_required',{email,workspaceId:u.workspaceId,userId:u.id});
  return NextResponse.json({ok:false,mfaRequired:true});
 }
 try{await createSession(u.id,u.workspaceId);}
 catch(e:any){if(e instanceof AuthConfigError)return NextResponse.json({error:'Server login is not configured yet. Please contact the site owner.'},{status:500});throw e;}
 await audit('login_success',{email,workspaceId:u.workspaceId,userId:u.id});
 return NextResponse.json({ok:true,workspaceId:u.workspaceId,emailVerified:await isEmailVerified(u)});}
