import {db} from './db'; import {render} from './templates';
import {stripHeader} from './security';
export async function enqueueSequence(workspaceId:string,contactId:string,type:'welcome'|'inquiry'|'review',startAt:Date=new Date()){
 const seq=await db.sequence.findUnique({where:{workspaceId_type:{workspaceId,type}},include:{steps:{orderBy:{stepOrder:'asc'}}}});
 if(!seq||!seq.enabled)return 0;
 // Contact must belong to the same workspace (cross-account IDOR guard).
 const [ws,contact]=await Promise.all([db.workspace.findUnique({where:{id:workspaceId}}),db.contact.findFirst({where:{id:contactId,workspaceId}})]);
 if(!ws||!contact||contact.status!=='subscribed')return 0;
 await db.scheduledEmail.createMany({data:seq.steps.map((s:any)=>({workspaceId,contactId,subject:stripHeader(render(s.subject,contact,ws.businessName||ws.name)).slice(0,300),body:render(s.body,contact,ws.businessName||ws.name).slice(0,20000),sendAt:new Date(startAt.getTime()+s.delayMinutes*60000)}))});
 return seq.steps.length;}
