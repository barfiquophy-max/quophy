import { Router } from 'express';
import ExcelJS from 'exceljs';
import { z } from 'zod';
import { getDb } from '../db/database.js';
import { authenticate, requireRole } from '../middleware/auth.js';
import { logAudit } from '../utils/audit.js';
import { getActiveCurrency } from '../utils/currency.js';
import { addClientStockSheet } from '../utils/clientSheetExcel.js';

export const sessionsRouter = Router();

const createSessionSchema = z.object({
  title: z.string().min(2).max(150),
  category_filter: z.string().max(80).optional().nullable(),
  notes: z.string().max(500).default(''),
});

const countSchema = z.object({
  counted_qty: z.number().min(0),
  reason: z.string().max(300).optional(),
});

sessionsRouter.get('/sessions', authenticate, (_req, res) => {
  const db = getDb();
  const sessions = db
    .prepare(
      `SELECT
        s.*,
        u.name as created_by_name,
        cu.name as completed_by_name,
        COUNT(c.id) as total_items,
        COUNT(c.counted_qty) as counted_items,
        ROUND(COALESCE(SUM(c.variance_value), 0), 2) as variance_value
      FROM stock_sessions s
      LEFT JOIN users u ON u.id = s.created_by
      LEFT JOIN users cu ON cu.id = s.completed_by
      LEFT JOIN stock_counts c ON c.session_id = s.id
      GROUP BY s.id
      ORDER BY s.started_at DESC, s.id DESC`
    )
    .all();

  res.json({ sessions });
});

sessionsRouter.post('/sessions', authenticate, requireRole('admin', 'manager', 'counter'), (req, res) => {
  const parsed = createSessionSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'Invalid stock-taking session data' });
    return;
  }

  const db = getDb();
  const cat = parsed.data.category_filter?.trim() || null;
  const products = cat
    ? (db.prepare('SELECT id, quantity_on_hand, unit_cost FROM products WHERE category = ?').all(cat) as Array<{
        id: number;
        quantity_on_hand: number;
        unit_cost: number;
      }>)
    : (db.prepare('SELECT id, quantity_on_hand, unit_cost FROM products').all() as Array<{
        id: number;
        quantity_on_hand: number;
        unit_cost: number;
      }>);

  if (products.length === 0) {
    res.status(400).json({ error: 'No products found to include in this stock-taking session' });
    return;
  }

  const count = (db.prepare('SELECT COUNT(*) as c FROM stock_sessions').get() as { c: number }).c;
  const year = new Date().getFullYear();
  const code = `ST-${year}-${String(count + 1).padStart(3, '0')}`;

  const sessionId = db.transaction(() => {
    const resInsert = db
      .prepare(
        `INSERT INTO stock_sessions (code, title, category_filter, status, notes, created_by)
         VALUES (?, ?, ?, 'in_progress', ?, ?)`
      )
      .run(code, parsed.data.title.trim(), cat, parsed.data.notes.trim(), req.user!.id);

    const sid = Number(resInsert.lastInsertRowid);
    const insertCount = db.prepare(
      `INSERT INTO stock_counts (session_id, product_id, expected_qty, unit_cost)
       VALUES (?, ?, ?, ?)`
    );
    for (const p of products) {
      insertCount.run(sid, p.id, p.quantity_on_hand, p.unit_cost);
    }
    return sid;
  })();

  logAudit(db, {
    userId: req.user!.id,
    userName: req.user!.name,
    action: 'SESSION_START',
    entityType: 'stock_session',
    entityId: sessionId,
    details: { code, title: parsed.data.title.trim(), itemCount: products.length },
  });

  const session = db.prepare('SELECT * FROM stock_sessions WHERE id = ?').get(sessionId);
  res.status(201).json({ session });
});

sessionsRouter.get('/sessions/:id', authenticate, (req, res) => {
  const id = Number(req.params.id);
  const db = getDb();
  const session = db
    .prepare(
      `SELECT s.*, u.name as created_by_name, cu.name as completed_by_name
       FROM stock_sessions s
       LEFT JOIN users u ON u.id = s.created_by
       LEFT JOIN users cu ON cu.id = s.completed_by
       WHERE s.id = ?`
    )
    .get(id);

  if (!session) {
    res.status(404).json({ error: 'Stock-taking session not found' });
    return;
  }

  const items = db
    .prepare(
      `SELECT
        c.*, p.sku, p.barcode, p.name as product_name, p.category, p.unit, p.location,
        u.name as counted_by_name
      FROM stock_counts c
      JOIN products p ON p.id = c.product_id
      LEFT JOIN users u ON u.id = c.counted_by
      WHERE c.session_id = ?
      ORDER BY p.category ASC, p.sku ASC`
    )
    .all(id);

  res.json({ session, items });
});

sessionsRouter.patch('/sessions/:id/counts/:productId', authenticate, requireRole('admin', 'manager', 'counter'), (req, res) => {
  const sessionId = Number(req.params.id);
  const productId = Number(req.params.productId);
  const parsed = countSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'Invalid count value' });
    return;
  }

  const db = getDb();
  const session = db.prepare('SELECT id, status, code FROM stock_sessions WHERE id = ?').get(sessionId) as
    | { id: number; status: string; code: string }
    | undefined;
  if (!session || session.status !== 'in_progress') {
    res.status(400).json({ error: 'Session is not open for counting' });
    return;
  }

  db.prepare(
    `UPDATE stock_counts
     SET counted_qty = ?, reason = ?, counted_by = ?, counted_at = datetime('now')
     WHERE session_id = ? AND product_id = ?`
  ).run(parsed.data.counted_qty, parsed.data.reason?.trim() ?? '', req.user!.id, sessionId, productId);

  const updated = db
    .prepare('SELECT * FROM stock_counts WHERE session_id = ? AND product_id = ?')
    .get(sessionId, productId);

  logAudit(db, {
    userId: req.user!.id,
    userName: req.user!.name,
    action: 'COUNT_RECORD',
    entityType: 'stock_count',
    entityId: `${sessionId}:${productId}`,
    details: { sessionCode: session.code, counted_qty: parsed.data.counted_qty },
  });

  res.json({ item: updated });
});

sessionsRouter.post('/sessions/:id/complete', authenticate, requireRole('admin', 'manager'), (req, res) => {
  const sessionId = Number(req.params.id);
  const applyAdjustments = req.body?.applyAdjustments !== false;

  const db = getDb();
  const session = db.prepare('SELECT * FROM stock_sessions WHERE id = ?').get(sessionId) as
    | { id: number; code: string; status: string }
    | undefined;
  if (!session || session.status !== 'in_progress') {
    res.status(400).json({ error: 'Only in-progress sessions can be completed' });
    return;
  }

  db.transaction(() => {
    if (applyAdjustments) {
      const counts = db
        .prepare('SELECT product_id, counted_qty FROM stock_counts WHERE session_id = ? AND counted_qty IS NOT NULL')
        .all(sessionId) as Array<{ product_id: number; counted_qty: number }>;

      const updateProd = db.prepare(`UPDATE products SET quantity_on_hand = ?, updated_at = datetime('now') WHERE id = ?`);
      for (const c of counts) {
        updateProd.run(c.counted_qty, c.product_id);
      }
    }

    db.prepare(
      `UPDATE stock_sessions SET status = 'completed', completed_by = ?, completed_at = datetime('now') WHERE id = ?`
    ).run(req.user!.id, sessionId);
  })();

  logAudit(db, {
    userId: req.user!.id,
    userName: req.user!.name,
    action: 'SESSION_COMPLETE',
    entityType: 'stock_session',
    entityId: sessionId,
    details: { code: session.code, applyAdjustments },
  });

  const updated = db.prepare('SELECT * FROM stock_sessions WHERE id = ?').get(sessionId);
  res.json({ session: updated });
});

sessionsRouter.post('/sessions/:id/cancel', authenticate, requireRole('admin', 'manager'), (req, res) => {
  const sessionId = Number(req.params.id);
  const db = getDb();
  const session = db.prepare('SELECT * FROM stock_sessions WHERE id = ?').get(sessionId) as
    | { id: number; code: string; status: string }
    | undefined;
  if (!session || session.status !== 'in_progress') {
    res.status(400).json({ error: 'Only in-progress sessions can be cancelled' });
    return;
  }

  db.prepare(`UPDATE stock_sessions SET status = 'cancelled', completed_at = datetime('now') WHERE id = ?`).run(
    sessionId
  );

  logAudit(db, {
    userId: req.user!.id,
    userName: req.user!.name,
    action: 'SESSION_CANCEL',
    entityType: 'stock_session',
    entityId: sessionId,
    details: { code: session.code },
  });

  const updated = db.prepare('SELECT * FROM stock_sessions WHERE id = ?').get(sessionId);
  res.json({ session: updated });
});

sessionsRouter.get('/sessions/:id/export.csv', authenticate, (req, res) => {
  const sessionId = Number(req.params.id);
  const db = getDb();
  const session = db.prepare('SELECT code, title FROM stock_sessions WHERE id = ?').get(sessionId) as
    | { code: string; title: string }
    | undefined;
  if (!session) {
    res.status(404).json({ error: 'Session not found' });
    return;
  }

  const rows = db
    .prepare(
      `SELECT p.sku, p.name, p.category, p.unit, p.location,
              c.expected_qty, c.counted_qty, c.variance_qty, c.unit_cost, c.variance_value, c.reason
       FROM stock_counts c
       JOIN products p ON p.id = c.product_id
       WHERE c.session_id = ?
       ORDER BY p.category ASC, p.sku ASC`
    )
    .all(sessionId) as Array<Record<string, unknown>>;

  const headers = [
    'SKU',
    'Product Name',
    'Category',
    'Unit',
    'Location',
    'Expected Qty',
    'Counted Qty',
    'Variance Qty',
    'Unit Cost',
    'Variance Value',
    'Reason',
  ];

  const escapeCsv = (val: unknown) => {
    const s = val == null ? '' : String(val);
    return /[",\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
  };

  const lines = [
    headers.join(','),
    ...rows.map((r) =>
      [
        r.sku,
        r.name,
        r.category,
        r.unit,
        r.location,
        r.expected_qty,
        r.counted_qty ?? '',
        r.variance_qty ?? '',
        r.unit_cost,
        r.variance_value ?? '',
        r.reason ?? '',
      ]
        .map(escapeCsv)
        .join(',')
    ),
  ];

  res.setHeader('Content-Type', 'text/csv; charset=utf-8');
  res.setHeader('Content-Disposition', `attachment; filename="${session.code}-variance-report.csv"`);
  res.send(lines.join('\n'));
});

sessionsRouter.get('/sessions/:id/export.xlsx', authenticate, async (req, res) => {
  const sessionId = Number(req.params.id);
  const db = getDb();
  const session = db.prepare('SELECT code, title FROM stock_sessions WHERE id = ?').get(sessionId) as
    | { code: string; title: string }
    | undefined;
  if (!session) {
    res.status(404).json({ error: 'Session not found' });
    return;
  }

  const currency = getActiveCurrency(db);
  const rows = db
    .prepare(
      `SELECT p.sku, p.name, p.category, p.unit, p.location,
              c.expected_qty, c.counted_qty, c.variance_qty, c.unit_cost, c.variance_value, c.reason
       FROM stock_counts c
       JOIN products p ON p.id = c.product_id
       WHERE c.session_id = ?
       ORDER BY p.category ASC, p.sku ASC`
    )
    .all(sessionId) as Array<Record<string, unknown>>;

  const workbook = new ExcelJS.Workbook();
  workbook.creator = 'Quophy StockTake';
  workbook.created = new Date();

  addClientStockSheet(
    workbook,
    'Client Stock Sheet',
    rows.map((r) => ({
      name: String(r.name ?? ''),
      quantity: Number(r.counted_qty ?? r.expected_qty ?? 0) || 0,
      unitPrice: Number(r.unit_cost) || 0,
    })),
    currency
  );

  const detailSheet = workbook.addWorksheet('Variance Details');
  detailSheet.columns = [
    { header: 'SKU', key: 'sku', width: 14 },
    { header: 'Product Name', key: 'name', width: 30 },
    { header: 'Category', key: 'category', width: 18 },
    { header: 'Expected Qty', key: 'expected_qty', width: 14 },
    { header: 'Counted Qty', key: 'counted_qty', width: 14 },
    { header: 'Variance Qty', key: 'variance_qty', width: 14 },
    { header: 'Unit Price', key: 'unit_cost', width: 16 },
    { header: 'Expected Total', key: 'expected_total', width: 16 },
    { header: 'Variance Value', key: 'variance_value', width: 16 },
    { header: 'Reason', key: 'reason', width: 26 },
  ];

  detailSheet.getRow(1).font = { bold: true, color: { argb: 'FFFFFFFF' } };
  detailSheet.getRow(1).fill = {
    type: 'pattern',
    pattern: 'solid',
    fgColor: { argb: 'FF032B36' },
  };

  for (const r of rows) {
    const qty = Number(r.counted_qty ?? r.expected_qty ?? 0) || 0;
    const price = Number(r.unit_cost) || 0;
    detailSheet.addRow({
      sku: r.sku,
      name: r.name,
      category: r.category,
      expected_qty: Number(r.expected_qty) || 0,
      counted_qty: r.counted_qty == null ? '' : Number(r.counted_qty),
      variance_qty: r.variance_qty == null ? '' : Number(r.variance_qty),
      unit_cost: price,
      expected_total: Number((qty * price).toFixed(2)),
      variance_value: r.variance_value == null ? '' : Number(r.variance_value),
      reason: r.reason ?? '',
    });
  }

  detailSheet.getColumn('unit_cost').numFmt = currency.excelNumFmt;
  detailSheet.getColumn('expected_total').numFmt = currency.excelNumFmt;
  detailSheet.getColumn('variance_value').numFmt = currency.excelNumFmt;

  const buffer = await workbook.xlsx.writeBuffer();
  res.setHeader('Content-Type', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');
  res.setHeader('Content-Disposition', `attachment; filename="${session.code}-client-stock-sheet.xlsx"`);
  res.send(Buffer.from(buffer));
});
