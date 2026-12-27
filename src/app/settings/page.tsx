'use client';import {useEffect,useState} from 'react';import Link from 'next/link';import Nav from '@/components/Nav';
export default function Page(){
 const [f,setF]=useState<any>({businessName:'',fromEmail:'',replyToEmail:''});const [msg,setMsg]=useState('');
 useEffect(()=>{fetch('/api/settings').then(r=>r.json()).then(d=>d&&setF({businessName:d.businessName||'',fromEmail:d.fromEmail||'',replyToEmail:d.replyToEmail||''}));},[]);
 async function save(e:any){e.preventDefault();const r=await fetch('/api/settings',{method:'PATCH',headers:{'Content-Type':'application/json'},body:JSON.stringify(f)});
  const d=await r.json().catch(()=>({}));setMsg(d.message||d.error||'Save ho gaya.');}
 return <div className='flex'><Nav/><main className='flex-1 p-8 space-y-4'>
  <section className='hero'><span className='chip'>⚙️ Sender Settings</span><h1 className='mt-3'>Jo naam client ko nazar aye 👑</h1><p className='mt-2'>Sender name aur email save karein, phir Upload &amp; Send par ja kar Send dabayein.</p></section>
  <p>Ye naam aur email har client ko email par nazar ayega. Save karke wapas <Link className='underline font-semibold' href='/contacts'>Upload &amp; Send</Link> par ja kar Send dabayein.</p>
  {msg&&<p className='card max-w-xl'>{msg}</p>}
  <form onSubmit={save} className='card space-y-3 max-w-xl'>
   <label className='block'>Sender Name (jo email par nazar aye)<input className='input w-full' placeholder='HaeQueen' value={f.businessName} onChange={e=>setF({...f,businessName:e.target.value})}/></label>
   <label className='block'>Sender Email (jis email se sab ko jayengi)<input className='input w-full' placeholder='onboarding@resend.dev' value={f.fromEmail} onChange={e=>setF({...f,fromEmail:e.target.value})}/></label>
   <label className='block'>Reply-To Email (jawab yahan aye)<input className='input w-full' placeholder='furqanhaeqah@gmail.com' value={f.replyToEmail} onChange={e=>setF({...f,replyToEmail:e.target.value})}/></label>
   <button className='btn'>Save Settings</button>
  </form>
  <p className='text-sm'>Testing: onboarding@resend.dev · Live: apna verified domain (Resend mein SPF/DKIM).</p>
  <p className='text-sm'>Webhook: POST /api/webhooks/[workspace_id]/lead with JSON name/email/phone. Optional x-webhook-secret header.</p>
 </main></div>;}
