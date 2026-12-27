'use client';import {useEffect,useState} from 'react';import Link from 'next/link';import Nav from '@/components/Nav';
export default function Page(){
 const [rows,setRows]=useState<any[]>([]);const [f,setF]=useState<any>({emailType:'welcome'});
 const [sheetUrl,setSheetUrl]=useState('');const [gap,setGap]=useState(60);const [msg,setMsg]=useState('');const [busy,setBusy]=useState(false);
 const load=()=>fetch('/api/contacts').then(r=>r.json()).then(d=>Array.isArray(d)&&setRows(d));
 useEffect(()=>{load()},[]);
 async function show(r:Response){const d=await r.json().catch(()=>({}));setMsg(d.message||d.error||'Ho gaya.');load();}
 async function add(e:any){e.preventDefault();setBusy(true);await show(await fetch('/api/contacts',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(f)}));setBusy(false);}
 async function imp(e:any){const file=e.target.files?.[0];if(!file)return;setBusy(true);await show(await fetch('/api/contacts/import',{method:'POST',body:await file.text()}));setBusy(false);}
 async function impSheet(e:any){e.preventDefault();setBusy(true);await show(await fetch('/api/contacts/import',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({sheetUrl})}));setBusy(false);}
 async function send(){if(!confirm('Sab ready clients ko emails queue mein lag jayengi, ahista ahista jayengi. Send karein?'))return;
  setBusy(true);await show(await fetch('/api/campaign/send',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({gapSeconds:gap})}));setBusy(false);}
 const ready=rows.filter(r=>r.status==='subscribed'&&!r.campaignQueuedAt).length;
 return <div className='flex'><Nav/><main className='flex-1 p-8 space-y-6'>
  <section className='hero'><span className='chip'>📤 Upload &amp; Send</span><h1 className='mt-3'>Sheet upload karein, Send dabayein 👑</h1><p className='mt-2'>Clients ki sheet lagayein, sender settings save karein, phir yahan se Send — emails ahista ahista jayengi.</p></section>
  <ol className='list-decimal ml-5 space-y-1'>
   <li>Google Sheet / CSV upload karein — columns: <b>name, email, type</b> (type = welcome / inquiry / review)</li>
   <li><Link className='underline font-semibold' href='/settings'>Settings</Link> mein Sender Name + Sender Email save karein</li>
   <li>Wapas yahan aa kar <b>Send</b> dabayein — emails ahista ahista queue se jayengi</li>
  </ol>
  {msg&&<p className='card'>{msg}</p>}
  <section className='card space-y-3 max-w-2xl'><h2 className='font-bold'>1) Google Sheet link</h2>
   <form onSubmit={impSheet} className='flex gap-2'><input className='input flex-1' placeholder='https://docs.google.com/spreadsheets/d/...' value={sheetUrl} onChange={e=>setSheetUrl(e.target.value)}/><button className='btn' disabled={busy}>Import Sheet</button></form>
   <p className='text-sm'>Sheet ki Share setting: <b>Anyone with the link → Viewer</b> honi chahiye.</p>
   <label className='block'>ya CSV file upload karein <input type='file' accept='.csv' onChange={imp}/></label>
   <p className='text-sm'>Sample CSV: <code>name,email,type</code> phir har line mein <code>Ali,ali@example.com,welcome</code></p>
  </section>
  <section className='card space-y-3 max-w-2xl'><h2 className='font-bold'>2) Ek client manually add karein</h2>
   <form onSubmit={add} className='flex gap-2 flex-wrap'>
    <input className='input' placeholder='Client Name' onChange={e=>setF({...f,name:e.target.value})}/>
    <input className='input' placeholder='Client Email' onChange={e=>setF({...f,email:e.target.value})}/>
    <select className='input' value={f.emailType} onChange={e=>setF({...f,emailType:e.target.value})}>
     <option value='welcome'>Welcome</option><option value='inquiry'>Inquiry / Follow-up</option><option value='review'>Review Request</option></select>
    <button className='btn' disabled={busy}>Add</button></form>
  </section>
  <section className='card space-y-3 max-w-2xl'><h2 className='font-bold'>3) Send</h2>
   <p>Ready clients: <b>{ready}</b> (jo pehle queue ho chuke, dobara nahi jayenge)</p>
   <label className='block'>Har email ke darmiyan gap{' '}
    <select className='input' value={gap} onChange={e=>setGap(Number(e.target.value))}>
     <option value={10}>10 second</option><option value={30}>30 second</option><option value={60}>1 minute</option><option value={300}>5 minute</option></select></label>
   <button className='btn text-lg px-8 py-3' disabled={busy||ready===0} onClick={send}>▶ Send Emails</button>
  </section>
  <div className='card'><h2 className='font-bold mb-2'>Clients ({rows.length})</h2>
   {rows.map(r=><p key={r.id}>{r.name} — {r.email} — type: {r.emailType} — {r.status}{r.campaignQueuedAt?' — queued ✓':' — ready'}</p>)}
  </div>
 </main></div>;}
