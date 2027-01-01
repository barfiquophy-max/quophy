import { Router } from 'express';
import bcrypt from 'bcryptjs';
import { z } from 'zod';
import { getDb } from '../db/database.js';
import { authenticate, requireRole, signToken, type UserRole } from '../middleware/auth.js';
import { logAudit } from '../utils/audit.js';

export const authRouter = Router();

const loginSchema = z
  .object({
    email: z.string().min(1).optional(),
    username: z.string().min(1).optional(),
    identifier: z.string().min(1).optional(),
    password: z.string().min(1),
  })
  .refine((d) => Boolean(d.identifier || d.email || d.username), {
    message: 'Username or email is required',
  });

const registerSchema = z.object({
  name: z.string().min(2).max(100),
  email: z.string().email(),
  password: z.string().min(6).max(100),
});

const createUserSchema = z.object({
  name: z.string().min(2).max(100),
  email: z.string().email(),
  password: z.string().min(6).max(100),
  role: z.enum(['admin', 'manager', 'counter', 'viewer']).default('counter'),
});

const updateUserSchema = z.object({
  name: z.string().min(2).max(100).optional(),
  role: z.enum(['admin', 'manager', 'counter', 'viewer']).optional(),
  is_active: z.boolean().optional(),
  password: z.string().min(6).max(100).optional(),
});

authRouter.get('/auth/setup-status', (_req, res) => {
  const db = getDb();
  const userCount = (db.prepare('SELECT COUNT(*) as count FROM users').get() as { count: number }).count;
  res.json({ needsSetup: userCount === 0 });
});

authRouter.post('/auth/login', (req, res) => {
  const parsed = loginSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'Please enter your username/email and password' });
    return;
  }

  const db = getDb();
  const rawIdentifier = (parsed.data.identifier || parsed.data.email || parsed.data.username || '').trim().toLowerCase();
  const user = db
    .prepare(
      'SELECT id, name, email, password_hash, role, is_active FROM users WHERE LOWER(email) = ? OR LOWER(name) = ?'
    )
    .get(rawIdentifier, rawIdentifier) as
    | { id: number; name: string; email: string; password_hash: string; role: UserRole; is_active: number }
    | undefined;

  if (!user || !user.is_active || !bcrypt.compareSync(parsed.data.password, user.password_hash)) {
    res.status(401).json({ error: 'Invalid credentials' });
    return;
  }

  const authUser = { id: user.id, name: user.name, email: user.email, role: user.role };
  const token = signToken(authUser);

  logAudit(db, {
    userId: user.id,
    userName: user.name,
    action: 'USER_LOGIN',
    entityType: 'user',
    entityId: user.id,
  });

  res.json({ token, user: authUser });
});

authRouter.post('/auth/register', (req, res) => {
  const body = {
    name: req.body?.name ?? req.body?.username,
    email: req.body?.email,
    password: req.body?.password,
  };
  const parsed = registerSchema.safeParse(body);
  if (!parsed.success) {
    res.status(400).json({ error: 'Please provide a valid username (2+ chars), email, and password (6+ chars)' });
    return;
  }

  const db = getDb();
  const email = parsed.data.email.trim().toLowerCase();
  const name = parsed.data.name.trim();

  const existing = db.prepare('SELECT id FROM users WHERE LOWER(email) = ?').get(email);
  if (existing) {
    res.status(409).json({ error: 'An account with this email already exists' });
    return;
  }

  const userCount = (db.prepare('SELECT COUNT(*) as count FROM users').get() as { count: number }).count;
  const assignedRole: UserRole = userCount === 0 ? 'admin' : 'counter';

  const passwordHash = bcrypt.hashSync(parsed.data.password, 10);
  const result = db
    .prepare('INSERT INTO users (name, email, password_hash, role) VALUES (?, ?, ?, ?)')
    .run(name, email, passwordHash, assignedRole);

  const authUser = {
    id: Number(result.lastInsertRowid),
    name,
    email,
    role: assignedRole,
  };
  const token = signToken(authUser);

  logAudit(db, {
    userId: authUser.id,
    userName: authUser.name,
    action: 'USER_REGISTER',
    entityType: 'user',
    entityId: authUser.id,
    details: { email, role: assignedRole },
  });

  res.status(201).json({ token, user: authUser });
});

authRouter.get('/auth/me', authenticate, (req, res) => {
  res.json({ user: req.user });
});

authRouter.get('/users', authenticate, requireRole('admin', 'manager'), (_req, res) => {
  const db = getDb();
  const users = db
    .prepare('SELECT id, name, email, role, is_active, created_at, updated_at FROM users ORDER BY id ASC')
    .all();
  res.json({ users });
});

authRouter.post('/users', authenticate, requireRole('admin'), (req, res) => {
  const parsed = createUserSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'Validation failed', details: parsed.error.flatten() });
    return;
  }

  const db = getDb();
  const email = parsed.data.email.trim().toLowerCase();
  const existing = db.prepare('SELECT id FROM users WHERE LOWER(email) = ?').get(email);
  if (existing) {
    res.status(409).json({ error: 'A user with this email already exists' });
    return;
  }

  const passwordHash = bcrypt.hashSync(parsed.data.password, 10);
  const result = db
    .prepare('INSERT INTO users (name, email, password_hash, role) VALUES (?, ?, ?, ?)')
    .run(parsed.data.name.trim(), email, passwordHash, parsed.data.role);

  const created = db
    .prepare('SELECT id, name, email, role, is_active, created_at FROM users WHERE id = ?')
    .get(result.lastInsertRowid);

  logAudit(db, {
    userId: req.user!.id,
    userName: req.user!.name,
    action: 'USER_CREATE',
    entityType: 'user',
    entityId: Number(result.lastInsertRowid),
    details: { email, role: parsed.data.role },
  });

  res.status(201).json({ user: created });
});

authRouter.patch('/users/:id', authenticate, requireRole('admin'), (req, res) => {
  const userId = Number(req.params.id);
  if (!Number.isInteger(userId)) {
    res.status(400).json({ error: 'Invalid user ID' });
    return;
  }

  const parsed = updateUserSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'Validation failed', details: parsed.error.flatten() });
    return;
  }

  const db = getDb();
  const existing = db
    .prepare('SELECT id, name, email, role, is_active FROM users WHERE id = ?')
    .get(userId) as { id: number; name: string; email: string; role: UserRole; is_active: number } | undefined;

  if (!existing) {
    res.status(404).json({ error: 'User not found' });
    return;
  }

  if (userId === req.user!.id && parsed.data.is_active === false) {
    res.status(400).json({ error: 'You cannot deactivate your own account' });
    return;
  }

  const nextName = parsed.data.name?.trim() ?? existing.name;
  const nextRole = parsed.data.role ?? existing.role;
  const nextActive = parsed.data.is_active !== undefined ? (parsed.data.is_active ? 1 : 0) : existing.is_active;

  if (parsed.data.password) {
    const hash = bcrypt.hashSync(parsed.data.password, 10);
    db.prepare(
      `UPDATE users SET name = ?, role = ?, is_active = ?, password_hash = ?, updated_at = datetime('now') WHERE id = ?`
    ).run(nextName, nextRole, nextActive, hash, userId);
  } else {
    db.prepare(
      `UPDATE users SET name = ?, role = ?, is_active = ?, updated_at = datetime('now') WHERE id = ?`
    ).run(nextName, nextRole, nextActive, userId);
  }

  const updated = db
    .prepare('SELECT id, name, email, role, is_active, created_at, updated_at FROM users WHERE id = ?')
    .get(userId);

  logAudit(db, {
    userId: req.user!.id,
    userName: req.user!.name,
    action: 'USER_UPDATE',
    entityType: 'user',
    entityId: userId,
    details: { role: nextRole, is_active: Boolean(nextActive) },
  });

  res.json({ user: updated });
});
