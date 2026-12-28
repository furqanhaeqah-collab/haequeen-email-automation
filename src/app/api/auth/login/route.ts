import {NextResponse} from 'next/server';import bcrypt from 'bcryptjs';import {db} from '@/lib/db';import {createSession,AuthConfigError} from '@/lib/auth';
import {clientIp,checkLimit,recordHit,clearLimit} from '@/lib/ratelimit';
import {isEmailVerified} from '@/lib/verify';
const EMAIL_RE=/^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const WINDOW=15*60*1000,MAX_FAILS=5;
export async function POST(req:Request){
 const b=await req.json().catch(()=>({}));
 const email=String(b.email||'').trim().toLowerCase();
 if(!EMAIL_RE.test(email))return NextResponse.json({error:'Please enter a valid email address.'},{status:400});
 if(!b.password)return NextResponse.json({error:'Please enter your password.'},{status:400});
 const key=`login:${clientIp(req)}:${email}`;
 const retry=checkLimit(key,MAX_FAILS);
 if(retry)return NextResponse.json({error:`Too many failed login attempts. Please wait ${Math.ceil(retry/60)} minute(s) and try again.`},{status:429,headers:{'Retry-After':String(retry)}});
 const u=await db.user.findUnique({where:{email}});
 if(!u||!(await bcrypt.compare(String(b.password),u.passwordHash))){recordHit(key,WINDOW);return NextResponse.json({error:'Invalid email or password. Please check and try again.'},{status:401});}
 clearLimit(key);
 try{await createSession(u.id,u.workspaceId);}
 catch(e:any){if(e instanceof AuthConfigError)return NextResponse.json({error:'Server login is not configured yet (JWT_SECRET). Please contact the site owner.'},{status:500});throw e;}
 return NextResponse.json({ok:true,workspaceId:u.workspaceId,emailVerified:await isEmailVerified(u)});}
