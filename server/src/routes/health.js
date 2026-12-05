import { Router } from 'express';
import { db } from '../db/db.js';

export const healthRouter = Router();

healthRouter.get('/health', (_req, res) => {
  let dbOk = true;
  try { db.prepare('SELECT 1 as ok').get(); } catch { dbOk = false; }
  res.status(dbOk ? 200 : 503).json({ ok: dbOk, service: 'careerloop', db: dbOk, time: new Date().toISOString() });
});
