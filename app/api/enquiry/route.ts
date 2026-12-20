import {NextRequest, NextResponse} from 'next/server';
import {enquirySchema} from '@/lib/validation';

// Basic per-process rate limiting. For distributed production deployments, replace
// with a shared rate-limit service or edge/WAF protection (see README).
const attempts = new Map<string, {count:number;reset:number}>();
function isLimited(ip:string) {
  const now=Date.now(); const state=attempts.get(ip);
  if (!state || state.reset < now) {attempts.set(ip,{count:1,reset:now+15*60*1000}); return false;}
  state.count++;
  if (attempts.size > 10000) for (const [key,value] of attempts) if (value.reset < now) attempts.delete(key);
  return state.count>12;
}
export async function POST(request:NextRequest) {
  const ip=(request.headers.get('x-forwarded-for') || 'unknown').split(',')[0].trim();
  if (isLimited(ip)) return NextResponse.json({ok:false,code:'RATE_LIMITED'},{status:429});
  if (!request.headers.get('content-type')?.includes('application/json')) return NextResponse.json({ok:false,code:'INVALID_CONTENT_TYPE'},{status:415});
  try {
    const text=await request.text();
    if (text.length>12000) return NextResponse.json({ok:false,code:'TOO_LARGE'},{status:413});
    const parsed=enquirySchema.safeParse(JSON.parse(text));
    if (!parsed.success) return NextResponse.json({ok:false,code:'INVALID',fields:parsed.error.flatten().fieldErrors},{status:422});
    const data=parsed.data;
    const key=process.env.RESEND_API_KEY, to=process.env.ENQUIRY_TO_EMAIL, from=process.env.ENQUIRY_FROM_EMAIL;
    if (!key || !to || !from) {
      // The demo does not persist personal data, and never pretends a message was delivered.
      return NextResponse.json({ok:true,delivered:false,mode:'demo'});
    }
    const body=[
      `Name: ${data.name}`,`Email: ${data.email}`,`Phone: ${data.phone || '—'}`,
      `Country: ${data.country || '—'}`,`Preferred language: ${data.language}`,
      `Collection: ${data.collection || '—'}`,`Piece: ${data.piece || '—'}`,'',`Message:`,data.message
    ].join('\n');
    const response=await fetch('https://api.resend.com/emails',{
      method:'POST',headers:{Authorization:`Bearer ${key}`,'Content-Type':'application/json'},
      body:JSON.stringify({from,to:[to],reply_to:data.email,subject:`AALVIS enquiry${data.piece ? ` — ${data.piece.replace(/[\r\n]/g,' ').slice(0,100)}` : ''}`,text:body}),
      signal:AbortSignal.timeout(10000)
    });
    if (!response.ok) return NextResponse.json({ok:false,code:'DELIVERY_FAILED'},{status:502});
    return NextResponse.json({ok:true,delivered:true});
  } catch {
    return NextResponse.json({ok:false,code:'REQUEST_FAILED'},{status:400});
  }
}
