import Link from 'next/link';
import {Mail,Upload,Settings,Send,BarChart3,Crown,CheckCircle2} from 'lucide-react';
const FEATURES=[
 [Upload,'Sheet upload','Google Sheet or CSV — name, email, type. That is it.'],
 [Settings,'Sender settings','Your name and email, exactly as clients will see them.'],
 [Send,'One Send button','Emails go out gradually from the queue, so they do not look like spam.'],
 [BarChart3,'Simple results','Contacts, sent, open rate and click rate in clear cards.'],
] as const;
export default function Home(){return <main className='max-w-6xl mx-auto p-6 md:p-10 space-y-8'>
 <section className='hero'>
  <span className='chip'><Crown size={14}/> HaeQueen Email Automation</span>
  <h1 className='mt-4 max-w-2xl'>Simple email automation for small businesses 👑</h1>
  <p className='mt-3 max-w-xl'>Welcome, follow-up and review emails without HubSpot-style complexity. Upload your sheet, set your sender, press Send.</p>
  <div className='flex gap-3 mt-6 flex-wrap relative z-10'>
   <Link className='btn btn-gold' href='/register'>Start free</Link>
   <Link className='btn' href='/login'>Login</Link>
  </div>
  <div className='flex gap-2 mt-6 flex-wrap relative z-10'>
   {['Welcome Day 0·2·5','Inquiry 2h·24h','Review 3 days','Unsubscribe auto','Open / click tracking'].map(t=><span key={t} className='chip'><CheckCircle2 size={13}/>{t}</span>)}
  </div>
 </section>
 <section className='grid md:grid-cols-4 gap-4'>
  {FEATURES.map(([I,t,d])=><div key={t} className='card tilt'><span className='icon-badge'><I size={20}/></span>
   <h2 className='font-bold text-lg mt-3'>{t}</h2><p className='text-sm mt-1' style={{fontFamily:'Arial'}}>{d}</p></div>)}
 </section>
 <section className='card pattern flex flex-wrap items-center gap-4 justify-between'>
  <p className='text-lg'><Mail className='inline mr-2'/> Clinics · Stores · Agencies · Local services — plug-and-play for everyone.</p>
  <Link className='btn' href='/register'>Create your workspace</Link>
 </section>
</main>;}
