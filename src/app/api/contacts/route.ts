import {NextResponse} from 'next/server';import {db} from '@/lib/db';import {getSession} from '@/lib/auth';
export async function GET(){const s=await getSession();if(!s)return NextResponse.json({error:'Unauthorized'},{status:401});return NextResponse.json(await db.contact.findMany({where:{workspaceId:s.workspaceId},orderBy:{createdAt:'desc'}}));}
export async function POST(req:Request){const s=await getSession();if(!s)return NextResponse.json({error:'Unauthorized'},{status:401});const b=await req.json();
 const c=await db.contact.upsert({where:{workspaceId_email:{workspaceId:s.workspaceId,email:b.email.toLowerCase()}},update:{name:b.name||'',phone:b.phone||'',tags:b.tags||'',emailType:b.emailType||'welcome',campaignQueuedAt:null},create:{workspaceId:s.workspaceId,email:b.email.toLowerCase(),name:b.name||'',phone:b.phone||'',tags:b.tags||'',emailType:b.emailType||'welcome',campaignQueuedAt:null}});
return NextResponse.json(c);}
