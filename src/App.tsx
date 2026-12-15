import { useCallback, useEffect, useState } from 'react';
import type { Shipment, ShipmentStats } from './types/shipment';
import { fetchShipments } from './services/api';
import { TopBar } from './components/TopBar';
import { HomePage } from './pages/HomePage';
import { AdminPage } from './pages/AdminPage';

function resolvePath(pathname: string): '/' | '/admin' {
  return pathname.startsWith('/admin') ? '/admin' : '/';
}

const EMPTY_STATS: ShipmentStats = {
  total: 0,
  delivered: 0,
  inTransit: 0,
  crossRegion: 0,
  pending: 0,
  totalUnits: 0,
};

export default function App() {
  const [currentPath, setCurrentPath] = useState<'/' | '/admin'>(() =>
    resolvePath(window.location.pathname)
  );
  const [shipments, setShipments] = useState<Shipment[]>([]);
  const [stats, setStats] = useState<ShipmentStats>(EMPTY_STATS);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Admin auth token stored strictly in React memory (never localStorage/sessionStorage)
  const [authToken, setAuthToken] = useState<string | null>(null);
  const [adminUsername, setAdminUsername] = useState<string | null>(null);

  const loadShipments = useCallback(async () => {
    setError(null);
    try {
      const data = await fetchShipments();
      setShipments(data.shipments);
      setStats(data.stats);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'ไม่สามารถโหลดข้อมูลรายการขนส่งได้');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadShipments();
  }, [loadShipments]);

  useEffect(() => {
    const handlePopState = () => {
      setCurrentPath(resolvePath(window.location.pathname));
    };
    window.addEventListener('popstate', handlePopState);
    return () => window.removeEventListener('popstate', handlePopState);
  }, []);

  const navigateTo = useCallback((target: '/' | '/admin') => {
    if (window.location.pathname !== target) {
      window.history.pushState({}, '', target);
    }
    setCurrentPath(target);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, []);

  const handleLoginSuccess = useCallback((token: string, username: string) => {
    setAuthToken(token);
    setAdminUsername(username);
  }, []);

  const handleLogout = useCallback(() => {
    setAuthToken(null);
    setAdminUsername(null);
  }, []);

  return (
    <div className="min-h-screen flex flex-col bg-slate-50 text-slate-900">
      <TopBar
        currentPath={currentPath}
        isAuthenticated={Boolean(authToken)}
        onNavigate={navigateTo}
        onLogout={handleLogout}
      />

      <div className="flex-1">
        {currentPath === '/admin' ? (
          <AdminPage
            token={authToken}
            adminUsername={adminUsername}
            shipments={shipments}
            stats={stats}
            loading={loading}
            onLoginSuccess={handleLoginSuccess}
            onSessionExpired={handleLogout}
            onDataChanged={loadShipments}
            onNavigateHome={() => navigateTo('/')}
          />
        ) : (
          <HomePage
            shipments={shipments}
            stats={stats}
            loading={loading}
            error={error}
            onRetry={loadShipments}
          />
        )}
      </div>

      <footer className="border-t border-slate-200 bg-white mt-12">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-5 flex flex-col sm:flex-row items-center justify-between gap-2 text-xs text-slate-500">
          <span>SiamFreight Logistics Management</span>
          <div className="flex items-center gap-4">
            <a
              href="/"
              onClick={(e) => {
                e.preventDefault();
                navigateTo('/');
              }}
              className="hover:text-slate-800"
            >
              หน้าแรก
            </a>
            <a
              href="/admin"
              onClick={(e) => {
                e.preventDefault();
                navigateTo('/admin');
              }}
              className="hover:text-slate-800"
            >
              ผู้ดูแลระบบ
            </a>
          </div>
        </div>
      </footer>
    </div>
  );
}
