'use client';import {useEffect,useState} from 'react';import Link from 'next/link';import Nav from '@/components/Nav';
export default function Page(){
 const [f,setF]=useState<any>({businessName:'',fromEmail:'',replyToEmail:''});const [msg,setMsg]=useState('');
 const [mfaEnabled,setMfaEnabled]=useState<boolean|null>(null);
 const [setup,setSetup]=useState<any>(null);const [code,setCode]=useState('');
 const [recovery,setRecovery]=useState<string[]>([]);
 const [disablePassword,setDisablePassword]=useState('');const [disableCode,setDisableCode]=useState('');
 const [mfaMsg,setMfaMsg]=useState('');
 const [provider,setProvider]=useState('');const [gmailConfigured,setGmailConfigured]=useState(false);
 useEffect(()=>{fetch('/api/settings').then(r=>r.json()).then(d=>{if(!d)return;setF({businessName:d.businessName||'',fromEmail:d.fromEmail||'',replyToEmail:d.replyToEmail||''});setProvider(d.provider||'');setGmailConfigured(!!d.gmailConfigured);});
  fetch('/api/auth/mfa/status').then(r=>r.json()).then(d=>setMfaEnabled(!!d.enabled)).catch(()=>setMfaEnabled(false));},[]);
 async function save(e:any){e.preventDefault();const r=await fetch('/api/settings',{method:'PATCH',headers:{'Content-Type':'application/json'},body:JSON.stringify(f)});
  const d=await r.json().catch(()=>({}));setMsg(d.message||d.error||'Settings saved.');}
 async function startSetup(){setMfaMsg('');setRecovery([]);
  const r=await fetch('/api/auth/mfa/setup',{method:'POST',headers:{'Content-Type':'application/json'},body:'{}'});
  const d=await r.json().catch(()=>({}));
  if(r.ok)setSetup(d);else setMfaMsg(d.error||'Could not start MFA setup. Please try again.');}
 async function confirmEnable(e:any){e.preventDefault();setMfaMsg('');
  const r=await fetch('/api/auth/mfa/enable',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({code})});
  const d=await r.json().catch(()=>({}));
  if(r.ok){setMfaEnabled(true);setSetup(null);setCode('');setRecovery(d.recoveryCodes||[]);setMfaMsg('MFA is now enabled. Save your recovery codes below — they are shown only once.');}
  else setMfaMsg(d.error||'That code is not correct. Please try again.');}
 async function disable(e:any){e.preventDefault();setMfaMsg('');
  const r=await fetch('/api/auth/mfa/disable',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({password:disablePassword,code:disableCode})});
  const d=await r.json().catch(()=>({}));
  if(r.ok){setMfaEnabled(false);setDisablePassword('');setDisableCode('');setRecovery([]);setMfaMsg('MFA has been disabled.');}
  else setMfaMsg(d.error||'Password or code is not correct. MFA is still enabled.');}
 return <div className='flex flex-col md:flex-row min-h-screen'><Nav/><main className='flex-1 min-w-0 w-full p-4 sm:p-6 md:p-8 space-y-4'>
  <section className='hero'><span className='chip'>⚙️ Sender Settings</span><h1 className='mt-3'>The name your clients will see 👑</h1><p className='mt-2'>Save your sender name and email, then go to Upload &amp; Send and press Send.</p></section>
  <p>This name and email will appear on every email your clients receive. After saving, go back to <Link className='underline font-semibold' href='/contacts'>Upload &amp; Send</Link> and press Send.</p>
  {msg&&<p className='card max-w-xl'>{msg}</p>}
  <form onSubmit={save} className='card space-y-3 max-w-xl'>
   <label className='block'>Sender Name (shown on the email)<input className='input w-full' placeholder='HaeQueen' value={f.businessName} onChange={e=>setF({...f,businessName:e.target.value})}/></label>
   <label className='block'>Sender Email (the email your messages are sent from)<input className='input w-full' placeholder={provider==='gmail'?'yourname@gmail.com':'onboarding@resend.dev'} value={f.fromEmail} onChange={e=>setF({...f,fromEmail:e.target.value})}/></label>
   <label className='block'>Reply-To Email (replies come here)<input className='input w-full' placeholder='furqanhaeqah@gmail.com' value={f.replyToEmail} onChange={e=>setF({...f,replyToEmail:e.target.value})}/></label>
   <button className='btn'>Save Settings</button>
  </form>
  {provider==='gmail'&&<section className='card space-y-2 max-w-xl'>
   <h2 className='text-lg font-semibold'>📧 Sending through Gmail</h2>
   <p>Gmail sending is <strong>on</strong> for this tool{gmailConfigured?'':' (server setup is not finished yet — emails will wait until the site owner completes it)'}.</p>
   <p>Your <strong>Sender Email above must be the exact Gmail address</strong> configured on the server. Gmail cannot send as any other address, so a different sender will be rejected.</p>
   <p><strong>Site owner setup (one time):</strong> Google Account → Security → turn on <strong>2-Step Verification</strong> → <strong>App passwords</strong> → create one for this tool. Then set <code>EMAIL_PROVIDER=gmail</code>, <code>GMAIL_USER</code> and <code>GMAIL_APP_PASSWORD</code> in the server environment (Vercel → Settings → Environment Variables) and redeploy. The App Password goes only there — never in chat, never in this page.</p>
   <p className='text-sm'>Honest limits: Gmail caps how many emails an account can send per day (about 500 for a normal Gmail account), and bulk email from Gmail can land in spam more easily than a verified domain. For large lists, a verified sending domain is still better.</p>
  </section>}
  {provider&&provider!=='gmail'&&<p className='text-sm'>Sending provider: {provider}. Testing sender onboarding@resend.dev only reaches your own inbox · Live: your own verified domain (SPF/DKIM in Resend). A Gmail address cannot be verified in Resend.</p>}
  <p className='text-sm'>Webhook: POST /api/webhooks/[workspace_id]/lead with JSON name/email/phone. Optional x-webhook-secret header.</p>

  <section className='card space-y-3 max-w-xl'>
   <h2 className='text-lg font-semibold'>🔐 Account Security — Two-Step Verification (MFA)</h2>
   <p>Optional extra lock for your account. When it is on, logging in also needs a 6-digit code from an authenticator app (Google Authenticator, Microsoft Authenticator, Authy, etc.).</p>
   {mfaMsg&&<p className='p-3 rounded-xl' style={{background:'#eef4ff'}}>{mfaMsg}</p>}
   {recovery.length>0&&<div className='p-3 rounded-xl' style={{background:'#fff7e0'}}>
    <p className='font-semibold'>Recovery codes — save these somewhere safe. Each code works only once.</p>
    <ul className='mt-2 space-y-1' style={{fontFamily:'monospace'}}>{recovery.map(c=><li key={c}>{c}</li>)}</ul>
   </div>}
   {mfaEnabled===null&&<p>Checking MFA status…</p>}
   {mfaEnabled===false&&!setup&&<button className='btn' onClick={startSetup}>Enable MFA</button>}
   {mfaEnabled===false&&setup&&<form onSubmit={confirmEnable} className='space-y-3'>
    <p><strong>Step 1:</strong> Scan this QR code with your authenticator app.</p>
    {setup.qrDataUrl?<img src={setup.qrDataUrl} alt='MFA QR code' width={220} height={220}/>:<p>QR code could not be shown — use the manual key below.</p>}
    <p>Or enter this secret key manually in the app:</p>
    <p className='p-2 rounded' style={{fontFamily:'monospace',wordBreak:'break-all',background:'#f3f4f6'}}>{setup.secret}</p>
    <p><strong>Step 2:</strong> Enter the 6-digit code the app shows, then confirm.</p>
    <label className='block'>Verification code<input className='input w-full' placeholder='123456' inputMode='numeric' autoComplete='one-time-code' value={code} onChange={e=>setCode(e.target.value)}/></label>
    <button className='btn'>Confirm and enable MFA</button>
   </form>}
   {mfaEnabled===true&&<form onSubmit={disable} className='space-y-3'>
    <p>✅ MFA is <strong>enabled</strong> for your account.</p>
    <p>To turn it off, enter your password and a current authenticator (or recovery) code.</p>
    <label className='block'>Password<input className='input w-full' type='password' autoComplete='current-password' value={disablePassword} onChange={e=>setDisablePassword(e.target.value)}/></label>
    <label className='block'>Verification code<input className='input w-full' placeholder='123456' inputMode='numeric' autoComplete='one-time-code' value={disableCode} onChange={e=>setDisableCode(e.target.value)}/></label>
    <button className='btn'>Disable MFA</button>
   </form>}
  </section>
 </main></div>;}
