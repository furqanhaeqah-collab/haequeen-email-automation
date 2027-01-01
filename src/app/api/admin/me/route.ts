import {NextResponse} from 'next/server';import {isAdminUser} from '@/lib/admin';

// Tells the menu whether to show the Admin Queue link. This only controls
// what is shown. The queue page and queue API check again on the server.
export async function GET(){
 return NextResponse.json({isAdmin:await isAdminUser()});
}
