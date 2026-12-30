import {createCipheriv,createDecipheriv,createHash,createHmac,randomBytes,timingSafeEqual} from 'crypto';

// Optional TOTP MFA (RFC 6238): SHA1, 30-second step, 6 digits, +/-1 window.
// Implemented with Node crypto only. Secrets/codes are never logged.

const B32='ABCDEFGHIJKLMNOPQRSTUVWXYZ234567';

export function base32Encode(buf:Buffer):string{
 let bits=0,value=0,out='';
 for(const byte of buf){
  value=(value<<8)|byte;bits+=8;
  while(bits>=5){out+=B32[(value>>>(bits-5))&31];bits-=5;}
 }
 if(bits>0)out+=B32[(value<<(5-bits))&31];
 return out;
}

export function base32Decode(s:string):Buffer{
 const clean=s.toUpperCase().replace(/[^A-Z2-7]/g,'');
 let bits=0,value=0;const bytes:number[]=[];
 for(const ch of clean){
  const idx=B32.indexOf(ch);if(idx<0)continue;
  value=(value<<5)|idx;bits+=5;
  if(bits>=8){bytes.push((value>>>(bits-8))&255);bits-=8;}
 }
 return Buffer.from(bytes);
}

export function generateMfaSecret():string{
 return base32Encode(randomBytes(20)); // 160-bit secret, standard for TOTP
}

function totpAt(secretBase32:string,counter:number):string{
 const key=base32Decode(secretBase32);
 const msg=Buffer.alloc(8);
 msg.writeBigUInt64BE(BigInt(counter));
 const hash=createHmac('sha1',key).update(msg).digest();
 const offset=hash[hash.length-1]&15;
 const binary=((hash[offset]&127)<<24)|((hash[offset+1]&255)<<16)|((hash[offset+2]&255)<<8)|(hash[offset+3]&255);
 return String(binary%1000000).padStart(6,'0');
}

export function verifyTotp(secretBase32:string,code:string,nowMs:number=Date.now()):boolean{
 const clean=String(code||'').replace(/\s/g,'');
 if(!/^\d{6}$/.test(clean))return false;
 const counter=Math.floor(nowMs/30000);
 for(const drift of [-1,0,1]){
  const expected=totpAt(secretBase32,counter+drift);
  if(timingSafeEqual(Buffer.from(expected),Buffer.from(clean)))return true;
 }
 return false;
}

export function otpauthUri(email:string,secretBase32:string):string{
 const issuer=encodeURIComponent('HaeQueen Email');
 const account=encodeURIComponent(email);
 return `otpauth://totp/${issuer}:${account}?secret=${secretBase32}&issuer=${issuer}&algorithm=SHA1&digits=6&period=30`;
}

// --- Secret encryption at rest (AES-256-GCM) ---
// Key: MFA_ENCRYPTION_KEY if set, otherwise derived from JWT_SECRET with a
// distinct context string so the two uses never share raw key material.
// Rotating JWT_SECRET without setting MFA_ENCRYPTION_KEY would make stored
// MFA secrets undecryptable, so setting MFA_ENCRYPTION_KEY is recommended.
function encryptionKey():Buffer{
 const material=process.env.MFA_ENCRYPTION_KEY||process.env.JWT_SECRET||'';
 if(process.env.NODE_ENV==='production'&&material.length<32)
  throw new Error('MFA encryption is not configured. Set MFA_ENCRYPTION_KEY (32+ characters) in Vercel Environment Variables, then redeploy.');
 return createHash('sha256').update(`haequeen-mfa-encryption-v1:${material||'dev-only'}`).digest();
}

export function encryptMfaSecret(secretBase32:string):string{
 const iv=randomBytes(12);
 const cipher=createCipheriv('aes-256-gcm',encryptionKey(),iv);
 const enc=Buffer.concat([cipher.update(secretBase32,'utf8'),cipher.final()]);
 const tag=cipher.getAuthTag();
 return ['v1',iv.toString('base64url'),tag.toString('base64url'),enc.toString('base64url')].join('.');
}

export function decryptMfaSecret(stored:string):string|null{
 try{
  const [v,iv,tag,data]=String(stored||'').split('.');
  if(v!=='v1'||!iv||!tag||!data)return null;
  const decipher=createDecipheriv('aes-256-gcm',encryptionKey(),Buffer.from(iv,'base64url'));
  decipher.setAuthTag(Buffer.from(tag,'base64url'));
  return Buffer.concat([decipher.update(Buffer.from(data,'base64url')),decipher.final()]).toString('utf8');
 }catch{return null;}
}

// --- Recovery codes: shown once, stored salted+hashed, single use ---
function normalizeRecovery(code:string):string{
 return String(code||'').toUpperCase().replace(/[^A-Z2-7]/g,'');
}

export function generateRecoveryCodes(count=8):{plain:string[],hashes:string[]}{
 const plain:string[]=[];const hashes:string[]=[];
 for(let i=0;i<count;i++){
  const raw=base32Encode(randomBytes(10)).slice(0,16); // 16 chars, grouped below
  const code=`${raw.slice(0,4)}-${raw.slice(4,8)}-${raw.slice(8,12)}-${raw.slice(12,16)}`;
  plain.push(code);
  const salt=randomBytes(16).toString('hex');
  const hash=createHash('sha256').update(`${salt}:${normalizeRecovery(code)}`).digest('hex');
  hashes.push(`${salt}:${hash}`);
 }
 return {plain,hashes};
}

// Returns remaining hashes if the code matched (consuming it), else null.
export function consumeRecoveryCode(storedJson:string|null|undefined,code:string):string[]|null{
 const clean=normalizeRecovery(code);
 if(clean.length<12)return null;
 let hashes:string[]=[];
 try{const parsed=JSON.parse(storedJson||'[]');if(Array.isArray(parsed))hashes=parsed.filter((h:any)=>typeof h==='string');}catch{return null;}
 for(let i=0;i<hashes.length;i++){
  const [salt,hash]=hashes[i].split(':');
  if(!salt||!hash)continue;
  const candidate=createHash('sha256').update(`${salt}:${clean}`).digest('hex');
  if(candidate.length===hash.length&&timingSafeEqual(Buffer.from(candidate),Buffer.from(hash))){
   return hashes.filter((_,j)=>j!==i);
  }
 }
 return null;
}
