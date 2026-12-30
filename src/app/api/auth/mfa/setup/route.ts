import {NextResponse} from 'next/server';import {db} from '@/lib/db';import {getSession} from '@/lib/auth';
import {sameOrigin} from '@/lib/security';
import {generateMfaSecret,encryptMfaSecret,otpauthUri} from '@/lib/mfa';

// Starts MFA setup: generates a secret server-side and stores it encrypted as
// PENDING only. MFA becomes active only after /enable confirms a valid code.
// The secret is returned once to the signed-in user over their own session;
// the QR code is generated locally on the server (never sent to a third
// party QR service, which would leak the secret).
export async function POST(req:Request){
 const s=await getSession();if(!s)return NextResponse.json({error:'Unauthorized'},{status:401});
 if(!sameOrigin(req))return NextResponse.json({error:'Bad request origin.'},{status:403});
 const u=await (db as any).user.findUnique({where:{id:s.userId},select:{email:true,mfaEnabled:true}});
 if(!u)return NextResponse.json({error:'Unauthorized'},{status:401});
 if(u.mfaEnabled)return NextResponse.json({error:'MFA is already enabled. Disable it first if you want to set it up again.'},{status:400});
 const secret=generateMfaSecret();
 let encrypted:string;
 try{encrypted=encryptMfaSecret(secret);}
 catch{return NextResponse.json({error:'MFA is not configured on the server yet. Please contact the site owner.'},{status:500});}
 await (db as any).user.update({where:{id:s.userId},data:{mfaPendingSecretEncrypted:encrypted}});
 const uri=otpauthUri(u.email,secret);
 let qrDataUrl:string|null=null;
 try{
  const QRCode=(await import('qrcode')).default;
  qrDataUrl=await QRCode.toDataURL(uri,{width:220,margin:1});
 }catch{qrDataUrl=null;} // manual secret entry still works without QR
 return NextResponse.json({secret,otpauthUri:uri,qrDataUrl});
}
