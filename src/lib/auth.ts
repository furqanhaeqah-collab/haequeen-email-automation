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
export async function getSession(){const t=cookies().get('session')?.value;if(!t)return null;try{const {payload}=await jwtVerify(t,loadSecret());return payload as {userId:string,workspaceId:string};}catch{return null;}}
export function clearSession(){cookies().delete('session');}
