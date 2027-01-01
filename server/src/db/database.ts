import type Database from 'better-sqlite3';
import { createRequire } from 'node:module';
import bcrypt from 'bcryptjs';
import fs from 'node:fs';
import path from 'node:path';

const require = createRequire(import.meta.url);
const BetterSqlite3 = require(process.env.STOCKTAKE_SQLITE_MODULE || 'better-sqlite3') as typeof Database;

export interface DbOptions {
  dbPath?: string;
  seed?: boolean;
}

let dbInstance: Database.Database | null = null;

export function getDbPath(): string {
  if (process.env.STOCKTAKE_DB_PATH) {
    return process.env.STOCKTAKE_DB_PATH;
  }
  return path.resolve(process.cwd(), 'data', 'stocktake.db');
}

export function initDatabase(options: DbOptions = {}): Database.Database {
  const targetPath = options.dbPath ?? getDbPath();
  if (targetPath !== ':memory:') {
    fs.mkdirSync(path.dirname(targetPath), { recursive: true });
  }

  const db = new BetterSqlite3(targetPath);
  db.pragma('journal_mode = WAL');
  db.pragma('foreign_keys = ON');

  db.exec(`
    CREATE TABLE IF NOT EXISTS users (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT NOT NULL,
      email TEXT NOT NULL UNIQUE,
      password_hash TEXT NOT NULL,
      role TEXT NOT NULL CHECK(role IN ('admin', 'manager', 'counter', 'viewer')) DEFAULT 'counter',
      is_active INTEGER NOT NULL DEFAULT 1,
      created_at TEXT NOT NULL DEFAULT (datetime('now')),
      updated_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS products (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      sku TEXT NOT NULL UNIQUE,
      barcode TEXT UNIQUE,
      name TEXT NOT NULL,
      category TEXT NOT NULL DEFAULT 'General',
      unit TEXT NOT NULL DEFAULT 'pcs',
      unit_cost REAL NOT NULL DEFAULT 0,
      quantity_on_hand REAL NOT NULL DEFAULT 0,
      low_stock_threshold REAL NOT NULL DEFAULT 10,
      location TEXT NOT NULL DEFAULT '',
      notes TEXT NOT NULL DEFAULT '',
      created_at TEXT NOT NULL DEFAULT (datetime('now')),
      updated_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS stock_sessions (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      code TEXT NOT NULL UNIQUE,
      title TEXT NOT NULL,
      category_filter TEXT,
      status TEXT NOT NULL CHECK(status IN ('draft', 'in_progress', 'completed', 'cancelled')) DEFAULT 'in_progress',
      notes TEXT NOT NULL DEFAULT '',
      created_by INTEGER NOT NULL REFERENCES users(id),
      completed_by INTEGER REFERENCES users(id),
      started_at TEXT NOT NULL DEFAULT (datetime('now')),
      completed_at TEXT
    );

    CREATE TABLE IF NOT EXISTS stock_counts (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      session_id INTEGER NOT NULL REFERENCES stock_sessions(id) ON DELETE CASCADE,
      product_id INTEGER NOT NULL REFERENCES products(id) ON DELETE CASCADE,
      expected_qty REAL NOT NULL,
      counted_qty REAL,
      variance_qty REAL GENERATED ALWAYS AS (
        CASE WHEN counted_qty IS NULL THEN NULL ELSE counted_qty - expected_qty END
      ) STORED,
      unit_cost REAL NOT NULL DEFAULT 0,
      variance_value REAL GENERATED ALWAYS AS (
        CASE WHEN counted_qty IS NULL THEN NULL ELSE (counted_qty - expected_qty) * unit_cost END
      ) STORED,
      reason TEXT NOT NULL DEFAULT '',
      counted_by INTEGER REFERENCES users(id),
      counted_at TEXT,
      UNIQUE(session_id, product_id)
    );

    CREATE TABLE IF NOT EXISTS audit_logs (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      user_id INTEGER REFERENCES users(id) ON DELETE SET NULL,
      user_name TEXT NOT NULL,
      action TEXT NOT NULL,
      entity_type TEXT NOT NULL,
      entity_id TEXT,
      details TEXT,
      created_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS app_settings (
      key TEXT PRIMARY KEY,
      value TEXT NOT NULL,
      updated_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    INSERT OR IGNORE INTO app_settings (key, value) VALUES ('currency_code', 'GHS');

    CREATE INDEX IF NOT EXISTS idx_products_category ON products(category);
    CREATE INDEX IF NOT EXISTS idx_products_sku ON products(sku);
    CREATE INDEX IF NOT EXISTS idx_stock_counts_session ON stock_counts(session_id);
    CREATE INDEX IF NOT EXISTS idx_audit_logs_created ON audit_logs(created_at DESC);
    CREATE INDEX IF NOT EXISTS idx_audit_logs_entity ON audit_logs(entity_type, entity_id);
  `);

  if (options.seed !== false) {
    seedDatabase(db);
  }

  dbInstance = db;
  return db;
}

export function getDb(): Database.Database {
  if (!dbInstance) {
    return initDatabase();
  }
  return dbInstance;
}

export function closeDb(): void {
  if (dbInstance) {
    dbInstance.close();
    dbInstance = null;
  }
}

function seedDatabase(db: Database.Database): void {
  const userCount = (db.prepare('SELECT COUNT(*) as count FROM users').get() as { count: number }).count;
  if (userCount === 0) {
    const insertUser = db.prepare(
      'INSERT INTO users (name, email, password_hash, role) VALUES (?, ?, ?, ?)'
    );
    const adminHash = bcrypt.hashSync('admin123', 10);
    const managerHash = bcrypt.hashSync('manager123', 10);
    const counterHash = bcrypt.hashSync('counter123', 10);

    insertUser.run('Alex Morgan', 'admin@stocktake.local', adminHash, 'admin');
    insertUser.run('Jordan Lee', 'manager@stocktake.local', managerHash, 'manager');
    insertUser.run('Sam Rivera', 'counter@stocktake.local', counterHash, 'counter');
  }

  const productCount = (db.prepare('SELECT COUNT(*) as count FROM products').get() as { count: number }).count;
  if (productCount === 0) {
    const insertProduct = db.prepare(`
      INSERT INTO products (sku, barcode, name, category, unit, unit_cost, quantity_on_hand, low_stock_threshold, location)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
    `);
    const sampleProducts: Array<[string, string, string, string, string, number, number, number, string]> = [
      ['ELC-1001', '890100100001', 'USB-C Docking Station', 'Electronics', 'pcs', 48.50, 24, 10, 'Aisle A - Bin 1'],
      ['ELC-1002', '890100100002', 'Wireless Barcode Scanner', 'Electronics', 'pcs', 72.00, 6, 8, 'Aisle A - Bin 2'],
      ['ELC-1003', '890100100003', '27" IPS Monitor', 'Electronics', 'pcs', 215.00, 14, 5, 'Aisle A - Rack 3'],
      ['OFF-2001', '890100200001', 'A4 Printer Paper (500 Sheets)', 'Office Supplies', 'ream', 5.25, 85, 25, 'Aisle B - Shelf 1'],
      ['OFF-2002', '890100200002', 'Thermal Label Rolls (4x6)', 'Office Supplies', 'roll', 11.80, 9, 15, 'Aisle B - Shelf 2'],
      ['PKG-3001', '890100300001', 'Corrugated Shipping Box (Medium)', 'Packaging', 'pcs', 1.45, 320, 100, 'Zone C - Pallet 1'],
      ['PKG-3002', '890100300002', 'Heavy-Duty Packing Tape', 'Packaging', 'roll', 2.90, 42, 30, 'Zone C - Bin 4'],
      ['HDW-4001', '890100400001', 'Industrial Shelving Bolt Kit', 'Hardware', 'box', 14.00, 4, 10, 'Zone D - Drawer 2'],
    ];

    const seedMany = db.transaction(() => {
      for (const p of sampleProducts) {
        insertProduct.run(...p);
      }
    });
    seedMany();
  }

  const sessionCount = (db.prepare('SELECT COUNT(*) as count FROM stock_sessions').get() as { count: number }).count;
  if (sessionCount === 0) {
    const admin = db.prepare('SELECT id FROM users WHERE role = ? LIMIT 1').get('admin') as { id: number } | undefined;
    const counter = db.prepare('SELECT id FROM users WHERE role = ? LIMIT 1').get('counter') as { id: number } | undefined;
    const products = db
      .prepare('SELECT id, quantity_on_hand, unit_cost, category FROM products ORDER BY id ASC')
      .all() as Array<{ id: number; quantity_on_hand: number; unit_cost: number; category: string }>;

    if (admin && products.length > 0) {
      const seedSessions = db.transaction(() => {
        const s1 = db
          .prepare(
            `INSERT INTO stock_sessions (code, title, category_filter, status, notes, created_by, completed_by, started_at, completed_at)
             VALUES (?, ?, ?, 'completed', ?, ?, ?, datetime('now', '-3 days'), datetime('now', '-3 days', '+2 hours'))`
          )
          .run('ST-2027-001', 'Monthly Full Warehouse Audit', null, 'Completed monthly cycle count.', admin.id, admin.id);

        const insertCount = db.prepare(`
          INSERT INTO stock_counts (session_id, product_id, expected_qty, counted_qty, unit_cost, reason, counted_by, counted_at)
          VALUES (?, ?, ?, ?, ?, ?, ?, datetime('now', '-3 days', '+1 hour'))
        `);

        products.forEach((p, idx) => {
          const delta = idx === 1 ? -2 : idx === 3 ? 3 : idx === 7 ? -1 : 0;
          const reason = delta < 0 ? 'Damaged / shrinkage' : delta > 0 ? 'Found extra stock on top shelf' : '';
          insertCount.run(
            s1.lastInsertRowid,
            p.id,
            p.quantity_on_hand,
            Math.max(0, p.quantity_on_hand + delta),
            p.unit_cost,
            reason,
            counter?.id ?? admin.id
          );
        });

        const s2 = db
          .prepare(
            `INSERT INTO stock_sessions (code, title, category_filter, status, notes, created_by, started_at)
             VALUES (?, ?, ?, 'in_progress', ?, ?, datetime('now', '-4 hours'))`
          )
          .run('ST-2027-002', 'Electronics & High-Value Spot Check', 'Electronics', 'Weekly spot check on high-value SKUs.', admin.id);

        const electronics = products.filter((p) => p.category === 'Electronics');
        electronics.forEach((p, idx) => {
          const counted = idx === 0 ? p.quantity_on_hand : idx === 1 ? p.quantity_on_hand - 1 : null;
          db.prepare(`
            INSERT INTO stock_counts (session_id, product_id, expected_qty, counted_qty, unit_cost, reason, counted_by, counted_at)
            VALUES (?, ?, ?, ?, ?, ?, ?, ?)
          `).run(
            s2.lastInsertRowid,
            p.id,
            p.quantity_on_hand,
            counted,
            p.unit_cost,
            idx === 1 ? '1 unit sent to repair bench' : '',
            counted !== null ? (counter?.id ?? admin.id) : null,
            counted !== null ? new Date().toISOString() : null
          );
        });
      });
      seedSessions();
    }
  }

  const auditCount = (db.prepare('SELECT COUNT(*) as count FROM audit_logs').get() as { count: number }).count;
  if (auditCount === 0) {
    const admin = db.prepare('SELECT id, name FROM users WHERE role = ? LIMIT 1').get('admin') as
      | { id: number; name: string }
      | undefined;
    if (admin) {
      const insertAudit = db.prepare(`
        INSERT INTO audit_logs (user_id, user_name, action, entity_type, entity_id, details, created_at)
        VALUES (?, ?, ?, ?, ?, ?, ?)
      `);
      insertAudit.run(
        admin.id,
        admin.name,
        'SESSION_COMPLETE',
        'stock_session',
        '1',
        JSON.stringify({ code: 'ST-2027-001', itemsCounted: 8 }),
        new Date(Date.now() - 3 * 86400_000).toISOString()
      );
      insertAudit.run(
        admin.id,
        admin.name,
        'SESSION_START',
        'stock_session',
        '2',
        JSON.stringify({ code: 'ST-2027-002', title: 'Electronics & High-Value Spot Check' }),
        new Date(Date.now() - 4 * 3600_000).toISOString()
      );
    }
  }
}
