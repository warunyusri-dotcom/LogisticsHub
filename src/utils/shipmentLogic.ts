import {
  DELIVERY_STATUSES,
  type DeliveryStatus,
  type Shipment,
  type ShipmentFilters,
  type ShipmentInput,
  type ShipmentStats,
  type SortDirection,
  type SortField,
} from '../types/shipment.ts';

export const CARGO_THUMBNAIL_MAP = {
  electronics: '/src/assets/images/cargo_electronics_boxes_1797316837493.jpg',
  food: '/src/assets/images/cargo_food_beverage_1797316835285.jpg',
  industrial: '/src/assets/images/cargo_industrial_materials_1797316836607.jpg',
  retail: '/src/assets/images/cargo_retail_parcels_1797316835192.jpg',
} as const;

export const HERO_FLEET_IMAGE = '/src/assets/images/thai_logistics_fleet_hub_1797316834834.jpg';

const STATUS_SET = new Set<string>(DELIVERY_STATUSES);

export function isValidDeliveryStatus(value: string): value is DeliveryStatus {
  return STATUS_SET.has(value);
}

export function isSafeImageUrl(rawUrl: string): boolean {
  const trimmed = rawUrl.trim();
  if (!trimmed) {
    return true;
  }
  if (trimmed.startsWith('/src/assets/') || trimmed.startsWith('/assets/')) {
    return !trimmed.includes('..');
  }
  try {
    const parsed = new URL(trimmed);
    return parsed.protocol === 'https:' || parsed.protocol === 'http:';
  } catch {
    return false;
  }
}

export function resolveShipmentThumbnail(imageUrl: string, productName: string): string {
  const trimmed = imageUrl.trim();
  if (trimmed && isSafeImageUrl(trimmed)) {
    try {
      if (trimmed.startsWith('/')) {
        return trimmed;
      }
      const parsed = new URL(trimmed);
      if (parsed.hostname !== 'example.com' && !parsed.hostname.endsWith('.example.com')) {
        return trimmed;
      }
    } catch {
      // Fallback to local categorized cargo photo
    }
  }

  const name = productName.toLowerCase();
  if (
    /ไฟฟ้า|อิเล็กทรอนิกส์|คอมพิวเตอร์|สมาร์ทโฮม|กล้อง|โซลาร์เซลล์|เครื่องเสียง|ดนตรี|หม้อทอด/.test(
      name
    )
  ) {
    return CARGO_THUMBNAIL_MAP.electronics;
  }
  if (
    /อาหาร|เครื่องดื่ม|ผลไม้|กาแฟ|ชา|นม|โยเกิร์ต|ข้าวสาร|เบเกอรี่|น้ำตาล|แป้ง|น้ำมันพืช|ซอส|ซีฟู้ด|แช่แข็ง/.test(
      name
    )
  ) {
    return CARGO_THUMBNAIL_MAP.food;
  }
  if (
    /วัสดุก่อสร้าง|อะไหล่|เครื่องจักร|เครื่องมือช่าง|ประปา|ท่อ|กระจก|อลูมิเนียม|กระเบื้อง|ยางพารา|ปุ๋ย|เกษตร|อุตสาหกรรม/.test(
      name
    )
  ) {
    return CARGO_THUMBNAIL_MAP.industrial;
  }
  return CARGO_THUMBNAIL_MAP.retail;
}

export function parseCsvLine(line: string): string[] {
  const cells: string[] = [];
  let current = '';
  let inQuotes = false;

  for (let i = 0; i < line.length; i += 1) {
    const char = line[i];
    if (char === '"') {
      if (inQuotes && line[i + 1] === '"') {
        current += '"';
        i += 1;
      } else {
        inQuotes = !inQuotes;
      }
    } else if (char === ',' && !inQuotes) {
      cells.push(current.trim());
      current = '';
    } else {
      current += char;
    }
  }
  cells.push(current.trim());
  return cells;
}

export function parseShipmentsCsv(csvText: string): Shipment[] {
  const lines = csvText
    .replace(/\r\n/g, '\n')
    .split('\n')
    .map((line) => line.trim())
    .filter((line) => line.length > 0);

  if (lines.length <= 1) {
    return [];
  }

  const nowIso = new Date().toISOString();
  const shipments: Shipment[] = [];

  for (let i = 1; i < lines.length; i += 1) {
    const cols = parseCsvLine(lines[i]);
    if (cols.length < 11) {
      continue;
    }

    const sequence = Number.parseInt(cols[0], 10);
    const quantity = Number.parseInt(cols[7], 10);
    const statusRaw = cols[10];
    const status: DeliveryStatus = isValidDeliveryStatus(statusRaw)
      ? statusRaw
      : 'รอดำเนินการ';

    const productCode = cols[1];
    shipments.push({
      id: productCode || `shipment-${i}`,
      sequence: Number.isFinite(sequence) ? sequence : i,
      productCode,
      productName: cols[2],
      imageUrl: cols[3],
      licensePlate: cols[4],
      destination: cols[5],
      driverName: cols[6],
      quantity: Number.isFinite(quantity) && quantity >= 0 ? quantity : 0,
      loadTime: normalizeTimeDisplay(cols[8]),
      unloadTime: normalizeTimeDisplay(cols[9]),
      status,
      updatedAt: nowIso,
    });
  }

  return shipments;
}

export function normalizeTimeDisplay(value: string): string {
  const trimmed = value.trim();
  const match = /^(\d{1,2}):(\d{2})$/.exec(trimmed);
  if (!match) {
    return trimmed;
  }
  const hour = Number.parseInt(match[1], 10);
  const minute = Number.parseInt(match[2], 10);
  if (hour < 0 || hour > 23 || minute < 0 || minute > 59) {
    return trimmed;
  }
  return `${String(hour).padStart(2, '0')}:${String(minute).padStart(2, '0')}`;
}

export function filterShipments(
  shipments: readonly Shipment[],
  filters: ShipmentFilters
): Shipment[] {
  const q = filters.query.trim().toLowerCase();

  return shipments.filter((item) => {
    if (filters.status !== 'all' && item.status !== filters.status) {
      return false;
    }
    if (!q) {
      return true;
    }
    const haystack = [
      String(item.sequence),
      item.productCode,
      item.productName,
      item.licensePlate,
      item.destination,
      item.driverName,
      item.status,
    ]
      .join(' ')
      .toLowerCase();

    return haystack.includes(q);
  });
}

export function sortShipments(
  shipments: readonly Shipment[],
  sortBy: SortField,
  sortDir: SortDirection
): Shipment[] {
  const multiplier = sortDir === 'asc' ? 1 : -1;
  return [...shipments].sort((a, b) => {
    switch (sortBy) {
      case 'sequence':
        return (a.sequence - b.sequence) * multiplier;
      case 'quantity':
        return (a.quantity - b.quantity) * multiplier;
      case 'productCode':
        return a.productCode.localeCompare(b.productCode, 'th') * multiplier;
      case 'loadTime':
        return normalizeTimeDisplay(a.loadTime).localeCompare(normalizeTimeDisplay(b.loadTime)) * multiplier;
      case 'status':
        return a.status.localeCompare(b.status, 'th') * multiplier;
      default:
        return 0;
    }
  });
}

export function computeShipmentStats(shipments: readonly Shipment[]): ShipmentStats {
  let delivered = 0;
  let inTransit = 0;
  let crossRegion = 0;
  let pending = 0;
  let totalUnits = 0;

  for (const item of shipments) {
    totalUnits += item.quantity;
    if (item.status === 'จัดส่งสำเร็จ') {
      delivered += 1;
    } else if (item.status === 'กำลังจัดส่ง') {
      inTransit += 1;
    } else if (item.status === 'อยู่ระหว่างขนส่งข้ามภาค') {
      crossRegion += 1;
    } else {
      pending += 1;
    }
  }

  return {
    total: shipments.length,
    delivered,
    inTransit,
    crossRegion,
    pending,
    totalUnits,
  };
}

export type ShipmentValidationErrors = Partial<Record<keyof ShipmentInput, string>>;

export function validateShipmentInput(input: ShipmentInput): {
  valid: boolean;
  errors: ShipmentValidationErrors;
  normalized: {
    sequence?: number;
    productCode: string;
    productName: string;
    imageUrl: string;
    licensePlate: string;
    destination: string;
    driverName: string;
    quantity: number;
    loadTime: string;
    unloadTime: string;
    status: DeliveryStatus;
  };
} {
  const errors: ShipmentValidationErrors = {};

  const productCode = String(input.productCode ?? '').trim();
  const productName = String(input.productName ?? '').trim();
  const imageUrl = String(input.imageUrl ?? '').trim();
  const licensePlate = String(input.licensePlate ?? '').trim();
  const destination = String(input.destination ?? '').trim();
  const driverName = String(input.driverName ?? '').trim();
  const loadTimeRaw = String(input.loadTime ?? '').trim();
  const unloadTimeRaw = String(input.unloadTime ?? '').trim();
  const statusRaw = String(input.status ?? '').trim();

  if (!productCode) {
    errors.productCode = 'กรุณาระบุรหัสสินค้า (เช่น TH-LOG-051)';
  } else if (productCode.length > 40) {
    errors.productCode = 'รหัสสินค้าต้องไม่เกิน 40 ตัวอักษร';
  }

  if (!productName) {
    errors.productName = 'กรุณาระบุชื่อสินค้า';
  } else if (productName.length > 160) {
    errors.productName = 'ชื่อสินค้าต้องไม่เกิน 160 ตัวอักษร';
  }

  if (imageUrl && !isSafeImageUrl(imageUrl)) {
    errors.imageUrl = 'URL รูปภาพต้องขึ้นต้นด้วย http://, https:// หรือ /src/assets/';
  }

  if (!licensePlate) {
    errors.licensePlate = 'กรุณาระบุทะเบียนรถ';
  }

  if (!destination) {
    errors.destination = 'กรุณาระบุสถานที่จัดส่ง (จังหวัด/เขต)';
  }

  if (!driverName) {
    errors.driverName = 'กรุณาระบุชื่อผู้จัดส่ง (พนักงานขับรถ)';
  }

  const quantityNum =
    typeof input.quantity === 'number'
      ? input.quantity
      : Number.parseInt(String(input.quantity ?? '').trim(), 10);

  if (!Number.isInteger(quantityNum) || quantityNum <= 0 || quantityNum > 1000000) {
    errors.quantity = 'กรุณาระบุจำนวนสินค้าเป็นตัวเลขมากกว่า 0';
  }

  const timePattern = /^(\d{1,2}):(\d{2})$/;
  const validateTime = (val: string) => {
    const match = timePattern.exec(val);
    if (!match) return false;
    const h = Number.parseInt(match[1], 10);
    const m = Number.parseInt(match[2], 10);
    return h >= 0 && h <= 23 && m >= 0 && m <= 59;
  };

  if (!loadTimeRaw || !validateTime(loadTimeRaw)) {
    errors.loadTime = 'กรุณาระบุเวลาขึ้นสินค้าในรูปแบบ HH:MM (เช่น 08:30)';
  }

  if (!unloadTimeRaw || !validateTime(unloadTimeRaw)) {
    errors.unloadTime = 'กรุณาระบุเวลาลงสินค้าในรูปแบบ HH:MM (เช่น 11:00)';
  }

  if (!isValidDeliveryStatus(statusRaw)) {
    errors.status = 'กรุณาเลือกสถานะการจัดส่งที่ถูกต้อง';
  }

  let parsedSequence: number | undefined;
  if (input.sequence !== undefined && String(input.sequence).trim() !== '') {
    const seqNum = Number(input.sequence);
    if (!Number.isInteger(seqNum) || seqNum <= 0) {
      errors.sequence = 'ลำดับต้องเป็นจำนวนเต็มบวก';
    } else {
      parsedSequence = seqNum;
    }
  }

  return {
    valid: Object.keys(errors).length === 0,
    errors,
    normalized: {
      sequence: parsedSequence,
      productCode,
      productName,
      imageUrl,
      licensePlate,
      destination,
      driverName,
      quantity: Number.isInteger(quantityNum) ? quantityNum : 0,
      loadTime: normalizeTimeDisplay(loadTimeRaw),
      unloadTime: normalizeTimeDisplay(unloadTimeRaw),
      status: isValidDeliveryStatus(statusRaw) ? statusRaw : 'รอดำเนินการ',
    },
  };
}

export function getNextProductCode(shipments: readonly Shipment[]): string {
  let maxNumber = shipments.length;
  for (const item of shipments) {
    const match = /^TH-LOG-(\d+)$/i.exec(item.productCode.trim());
    if (match) {
      const n = Number.parseInt(match[1], 10);
      if (n > maxNumber) {
        maxNumber = n;
      }
    }
  }
  return `TH-LOG-${String(maxNumber + 1).padStart(3, '0')}`;
}
