import express, { type Express } from 'express';
import {
  requireAdmin,
  signAdminToken,
  verifyAdminCredentials,
  type AuthenticatedRequest,
} from './auth.ts';
import {
  createShipment,
  deleteShipment,
  listShipments,
  updateShipment,
} from './store.ts';
import { computeShipmentStats } from '../src/utils/shipmentLogic.ts';

export function createApiApp(): Express {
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

  return app;
}
