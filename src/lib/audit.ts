import {db} from './db';
import {maskEmail} from './security';
// Security audit log. Never pass passwords, tokens, API keys or full email bodies.
export async function audit(event:string,opts:{workspaceId?:string|null,userId?:string|null,email?:string,detail?:string}={}){
 try{
  await (db as any).auditLog.create({data:{
   event:String(event).slice(0,80),
   workspaceId:opts.workspaceId||null,
   userId:opts.userId||null,
   emailMasked:opts.email?maskEmail(opts.email):'',
   detail:String(opts.detail||'').replace(/[\r\n]/g,' ').slice(0,300),
  }});
 }catch{/* audit failure must never break the user flow */}
}
