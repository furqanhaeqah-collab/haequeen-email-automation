import {NextResponse} from 'next/server';import {db} from '@/lib/db';import {getSession} from '@/lib/auth';
export async function POST(req:Request){const s=await getSession();if(!s)return NextResponse.json({error:'Unauthorized'},{status:401});
 const text=await req.text();const lines=text.trim().split(/\r?\n/);const head=lines[0].toLowerCase().split(',').map(x=>x.trim());let imported=0;
 for(const line of lines.slice(1)){const v=line.split(',').map(x=>x.trim());const row:any={};head.forEach((h,i)=>row[h]=v[i]);if(!row.email)continue;
 await db.contact.upsert({where:{workspaceId_email:{workspaceId:s.workspaceId,email:row.email.toLowerCase()}},update:{name:row.name||'',phone:row.phone||'',tags:row.tags||''},create:{workspaceId:s.workspaceId,email:row.email.toLowerCase(),name:row.name||'',phone:row.phone||'',tags:row.tags||''}});imported++;}
 return NextResponse.json({imported});}
