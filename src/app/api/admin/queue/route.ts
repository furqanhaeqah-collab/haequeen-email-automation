import {NextResponse} from 'next/server';import {getSession} from '@/lib/auth';import {getAdminUser,getAdminQueue} from '@/lib/admin';

// Read-only admin queue. Only the site owner account can use this.
// Signed-out users get 401. Signed-in non-admin users get 403.
export async function GET(req:Request){
 const s=await getSession();
 if(!s)return NextResponse.json({error:'Please log in first.'},{status:401});
 const admin=await getAdminUser();
 if(!admin)return NextResponse.json({error:'This page is only for the site owner.'},{status:403});
 const status=new URL(req.url).searchParams.get('status')||'';
 const data=await getAdminQueue(status);
 return NextResponse.json({ok:true,...data});
}
