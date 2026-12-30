import {createCipheriv,createDecipheriv,createHash,randomBytes} from 'crypto';

// AES-256-GCM encryption for per-workspace secrets stored in the database
// (currently each business owner's Gmail App Password).
// Key material: ENCRYPTION_KEY, else MFA_ENCRYPTION_KEY, else JWT_SECRET —
// always server environment only, with a distinct context string so this
// never shares raw key material with MFA/session uses. Rotating that env
// value without keeping the old one makes stored secrets undecryptable
// (owners would simply reconnect their Gmail).
function encryptionKey():Buffer{
 const material=process.env.ENCRYPTION_KEY||process.env.MFA_ENCRYPTION_KEY||process.env.JWT_SECRET||'';
 if(process.env.NODE_ENV==='production'&&material.length<32)
  throw new Error('Secret encryption is not configured on the server.');
 return createHash('sha256').update(`haequeen-workspace-secret-v1:${material||'dev-only'}`).digest();
}

export function encryptSecret(plain:string):string{
 const iv=randomBytes(12);
 const cipher=createCipheriv('aes-256-gcm',encryptionKey(),iv);
 const enc=Buffer.concat([cipher.update(plain,'utf8'),cipher.final()]);
 const tag=cipher.getAuthTag();
 return ['v1',iv.toString('base64url'),tag.toString('base64url'),enc.toString('base64url')].join('.');
}

export function decryptSecret(stored:string|null|undefined):string|null{
 try{
  const [v,iv,tag,data]=String(stored||'').split('.');
  if(v!=='v1'||!iv||!tag||!data)return null;
  const decipher=createDecipheriv('aes-256-gcm',encryptionKey(),Buffer.from(iv,'base64url'));
  decipher.setAuthTag(Buffer.from(tag,'base64url'));
  return Buffer.concat([decipher.update(Buffer.from(data,'base64url')),decipher.final()]).toString('utf8');
 }catch{return null;}
}
