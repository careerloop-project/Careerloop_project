import { Router } from 'express';
import { z } from 'zod';
import { db } from '../db/db.js';
import { parse } from '../utils/validate.js';
import { newId } from '../utils/auth.js';

export const contactRouter = Router();

const schema = z.object({
  name: z.string().trim().min(2).max(80),
  email: z.string().trim().email().max(200).transform(v => v.toLowerCase()),
  message: z.string().trim().min(10).max(2000),
});

const insert = db.prepare('INSERT INTO contact_messages (id,name,email,message) VALUES (?,?,?,?)');

contactRouter.post('/', (req, res, next) => {
  try {
    const body = parse(schema, req.body);
    insert.run(newId('msg'), body.name, body.email, body.message);
    res.status(201).json({ ok: true });
  } catch (e) { next(e); }
});
