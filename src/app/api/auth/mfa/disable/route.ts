import {NextResponse} from 'next/server';import bcrypt from 'bcryptjs';import {db} from '@/lib/db';import {getSession} from '@/lib/auth';
import {sameOrigin} from '@/lib/security';
import {decryptMfaSecret,verifyTotp,consumeRecoveryCode} from '@/lib/mfa';
import {clientIp,hitLimit} from '@/lib/ratelimit';
import {audit} from '@/lib/audit';

// Disabling MFA requires BOTH the account password and a current
// authenticator (or recovery) code.
export async function POST(req:Request){
 const s=await getSession();if(!s)return NextResponse.json({error:'Unauthorized'},{status:401});
 if(!sameOrigin(req))return NextResponse.json({error:'Bad request origin.'},{status:403});
 const retry=hitLimit(`mfa-disable:${clientIp(req)}:${s.userId}`,10,15*60*1000);
 if(retry)return NextResponse.json({error:'Too many attempts. Please wait a few minutes and try again.'},{status:429,headers:{'Retry-After':String(retry)}});
 const b=await req.json().catch(()=>({}));
 const u=await (db as any).user.findUnique({where:{id:s.userId}});
 if(!u)return NextResponse.json({error:'Unauthorized'},{status:401});
 if(!u.mfaEnabled)return NextResponse.json({error:'MFA is not enabled.'},{status:400});
 const passwordOk=await bcrypt.compare(String(b.password||''),u.passwordHash).catch(()=>false);
 const secret=u.mfaSecretEncrypted?decryptMfaSecret(u.mfaSecretEncrypted):null;
 const codeOk=!!secret&&(verifyTotp(secret,String(b.code||''))||consumeRecoveryCode(u.mfaRecoveryCodesHash,String(b.code||''))!==null);
 if(!passwordOk||!codeOk){
  await audit('mfa_disable_failed',{workspaceId:s.workspaceId,userId:s.userId,email:u.email});
  return NextResponse.json({error:'Password or code is not correct. MFA is still enabled.'},{status:400});
 }
 await (db as any).user.update({where:{id:s.userId},data:{
  mfaEnabled:false,mfaSecretEncrypted:null,mfaPendingSecretEncrypted:null,mfaRecoveryCodesHash:null,
 }});
 await audit('mfa_disabled',{workspaceId:s.workspaceId,userId:s.userId,email:u.email});
 return NextResponse.json({ok:true});
}
