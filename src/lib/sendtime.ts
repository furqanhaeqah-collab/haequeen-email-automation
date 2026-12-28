// Per-customer send timing. Naive date-times are read as Pakistan time (PKT, UTC+5).
const PKT_OFFSET_MS = 5 * 60 * 60 * 1000;
export type ParsedSendTime = { date: Date | null; delayDays: number | null; explicit: boolean; error?: string };

function pktToUtc(y:number,mo:number,d:number,h:number,mi:number){
  return new Date(Date.UTC(y,mo-1,d,h,mi) - PKT_OFFSET_MS);
}
function valid(y:number,mo:number,d:number,h:number,mi:number){
  return mo>=1&&mo<=12&&d>=1&&d<=31&&h>=0&&h<=23&&mi>=0&&mi<=59;
}
const MONTHS:Record<string,number>={jan:1,feb:2,mar:3,apr:4,may:5,jun:6,jul:7,aug:8,sep:9,oct:10,nov:11,dec:12};

export function parseSendTime(raw:any, now=new Date()):ParsedSendTime{
  const v=String(raw??'').trim();
  if(!v) return {date:null,delayDays:null,explicit:false};
  const low=v.toLowerCase();
  if(['now','immediate','immediately','foran','abhi','asap','today now','send immediately','0','0 days','after 0 days'].includes(low)) return {date:null,delayDays:0,explicit:true};
  // Relative: "in 2 days", "3 hours later", "2 din baad", "30 minutes"
  const rel=low.match(/(?:after\s+|in\s+)?(\d+)\s*(minute|min|hour|hr|day|din|ghanta|ghante)s?(?:\s+(?:later|baad))?/);
  if(rel && /^(after\s+|in\s+)?\d+\s*(minute|min|hour|hr|day|din|ghanta|ghante)s?(\s+(later|baad))?$/.test(low)){
    const n=Number(rel[1]); const unit=rel[2];
    if(unit==='day'||unit==='din'){
      if(n>365) return {date:null,delayDays:null,explicit:true,error:`Delay is too large: \"${v}\". Please use 0 to 365 days.`};
      return {date:null,delayDays:n,explicit:true};
    }
    const ms=unit.startsWith('min')?n*60000:n*3600000;
    return {date:new Date(now.getTime()+ms),delayDays:null,explicit:true};
  }
  if(/^\d+$/.test(low)){
    const n=Number(low);
    if(n>365) return {date:null,delayDays:null,explicit:true,error:`Delay is too large: \"${v}\". Please use 0 to 365 days.`};
    return {date:null,delayDays:n,explicit:true};
  }
  if(low.startsWith('tomorrow')||low.startsWith('kal')){
    const t=low.match(/(\d{1,2})(?::(\d{2}))?\s*(am|pm)?/);
    let h=t?Number(t[1]):9; const mi=t&&t[2]?Number(t[2]):0;
    if(t?.[3]==='pm'&&h<12)h+=12; if(t?.[3]==='am'&&h===12)h=0;
    const pktNow=new Date(now.getTime()+PKT_OFFSET_MS);
    return {date:pktToUtc(pktNow.getUTCFullYear(),pktNow.getUTCMonth()+1,pktNow.getUTCDate()+1,h,mi),delayDays:null,explicit:true};
  }
  // ISO with timezone: trust as-is
  if(/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}(:\d{2})?(Z|[+-]\d{2}:?\d{2})$/.test(v)){
    const d=new Date(v); if(!isNaN(d.getTime())) return {date:d,delayDays:null,explicit:true};
  }
  let m=v.match(/^(\d{4})-(\d{1,2})-(\d{1,2})[ T](\d{1,2}):(\d{2})(?::\d{2})?\s*(am|pm)?$/i)
      || v.match(/^(\d{4})-(\d{1,2})-(\d{1,2})$/);
  if(m){const y=+m[1],mo=+m[2],d=+m[3];let h=m[4]?+m[4]:9,mi=m[5]?+m[5]:0;
    if(m[6]?.toLowerCase()==='pm'&&h<12)h+=12; if(m[6]?.toLowerCase()==='am'&&h===12)h=0;
    if(valid(y,mo,d,h,mi)) return {date:pktToUtc(y,mo,d,h,mi),delayDays:null,explicit:true};}
  // DD/MM/YYYY or DD-MM-YYYY with optional time
  m=v.match(/^(\d{1,2})[\/\-](\d{1,2})[\/\-](\d{4})(?:[ ,]+(\d{1,2}):(\d{2})\s*(am|pm)?)?$/i);
  if(m){const d=+m[1],mo=+m[2],y=+m[3];let h=m[4]?+m[4]:9,mi=m[5]?+m[5]:0;
    if(m[6]?.toLowerCase()==='pm'&&h<12)h+=12; if(m[6]?.toLowerCase()==='am'&&h===12)h=0;
    if(valid(y,mo,d,h,mi)) return {date:pktToUtc(y,mo,d,h,mi),delayDays:null,explicit:true};}
  // 29 Dec 2026 6:00 PM / Dec 29, 2026 18:00
  m=v.match(/^(\d{1,2})\s+([A-Za-z]{3,9})\.?\s+(\d{4})(?:[ ,]+(\d{1,2}):(\d{2})\s*(am|pm)?)?$/i);
  if(m&&MONTHS[m[2].slice(0,3).toLowerCase()]){const d=+m[1],mo=MONTHS[m[2].slice(0,3).toLowerCase()],y=+m[3];let h=m[4]?+m[4]:9,mi=m[5]?+m[5]:0;
    if(m[6]?.toLowerCase()==='pm'&&h<12)h+=12; if(m[6]?.toLowerCase()==='am'&&h===12)h=0;
    if(valid(y,mo,d,h,mi)) return {date:pktToUtc(y,mo,d,h,mi),delayDays:null,explicit:true};}
  m=v.match(/^([A-Za-z]{3,9})\.?\s+(\d{1,2}),?\s+(\d{4})(?:[ ,]+(\d{1,2}):(\d{2})\s*(am|pm)?)?$/i);
  if(m&&MONTHS[m[1].slice(0,3).toLowerCase()]){const mo=MONTHS[m[1].slice(0,3).toLowerCase()],d=+m[2],y=+m[3];let h=m[4]?+m[4]:9,mi=m[5]?+m[5]:0;
    if(m[6]?.toLowerCase()==='pm'&&h<12)h+=12; if(m[6]?.toLowerCase()==='am'&&h===12)h=0;
    if(valid(y,mo,d,h,mi)) return {date:pktToUtc(y,mo,d,h,mi),delayDays:null,explicit:true};}
  // Time only: today PKT, tomorrow if already past
  m=v.match(/^(\d{1,2}):(\d{2})\s*(am|pm)?$/i);
  if(m){let h=+m[1];const mi=+m[2];
    if(m[3]?.toLowerCase()==='pm'&&h<12)h+=12; if(m[3]?.toLowerCase()==='am'&&h===12)h=0;
    if(valid(2026,1,1,h,mi)){const pktNow=new Date(now.getTime()+PKT_OFFSET_MS);
      let d=pktToUtc(pktNow.getUTCFullYear(),pktNow.getUTCMonth()+1,pktNow.getUTCDate(),h,mi);
      if(d.getTime()<=now.getTime()) d=new Date(d.getTime()+86400000);
      return {date:d,delayDays:null,explicit:true};}}
  return {date:null,delayDays:null,explicit:true,error:`Send time not understood: "${v}". Use Immediately, After 3 days, a number of days (0-365), or a date-time such as 2026-12-30 18:00.`};
}
export function formatPkt(d:Date|string){
  return new Intl.DateTimeFormat('en-GB',{timeZone:'Asia/Karachi',day:'2-digit',month:'short',year:'numeric',hour:'numeric',minute:'2-digit',hour12:true}).format(new Date(d))+' PKT';
}
