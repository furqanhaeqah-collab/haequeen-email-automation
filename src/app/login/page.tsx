'use client';import {useState} from 'react';import Link from 'next/link';import {Crown,Mail} from 'lucide-react';
const FIELDS=[{k:'email',label:'Email',type:'text'},{k:'password',label:'Password',type:'password'}];
export default function Page(){const [f,setF]=useState<any>({});const [err,setErr]=useState('');
 async function submit(e:any){e.preventDefault();const r=await fetch('/api/auth/login',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(f)});
  if(r.ok)location.href='/dashboard';else setErr('Kuch galat hai — fields check karke dobara try karein.');}
 return <main className='max-w-lg mx-auto p-6 md:p-10'>
  <section className='hero text-center'><span className='chip'><Crown size={14}/> HaeQueen Email</span>
   <h1 className='mt-3'>Welcome back 👑</h1><p className='mt-2'>Apne workspace mein login karein.</p></section>
  <form onSubmit={submit} className='card space-y-3 mt-6'>
   {err&&<p className='p-3 rounded-xl' style={{background:'#fde8e8',fontFamily:'Arial'}}>{err}</p>}
   {FIELDS.map(x=><label key={x.k} className='block' style={{fontFamily:'Arial'}}>{x.label}
    <input className='input mt-1' placeholder={x.label} type={x.type} onChange={e=>setF({...f,[x.k]:e.target.value})}/></label>)}
   <button className='btn btn-gold w-full justify-center text-lg'><Mail size={18}/>Login</button>
   <p className='text-center' style={{fontFamily:'Arial'}}><Link className='underline font-semibold' href='/register'>Account nahi hai? Register karein</Link></p>
  </form>
 </main>;}
