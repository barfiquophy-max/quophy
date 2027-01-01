import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import fs from 'node:fs';
import path from 'node:path';
import { authRouter } from './routes/auth.js';
import { dashboardRouter } from './routes/dashboard.js';
import { productsRouter } from './routes/products.js';
import { sessionsRouter } from './routes/sessions.js';
import { auditRouter } from './routes/audit.js';
import { settingsRouter } from './routes/settings.js';

export function createApp(): express.Express {
  const app = express();

  app.use(helmet({ contentSecurityPolicy: false }));
  app.use(cors());
  app.use(express.json({ limit: '5mb' }));

  app.get('/api/health', (_req, res) => {
    res.json({ status: 'ok', service: 'quophy-stocktake', timestamp: new Date().toISOString() });
  });

  app.use('/api', authRouter);
  app.use('/api', dashboardRouter);
  app.use('/api', productsRouter);
  app.use('/api', sessionsRouter);
  app.use('/api', auditRouter);
  app.use('/api', settingsRouter);

  const clientDist = process.env.STOCKTAKE_CLIENT_DIST || path.resolve(process.cwd(), '..', 'client', 'dist');
  if (fs.existsSync(clientDist)) {
    app.use(express.static(clientDist));
    app.get('*', (req, res, next) => {
      if (req.path.startsWith('/api')) {
        next();
        return;
      }
      res.sendFile(path.join(clientDist, 'index.html'));
    });
  }

  app.use((err: Error, _req: express.Request, res: express.Response, _next: express.NextFunction) => {
    console.error(err);
    res.status(500).json({ error: 'Internal server error' });
  });

  return app;
}
