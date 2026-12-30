import {NextResponse} from 'next/server';import {db} from '@/lib/db';
import {getMfaPending,clearMfaPending,createSession,AuthConfigError} from '@/lib/auth';
import {sameOrigin} from '@/lib/security';
import {decryptMfaSecret,verifyTotp,consumeRecoveryCode} from '@/lib/mfa';
import {clientIp,checkLimit,recordHit,clearLimit} from '@/lib/ratelimit';
import {isEmailVerified} from '@/lib/verify';
import {audit} from '@/lib/audit';

// Second login step: only reachable with the short-lived mfa_pending cookie
// issued after a correct password. Full session is created only here.
export async function POST(req:Request){
 if(!sameOrigin(req))return NextResponse.json({error:'Bad request origin.'},{status:403});
 const pending=await getMfaPending();
 if(!pending)return NextResponse.json({error:'Your login session expired. Please log in again.'},{status:401});
 const key=`mfa-verify:${clientIp(req)}:${pending.userId}`;
 const retry=checkLimit(key,5);
 if(retry)return NextResponse.json({error:`Too many incorrect codes. Please wait ${Math.ceil(retry/60)} minute(s) and log in again.`},{status:429,headers:{'Retry-After':String(retry)}});
 const b=await req.json().catch(()=>({}));
 const code=String(b.code||'');
 const u=await (db as any).user.findUnique({where:{id:pending.userId}});
 if(!u||!u.mfaEnabled||u.workspaceId!==pending.workspaceId){
  clearMfaPending();
  return NextResponse.json({error:'Please log in again.'},{status:401});
 }
 const secret=u.mfaSecretEncrypted?decryptMfaSecret(u.mfaSecretEncrypted):null;
 let ok=!!secret&&verifyTotp(secret,code);
 let usedRecovery=false;
 if(!ok){
  const remaining=consumeRecoveryCode(u.mfaRecoveryCodesHash,code);
  if(remaining!==null){
   ok=true;usedRecovery=true;
   await (db as any).user.update({where:{id:u.id},data:{mfaRecoveryCodesHash:JSON.stringify(remaining)}});
  }
 }
 if(!ok){
  recordHit(key,15*60*1000);
  await audit('mfa_login_failed',{workspaceId:u.workspaceId,userId:u.id,email:u.email});
  return NextResponse.json({error:'That code is not correct. Please try again.'},{status:400});
 }
 clearLimit(key);
 try{await createSession(u.id,u.workspaceId);}
 catch(e:any){if(e instanceof AuthConfigError)return NextResponse.json({error:'Server login is not configured yet. Please contact the site owner.'},{status:500});throw e;}
 clearMfaPending();
 await audit('login_success',{workspaceId:u.workspaceId,userId:u.id,email:u.email,detail:usedRecovery?'mfa recovery code':'mfa'});
 return NextResponse.json({ok:true,workspaceId:u.workspaceId,emailVerified:await isEmailVerified(u)});
}
