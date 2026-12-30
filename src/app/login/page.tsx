'use client';import {useState} from 'react';import Link from 'next/link';import {Crown,Mail,ShieldCheck} from 'lucide-react';import PasswordField from '@/components/PasswordField';
export default function Page(){const [f,setF]=useState<any>({});const [err,setErr]=useState('');const [mfa,setMfa]=useState(false);const [code,setCode]=useState('');
 async function submit(e:any){e.preventDefault();setErr('');
  const r=await fetch('/api/auth/login',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(f)});
  const d=await r.json().catch(()=>({}));
  if(r.ok&&d.mfaRequired){setMfa(true);return;}
  if(r.ok){try{localStorage.removeItem('haequeen-tour-pending');}catch{}location.href='/dashboard';}else{setErr(d.error||'Something went wrong. Please check your details and try again.');}}
 async function submitCode(e:any){e.preventDefault();setErr('');
  const r=await fetch('/api/auth/mfa/verify',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({code})});
  if(r.ok){try{localStorage.removeItem('haequeen-tour-pending');}catch{}location.href='/dashboard';}
  else{const d=await r.json().catch(()=>({}));setErr(d.error||'That code is not correct. Please try again.');}}
 return <main className='max-w-lg mx-auto p-6 md:p-10'>
  <section className='hero text-center'><span className='chip'><Crown size={14}/> HaeQueen Email</span>
   <h1 className='mt-3'>Welcome back 👑</h1><p className='mt-2'>Log in to your workspace.</p></section>
  {!mfa?<form onSubmit={submit} className='card space-y-3 mt-6'>
   {err&&<p className='p-3 rounded-xl' style={{background:'#fde8e8',fontFamily:'Arial'}}>{err}</p>}
   <label className='block' style={{fontFamily:'Arial'}}>Email
    <input className='input mt-1' placeholder='Email' type='email' autoComplete='email' value={f.email||''} onChange={e=>setF({...f,email:e.target.value})}/></label>
   <PasswordField value={f.password} autoComplete='current-password' onChange={v=>setF({...f,password:v})}/>
   <button className='btn btn-gold w-full justify-center text-lg'><Mail size={18}/>Login</button>
   <p className='text-center' style={{fontFamily:'Arial'}}><Link className='underline font-semibold' href='/register'>No account yet? Register here</Link><br/><Link className='underline' href='/forgot-password'>Forgot password?</Link><br/><Link className='underline' href='/privacy'>Privacy Policy</Link></p>
  </form>:<form onSubmit={submitCode} className='card space-y-3 mt-6'>
   <h2 className='text-lg font-semibold flex items-center gap-2'><ShieldCheck size={20}/> Two-step verification</h2>
   <p style={{fontFamily:'Arial'}}>Enter the 6-digit code from your authenticator app, or one of your recovery codes.</p>
   {err&&<p className='p-3 rounded-xl' style={{background:'#fde8e8',fontFamily:'Arial'}}>{err}</p>}
   <label className='block' style={{fontFamily:'Arial'}}>Verification code
    <input className='input mt-1' placeholder='123456' inputMode='numeric' autoComplete='one-time-code' value={code} onChange={e=>setCode(e.target.value)}/></label>
   <button className='btn btn-gold w-full justify-center text-lg'><ShieldCheck size={18}/>Verify and log in</button>
   <p className='text-center' style={{fontFamily:'Arial'}}><button type='button' className='underline' onClick={()=>{setMfa(false);setCode('');setErr('');}}>Back to login</button></p>
  </form>}
 </main>;}
