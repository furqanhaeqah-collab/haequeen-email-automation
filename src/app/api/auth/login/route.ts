import {NextResponse} from 'next/server';import bcrypt from 'bcryptjs';import {db} from '@/lib/db';import {createSession} from '@/lib/auth';
const EMAIL_RE=/^[^\s@]+@[^\s@]+\.[^\s@]+$/;
export async function POST(req:Request){
 const b=await req.json().catch(()=>({}));
 const email=String(b.email||'').trim().toLowerCase();
 if(!EMAIL_RE.test(email))return NextResponse.json({error:'Please enter a valid email address.'},{status:400});
 if(!b.password)return NextResponse.json({error:'Please enter your password.'},{status:400});
 const u=await db.user.findUnique({where:{email}});
 if(!u||!(await bcrypt.compare(String(b.password),u.passwordHash)))return NextResponse.json({error:'Invalid email or password. Please check and try again.'},{status:401});
 await createSession(u.id,u.workspaceId);
 return NextResponse.json({ok:true,workspaceId:u.workspaceId});}
