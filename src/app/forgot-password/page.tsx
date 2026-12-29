'use client';
import {useState} from 'react';
export default function ForgotPassword(){
 const [email,setEmail]=useState('');const [msg,setMsg]=useState('');const [busy,setBusy]=useState(false);
 async function submit(e:any){e.preventDefault();setBusy(true);setMsg('');
  const r=await fetch('/api/auth/forgot-password',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({email})});
  const d=await r.json().catch(()=>({}));setBusy(false);
  setMsg(d.message||d.error||'If an account exists for this email, a password reset link has been sent.');}
 return <main style={{minHeight:'100vh',display:'grid',placeItems:'center',background:'#fff',color:'#111',fontFamily:'system-ui,sans-serif',padding:20}}>
  <form onSubmit={submit} style={{width:'100%',maxWidth:420,border:'1px solid #dbeafe',borderRadius:16,padding:28,boxShadow:'0 10px 30px rgba(0,82,255,.08)'}}>
   <h1 style={{marginTop:0}}>Forgot password</h1>
   <p>Enter your account email and we will send a reset link.</p>
   <label>Email<input type="email" required value={email} onChange={e=>setEmail(e.target.value)} style={{display:'block',width:'100%',marginTop:6,marginBottom:16,padding:12,border:'1px solid #cbd5e1',borderRadius:10}}/></label>
   <button disabled={busy} style={{width:'100%',padding:12,border:0,borderRadius:10,background:'#0052FF',color:'#fff',fontWeight:700,cursor:'pointer'}}>{busy?'Sending…':'Send reset link'}</button>
   {msg&&<p role="status">{msg}</p>}
   <p><a href="/login" style={{color:'#0052FF'}}>Back to login</a></p>
  </form></main>;
}
