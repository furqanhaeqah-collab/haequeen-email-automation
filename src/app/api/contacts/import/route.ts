import {NextResponse} from 'next/server';import {db} from '@/lib/db';import {getSession} from '@/lib/auth';import {rowsToContacts,googleSheetCsvUrl} from '@/lib/csv';
export async function POST(req:Request){const s=await getSession();if(!s)return NextResponse.json({error:'Unauthorized'},{status:401});
 let text='';
 if((req.headers.get('content-type')||'').includes('application/json')){
   const b=await req.json().catch(()=>({}));
   const url=googleSheetCsvUrl(b.sheetUrl||'');
   if(!url)return NextResponse.json({error:'Please enter a valid Google Sheet link (docs.google.com/spreadsheets/...)'},{status:400});
   const r=await fetch(url,{redirect:'follow'});
   if(!r.ok)return NextResponse.json({error:'The sheet could not be opened. Set sharing to "Anyone with the link".'},{status:400});
   text=await r.text();
   if(text.trimStart().startsWith('<'))return NextResponse.json({error:'The sheet is not public. Share it as: Anyone with the link -> Viewer.'},{status:400});
 } else text=await req.text();
 const rows=rowsToContacts(text);
 if(!rows.length)return NextResponse.json({error:'No valid rows found. Columns must be: name, email, type (welcome/inquiry/review)'},{status:400});
 let imported=0;
 for(const row of rows){
  // campaignQueuedAt reset: a new sheet upload makes contacts ready to send again
  await db.contact.upsert({where:{workspaceId_email:{workspaceId:s.workspaceId,email:row.email}},
   update:{name:row.name,phone:row.phone,tags:row.tags,emailType:row.emailType,campaignQueuedAt:null},
   create:{workspaceId:s.workspaceId,email:row.email,name:row.name,phone:row.phone,tags:row.tags,emailType:row.emailType}});
  imported++;}
 return NextResponse.json({imported,message:`${imported} clients uploaded. Now check your Settings and press Send.`});}
