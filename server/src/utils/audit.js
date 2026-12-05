import { db } from '../db/db.js';
import { newId } from './auth.js';

const stmt = db.prepare('INSERT INTO audit_log (id, user_id, action, meta, ip) VALUES (?, ?, ?, ?, ?)');

export function audit(req, action, meta = {}) {
  try {
    const ip = req.ip || req.headers['x-forwarded-for'] || null;
    const userId = req.user?.id || null;
    // Never log secrets/passwords/tokens
    const safeMeta = { ...meta };
    for (const k of Object.keys(safeMeta)) {
      if (/password|secret|token|cookie|authorization/i.test(k)) safeMeta[k] = '[redacted]';
    }
    stmt.run(newId('aud'), userId, String(action).slice(0, 100), JSON.stringify(safeMeta).slice(0, 2000), ip ? String(ip).slice(0, 100) : null);
  } catch (e) {
    console.error('audit log failed', e.message);
  }
}
