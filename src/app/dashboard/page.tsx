import {redirect} from 'next/navigation';import Link from 'next/link';import Nav from '@/components/Nav';import OnboardingTour from '@/components/OnboardingTour';import {db} from '@/lib/db';import {getSession} from '@/lib/auth';import {isEmailVerified} from '@/lib/verify';import VerifyBanner from '@/components/VerifyBanner';
import {Users,Send,Eye,MousePointerClick,Clock,Upload,Settings,Sparkles} from 'lucide-react';
export default async function Page(){const s=await getSession();if(!s)redirect('/login');
 const [ws,contacts,sent,opened,clicked,pending,recent,queue]=await Promise.all([
  db.workspace.findUnique({where:{id:s.workspaceId}}),
  db.contact.count({where:{workspaceId:s.workspaceId}}),
  db.scheduledEmail.count({where:{workspaceId:s.workspaceId,status:'sent'}}),
  db.scheduledEmail.count({where:{workspaceId:s.workspaceId,openedAt:{not:null}}}),
  db.scheduledEmail.count({where:{workspaceId:s.workspaceId,clickedAt:{not:null}}}),
  db.scheduledEmail.count({where:{workspaceId:s.workspaceId,status:'pending'}}),
  db.contact.findMany({where:{workspaceId:s.workspaceId},orderBy:{createdAt:'desc'},take:5}),
  db.scheduledEmail.findMany({where:{workspaceId:s.workspaceId},orderBy:{createdAt:'desc'},take:5,include:{contact:true}})]);
 const me=await db.user.findUnique({where:{id:s.userId}});const verified=me?await isEmailVerified(me):true;
 const pct=(n:number)=>sent?Math.round(n/sent*100)+'%':'0%';
 const stats=[[Users,'Contacts',contacts],[Send,'Emails sent',sent],[Eye,'Open rate',pct(opened)],[MousePointerClick,'Click rate',pct(clicked)],[Clock,'Pending queue',pending]] as const;
 return <div className='flex flex-col md:flex-row min-h-screen'><OnboardingTour workspaceId={s.workspaceId} guideSeen={!!me?.guideSeenAt}/><Nav/><main className='flex-1 min-w-0 w-full p-4 sm:p-6 md:p-8 space-y-6'>{!verified&&<VerifyBanner email={me?.email||''}/>}
  <section className='hero'>
   <span className='chip'><Sparkles size={14}/> {ws?.businessName||ws?.name||'Your business'}</span>
   <h1 className='mt-3'>Welcome, {ws?.businessName||'Queen'} 👑</h1>
   <p className='mt-2 max-w-xl'>Your email activity at a glance. Upload your sheet, check your sender, press Send — the queue handles the rest.</p>
   <div className='flex gap-3 mt-5 flex-wrap relative z-10'>
    <Link className='btn btn-gold' href='/contacts'><Upload size={16}/> Upload &amp; Send</Link>
    <Link className='btn' href='/settings'><Settings size={16}/> Sender Settings</Link>
   </div>
  </section>
  <section className='grid md:grid-cols-5 gap-4'>
   {stats.map(([I,l,v])=><div key={l} className='card tilt'><span className='icon-badge'><I size={18}/></span>
    <p className='text-sm mt-3' style={{fontFamily:'Arial'}}>{l}</p><p className='stat-num mt-1'>{v}</p></div>)}
  </section>
  <section className='grid md:grid-cols-3 gap-4'>
   {[['1','Sheet upload','Google Sheet / CSV with name, email, type'],
     ['2','Save sender','The name and email clients will see'],
     ['3','Press Send','Emails go out gradually with a gap']].map(([n,t,d])=>
    <div key={n} className='card tilt flex gap-3'><span className='step-dot'>{n}</span><div><h2 className='font-bold'>{t}</h2><p className='text-sm' style={{fontFamily:'Arial'}}>{d}</p></div></div>)}
  </section>
  <section className='grid md:grid-cols-2 gap-4'>
   <div className='card'><h2 className='font-bold text-lg mb-3'>Recent clients</h2>
    {recent.length?recent.map((c:any)=><p key={c.id} className='py-1' style={{fontFamily:'Arial'}}>{c.name||'—'} · {c.email} · <b>{c.emailType}</b></p>):<p style={{fontFamily:'Arial'}}>No clients yet — upload your first sheet 👑</p>}
   </div>
   <div className='card'><h2 className='font-bold text-lg mb-3'>Latest emails</h2>
    {queue.length?queue.map((e:any)=><p key={e.id} className='py-1' style={{fontFamily:'Arial'}}>{e.contact.email} · {e.status} · {e.subject}</p>):<p style={{fontFamily:'Arial'}}>The queue is empty — emails will appear here after you press Send.</p>}
   </div>
  </section>
 </main></div>;}
