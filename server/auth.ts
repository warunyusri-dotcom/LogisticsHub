import { createHmac, randomBytes, scryptSync, timingSafeEqual } from 'node:crypto';
import type { NextFunction, Request, Response } from 'express';

const TOKEN_TTL_MS = 8 * 60 * 60 * 1000;
const SESSION_SECRET = process.env.SESSION_SECRET?.trim() || randomBytes(32).toString('hex');

const DEFAULT_ADMIN_SALT = 'siamfreight_salt_v1';
const DEFAULT_ADMIN_HASH =
  'c99b0412785eb1ad885dc9181887e5a41429fa37db588451fe688e209f9c0b107132192c83b1370d3d9381d4f50231309de88fa54ff79ec8c7b55cce8da2ff34';

export interface AdminTokenPayload {
  sub: string;
  role: 'admin';
  exp: number;
}

export interface AuthenticatedRequest extends Request {
  adminUser?: AdminTokenPayload;
}

function safeCompareStrings(a: string, b: string): boolean {
  const bufA = Buffer.from(a, 'utf8');
  const bufB = Buffer.from(b, 'utf8');
  if (bufA.length !== bufB.length) {
    return false;
  }
  return timingSafeEqual(bufA, bufB);
}

export function verifyAdminCredentials(username: string, password: string): boolean {
  const expectedUsername = process.env.ADMIN_USERNAME?.trim() || 'admin';
  const normalizedUser = username.trim();
  if (!normalizedUser || !password) {
    return false;
  }

  const userMatches = safeCompareStrings(normalizedUser, expectedUsername);
  const envPassword = process.env.ADMIN_PASSWORD;

  if (envPassword && envPassword.length > 0) {
    const salt = randomBytes(16).toString('hex');
    const derivedExpected = scryptSync(envPassword, salt, 64);
    const derivedProvided = scryptSync(password, salt, 64);
    return userMatches && timingSafeEqual(derivedExpected, derivedProvided);
  }

  const derivedProvided = scryptSync(password, DEFAULT_ADMIN_SALT, 64);
  const expectedHashBuf = Buffer.from(DEFAULT_ADMIN_HASH, 'hex');
  return userMatches && timingSafeEqual(derivedProvided, expectedHashBuf);
}

export function signAdminToken(username: string): { token: string; expiresAt: number } {
  const expiresAt = Date.now() + TOKEN_TTL_MS;
  const payload: AdminTokenPayload = {
    sub: username,
    role: 'admin',
    exp: expiresAt,
  };
  const encodedPayload = Buffer.from(JSON.stringify(payload), 'utf8').toString('base64url');
  const signature = createHmac('sha256', SESSION_SECRET)
    .update(encodedPayload)
    .digest('base64url');

  return {
    token: `${encodedPayload}.${signature}`,
    expiresAt,
  };
}

export function verifyAdminToken(token: string): AdminTokenPayload | null {
  const parts = token.split('.');
  if (parts.length !== 2) {
    return null;
  }

  const [encodedPayload, providedSig] = parts;
  if (!encodedPayload || !providedSig) {
    return null;
  }

  const expectedSig = createHmac('sha256', SESSION_SECRET)
    .update(encodedPayload)
    .digest('base64url');

  if (!safeCompareStrings(providedSig, expectedSig)) {
    return null;
  }

  try {
    const parsed = JSON.parse(
      Buffer.from(encodedPayload, 'base64url').toString('utf8')
    ) as AdminTokenPayload;

    if (
      !parsed ||
      parsed.role !== 'admin' ||
      typeof parsed.sub !== 'string' ||
      typeof parsed.exp !== 'number' ||
      parsed.exp <= Date.now()
    ) {
      return null;
    }

    return parsed;
  } catch {
    return null;
  }
}

export function requireAdmin(req: AuthenticatedRequest, res: Response, next: NextFunction): void {
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    res.status(401).json({ error: 'กรุณาเข้าสู่ระบบผู้ดูแลระบบก่อนดำเนินการ' });
    return;
  }

  const token = authHeader.slice('Bearer '.length).trim();
  const payload = verifyAdminToken(token);
  if (!payload) {
    res.status(401).json({ error: 'เซสชันหมดอายุหรือไม่ถูกต้อง กรุณาเข้าสู่ระบบใหม่' });
    return;
  }

  req.adminUser = payload;
  next();
}
