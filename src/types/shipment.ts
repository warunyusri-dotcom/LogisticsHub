export const DELIVERY_STATUSES = [
  'จัดส่งสำเร็จ',
  'กำลังจัดส่ง',
  'อยู่ระหว่างขนส่งข้ามภาค',
  'รอดำเนินการ',
] as const;

export type DeliveryStatus = (typeof DELIVERY_STATUSES)[number];

export interface Shipment {
  id: string;
  sequence: number;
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
  updatedAt: string;
}

export interface ShipmentInput {
  sequence?: number;
  productCode: string;
  productName: string;
  imageUrl: string;
  licensePlate: string;
  destination: string;
  driverName: string;
  quantity: number | string;
  loadTime: string;
  unloadTime: string;
  status: DeliveryStatus;
}

export type SortField = 'sequence' | 'productCode' | 'quantity' | 'loadTime' | 'status';
export type SortDirection = 'asc' | 'desc';

export interface ShipmentFilters {
  query: string;
  status: DeliveryStatus | 'all';
}

export interface ShipmentStats {
  total: number;
  delivered: number;
  inTransit: number;
  crossRegion: number;
  pending: number;
  totalUnits: number;
}
