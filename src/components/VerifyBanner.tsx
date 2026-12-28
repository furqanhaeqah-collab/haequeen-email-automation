'use client';import {useState} from 'react';import {MailWarning} from 'lucide-react';
export default function VerifyBanner({email}:{email:string}){const [msg,setMsg]=useState('');const [busy,setBusy]=useState(false);
 async function resend(){setBusy(true);setMsg('');
  const r=await fetch('/api/auth/resend-verification',{method:'POST'});
  const d=await r.json().catch(()=>({}));
  setMsg(r.ok?(d.message||'Verification email sent.'):(d.error||'Could not resend. Please try again.'));setBusy(false);}
 return <div className='card' style={{background:'#fff7e0',fontFamily:'Arial'}}>
  <p className='flex items-center gap-2 font-bold'><MailWarning size={18}/> Verify your email to unlock sending</p>
  <p className='text-sm mt-1'>We sent a verification link to {email}. Campaign sending stays locked until you verify. You can still upload contacts and set up sequences.</p>
  <button className='btn btn-gold mt-3' disabled={busy} onClick={resend}>{busy?'Sending…':'Resend verification email'}</button>
  {msg&&<p className='text-sm mt-2'>{msg}</p>}
 </div>;}
