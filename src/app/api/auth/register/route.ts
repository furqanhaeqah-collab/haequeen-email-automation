import {NextResponse} from 'next/server';import bcrypt from 'bcryptjs';import {db} from '@/lib/db';import {createSession} from '@/lib/auth';import {TEMPLATES} from '@/lib/templates';
export async function POST(req:Request){const b=await req.json();if(!b.email||!b.password||!b.businessName)return NextResponse.json({error:'Missing fields'},{status:400});
 const ws=await db.workspace.create({data:{name:b.businessName,businessName:b.businessName,fromEmail:b.fromEmail||b.email,replyToEmail:b.email}});
 const user=await db.user.create({data:{workspaceId:ws.id,email:b.email.toLowerCase(),name:b.name||'',passwordHash:await bcrypt.hash(b.password,10)}});
 for(const t of TEMPLATES)await db.sequence.create({data:{workspaceId:ws.id,type:t.type,name:t.name,steps:{create:t.steps.map((s,i)=>({stepOrder:i+1,...s}))}}});
 await createSession(user.id,ws.id);return NextResponse.json({ok:true,workspaceId:ws.id});}
