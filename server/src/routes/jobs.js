import { Router } from 'express';
import { db } from '../db/db.js';
import { parse, schemas } from '../utils/validate.js';
import { newId } from '../utils/auth.js';
import { requireAdmin, requireAuth } from '../middleware/auth.js';
import { audit } from '../utils/audit.js';

export const jobsRouter = Router();

const listStmt = db.prepare(`
  SELECT * FROM jobs
  WHERE is_active = 1
    AND (@type IS NULL OR type = @type)
    AND (@q IS NULL OR lower(title) LIKE @q OR lower(company) LIKE @q OR lower(location) LIKE @q OR lower(tags) LIKE @q)
  ORDER BY created_at DESC
  LIMIT @limit OFFSET @offset
`);
const countStmt = db.prepare(`
  SELECT COUNT(*) as total FROM jobs
  WHERE is_active = 1
    AND (@type IS NULL OR type = @type)
    AND (@q IS NULL OR lower(title) LIKE @q OR lower(company) LIKE @q OR lower(location) LIKE @q OR lower(tags) LIKE @q)
`);
const getStmt = db.prepare('SELECT * FROM jobs WHERE id = ?');
const insertStmt = db.prepare(`INSERT INTO jobs (id,title,company,location,type,work_mode,description,apply_url,tags,is_active) VALUES (@id,@title,@company,@location,@type,@work_mode,@description,@apply_url,@tags,@is_active)`);
const deleteStmt = db.prepare('DELETE FROM jobs WHERE id = ?');

function mapJob(row) {
  if (!row) return null;
  return { ...row, tags: JSON.parse(row.tags || '[]'), is_active: !!row.is_active };
}

jobsRouter.get('/', (req, res) => {
  const type = req.query.type === 'job' || req.query.type === 'internship' ? req.query.type : null;
  const qRaw = typeof req.query.q === 'string' ? req.query.q.trim().toLowerCase() : '';
  const q = qRaw ? `%${qRaw.slice(0, 100)}%` : null;
  const limit = Math.min(Math.max(Number(req.query.limit) || 20, 1), 100);
  const offset = Math.max(Number(req.query.offset) || 0, 0);
  const items = listStmt.all({ type, q, limit, offset }).map(mapJob);
  const { total } = countStmt.get({ type, q });
  res.json({ items, total, limit, offset });
});

jobsRouter.get('/:id', (req, res) => {
  const item = mapJob(getStmt.get(req.params.id));
  if (!item || !item.is_active) return res.status(404).json({ error: 'Job not found' });
  res.json({ item });
});

jobsRouter.post('/', requireAuth, requireAdmin, (req, res, next) => {
  try {
    const body = parse(schemas.job, req.body);
    const item = { id: newId('job'), ...body, tags: JSON.stringify(body.tags || []), is_active: body.is_active ? 1 : 0 };
    insertStmt.run(item);
    audit(req, 'job.create', { id: item.id, title: item.title });
    res.status(201).json({ item: mapJob(getStmt.get(item.id)) });
  } catch (e) { next(e); }
});

jobsRouter.patch('/:id', requireAuth, requireAdmin, (req, res, next) => {
  try {
    const existing = getStmt.get(req.params.id);
    if (!existing) return res.status(404).json({ error: 'Job not found' });
    const body = parse(schemas.jobUpdate, req.body);
    const merged = { ...mapJob(existing), ...body };
    const stmt = db.prepare(`UPDATE jobs SET title=@title,company=@company,location=@location,type=@type,work_mode=@work_mode,description=@description,apply_url=@apply_url,tags=@tags,is_active=@is_active,updated_at=datetime('now') WHERE id=@id`);
    stmt.run({ ...merged, tags: JSON.stringify(merged.tags || []), is_active: merged.is_active ? 1 : 0, id: req.params.id });
    res.json({ item: mapJob(getStmt.get(req.params.id)) });
  } catch (e) { next(e); }
});

jobsRouter.delete('/:id', requireAuth, requireAdmin, (req, res) => {
  const info = deleteStmt.run(req.params.id);
  if (!info.changes) return res.status(404).json({ error: 'Job not found' });
  audit(req, 'job.delete', { id: req.params.id });
  res.json({ ok: true });
});
