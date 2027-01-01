import { describe, it, expect, beforeEach, afterEach } from 'vitest';
import request from 'supertest';
import { initDatabase, closeDb } from './db/database.js';
import { createApp } from './app.js';

describe('Step 3: Database, Auth & RBAC', () => {
  beforeEach(() => {
    initDatabase({ dbPath: ':memory:', seed: true });
  });

  afterEach(() => {
    closeDb();
  });

  it('responds to /api/health', async () => {
    const app = createApp();
    const res = await request(app).get('/api/health');
    expect(res.status).toBe(200);
    expect(res.body.status).toBe('ok');
  });

  it('logs in seeded admin and enforces role permissions', async () => {
    const app = createApp();

    const adminLogin = await request(app)
      .post('/api/auth/login')
      .send({ email: 'admin@stocktake.local', password: 'admin123' });
    expect(adminLogin.status).toBe(200);
    expect(adminLogin.body.token).toBeTruthy();
    expect(adminLogin.body.user.role).toBe('admin');

    const me = await request(app)
      .get('/api/auth/me')
      .set('Authorization', `Bearer ${adminLogin.body.token}`);
    expect(me.status).toBe(200);
    expect(me.body.user.email).toBe('admin@stocktake.local');

    const counterLogin = await request(app)
      .post('/api/auth/login')
      .send({ email: 'counter@stocktake.local', password: 'counter123' });
    expect(counterLogin.status).toBe(200);

    const forbidden = await request(app)
      .get('/api/users')
      .set('Authorization', `Bearer ${counterLogin.body.token}`);
    expect(forbidden.status).toBe(403);

    const created = await request(app)
      .post('/api/users')
      .set('Authorization', `Bearer ${adminLogin.body.token}`)
      .send({ name: 'Taylor View', email: 'viewer@stocktake.local', password: 'password123', role: 'viewer' });
    expect(created.status).toBe(201);
    expect(created.body.user.role).toBe('viewer');
  });

  it('registers a new account and allows login by username or email', async () => {
    const app = createApp();

    const reg = await request(app)
      .post('/api/auth/register')
      .send({ name: 'ilmah', email: 'ilmah@stocktake.local', password: 'secret123' });
    expect(reg.status).toBe(201);
    expect(reg.body.token).toBeTruthy();
    expect(reg.body.user.role).toBe('counter');

    const byUsername = await request(app)
      .post('/api/auth/login')
      .send({ identifier: 'ilmah', password: 'secret123' });
    expect(byUsername.status).toBe(200);
    expect(byUsername.body.user.email).toBe('ilmah@stocktake.local');
  });

  it('starts clean by default and promotes the first registered user to admin', async () => {
    closeDb();
    initDatabase({ dbPath: ':memory:' });
    const app = createApp();

    const before = await request(app).get('/api/auth/setup-status');
    expect(before.status).toBe(200);
    expect(before.body).toEqual({ needsSetup: true });

    const first = await request(app)
      .post('/api/auth/register')
      .send({ name: 'Kwame Mensah', email: 'kwame@company.gh', password: 'strongpassword' });
    expect(first.status).toBe(201);
    expect(first.body.user.role).toBe('admin');

    const after = await request(app).get('/api/auth/setup-status');
    expect(after.status).toBe(200);
    expect(after.body).toEqual({ needsSetup: false });

    const second = await request(app)
      .post('/api/auth/register')
      .send({ name: 'Ama Boateng', email: 'ama@company.gh', password: 'strongpassword' });
    expect(second.status).toBe(201);
    expect(second.body.user.role).toBe('counter');
  });
});
