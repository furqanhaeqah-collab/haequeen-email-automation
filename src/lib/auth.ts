import {SignJWT,jwtVerify} from 'jose'; import {cookies} from 'next/headers';
const secret=new TextEncoder().encode(process.env.JWT_SECRET||'dev-secret-change-me');
export async function createSession(userId:string,workspaceId:string){const t=await new SignJWT({userId,workspaceId}).setProtectedHeader({alg:'HS256'}).setExpirationTime('7d').sign(secret);cookies().set('session',t,{httpOnly:true,sameSite:'lax',path:'/',maxAge:604800});}
export async function getSession(){const t=cookies().get('session')?.value;if(!t)return null;try{const {payload}=await jwtVerify(t,secret);return payload as {userId:string,workspaceId:string};}catch{return null;}}
export function clearSession(){cookies().delete('session');}
