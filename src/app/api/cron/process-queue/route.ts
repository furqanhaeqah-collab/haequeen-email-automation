import {NextResponse} from 'next/server';import {processQueue} from '@/lib/processQueue';
export async function POST(req:Request){
 const secret=process.env.CRON_SECRET;
 if(secret&&req.headers.get('x-cron-secret')!==secret&&req.headers.get('authorization')!==`Bearer ${secret}`)
  return NextResponse.json({error:'Unauthorized'},{status:401});
 return NextResponse.json(await processQueue(50));}
export const GET=POST;
