'use client';
import {useState,Suspense} from 'react';
import {useSearchParams} from 'next/navigation';
function ResetForm(){
 const token=useSearchParams().get('token')||'';
 const [password,setPassword]=useState('');const [msg,setMsg]=useState('');const [busy,setBusy]=useState(false);
 async function submit(e:any){e.preventDefault();setBusy(true);setMsg('');
  const r=await fetch('/api/auth/reset-password',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({token,password})});
  const d=await r.json().catch(()=>({}));setBusy(false);
  setMsg(d.message||d.error||'Something went wrong. Please request a new reset link.');}
 return <form onSubmit={submit} style={{width:'100%',maxWidth:420,border:'1px solid #dbeafe',borderRadius:16,padding:28,boxShadow:'0 10px 30px rgba(0,82,255,.08)'}}>
   <h1 style={{marginTop:0}}>Reset password</h1>
   <p>Choose a new password (at least 10 characters, with a letter and a number).</p>
   <label>New password<input type="password" required minLength={10} value={password} onChange={e=>setPassword(e.target.value)} style={{display:'block',width:'100%',marginTop:6,marginBottom:16,padding:12,border:'1px solid #cbd5e1',borderRadius:10}}/></label>
   <button disabled={busy||!token} style={{width:'100%',padding:12,border:0,borderRadius:10,background:'#0052FF',color:'#fff',fontWeight:700,cursor:'pointer'}}>{busy?'Saving…':'Set new password'}</button>
   {!token&&<p>This reset link is missing its token. Please request a new one.</p>}
   {msg&&<p role="status">{msg}</p>}
   <p><a href="/login" style={{color:'#0052FF'}}>Back to login</a></p>
  </form>;
}
export default function ResetPassword(){
 return <main style={{minHeight:'100vh',display:'grid',placeItems:'center',background:'#fff',color:'#111',fontFamily:'system-ui,sans-serif',padding:20}}>
  <Suspense fallback={<p>Loading…</p>}><ResetForm/></Suspense></main>;
}
