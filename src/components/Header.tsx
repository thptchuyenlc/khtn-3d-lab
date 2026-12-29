import { useState } from 'react';
import { Link, NavLink } from 'react-router-dom';
import {
  Atom,
  BookOpen,
  ClipboardList,
  Compass,
  FlaskConical,
  HelpCircle,
  Menu,
  PlaySquare,
  UserCircle2,
  X
} from 'lucide-react';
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
  onSwitchRole
}: {
  profile: UserProfile | null;
  onSwitchRole: (role: 'student' | 'teacher') => void;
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
          <div
            role="group"
            aria-label="Chuyển vai trò dùng thử"
            className="inline-flex items-center rounded-xl border border-slate-200 bg-slate-50 p-1"
          >
            <button
              type="button"
              onClick={() => onSwitchRole('student')}
              className={`min-h-[30px] rounded-lg px-2.5 text-[11px] font-bold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 ${
                profile?.role === 'student'
                  ? 'bg-blue-700 text-white shadow-sm'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Học sinh
            </button>
            <button
              type="button"
              onClick={() => onSwitchRole('teacher')}
              className={`min-h-[30px] rounded-lg px-2.5 text-[11px] font-bold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 ${
                profile?.role === 'teacher'
                  ? 'bg-emerald-700 text-white shadow-sm'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Giáo viên
            </button>
          </div>
          {profile && (
            <Link
              to="/assignments"
              className="inline-flex min-h-[38px] max-w-[180px] items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-2.5 text-xs font-bold text-slate-800 transition-colors hover:bg-slate-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500"
            >
              <UserCircle2 className="h-4 w-4 shrink-0 text-slate-500" aria-hidden="true" />
              <span className="truncate">{profile.displayName}</span>
            </Link>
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
        <nav
          aria-label="Điều hướng di động"
          className="border-t border-slate-200 bg-white px-4 py-3 shadow-lg lg:hidden"
        >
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
          <div className="mt-3 flex items-center justify-between gap-2 border-t border-slate-100 pt-3">
            <span className="text-xs font-semibold text-slate-500">Chế độ vai trò:</span>
            <div className="flex gap-1.5">
              <button
                type="button"
                onClick={() => {
                  onSwitchRole('student');
                  setMobileOpen(false);
                }}
                className={`rounded-lg px-3 py-1.5 text-xs font-bold ${
                  profile?.role === 'student' ? 'bg-blue-700 text-white' : 'bg-slate-100 text-slate-700'
                }`}
              >
                Học sinh
              </button>
              <button
                type="button"
                onClick={() => {
                  onSwitchRole('teacher');
                  setMobileOpen(false);
                }}
                className={`rounded-lg px-3 py-1.5 text-xs font-bold ${
                  profile?.role === 'teacher' ? 'bg-emerald-700 text-white' : 'bg-slate-100 text-slate-700'
                }`}
              >
                Giáo viên
              </button>
            </div>
          </div>
        </nav>
      )}
    </header>
  );
}
