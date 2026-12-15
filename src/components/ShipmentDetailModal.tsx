import { useEffect } from 'react';
import { Clock, MapPin, Package, Truck, User, X } from 'lucide-react';
import type { Shipment } from '../types/shipment';
import { ShipmentImage } from './ShipmentImage';
import { StatusIndicator } from './StatusIndicator';

interface ShipmentDetailModalProps {
  shipment: Shipment | null;
  onClose: () => void;
}

export function ShipmentDetailModal({ shipment, onClose }: ShipmentDetailModalProps) {
  useEffect(() => {
    if (!shipment) return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        onClose();
      }
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [shipment, onClose]);

  if (!shipment) {
    return null;
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4 backdrop-blur-[2px]"
      role="dialog"
      aria-modal="true"
      aria-labelledby="detail-modal-title"
      onClick={onClose}
    >
      <div
        className="w-full max-w-xl rounded-xl bg-white border border-slate-200 shadow-xl overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between gap-4 px-5 py-4 border-b border-slate-200">
          <div className="min-w-0">
            <div className="flex items-center gap-2 text-xs text-slate-500 font-mono tabular-nums">
              <span>ลำดับที่ {shipment.sequence}</span>
              <span aria-hidden="true">·</span>
              <span className="font-semibold text-slate-700">{shipment.productCode}</span>
            </div>
            <h2
              id="detail-modal-title"
              className="mt-1 text-lg font-semibold text-slate-900 truncate"
            >
              {shipment.productName}
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="ปิดหน้าต่างรายละเอียด"
            className="inline-flex h-10 w-10 items-center justify-center rounded-lg text-slate-500 hover:bg-slate-100 hover:text-slate-900 shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600"
          >
            <X className="h-5 w-5" aria-hidden="true" />
          </button>
        </div>

        <div className="p-5 space-y-5 max-h-[80vh] overflow-y-auto">
          <div className="relative aspect-[16/9] w-full overflow-hidden rounded-lg">
            <ShipmentImage
              imageUrl={shipment.imageUrl}
              productName={shipment.productName}
              className="h-full w-full rounded-lg"
            />
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-slate-100">
            <span className="text-sm font-medium text-slate-600">สถานะการจัดส่งปัจจุบัน</span>
            <StatusIndicator status={shipment.status} />
          </div>

          <dl className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-sm">
            <div className="rounded-lg bg-slate-50 border border-slate-200 p-3.5">
              <dt className="flex items-center gap-1.5 text-xs text-slate-500">
                <Truck className="h-3.5 w-3.5" aria-hidden="true" />
                <span>ทะเบียนรถ</span>
              </dt>
              <dd className="mt-1 font-medium text-slate-900">{shipment.licensePlate}</dd>
            </div>

            <div className="rounded-lg bg-slate-50 border border-slate-200 p-3.5">
              <dt className="flex items-center gap-1.5 text-xs text-slate-500">
                <MapPin className="h-3.5 w-3.5" aria-hidden="true" />
                <span>สถานที่จัดส่ง (จังหวัด/เขต)</span>
              </dt>
              <dd className="mt-1 font-medium text-slate-900">{shipment.destination}</dd>
            </div>

            <div className="rounded-lg bg-slate-50 border border-slate-200 p-3.5">
              <dt className="flex items-center gap-1.5 text-xs text-slate-500">
                <User className="h-3.5 w-3.5" aria-hidden="true" />
                <span>ผู้จัดส่ง (พนักงานขับรถ)</span>
              </dt>
              <dd className="mt-1 font-medium text-slate-900">{shipment.driverName}</dd>
            </div>

            <div className="rounded-lg bg-slate-50 border border-slate-200 p-3.5">
              <dt className="flex items-center gap-1.5 text-xs text-slate-500">
                <Package className="h-3.5 w-3.5" aria-hidden="true" />
                <span>จำนวนสินค้า</span>
              </dt>
              <dd className="mt-1 font-semibold text-slate-900 tabular-nums">
                {shipment.quantity.toLocaleString('th-TH')} ชิ้น/กล่อง
              </dd>
            </div>

            <div className="sm:col-span-2 rounded-lg bg-slate-50 border border-slate-200 p-3.5">
              <dt className="flex items-center gap-1.5 text-xs text-slate-500">
                <Clock className="h-3.5 w-3.5" aria-hidden="true" />
                <span>ตารางเวลาขึ้นสินค้า – ลงสินค้า</span>
              </dt>
              <dd className="mt-1 font-mono font-medium text-slate-900 tabular-nums">
                ขึ้นสินค้า {shipment.loadTime} น. — ลงสินค้า {shipment.unloadTime} น.
              </dd>
            </div>
          </dl>
        </div>

        <div className="flex justify-end px-5 py-3.5 bg-slate-50 border-t border-slate-200">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 text-sm font-medium text-slate-700 bg-white border border-slate-300 rounded-lg hover:bg-slate-100 min-h-[40px] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600"
          >
            ปิดหน้าต่าง
          </button>
        </div>
      </div>
    </div>
  );
}
