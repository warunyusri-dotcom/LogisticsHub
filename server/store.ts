import fs from 'node:fs/promises';
import path from 'node:path';
import type { Shipment, ShipmentInput } from '../src/types/shipment.ts';
import { parseShipmentsCsv, validateShipmentInput } from '../src/utils/shipmentLogic.ts';
import { SEED_CSV } from './seedData.ts';

const DATA_DIR = process.env.VERCEL
  ? path.resolve('/tmp', 'siamfreight-data')
  : path.resolve(process.cwd(), 'data');
const DB_PATH = path.resolve(DATA_DIR, 'shipments.json');

if (!DB_PATH.startsWith(DATA_DIR + path.sep)) {
  throw new Error('Invalid database path');
}

let writeQueue: Promise<void> = Promise.resolve();

async function ensureStoreInitialized(): Promise<Shipment[]> {
  await fs.mkdir(DATA_DIR, { recursive: true });
  try {
    const raw = await fs.readFile(DB_PATH, 'utf8');
    const parsed = JSON.parse(raw) as Shipment[];
    if (Array.isArray(parsed) && parsed.length > 0) {
      return parsed;
    }
  } catch {
    // Seed initial records on first boot
  }

  const seeded = parseShipmentsCsv(SEED_CSV);
  await atomicWriteShipments(seeded);
  return seeded;
}

async function atomicWriteShipments(shipments: Shipment[]): Promise<void> {
  await fs.mkdir(DATA_DIR, { recursive: true });
  const tempPath = path.resolve(DATA_DIR, `shipments.${Date.now()}.tmp`);
  if (!tempPath.startsWith(DATA_DIR + path.sep)) {
    throw new Error('Invalid temporary file path');
  }
  await fs.writeFile(tempPath, JSON.stringify(shipments, null, 2), 'utf8');
  await fs.rename(tempPath, DB_PATH);
}

function enqueueMutation<T>(fn: () => Promise<T>): Promise<T> {
  const result = writeQueue.then(fn, fn);
  writeQueue = result.then(
    () => undefined,
    () => undefined
  );
  return result;
}

export async function listShipments(): Promise<Shipment[]> {
  const shipments = await ensureStoreInitialized();
  return [...shipments].sort((a, b) => a.sequence - b.sequence);
}

export async function createShipment(input: ShipmentInput): Promise<{
  ok: boolean;
  status: number;
  error?: string;
  errors?: Record<string, string>;
  shipment?: Shipment;
}> {
  return enqueueMutation(async () => {
    const validation = validateShipmentInput(input);
    if (!validation.valid) {
      return {
        ok: false,
        status: 400,
        error: 'ข้อมูลรายการขนส่งไม่ถูกต้อง กรุณาตรวจสอบช่องที่มีข้อความแจ้งเตือน',
        errors: validation.errors,
      };
    }

    const shipments = await ensureStoreInitialized();
    const duplicate = shipments.find(
      (item) => item.productCode.toLowerCase() === validation.normalized.productCode.toLowerCase()
    );
    if (duplicate) {
      return {
        ok: false,
        status: 409,
        error: `รหัสสินค้า ${validation.normalized.productCode} มีอยู่ในระบบแล้ว`,
        errors: { productCode: 'รหัสสินค้านี้ถูกใช้งานแล้ว' },
      };
    }

    const maxSeq = shipments.reduce((acc, item) => (item.sequence > acc ? item.sequence : acc), 0);
    const nextSequence = validation.normalized.sequence ?? maxSeq + 1;

    const newShipment: Shipment = {
      id: `${validation.normalized.productCode}-${Date.now()}`,
      sequence: nextSequence,
      productCode: validation.normalized.productCode,
      productName: validation.normalized.productName,
      imageUrl: validation.normalized.imageUrl,
      licensePlate: validation.normalized.licensePlate,
      destination: validation.normalized.destination,
      driverName: validation.normalized.driverName,
      quantity: validation.normalized.quantity,
      loadTime: validation.normalized.loadTime,
      unloadTime: validation.normalized.unloadTime,
      status: validation.normalized.status,
      updatedAt: new Date().toISOString(),
    };

    const nextList = [...shipments, newShipment];
    await atomicWriteShipments(nextList);

    return { ok: true, status: 201, shipment: newShipment };
  });
}

export async function updateShipment(
  id: string,
  input: ShipmentInput
): Promise<{
  ok: boolean;
  status: number;
  error?: string;
  errors?: Record<string, string>;
  shipment?: Shipment;
}> {
  return enqueueMutation(async () => {
    const validation = validateShipmentInput(input);
    if (!validation.valid) {
      return {
        ok: false,
        status: 400,
        error: 'ข้อมูลรายการขนส่งไม่ถูกต้อง กรุณาตรวจสอบช่องที่มีข้อความแจ้งเตือน',
        errors: validation.errors,
      };
    }

    const shipments = await ensureStoreInitialized();
    const index = shipments.findIndex((item) => item.id === id);
    if (index === -1) {
      return { ok: false, status: 404, error: 'ไม่พบรายการขนส่งที่ต้องการแก้ไข' };
    }

    const duplicate = shipments.find(
      (item) =>
        item.id !== id &&
        item.productCode.toLowerCase() === validation.normalized.productCode.toLowerCase()
    );
    if (duplicate) {
      return {
        ok: false,
        status: 409,
        error: `รหัสสินค้า ${validation.normalized.productCode} ซ้ำกับรายการอื่น`,
        errors: { productCode: 'รหัสสินค้านี้ถูกใช้งานแล้ว' },
      };
    }

    const existing = shipments[index];
    const updated: Shipment = {
      ...existing,
      sequence: validation.normalized.sequence ?? existing.sequence,
      productCode: validation.normalized.productCode,
      productName: validation.normalized.productName,
      imageUrl: validation.normalized.imageUrl,
      licensePlate: validation.normalized.licensePlate,
      destination: validation.normalized.destination,
      driverName: validation.normalized.driverName,
      quantity: validation.normalized.quantity,
      loadTime: validation.normalized.loadTime,
      unloadTime: validation.normalized.unloadTime,
      status: validation.normalized.status,
      updatedAt: new Date().toISOString(),
    };

    const nextList = [...shipments];
    nextList[index] = updated;
    await atomicWriteShipments(nextList);

    return { ok: true, status: 200, shipment: updated };
  });
}

export async function deleteShipment(id: string): Promise<{
  ok: boolean;
  status: number;
  error?: string;
  deletedId?: string;
}> {
  return enqueueMutation(async () => {
    const shipments = await ensureStoreInitialized();
    const exists = shipments.some((item) => item.id === id);
    if (!exists) {
      return { ok: false, status: 404, error: 'ไม่พบรายการขนส่งที่ต้องการลบ' };
    }

    const nextList = shipments.filter((item) => item.id !== id);
    await atomicWriteShipments(nextList);
    return { ok: true, status: 200, deletedId: id };
  });
}
