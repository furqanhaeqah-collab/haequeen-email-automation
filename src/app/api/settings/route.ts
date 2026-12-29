import {NextResponse} from 'next/server';import {db} from '@/lib/db';import {getSession} from '@/lib/auth';
import {cleanEmail,cleanText,isValidEmail,sameOrigin,senderAllowed} from '@/lib/security';
import {audit} from '@/lib/audit';
export async function GET(){const s=await getSession();if(!s)return NextResponse.json({error:'Unauthorized'},{status:401});
 const ws=await db.workspace.findUnique({where:{id:s.workspaceId},select:{businessName:true,fromEmail:true,replyToEmail:true}});
 return NextResponse.json(ws);}
export async function PATCH(req:Request){const s=await getSession();if(!s)return NextResponse.json({error:'Unauthorized'},{status:401});
 if(!sameOrigin(req))return NextResponse.json({error:'Bad request origin.'},{status:403});
 const b=await req.json().catch(()=>({}));
 const businessName=cleanText(b.businessName||'',100);
 const fromEmail=cleanEmail(b.fromEmail||'');
 const replyToEmail=cleanEmail(b.replyToEmail||'');
 if(!businessName||!isValidEmail(fromEmail))return NextResponse.json({error:'Sender Name and a valid Sender Email are required.'},{status:400});
 if(replyToEmail&&!isValidEmail(replyToEmail))return NextResponse.json({error:'Please enter a valid Reply-To email.'},{status:400});
 // Anti-impersonation: sender must be the account email, the Resend testing
 // sender, or a domain the site owner verified (ALLOWED_SENDER_DOMAINS).
 const user=await db.user.findUnique({where:{id:s.userId},select:{email:true}});
 if(!user||!senderAllowed(fromEmail,user.email))
  return NextResponse.json({error:'Sender Email must be your account email, or an address on a domain verified with the email provider. Please contact the site owner to verify your domain.'},{status:400});
 const ws=await db.workspace.update({where:{id:s.workspaceId},data:{businessName,fromEmail,replyToEmail}});
 await audit('settings_updated',{workspaceId:s.workspaceId,userId:s.userId,email:user.email});
 return NextResponse.json({businessName:ws.businessName,fromEmail:ws.fromEmail,replyToEmail:ws.replyToEmail,message:'Sender settings saved.'});}
