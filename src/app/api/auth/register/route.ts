import {NextResponse} from 'next/server';import bcrypt from 'bcryptjs';import {db} from '@/lib/db';import {createSession} from '@/lib/auth';import {TEMPLATES} from '@/lib/templates';
const EMAIL_RE=/^[^\s@]+@[^\s@]+\.[^\s@]+$/;
export async function POST(req:Request){
 const b=await req.json().catch(()=>({}));
 const email=String(b.email||'').trim().toLowerCase();
 const businessName=String(b.businessName||'').trim();
 if(b.agreePrivacy!==true)return NextResponse.json({error:'Please agree to the Privacy Policy to create your account.'},{status:400});
 if(!businessName)return NextResponse.json({error:'Please enter your business name.'},{status:400});
 if(!EMAIL_RE.test(email))return NextResponse.json({error:'Please enter a valid email address.'},{status:400});
 if(!b.password||String(b.password).length<6)return NextResponse.json({error:'Password must be at least 6 characters.'},{status:400});
 const existing=await db.user.findUnique({where:{email}});
 if(existing)return NextResponse.json({error:'An account with this email already exists. Please log in instead.'},{status:409});
 try{
  const {user,ws}=await db.$transaction(async(tx:any)=>{
   const ws=await tx.workspace.create({data:{name:businessName,businessName,fromEmail:String(b.fromEmail||email).trim().toLowerCase(),replyToEmail:email}});
   const user=await tx.user.create({data:{workspaceId:ws.id,email,name:String(b.name||'').trim(),passwordHash:await bcrypt.hash(String(b.password),10)}});
   for(const t of TEMPLATES)await tx.sequence.create({data:{workspaceId:ws.id,type:t.type,name:t.name,steps:{create:t.steps.map((s,i)=>({stepOrder:i+1,...s}))}}});
   return {user,ws};
  });
  await createSession(user.id,ws.id);
  return NextResponse.json({ok:true,workspaceId:ws.id});
 }catch(e:any){
  if(e?.code==='P2002')return NextResponse.json({error:'An account with this email already exists. Please log in instead.'},{status:409});
  return NextResponse.json({error:'Registration failed. Please try again.'},{status:500});
 }}
