import {NextResponse} from 'next/server';import {db} from '@/lib/db';import {getSession} from '@/lib/auth';
export async function GET(){const s=await getSession();if(!s)return NextResponse.json({error:'Unauthorized'},{status:401});
 const ws=await db.workspace.findUnique({where:{id:s.workspaceId},select:{businessName:true,fromEmail:true,replyToEmail:true}});
 return NextResponse.json(ws);}
export async function PATCH(req:Request){const s=await getSession();if(!s)return NextResponse.json({error:'Unauthorized'},{status:401});
 const b=await req.json();
 const businessName=String(b.businessName||'').trim(),fromEmail=String(b.fromEmail||'').trim().toLowerCase(),replyToEmail=String(b.replyToEmail||'').trim().toLowerCase();
 if(!businessName||!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(fromEmail))return NextResponse.json({error:'Sender Name aur sahi Sender Email lazmi hai.'},{status:400});
 if(replyToEmail&&!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(replyToEmail))return NextResponse.json({error:'Reply-To email sahi likhein.'},{status:400});
 const ws=await db.workspace.update({where:{id:s.workspaceId},data:{businessName,fromEmail,replyToEmail}});
 return NextResponse.json({businessName:ws.businessName,fromEmail:ws.fromEmail,replyToEmail:ws.replyToEmail,message:'Sender settings save ho gayin.'});}
