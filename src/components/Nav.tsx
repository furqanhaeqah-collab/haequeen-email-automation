'use client';import {useEffect,useState} from 'react';import Link from 'next/link';
import {Mail,Users,Workflow,Settings,LayoutDashboard,Crown,Sparkles,Menu,X,Bot,ShieldCheck} from 'lucide-react';
const LINKS=[['Dashboard','/dashboard',LayoutDashboard],['Upload & Send','/contacts',Users],['Sequences','/sequences',Workflow],['AI Automations','/ai-automations',Bot],['Settings','/settings',Settings]] as const;
export default function Nav(){const [open,setOpen]=useState(false);const [isAdmin,setIsAdmin]=useState(false);
 useEffect(()=>{let live=true;
  fetch('/api/admin/me').then(r=>r.ok?r.json():null).then(d=>{if(live&&d?.isAdmin)setIsAdmin(true);}).catch(()=>{});
  return ()=>{live=false;};
 },[]);
 return <aside className='app-nav w-full md:w-64 md:min-h-screen shrink-0 text-white p-4 md:p-6 space-y-3 pattern'
 style={{background:'linear-gradient(180deg,#000000,#0a1430 55%,#0038b8)'}}>
 <div className='pb-3 md:pb-4 border-b border-white/30 flex items-start justify-between gap-3'>
  <div>
   <h1 className='text-2xl font-bold flex items-center gap-2'><Crown className='text-[#6ea8ff]'/> HaeQueen</h1>
   <p className='text-sm text-blue-100 flex items-center gap-1 mt-1'><Mail size={14}/> Email Automation</p>
  </div>
  <button type='button' aria-label={open?'Close menu':'Open menu'} aria-expanded={open} onClick={()=>setOpen(!open)} className='md:hidden p-2 rounded-xl border border-white/40'>{open?<X size={22}/>:<Menu size={22}/>}</button>
 </div>
 <nav className={`${open?'block':'hidden'} md:block space-y-1`}>
  {LINKS.map(([l,h,I])=><Link key={h} href={h} onClick={()=>setOpen(false)} className='navlink'><I size={18} className='text-[#6ea8ff]'/>{l}</Link>)}
  {isAdmin&&<Link href='/admin/queue' onClick={()=>setOpen(false)} className='navlink'><ShieldCheck size={18} className='text-[#6ea8ff]'/>Admin Queue</Link>}
  <div className='card side-tip mt-6 text-sm hidden md:block'>
   <p className='font-bold flex gap-2 items-center'><Sparkles size={16}/> Simple workflow</p>
   <p className='mt-2 text-blue-100'>Upload your sheet → Save sender settings → Send. Emails go out gradually from the queue.</p>
  </div>
  <p className='text-xs text-blue-200 pt-4 hidden md:block'>👑 HaeQueen · Websites · Shopify · Ads · SEO</p>
 </nav>
</aside>;}
