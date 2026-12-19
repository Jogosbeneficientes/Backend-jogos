import dotenv from 'dotenv';
dotenv.config();

import jwt from 'jsonwebtoken';
import { env } from '../config/env';

if (process.env.NODE_ENV === 'production') {
  throw new Error('A emissão local de token admin está desabilitada em produção.');
}

const token = jwt.sign(
  { id: 1, papel: 'admin' },
  env.adminJwtSecret,
  {
    algorithm: 'HS256',
    expiresIn: '12h',
    issuer: env.adminJwtIssuer,
    audience: env.adminJwtAudience,
  }
);
console.log(token);
