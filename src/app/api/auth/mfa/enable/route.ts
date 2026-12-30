import {NextResponse} from 'next/server';import {db} from '@/lib/db';import {getSession} from '@/lib/auth';
import {sameOrigin} from '@/lib/security';
import {decryptMfaSecret,verifyTotp,generateRecoveryCodes} from '@/lib/mfa';
import {clientIp,hitLimit} from '@/lib/ratelimit';
import {audit} from '@/lib/audit';

// Confirms setup with a code from the authenticator app, then activates MFA
// and returns one-time recovery codes (shown once, stored hashed).
export async function POST(req:Request){
 const s=await getSession();if(!s)return NextResponse.json({error:'Unauthorized'},{status:401});
 if(!sameOrigin(req))return NextResponse.json({error:'Bad request origin.'},{status:403});
 const retry=hitLimit(`mfa-enable:${clientIp(req)}:${s.userId}`,10,15*60*1000);
 if(retry)return NextResponse.json({error:'Too many attempts. Please wait a few minutes and try again.'},{status:429,headers:{'Retry-After':String(retry)}});
 const b=await req.json().catch(()=>({}));
 const u=await (db as any).user.findUnique({where:{id:s.userId}});
 if(!u)return NextResponse.json({error:'Unauthorized'},{status:401});
 if(u.mfaEnabled)return NextResponse.json({error:'MFA is already enabled.'},{status:400});
 if(!u.mfaPendingSecretEncrypted)return NextResponse.json({error:'Please start MFA setup first.'},{status:400});
 const secret=decryptMfaSecret(u.mfaPendingSecretEncrypted);
 if(!secret)return NextResponse.json({error:'MFA setup expired. Please start again.'},{status:400});
 if(!verifyTotp(secret,String(b.code||''))){
  await audit('mfa_enable_failed',{workspaceId:s.workspaceId,userId:s.userId,email:u.email});
  return NextResponse.json({error:'That code is not correct. Check your authenticator app and try again.'},{status:400});
 }
 const {plain,hashes}=generateRecoveryCodes(8);
 await (db as any).user.update({where:{id:s.userId},data:{
  mfaEnabled:true,
  mfaSecretEncrypted:u.mfaPendingSecretEncrypted,
  mfaPendingSecretEncrypted:null,
  mfaRecoveryCodesHash:JSON.stringify(hashes),
 }});
 await audit('mfa_enabled',{workspaceId:s.workspaceId,userId:s.userId,email:u.email});
 return NextResponse.json({ok:true,recoveryCodes:plain});
}
