'use client';import {useState} from 'react';import Link from 'next/link';import {Crown,Mail} from 'lucide-react';import PasswordField from '@/components/PasswordField';
const FIELDS=[{k:'name',label:'Your Name',type:'text'},{k:'businessName',label:'Business Name',type:'text'},{k:'email',label:'Email',type:'email'},{k:'fromEmail',label:'Sender Email',type:'email'}];
export default function Page(){const [f,setF]=useState<any>({});const [err,setErr]=useState('');const [agree,setAgree]=useState(false);
 async function submit(e:any){e.preventDefault();setErr('');if(!agree){setErr('Please agree to the Privacy Policy to create your account.');return;}
  const r=await fetch('/api/auth/register',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({...f,agreePrivacy:true})});
  const d=await r.json().catch(()=>({}));
  if(r.ok){try{if(d.workspaceId)localStorage.setItem('haequeen-tour-pending',d.workspaceId);}catch{}location.href='/settings?setup=gmail#connect-gmail';}
  else setErr(d.error||'Something went wrong. Please check your details and try again.');}
 return <main className='max-w-lg mx-auto p-6 md:p-10'>
  <section className='hero text-center'><span className='chip'><Crown size={14}/> HaeQueen Email</span>
   <h1 className='mt-3'>Create your workspace 👑</h1><p className='mt-2'>Register your business and your email sequences will be ready automatically. One account per email. Next, we will guide you to connect your Gmail so your emails can send from your own address.</p></section>
  <form onSubmit={submit} className='card space-y-3 mt-6'>
   {err&&<p className='p-3 rounded-xl' style={{background:'#fde8e8',fontFamily:'Arial'}}>{err}</p>}
   {FIELDS.map(x=><label key={x.k} className='block' style={{fontFamily:'Arial'}}>{x.label}
    <input className='input mt-1' placeholder={x.label} type={x.type} value={f[x.k]||''} onChange={e=>setF({...f,[x.k]:e.target.value})}/></label>)}
   <PasswordField value={f.password} autoComplete='new-password' placeholder='Password (at least 6 characters)' onChange={v=>setF({...f,password:v})}/>
   <label className='flex items-start gap-2' style={{fontFamily:'Arial'}}><input type='checkbox' className='mt-1' checked={agree} onChange={e=>setAgree(e.target.checked)} required aria-required='true'/><span>I agree to the <Link className='underline font-semibold' href='/privacy' target='_blank'>Privacy Policy</Link></span></label>
   <button disabled={!agree} className='btn btn-gold w-full justify-center text-lg'><Mail size={18}/>Register — Start Free</button>
   <p className='text-center' style={{fontFamily:'Arial'}}><Link className='underline font-semibold' href='/login'>Already have an account? Log in</Link></p>
  </form>
 </main>;}
