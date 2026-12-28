'use client';import {useEffect,useState} from 'react';import Link from 'next/link';import {Crown,MailCheck,MailX} from 'lucide-react';
export default function Page(){const [state,setState]=useState<'loading'|'ok'|'err'>('loading');const [msg,setMsg]=useState('');
 useEffect(()=>{const token=new URLSearchParams(location.search).get('token')||'';
  fetch('/api/auth/verify-email',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({token})})
   .then(async r=>{const d=await r.json().catch(()=>({}));if(r.ok){setState('ok');setMsg(d.message||'Email verified.');}else{setState('err');setMsg(d.error||'Verification failed.');}})
   .catch(()=>{setState('err');setMsg('Verification failed. Please try again.');});},[]);
 return <main className='max-w-lg mx-auto p-6 md:p-10'>
  <section className='hero text-center'><span className='chip'><Crown size={14}/> HaeQueen Email</span>
   <h1 className='mt-3'>Email verification</h1></section>
  <div className='card space-y-3 mt-6 text-center' style={{fontFamily:'Arial'}}>
   {state==='loading'&&<p>Verifying your email…</p>}
   {state==='ok'&&<><MailCheck size={36} style={{margin:'0 auto'}}/><p>{msg}</p></>}
   {state==='err'&&<><MailX size={36} style={{margin:'0 auto'}}/><p>{msg}</p></>}
   <p><Link className='underline font-semibold' href='/dashboard'>Go to dashboard</Link> · <Link className='underline' href='/login'>Log in</Link></p>
  </div>
 </main>;}
