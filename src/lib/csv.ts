import {parseSendTime} from './sendtime';
export type SheetRow={name:string;email:string;phone:string;tags:string;emailType:string;sendAt:Date|null;sendDelayDays:number|null;sendTimingExplicit:boolean;sendAtError:string;sendAtRaw:string};
export function normalizeType(v:string):'welcome'|'inquiry'|'review'{
  const t=(v||'').toLowerCase();
  if(t.includes('review'))return 'review';
  if(t.includes('inquir')||t.includes('follow')||t.includes('cart'))return 'inquiry';
  return 'welcome';
}
// Small RFC4180-style parser: quoted cells, commas and newlines inside quotes.
export function parseCsv(text:string):string[][]{
  const rows:string[][]=[];let row:string[]=[];let cell='';let q=false;
  for(let i=0;i<text.length;i++){const c=text[i];
    if(q){if(c=='"'){if(text[i+1]=='"'){cell+='"';i++;}else q=false;}else cell+=c;}
    else if(c=='"')q=true;
    else if(c==','){row.push(cell);cell='';}
    else if(c=='\n'){row.push(cell);rows.push(row);row=[];cell='';}
    else if(c!='\r')cell+=c;
  }
  if(cell!==''||row.length){row.push(cell);rows.push(row);}
  return rows.filter(r=>r.some(c=>c.trim()!==''));
}
const ALIAS:Record<string,string>={name:'name',client_name:'name','client name':'name',customer:'name',customer_name:'name',
 email:'email',client_email:'email','client email':'email',e_mail:'email',
 phone:'phone',mobile:'phone',whatsapp:'phone',tags:'tags',tag:'tags',
 type:'emailType',email_type:'emailType','email type':'emailType',template:'emailType',sequence:'emailType',
 send_at:'sendAtRaw',sendat:'sendAtRaw','send at':'sendAtRaw',send_time:'sendAtRaw','send time':'sendAtRaw',send_timing:'sendAtRaw','send timing':'sendAtRaw',time:'sendAtRaw',schedule:'sendAtRaw',scheduled_at:'sendAtRaw',timing:'sendAtRaw',
 delay_days:'delayDaysRaw','delay days':'delayDaysRaw',delay:'delayDaysRaw',days_delay:'delayDaysRaw'};
// Convert any spreadsheet cell value (Excel Date, number, rich text, formula) to text.
export function cellToText(v:any):string{
  if(v===null||v===undefined)return '';
  if(v instanceof Date)return v.toISOString();
  if(typeof v==='object'){
    if(v.result!==undefined)return cellToText(v.result);
    if(Array.isArray(v.richText))return v.richText.map((r:any)=>r.text||'').join('');
    if(v.text!==undefined)return String(v.text);
    return '';
  }
  return String(v);
}
export function gridToContacts(grid:any[][]):SheetRow[]{
  const rows=grid.map(r=>r.map(cellToText)).filter(r=>r.some(c=>c.trim()!==''));
  if(rows.length<2)return [];
  const head=rows[0].map(h=>ALIAS[h.trim().toLowerCase()]||h.trim().toLowerCase());
  const out:SheetRow[]=[];
  for(const r of rows.slice(1)){const o:any={};head.forEach((h,i)=>o[h]=(r[i]||'').trim());
    if(!o.email||!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(o.email))continue;
    let t=parseSendTime(o.sendAtRaw||'');
    const delayRaw=(o.delayDaysRaw||'').trim();
    if(delayRaw!==''){
      const d=parseSendTime(delayRaw);
      if(d.error||d.delayDays===null){
        t={date:null,delayDays:null,explicit:true,error:`Invalid delay_days: "${delayRaw}". Please enter a whole number of days from 0 to 365.`};
      }else if(t.explicit&&!t.error&&(t.delayDays!==d.delayDays||t.date)){
        t={date:null,delayDays:null,explicit:true,error:'Both send_time and delay_days are filled with different timings. Please keep only one of them.'};
      }else if(!t.explicit){
        t=d;
      }
    }
    out.push({name:o.name||'',email:o.email.toLowerCase(),phone:o.phone||'',tags:o.tags||'',emailType:normalizeType(o.emailType||''),sendAt:t.date,sendDelayDays:t.delayDays,sendTimingExplicit:t.explicit,sendAtError:t.error||'',sendAtRaw:o.sendAtRaw||delayRaw});}
  return out;
}
export function rowsToContacts(text:string):SheetRow[]{
  return gridToContacts(parseCsv(text));
}
// Turn a Google Sheets share link into its CSV export URL. Sheet must be shared "Anyone with the link".
export function googleSheetCsvUrl(input:string):string|null{
  let u:URL;try{u=new URL(input.trim());}catch{return null;}
  if(u.hostname!=='docs.google.com')return null;
  const m=u.pathname.match(/\/spreadsheets\/d\/([a-zA-Z0-9-_]+)/);if(!m)return null;
  const gid=(u.hash.match(/gid=(\d+)/)||u.search.match(/gid=(\d+)/)||[])[1]||'0';
  return `https://docs.google.com/spreadsheets/d/${m[1]}/export?format=csv&gid=${gid}`;
}
