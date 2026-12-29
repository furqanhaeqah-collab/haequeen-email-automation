import {NextResponse} from 'next/server';import {processQueue} from '@/lib/processQueue';
import {safeEqual} from '@/lib/security';
export async function POST(req:Request){
 const secret=process.env.CRON_SECRET||'';
 // Fail closed: previously a missing CRON_SECRET left this endpoint open.
 if(secret.length<16)return NextResponse.json({error:'Cron is not configured.'},{status:503});
 const given=req.headers.get('x-cron-secret')||(req.headers.get('authorization')||'').replace(/^Bearer\s+/i,'');
 if(!given||!safeEqual(given,secret))return NextResponse.json({error:'Unauthorized'},{status:401});
 return NextResponse.json(await processQueue(50));}
export const GET=POST;
