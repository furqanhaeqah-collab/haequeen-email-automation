'use client';import {useEffect,useState} from 'react';import Link from 'next/link';import Nav from '@/components/Nav';
export default function Page(){
 const [rows,setRows]=useState<any[]>([]);const [f,setF]=useState<any>({emailType:'welcome'});
 const [sheetUrl,setSheetUrl]=useState('');const [gap,setGap]=useState(60);const [sendMode,setSendMode]=useState<'immediate'|'delay'>('immediate');const [delayDays,setDelayDays]=useState('3');const [msg,setMsg]=useState('');const [busy,setBusy]=useState(false);
 const load=()=>fetch('/api/contacts').then(r=>r.json()).then(d=>Array.isArray(d)&&setRows(d));
 useEffect(()=>{load()},[]);
 async function show(r:Response){const d=await r.json().catch(()=>({}));setMsg(d.message||d.error||'Done.');load();}
 async function add(e:any){e.preventDefault();setBusy(true);await show(await fetch('/api/contacts',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(f)}));setBusy(false);}
 async function imp(e:any){const file=e.target.files?.[0];if(!file)return;setBusy(true);await show(await fetch('/api/contacts/import',{method:'POST',body:await file.text()}));setBusy(false);}
 async function impSheet(e:any){e.preventDefault();setBusy(true);await show(await fetch('/api/contacts/import',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({sheetUrl})}));setBusy(false);}
 async function send(){const days=sendMode==='delay'?Number(delayDays):0;
  if(sendMode==='delay'&&(!Number.isInteger(days)||days<0||days>365)){setMsg('Please enter a delay between 0 and 365 days.');return;}
  const when=sendMode==='delay'&&days>0?` They will start after ${days} day${days===1?'':'s'}.`:' They will start now.';
  if(!confirm(`All ready clients will be queued and emails will go out gradually.${when} Send now?`))return;
  setBusy(true);await show(await fetch('/api/campaign/send',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({gapSeconds:gap,sendMode,delayDays:days})}));setBusy(false);}
 const ready=rows.filter(r=>r.status==='subscribed'&&!r.campaignQueuedAt).length;
 return <div className='flex flex-col md:flex-row min-h-screen'><Nav/><main className='flex-1 min-w-0 w-full p-4 sm:p-6 md:p-8 space-y-6'>
  <section className='hero'><span className='chip'>📤 Upload &amp; Send</span><h1 className='mt-3'>Upload your sheet, press Send 👑</h1><p className='mt-2'>Add your client sheet, save your sender settings, then press Send here — emails go out gradually.</p></section>
  <ol className='list-decimal ml-5 space-y-1'>
   <li>Upload a Google Sheet / CSV — columns: <b>name, email, type</b> (type = welcome / inquiry / review)</li>
   <li>Save your Sender Name and Sender Email in <Link className='underline font-semibold' href='/settings'>Settings</Link></li>
   <li>Come back here and press <b>Send</b> — emails go out gradually from the queue</li>
  </ol>
  {msg&&<p className='card'>{msg}</p>}
  <section className='card space-y-3 max-w-2xl'><h2 className='font-bold'>1) Google Sheet link</h2>
   <form onSubmit={impSheet} className='flex gap-2'><input className='input flex-1' placeholder='https://docs.google.com/spreadsheets/d/...' value={sheetUrl} onChange={e=>setSheetUrl(e.target.value)}/><button className='btn' disabled={busy}>Import Sheet</button></form>
   <p className='text-sm'>The sheet sharing must be set to: <b>Anyone with the link → Viewer</b>.</p>
   <label className='block'>or upload a CSV file <input type='file' accept='.csv' onChange={imp}/></label>
   <p className='text-sm'>Sample CSV: <code>name,email,type</code> then one client per line, for example <code>Ali,ali@example.com,welcome</code></p>
  </section>
  <section className='card space-y-3 max-w-2xl'><h2 className='font-bold'>2) Add one client manually</h2>
   <form onSubmit={add} className='flex gap-2 flex-wrap'>
    <input className='input' placeholder='Client Name' onChange={e=>setF({...f,name:e.target.value})}/>
    <input className='input' placeholder='Client Email' onChange={e=>setF({...f,email:e.target.value})}/>
    <select className='input' value={f.emailType} onChange={e=>setF({...f,emailType:e.target.value})}>
     <option value='welcome'>Welcome</option><option value='inquiry'>Inquiry / Follow-up</option><option value='review'>Review Request</option></select>
    <button className='btn' disabled={busy}>Add</button></form>
  </section>
  <section className='card space-y-3 max-w-2xl'><h2 className='font-bold'>3) Send</h2>
   <p>Ready clients: <b>{ready}</b> (clients already queued will not be sent again)</p>
   <label className='block'>Gap between each email{' '}
    <select className='input' value={gap} onChange={e=>setGap(Number(e.target.value))}>
     <option value={10}>10 seconds</option><option value={30}>30 seconds</option><option value={60}>1 minute</option><option value={300}>5 minutes</option></select></label>
   <fieldset className='space-y-2'><legend className='font-semibold'>When should emails start?</legend>
    <label className='flex items-center gap-2'><input type='radio' name='sendMode' checked={sendMode==='immediate'} onChange={()=>setSendMode('immediate')}/> Send immediately</label>
    <label className='flex items-center gap-2 flex-wrap'><input type='radio' name='sendMode' checked={sendMode==='delay'} onChange={()=>setSendMode('delay')}/> Send with delay of
     <input className='input' style={{width:90}} type='number' min={0} max={365} step={1} inputMode='numeric' aria-label='Delay in days' value={delayDays} disabled={sendMode!=='delay'} onChange={e=>setDelayDays(e.target.value)}/> days</label>
    <p className='text-sm'>Example: delay of 3 days means the first email starts 3 days from now, then the rest follow with the gap above.</p>
   </fieldset>
   <button className='btn text-lg px-8 py-3' disabled={busy||ready===0} onClick={send}>▶ Send Emails</button>
  </section>
  <div className='card'><h2 className='font-bold mb-2'>Clients ({rows.length})</h2>
   {rows.map(r=><p key={r.id}>{r.name} — {r.email} — type: {r.emailType} — {r.status}{r.campaignQueuedAt?' — queued ✓':' — ready'}</p>)}
  </div>
 </main></div>;}
