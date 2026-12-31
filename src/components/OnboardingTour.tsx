'use client';import {useEffect,useState} from 'react';
const STEPS=[
 {title:'Welcome',body:'This tool sends emails to your clients for you. This short guide shows you the first steps.',color:'#0052ff'},
 {title:'Step 1: Connect your email',body:'First, connect your Gmail. Your emails will go from your own Gmail address. It takes about 2 minutes.',color:'#0038b8',action:'Click here to connect your email',href:'/settings?setup=gmail#connect-gmail'},
 {title:'Step 2: Add your clients',body:'Go to Upload and Send. Add your client list with a sheet, or add one client at a time.',color:'#0a0a0f'},
 {title:'Step 3: Choose the time',body:'Send now, or wait some days. You can choose a time for each client in your sheet.',color:'#0052ff'},
 {title:'Step 4: Ready emails',body:'We made welcome, follow-up and review emails for you. You can turn each one on or off.',color:'#0038b8'},
 {title:'You are ready',body:'Connect your email, add your clients, then press Send. That is all.',color:'#0a0a0f'},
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
   {(s as any).action&&<button type='button' onClick={()=>{close();location.href=(s as any).href;}} className='btn btn-gold w-full justify-center mt-4'>{(s as any).action}</button>}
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
