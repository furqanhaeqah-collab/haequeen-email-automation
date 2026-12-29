import {NextResponse} from 'next/server';import {db} from '@/lib/db';import {getSession} from '@/lib/auth';
import {audit} from '@/lib/audit';
// Export only the signed-in workspace's own data. No password hashes, tokens
// or webhook secret are ever included.
export async function GET(){const s=await getSession();if(!s)return NextResponse.json({error:'Unauthorized'},{status:401});
 const [ws,user,contacts,sequences,scheduled]=await Promise.all([
  db.workspace.findUnique({where:{id:s.workspaceId},select:{id:true,name:true,businessName:true,fromEmail:true,replyToEmail:true,createdAt:true}}),
  db.user.findUnique({where:{id:s.userId},select:{id:true,email:true,name:true,emailVerifiedAt:true,createdAt:true}}),
  db.contact.findMany({where:{workspaceId:s.workspaceId},select:{id:true,name:true,email:true,phone:true,status:true,tags:true,emailType:true,createdAt:true}}),
  db.sequence.findMany({where:{workspaceId:s.workspaceId},include:{steps:true}}),
  db.scheduledEmail.findMany({where:{workspaceId:s.workspaceId},select:{id:true,contactId:true,subject:true,status:true,sendAt:true,sentAt:true,openedAt:true,clickedAt:true,createdAt:true}}),
 ]);
 await audit('data_exported',{workspaceId:s.workspaceId,userId:s.userId,email:user?.email});
 return new NextResponse(JSON.stringify({exportedAt:new Date().toISOString(),workspace:ws,account:user,contacts,sequences,emails:scheduled},null,2),{
  headers:{'Content-Type':'application/json','Content-Disposition':'attachment; filename="haequeen-email-data-export.json"','Cache-Control':'no-store'}});}
