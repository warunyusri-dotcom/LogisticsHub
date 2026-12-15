import { CheckCircle2, Clock, Compass, Truck } from 'lucide-react';
import type { DeliveryStatus } from '../types/shipment';

interface StatusIndicatorProps {
  status: DeliveryStatus;
  compact?: boolean;
}

const STATUS_STYLE_MAP: Record<
  DeliveryStatus,
  {
    bgClass: string;
    textClass: string;
    borderClass: string;
    Icon: typeof CheckCircle2;
  }
> = {
  จัดส่งสำเร็จ: {
    bgClass: 'bg-emerald-50',
    textClass: 'text-emerald-800',
    borderClass: 'border-emerald-200',
    Icon: CheckCircle2,
  },
  กำลังจัดส่ง: {
    bgClass: 'bg-blue-50',
    textClass: 'text-blue-800',
    borderClass: 'border-blue-200',
    Icon: Truck,
  },
  อยู่ระหว่างขนส่งข้ามภาค: {
    bgClass: 'bg-indigo-50',
    textClass: 'text-indigo-800',
    borderClass: 'border-indigo-200',
    Icon: Compass,
  },
  รอดำเนินการ: {
    bgClass: 'bg-amber-50',
    textClass: 'text-amber-800',
    borderClass: 'border-amber-200',
    Icon: Clock,
  },
};

export function StatusIndicator({ status, compact = false }: StatusIndicatorProps) {
  const config = STATUS_STYLE_MAP[status] ?? STATUS_STYLE_MAP['รอดำเนินการ'];
  const { Icon } = config;

  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-md border font-medium whitespace-nowrap shrink-0 ${config.bgClass} ${config.textClass} ${config.borderClass} ${
        compact ? 'px-2 py-0.5 text-xs' : 'px-2.5 py-1 text-xs'
      }`}
    >
      <Icon className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
      <span>{status}</span>
    </span>
  );
}
