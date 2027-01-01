import { describe, it, expect, beforeEach, afterEach } from 'vitest';
import request from 'supertest';
import { initDatabase, closeDb } from './db/database.js';
import { createApp } from './app.js';

describe('Stock-Taking Sessions & Variance Flow', () => {
  beforeEach(() => {
    initDatabase({ dbPath: ':memory:', seed: true });
  });

  afterEach(() => {
    closeDb();
  });

  it('creates a session, records a count with variance, exports CSV, and applies adjustments', async () => {
    const app = createApp();

    const login = await request(app)
      .post('/api/auth/login')
      .send({ identifier: 'admin@stocktake.local', password: 'admin123' });
    const token = login.body.token as string;

    const created = await request(app)
      .post('/api/sessions')
      .set('Authorization', `Bearer ${token}`)
      .send({ title: 'Hardware Audit', category_filter: 'Hardware' });
    expect(created.status).toBe(201);
    const sessionId = created.body.session.id as number;

    const detail = await request(app)
      .get(`/api/sessions/${sessionId}`)
      .set('Authorization', `Bearer ${token}`);
    expect(detail.status).toBe(200);
    expect(detail.body.items.length).toBe(1);

    const item = detail.body.items[0];
    expect(item.expected_qty).toBe(4);

    const recorded = await request(app)
      .patch(`/api/sessions/${sessionId}/counts/${item.product_id}`)
      .set('Authorization', `Bearer ${token}`)
      .send({ counted_qty: 6, reason: 'Found 2 extra kits' });
    expect(recorded.status).toBe(200);
    expect(recorded.body.item.variance_qty).toBe(2);
    expect(recorded.body.item.variance_value).toBe(28);

    const csv = await request(app)
      .get(`/api/sessions/${sessionId}/export.csv`)
      .set('Authorization', `Bearer ${token}`);
    expect(csv.status).toBe(200);
    expect(csv.text).toContain('HDW-4001');
    expect(csv.text).toContain('Found 2 extra kits');

    const completed = await request(app)
      .post(`/api/sessions/${sessionId}/complete`)
      .set('Authorization', `Bearer ${token}`)
      .send({ applyAdjustments: true });
    expect(completed.status).toBe(200);
    expect(completed.body.session.status).toBe('completed');

    const products = await request(app)
      .get('/api/products?category=Hardware')
      .set('Authorization', `Bearer ${token}`);
    expect(products.body.products[0].quantity_on_hand).toBe(6);
  });
});
