// Simple in-memory rate limiter. Note: on serverless hosting each instance has
// its own memory, so limits are per-instance, not global. Good enough as a
// first line of defence for a small tool; move to a DB/Redis store to scale.
type Entry={count:number,resetAt:number};
const store=new Map<string,Entry>();
function prune(now:number){if(store.size>5000){for(const[k,v]of store)if(v.resetAt<=now)store.delete(k);}}
export function clientIp(req:Request):string{
 const xff=req.headers.get('x-forwarded-for');
 if(xff)return xff.split(',')[0].trim();
 return req.headers.get('x-real-ip')||'unknown';
}
// Returns retry-after seconds if limited, else 0. Counts this attempt.
export function hitLimit(key:string,max:number,windowMs:number):number{
 const now=Date.now();prune(now);
 const e=store.get(key);
 if(!e||e.resetAt<=now){store.set(key,{count:1,resetAt:now+windowMs});return 0;}
 e.count++;
 if(e.count>max)return Math.max(1,Math.ceil((e.resetAt-now)/1000));
 return 0;
}
// Peek without counting (for failed-login style limits).
export function checkLimit(key:string,max:number):number{
 const now=Date.now();const e=store.get(key);
 if(!e||e.resetAt<=now)return 0;
 return e.count>=max?Math.max(1,Math.ceil((e.resetAt-now)/1000)):0;
}
export function recordHit(key:string,windowMs:number){
 const now=Date.now();prune(now);
 const e=store.get(key);
 if(!e||e.resetAt<=now)store.set(key,{count:1,resetAt:now+windowMs});
 else e.count++;
}
export function clearLimit(key:string){store.delete(key);}
