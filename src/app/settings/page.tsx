'use client';import {useEffect,useState} from 'react';import Link from 'next/link';import Nav from '@/components/Nav';import OnboardingTour from '@/components/OnboardingTour';import {Mail,KeyRound,CheckCircle2,Send,Unplug,ExternalLink,ShieldCheck} from 'lucide-react';
export default function Page(){
 const [f,setF]=useState<any>({businessName:'',fromEmail:'',replyToEmail:''});const [msg,setMsg]=useState('');
 const [mfaEnabled,setMfaEnabled]=useState<boolean|null>(null);
 const [setup,setSetup]=useState<any>(null);const [code,setCode]=useState('');
 const [recovery,setRecovery]=useState<string[]>([]);
 const [disablePassword,setDisablePassword]=useState('');const [disableCode,setDisableCode]=useState('');
 const [mfaMsg,setMfaMsg]=useState('');
 const [provider,setProvider]=useState('');const [gmailConfigured,setGmailConfigured]=useState(false);
 const [gmailConnected,setGmailConnected]=useState(false);const [gmailMasked,setGmailMasked]=useState('');
 const [wizardStep,setWizardStep]=useState(1);const [gmailSuccess,setGmailSuccess]=useState(false);
 const [setupMode,setSetupMode]=useState(false);const [tourWs,setTourWs]=useState('');const [tourSeen,setTourSeen]=useState(true);
 const [gmailEmail,setGmailEmail]=useState('');const [appPassword,setAppPassword]=useState('');const [gmailMsg,setGmailMsg]=useState('');const [gmailBusy,setGmailBusy]=useState(false);
 useEffect(()=>{const setup=new URLSearchParams(location.search).get('setup')==='gmail';setSetupMode(setup);if(setup)setTimeout(()=>document.getElementById('connect-gmail')?.scrollIntoView({behavior:'smooth',block:'start'}),350);fetch('/api/settings').then(r=>r.json()).then(d=>{if(!d)return;setF({businessName:d.businessName||'',fromEmail:d.fromEmail||'',replyToEmail:d.replyToEmail||''});setProvider(d.provider||'');setGmailConfigured(!!d.gmailConfigured);setGmailConnected(!!d.gmailConnected);setGmailMasked(d.gmailMasked||'');if(!d.gmailConnected&&d.fromEmail)setGmailEmail(d.fromEmail);setTourWs(d.workspaceId||'');setTourSeen(!!d.guideSeen);});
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
 async function connectGmail(e:any){e.preventDefault();setGmailBusy(true);setGmailMsg('');
  const r=await fetch('/api/settings/gmail',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({action:'connect',gmailEmail,appPassword})});
  const d=await r.json().catch(()=>({}));setGmailBusy(false);setAppPassword('');
  if(r.ok){setGmailConnected(true);setGmailSuccess(true);setGmailMasked(d.gmailMasked||'');setF((prev:any)=>({...prev,fromEmail:d.fromEmail||gmailEmail}));setGmailMsg(d.message||'Gmail connected.');}
  else setGmailMsg(d.error||'Could not connect Gmail. Please check and try again.');}
 async function testGmail(){setGmailBusy(true);setGmailMsg('');
  const r=await fetch('/api/settings/gmail',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({action:'test'})});
  const d=await r.json().catch(()=>({}));setGmailBusy(false);setGmailMsg(d.message||d.error||'Test finished.');}
 async function sendTestEmail(){setGmailBusy(true);setGmailMsg('');
  const r=await fetch('/api/settings/gmail',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({action:'test-email'})});
  const d=await r.json().catch(()=>({}));setGmailBusy(false);setGmailMsg(d.message||d.error||'Test email finished.');}
 async function disconnectGmail(){setGmailBusy(true);setGmailMsg('');
  const r=await fetch('/api/settings/gmail',{method:'DELETE'});
  const d=await r.json().catch(()=>({}));setGmailBusy(false);
  if(r.ok){setGmailConnected(false);setGmailMasked('');}
  setGmailMsg(d.message||d.error||'Disconnected.');}
 return <div className='flex flex-col md:flex-row min-h-screen'>{setupMode&&tourWs&&<OnboardingTour workspaceId={tourWs} guideSeen={tourSeen}/>}<Nav/><main className='flex-1 min-w-0 w-full p-4 sm:p-6 md:p-8 space-y-4'>
  <section className='hero'><span className='chip'><Mail size={14}/> Sender Settings</span><h1 className='mt-3'>The name your clients will see</h1><p className='mt-2'>Save your sender name and email, then go to Upload &amp; Send and press Send.</p></section>
  <p>This name and email will appear on every email your clients receive. After saving, go back to <Link className='underline font-semibold' href='/contacts'>Upload &amp; Send</Link> and press Send.</p>
  {msg&&<p className='card max-w-xl'>{msg}</p>}
  <form onSubmit={save} className='card space-y-3 max-w-xl'>
   <label className='block'>Sender Name (shown on the email)<input className='input w-full' placeholder='HaeQueen' value={f.businessName} onChange={e=>setF({...f,businessName:e.target.value})}/></label>
   <label className='block'>Sender Email (the email your messages are sent from)<input className='input w-full' placeholder={provider==='gmail'?'yourname@gmail.com':'onboarding@resend.dev'} value={f.fromEmail} onChange={e=>setF({...f,fromEmail:e.target.value})}/></label>
   <label className='block'>Reply-To Email (replies come here)<input className='input w-full' placeholder='furqanhaeqah@gmail.com' value={f.replyToEmail} onChange={e=>setF({...f,replyToEmail:e.target.value})}/></label>
   <button className='btn'>Save Settings</button>
  </form>
  <section id='connect-gmail' className='card space-y-3 max-w-xl pop-in' style={setupMode&&!gmailConnected?{border:'2px solid #0052ff',boxShadow:'0 0 0 4px #dbeafe,0 18px 40px rgba(0,82,255,.25)',scrollMarginTop:20}:{scrollMarginTop:20}}>
   {setupMode&&!gmailConnected&&<div className='p-3 rounded-xl' style={{background:'#eef4ff'}}><p className='font-bold'>Welcome. One last step.</p><p className='text-sm mt-1'>Connect your Gmail below. It takes about 2 minutes. Follow the 3 easy steps. You cannot send emails until you connect your email.</p></div>}
   <h2 className='text-lg font-semibold flex items-center gap-2'><Mail size={19}/> Connect your Gmail</h2>
   <p>Connect <strong>your own Gmail</strong> here and your emails will send from it — no domain verification needed. Your App Password is stored encrypted and is never shown again. <span className='help-tip' title='An App Password is a special 16-character password Google gives one app. It is not your account password and you can delete it any time in your Google Account.'>?</span></p>
   {gmailSuccess&&gmailConnected&&<div className='confetti' aria-hidden='true'>{['#0052ff','#000','#6ea8ff','#0038b8','#93c5fd','#111827','#0052ff','#6ea8ff'].map((c:string,i:number)=><i key={i} style={{left:(8+i*12)+'%',background:c,animationDelay:(i*0.07)+'s'}}/>)}</div>}
   {gmailMsg&&<p className='p-3 rounded-xl pop-in' style={{background:'#eef4ff'}}>{gmailMsg}</p>}
   {gmailConnected?<div className='space-y-3'>
    <p className='flex items-center gap-2'><CheckCircle2 size={18} style={{color:'var(--blue)'}}/> Connected as <strong>{gmailMasked}</strong>. Sender Email above is set to this Gmail.</p>
    <div className='flex flex-wrap gap-2'>
     <button className='btn btn-gold' disabled={gmailBusy} onClick={sendTestEmail}>{gmailBusy?<span className='spinner'/>:<Send size={15}/>} Send test email to me</button>
     <button className='btn' disabled={gmailBusy} onClick={testGmail}>{gmailBusy?<span className='spinner'/>:<ShieldCheck size={15}/>} Test connection</button>
     <button className='btn' disabled={gmailBusy} onClick={disconnectGmail}><Unplug size={15}/> Disconnect</button>
    </div>
    <p className='text-sm'>To use a different Gmail, disconnect first, then connect the new one.</p>
   </div>:<div className='space-y-4'>
    <div className='wizard-steps' aria-label='Gmail connect steps'>
     {['Your Gmail address','Create App Password','Paste & test'].map((label:string,i:number)=>{
      const n=i+1;return <span key={label} className={'wizard-dot'+(wizardStep===n?' active':wizardStep>n?' done':'')}>{wizardStep>n?<CheckCircle2 size={14}/>:n} {label}</span>;})}
    </div>
    {wizardStep===1&&<div className='space-y-3 pop-in'>
     <label className='block'>Your Gmail address <span className='help-tip' title='The exact Gmail your clients will see as the sender.'>?</span>
      <input className='input w-full' placeholder='yourname@gmail.com' autoComplete='email' value={gmailEmail} onChange={e=>setGmailEmail(e.target.value)}/></label>
     <button className='btn' disabled={!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(gmailEmail)} onClick={()=>setWizardStep(2)}>Next: create App Password</button>
    </div>}
    {wizardStep===2&&<div className='space-y-3 pop-in'>
     <ol className='list-decimal ml-5 space-y-2 text-sm'>
      <li>Open <a className='underline font-semibold' href='https://myaccount.google.com/signinoptions/two-step-verification' target='_blank' rel='noreferrer'>Google 2-Step Verification <ExternalLink size={13} style={{display:'inline'}}/></a> and turn it <strong>on</strong> for {gmailEmail||'your Gmail'}.</li>
      <li>Open <a className='underline font-semibold' href='https://myaccount.google.com/apppasswords' target='_blank' rel='noreferrer'>Google App passwords <ExternalLink size={13} style={{display:'inline'}}/></a>, name it <strong>HaeQueen Email</strong>, and create it.</li>
      <li>Copy the 16-character password Google shows. You will paste it in the next step — never share it in chat.</li>
     </ol>
     <div className='flex flex-wrap gap-2'>
      <button className='btn' onClick={()=>setWizardStep(1)}>Back</button>
      <button className='btn btn-gold' onClick={()=>setWizardStep(3)}><KeyRound size={15}/> I have my App Password</button>
     </div>
    </div>}
    {wizardStep===3&&<form onSubmit={connectGmail} className='space-y-3 pop-in'>
     <p className='text-sm'>Connecting <strong>{gmailEmail}</strong>. We test the connection before saving anything.</p>
     <label className='block'>Gmail App Password <span className='help-tip' title='The 16-character App Password from Google, not your normal account password. Stored encrypted, never shown again.'>?</span>
      <input className='input w-full' type='password' placeholder='16-character App Password' autoComplete='off' value={appPassword} onChange={e=>setAppPassword(e.target.value)}/></label>
     <div className='flex flex-wrap gap-2'>
      <button type='button' className='btn' disabled={gmailBusy} onClick={()=>setWizardStep(2)}>Back</button>
      <button className='btn btn-gold' disabled={gmailBusy||appPassword.replace(/\s/g,'').length<12}>{gmailBusy?<span className='spinner'/>:<ShieldCheck size={15}/>} {gmailBusy?'Testing connection…':'Test & connect Gmail'}</button>
     </div>
    </form>}
   </div>}
   <p className='text-sm'>Honest limits: Gmail caps daily sending (about 500/day for a normal account) and bulk email from Gmail can land in spam more easily than a verified domain. For large lists, a verified sending domain is still better.</p>
  </section>
  <p className='text-sm'>Webhook: POST /api/webhooks/[workspace_id]/lead with JSON name/email/phone. Optional x-webhook-secret header.</p>

  <section className='card space-y-3 max-w-xl'>
   <h2 className='text-lg font-semibold flex items-center gap-2'><ShieldCheck size={19}/> Account Security — Two-Step Verification (MFA)</h2>
   <p>Optional extra lock for your account. When it is on, logging in also needs a 6-digit code from an authenticator app (Google Authenticator, Microsoft Authenticator, Authy, etc.).</p>
   {mfaMsg&&<p className='p-3 rounded-xl' style={{background:'#eef4ff'}}>{mfaMsg}</p>}
   {recovery.length>0&&<div className='p-3 rounded-xl' style={{background:'#fff7e0'}}>
    <p className='font-semibold'>Recovery codes — save these somewhere safe. Each code works only once.</p>
    <ul className='mt-2 space-y-1' style={{fontFamily:'monospace'}}>{recovery.map((c:string)=><li key={c}>{c}</li>)}</ul>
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
