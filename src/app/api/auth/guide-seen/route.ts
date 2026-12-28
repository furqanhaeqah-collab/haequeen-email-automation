import {NextResponse} from 'next/server';import {db} from '@/lib/db';import {getSession} from '@/lib/auth';
export async function POST(){
 const s=await getSession();if(!s)return NextResponse.json({error:'Unauthorized'},{status:401});
 await db.user.update({where:{id:s.userId},data:{guideSeenAt:new Date()}}).catch(()=>{});
 return NextResponse.json({ok:true});}
