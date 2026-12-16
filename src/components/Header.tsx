import { useState } from 'react';
import { Lock, Menu, X } from 'lucide-react';

export type AppRoute =
  | { page: 'home' }
  | { page: 'works' }
  | { page: 'project'; projectId: string }
  | { page: 'about' }
  | { page: 'contact' }
  | { page: 'admin' };

interface HeaderProps {
  route: AppRoute;
  isAdminAuthenticated: boolean;
  onNavigate: (route: AppRoute) => void;
  onOpenAdminLogin: () => void;
}

const NAV_ITEMS: Array<{ label: string; page: 'home' | 'works' | 'about' | 'contact' }> = [
  { label: 'HOME', page: 'home' },
  { label: 'WORKS', page: 'works' },
  { label: 'ABOUT', page: 'about' },
  { label: 'CONTACT', page: 'contact' },
];

export function Header({
  route,
  isAdminAuthenticated,
  onNavigate,
  onOpenAdminLogin,
}: HeaderProps) {
  const [mobileOpen, setMobileOpen] = useState(false);

  const isActive = (itemPage: string) => {
    if (itemPage === 'works' && route.page === 'project') return true;
    return route.page === itemPage;
  };

  const handleNavClick = (page: 'home' | 'works' | 'about' | 'contact') => {
    setMobileOpen(false);
    onNavigate({ page });
  };

  const handleAdminClick = () => {
    setMobileOpen(false);
    if (isAdminAuthenticated) {
      onNavigate({ page: 'admin' });
    } else {
      onOpenAdminLogin();
    }
  };

  return (
    <header className="sticky top-0 z-40 bg-[#F0EEE9]/92 backdrop-blur-md border-b border-[#B5A38D]/30">
      <div className="max-w-[1360px] mx-auto px-6 sm:px-10 lg:px-14 h-[74px] flex items-center justify-between gap-8">
        {/* Zone 1: Photographer Wordmark */}
        <button
          type="button"
          onClick={() => handleNavClick('home')}
          className="text-left group whitespace-nowrap shrink-0 cursor-pointer"
          aria-label="HAN SEUNGYEON PHOTOGRAPHY 홈으로 이동"
        >
          <span className="block font-display text-lg sm:text-[21px] tracking-[0.14em] text-[#302B27] leading-none">
            HAN SEUNGYEON
          </span>
          <span className="block font-sans-en text-[9px] tracking-[0.34em] text-[#817568] mt-1.5 leading-none">
            PHOTOGRAPHY
          </span>
        </button>

        {/* Zone 2: Desktop Navigation Links */}
        <nav aria-label="Primary Navigation" className="hidden md:flex items-center gap-9">
          {NAV_ITEMS.map((item) => {
            const active = isActive(item.page);
            return (
              <button
                key={item.page}
                type="button"
                onClick={() => handleNavClick(item.page)}
                className={`group relative py-1 font-sans-en text-[11px] tracking-[0.24em] whitespace-nowrap shrink-0 cursor-pointer transition-colors duration-300 ${
                  active ? 'text-[#302B27]' : 'text-[#817568] hover:text-[#302B27]'
                }`}
              >
                {item.label}
                <span
                  aria-hidden="true"
                  className={`absolute left-0 right-0 -bottom-0.5 h-[1px] bg-[#B5A38D] origin-left transition-transform duration-300 ease-out ${
                    active ? 'scale-x-100' : 'scale-x-0 group-hover:scale-x-100'
                  }`}
                />
              </button>
            );
          })}
        </nav>

        {/* Zone 3: Admin Portal Button (Top Right) + Mobile Menu Trigger */}
        <div className="flex items-center gap-3 shrink-0">
          <button
            type="button"
            onClick={handleAdminClick}
            className={`hidden md:inline-flex items-center gap-2 px-3.5 py-2 font-sans-en text-[10px] tracking-[0.22em] border transition-colors duration-200 whitespace-nowrap shrink-0 cursor-pointer ${
              route.page === 'admin'
                ? 'bg-[#302B27] text-[#F0EEE9] border-[#302B27]'
                : 'bg-transparent text-[#817568] border-[#B5A38D]/50 hover:text-[#302B27] hover:border-[#302B27]'
            }`}
            aria-label={isAdminAuthenticated ? '작품 관리 페이지 열기' : '관리자 로그인'}
          >
            <Lock className="w-3 h-3" strokeWidth={1.5} />
            <span>{isAdminAuthenticated ? 'STUDIO' : 'ADMIN'}</span>
          </button>

          <button
            type="button"
            onClick={() => setMobileOpen((prev) => !prev)}
            className="md:hidden p-2.5 text-[#302B27] hover:text-[#817568] transition-colors cursor-pointer"
            aria-label={mobileOpen ? '메뉴 닫기' : '메뉴 열기'}
            aria-expanded={mobileOpen}
          >
            {mobileOpen ? <X className="w-5 h-5" strokeWidth={1.4} /> : <Menu className="w-5 h-5" strokeWidth={1.4} />}
          </button>
        </div>
      </div>

      {/* Mobile Navigation Drawer */}
      {mobileOpen && (
        <div className="md:hidden border-t border-[#B5A38D]/30 bg-[#F0EEE9] px-6 py-6">
          <nav aria-label="Mobile Navigation" className="flex flex-col gap-4">
            {NAV_ITEMS.map((item) => {
              const active = isActive(item.page);
              return (
                <button
                  key={item.page}
                  type="button"
                  onClick={() => handleNavClick(item.page)}
                  className={`text-left py-1.5 font-sans-en text-xs tracking-[0.25em] border-b border-[#B5A38D]/20 cursor-pointer ${
                    active ? 'text-[#302B27] font-medium' : 'text-[#817568]'
                  }`}
                >
                  {item.label}
                </button>
              );
            })}
            <button
              type="button"
              onClick={handleAdminClick}
              className="mt-2 inline-flex items-center justify-center gap-2 px-4 py-2.5 font-sans-en text-[11px] tracking-[0.22em] border border-[#B5A38D]/60 text-[#302B27] cursor-pointer"
            >
              <Lock className="w-3.5 h-3.5" strokeWidth={1.5} />
              <span>{isAdminAuthenticated ? 'STUDIO ADMIN' : 'ADMIN LOGIN'}</span>
            </button>
          </nav>
        </div>
      )}
    </header>
  );
}
