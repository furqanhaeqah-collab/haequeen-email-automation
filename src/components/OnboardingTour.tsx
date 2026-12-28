'use client';import {useEffect,useState} from 'react';
const STEPS=[
 {title:'👋 Welcome to HaeQueen Email',body:'This is your Dashboard. You can see your contacts, emails sent, open rate, click rate and pending queue here.',color:'#0052ff'},
 {title:'⚙️ Step 1: Sender Settings',body:'Open Settings from the side menu and save your Sender Name and Sender Email. This is the name and email your clients will see.',color:'#0038b8'},
 {title:'📤 Step 2: Upload & Send',body:'Open Upload & Send, add your Google Sheet link or CSV file with name, email and type columns, then press Send.',color:'#0a0a0f'},
 {title:'⏰ Step 3: Choose when to send',body:'On Upload & Send you can choose Send immediately, or Send with delay and type how many days to wait. Emails still go out gradually, one by one.',color:'#0052ff'},
 {title:'🔁 Step 4: Sequences',body:'Open Sequences to see your ready-made Welcome, Inquiry and Review emails. You can turn any sequence ON or OFF.',color:'#0038b8'},
 {title:'👑 You are ready!',body:'Save your sender settings, upload your sheet, choose your timing and press Send. That is all you need to start.',color:'#0a0a0f'},
];
export default function OnboardingTour({workspaceId,guideSeen}:{workspaceId:string,guideSeen?:boolean}){
 const [open,setOpen]=useState(false);const [step,setStep]=useState(0);
 const doneKey='haequeen-tour-done-'+workspaceId;
 useEffect(()=>{try{
   // Show once, right after registering. Never on later logins:
   // requires the just-registered flag AND no guideSeen record in the DB.
   if(guideSeen||localStorage.getItem(doneKey))return;
   const pending=localStorage.getItem('haequeen-tour-pending');
   if(pending===workspaceId)setOpen(true);
 }catch{}},[doneKey,workspaceId,guideSeen]);
 function close(){fetch('/api/auth/guide-seen',{method:'POST'}).catch(()=>{});try{localStorage.setItem(doneKey,'1');if(localStorage.getItem('haequeen-tour-pending')===workspaceId)localStorage.removeItem('haequeen-tour-pending');}catch{}setOpen(false);}
 if(!open)return null;
 const s=STEPS[step];const last=step===STEPS.length-1;
 return <div role='dialog' aria-modal='true' aria-label='Getting started guide' className='fixed inset-0 z-50 flex items-end sm:items-center justify-center p-4' style={{background:'rgba(5,10,30,.55)'}}>
  <div className='w-full max-w-md rounded-3xl p-6 shadow-2xl' style={{background:'rgba(255,255,255,.92)',backdropFilter:'blur(6px)',border:`3px solid ${s.color}`}}>
   <p className='text-xs font-bold tracking-wide' style={{color:s.color,fontFamily:'Arial'}}>GETTING STARTED · {step+1} OF {STEPS.length}</p>
   <h2 className='text-2xl font-bold mt-2' style={{color:s.color}}>{s.title}</h2>
   <p className='mt-3' style={{fontFamily:'Arial',color:'#1e293b'}}>{s.body}</p>
   <div className='flex gap-2 mt-5'>{STEPS.map((_,i)=><span key={i} className='h-2 flex-1 rounded-full' style={{background:i<=step?s.color:'#dbe6ff'}}/>)}</div>
   <div className='flex items-center justify-between gap-3 mt-6 flex-wrap'>
    <button type='button' onClick={close} className='underline font-semibold' style={{fontFamily:'Arial',color:'#475569'}}>Skip</button>
    <div className='flex gap-2'>
     {step>0&&<button type='button' onClick={()=>setStep(step-1)} className='btn' style={{background:'#fff',color:'#0a0a0f'}}>Back</button>}
     <button type='button' onClick={()=>last?close():setStep(step+1)} className='btn btn-gold'>{last?'Finish ✓':'Next →'}</button>
    </div>
   </div>
  </div>
 </div>;}
