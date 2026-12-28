import {NextResponse} from 'next/server';import {db} from '@/lib/db';import {getSession} from '@/lib/auth';import {rowsToContacts,gridToContacts,googleSheetCsvUrl,SheetRow} from '@/lib/csv';import {parseXlsxToGrid} from '@/lib/sampleSheet';
export const runtime='nodejs';
export async function POST(req:Request){const s=await getSession();if(!s)return NextResponse.json({error:'Unauthorized'},{status:401});
 let rows:SheetRow[]=[];
 const ct=req.headers.get('content-type')||'';
 const fileName=(req.headers.get('x-file-name')||'').toLowerCase();
 if(ct.includes('application/json')){
   const b=await req.json().catch(()=>({}));
   const url=googleSheetCsvUrl(b.sheetUrl||'');
   if(!url)return NextResponse.json({error:'Please enter a valid Google Sheet link (docs.google.com/spreadsheets/...)'},{status:400});
   const r=await fetch(url,{redirect:'follow'});
   if(!r.ok)return NextResponse.json({error:'The sheet could not be opened. Set sharing to "Anyone with the link".'},{status:400});
   const text=await r.text();
   if(text.trimStart().startsWith('<'))return NextResponse.json({error:'The sheet is not public. Share it as: Anyone with the link -> Viewer.'},{status:400});
   rows=rowsToContacts(text);
 } else {
   const buf=await req.arrayBuffer();
   const bytes=new Uint8Array(buf);
   const isXlsx=fileName.endsWith('.xlsx')||ct.includes('spreadsheetml')||(bytes[0]===0x50&&bytes[1]===0x4b);
   if(isXlsx){
     try{rows=gridToContacts(await parseXlsxToGrid(buf));}
     catch{return NextResponse.json({error:'This Excel file could not be read. Please upload the sample .xlsx sheet or a CSV file.'},{status:400});}
   } else rows=rowsToContacts(new TextDecoder().decode(buf));
 }
 if(!rows.length)return NextResponse.json({error:'No valid rows found. Columns must be: name, email, type, send_time, delay_days. Download the sample sheet to see the format.'},{status:400});
 let imported=0,timed=0;const warnings:string[]=[];
 for(const row of rows){
  const timing={sendAt:row.sendAt,sendDelayDays:row.sendDelayDays,sendTimingExplicit:row.sendTimingExplicit,sendAtError:row.sendAtError};
  await db.contact.upsert({where:{workspaceId_email:{workspaceId:s.workspaceId,email:row.email}},
   update:{name:row.name,phone:row.phone,tags:row.tags,emailType:row.emailType,campaignQueuedAt:null,...timing},
   create:{workspaceId:s.workspaceId,email:row.email,name:row.name,phone:row.phone,tags:row.tags,emailType:row.emailType,...timing}});
  imported++;if(row.sendTimingExplicit&&!row.sendAtError)timed++;if(row.sendAtError)warnings.push(`${row.email}: ${row.sendAtError}`);}
 const warn=warnings.length?` ${warnings.length} row(s) have an invalid send time and will not be queued until fixed: ${warnings.join(' | ')}`:'';
 return NextResponse.json({imported,timed,warnings,message:`${imported} clients uploaded (${timed} with their own send time, ${imported-timed-warnings.length} using the default timing). Check each client's timing in the list below, then press Send.${warn}`});}
