import { useMemo, useState } from 'react';
import { ArrowUpDown, Clock, MapPin, Package, Search, Truck, User, X } from 'lucide-react';
import {
  DELIVERY_STATUSES,
  type DeliveryStatus,
  type Shipment,
  type ShipmentStats,
  type SortDirection,
  type SortField,
} from '../types/shipment';
import { HERO_FLEET_IMAGE, filterShipments, sortShipments } from '../utils/shipmentLogic';
import { ShipmentDetailModal } from '../components/ShipmentDetailModal';
import { ShipmentImage } from '../components/ShipmentImage';
import { StatusIndicator } from '../components/StatusIndicator';

interface HomePageProps {
  shipments: Shipment[];
  stats: ShipmentStats;
  loading: boolean;
  error: string | null;
  onRetry: () => void;
}

export function HomePage({ shipments, stats, loading, error, onRetry }: HomePageProps) {
  const [query, setQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<DeliveryStatus | 'all'>('all');
  const [sortBy, setSortBy] = useState<SortField>('sequence');
  const [sortDir, setSortDir] = useState<SortDirection>('asc');
  const [selectedShipment, setSelectedShipment] = useState<Shipment | null>(null);

  const filteredShipments = useMemo(() => {
    const filtered = filterShipments(shipments, { query, status: statusFilter });
    return sortShipments(filtered, sortBy, sortDir);
  }, [shipments, query, statusFilter, sortBy, sortDir]);

  const activeTransitCount = stats.inTransit + stats.crossRegion;

  const resetFilters = () => {
    setQuery('');
    setStatusFilter('all');
    setSortBy('sequence');
    setSortDir('asc');
  };

  return (
    <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-8 space-y-6">
      {/* Hero Split + Prominent Search */}
      <section
        aria-label="ค้นหาและภาพรวมการขนส่ง"
        className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch"
      >
        <div className="lg:col-span-7 bg-white border border-slate-200 rounded-xl p-6 sm:p-8 flex flex-col justify-between gap-6">
          <div>
            <p className="text-xs font-medium text-blue-700 tracking-wide">
              ศูนย์ติดตามการเดินรถและกระจายสินค้า
            </p>
            <h1 className="mt-2 text-2xl sm:text-3xl font-bold text-slate-900 tracking-tight text-balance">
              ระบบจัดการและค้นหารายการขนส่งสินค้า
            </h1>
            <p className="mt-2 text-sm sm:text-base text-slate-600 leading-relaxed max-w-2xl">
              ตรวจสอบสถานะการจัดส่งแบบครบวงจร ค้นหาได้ทันทีจากรหัสสินค้า ชื่อสินค้า ทะเบียนรถ จังหวัดปลายทาง หรือชื่อพนักงานขับรถ
            </p>
          </div>

          <div className="space-y-2">
            <label htmlFor="shipment-search" className="block text-sm font-medium text-slate-700">
              ค้นหารายการขนส่ง
            </label>
            <div className="relative flex items-center">
              <Search
                className="pointer-events-none absolute left-3.5 h-4 w-4 text-slate-400"
                aria-hidden="true"
              />
              <input
                id="shipment-search"
                type="search"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="ค้นหารหัสสินค้า ชื่อสินค้า ทะเบียนรถ จังหวัด หรือคนขับ..."
                className="w-full rounded-lg border border-slate-300 bg-slate-50/60 pl-10 pr-10 py-3 text-sm text-slate-900 placeholder:text-slate-400 focus:bg-white focus:border-blue-600 focus:outline-none focus:ring-2 focus:ring-blue-600/20 min-h-[44px]"
              />
              {query && (
                <button
                  type="button"
                  onClick={() => setQuery('')}
                  aria-label="ล้างคำค้นหา"
                  className="absolute right-2 inline-flex h-8 w-8 items-center justify-center rounded-md text-slate-400 hover:bg-slate-200/70 hover:text-slate-700"
                >
                  <X className="h-4 w-4" aria-hidden="true" />
                </button>
              )}
            </div>
          </div>
        </div>

        <div className="lg:col-span-5 rounded-xl overflow-hidden border border-slate-200 bg-slate-100 min-h-[200px]">
          <img
            src={HERO_FLEET_IMAGE}
            alt="ศูนย์กระจายสินค้าและรถขนส่ง SiamFreight"
            referrerPolicy="no-referrer"
            className="w-full h-full max-h-[280px] lg:max-h-none object-cover"
          />
        </div>
      </section>

      {/* 4-Column KPI Strip */}
      <section aria-label="สรุปสถานะการจัดส่ง" className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
        <div className="bg-white border border-slate-200 rounded-xl p-4 sm:p-5">
          <p className="text-xs sm:text-sm font-medium text-slate-500">รายการขนส่งทั้งหมด</p>
          <p className="mt-1.5 text-2xl sm:text-3xl font-bold text-slate-900 tabular-nums">
            {stats.total.toLocaleString('th-TH')}
          </p>
          <p className="mt-1 text-xs text-slate-500 tabular-nums">
            รวม {stats.totalUnits.toLocaleString('th-TH')} ชิ้น/กล่อง
          </p>
        </div>

        <div className="bg-white border border-slate-200 rounded-xl p-4 sm:p-5">
          <p className="text-xs sm:text-sm font-medium text-slate-500">จัดส่งสำเร็จ</p>
          <p className="mt-1.5 text-2xl sm:text-3xl font-bold text-emerald-700 tabular-nums">
            {stats.delivered.toLocaleString('th-TH')}
          </p>
          <p className="mt-1 text-xs text-slate-500">ส่งถึงปลายทางเรียบร้อย</p>
        </div>

        <div className="bg-white border border-slate-200 rounded-xl p-4 sm:p-5">
          <p className="text-xs sm:text-sm font-medium text-slate-500">กำลังจัดส่ง / ข้ามภาค</p>
          <p className="mt-1.5 text-2xl sm:text-3xl font-bold text-blue-700 tabular-nums">
            {activeTransitCount.toLocaleString('th-TH')}
          </p>
          <p className="mt-1 text-xs text-slate-500 tabular-nums">
            ในพื้นที่ {stats.inTransit} · ข้ามภาค {stats.crossRegion}
          </p>
        </div>

        <div className="bg-white border border-slate-200 rounded-xl p-4 sm:p-5">
          <p className="text-xs sm:text-sm font-medium text-slate-500">รอดำเนินการ</p>
          <p className="mt-1.5 text-2xl sm:text-3xl font-bold text-amber-700 tabular-nums">
            {stats.pending.toLocaleString('th-TH')}
          </p>
          <p className="mt-1 text-xs text-slate-500">เตรียมปล่อยรถตามรอบ</p>
        </div>
      </section>

      {/* Filter & Sort Controls */}
      <section aria-label="รายการขนส่งทั้งหมด" className="space-y-4">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3 bg-white border border-slate-200 rounded-xl p-3 sm:p-4">
          <div className="flex flex-wrap items-center gap-1.5" role="group" aria-label="กรองตามสถานะ">
            <button
              type="button"
              onClick={() => setStatusFilter('all')}
              className={`px-3 py-2 rounded-lg text-xs sm:text-sm font-medium transition-colors whitespace-nowrap min-h-[40px] ${
                statusFilter === 'all'
                  ? 'bg-slate-900 text-white'
                  : 'bg-slate-100 text-slate-700 hover:bg-slate-200/80'
              }`}
            >
              ทั้งหมด ({stats.total})
            </button>
            {DELIVERY_STATUSES.map((statusOption) => {
              const count =
                statusOption === 'จัดส่งสำเร็จ'
                  ? stats.delivered
                  : statusOption === 'กำลังจัดส่ง'
                    ? stats.inTransit
                    : statusOption === 'อยู่ระหว่างขนส่งข้ามภาค'
                      ? stats.crossRegion
                      : stats.pending;
              return (
                <button
                  key={statusOption}
                  type="button"
                  onClick={() => setStatusFilter(statusOption)}
                  className={`px-3 py-2 rounded-lg text-xs sm:text-sm font-medium transition-colors whitespace-nowrap min-h-[40px] ${
                    statusFilter === statusOption
                      ? 'bg-blue-700 text-white'
                      : 'bg-slate-100 text-slate-700 hover:bg-slate-200/80'
                  }`}
                >
                  {statusOption} ({count})
                </button>
              );
            })}
          </div>

          <div className="flex items-center justify-between sm:justify-end gap-3 shrink-0">
            <span className="text-xs sm:text-sm text-slate-600 tabular-nums whitespace-nowrap">
              แสดง <strong className="text-slate-900">{filteredShipments.length}</strong> รายการ
            </span>

            <div className="flex items-center gap-1.5">
              <label htmlFor="sort-select" className="sr-only">
                เรียงลำดับรายการ
              </label>
              <select
                id="sort-select"
                value={sortBy}
                onChange={(e) => setSortBy(e.target.value as SortField)}
                className="rounded-lg border border-slate-300 bg-white px-2.5 py-2 text-xs sm:text-sm text-slate-800 min-h-[40px] focus:border-blue-600 focus:outline-none"
              >
                <option value="sequence">เรียงตามลำดับ</option>
                <option value="productCode">เรียงตามรหัสสินค้า</option>
                <option value="quantity">เรียงตามจำนวนสินค้า</option>
                <option value="loadTime">เรียงตามเวลาขึ้นสินค้า</option>
                <option value="status">เรียงตามสถานะ</option>
              </select>

              <button
                type="button"
                onClick={() => setSortDir((prev) => (prev === 'asc' ? 'desc' : 'asc'))}
                aria-label={sortDir === 'asc' ? 'สลับเรียงจากมากไปน้อย' : 'สลับเรียงจากน้อยไปมาก'}
                className="inline-flex h-10 w-10 items-center justify-center rounded-lg border border-slate-300 bg-white text-slate-700 hover:bg-slate-50"
              >
                <ArrowUpDown className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>
          </div>
        </div>

        {/* Loading / Error / Empty / Data Views */}
        {loading ? (
          <div className="bg-white border border-slate-200 rounded-xl p-6 space-y-3" aria-busy="true">
            {[1, 2, 3, 4, 5].map((n) => (
              <div key={n} className="h-12 rounded-lg bg-slate-100 animate-pulse" />
            ))}
          </div>
        ) : error ? (
          <div className="bg-white border border-red-200 rounded-xl p-8 text-center space-y-3">
            <p className="text-sm font-medium text-red-700">{error}</p>
            <button
              type="button"
              onClick={onRetry}
              className="px-4 py-2 text-sm font-medium text-white bg-blue-700 rounded-lg hover:bg-blue-800 min-h-[40px]"
            >
              โหลดข้อมูลอีกครั้ง
            </button>
          </div>
        ) : filteredShipments.length === 0 ? (
          <div className="bg-white border border-slate-200 rounded-xl p-10 text-center space-y-3">
            <Package className="mx-auto h-10 w-10 text-slate-300" aria-hidden="true" />
            <h2 className="text-base font-semibold text-slate-900">ไม่พบรายการขนส่งที่ค้นหา</h2>
            <p className="text-sm text-slate-500">
              ลองเปลี่ยนคำค้นหา รหัสสินค้า จังหวัดปลายทาง หรือล้างตัวกรองสถานะ
            </p>
            <div>
              <button
                type="button"
                onClick={resetFilters}
                className="px-4 py-2 text-sm font-medium text-slate-700 bg-white border border-slate-300 rounded-lg hover:bg-slate-50 min-h-[40px]"
              >
                ล้างตัวกรองทั้งหมด
              </button>
            </div>
          </div>
        ) : (
          <>
            {/* Desktop Table View */}
            <div className="hidden lg:block bg-white border border-slate-200 rounded-xl overflow-hidden">
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className="bg-slate-50 border-b border-slate-200 text-xs font-semibold text-slate-600">
                      <th scope="col" className="py-3 pl-4 pr-2 w-14 text-center">
                        ลำดับ
                      </th>
                      <th scope="col" className="py-3 px-3 whitespace-nowrap">
                        รหัสสินค้า
                      </th>
                      <th scope="col" className="py-3 px-3 min-w-[230px]">
                        สินค้า
                      </th>
                      <th scope="col" className="py-3 px-3 whitespace-nowrap">
                        ทะเบียนรถ
                      </th>
                      <th scope="col" className="py-3 px-3 whitespace-nowrap">
                        สถานที่จัดส่ง
                      </th>
                      <th scope="col" className="py-3 px-3">
                        ผู้จัดส่ง
                      </th>
                      <th scope="col" className="py-3 px-3 text-right whitespace-nowrap">
                        จำนวน
                      </th>
                      <th scope="col" className="py-3 px-3 whitespace-nowrap">
                        เวลาขึ้น – ลง
                      </th>
                      <th scope="col" className="py-3 pl-3 pr-4 whitespace-nowrap">
                        สถานะ
                      </th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 text-sm">
                    {filteredShipments.map((item) => (
                      <tr key={item.id} className="hover:bg-slate-50/80 transition-colors">
                        <td className="py-3 pl-4 pr-2 text-center font-mono text-xs text-slate-500 tabular-nums">
                          {item.sequence}
                        </td>
                        <td className="py-3 px-3 font-mono text-xs font-semibold text-slate-800 whitespace-nowrap tabular-nums">
                          {item.productCode}
                        </td>
                        <td className="py-3 px-3">
                          <button
                            type="button"
                            onClick={() => setSelectedShipment(item)}
                            className="group flex items-center gap-3 text-left w-full focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600 rounded-md"
                          >
                            <ShipmentImage
                              imageUrl={item.imageUrl}
                              productName={item.productName}
                              className="h-9 w-12 rounded-md shrink-0"
                            />
                            <span className="font-medium text-slate-900 group-hover:text-blue-700 transition-colors">
                              {item.productName}
                            </span>
                          </button>
                        </td>
                        <td className="py-3 px-3 text-slate-700 whitespace-nowrap">
                          {item.licensePlate}
                        </td>
                        <td className="py-3 px-3 text-slate-700">{item.destination}</td>
                        <td className="py-3 px-3 text-slate-700 whitespace-nowrap">
                          {item.driverName}
                        </td>
                        <td className="py-3 px-3 text-right font-medium text-slate-900 tabular-nums whitespace-nowrap">
                          {item.quantity.toLocaleString('th-TH')}
                        </td>
                        <td className="py-3 px-3 font-mono text-xs text-slate-700 tabular-nums whitespace-nowrap">
                          {item.loadTime} – {item.unloadTime}
                        </td>
                        <td className="py-3 pl-3 pr-4 whitespace-nowrap">
                          <StatusIndicator status={item.status} compact />
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>

            {/* Mobile & Tablet Card Stack View */}
            <div className="lg:hidden grid grid-cols-1 md:grid-cols-2 gap-3">
              {filteredShipments.map((item) => (
                <article
                  key={item.id}
                  className="bg-white border border-slate-200 rounded-xl p-4 flex flex-col justify-between gap-3"
                >
                  <div className="space-y-3">
                    <div className="flex items-start justify-between gap-2">
                      <div className="flex items-center gap-3 min-w-0">
                        <ShipmentImage
                          imageUrl={item.imageUrl}
                          productName={item.productName}
                          className="h-12 w-16 rounded-lg shrink-0"
                        />
                        <div className="min-w-0">
                          <div className="flex items-center gap-1.5 text-xs text-slate-500 font-mono tabular-nums">
                            <span>#{item.sequence}</span>
                            <span aria-hidden="true">·</span>
                            <span className="font-semibold text-slate-800">{item.productCode}</span>
                          </div>
                          <h3 className="mt-0.5 text-sm font-semibold text-slate-900 line-clamp-2">
                            {item.productName}
                          </h3>
                        </div>
                      </div>
                    </div>

                    <div className="flex items-center justify-between gap-2 pt-1">
                      <StatusIndicator status={item.status} compact />
                      <span className="text-xs font-semibold text-slate-900 tabular-nums">
                        {item.quantity.toLocaleString('th-TH')} ชิ้น/กล่อง
                      </span>
                    </div>

                    <dl className="grid grid-cols-1 gap-1.5 text-xs text-slate-600 pt-2 border-t border-slate-100">
                      <div className="flex items-center gap-2">
                        <Truck className="h-3.5 w-3.5 text-slate-400 shrink-0" aria-hidden="true" />
                        <dt className="sr-only">ทะเบียนรถ</dt>
                        <dd className="truncate">{item.licensePlate}</dd>
                      </div>
                      <div className="flex items-center gap-2">
                        <MapPin className="h-3.5 w-3.5 text-slate-400 shrink-0" aria-hidden="true" />
                        <dt className="sr-only">สถานที่จัดส่ง</dt>
                        <dd className="truncate">{item.destination}</dd>
                      </div>
                      <div className="flex items-center gap-2">
                        <User className="h-3.5 w-3.5 text-slate-400 shrink-0" aria-hidden="true" />
                        <dt className="sr-only">ผู้จัดส่ง</dt>
                        <dd className="truncate">{item.driverName}</dd>
                      </div>
                      <div className="flex items-center gap-2">
                        <Clock className="h-3.5 w-3.5 text-slate-400 shrink-0" aria-hidden="true" />
                        <dt className="sr-only">เวลาขึ้นและลงสินค้า</dt>
                        <dd className="font-mono tabular-nums">
                          ขึ้น {item.loadTime} น. · ลง {item.unloadTime} น.
                        </dd>
                      </div>
                    </dl>
                  </div>

                  <button
                    type="button"
                    onClick={() => setSelectedShipment(item)}
                    aria-label={`ดูรายละเอียด ${item.productCode}`}
                    className="w-full py-2.5 px-3 text-xs font-medium text-slate-700 bg-slate-50 border border-slate-200 rounded-lg hover:bg-slate-100 min-h-[44px] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600"
                  >
                    ดูรายละเอียด
                  </button>
                </article>
              ))}
            </div>
          </>
        )}
      </section>

      <ShipmentDetailModal
        shipment={selectedShipment}
        onClose={() => setSelectedShipment(null)}
      />
    </main>
  );
}
