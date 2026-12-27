import Link from 'next/link';
import {Mail,Users,Workflow,Settings,LayoutDashboard,Crown,Sparkles} from 'lucide-react';
const LINKS=[['Dashboard','/dashboard',LayoutDashboard],['Upload & Send','/contacts',Users],['Sequences','/sequences',Workflow],['Settings','/settings',Settings]] as const;
export default function Nav(){return <aside className='w-64 min-h-screen shrink-0 text-[#fff3d6] p-6 space-y-3 pattern'
 style={{background:'linear-gradient(180deg,#1d0a1a,#2b1026 55%,#4a1e42)'}}>
 <div className='pb-4 border-b border-[#c9a24b66]'>
  <h1 className='text-2xl font-bold flex items-center gap-2'><Crown className='text-[#e8cf8f]'/> HaeQueen</h1>
  <p className='text-sm text-[#f0dfba] flex items-center gap-1 mt-1'><Mail size={14}/> Email Automation</p>
 </div>
 {LINKS.map(([l,h,I])=><Link key={h} href={h} className='navlink'><I size={18} className='text-[#e8cf8f]'/>{l}</Link>)}
 <div className='card !bg-[#ffffff14] mt-6 text-sm' style={{color:'#fff3d6'}}>
  <p className='font-bold flex gap-2 items-center'><Sparkles size={16}/> Simple workflow</p>
  <p className='mt-2 text-[#f0dfba]'>Sheet upload → Sender settings save → Send. Emails ahista ahista queue se jayengi.</p>
 </div>
 <p className='text-xs text-[#cbb7a6] pt-4'>👑 HaeQueen · Websites · Shopify · Ads · SEO</p>
</aside>;}
