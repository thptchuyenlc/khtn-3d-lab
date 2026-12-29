import { useState } from 'react';
import { Link, NavLink } from 'react-router-dom';
import {
  Atom,
  BookOpen,
  ClipboardList,
  Compass,
  FlaskConical,
  HelpCircle,
  LogIn,
  LogOut,
  Menu,
  PlaySquare,
  UserCircle2,
  Wifi,
  WifiOff,
  X
} from 'lucide-react';
import type { DesktopServerStatus } from '../types/desktop';
import type { UserProfile } from '../types/science';

const NAV_ITEMS = [
  { to: '/', label: 'Thí nghiệm 3D', icon: FlaskConical, end: true },
  { to: '/videos', label: 'Bài giảng', icon: PlaySquare, end: false },
  { to: '/quiz', label: 'Trắc nghiệm', icon: BookOpen, end: false },
  { to: '/island', label: 'Quần đảo', icon: Compass, end: false },
  { to: '/assignments', label: 'Bài tập', icon: ClipboardList, end: false },
  { to: '/guide', label: 'Hướng dẫn', icon: HelpCircle, end: false }
];

export function Header({
  profile,
  onOpenAuth,
  onLogout,
  desktopStatus,
  hasUpdateNotice,
  onOpenDesktopLan
}: {
  profile: UserProfile | null;
  onOpenAuth: () => void;
  onLogout: () => void;
  desktopStatus?: DesktopServerStatus | null;
  hasUpdateNotice?: boolean;
  onOpenDesktopLan?: () => void;
}) {
  const [mobileOpen, setMobileOpen] = useState(false);

  return (
    <header className="relative z-40 shrink-0 border-b border-slate-200 bg-white/95 backdrop-blur-md">
      <div className="mx-auto flex h-16 w-full max-w-[1440px] items-center justify-between gap-3 px-4 sm:px-6">
        <Link
          to="/"
          onClick={() => setMobileOpen(false)}
          className="group flex min-w-0 items-center gap-2.5 rounded-xl py-1 pr-2 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500"
        >
          <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-slate-900 text-sky-400 shadow-sm transition-transform duration-150 group-hover:scale-105">
            <Atom className="h-5 w-5" aria-hidden="true" />
          </span>
          <div className="min-w-0">
            <p className="truncate text-sm font-extrabold tracking-tight text-slate-900" translate="no">
              KhoaHoc3D <span className="font-semibold text-blue-700">THCS</span>
            </p>
            <p className="hidden truncate text-[10.5px] font-semibold uppercase tracking-wider text-slate-500 sm:block">
              Phòng thí nghiệm KHTN lớp 6–9
            </p>
          </div>
        </Link>

        <nav aria-label="Điều hướng chính" className="hidden items-center gap-1 lg:flex">
          {NAV_ITEMS.map(({ to, label, icon: Icon, end }) => (
            <NavLink
              key={to}
              to={to}
              end={end}
              className={({ isActive }) =>
                `inline-flex min-h-[38px] items-center gap-1.5 whitespace-nowrap rounded-xl px-3 text-xs font-bold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 ${
                  isActive
                    ? 'bg-slate-900 text-white shadow-sm'
                    : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
                }`
              }
            >
              <Icon className="h-4 w-4 shrink-0" aria-hidden="true" />
              <span>{label}</span>
            </NavLink>
          ))}
        </nav>

        <div className="hidden items-center gap-2 lg:flex">
          {desktopStatus && onOpenDesktopLan && (
            <button
              type="button"
              onClick={onOpenDesktopLan}
              title={
                desktopStatus.lanEnabled && desktopStatus.lanUrls[0]
                  ? `Máy chủ LAN đang bật: ${desktopStatus.lanUrls[0]}`
                  : 'Mở bảng điều khiển Desktop & LAN'
              }
              className={`inline-flex min-h-[38px] items-center gap-1.5 whitespace-nowrap rounded-xl border px-3 text-xs font-bold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 ${
                desktopStatus.lanEnabled
                  ? 'border-emerald-200 bg-emerald-50 text-emerald-800 hover:bg-emerald-100'
                  : 'border-slate-200 bg-slate-50 text-slate-700 hover:bg-slate-100'
              }`}
            >
              {desktopStatus.lanEnabled ? (
                <Wifi className="h-3.5 w-3.5 text-emerald-600" aria-hidden="true" />
              ) : (
                <WifiOff className="h-3.5 w-3.5 text-slate-500" aria-hidden="true" />
              )}
              <span>{desktopStatus.lanEnabled ? 'LAN: Bật' : 'Offline'}</span>
              {hasUpdateNotice && (
                <span className="h-2 w-2 rounded-full bg-blue-600" title="Có bản cập nhật mới" aria-label="Có bản cập nhật mới" />
              )}
            </button>
          )}
          {profile ? (
            <>
              <Link
                to="/assignments"
                className="inline-flex min-h-[38px] max-w-[210px] items-center gap-1.5 rounded-xl border border-slate-200 bg-slate-50 px-2.5 text-xs font-bold text-slate-800 transition-colors hover:bg-slate-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500"
              >
                <UserCircle2 className="h-4 w-4 shrink-0 text-slate-500" aria-hidden="true" />
                <span
                  className={`shrink-0 rounded-md px-1.5 py-0.5 text-[10px] font-black text-white ${
                    profile.role === 'teacher' ? 'bg-emerald-700' : 'bg-blue-700'
                  }`}
                >
                  {profile.role === 'teacher' ? 'GV' : 'HS'}
                </span>
                <span className="truncate">{profile.displayName}</span>
              </Link>
              <button
                type="button"
                onClick={onLogout}
                aria-label="Đăng xuất"
                className="inline-flex min-h-[38px] items-center gap-1 rounded-xl border border-rose-200 bg-white px-3 text-xs font-bold text-rose-700 transition-colors hover:bg-rose-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-rose-500"
              >
                <LogOut className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Đăng xuất</span>
              </button>
            </>
          ) : (
            <button
              type="button"
              onClick={onOpenAuth}
              className="inline-flex min-h-[38px] items-center gap-1.5 rounded-xl bg-blue-700 px-3.5 text-xs font-bold text-white transition-colors hover:bg-blue-800 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500"
            >
              <LogIn className="h-4 w-4" aria-hidden="true" />
              <span>Đăng nhập</span>
            </button>
          )}
        </div>

        <button
          type="button"
          onClick={() => setMobileOpen((v) => !v)}
          aria-label={mobileOpen ? 'Đóng menu điều hướng' : 'Mở menu điều hướng'}
          aria-expanded={mobileOpen}
          className="flex h-10 w-10 items-center justify-center rounded-xl border border-slate-200 bg-white text-slate-700 hover:bg-slate-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 lg:hidden"
        >
          {mobileOpen ? <X className="h-5 w-5" aria-hidden="true" /> : <Menu className="h-5 w-5" aria-hidden="true" />}
        </button>
      </div>

      {mobileOpen && (
        <nav aria-label="Điều hướng di động" className="border-t border-slate-200 bg-white px-4 py-3 shadow-lg lg:hidden">
          <div className="grid grid-cols-2 gap-2">
            {NAV_ITEMS.map(({ to, label, icon: Icon, end }) => (
              <NavLink
                key={to}
                to={to}
                end={end}
                onClick={() => setMobileOpen(false)}
                className={({ isActive }) =>
                  `inline-flex min-h-[42px] items-center gap-2 rounded-xl px-3 text-xs font-bold transition-colors ${
                    isActive ? 'bg-slate-900 text-white' : 'bg-slate-50 text-slate-700 hover:bg-slate-100'
                  }`
                }
              >
                <Icon className="h-4 w-4 shrink-0" aria-hidden="true" />
                <span>{label}</span>
              </NavLink>
            ))}
          </div>
          <div className="mt-3 flex flex-col gap-2 border-t border-slate-100 pt-3">
            {desktopStatus && onOpenDesktopLan && (
              <button
                type="button"
                onClick={() => {
                  onOpenDesktopLan();
                  setMobileOpen(false);
                }}
                className="inline-flex w-full items-center justify-center gap-1.5 rounded-xl border border-emerald-200 bg-emerald-50 py-2 text-xs font-bold text-emerald-800"
              >
                {desktopStatus.lanEnabled ? <Wifi className="h-3.5 w-3.5" /> : <WifiOff className="h-3.5 w-3.5" />}
                <span>{desktopStatus.lanEnabled ? 'Máy chủ LAN: Đang bật (xem QR)' : 'Máy chủ Desktop: Đang tắt LAN'}</span>
              </button>
            )}
            <div className="flex items-center justify-between gap-2">
            {profile ? (
              <>
                <span className="truncate text-xs font-bold text-slate-700">
                  {profile.role === 'teacher' ? '[GV]' : '[HS]'} {profile.displayName}
                </span>
                <button
                  type="button"
                  onClick={() => {
                    onLogout();
                    setMobileOpen(false);
                  }}
                  className="rounded-lg border border-rose-200 px-3 py-1.5 text-xs font-bold text-rose-700"
                >
                  Đăng xuất
                </button>
              </>
            ) : (
              <button
                type="button"
                onClick={() => {
                  onOpenAuth();
                  setMobileOpen(false);
                }}
                className="w-full rounded-xl bg-blue-700 py-2.5 text-xs font-bold text-white"
              >
                Đăng nhập / Đăng ký
              </button>
            )}
            </div>
          </div>
        </nav>
      )}
    </header>
  );
}
