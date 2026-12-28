import {buildSampleSheet} from '@/lib/sampleSheet';
export const runtime='nodejs';
export async function GET(){
  const buf=await buildSampleSheet();
  return new Response(new Uint8Array(buf),{headers:{
    'Content-Type':'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
    'Content-Disposition':'attachment; filename="haequeen-sample-clients.xlsx"',
    'Cache-Control':'no-store'}});
}
