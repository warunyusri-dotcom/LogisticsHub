import type { Shipment, ShipmentInput, ShipmentStats } from '../types/shipment';

export interface ShipmentsResponse {
  shipments: Shipment[];
  stats: ShipmentStats;
}

export interface LoginResponse {
  token: string;
  username: string;
  expiresAt: number;
}

export class ApiError extends Error {
  status: number;
  fieldErrors?: Record<string, string>;

  constructor(message: string, status: number, fieldErrors?: Record<string, string>) {
    super(message);
    this.status = status;
    this.fieldErrors = fieldErrors;
  }
}

async function parseJsonResponse<T>(res: Response): Promise<T> {
  const data = (await res.json().catch(() => ({}))) as Record<string, unknown>;
  if (!res.ok) {
    const message =
      typeof data.error === 'string' ? data.error : 'เกิดข้อผิดพลาดในการเชื่อมต่อเซิร์ฟเวอร์';
    const fieldErrors =
      data.errors && typeof data.errors === 'object'
        ? (data.errors as Record<string, string>)
        : undefined;
    throw new ApiError(message, res.status, fieldErrors);
  }
  return data as T;
}

export async function fetchShipments(): Promise<ShipmentsResponse> {
  const res = await fetch('/api/shipments', {
    headers: { Accept: 'application/json' },
  });
  return parseJsonResponse<ShipmentsResponse>(res);
}

export async function loginAdmin(username: string, password: string): Promise<LoginResponse> {
  const res = await fetch('/api/auth/login', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Accept: 'application/json',
    },
    body: JSON.stringify({ username, password }),
  });
  return parseJsonResponse<LoginResponse>(res);
}

export async function verifySession(token: string): Promise<{ authenticated: boolean; username: string }> {
  const res = await fetch('/api/auth/me', {
    headers: {
      Authorization: `Bearer ${token}`,
      Accept: 'application/json',
    },
  });
  return parseJsonResponse<{ authenticated: boolean; username: string }>(res);
}

export async function createShipmentApi(
  token: string,
  input: ShipmentInput
): Promise<{ shipment: Shipment }> {
  const res = await fetch('/api/shipments', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${token}`,
      Accept: 'application/json',
    },
    body: JSON.stringify(input),
  });
  return parseJsonResponse<{ shipment: Shipment }>(res);
}

export async function updateShipmentApi(
  token: string,
  id: string,
  input: ShipmentInput
): Promise<{ shipment: Shipment }> {
  const res = await fetch(`/api/shipments/${encodeURIComponent(id)}`, {
    method: 'PUT',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${token}`,
      Accept: 'application/json',
    },
    body: JSON.stringify(input),
  });
  return parseJsonResponse<{ shipment: Shipment }>(res);
}

export async function deleteShipmentApi(
  token: string,
  id: string
): Promise<{ deletedId: string }> {
  const res = await fetch(`/api/shipments/${encodeURIComponent(id)}`, {
    method: 'DELETE',
    headers: {
      Authorization: `Bearer ${token}`,
      Accept: 'application/json',
    },
  });
  return parseJsonResponse<{ deletedId: string }>(res);
}
