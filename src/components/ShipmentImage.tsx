import { useState } from 'react';
import { Package } from 'lucide-react';
import { resolveShipmentThumbnail } from '../utils/shipmentLogic';

interface ShipmentImageProps {
  imageUrl: string;
  productName: string;
  className?: string;
}

export function ShipmentImage({ imageUrl, productName, className = '' }: ShipmentImageProps) {
  const [failed, setFailed] = useState(false);
  const resolvedSrc = resolveShipmentThumbnail(imageUrl, productName);

  if (failed) {
    return (
      <div
        className={`flex items-center justify-center bg-slate-100 text-slate-400 border border-slate-200 ${className}`}
        aria-label={`ภาพประกอบ ${productName}`}
      >
        <Package className="h-5 w-5" aria-hidden="true" />
      </div>
    );
  }

  return (
    <img
      src={resolvedSrc}
      alt={productName}
      referrerPolicy="no-referrer"
      loading="lazy"
      onError={() => setFailed(true)}
      className={`object-cover bg-slate-100 border border-slate-200 ${className}`}
    />
  );
}
