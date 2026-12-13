import { createCipheriv, createDecipheriv, createHash, randomBytes } from 'node:crypto';

export function encryptFeed(url: string, owner: string, secret: string) {
  const iv = randomBytes(12);
  const key = createHash('sha256').update('agenda-feed-v1:' + secret).digest();
  const cipher = createCipheriv('aes-256-gcm', key, iv);
  cipher.setAAD(Buffer.from(owner));
  const encrypted = Buffer.concat([cipher.update(url, 'utf8'), cipher.final()]);
  return [iv, cipher.getAuthTag(), encrypted].map(part => part.toString('base64url')).join('.');
}
export function decryptFeed(value: string, owner: string, secret: string) {
  const [iv, tag, encrypted] = value.split('.').map(part => Buffer.from(part, 'base64url'));
  const key = createHash('sha256').update('agenda-feed-v1:' + secret).digest();
  const cipher = createDecipheriv('aes-256-gcm', key, iv);
  cipher.setAAD(Buffer.from(owner)); cipher.setAuthTag(tag);
  return Buffer.concat([cipher.update(encrypted), cipher.final()]).toString('utf8');
}
