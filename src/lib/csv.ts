import {parseSendTime} from './sendtime';
export type SheetRow={name:string;email:string;phone:string;tags:string;emailType:string;sendAt:Date|null;sendAtError:string;sendAtRaw:string};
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
 send_at:'sendAtRaw',sendat:'sendAtRaw','send at':'sendAtRaw',send_time:'sendAtRaw','send time':'sendAtRaw',time:'sendAtRaw',schedule:'sendAtRaw',scheduled_at:'sendAtRaw','kab bhejni hai':'sendAtRaw',timing:'sendAtRaw'};
export function rowsToContacts(text:string):SheetRow[]{
  const rows=parseCsv(text);if(rows.length<2)return [];
  const head=rows[0].map(h=>ALIAS[h.trim().toLowerCase()]||h.trim().toLowerCase());
  const out:SheetRow[]=[];
  for(const r of rows.slice(1)){const o:any={};head.forEach((h,i)=>o[h]=(r[i]||'').trim());
    if(!o.email||!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(o.email))continue;
    const t=parseSendTime(o.sendAtRaw||'');out.push({name:o.name||'',email:o.email.toLowerCase(),phone:o.phone||'',tags:o.tags||'',emailType:normalizeType(o.emailType||''),sendAt:t.date,sendAtError:t.error||'',sendAtRaw:o.sendAtRaw||''});}
  return out;
}
// Turn a Google Sheets share link into its CSV export URL. Sheet must be shared "Anyone with the link".
export function googleSheetCsvUrl(input:string):string|null{
  let u:URL;try{u=new URL(input.trim());}catch{return null;}
  if(u.hostname!=='docs.google.com')return null;
  const m=u.pathname.match(/\/spreadsheets\/d\/([a-zA-Z0-9-_]+)/);if(!m)return null;
  const gid=(u.hash.match(/gid=(\d+)/)||u.search.match(/gid=(\d+)/)||[])[1]||'0';
  return `https://docs.google.com/spreadsheets/d/${m[1]}/export?format=csv&gid=${gid}`;
}
