import dotenv from 'dotenv';
dotenv.config();

import jwt from 'jsonwebtoken';
import { env } from '../config/env';

// O schema não possui tabela de usuários; este script emite um token de admin para desenvolvimento.
const token = jwt.sign({ id: 1, papel: 'admin' }, env.jwtSecret, { expiresIn: '12h' });
console.log(token);
