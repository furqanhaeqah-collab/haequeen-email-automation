'use client';import {useEffect,useState} from 'react';import Link from 'next/link';import Nav from '@/components/Nav';
export default function Page(){
 const [f,setF]=useState<any>({businessName:'',fromEmail:'',replyToEmail:''});const [msg,setMsg]=useState('');
 useEffect(()=>{fetch('/api/settings').then(r=>r.json()).then(d=>d&&setF({businessName:d.businessName||'',fromEmail:d.fromEmail||'',replyToEmail:d.replyToEmail||''}));},[]);
 async function save(e:any){e.preventDefault();const r=await fetch('/api/settings',{method:'PATCH',headers:{'Content-Type':'application/json'},body:JSON.stringify(f)});
  const d=await r.json().catch(()=>({}));setMsg(d.message||d.error||'Settings saved.');}
 return <div className='flex flex-col md:flex-row min-h-screen'><Nav/><main className='flex-1 min-w-0 w-full p-4 sm:p-6 md:p-8 space-y-4'>
  <section className='hero'><span className='chip'>⚙️ Sender Settings</span><h1 className='mt-3'>The name your clients will see 👑</h1><p className='mt-2'>Save your sender name and email, then go to Upload &amp; Send and press Send.</p></section>
  <p>This name and email will appear on every email your clients receive. After saving, go back to <Link className='underline font-semibold' href='/contacts'>Upload &amp; Send</Link> and press Send.</p>
  {msg&&<p className='card max-w-xl'>{msg}</p>}
  <form onSubmit={save} className='card space-y-3 max-w-xl'>
   <label className='block'>Sender Name (shown on the email)<input className='input w-full' placeholder='HaeQueen' value={f.businessName} onChange={e=>setF({...f,businessName:e.target.value})}/></label>
   <label className='block'>Sender Email (the email your messages are sent from)<input className='input w-full' placeholder='onboarding@resend.dev' value={f.fromEmail} onChange={e=>setF({...f,fromEmail:e.target.value})}/></label>
   <label className='block'>Reply-To Email (replies come here)<input className='input w-full' placeholder='furqanhaeqah@gmail.com' value={f.replyToEmail} onChange={e=>setF({...f,replyToEmail:e.target.value})}/></label>
   <button className='btn'>Save Settings</button>
  </form>
  <p className='text-sm'>Testing: onboarding@resend.dev · Live: your own verified domain (SPF/DKIM in Resend).</p>
  <p className='text-sm'>Webhook: POST /api/webhooks/[workspace_id]/lead with JSON name/email/phone. Optional x-webhook-secret header.</p>
 </main></div>;}
