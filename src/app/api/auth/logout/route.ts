import {NextResponse} from 'next/server';import {clearSession,clearMfaPending} from '@/lib/auth';export async function POST(){clearSession();clearMfaPending();return NextResponse.json({ok:true});}
