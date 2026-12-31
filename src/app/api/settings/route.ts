import {NextResponse} from 'next/server';import {db} from '@/lib/db';import {getSession} from '@/lib/auth';
import {cleanEmail,cleanText,isValidEmail,sameOrigin,senderAllowed,senderErrorMessage,emailProvider,gmailUser,maskEmail} from '@/lib/security';
import {audit} from '@/lib/audit';
export async function GET(){const s=await getSession();if(!s)return NextResponse.json({error:'Unauthorized'},{status:401});
 const ws=await db.workspace.findUnique({where:{id:s.workspaceId},select:{businessName:true,fromEmail:true,replyToEmail:true,gmailEmail:true,gmailAppPasswordEncrypted:true,gmailConnectedAt:true}});
 // Provider name only (never credentials) so the UI can show the right help.
 // gmailConfigured is a boolean; the Gmail address itself is not exposed to
 // other workspaces.
 const gmailConnected=!!(ws?.gmailEmail&&ws?.gmailAppPasswordEncrypted);
 const me=await db.user.findUnique({where:{id:s.userId},select:{guideSeenAt:true}});
 return NextResponse.json({workspaceId:s.workspaceId,guideSeen:!!me?.guideSeenAt,businessName:ws?.businessName||'',fromEmail:ws?.fromEmail||'',replyToEmail:ws?.replyToEmail||'',
  provider:emailProvider(),gmailConfigured:!!(gmailUser()&&process.env.GMAIL_APP_PASSWORD),
  gmailConnected,gmailMasked:gmailConnected?maskEmail(ws?.gmailEmail||''):'',gmailConnectedAt:ws?.gmailConnectedAt||null});}
export async function PATCH(req:Request){const s=await getSession();if(!s)return NextResponse.json({error:'Unauthorized'},{status:401});
 if(!sameOrigin(req))return NextResponse.json({error:'Bad request origin.'},{status:403});
 const b=await req.json().catch(()=>({}));
 const businessName=cleanText(b.businessName||'',100);
 const fromEmail=cleanEmail(b.fromEmail||'');
 const replyToEmail=cleanEmail(b.replyToEmail||'');
 if(!businessName||!isValidEmail(fromEmail))return NextResponse.json({error:'Sender Name and a valid Sender Email are required.'},{status:400});
 if(replyToEmail&&!isValidEmail(replyToEmail))return NextResponse.json({error:'Please enter a valid Reply-To email.'},{status:400});
 // Anti-impersonation: Gmail mode = the exact Gmail account configured on
 // the server; Resend mode = account email / testing sender / verified domain.
 const user=await db.user.findUnique({where:{id:s.userId},select:{email:true}});
 const wsGmail=await (db as any).workspace.findUnique({where:{id:s.workspaceId},select:{gmailEmail:true,gmailAppPasswordEncrypted:true}});
 const connectedGmail=(wsGmail?.gmailEmail&&wsGmail?.gmailAppPasswordEncrypted)?wsGmail.gmailEmail:null;
 if(!user||!senderAllowed(fromEmail,user.email,connectedGmail))
  return NextResponse.json({error:senderErrorMessage()},{status:400});
 const ws=await db.workspace.update({where:{id:s.workspaceId},data:{businessName,fromEmail,replyToEmail}});
 await audit('settings_updated',{workspaceId:s.workspaceId,userId:s.userId,email:user.email});
 return NextResponse.json({businessName:ws.businessName,fromEmail:ws.fromEmail,replyToEmail:ws.replyToEmail,message:'Sender settings saved.'});}
