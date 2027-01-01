import { Router } from 'express';
import multer from 'multer';
import ExcelJS from 'exceljs';
import { parse as parseCsv } from 'csv-parse/sync';
import { z } from 'zod';
import { getDb } from '../db/database.js';
import { authenticate, requireRole } from '../middleware/auth.js';
import { logAudit } from '../utils/audit.js';
import { getActiveCurrency } from '../utils/currency.js';
import { addClientStockSheet } from '../utils/clientSheetExcel.js';

export const productsRouter = Router();
const upload = multer({ storage: multer.memoryStorage(), limits: { fileSize: 10 * 1024 * 1024 } });

const productSchema = z.object({
  sku: z.string().min(1).max(60),
  barcode: z.string().max(80).optional().nullable(),
  name: z.string().min(1).max(160),
  category: z.string().min(1).max(80).default('General'),
  unit: z.string().min(1).max(30).default('pcs'),
  unit_cost: z.number().min(0).default(0),
  quantity_on_hand: z.number().min(0).default(0),
  low_stock_threshold: z.number().min(0).default(10),
  location: z.string().max(100).default(''),
  notes: z.string().max(500).default(''),
});

const adjustSchema = z.object({
  delta: z.number(),
  reason: z.string().max(200).optional(),
});

productsRouter.get('/products', authenticate, (req, res) => {
  const db = getDb();
  const q = typeof req.query.q === 'string' ? req.query.q.trim() : '';
  const category = typeof req.query.category === 'string' ? req.query.category.trim() : '';
  const lowStock = req.query.lowStock === 'true';

  const clauses: string[] = [];
  const params: unknown[] = [];

  if (q) {
    clauses.push('(LOWER(sku) LIKE ? OR LOWER(name) LIKE ? OR LOWER(COALESCE(barcode, \'\')) LIKE ? OR LOWER(location) LIKE ?)');
    const like = `%${q.toLowerCase()}%`;
    params.push(like, like, like, like);
  }
  if (category && category !== 'all') {
    clauses.push('category = ?');
    params.push(category);
  }
  if (lowStock) {
    clauses.push('quantity_on_hand <= low_stock_threshold');
  }

  const where = clauses.length > 0 ? `WHERE ${clauses.join(' AND ')}` : '';
  const products = db.prepare(`SELECT * FROM products ${where} ORDER BY updated_at DESC, id DESC`).all(...params);
  const categories = db
    .prepare('SELECT DISTINCT category FROM products ORDER BY category ASC')
    .all() as Array<{ category: string }>;

  res.json({ products, categories: categories.map((c) => c.category) });
});

productsRouter.post('/products', authenticate, requireRole('admin', 'manager'), (req, res) => {
  const parsed = productSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'Invalid product data', details: parsed.error.flatten() });
    return;
  }

  const db = getDb();
  const data = parsed.data;
  const sku = data.sku.trim().toUpperCase();
  const barcode = data.barcode?.trim() || null;

  const existing = db.prepare('SELECT id FROM products WHERE UPPER(sku) = ?').get(sku);
  if (existing) {
    res.status(409).json({ error: `SKU ${sku} already exists` });
    return;
  }

  const result = db
    .prepare(
      `INSERT INTO products (sku, barcode, name, category, unit, unit_cost, quantity_on_hand, low_stock_threshold, location, notes)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
    )
    .run(
      sku,
      barcode,
      data.name.trim(),
      data.category.trim(),
      data.unit.trim(),
      data.unit_cost,
      data.quantity_on_hand,
      data.low_stock_threshold,
      data.location.trim(),
      data.notes.trim()
    );

  const product = db.prepare('SELECT * FROM products WHERE id = ?').get(result.lastInsertRowid);

  logAudit(db, {
    userId: req.user!.id,
    userName: req.user!.name,
    action: 'PRODUCT_CREATE',
    entityType: 'product',
    entityId: Number(result.lastInsertRowid),
    details: { sku, name: data.name.trim(), quantity_on_hand: data.quantity_on_hand },
  });

  res.status(201).json({ product });
});

productsRouter.patch('/products/:id', authenticate, requireRole('admin', 'manager'), (req, res) => {
  const id = Number(req.params.id);
  if (!Number.isInteger(id)) {
    res.status(400).json({ error: 'Invalid product ID' });
    return;
  }

  const parsed = productSchema.partial().safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'Invalid update payload', details: parsed.error.flatten() });
    return;
  }

  const db = getDb();
  const existing = db.prepare('SELECT * FROM products WHERE id = ?').get(id) as Record<string, unknown> | undefined;
  if (!existing) {
    res.status(404).json({ error: 'Product not found' });
    return;
  }

  const d = parsed.data;
  db.prepare(
    `UPDATE products SET
      sku = ?, barcode = ?, name = ?, category = ?, unit = ?,
      unit_cost = ?, quantity_on_hand = ?, low_stock_threshold = ?,
      location = ?, notes = ?, updated_at = datetime('now')
     WHERE id = ?`
  ).run(
    d.sku ? d.sku.trim().toUpperCase() : existing.sku,
    d.barcode !== undefined ? d.barcode?.trim() || null : existing.barcode,
    d.name ? d.name.trim() : existing.name,
    d.category ? d.category.trim() : existing.category,
    d.unit ? d.unit.trim() : existing.unit,
    d.unit_cost ?? existing.unit_cost,
    d.quantity_on_hand ?? existing.quantity_on_hand,
    d.low_stock_threshold ?? existing.low_stock_threshold,
    d.location !== undefined ? d.location.trim() : existing.location,
    d.notes !== undefined ? d.notes.trim() : existing.notes,
    id
  );

  const updated = db.prepare('SELECT * FROM products WHERE id = ?').get(id);

  logAudit(db, {
    userId: req.user!.id,
    userName: req.user!.name,
    action: 'PRODUCT_UPDATE',
    entityType: 'product',
    entityId: id,
    details: { sku: (updated as { sku: string }).sku },
  });

  res.json({ product: updated });
});

productsRouter.post('/products/:id/adjust', authenticate, requireRole('admin', 'manager', 'counter'), (req, res) => {
  const id = Number(req.params.id);
  if (!Number.isInteger(id)) {
    res.status(400).json({ error: 'Invalid product ID' });
    return;
  }

  const parsed = adjustSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'Invalid stock adjustment' });
    return;
  }

  const db = getDb();
  const existing = db.prepare('SELECT * FROM products WHERE id = ?').get(id) as
    | { id: number; sku: string; name: string; quantity_on_hand: number }
    | undefined;
  if (!existing) {
    res.status(404).json({ error: 'Product not found' });
    return;
  }

  const nextQty = Math.max(0, Number((existing.quantity_on_hand + parsed.data.delta).toFixed(2)));
  db.prepare(`UPDATE products SET quantity_on_hand = ?, updated_at = datetime('now') WHERE id = ?`).run(nextQty, id);

  const updated = db.prepare('SELECT * FROM products WHERE id = ?').get(id);

  logAudit(db, {
    userId: req.user!.id,
    userName: req.user!.name,
    action: 'STOCK_ADJUST',
    entityType: 'product',
    entityId: id,
    details: {
      sku: existing.sku,
      from: existing.quantity_on_hand,
      to: nextQty,
      delta: parsed.data.delta,
      reason: parsed.data.reason || 'Quick adjustment',
    },
  });

  res.json({ product: updated });
});

productsRouter.delete('/products/:id', authenticate, requireRole('admin', 'manager'), (req, res) => {
  const id = Number(req.params.id);
  const db = getDb();
  const existing = db.prepare('SELECT id, sku, name FROM products WHERE id = ?').get(id) as
    | { id: number; sku: string; name: string }
    | undefined;

  if (!existing) {
    res.status(404).json({ error: 'Product not found' });
    return;
  }

  db.prepare('DELETE FROM products WHERE id = ?').run(id);
  logAudit(db, {
    userId: req.user!.id,
    userName: req.user!.name,
    action: 'PRODUCT_DELETE',
    entityType: 'product',
    entityId: id,
    details: { sku: existing.sku, name: existing.name },
  });

  res.json({ deleted: true });
});

productsRouter.get('/products/export.csv', authenticate, (req, res) => {
  const db = getDb();
  const lowStock = req.query.lowStock === 'true';
  const where = lowStock ? 'WHERE quantity_on_hand <= low_stock_threshold' : '';
  const rows = db.prepare(`SELECT * FROM products ${where} ORDER BY category ASC, sku ASC`).all() as Array<
    Record<string, unknown>
  >;

  const headers = [
    'SKU',
    'Barcode',
    'Name',
    'Category',
    'Unit',
    'Unit Cost',
    'Quantity On Hand',
    'Low Stock Threshold',
    'Location',
    'Notes',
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
        r.barcode ?? '',
        r.name,
        r.category,
        r.unit,
        r.unit_cost,
        r.quantity_on_hand,
        r.low_stock_threshold,
        r.location ?? '',
        r.notes ?? '',
      ]
        .map(escapeCsv)
        .join(',')
    ),
  ];

  const filename = lowStock ? 'low-stock-reorder.csv' : 'product-catalog.csv';
  res.setHeader('Content-Type', 'text/csv; charset=utf-8');
  res.setHeader('Content-Disposition', `attachment; filename="${filename}"`);
  res.send(lines.join('\n'));
});

productsRouter.get('/products/export.xlsx', authenticate, async (_req, res) => {
  const db = getDb();
  const currency = getActiveCurrency(db);
  const rows = db.prepare('SELECT * FROM products ORDER BY category ASC, sku ASC').all() as Array<
    Record<string, unknown>
  >;

  const workbook = new ExcelJS.Workbook();
  workbook.creator = 'Quophy StockTake';
  workbook.created = new Date();

  addClientStockSheet(
    workbook,
    'Client Stock Sheet',
    rows.map((r) => ({
      name: String(r.name ?? ''),
      quantity: Number(r.quantity_on_hand) || 0,
      unitPrice: Number(r.unit_cost) || 0,
    })),
    currency
  );

  const sheet = workbook.addWorksheet('Full Catalog (SKU)');
  sheet.columns = [
    { header: 'SKU', key: 'sku', width: 14 },
    { header: 'Barcode', key: 'barcode', width: 18 },
    { header: 'Name', key: 'name', width: 32 },
    { header: 'Category', key: 'category', width: 18 },
    { header: 'Unit', key: 'unit', width: 10 },
    { header: 'Unit Cost', key: 'unit_cost', width: 15 },
    { header: 'Quantity On Hand', key: 'quantity_on_hand', width: 18 },
    { header: 'Total Value', key: 'total_value', width: 16 },
    { header: 'Low Stock Threshold', key: 'low_stock_threshold', width: 20 },
    { header: 'Location', key: 'location', width: 20 },
  ];

  sheet.getRow(1).font = { bold: true, color: { argb: 'FFFFFFFF' } };
  sheet.getRow(1).fill = {
    type: 'pattern',
    pattern: 'solid',
    fgColor: { argb: 'FF032B36' },
  };

  for (const r of rows) {
    const unitCost = Number(r.unit_cost) || 0;
    const qty = Number(r.quantity_on_hand) || 0;
    sheet.addRow({
      sku: r.sku,
      barcode: r.barcode ?? '',
      name: r.name,
      category: r.category,
      unit: r.unit,
      unit_cost: unitCost,
      quantity_on_hand: qty,
      total_value: Number((unitCost * qty).toFixed(2)),
      low_stock_threshold: Number(r.low_stock_threshold) || 0,
      location: r.location ?? '',
    });
  }

  sheet.getColumn('unit_cost').numFmt = currency.excelNumFmt;
  sheet.getColumn('total_value').numFmt = currency.excelNumFmt;

  const buffer = await workbook.xlsx.writeBuffer();
  res.setHeader('Content-Type', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');
  res.setHeader('Content-Disposition', 'attachment; filename="quophy-inventory-catalog.xlsx"');
  res.send(Buffer.from(buffer));
});

productsRouter.post(
  '/products/import',
  authenticate,
  requireRole('admin', 'manager'),
  upload.single('file'),
  async (req, res) => {
    if (!req.file) {
      res.status(400).json({ error: 'Please upload a .csv or .xlsx file' });
      return;
    }

    const originalName = req.file.originalname.toLowerCase();
    let rawRecords: Array<Record<string, unknown>> = [];

    try {
      if (originalName.endsWith('.xlsx')) {
        const workbook = new ExcelJS.Workbook();
        await workbook.xlsx.load(req.file.buffer as unknown as ArrayBuffer);
        const sheet =
          workbook.getWorksheet('Full Catalog (SKU)') ??
          workbook.worksheets.find((ws) => {
            const firstRowValues: string[] = [];
            ws.getRow(1).eachCell((cell) => firstRowValues.push(String(cell.value ?? '').trim().toLowerCase()));
            return firstRowValues.includes('sku');
          }) ??
          workbook.worksheets[0];
        if (!sheet) {
          res.status(400).json({ error: 'Excel workbook has no worksheets' });
          return;
        }
        const headers: string[] = [];
        sheet.getRow(1).eachCell((cell, colNum) => {
          headers[colNum] = String(cell.value ?? '').trim().toLowerCase();
        });
        sheet.eachRow((row, rowNumber) => {
          if (rowNumber === 1) return;
          const obj: Record<string, unknown> = {};
          row.eachCell((cell, colNum) => {
            const key = headers[colNum];
            if (key) obj[key] = cell.value;
          });
          if (Object.keys(obj).length > 0) rawRecords.push(obj);
        });
      } else {
        const parsed = parseCsv(req.file.buffer.toString('utf-8'), {
          columns: (hdrs: string[]) => hdrs.map((h) => h.trim().toLowerCase()),
          skip_empty_lines: true,
          trim: true,
        }) as Array<Record<string, unknown>>;
        rawRecords = parsed;
      }
    } catch {
      res.status(400).json({ error: 'Could not parse file. Ensure it is a valid CSV or XLSX spreadsheet.' });
      return;
    }

    const db = getDb();
    let imported = 0;
    let updated = 0;
    let skipped = 0;

    const findBySku = db.prepare('SELECT id FROM products WHERE UPPER(sku) = ?');
    const insertStmt = db.prepare(`
      INSERT INTO products (sku, barcode, name, category, unit, unit_cost, quantity_on_hand, low_stock_threshold, location, notes)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `);
    const updateStmt = db.prepare(`
      UPDATE products SET
        barcode = ?, name = ?, category = ?, unit = ?,
        unit_cost = ?, quantity_on_hand = ?, low_stock_threshold = ?,
        location = ?, notes = ?, updated_at = datetime('now')
      WHERE id = ?
    `);

    const upsertAll = db.transaction(() => {
      for (const r of rawRecords) {
        const sku = String(r['sku'] ?? '').trim().toUpperCase();
        const name = String(r['name'] ?? r['product name'] ?? '').trim();
        if (!sku || !name) {
          skipped++;
          continue;
        }
        const barcode = String(r['barcode'] ?? '').trim() || null;
        const category = String(r['category'] ?? 'General').trim() || 'General';
        const unit = String(r['unit'] ?? 'pcs').trim() || 'pcs';
        const unitCost = Math.max(0, Number(r['unit cost'] ?? r['unit_cost'] ?? 0) || 0);
        const qty = Math.max(0, Number(r['quantity on hand'] ?? r['quantity_on_hand'] ?? r['qty'] ?? 0) || 0);
        const threshold = Math.max(
          0,
          Number(r['low stock threshold'] ?? r['low_stock_threshold'] ?? 10) || 0
        );
        const location = String(r['location'] ?? '').trim();
        const notes = String(r['notes'] ?? '').trim();

        const existing = findBySku.get(sku) as { id: number } | undefined;
        if (existing) {
          updateStmt.run(barcode, name, category, unit, unitCost, qty, threshold, location, notes, existing.id);
          updated++;
        } else {
          insertStmt.run(sku, barcode, name, category, unit, unitCost, qty, threshold, location, notes);
          imported++;
        }
      }
    });

    upsertAll();

    logAudit(db, {
      userId: req.user!.id,
      userName: req.user!.name,
      action: 'PRODUCT_IMPORT',
      entityType: 'product',
      details: { file: req.file.originalname, imported, updated, skipped },
    });

    res.json({ imported, updated, skipped });
  }
);
