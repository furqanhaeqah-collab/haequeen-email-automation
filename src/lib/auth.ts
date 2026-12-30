import {SignJWT,jwtVerify} from 'jose'; import {cookies} from 'next/headers';
const isProd=process.env.NODE_ENV==='production';
export class AuthConfigError extends Error{}
function loadSecret(){
 const s=process.env.JWT_SECRET||'';
 // Fail closed in production: never sign/accept sessions with a known fallback secret.
 if(isProd&&s.length<32)throw new AuthConfigError('JWT_SECRET is missing or too short. Set a long random JWT_SECRET (at least 32 characters) in Vercel > Project > Settings > Environment Variables, then redeploy.');
 return new TextEncoder().encode(s||'dev-only-secret-not-for-production');
}
export async function createSession(userId:string,workspaceId:string){const t=await new SignJWT({userId,workspaceId}).setProtectedHeader({alg:'HS256'}).setExpirationTime('7d').sign(loadSecret());cookies().set('session',t,{httpOnly:true,secure:isProd,sameSite:'lax',path:'/',maxAge:604800});}
export async function getSession(){const t=cookies().get('session')?.value;if(!t)return null;try{const {payload}=await jwtVerify(t,loadSecret());if((payload as any).mfaPending)return null;return payload as {userId:string,workspaceId:string};}catch{return null;}}
export function clearSession(){cookies().delete('session');}
// Short-lived pending state after a correct password when MFA is enabled.
// This is NOT a session: it only allows submitting the MFA code within
// 5 minutes, and getSession() rejects tokens carrying mfaPending.
export async function createMfaPending(userId:string,workspaceId:string){const t=await new SignJWT({userId,workspaceId,mfaPending:true}).setProtectedHeader({alg:'HS256'}).setExpirationTime('5m').sign(loadSecret());cookies().set('mfa_pending',t,{httpOnly:true,secure:isProd,sameSite:'lax',path:'/',maxAge:300});}
export async function getMfaPending(){const t=cookies().get('mfa_pending')?.value;if(!t)return null;try{const {payload}=await jwtVerify(t,loadSecret());if(!(payload as any).mfaPending)return null;return payload as {userId:string,workspaceId:string};}catch{return null;}}
export function clearMfaPending(){cookies().delete('mfa_pending');}
