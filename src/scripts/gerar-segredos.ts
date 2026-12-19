import { randomBytes } from 'node:crypto';

console.log(`JWT_SECRET=${randomBytes(32).toString('base64url')}`);
console.log(`ADMIN_JWT_SECRET=${randomBytes(32).toString('base64url')}`);
console.log(`PIX_WEBHOOK_SECRET=${randomBytes(32).toString('base64url')}`);
