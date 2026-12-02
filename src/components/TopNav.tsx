import { useState } from 'react';
import { Menu, X, Vote } from 'lucide-react';

export type PublicRoute =
  | '/'
  | '/kandidat'
  | '/login'
  | '/voting'
  | '/selesai'
  | '/hasil'
  | '/admin/login'
  | '/admin';

interface TopNavProps {
  currentRoute: PublicRoute;
  onNavigate: (route: PublicRoute) => void;
}

export function TopNav({ currentRoute, onNavigate }: TopNavProps) {
  const [mobileOpen, setMobileOpen] = useState(false);

  const navItems: Array<{ label: string; route: PublicRoute }> = [
    { label: 'Beranda', route: '/' },
    { label: 'Pasangan Calon', route: '/kandidat' },
    { label: 'Hasil Pemilihan', route: '/hasil' },
    { label: 'Panel Panitia', route: '/admin/login' },
  ];

  const handleNav = (route: PublicRoute) => {
    setMobileOpen(false);
    onNavigate(route);
  };

  return (
    <header className="sticky top-0 z-40 border-b border-slate-200 bg-white/95 backdrop-blur-sm">
      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-8 px-4 sm:px-6 lg:px-8">
        {/* Zone 1: Brand Wordmark + Crest */}
        <a
          href="#/"
          onClick={(e) => {
            e.preventDefault();
            handleNav('/');
          }}
          className="flex items-center gap-3 whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0F294A] rounded-md"
        >
          <img
            src="/src/assets/images/komputama_crest_emblem_1796195345353.jpg"
            alt="Logo Universitas Komputama"
            referrerPolicy="no-referrer"
            className="h-9 w-9 rounded-md object-contain bg-white border border-slate-200 p-0.5"
          />
          <span className="font-display text-base sm:text-lg font-bold tracking-tight text-[#0F294A] whitespace-nowrap shrink-0">
            BEM Universitas Komputama
          </span>
        </a>

        {/* Zone 2: 4 single-line text navigation links */}
        <nav className="hidden md:flex items-center gap-7" aria-label="Navigasi utama">
          {navItems.map((item) => {
            const active = currentRoute === item.route;
            return (
              <a
                key={item.route}
                href={`#${item.route}`}
                onClick={(e) => {
                  e.preventDefault();
                  handleNav(item.route);
                }}
                className={`text-sm font-medium transition-colors whitespace-nowrap shrink-0 py-1 border-b-2 ${
                  active
                    ? 'border-[#EA580C] text-[#0F294A]'
                    : 'border-transparent text-slate-600 hover:text-[#0F294A] hover:border-slate-300'
                }`}
              >
                {item.label}
              </a>
            );
          })}
        </nav>

        {/* Zone 3: 1 primary CTA */}
        <div className="flex items-center gap-3 shrink-0">
          <button
            type="button"
            onClick={() => handleNav('/login')}
            className="hidden sm:inline-flex items-center gap-2 rounded-lg bg-[#EA580C] px-4 py-2 text-xs sm:text-sm font-semibold text-white transition-colors hover:bg-[#C2410C] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#EA580C] focus-visible:ring-offset-2 whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Vote className="h-4 w-4" aria-hidden="true" />
            <span>LOGIN PEMILIH</span>
          </button>

          <button
            type="button"
            onClick={() => setMobileOpen((prev) => !prev)}
            aria-label={mobileOpen ? 'Tutup menu navigasi' : 'Buka menu navigasi'}
            aria-expanded={mobileOpen}
            className="md:hidden inline-flex items-center justify-center rounded-lg border border-slate-200 p-2 text-slate-700 hover:bg-slate-100 cursor-pointer"
          >
            {mobileOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>
        </div>
      </div>

      {mobileOpen && (
        <div className="md:hidden border-t border-slate-200 bg-white px-4 py-4 space-y-2">
          {navItems.map((item) => (
            <button
              key={item.route}
              type="button"
              onClick={() => handleNav(item.route)}
              className={`block w-full text-left rounded-lg px-3 py-2.5 text-sm font-medium transition-colors cursor-pointer ${
                currentRoute === item.route
                  ? 'bg-slate-100 text-[#0F294A] font-semibold'
                  : 'text-slate-700 hover:bg-slate-50'
              }`}
            >
              {item.label}
            </button>
          ))}
          <button
            type="button"
            onClick={() => handleNav('/login')}
            className="mt-2 flex w-full items-center justify-center gap-2 rounded-lg bg-[#EA580C] px-4 py-3 text-sm font-semibold text-white hover:bg-[#C2410C] cursor-pointer"
          >
            <Vote className="h-4 w-4" aria-hidden="true" />
            <span>LOGIN PEMILIH</span>
          </button>
        </div>
      )}
    </header>
  );
}
