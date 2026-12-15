import { Truck } from 'lucide-react';

interface TopBarProps {
  currentPath: '/' | '/admin';
  isAuthenticated: boolean;
  onNavigate: (path: '/' | '/admin') => void;
  onLogout: () => void;
}

export function TopBar({ currentPath, isAuthenticated, onNavigate, onLogout }: TopBarProps) {
  const handleLinkClick = (e: React.MouseEvent<HTMLAnchorElement>, path: '/' | '/admin') => {
    e.preventDefault();
    onNavigate(path);
  };

  return (
    <header className="sticky top-0 z-30 h-16 bg-white/95 backdrop-blur border-b border-slate-200">
      <div className="max-w-7xl mx-auto h-full px-4 sm:px-6 lg:px-8 flex items-center justify-between gap-4 sm:gap-8">
        {/* Zone 1: Brand Wordmark */}
        <a
          href="/"
          onClick={(e) => handleLinkClick(e, '/')}
          className="inline-flex items-center gap-2.5 text-lg font-bold tracking-tight text-slate-900 whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600 rounded-md"
        >
          <span className="inline-flex h-8 w-8 items-center justify-center rounded-lg bg-blue-700 text-white">
            <Truck className="h-4 w-4" aria-hidden="true" />
          </span>
          <span>SiamFreight</span>
        </a>

        {/* Zone 2: Clean single-line navigation links */}
        <nav aria-label="เมนูหลัก" className="hidden md:flex items-center gap-6 text-sm font-medium">
          <a
            href="/"
            onClick={(e) => handleLinkClick(e, '/')}
            className={`whitespace-nowrap shrink-0 py-1 border-b-2 transition-colors ${
              currentPath === '/'
                ? 'border-blue-700 text-slate-900'
                : 'border-transparent text-slate-600 hover:text-slate-900'
            }`}
          >
            รายการขนส่งทั้งหมด
          </a>
          <a
            href="/admin"
            onClick={(e) => handleLinkClick(e, '/admin')}
            className={`whitespace-nowrap shrink-0 py-1 border-b-2 transition-colors ${
              currentPath === '/admin'
                ? 'border-blue-700 text-slate-900'
                : 'border-transparent text-slate-600 hover:text-slate-900'
            }`}
          >
            ระบบผู้ดูแล (/admin)
          </a>
        </nav>

        {/* Zone 3: Single primary action */}
        <div className="flex items-center shrink-0">
          {currentPath === '/admin' && isAuthenticated ? (
            <button
              type="button"
              onClick={onLogout}
              className="px-4 py-2 text-sm font-medium text-slate-700 bg-white border border-slate-300 rounded-lg hover:bg-slate-50 transition-colors whitespace-nowrap shrink-0 min-h-[40px] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600"
            >
              ออกจากระบบ
            </button>
          ) : currentPath === '/admin' ? (
            <button
              type="button"
              onClick={() => onNavigate('/')}
              className="px-4 py-2 text-sm font-medium text-slate-700 bg-white border border-slate-300 rounded-lg hover:bg-slate-50 transition-colors whitespace-nowrap shrink-0 min-h-[40px] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600"
            >
              กลับหน้าแรก
            </button>
          ) : (
            <button
              type="button"
              onClick={() => onNavigate('/admin')}
              className="px-4 py-2 text-sm font-medium text-white bg-blue-700 rounded-lg hover:bg-blue-800 transition-colors whitespace-nowrap shrink-0 min-h-[40px] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600"
            >
              {isAuthenticated ? 'จัดการระบบ' : 'เข้าสู่ระบบแอดมิน'}
            </button>
          )}
        </div>
      </div>
    </header>
  );
}
