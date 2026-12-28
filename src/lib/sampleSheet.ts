import ExcelJS from 'exceljs';
export const EMAIL_TYPES=['welcome','inquiry','review'];
export const SEND_TIMES=['Immediately','After 1 day','After 2 days','After 3 days','After 5 days','After 7 days'];
export async function buildSampleSheet():Promise<Buffer>{
  const wb=new ExcelJS.Workbook();
  wb.creator='HaeQueen Email Automation';
  const ws=wb.addWorksheet('Clients');
  ws.columns=[{header:'name',key:'name',width:24},{header:'email',key:'email',width:32},{header:'type',key:'type',width:16},{header:'send_time',key:'send_time',width:18},{header:'delay_days',key:'delay_days',width:14}];
  ws.getRow(1).font={bold:true,color:{argb:'FFFFFFFF'}};
  ws.getRow(1).fill={type:'pattern',pattern:'solid',fgColor:{argb:'FF0052FF'}};
  ws.addRow(['EXAMPLE - Ali Khan (delete this row)','ali@example.com','welcome','Immediately','']);
  ws.addRow(['EXAMPLE - Sara Ahmed (delete this row)','sara@example.com','review','After 3 days','']);
  ws.addRow(['EXAMPLE - Ahmed Raza (delete this row)','ahmed@example.com','inquiry','','10']);
  for(let r=2;r<=201;r++){
    ws.getCell(`C${r}`).dataValidation={type:'list',allowBlank:true,formulae:[`"${EMAIL_TYPES.join(',')}"`],showErrorMessage:true,errorTitle:'Choose email type',error:'Please choose welcome, inquiry or review from the dropdown.'};
    ws.getCell(`D${r}`).dataValidation={type:'list',allowBlank:true,formulae:[`"${SEND_TIMES.join(',')}"`],showErrorMessage:true,errorTitle:'Choose send time',error:'Please choose a send time from the dropdown, or leave it blank and use delay_days.'};
    ws.getCell(`E${r}`).dataValidation={type:'whole',operator:'between',allowBlank:true,formulae:[0,365],showErrorMessage:true,errorTitle:'Delay days',error:'Please enter a whole number of days from 0 to 365.'};
  }
  ws.autoFilter='A1:E1'; ws.views=[{state:'frozen',ySplit:1}];
  const ins=wb.addWorksheet('Instructions');
  ins.columns=[{width:110}];
  const lines=[
    'HaeQueen Email Automation - Sample Sheet Instructions','',
    '1. Delete the 3 EXAMPLE rows on the Clients sheet, then add your own clients (one client per row).',
    '2. name: client name. email: client email address (required).',
    '3. type: click the cell and choose from the dropdown - welcome, inquiry or review.',
    '4. send_time: click the cell and choose from the dropdown - Immediately, After 1 day, After 2 days, After 3 days, After 5 days or After 7 days.',
    '5. delay_days: only for a custom delay. Type a number of days (0 to 365), for example 10 means the email starts 10 days after you press Send.',
    '6. Fill either send_time OR delay_days for each client, not both. If both are blank, the default timing you choose on the Upload & Send page is used.',
    '7. Save the file, then upload this same .xlsx file back on the Upload & Send page and press Send Emails.',
    '8. Each client gets their own timing. Emails still go out gradually with the gap you select on the page.',
    '','Only add clients who agreed to receive emails from your business.'
  ];
  lines.forEach((l,i)=>{const c=ins.getCell(`A${i+1}`);c.value=l;c.alignment={wrapText:true,vertical:'top'};if(i===0)c.font={bold:true,size:14,color:{argb:'FF0052FF'}};});
  const buf=await wb.xlsx.writeBuffer();
  return Buffer.from(buf as any);
}
export async function parseXlsxToGrid(data:ArrayBuffer):Promise<any[][]>{
  const wb=new ExcelJS.Workbook();
  await wb.xlsx.load(data as any);
  const ws=wb.getWorksheet('Clients')||wb.worksheets[0];
  if(!ws)return [];
  const grid:any[][]=[];
  ws.eachRow({includeEmpty:false},(row)=>{
    const vals:any[]=[];
    row.eachCell({includeEmpty:true},(cell)=>{vals[Number(cell.col)-1]=cell.value;});
    grid.push(vals);
  });
  return grid;
}
