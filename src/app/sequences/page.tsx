'use client';import {useEffect,useState} from 'react';import Nav from '@/components/Nav';
import {Workflow,HeartHandshake,MessageCircle,Star,Clock} from 'lucide-react';
const ICONS:any={welcome:HeartHandshake,inquiry:MessageCircle,review:Star};
const DESC:any={welcome:'A warm welcome for new clients — Day 0, Day 2, Day 5.',inquiry:'Inquiry / cart follow-up — after 2 hours, then 24 hours.',review:'Politely ask for a review 3 days after the service.'};
export default function Page(){const [rows,setRows]=useState<any[]>([]);
 const load=()=>fetch('/api/sequences').then(r=>r.json()).then(d=>Array.isArray(d)&&setRows(d));
 useEffect(()=>{load()},[]);
 async function toggle(r:any){await fetch('/api/sequences',{method:'PATCH',headers:{'Content-Type':'application/json'},body:JSON.stringify({id:r.id,enabled:!r.enabled})});load();}
 return <div className='flex flex-col md:flex-row min-h-screen'><Nav/><main className='flex-1 min-w-0 w-full p-4 sm:p-6 md:p-8 space-y-6'>
  <section className='hero'><span className='chip'><Workflow size={14}/> Email Sequences</span>
   <h1 className='mt-3'>Three ready-made sequences 👑</h1>
   <p className='mt-2'>Each client receives the sequence matching the <b>type</b> in your sheet. Turn OFF any sequence you do not want to use.</p></section>
  <div className='grid md:grid-cols-3 gap-4'>{rows.map(r=>{const I=ICONS[r.type]||Workflow;return <div key={r.id} className='card tilt'>
   <span className='icon-badge'><I size={20}/></span>
   <h2 className='font-bold text-xl mt-3'>{r.name}</h2>
   <p className='text-sm mt-1' style={{fontFamily:'Arial'}}>{DESC[r.type]}</p>
   {r.steps.map((s:any)=><div key={s.id} className='mt-3 p-3 rounded-xl' style={{background:'#e8f0ff',fontFamily:'Arial'}}>
    <p className='text-xs flex items-center gap-1'><Clock size={12}/> Step {s.stepOrder} · {s.delayMinutes>=1440?Math.round(s.delayMinutes/1440)+' days later':s.delayMinutes>=60?Math.round(s.delayMinutes/60)+' hours later':s.delayMinutes+' minutes later'}</p>
    <p className='font-bold text-sm mt-1'>{s.subject}</p><p className='text-sm'>{s.body}</p></div>)}
   <button className={'btn mt-4 '+(r.enabled?'btn-gold':'')} onClick={()=>toggle(r)}>{r.enabled?'● ON — turn OFF':'○ OFF — turn ON'}</button>
  </div>;})}</div>
 </main></div>;}
