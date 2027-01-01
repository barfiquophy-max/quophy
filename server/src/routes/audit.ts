import { Router } from 'express';
import { getDb } from '../db/database.js';
import { authenticate } from '../middleware/auth.js';

export const auditRouter = Router();

auditRouter.get('/audit-logs', authenticate, (req, res) => {
  const db = getDb();
  const limit = Math.min(200, Math.max(1, Number(req.query.limit) || 50));
  const action = typeof req.query.action === 'string' ? req.query.action.trim() : '';

  const logs = action
    ? db
        .prepare('SELECT * FROM audit_logs WHERE action = ? ORDER BY created_at DESC, id DESC LIMIT ?')
        .all(action, limit)
    : db.prepare('SELECT * FROM audit_logs ORDER BY created_at DESC, id DESC LIMIT ?').all(limit);

  res.json({ logs });
});
