import {redirect} from 'next/navigation';import Link from 'next/link';import Nav from '@/components/Nav';
import {getSession} from '@/lib/auth';import {getAdminUser,getAdminQueue} from '@/lib/admin';
import {Clock,Send,AlertTriangle,Users,RefreshCw,ShieldCheck,Mail,Check,X} from 'lucide-react';

// Read-only admin queue. Only the site owner can open this page.
// Signed-out users go to login. Other clients go back to their dashboard.
export default async function Page({searchParams}:{searchParams?:{status?:string}}){
 const s=await getSession();if(!s)redirect('/login');
 const admin=await getAdminUser();if(!admin)redirect('/dashboard');
 const status=String(searchParams?.status||'');
 const data=await getAdminQueue(status);
 const filters=[['All',''],['Waiting','pending'],['Sent','sent'],['Failed','failed'],['Skipped','skipped']] as const;
 const cards=[
  [Clock,'Waiting',data.counts.pending],
  [Send,'Sent',data.counts.sent],
  [AlertTriangle,'Failed',data.counts.failed],
  [Users,'Clients',data.workspaces],
 ] as const;
 return <div className='flex flex-col md:flex-row min-h-screen'><Nav/>
 <main className='flex-1 min-w-0 w-full p-4 sm:p-6 md:p-8 space-y-6'>
  <section className='hero'>
   <span className='chip'><ShieldCheck size={14}/> Only for you</span>
   <h1 className='mt-3'>Admin Queue</h1>
   <p className='mt-2 max-w-xl'>See every client email in one place. This page is read-only. It cannot send, change or delete anything.</p>
   <div className='flex gap-3 mt-5 flex-wrap relative z-10'>
    <Link className='btn btn-gold' href={status?`/admin/queue?status=${status}`:'/admin/queue'}><RefreshCw size={16}/> Refresh</Link>
   </div>
  </section>

  <section className='grid grid-cols-2 md:grid-cols-4 gap-4'>
   {cards.map(([I,l,v])=><div key={l} className='card tilt'><span className='icon-badge'><I size={18}/></span>
    <p className='text-sm mt-3'>{l}</p><p className='stat-num mt-1'>{v}</p></div>)}
  </section>

  <section className='card pop-in'>
   <div className='flex flex-wrap items-center justify-between gap-3'>
    <h2 className='font-bold text-lg flex items-center gap-2'><Mail size={18}/> Client emails</h2>
    <span className='text-sm font-bold' style={{color:'var(--blue2)'}}>Showing {data.shown} of {data.counts.total}</span>
   </div>
   <div className='flex flex-wrap gap-2 mt-4'>
    {filters.map(([label,value])=><Link key={label}
      href={value?`/admin/queue?status=${value}`:'/admin/queue'}
      className='btn'
      style={status===value?{background:'#0052ff',color:'#fff'}:undefined}>{label}</Link>)}
   </div>

   {data.emails.length===0?
    <div className='empty-state mt-5'><span className='icon-badge'><Mail size={18}/></span>
     <p className='font-bold' style={{color:'var(--ink)'}}>No emails here</p>
     <p className='text-sm'>When clients queue emails, they will appear here.</p></div>:
    <div className='mt-5 space-y-3'>
     {data.emails.map((e:any)=><article key={e.id} className='card tilt' style={{padding:'16px'}}>
      <div className='flex flex-wrap items-start justify-between gap-3'>
       <div className='min-w-0'>
        <p className='font-bold break-words'>{e.subject||'No subject'}</p>
        <p className='text-sm mt-1'>Client: <b>{e.clientName}</b> · {e.clientEmailMasked}</p>
        <p className='text-sm'>To: {e.recipientName} · {e.recipientMasked}</p>
       </div>
       <span className='chip' style={e.status==='failed'?{background:'#fee2e2',color:'#991b1b'}:e.status==='sent'?{background:'#dcfce7',color:'#166534'}:undefined}>
        {e.status==='pending'?'Waiting':e.status}
       </span>
      </div>
      <div className='grid sm:grid-cols-2 lg:grid-cols-4 gap-3 mt-4 text-sm'>
       <p><b>Send time</b><br/>{e.duePkt}</p>
       <p><b>Sent time</b><br/>{e.sentPkt}</p>
       <p><b>Gmail connected?</b><br/>
        {e.gmailConnected?
         <span className='inline-flex items-center gap-1 font-bold' style={{color:'#166534'}}><Check size={15}/> Yes · {e.gmailMasked}</span>:
         <span className='inline-flex items-center gap-1 font-bold' style={{color:'#991b1b'}}><X size={15}/> No</span>}
       </p>
       <p><b>Tries</b><br/>{e.attempts}</p>
      </div>
      <p className='text-sm mt-3'><b>Reason:</b> {e.reason}</p>
     </article>)}
    </div>}
   <p className='text-sm mt-5' style={{color:'var(--muted)'}}>Email addresses are partly hidden. Passwords and secret keys are never shown here.</p>
  </section>
 </main></div>;
}
