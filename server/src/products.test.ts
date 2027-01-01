import { describe, it, expect, beforeEach, afterEach } from 'vitest';
import request from 'supertest';
import { initDatabase, closeDb } from './db/database.js';
import { createApp } from './app.js';

describe('Product Catalog & CSV/Excel Import-Export', () => {
  beforeEach(() => {
    initDatabase({ dbPath: ':memory:', seed: true });
  });

  afterEach(() => {
    closeDb();
  });

  it('supports CRUD, CSV export, Excel export, and CSV import upsert', async () => {
    const app = createApp();
    const login = await request(app)
      .post('/api/auth/login')
      .send({ identifier: 'admin@stocktake.local', password: 'admin123' });
    const token = login.body.token as string;

    const csvExport = await request(app)
      .get('/api/products/export.csv')
      .set('Authorization', `Bearer ${token}`);
    expect(csvExport.status).toBe(200);
    expect(csvExport.text).toContain('ELC-1001');

    const xlsxExport = await request(app)
      .get('/api/products/export.xlsx')
      .set('Authorization', `Bearer ${token}`);
    expect(xlsxExport.status).toBe(200);
    expect(xlsxExport.headers['content-type']).toContain('spreadsheetml');

    const csvBody = [
      'SKU,Name,Category,Unit,Unit Cost,Quantity On Hand,Low Stock Threshold,Location',
      'NEW-9001,Industrial Label Printer,Electronics,pcs,149.99,12,4,Aisle A - Bin 9',
      'ELC-1001,USB-C Docking Station Pro,Electronics,pcs,52.00,30,10,Aisle A - Bin 1',
    ].join('\n');

    const imp = await request(app)
      .post('/api/products/import')
      .set('Authorization', `Bearer ${token}`)
      .attach('file', Buffer.from(csvBody, 'utf-8'), 'import.csv');
    expect(imp.status).toBe(200);
    expect(imp.body).toEqual({ imported: 1, updated: 1, skipped: 0 });

    const list = await request(app)
      .get('/api/products?q=NEW-9001')
      .set('Authorization', `Bearer ${token}`);
    expect(list.status).toBe(200);
    expect(list.body.products.length).toBe(1);
    expect(list.body.products[0].name).toBe('Industrial Label Printer');
  });
});
