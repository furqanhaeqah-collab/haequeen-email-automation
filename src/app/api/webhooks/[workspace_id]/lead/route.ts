import {NextResponse} from 'next/server';import {db} from '@/lib/db';import {enqueueSequence} from '@/lib/enqueue';import {isEmailVerified} from '@/lib/verify';
export async function POST(req:Request,{params}:{params:{workspace_id:string}}){
 const ws=await db.workspace.findUnique({where:{id:params.workspace_id}});if(!ws)return NextResponse.json({error:'Workspace not found'},{status:404});
 const secret=req.headers.get('x-webhook-secret');if(secret&&secret!==ws.webhookSecret)return NextResponse.json({error:'Bad secret'},{status:401});
 const b=await req.json().catch(()=>({}));const email=(b.email||b.Email||'').toLowerCase();if(!email)return NextResponse.json({error:'email required'},{status:400});
 const c=await db.contact.upsert({where:{workspaceId_email:{workspaceId:ws.id,email}},update:{name:b.name||b.Name||'',phone:b.phone||'',status:'subscribed'},create:{workspaceId:ws.id,email,name:b.name||b.Name||'',phone:b.phone||'',tags:b.tags||'webhook'}});
 const owner=await db.user.findFirst({where:{workspaceId:ws.id}});
 const queued=owner&&(await isEmailVerified(owner))?await enqueueSequence(ws.id,c.id,b.sequence==='inquiry'?'inquiry':'welcome'):0;
 return NextResponse.json({ok:true,contactId:c.id,queued});}
