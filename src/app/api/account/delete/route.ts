import {NextResponse} from 'next/server';import bcrypt from 'bcryptjs';import {db} from '@/lib/db';import {getSession,clearSession} from '@/lib/auth';
import {sameOrigin} from '@/lib/security';
import {audit} from '@/lib/audit';
// Delete the whole workspace (contacts, sequences, queued/sent emails, user)
// after password confirmation. Cascades are defined in the Prisma schema.
export async function POST(req:Request){const s=await getSession();if(!s)return NextResponse.json({error:'Unauthorized'},{status:401});
 if(!sameOrigin(req))return NextResponse.json({error:'Bad request origin.'},{status:403});
 const b=await req.json().catch(()=>({}));
 if(b.confirm!=='DELETE')return NextResponse.json({error:'Please type DELETE to confirm account deletion.'},{status:400});
 const user=await db.user.findUnique({where:{id:s.userId}});
 if(!user||!(await bcrypt.compare(String(b.password||''),user.passwordHash)))
  return NextResponse.json({error:'Password is incorrect. Account was not deleted.'},{status:401});
 await audit('account_deleted',{workspaceId:s.workspaceId,userId:s.userId,email:user.email});
 await db.workspace.delete({where:{id:s.workspaceId}});
 clearSession();
 return NextResponse.json({ok:true,message:'Your account and workspace data have been deleted.'});}
