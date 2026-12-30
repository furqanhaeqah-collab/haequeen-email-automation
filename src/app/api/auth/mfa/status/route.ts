import {NextResponse} from 'next/server';import {db} from '@/lib/db';import {getSession} from '@/lib/auth';
export async function GET(){
 const s=await getSession();if(!s)return NextResponse.json({error:'Unauthorized'},{status:401});
 const u=await (db as any).user.findUnique({where:{id:s.userId},select:{mfaEnabled:true}});
 return NextResponse.json({enabled:!!u?.mfaEnabled});
}
