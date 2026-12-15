import { useEffect, useState } from 'react';
import { X } from 'lucide-react';
import {
  DELIVERY_STATUSES,
  type DeliveryStatus,
  type Shipment,
  type ShipmentInput,
} from '../types/shipment';
import {
  CARGO_THUMBNAIL_MAP,
  validateShipmentInput,
  type ShipmentValidationErrors,
} from '../utils/shipmentLogic';
import { ShipmentImage } from './ShipmentImage';

interface ShipmentFormModalProps {
  isOpen: boolean;
  mode: 'create' | 'edit';
  initialShipment: Shipment | null;
  suggestedCode: string;
  suggestedSequence: number;
  submitting: boolean;
  serverError: string | null;
  serverFieldErrors?: Record<string, string>;
  onClose: () => void;
  onSubmit: (input: ShipmentInput) => Promise<void>;
}

const IMAGE_PRESETS = [
  { label: 'อัตโนมัติตามประเภทสินค้า', value: '' },
  { label: 'อิเล็กทรอนิกส์ / เครื่องใช้ไฟฟ้า', value: CARGO_THUMBNAIL_MAP.electronics },
  { label: 'อาหาร / เครื่องดื่ม / แช่แข็ง', value: CARGO_THUMBNAIL_MAP.food },
  { label: 'วัสดุก่อสร้าง / อะไหล่ / อุตสาหกรรม', value: CARGO_THUMBNAIL_MAP.industrial },
  { label: 'สินค้าอุปโภค / แฟชั่น / พัสดุ', value: CARGO_THUMBNAIL_MAP.retail },
];

export function ShipmentFormModal({
  isOpen,
  mode,
  initialShipment,
  suggestedCode,
  suggestedSequence,
  submitting,
  serverError,
  serverFieldErrors,
  onClose,
  onSubmit,
}: ShipmentFormModalProps) {
  const [sequence, setSequence] = useState('');
  const [productCode, setProductCode] = useState('');
  const [productName, setProductName] = useState('');
  const [imageUrl, setImageUrl] = useState('');
  const [licensePlate, setLicensePlate] = useState('');
  const [destination, setDestination] = useState('');
  const [driverName, setDriverName] = useState('');
  const [quantity, setQuantity] = useState('');
  const [loadTime, setLoadTime] = useState('');
  const [unloadTime, setUnloadTime] = useState('');
  const [status, setStatus] = useState<DeliveryStatus>('รอดำเนินการ');
  const [errors, setErrors] = useState<ShipmentValidationErrors>({});

  useEffect(() => {
    if (!isOpen) return;
    if (mode === 'edit' && initialShipment) {
      setSequence(String(initialShipment.sequence));
      setProductCode(initialShipment.productCode);
      setProductName(initialShipment.productName);
      setImageUrl(initialShipment.imageUrl);
      setLicensePlate(initialShipment.licensePlate);
      setDestination(initialShipment.destination);
      setDriverName(initialShipment.driverName);
      setQuantity(String(initialShipment.quantity));
      setLoadTime(initialShipment.loadTime);
      setUnloadTime(initialShipment.unloadTime);
      setStatus(initialShipment.status);
    } else {
      setSequence(String(suggestedSequence));
      setProductCode(suggestedCode);
      setProductName('');
      setImageUrl('');
      setLicensePlate('');
      setDestination('');
      setDriverName('');
      setQuantity('100');
      setLoadTime('08:00');
      setUnloadTime('11:00');
      setStatus('รอดำเนินการ');
    }
    setErrors({});
  }, [isOpen, mode, initialShipment, suggestedCode, suggestedSequence]);

  useEffect(() => {
    if (serverFieldErrors) {
      setErrors((prev) => ({ ...prev, ...serverFieldErrors }));
    }
  }, [serverFieldErrors]);

  useEffect(() => {
    if (!isOpen) return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !submitting) {
        onClose();
      }
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [isOpen, submitting, onClose]);

  if (!isOpen) {
    return null;
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const payload: ShipmentInput = {
      sequence: sequence.trim() ? Number.parseInt(sequence, 10) : undefined,
      productCode,
      productName,
      imageUrl,
      licensePlate,
      destination,
      driverName,
      quantity,
      loadTime,
      unloadTime,
      status,
    };

    const validation = validateShipmentInput(payload);
    if (!validation.valid) {
      setErrors(validation.errors);
      return;
    }

    setErrors({});
    await onSubmit(payload);
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4 backdrop-blur-[2px]"
      role="dialog"
      aria-modal="true"
      aria-labelledby="shipment-form-title"
      onClick={() => !submitting && onClose()}
    >
      <div
        className="w-full max-w-2xl rounded-xl bg-white border border-slate-200 shadow-xl overflow-hidden flex flex-col max-h-[90vh]"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between px-5 py-4 border-b border-slate-200 shrink-0">
          <div>
            <h2 id="shipment-form-title" className="text-lg font-semibold text-slate-900">
              {mode === 'create' ? 'เพิ่มรายการขนส่งใหม่' : `แก้ไขรายการ ${initialShipment?.productCode}`}
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              กรอกข้อมูลสินค้า ทะเบียนรถ เส้นทาง และช่วงเวลาขนส่งให้ครบถ้วน
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            disabled={submitting}
            aria-label="ปิดฟอร์มรายการขนส่ง"
            className="inline-flex h-10 w-10 items-center justify-center rounded-lg text-slate-500 hover:bg-slate-100 hover:text-slate-900 disabled:opacity-50"
          >
            <X className="h-5 w-5" aria-hidden="true" />
          </button>
        </div>

        <form onSubmit={handleSubmit} noValidate className="flex flex-col flex-1 overflow-hidden">
          <div className="p-5 overflow-y-auto space-y-4">
            {serverError && (
              <div
                role="alert"
                className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800"
              >
                {serverError}
              </div>
            )}

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <div>
                <label htmlFor="form-sequence" className="block text-sm font-medium text-slate-700 mb-1">
                  ลำดับ
                </label>
                <input
                  id="form-sequence"
                  type="number"
                  min={1}
                  value={sequence}
                  onChange={(e) => setSequence(e.target.value)}
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900 tabular-nums focus:border-blue-600 focus:outline-none focus:ring-2 focus:ring-blue-600/20"
                />
                {errors.sequence && <p className="mt-1 text-xs text-red-600">{errors.sequence}</p>}
              </div>

              <div>
                <label htmlFor="form-product-code" className="block text-sm font-medium text-slate-700 mb-1">
                  รหัสสินค้า *
                </label>
                <input
                  id="form-product-code"
                  type="text"
                  required
                  placeholder="TH-LOG-051"
                  value={productCode}
                  onChange={(e) => setProductCode(e.target.value)}
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm font-mono text-slate-900 focus:border-blue-600 focus:outline-none focus:ring-2 focus:ring-blue-600/20"
                />
                {errors.productCode && (
                  <p className="mt-1 text-xs text-red-600">{errors.productCode}</p>
                )}
              </div>

              <div>
                <label htmlFor="form-status" className="block text-sm font-medium text-slate-700 mb-1">
                  สถานะการจัดส่ง *
                </label>
                <select
                  id="form-status"
                  value={status}
                  onChange={(e) => setStatus(e.target.value as DeliveryStatus)}
                  className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:border-blue-600 focus:outline-none focus:ring-2 focus:ring-blue-600/20"
                >
                  {DELIVERY_STATUSES.map((s) => (
                    <option key={s} value={s}>
                      {s}
                    </option>
                  ))}
                </select>
                {errors.status && <p className="mt-1 text-xs text-red-600">{errors.status}</p>}
              </div>
            </div>

            <div>
              <label htmlFor="form-product-name" className="block text-sm font-medium text-slate-700 mb-1">
                ชื่อสินค้า *
              </label>
              <input
                id="form-product-name"
                type="text"
                required
                placeholder="เช่น อุปกรณ์อิเล็กทรอนิกส์และคอมพิวเตอร์"
                value={productName}
                onChange={(e) => setProductName(e.target.value)}
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900 focus:border-blue-600 focus:outline-none focus:ring-2 focus:ring-blue-600/20"
              />
              {errors.productName && (
                <p className="mt-1 text-xs text-red-600">{errors.productName}</p>
              )}
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label htmlFor="form-license-plate" className="block text-sm font-medium text-slate-700 mb-1">
                  ทะเบียนรถ *
                </label>
                <input
                  id="form-license-plate"
                  type="text"
                  required
                  placeholder="เช่น 1กก 1234 กรุงเทพมหานคร"
                  value={licensePlate}
                  onChange={(e) => setLicensePlate(e.target.value)}
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900 focus:border-blue-600 focus:outline-none focus:ring-2 focus:ring-blue-600/20"
                />
                {errors.licensePlate && (
                  <p className="mt-1 text-xs text-red-600">{errors.licensePlate}</p>
                )}
              </div>

              <div>
                <label htmlFor="form-destination" className="block text-sm font-medium text-slate-700 mb-1">
                  สถานที่จัดส่ง (จังหวัด/เขต) *
                </label>
                <input
                  id="form-destination"
                  type="text"
                  required
                  placeholder="เช่น บางนา กรุงเทพมหานคร"
                  value={destination}
                  onChange={(e) => setDestination(e.target.value)}
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900 focus:border-blue-600 focus:outline-none focus:ring-2 focus:ring-blue-600/20"
                />
                {errors.destination && (
                  <p className="mt-1 text-xs text-red-600">{errors.destination}</p>
                )}
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label htmlFor="form-driver" className="block text-sm font-medium text-slate-700 mb-1">
                  ผู้จัดส่ง (พนักงานขับรถ) *
                </label>
                <input
                  id="form-driver"
                  type="text"
                  required
                  placeholder="เช่น นายสมชาย ใจดี"
                  value={driverName}
                  onChange={(e) => setDriverName(e.target.value)}
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900 focus:border-blue-600 focus:outline-none focus:ring-2 focus:ring-blue-600/20"
                />
                {errors.driverName && (
                  <p className="mt-1 text-xs text-red-600">{errors.driverName}</p>
                )}
              </div>

              <div>
                <label htmlFor="form-quantity" className="block text-sm font-medium text-slate-700 mb-1">
                  จำนวนสินค้า (ชิ้น/กล่อง) *
                </label>
                <input
                  id="form-quantity"
                  type="number"
                  min={1}
                  required
                  value={quantity}
                  onChange={(e) => setQuantity(e.target.value)}
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm tabular-nums text-slate-900 focus:border-blue-600 focus:outline-none focus:ring-2 focus:ring-blue-600/20"
                />
                {errors.quantity && (
                  <p className="mt-1 text-xs text-red-600">{errors.quantity}</p>
                )}
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label htmlFor="form-load-time" className="block text-sm font-medium text-slate-700 mb-1">
                  เวลาขึ้นสินค้า (HH:MM) *
                </label>
                <input
                  id="form-load-time"
                  type="text"
                  required
                  placeholder="08:00"
                  value={loadTime}
                  onChange={(e) => setLoadTime(e.target.value)}
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm font-mono tabular-nums text-slate-900 focus:border-blue-600 focus:outline-none focus:ring-2 focus:ring-blue-600/20"
                />
                {errors.loadTime && (
                  <p className="mt-1 text-xs text-red-600">{errors.loadTime}</p>
                )}
              </div>

              <div>
                <label htmlFor="form-unload-time" className="block text-sm font-medium text-slate-700 mb-1">
                  เวลาลงสินค้า (HH:MM) *
                </label>
                <input
                  id="form-unload-time"
                  type="text"
                  required
                  placeholder="11:30"
                  value={unloadTime}
                  onChange={(e) => setUnloadTime(e.target.value)}
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm font-mono tabular-nums text-slate-900 focus:border-blue-600 focus:outline-none focus:ring-2 focus:ring-blue-600/20"
                />
                {errors.unloadTime && (
                  <p className="mt-1 text-xs text-red-600">{errors.unloadTime}</p>
                )}
              </div>
            </div>

            <div className="rounded-lg border border-slate-200 bg-slate-50 p-3.5 space-y-3">
              <div className="flex items-start gap-3">
                <ShipmentImage
                  imageUrl={imageUrl}
                  productName={productName || 'ตัวอย่างสินค้า'}
                  className="h-14 w-20 rounded-md shrink-0"
                />
                <div className="flex-1 min-w-0 space-y-2">
                  <div>
                    <label htmlFor="form-image-preset" className="block text-xs font-medium text-slate-700 mb-1">
                      เลือกภาพหมวดสินค้า หรือระบุลิงก์ภาพเอง
                    </label>
                    <select
                      id="form-image-preset"
                      value={
                        IMAGE_PRESETS.some((p) => p.value === imageUrl) ? imageUrl : '__custom__'
                      }
                      onChange={(e) => {
                        if (e.target.value !== '__custom__') {
                          setImageUrl(e.target.value);
                        }
                      }}
                      className="w-full rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs text-slate-900 focus:border-blue-600 focus:outline-none"
                    >
                      {IMAGE_PRESETS.map((preset) => (
                        <option key={preset.label} value={preset.value}>
                          {preset.label}
                        </option>
                      ))}
                      {!IMAGE_PRESETS.some((p) => p.value === imageUrl) && (
                        <option value="__custom__">กำหนดลิงก์รูปภาพเอง</option>
                      )}
                    </select>
                  </div>

                  <div>
                    <label htmlFor="form-image-url" className="sr-only">
                      URL รูปภาพสินค้า
                    </label>
                    <input
                      id="form-image-url"
                      type="text"
                      placeholder="https://... (เว้นว่างเพื่อใช้ภาพอัตโนมัติตามประเภทสินค้า)"
                      value={imageUrl}
                      onChange={(e) => setImageUrl(e.target.value)}
                      className="w-full rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs font-mono text-slate-900 focus:border-blue-600 focus:outline-none"
                    />
                    {errors.imageUrl && (
                      <p className="mt-1 text-xs text-red-600">{errors.imageUrl}</p>
                    )}
                  </div>
                </div>
              </div>
            </div>
          </div>

          <div className="flex items-center justify-end gap-3 px-5 py-3.5 bg-slate-50 border-t border-slate-200 shrink-0">
            <button
              type="button"
              onClick={onClose}
              disabled={submitting}
              className="px-4 py-2 text-sm font-medium text-slate-700 bg-white border border-slate-300 rounded-lg hover:bg-slate-100 min-h-[40px] disabled:opacity-50"
            >
              ยกเลิก
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="px-5 py-2 text-sm font-medium text-white bg-blue-700 rounded-lg hover:bg-blue-800 min-h-[40px] disabled:opacity-60"
            >
              {submitting
                ? 'กำลังบันทึก...'
                : mode === 'create'
                  ? 'บันทึกรายการขนส่ง'
                  : 'บันทึกการแก้ไข'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
