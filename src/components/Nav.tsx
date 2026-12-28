import Link from 'next/link';
import {Mail,Users,Workflow,Settings,LayoutDashboard,Crown,Sparkles} from 'lucide-react';
const LINKS=[['Dashboard','/dashboard',LayoutDashboard],['Upload & Send','/contacts',Users],['Sequences','/sequences',Workflow],['Settings','/settings',Settings]] as const;
export default function Nav(){return <aside className='w-64 min-h-screen shrink-0 text-white p-6 space-y-3 pattern'
 style={{background:'linear-gradient(180deg,#000000,#0a1430 55%,#0038b8)'}}>
 <div className='pb-4 border-b border-white/30'>
  <h1 className='text-2xl font-bold flex items-center gap-2'><Crown className='text-[#6ea8ff]'/> HaeQueen</h1>
  <p className='text-sm text-blue-100 flex items-center gap-1 mt-1'><Mail size={14}/> Email Automation</p>
 </div>
 {LINKS.map(([l,h,I])=><Link key={h} href={h} className='navlink'><I size={18} className='text-[#6ea8ff]'/>{l}</Link>)}
 <div className='card side-tip mt-6 text-sm'>
  <p className='font-bold flex gap-2 items-center'><Sparkles size={16}/> Simple workflow</p>
  <p className='mt-2 text-blue-100'>Upload your sheet → Save sender settings → Send. Emails go out gradually from the queue.</p>
 </div>
 <p className='text-xs text-blue-200 pt-4'>👑 HaeQueen · Websites · Shopify · Ads · SEO</p>
</aside>;}
