'use client';import {useEffect,useState} from 'react';import Link from 'next/link';import Nav from '@/components/Nav';
export default function Page(){
 const [rows,setRows]=useState<any[]>([]);const [f,setF]=useState<any>({emailType:'welcome'});
 const [sheetUrl,setSheetUrl]=useState('');const [gap,setGap]=useState(60);const [manualMode,setManualMode]=useState<'now'|'schedule'>('now');const [manualAt,setManualAt]=useState('');const [msg,setMsg]=useState('');const [busy,setBusy]=useState(false);
 const load=()=>fetch('/api/contacts').then(r=>r.json()).then(d=>Array.isArray(d)&&setRows(d));
 useEffect(()=>{load()},[]);
 async function show(r:Response){const d=await r.json().catch(()=>({}));setMsg(d.message||d.error||'Done.');load();}
 async function add(e:any){e.preventDefault();setBusy(true);await show(await fetch('/api/contacts',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({...f,sendMode:manualMode,sendAt:manualMode==='schedule'?manualAt:''})}));setBusy(false);}
 async function imp(e:any){const file=e.target.files?.[0];if(!file)return;setBusy(true);await show(await fetch('/api/contacts/import',{method:'POST',body:await file.text()}));setBusy(false);}
 async function impSheet(e:any){e.preventDefault();setBusy(true);await show(await fetch('/api/contacts/import',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({sheetUrl})}));setBusy(false);}
 async function send(){
  const imm=rows.filter(r=>r.status==='subscribed'&&!r.campaignQueuedAt&&!r.sendAtError&&(!r.sendAt||new Date(r.sendAt).getTime()<=Date.now())).length;
  const sch=ready-imm-invalidCount;
  if(!confirm(`${imm} client(s) ko abhi bheja jayega aur ${sch} client(s) apne scheduled time par jayenge. Send karein?`))return;
  setBusy(true);await show(await fetch('/api/campaign/send',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({gapSeconds:gap})}));setBusy(false);}
 const ready=rows.filter(r=>r.status==='subscribed'&&!r.campaignQueuedAt).length;
 const invalidCount=rows.filter(r=>r.status==='subscribed'&&!r.campaignQueuedAt&&r.sendAtError).length;
 const fmt=(d:string)=>new Intl.DateTimeFormat('en-GB',{timeZone:'Asia/Karachi',day:'2-digit',month:'short',year:'numeric',hour:'numeric',minute:'2-digit',hour12:true}).format(new Date(d))+' PKT';
 const timing=(r:any)=>r.sendAtError?`⚠ time ghalat hai — ${r.sendAtError}`:(r.sendAt&&new Date(r.sendAt).getTime()>Date.now()?`🕐 Scheduled: ${fmt(r.sendAt)}`:'⚡ Immediate (abhi)');
 return <div className='flex flex-col md:flex-row min-h-screen'><Nav/><main className='flex-1 min-w-0 w-full p-4 sm:p-6 md:p-8 space-y-6'>
  <section className='hero'><span className='chip'>📤 Upload &amp; Send</span><h1 className='mt-3'>Upload your sheet, press Send 👑</h1><p className='mt-2'>Add your client sheet, save your sender settings, then press Send here — emails go out gradually.</p></section>
  <ol className='list-decimal ml-5 space-y-1'>
   <li>Upload a Google Sheet / CSV — columns: <b>name, email, type, send_at</b> (type = welcome / inquiry / review)</li>
   <li><b>send_at</b> mein har customer ke aage likhein kab bhejni hai: <b>now</b> (ya khaali) = foran, ya date-time maslan <b>2026-12-30 18:00</b> (PKT). <b>in 2 days</b> / <b>tomorrow 6pm</b> bhi chalega.</li>
   <li>Save your Sender Name and Sender Email in <Link className='underline font-semibold' href='/settings'>Settings</Link></li>
   <li>Come back here and press <b>Send</b> — emails go out gradually from the queue</li>
  </ol>
  {msg&&<p className='card'>{msg}</p>}
  <section className='card space-y-3 max-w-2xl'><h2 className='font-bold'>1) Google Sheet link</h2>
   <form onSubmit={impSheet} className='flex gap-2'><input className='input flex-1' placeholder='https://docs.google.com/spreadsheets/d/...' value={sheetUrl} onChange={e=>setSheetUrl(e.target.value)}/><button className='btn' disabled={busy}>Import Sheet</button></form>
   <p className='text-sm'>The sheet sharing must be set to: <b>Anyone with the link → Viewer</b>.</p>
   <label className='block'>or upload a CSV file <input type='file' accept='.csv' onChange={imp}/></label>
   <p className='text-sm'>Sample CSV: <code>name,email,type,send_at</code> — maslan <code>Ali,ali@example.com,welcome,now</code> aur <code>Sara,sara@example.com,review,2026-12-30 18:00</code></p>
  </section>
  <section className='card space-y-3 max-w-2xl'><h2 className='font-bold'>2) Add one client manually</h2>
   <form onSubmit={add} className='flex gap-2 flex-wrap'>
    <input className='input' placeholder='Client Name' onChange={e=>setF({...f,name:e.target.value})}/>
    <input className='input' placeholder='Client Email' onChange={e=>setF({...f,email:e.target.value})}/>
    <select className='input' value={f.emailType} onChange={e=>setF({...f,emailType:e.target.value})}>
     <option value='welcome'>Welcome</option><option value='inquiry'>Inquiry / Follow-up</option><option value='review'>Review Request</option></select>
    <label className='flex items-center gap-2'><input type='radio' name='manualMode' checked={manualMode==='now'} onChange={()=>setManualMode('now')}/> Send now</label>
    <label className='flex items-center gap-2 flex-wrap'><input type='radio' name='manualMode' checked={manualMode==='schedule'} onChange={()=>setManualMode('schedule')}/> Schedule
     <input className='input' type='datetime-local' aria-label='Send date and time (PKT)' value={manualAt} disabled={manualMode!=='schedule'} required={manualMode==='schedule'} onChange={e=>setManualAt(e.target.value)}/> <span className='text-sm'>PKT</span></label>
    <button className='btn' disabled={busy}>Add</button></form>
  </section>
  <section className='card space-y-3 max-w-2xl'><h2 className='font-bold'>3) Send</h2>
   <p>Ready clients: <b>{ready}</b> (clients already queued will not be sent again){invalidCount?` — ⚠ ${invalidCount} ka time ghalat hai, wo queue nahi honge`:''}</p>
   <label className='block'>Gap between each email{' '}
    <select className='input' value={gap} onChange={e=>setGap(Number(e.target.value))}>
     <option value={10}>10 seconds</option><option value={30}>30 seconds</option><option value={60}>1 minute</option><option value={300}>5 minutes</option></select></label>
   <p className='text-sm'>Har client apne time par jayega: <b>Immediate</b> walay abhi, <b>Scheduled</b> walay unke diye hue time par. Neeche list mein har client ka time dekh lein.</p>
   <button className='btn text-lg px-8 py-3' disabled={busy||ready-invalidCount===0} onClick={send}>▶ Send Emails</button>
  </section>
  <div className='card'><h2 className='font-bold mb-2'>Clients ({rows.length})</h2>
   {rows.map(r=><p key={r.id} className='py-1 border-b border-slate-100 break-words'>{r.name} — {r.email} — type: {r.emailType} — <b>{timing(r)}</b> — {r.status}{r.campaignQueuedAt?' — queued ✓':' — ready'}</p>)}
  </div>
 </main></div>;}
