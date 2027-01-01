import { Router } from 'express';
import { z } from 'zod';
import { getDb } from '../db/database.js';
import { authenticate, requireRole } from '../middleware/auth.js';
import { logAudit } from '../utils/audit.js';
import { getActiveCurrency, SUPPORTED_CURRENCIES } from '../utils/currency.js';

export const settingsRouter = Router();

const validCodes = new Set(SUPPORTED_CURRENCIES.map((c) => c.code));

const updateSettingsSchema = z.object({
  currency_code: z
    .string()
    .transform((v) => v.trim().toUpperCase())
    .refine((v) => validCodes.has(v), { message: 'Unsupported currency code' }),
});

settingsRouter.get('/settings', authenticate, (_req, res) => {
  const db = getDb();
  const currency = getActiveCurrency(db);
  res.json({ currency, supportedCurrencies: SUPPORTED_CURRENCIES });
});

settingsRouter.patch('/settings', authenticate, requireRole('admin', 'manager'), (req, res) => {
  const parsed = updateSettingsSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'Invalid settings payload', details: parsed.error.flatten() });
    return;
  }

  const db = getDb();
  const { currency_code } = parsed.data;
  db.prepare(
    `INSERT INTO app_settings (key, value, updated_at)
     VALUES ('currency_code', ?, datetime('now'))
     ON CONFLICT(key) DO UPDATE SET value = excluded.value, updated_at = datetime('now')`
  ).run(currency_code);

  const currency = getActiveCurrency(db);
  logAudit(db, {
    userId: req.user!.id,
    userName: req.user!.name,
    action: 'SETTINGS_UPDATE',
    entityType: 'settings',
    entityId: 'currency_code',
    details: { currency_code: currency.code, symbol: currency.symbol },
  });

  res.json({ currency, supportedCurrencies: SUPPORTED_CURRENCIES });
});
