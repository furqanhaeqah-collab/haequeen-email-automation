'use client';import {useEffect,useState} from 'react';import Link from 'next/link';import Nav from '@/components/Nav';
export default function Page(){
 const [rows,setRows]=useState<any[]>([]);const [f,setF]=useState<any>({emailType:'welcome'});
 const [sheetUrl,setSheetUrl]=useState('');const [gap,setGap]=useState(60);const [manualMode,setManualMode]=useState<'now'|'delay'|'schedule'>('now');const [manualAt,setManualAt]=useState('');const [manualDelay,setManualDelay]=useState(3);const [globalMode,setGlobalMode]=useState<'now'|'delay'>('now');const [globalDelay,setGlobalDelay]=useState(3);const [msg,setMsg]=useState('');const [busy,setBusy]=useState(false);const [gmailConnected,setGmailConnected]=useState<boolean|null>(null);const [sendError,setSendError]=useState(false);
 const load=()=>fetch('/api/contacts').then(r=>r.json()).then(d=>Array.isArray(d)&&setRows(d));
 useEffect(()=>{load();fetch('/api/settings').then(r=>r.json()).then(d=>setGmailConnected(!!d.gmailConnected)).catch(()=>setGmailConnected(false));},[]);
 async function show(r:Response){const d=await r.json().catch(()=>({}));setMsg(d.message||d.error||'Done.');load();}
 async function add(e:any){e.preventDefault();setBusy(true);await show(await fetch('/api/contacts',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({...f,sendMode:manualMode,delayDays:manualDelay,sendAt:manualMode==='schedule'?manualAt:''})}));setBusy(false);}
 async function imp(e:any){const file=e.target.files?.[0];if(!file)return;setBusy(true);await show(await fetch('/api/contacts/import',{method:'POST',headers:{'x-file-name':file.name,'Content-Type':file.type||'application/octet-stream'},body:file}));setBusy(false);e.target.value='';}
 async function impSheet(e:any){e.preventDefault();setBusy(true);await show(await fetch('/api/contacts/import',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({sheetUrl})}));setBusy(false);}
 async function send(){
  if(gmailConnected!==true){setSendError(true);setMsg('');window.scrollTo({top:0,behavior:'smooth'});return;}
  if(!confirm(`${ready-invalidCount} ready client(s) will be queued. Each client sends at their own timing from the sheet or manual entry; clients without a timing use the default below. Send now?`))return;
  setBusy(true);await show(await fetch('/api/campaign/send',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({gapSeconds:gap,sendMode:globalMode,delayDays:globalDelay})}));setBusy(false);}
 const ready=rows.filter(r=>r.status==='subscribed'&&!r.campaignQueuedAt).length;
 const invalidCount=rows.filter(r=>r.status==='subscribed'&&!r.campaignQueuedAt&&r.sendAtError).length;
 const fmt=(d:string)=>new Intl.DateTimeFormat('en-GB',{timeZone:'Asia/Karachi',day:'2-digit',month:'short',year:'numeric',hour:'numeric',minute:'2-digit',hour12:true}).format(new Date(d))+' PKT';
 const timing=(r:any)=>r.sendAtError?`⚠ Invalid send time — ${r.sendAtError}`:(r.sendAt&&new Date(r.sendAt).getTime()>Date.now()?`🕐 Scheduled: ${fmt(r.sendAt)}`:r.sendTimingExplicit?((r.sendDelayDays??0)>0?`🕐 After ${r.sendDelayDays} day(s)`:'⚡ Immediately'):'Default timing (chosen below)');
 return <div className='flex flex-col md:flex-row min-h-screen'><Nav/><main className='flex-1 min-w-0 w-full p-4 sm:p-6 md:p-8 space-y-6'>
  <section className='hero'><span className='chip'>📤 Upload &amp; Send</span><h1 className='mt-3'>Upload your sheet, press Send 👑</h1><p className='mt-2'>Add your client sheet, save your sender settings, then press Send here — emails go out gradually.</p></section>
  <ol className='list-decimal ml-5 space-y-1'>
   <li>Download the sample sheet, fill it using the dropdowns, and upload it back — or use a Google Sheet / CSV with columns: <b>name, email, type, send_time, delay_days</b></li>
   <li>Set each client's timing in the sheet: choose <b>send_time</b> from the dropdown (Immediately, After 1 day, After 3 days...) or type a custom <b>delay_days</b> number. A date-time such as <b>2026-12-30 18:00</b> (PKT) also works in send_time.</li>
   <li>Connect your Gmail in <Link className='underline font-semibold' href='/settings?setup=gmail#connect-gmail'>Settings</Link> — emails send from your own Gmail, and Send stays blocked until it is connected</li>
   <li>Come back here and press <b>Send</b> — emails go out gradually from the queue</li>
  </ol>
  {gmailConnected===false&&<section className='card space-y-2 max-w-2xl pop-in' style={{borderColor:'#0052ff'}}><h2 className='font-bold'>First connect your email</h2><p>Please connect your Gmail first. Then you can send emails.</p><p><Link className='btn btn-gold' href='/settings?setup=gmail#connect-gmail'>Click here to connect your email</Link></p></section>}
  {sendError&&gmailConnected!==true&&<section role='alert' className='card space-y-2 max-w-2xl pop-in' style={{borderColor:'#dc2626'}}><h2 className='font-bold'>First connect your email</h2><p>Your email is not connected yet, so we did not send anything.</p><p><Link className='btn btn-gold' href='/settings?setup=gmail#connect-gmail'>Click here to connect your email</Link></p></section>}
  {msg&&<p className='card'>{msg}</p>}
  <section className='card space-y-3 max-w-2xl'><h2 className='font-bold'>1) Google Sheet link</h2>
   <form onSubmit={impSheet} className='flex gap-2'><input className='input flex-1' placeholder='https://docs.google.com/spreadsheets/d/...' value={sheetUrl} onChange={e=>setSheetUrl(e.target.value)}/><button className='btn' disabled={busy}>Import Sheet</button></form>
   <p className='text-sm'>The sheet sharing must be set to: <b>Anyone with the link → Viewer</b>.</p>
   <p><a className='btn inline-block' href='/api/contacts/sample-sheet' download>⬇ Download sample sheet (.xlsx with dropdowns)</a></p>
   <p className='text-sm'>The sample sheet has dropdowns for <b>email type</b> and <b>send time</b>, example rows, and an Instructions sheet. Fill it and upload the same file back here.</p>
   <label className='block'>or upload your filled Excel (.xlsx) or CSV file <input type='file' accept='.csv,.xlsx' onChange={imp}/></label>
   <p className='text-sm'>CSV columns: <code>name,email,type,send_time,delay_days</code> — for example <code>Ali,ali@example.com,welcome,Immediately,</code> and <code>Sara,sara@example.com,review,After 3 days,</code></p>
  </section>
  <section className='card space-y-3 max-w-2xl'><h2 className='font-bold'>2) Add one client manually</h2>
   <form onSubmit={add} className='flex gap-2 flex-wrap'>
    <input className='input' placeholder='Client Name' onChange={e=>setF({...f,name:e.target.value})}/>
    <input className='input' placeholder='Client Email' onChange={e=>setF({...f,email:e.target.value})}/>
    <select className='input' value={f.emailType} onChange={e=>setF({...f,emailType:e.target.value})}>
     <option value='welcome'>Welcome</option><option value='inquiry'>Inquiry / Follow-up</option><option value='review'>Review Request</option></select>
    <label className='flex items-center gap-2'><input type='radio' name='manualMode' checked={manualMode==='now'} onChange={()=>setManualMode('now')}/> Send immediately</label>
    <label className='flex items-center gap-2 flex-wrap'><input type='radio' name='manualMode' checked={manualMode==='delay'} onChange={()=>setManualMode('delay')}/> Send with delay of
     <input className='input w-20' type='number' min={0} max={365} aria-label='Delay in days' value={manualDelay} disabled={manualMode!=='delay'} onChange={e=>setManualDelay(Number(e.target.value))}/> days</label>
    <label className='flex items-center gap-2 flex-wrap'><input type='radio' name='manualMode' checked={manualMode==='schedule'} onChange={()=>setManualMode('schedule')}/> Schedule
     <input className='input' type='datetime-local' aria-label='Send date and time (PKT)' value={manualAt} disabled={manualMode!=='schedule'} required={manualMode==='schedule'} onChange={e=>setManualAt(e.target.value)}/> <span className='text-sm'>PKT</span></label>
    <button className='btn' disabled={busy}>Add</button></form>
  </section>
  <section className='card space-y-3 max-w-2xl'><h2 className='font-bold'>3) Send</h2>
   <p>Ready clients: <b>{ready}</b> (clients already queued will not be sent again){invalidCount?` — ⚠ ${invalidCount} have an invalid send time and will not be queued`:''}</p>
   <label className='block'>Gap between each email{' '}
    <select className='input' value={gap} onChange={e=>setGap(Number(e.target.value))}>
     <option value={10}>10 seconds</option><option value={30}>30 seconds</option><option value={60}>1 minute</option><option value={300}>5 minutes</option></select></label>
   <div className='space-y-2'><p className='font-semibold'>Default timing for clients without their own timing</p>
   <p className='text-sm'>Timing can be set per email in your sheet (send_time / delay_days) or manually for each client above. This default is only used for clients whose timing was left blank.</p>
   <label className='flex items-center gap-2'><input type='radio' name='globalMode' checked={globalMode==='now'} onChange={()=>setGlobalMode('now')}/> Send immediately</label>
   <label className='flex items-center gap-2 flex-wrap'><input type='radio' name='globalMode' checked={globalMode==='delay'} onChange={()=>setGlobalMode('delay')}/> Send with delay of
    <input className='input w-20' type='number' min={0} max={365} aria-label='Default delay in days' value={globalDelay} disabled={globalMode!=='delay'} onChange={e=>setGlobalDelay(Number(e.target.value))}/> days</label></div>
   <button className='btn text-lg px-8 py-3' disabled={busy||ready-invalidCount===0} onClick={send}>▶ Send Emails</button>
   {gmailConnected===false&&<p className='text-sm'>First connect your email. <Link className='underline font-semibold' href='/settings?setup=gmail#connect-gmail'>Click here to connect your email</Link></p>}
  </section>
  <div className='card'><h2 className='font-bold mb-2'>Clients ({rows.length})</h2>
   {rows.map(r=><p key={r.id} className='py-1 border-b border-slate-100 break-words'>{r.name} — {r.email} — type: {r.emailType} — <b>{timing(r)}</b> — {r.status}{r.campaignQueuedAt?' — queued ✓':' — ready'}</p>)}
  </div>
 </main></div>;}
