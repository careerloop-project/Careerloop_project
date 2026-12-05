import { Router } from 'express';
import { db } from '../db/db.js';
import { parse, schemas } from '../utils/validate.js';
import { newId } from '../utils/auth.js';
import { requireAdmin, requireAuth } from '../middleware/auth.js';
import { audit } from '../utils/audit.js';

export const eventsRouter = Router();

const listStmt = db.prepare(`
  SELECT * FROM events
  WHERE is_active = 1
    AND (@q IS NULL OR lower(title) LIKE @q OR lower(organizer) LIKE @q OR lower(location) LIKE @q OR lower(tags) LIKE @q)
  ORDER BY starts_at ASC
  LIMIT @limit OFFSET @offset
`);
const countStmt = db.prepare(`
  SELECT COUNT(*) as total FROM events
  WHERE is_active = 1
    AND (@q IS NULL OR lower(title) LIKE @q OR lower(organizer) LIKE @q OR lower(location) LIKE @q OR lower(tags) LIKE @q)
`);
const getStmt = db.prepare('SELECT * FROM events WHERE id = ?');
const insertStmt = db.prepare(`INSERT INTO events (id,title,organizer,location,mode,starts_at,ends_at,description,registration_url,tags,is_active) VALUES (@id,@title,@organizer,@location,@mode,@starts_at,@ends_at,@description,@registration_url,@tags,@is_active)`);
const deleteStmt = db.prepare('DELETE FROM events WHERE id = ?');

function mapEvent(row) {
  if (!row) return null;
  return { ...row, tags: JSON.parse(row.tags || '[]'), is_active: !!row.is_active };
}

eventsRouter.get('/', (req, res) => {
  const qRaw = typeof req.query.q === 'string' ? req.query.q.trim().toLowerCase() : '';
  const q = qRaw ? `%${qRaw.slice(0, 100)}%` : null;
  const limit = Math.min(Math.max(Number(req.query.limit) || 20, 1), 100);
  const offset = Math.max(Number(req.query.offset) || 0, 0);
  const items = listStmt.all({ q, limit, offset }).map(mapEvent);
  const { total } = countStmt.get({ q });
  res.json({ items, total, limit, offset });
});

eventsRouter.get('/:id', (req, res) => {
  const item = mapEvent(getStmt.get(req.params.id));
  if (!item || !item.is_active) return res.status(404).json({ error: 'Event not found' });
  res.json({ item });
});

eventsRouter.post('/', requireAuth, requireAdmin, (req, res, next) => {
  try {
    const body = parse(schemas.event, req.body);
    const item = { id: newId('evt'), ...body, ends_at: body.ends_at || null, tags: JSON.stringify(body.tags || []), is_active: body.is_active ? 1 : 0 };
    insertStmt.run(item);
    audit(req, 'event.create', { id: item.id, title: item.title });
    res.status(201).json({ item: mapEvent(getStmt.get(item.id)) });
  } catch (e) { next(e); }
});

eventsRouter.patch('/:id', requireAuth, requireAdmin, (req, res, next) => {
  try {
    const existing = getStmt.get(req.params.id);
    if (!existing) return res.status(404).json({ error: 'Event not found' });
    const body = parse(schemas.eventUpdate, req.body);
    const merged = { ...mapEvent(existing), ...body };
    const stmt = db.prepare(`UPDATE events SET title=@title,organizer=@organizer,location=@location,mode=@mode,starts_at=@starts_at,ends_at=@ends_at,description=@description,registration_url=@registration_url,tags=@tags,is_active=@is_active,updated_at=datetime('now') WHERE id=@id`);
    stmt.run({ ...merged, ends_at: merged.ends_at || null, tags: JSON.stringify(merged.tags || []), is_active: merged.is_active ? 1 : 0, id: req.params.id });
    res.json({ item: mapEvent(getStmt.get(req.params.id)) });
  } catch (e) { next(e); }
});

eventsRouter.delete('/:id', requireAuth, requireAdmin, (req, res) => {
  const info = deleteStmt.run(req.params.id);
  if (!info.changes) return res.status(404).json({ error: 'Event not found' });
  audit(req, 'event.delete', { id: req.params.id });
  res.json({ ok: true });
});
