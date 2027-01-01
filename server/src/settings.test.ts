import { describe, it, expect, beforeEach, afterEach } from 'vitest';
import request from 'supertest';
import ExcelJS from 'exceljs';
import { initDatabase, closeDb } from './db/database.js';
import { createApp } from './app.js';

describe('Currency Settings & Client Stock Sheet Excel Exports', () => {
  beforeEach(() => {
    initDatabase({ dbPath: ':memory:', seed: true });
  });

  afterEach(() => {
    closeDb();
  });

  it('defaults to GHS (GH₵), persists updates for admin, and enforces RBAC', async () => {
    const app = createApp();
    const adminLogin = await request(app)
      .post('/api/auth/login')
      .send({ identifier: 'admin@stocktake.local', password: 'admin123' });
    const adminToken = adminLogin.body.token as string;

    const counterLogin = await request(app)
      .post('/api/auth/login')
      .send({ identifier: 'counter@stocktake.local', password: 'counter123' });
    const counterToken = counterLogin.body.token as string;

    const initial = await request(app)
      .get('/api/settings')
      .set('Authorization', `Bearer ${adminToken}`);
    expect(initial.status).toBe(200);
    expect(initial.body.currency.code).toBe('GHS');
    expect(initial.body.currency.symbol).toBe('GH₵');

    const forbidden = await request(app)
      .patch('/api/settings')
      .set('Authorization', `Bearer ${counterToken}`)
      .send({ currency_code: 'USD' });
    expect(forbidden.status).toBe(403);

    const invalid = await request(app)
      .patch('/api/settings')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ currency_code: 'XYZ' });
    expect(invalid.status).toBe(400);

    const updated = await request(app)
      .patch('/api/settings')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ currency_code: 'USD' });
    expect(updated.status).toBe(200);
    expect(updated.body.currency.code).toBe('USD');
    expect(updated.body.currency.symbol).toBe('$');

    const persisted = await request(app)
      .get('/api/settings')
      .set('Authorization', `Bearer ${counterToken}`);
    expect(persisted.status).toBe(200);
    expect(persisted.body.currency.code).toBe('USD');
  });

  it('exports 4-column Client Stock Sheet with GH₵ format and red Expected Amount total row', async () => {
    const app = createApp();
    const login = await request(app)
      .post('/api/auth/login')
      .send({ identifier: 'admin@stocktake.local', password: 'admin123' });
    const token = login.body.token as string;

    for (const endpoint of ['/api/products/export.xlsx', '/api/sessions/1/export.xlsx']) {
      const res = await request(app)
        .get(endpoint)
        .set('Authorization', `Bearer ${token}`)
        .buffer(true)
        .parse((r, cb) => {
          const chunks: Buffer[] = [];
          r.on('data', (c: Buffer) => chunks.push(c));
          r.on('end', () => cb(null, Buffer.concat(chunks)));
        });

      expect(res.status).toBe(200);
      const wb = new ExcelJS.Workbook();
      await wb.xlsx.load(res.body);

      const clientSheet = wb.getWorksheet('Client Stock Sheet');
      expect(clientSheet).toBeDefined();
      expect(clientSheet!.getRow(1).values).toEqual([
        undefined,
        'Product',
        'Quantity',
        'Unit Price',
        'Expected Total',
      ]);

      const firstDataRow = clientSheet!.getRow(2);
      expect(firstDataRow.getCell(3).numFmt).toContain('GH₵');

      const totalRow = clientSheet!.getRow(clientSheet!.rowCount);
      expect(totalRow.getCell(1).value).toBe('Expected Amount');
      expect(totalRow.getCell(4).numFmt).toContain('GH₵');
      const fill = totalRow.getCell(4).fill as ExcelJS.FillPattern;
      expect(fill.fgColor?.argb).toBe('FFFF0000');
    }
  });
});
