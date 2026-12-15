import { useMemo, useState } from 'react';
import {
  CheckCircle2,
  Eye,
  EyeOff,
  Lock,
  Pencil,
  Plus,
  Search,
  Trash2,
  X,
} from 'lucide-react';
import {
  DELIVERY_STATUSES,
  type DeliveryStatus,
  type Shipment,
  type ShipmentInput,
  type ShipmentStats,
} from '../types/shipment';
import {
  filterShipments,
  getNextProductCode,
  sortShipments,
} from '../utils/shipmentLogic';
import {
  ApiError,
  createShipmentApi,
  deleteShipmentApi,
  loginAdmin,
  updateShipmentApi,
} from '../services/api';
import { DeleteConfirmModal } from '../components/DeleteConfirmModal';
import { ShipmentFormModal } from '../components/ShipmentFormModal';
import { ShipmentImage } from '../components/ShipmentImage';
import { StatusIndicator } from '../components/StatusIndicator';

interface AdminPageProps {
  token: string | null;
  adminUsername: string | null;
  shipments: Shipment[];
  stats: ShipmentStats;
  loading: boolean;
  onLoginSuccess: (token: string, username: string) => void;
  onSessionExpired: () => void;
  onDataChanged: () => Promise<void>;
  onNavigateHome: () => void;
}

export function AdminPage({
  token,
  adminUsername,
  shipments,
  stats,
  loading,
  onLoginSuccess,
  onSessionExpired,
  onDataChanged,
  onNavigateHome,
}: AdminPageProps) {
  // Login form state
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [loginError, setLoginError] = useState<string | null>(null);
  const [loggingIn, setLoggingIn] = useState(false);

  // Admin workspace state
  const [query, setQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<DeliveryStatus | 'all'>('all');
  const [formOpen, setFormOpen] = useState(false);
  const [formMode, setFormMode] = useState<'create' | 'edit'>('create');
  const [editingShipment, setEditingShipment] = useState<Shipment | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);
  const [formFieldErrors, setFormFieldErrors] = useState<Record<string, string> | undefined>();

  const [deletingTarget, setDeletingTarget] = useState<Shipment | null>(null);
  const [deleting, setDeleting] = useState(false);
  const [updatingStatusId, setUpdatingStatusId] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);

  const filteredShipments = useMemo(() => {
    const filtered = filterShipments(shipments, { query, status: statusFilter });
    return sortShipments(filtered, 'sequence', 'asc');
  }, [shipments, query, statusFilter]);

  const suggestedCode = useMemo(() => getNextProductCode(shipments), [shipments]);
  const suggestedSequence = useMemo(
    () => shipments.reduce((max, s) => (s.sequence > max ? s.sequence : max), 0) + 1,
    [shipments]
  );

  const handleLoginSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoginError(null);

    if (!username.trim() || !password) {
      setLoginError('กรุณากรอกชื่อผู้ใช้และรหัสผ่าน');
      return;
    }

    setLoggingIn(true);
    try {
      const res = await loginAdmin(username.trim(), password);
      setPassword('');
      onLoginSuccess(res.token, res.username);
    } catch (err) {
      setLoginError(err instanceof Error ? err.message : 'เข้าสู่ระบบไม่สำเร็จ');
    } finally {
      setLoggingIn(false);
    }
  };

  const openCreateModal = () => {
    setFormMode('create');
    setEditingShipment(null);
    setFormError(null);
    setFormFieldErrors(undefined);
    setFormOpen(true);
  };

  const openEditModal = (shipment: Shipment) => {
    setFormMode('edit');
    setEditingShipment(shipment);
    setFormError(null);
    setFormFieldErrors(undefined);
    setFormOpen(true);
  };

  const handleFormSubmit = async (input: ShipmentInput) => {
    if (!token) return;
    setSubmitting(true);
    setFormError(null);
    setFormFieldErrors(undefined);
    setActionError(null);

    try {
      if (formMode === 'create') {
        const res = await createShipmentApi(token, input);
        await onDataChanged();
        setFormOpen(false);
        setNotice(`เพิ่มรายการ ${res.shipment.productCode} เรียบร้อยแล้ว`);
      } else if (editingShipment) {
        const res = await updateShipmentApi(token, editingShipment.id, input);
        await onDataChanged();
        setFormOpen(false);
        setNotice(`อัปเดตรายการ ${res.shipment.productCode} เรียบร้อยแล้ว`);
      }
    } catch (err) {
      if (err instanceof ApiError && err.status === 401) {
        setFormOpen(false);
        onSessionExpired();
        return;
      }
      setFormError(err instanceof Error ? err.message : 'ไม่สามารถบันทึกข้อมูลได้');
      if (err instanceof ApiError) {
        setFormFieldErrors(err.fieldErrors);
      }
    } finally {
      setSubmitting(false);
    }
  };

  const handleQuickStatusChange = async (shipment: Shipment, nextStatus: DeliveryStatus) => {
    if (!token || shipment.status === nextStatus) return;
    setUpdatingStatusId(shipment.id);
    setActionError(null);

    try {
      await updateShipmentApi(token, shipment.id, {
        sequence: shipment.sequence,
        productCode: shipment.productCode,
        productName: shipment.productName,
        imageUrl: shipment.imageUrl,
        licensePlate: shipment.licensePlate,
        destination: shipment.destination,
        driverName: shipment.driverName,
        quantity: shipment.quantity,
        loadTime: shipment.loadTime,
        unloadTime: shipment.unloadTime,
        status: nextStatus,
      });
      await onDataChanged();
      setNotice(`เปลี่ยนสถานะ ${shipment.productCode} เป็น "${nextStatus}" แล้ว`);
    } catch (err) {
      if (err instanceof ApiError && err.status === 401) {
        onSessionExpired();
        return;
      }
      setActionError(err instanceof Error ? err.message : 'อัปเดตสถานะไม่สำเร็จ');
    } finally {
      setUpdatingStatusId(null);
    }
  };

  const handleConfirmDelete = async () => {
    if (!token || !deletingTarget) return;
    setDeleting(true);
    setActionError(null);

    try {
      const code = deletingTarget.productCode;
      await deleteShipmentApi(token, deletingTarget.id);
      await onDataChanged();
      setDeletingTarget(null);
      setNotice(`ลบรายการ ${code} เรียบร้อยแล้ว`);
    } catch (err) {
      if (err instanceof ApiError && err.status === 401) {
        setDeletingTarget(null);
        onSessionExpired();
        return;
      }
      setActionError(err instanceof Error ? err.message : 'ไม่สามารถลบรายการได้');
      setDeletingTarget(null);
    } finally {
      setDeleting(false);
    }
  };

  if (!token) {
    return (
      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 sm:py-16">
        <div className="max-w-md mx-auto bg-white border border-slate-200 rounded-xl p-6 sm:p-8 shadow-sm">
          <div className="flex items-center gap-3 mb-5">
            <div className="inline-flex h-10 w-10 items-center justify-center rounded-lg bg-blue-50 text-blue-700 border border-blue-200 shrink-0">
              <Lock className="h-5 w-5" aria-hidden="true" />
            </div>
            <div>
              <h1 className="text-xl font-bold text-slate-900">เข้าสู่ระบบผู้ดูแลระบบ</h1>
              <p className="text-xs text-slate-500 mt-0.5">
                ส่วนจัดการเพิ่ม แก้ไข และอัปเดตสถานะการขนส่ง (/admin)
              </p>
            </div>
          </div>

          <form onSubmit={handleLoginSubmit} noValidate className="space-y-4">
            {loginError && (
              <div
                role="alert"
                className="rounded-lg border border-red-200 bg-red-50 px-3.5 py-2.5 text-sm text-red-800"
              >
                {loginError}
              </div>
            )}

            <div>
              <label htmlFor="admin-username" className="block text-sm font-medium text-slate-700 mb-1">
                ชื่อผู้ใช้
              </label>
              <input
                id="admin-username"
                name="username"
                type="text"
                autoComplete="username"
                required
                placeholder="กรอกชื่อผู้ใช้"
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                className="w-full rounded-lg border border-slate-300 px-3.5 py-2.5 text-sm text-slate-900 focus:border-blue-600 focus:outline-none focus:ring-2 focus:ring-blue-600/20 min-h-[44px]"
              />
            </div>

            <div>
              <label htmlFor="admin-password" className="block text-sm font-medium text-slate-700 mb-1">
                รหัสผ่าน
              </label>
              <div className="relative flex items-center">
                <input
                  id="admin-password"
                  name="password"
                  type={showPassword ? 'text' : 'password'}
                  autoComplete="current-password"
                  required
                  placeholder="กรอกรหัสผ่าน"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="w-full rounded-lg border border-slate-300 pl-3.5 pr-11 py-2.5 text-sm text-slate-900 focus:border-blue-600 focus:outline-none focus:ring-2 focus:ring-blue-600/20 min-h-[44px]"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((prev) => !prev)}
                  aria-label={showPassword ? 'ซ่อนรหัสผ่าน' : 'แสดงรหัสผ่าน'}
                  className="absolute right-1.5 inline-flex h-9 w-9 items-center justify-center rounded-md text-slate-500 hover:bg-slate-100 hover:text-slate-700"
                >
                  {showPassword ? (
                    <EyeOff className="h-4 w-4" aria-hidden="true" />
                  ) : (
                    <Eye className="h-4 w-4" aria-hidden="true" />
                  )}
                </button>
              </div>
            </div>

            <button
              type="submit"
              disabled={loggingIn}
              className="w-full py-2.5 px-4 text-sm font-semibold text-white bg-blue-700 rounded-lg hover:bg-blue-800 transition-colors min-h-[44px] disabled:opacity-60 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600"
            >
              {loggingIn ? 'กำลังตรวจสอบ...' : 'เข้าสู่ระบบ'}
            </button>
          </form>

          <div className="mt-5 pt-4 border-t border-slate-100 text-center">
            <button
              type="button"
              onClick={onNavigateHome}
              className="text-sm font-medium text-slate-600 hover:text-slate-900 underline-offset-4 hover:underline"
            >
              กลับไปหน้ารายการขนส่งสาธารณะ
            </button>
          </div>
        </div>
      </main>
    );
  }

  return (
    <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-8 space-y-6">
      {/* Workspace Header */}
      <section className="bg-white border border-slate-200 rounded-xl p-5 sm:p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 text-xs text-slate-500">
            <span>ระบบจัดการหลังบ้าน</span>
            <span aria-hidden="true">·</span>
            <span>ผู้ใช้งาน: {adminUsername || 'admin'}</span>
            <span aria-hidden="true">·</span>
            <span className="tabular-nums">ทั้งหมด {stats.total} รายการ</span>
          </div>
          <h1 className="mt-1 text-2xl font-bold text-slate-900 tracking-tight">
            จัดการรายการขนส่งสินค้า
          </h1>
        </div>

        <div className="flex flex-wrap items-center gap-2.5 shrink-0">
          <button
            type="button"
            onClick={onNavigateHome}
            className="inline-flex items-center justify-center px-3.5 py-2.5 text-sm font-medium text-slate-700 bg-white border border-slate-300 rounded-lg hover:bg-slate-50 transition-colors whitespace-nowrap min-h-[44px] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600"
          >
            ดูหน้าแรก
          </button>
          <button
            type="button"
            onClick={openCreateModal}
            className="inline-flex items-center justify-center gap-2 px-4 py-2.5 text-sm font-semibold text-white bg-blue-700 rounded-lg hover:bg-blue-800 transition-colors whitespace-nowrap min-h-[44px] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600"
          >
            <Plus className="h-4 w-4" aria-hidden="true" />
            <span>เพิ่มรายการขนส่ง</span>
          </button>
        </div>
      </section>

      {notice && (
        <div
          role="status"
          className="flex items-center justify-between gap-3 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-900"
        >
          <div className="flex items-center gap-2">
            <CheckCircle2 className="h-4 w-4 text-emerald-700 shrink-0" aria-hidden="true" />
            <span>{notice}</span>
          </div>
          <button
            type="button"
            onClick={() => setNotice(null)}
            aria-label="ปิดข้อความแจ้งเตือน"
            className="p-1 text-emerald-700 hover:bg-emerald-100 rounded-md"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>
      )}

      {actionError && (
        <div
          role="alert"
          className="flex items-center justify-between gap-3 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-900"
        >
          <span>{actionError}</span>
          <button
            type="button"
            onClick={() => setActionError(null)}
            aria-label="ปิดข้อความข้อผิดพลาด"
            className="p-1 text-red-700 hover:bg-red-100 rounded-md"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>
      )}

      {/* Search & Status Filter */}
      <section className="bg-white border border-slate-200 rounded-xl p-4 space-y-3">
        <div className="flex flex-col md:flex-row gap-3 items-stretch md:items-center justify-between">
          <div className="relative flex-1 max-w-xl">
            <Search
              className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400"
              aria-hidden="true"
            />
            <label htmlFor="admin-search" className="sr-only">
              ค้นหารายการในระบบจัดการ
            </label>
            <input
              id="admin-search"
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="ค้นหารหัสสินค้า ชื่อสินค้า ทะเบียนรถ หรือจังหวัด..."
              className="w-full rounded-lg border border-slate-300 bg-slate-50/50 pl-9 pr-9 py-2 text-sm text-slate-900 focus:bg-white focus:border-blue-600 focus:outline-none min-h-[42px]"
            />
            {query && (
              <button
                type="button"
                onClick={() => setQuery('')}
                aria-label="ล้างคำค้นหา"
                className="absolute right-2 top-1/2 -translate-y-1/2 p-1 text-slate-400 hover:text-slate-700"
              >
                <X className="h-4 w-4" aria-hidden="true" />
              </button>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-1.5" role="group" aria-label="ตัวกรองสถานะ">
            <button
              type="button"
              onClick={() => setStatusFilter('all')}
              className={`px-3 py-1.5 rounded-lg text-xs font-medium whitespace-nowrap min-h-[38px] ${
                statusFilter === 'all'
                  ? 'bg-slate-900 text-white'
                  : 'bg-slate-100 text-slate-700 hover:bg-slate-200/80'
              }`}
            >
              ทั้งหมด ({stats.total})
            </button>
            {DELIVERY_STATUSES.map((s) => {
              const count =
                s === 'จัดส่งสำเร็จ'
                  ? stats.delivered
                  : s === 'กำลังจัดส่ง'
                    ? stats.inTransit
                    : s === 'อยู่ระหว่างขนส่งข้ามภาค'
                      ? stats.crossRegion
                      : stats.pending;
              return (
                <button
                  key={s}
                  type="button"
                  onClick={() => setStatusFilter(s)}
                  className={`px-3 py-1.5 rounded-lg text-xs font-medium whitespace-nowrap min-h-[38px] ${
                    statusFilter === s
                      ? 'bg-blue-700 text-white'
                      : 'bg-slate-100 text-slate-700 hover:bg-slate-200/80'
                  }`}
                >
                  {s} ({count})
                </button>
              );
            })}
          </div>
        </div>
      </section>

      {/* Admin Table & Mobile Cards */}
      {loading ? (
        <div className="bg-white border border-slate-200 rounded-xl p-6 space-y-3" aria-busy="true">
          {[1, 2, 3, 4].map((n) => (
            <div key={n} className="h-12 rounded-lg bg-slate-100 animate-pulse" />
          ))}
        </div>
      ) : filteredShipments.length === 0 ? (
        <div className="bg-white border border-slate-200 rounded-xl p-10 text-center space-y-3">
          <p className="text-base font-semibold text-slate-900">ไม่พบรายการที่ตรงกับเงื่อนไข</p>
          <button
            type="button"
            onClick={() => {
              setQuery('');
              setStatusFilter('all');
            }}
            className="px-4 py-2 text-sm font-medium text-slate-700 bg-white border border-slate-300 rounded-lg hover:bg-slate-50 min-h-[40px]"
          >
            ล้างตัวกรอง
          </button>
        </div>
      ) : (
        <>
          {/* Desktop Table */}
          <div className="hidden lg:block bg-white border border-slate-200 rounded-xl overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="bg-slate-50 border-b border-slate-200 text-xs font-semibold text-slate-600">
                    <th scope="col" className="py-3 pl-4 pr-2 text-center w-12">
                      ลำดับ
                    </th>
                    <th scope="col" className="py-3 px-3 whitespace-nowrap">
                      รหัสสินค้า
                    </th>
                    <th scope="col" className="py-3 px-3">
                      สินค้า
                    </th>
                    <th scope="col" className="py-3 px-3">
                      ทะเบียน / ปลายทาง
                    </th>
                    <th scope="col" className="py-3 px-3">
                      ผู้จัดส่ง
                    </th>
                    <th scope="col" className="py-3 px-3 text-right">
                      จำนวน
                    </th>
                    <th scope="col" className="py-3 px-3 whitespace-nowrap">
                      เวลา
                    </th>
                    <th scope="col" className="py-3 px-3">
                      ปรับสถานะ
                    </th>
                    <th scope="col" className="py-3 pl-3 pr-4 text-right whitespace-nowrap">
                      จัดการ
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
                        <div className="flex items-center gap-2.5">
                          <ShipmentImage
                            imageUrl={item.imageUrl}
                            productName={item.productName}
                            className="h-9 w-12 rounded-md shrink-0"
                          />
                          <span className="font-medium text-slate-900 line-clamp-2">
                            {item.productName}
                          </span>
                        </div>
                      </td>
                      <td className="py-3 px-3 text-xs text-slate-700">
                        <div className="font-medium text-slate-900">{item.destination}</div>
                        <div className="text-slate-500">{item.licensePlate}</div>
                      </td>
                      <td className="py-3 px-3 text-slate-700 whitespace-nowrap text-xs">
                        {item.driverName}
                      </td>
                      <td className="py-3 px-3 text-right font-medium text-slate-900 tabular-nums">
                        {item.quantity.toLocaleString('th-TH')}
                      </td>
                      <td className="py-3 px-3 font-mono text-xs text-slate-700 tabular-nums whitespace-nowrap">
                        {item.loadTime}–{item.unloadTime}
                      </td>
                      <td className="py-3 px-3">
                        <select
                          aria-label={`เปลี่ยนสถานะ ${item.productCode}`}
                          value={item.status}
                          disabled={updatingStatusId === item.id}
                          onChange={(e) =>
                            handleQuickStatusChange(item, e.target.value as DeliveryStatus)
                          }
                          className="rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-800 focus:border-blue-600 focus:outline-none disabled:opacity-60"
                        >
                          {DELIVERY_STATUSES.map((s) => (
                            <option key={s} value={s}>
                              {s}
                            </option>
                          ))}
                        </select>
                      </td>
                      <td className="py-3 pl-3 pr-4 text-right whitespace-nowrap">
                        <div className="inline-flex items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() => openEditModal(item)}
                            aria-label={`แก้ไข ${item.productCode}`}
                            className="inline-flex items-center gap-1 rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50 min-h-[34px]"
                          >
                            <Pencil className="h-3.5 w-3.5" aria-hidden="true" />
                            <span>แก้ไข</span>
                          </button>
                          <button
                            type="button"
                            onClick={() => setDeletingTarget(item)}
                            aria-label={`ลบ ${item.productCode}`}
                            className="inline-flex items-center gap-1 rounded-lg border border-red-200 bg-white px-2.5 py-1.5 text-xs font-medium text-red-700 hover:bg-red-50 min-h-[34px]"
                          >
                            <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                            <span>ลบ</span>
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          {/* Mobile Management Cards */}
          <div className="lg:hidden grid grid-cols-1 md:grid-cols-2 gap-3">
            {filteredShipments.map((item) => (
              <article
                key={item.id}
                className="bg-white border border-slate-200 rounded-xl p-4 space-y-3"
              >
                <div className="flex items-start gap-3">
                  <ShipmentImage
                    imageUrl={item.imageUrl}
                    productName={item.productName}
                    className="h-12 w-16 rounded-lg shrink-0"
                  />
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-1.5 text-xs text-slate-500 font-mono tabular-nums">
                      <span>#{item.sequence}</span>
                      <span aria-hidden="true">·</span>
                      <span className="font-semibold text-slate-800">{item.productCode}</span>
                    </div>
                    <h2 className="mt-0.5 text-sm font-semibold text-slate-900 line-clamp-2">
                      {item.productName}
                    </h2>
                  </div>
                </div>

                <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-slate-600">
                  <StatusIndicator status={item.status} compact />
                  <span className="font-semibold text-slate-900 tabular-nums">
                    {item.quantity.toLocaleString('th-TH')} ชิ้น/กล่อง
                  </span>
                </div>

                <div className="text-xs text-slate-600 space-y-1 pt-2 border-t border-slate-100">
                  <div>{item.destination} · {item.licensePlate}</div>
                  <div>{item.driverName} · <span className="font-mono tabular-nums">{item.loadTime}–{item.unloadTime}</span></div>
                </div>

                <div>
                  <label htmlFor={`mobile-status-${item.id}`} className="sr-only">
                    เปลี่ยนสถานะ {item.productCode}
                  </label>
                  <select
                    id={`mobile-status-${item.id}`}
                    aria-label={`เปลี่ยนสถานะ ${item.productCode}`}
                    value={item.status}
                    disabled={updatingStatusId === item.id}
                    onChange={(e) =>
                      handleQuickStatusChange(item, e.target.value as DeliveryStatus)
                    }
                    className="w-full rounded-lg border border-slate-300 bg-slate-50 px-3 py-2 text-xs font-medium text-slate-800 min-h-[40px] focus:border-blue-600 focus:outline-none disabled:opacity-60"
                  >
                    {DELIVERY_STATUSES.map((s) => (
                      <option key={s} value={s}>
                        สถานะ: {s}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="pt-1 flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => openEditModal(item)}
                    aria-label={`แก้ไข ${item.productCode}`}
                    className="flex-1 inline-flex items-center justify-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50 min-h-[44px]"
                  >
                    <Pencil className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>แก้ไข</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setDeletingTarget(item)}
                    aria-label={`ลบ ${item.productCode}`}
                    className="inline-flex items-center justify-center gap-1.5 rounded-lg border border-red-200 bg-white px-3 py-2 text-xs font-medium text-red-700 hover:bg-red-50 min-h-[44px]"
                  >
                    <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>ลบ</span>
                  </button>
                </div>
              </article>
            ))}
          </div>
        </>
      )}

      <ShipmentFormModal
        isOpen={formOpen}
        mode={formMode}
        initialShipment={editingShipment}
        suggestedCode={suggestedCode}
        suggestedSequence={suggestedSequence}
        submitting={submitting}
        serverError={formError}
        serverFieldErrors={formFieldErrors}
        onClose={() => !submitting && setFormOpen(false)}
        onSubmit={handleFormSubmit}
      />

      <DeleteConfirmModal
        shipment={deletingTarget}
        deleting={deleting}
        onCancel={() => !deleting && setDeletingTarget(null)}
        onConfirm={handleConfirmDelete}
      />
    </main>
  );
}
