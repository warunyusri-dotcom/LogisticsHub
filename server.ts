import 'dotenv/config';
import express from 'express';
import path from 'node:path';
import {
  requireAdmin,
  signAdminToken,
  verifyAdminCredentials,
  type AuthenticatedRequest,
} from './server/auth.ts';
import {
  createShipment,
  deleteShipment,
  listShipments,
  updateShipment,
} from './server/store.ts';
import { computeShipmentStats } from './src/utils/shipmentLogic.ts';

const PORT = Number(process.env.PORT) || 3000;
const IS_PROD = process.env.NODE_ENV === 'production';

async function startServer(): Promise<void> {
  const app = express();
  app.disable('x-powered-by');
  app.use(express.json({ limit: '1mb' }));

  app.get('/api/health', (_req, res) => {
    res.json({ ok: true });
  });

  app.post('/api/auth/login', (req, res) => {
    const body = req.body as { username?: unknown; password?: unknown } | undefined;
    const username = typeof body?.username === 'string' ? body.username : '';
    const password = typeof body?.password === 'string' ? body.password : '';

    if (!verifyAdminCredentials(username, password)) {
      res.status(401).json({ error: 'ชื่อผู้ใช้หรือรหัสผ่านไม่ถูกต้อง' });
      return;
    }

    const session = signAdminToken(username.trim());
    res.json({
      token: session.token,
      username: username.trim(),
      expiresAt: session.expiresAt,
    });
  });

  app.get('/api/auth/me', requireAdmin, (req: AuthenticatedRequest, res) => {
    res.json({
      authenticated: true,
      username: req.adminUser?.sub ?? 'admin',
      expiresAt: req.adminUser?.exp ?? null,
    });
  });

  app.get('/api/shipments', async (_req, res) => {
    try {
      const shipments = await listShipments();
      const stats = computeShipmentStats(shipments);
      res.json({ shipments, stats });
    } catch {
      res.status(500).json({ error: 'ไม่สามารถโหลดข้อมูลรายการขนส่งได้' });
    }
  });

  app.post('/api/shipments', requireAdmin, async (req, res) => {
    try {
      const result = await createShipment(req.body);
      if (!result.ok) {
        res.status(result.status).json({ error: result.error, errors: result.errors });
        return;
      }
      res.status(201).json({ shipment: result.shipment });
    } catch {
      res.status(500).json({ error: 'เกิดข้อผิดพลาดในการบันทึกรายการขนส่ง' });
    }
  });

  app.put('/api/shipments/:id', requireAdmin, async (req, res) => {
    try {
      const id = String(req.params.id ?? '');
      const result = await updateShipment(id, req.body);
      if (!result.ok) {
        res.status(result.status).json({ error: result.error, errors: result.errors });
        return;
      }
      res.json({ shipment: result.shipment });
    } catch {
      res.status(500).json({ error: 'เกิดข้อผิดพลาดในการแก้ไขรายการขนส่ง' });
    }
  });

  app.delete('/api/shipments/:id', requireAdmin, async (req, res) => {
    try {
      const id = String(req.params.id ?? '');
      const result = await deleteShipment(id);
      if (!result.ok) {
        res.status(result.status).json({ error: result.error });
        return;
      }
      res.json({ deletedId: result.deletedId });
    } catch {
      res.status(500).json({ error: 'เกิดข้อผิดพลาดในการลบรายการขนส่ง' });
    }
  });

  if (IS_PROD) {
    const distDir = path.resolve(process.cwd(), 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      res.sendFile(path.resolve(distDir, 'index.html'));
    });
  } else {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Server listening on http://localhost:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
