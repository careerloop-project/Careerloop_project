import { Router } from 'express';
import { db } from '../db/db.js';
import { parse, schemas } from '../utils/validate.js';
import { newId, hashPassword, verifyPassword, signToken, cookieOptions, safeUser } from '../utils/auth.js';
import { requireAuth } from '../middleware/auth.js';
import { config } from '../config.js';
import { audit } from '../utils/audit.js';
export const authRouter = Router();

// Precomputed bcrypt hash used to equalize timing when login email does not exist.
const DUMMY_HASH = '$2a$12$SY.Mdb1y3ZbPDuz5ZOEVk.FW5UcXhqlfv33sjJVe9zS8KltLiExDe';


const findByEmail = db.prepare('SELECT * FROM users WHERE email = ?');
const findById = db.prepare('SELECT id, name, email, role, created_at, updated_at FROM users WHERE id = ?');
const insertUser = db.prepare('INSERT INTO users (id, name, email, password_hash, role) VALUES (?, ?, ?, ?, ?)');

authRouter.post('/register', async (req, res, next) => {
  try {
    const body = parse(schemas.register, req.body);
    const existing = findByEmail.get(body.email);
    if (existing) return res.status(409).json({ error: 'An account with this email already exists' });
    const id = newId('usr');
    const passwordHash = await hashPassword(body.password);
    const role = 'user';
    insertUser.run(id, body.name, body.email, passwordHash, role);
    const user = findById.get(id);
    const token = signToken(user);
    res.cookie(config.cookieName, token, cookieOptions());
    audit(req, 'auth.register', { email: body.email });
    res.status(201).json({ user: safeUser(user) });
  } catch (e) { next(e); }
});

authRouter.post('/login', async (req, res, next) => {
  try {
    const body = parse(schemas.login, req.body);
    const user = findByEmail.get(body.email);
    const hash = user?.password_hash || DUMMY_HASH;
    const ok = await verifyPassword(body.password, hash);
    if (!user || !ok) {
      audit(req, 'auth.login.failure', { email: body.email });
      return res.status(401).json({ error: 'Invalid email or password' });
    }
    const token = signToken(user);
    res.cookie(config.cookieName, token, cookieOptions());
    audit(req, 'auth.login.success', { email: user.email, userId: user.id });
    res.json({ user: safeUser(user) });
  } catch (e) { next(e); }
});

authRouter.post('/logout', (req, res) => {
  audit(req, 'auth.logout', {});
  res.clearCookie(config.cookieName, { ...cookieOptions(), maxAge: 0 });
  res.json({ ok: true });
});

authRouter.get('/me', requireAuth, (req, res) => {
  res.json({ user: req.user });
});
