import { verifyToken } from '../utils/auth.js';
import { db } from '../db/db.js';
import { config } from '../config.js';

let _getUserStmt;
function getUserStmt() {
  if (!_getUserStmt) _getUserStmt = db.prepare('SELECT id, name, email, role, created_at, updated_at FROM users WHERE id = ?');
  return _getUserStmt;
}

export function optionalAuth(req, _res, next) {
  const token = req.cookies?.[config.cookieName] || (req.headers.authorization || '').replace(/^Bearer\s+/i, '');
  if (!token) return next();
  try {
    const payload = verifyToken(token);
    const user = getUserStmt().get(payload.sub);
    if (user) req.user = user;
  } catch {
    // ignore invalid token
  }
  next();
}

export function requireAuth(req, res, next) {
  if (!req.user) return res.status(401).json({ error: 'Authentication required' });
  next();
}

export function requireAdmin(req, res, next) {
  if (!req.user) return res.status(401).json({ error: 'Authentication required' });
  if (req.user.role !== 'admin') return res.status(403).json({ error: 'Admin access required' });
  next();
}
