import { useState } from 'react';
import { LogIn, ShieldCheck, UserPlus } from 'lucide-react';
import type { UserProfile, UserRole } from '../types/science';
import { loginAccount, quickDemoLogin, registerAccount } from '../services/authAndStore';
import { Modal } from './Modal';

export function AuthModal({
  open,
  onClose,
  onSuccess
}: {
  open: boolean;
  onClose: () => void;
  onSuccess: (user: UserProfile) => void;
}) {
  const [mode, setMode] = useState<'login' | 'register'>('login');
  const [role, setRole] = useState<UserRole>('student');
  const [identifier, setIdentifier] = useState('');
  const [password, setPassword] = useState('');
  const [displayName, setDisplayName] = useState('');
  const [username, setUsername] = useState('');
  const [email, setEmail] = useState('');
  const [school, setSchool] = useState('THCS KhoaHoc3D');
  const [className, setClassName] = useState('9A');
  const [teacherInviteCode, setTeacherInviteCode] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setBusy(true);
    try {
      const user =
        mode === 'login'
          ? await loginAccount(identifier, password)
          : await registerAccount({
              displayName,
              username,
              email,
              password,
              role,
              school,
              className,
              teacherInviteCode: role === 'teacher' ? teacherInviteCode : undefined
            });
      onSuccess(user);
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Không thể xác thực.');
    } finally {
      setBusy(false);
    }
  };

  const handleQuickDemo = async (demoRole: 'student' | 'teacher') => {
    setError('');
    setBusy(true);
    try {
      const user = await quickDemoLogin(demoRole);
      onSuccess(user);
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Không thể đăng nhập nhanh.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={mode === 'login' ? 'Đăng nhập KhoaHoc3D' : 'Đăng ký tài khoản mới'}
      subtitle="Lưu tiến độ bài tập 3D & kết quả chấm điểm trên máy chủ SQLite"
      maxWidthClass="max-w-md"
    >
      <div className="space-y-4">
        <div className="grid grid-cols-2 gap-1 rounded-xl border border-slate-200 bg-slate-50 p-1">
          <button
            type="button"
            onClick={() => {
              setMode('login');
              setError('');
            }}
            className={`inline-flex min-h-[36px] items-center justify-center gap-1.5 rounded-lg text-xs font-bold ${
              mode === 'login' ? 'bg-slate-900 text-white' : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            <LogIn className="h-3.5 w-3.5" aria-hidden="true" />
            Đăng nhập
          </button>
          <button
            type="button"
            onClick={() => {
              setMode('register');
              setError('');
            }}
            className={`inline-flex min-h-[36px] items-center justify-center gap-1.5 rounded-lg text-xs font-bold ${
              mode === 'register' ? 'bg-slate-900 text-white' : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            <UserPlus className="h-3.5 w-3.5" aria-hidden="true" />
            Đăng ký
          </button>
        </div>

        <form onSubmit={(e) => void handleSubmit(e)} className="space-y-3 text-xs">
          {mode === 'login' ? (
            <>
              <div>
                <label htmlFor="auth-id" className="mb-1 block font-bold text-slate-700">
                  Tên đăng nhập hoặc Email
                </label>
                <input
                  id="auth-id"
                  type="text"
                  required
                  spellCheck={false}
                  autoComplete="username"
                  value={identifier}
                  onChange={(e) => setIdentifier(e.target.value)}
                  placeholder="giaovien hoặc hocsinh"
                  className="h-10 w-full rounded-xl border border-slate-300 bg-white px-3 text-sm font-medium text-slate-900 focus:border-blue-600 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-200"
                />
              </div>
              <div>
                <label htmlFor="auth-pw" className="mb-1 block font-bold text-slate-700">
                  Mật khẩu
                </label>
                <input
                  id="auth-pw"
                  type="password"
                  required
                  autoComplete="current-password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="••••••••"
                  className="h-10 w-full rounded-xl border border-slate-300 bg-white px-3 text-sm font-medium text-slate-900 focus:border-blue-600 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-200"
                />
              </div>
            </>
          ) : (
            <>
              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => setRole('student')}
                  className={`min-h-[38px] rounded-xl border font-bold ${
                    role === 'student' ? 'border-blue-600 bg-blue-50 text-blue-900' : 'border-slate-200 text-slate-600'
                  }`}
                >
                  Học sinh
                </button>
                <button
                  type="button"
                  onClick={() => setRole('teacher')}
                  className={`min-h-[38px] rounded-xl border font-bold ${
                    role === 'teacher' ? 'border-emerald-600 bg-emerald-50 text-emerald-900' : 'border-slate-200 text-slate-600'
                  }`}
                >
                  Giáo viên (cần mã mời)
                </button>
              </div>

              <div className="grid grid-cols-2 gap-2.5">
                <div>
                  <label htmlFor="reg-name" className="mb-1 block font-bold text-slate-700">Họ và tên</label>
                  <input
                    id="reg-name"
                    type="text"
                    required
                    value={displayName}
                    onChange={(e) => setDisplayName(e.target.value)}
                    placeholder="Trần Minh Anh"
                    className="h-10 w-full rounded-xl border border-slate-300 px-3 text-xs font-medium text-slate-900"
                  />
                </div>
                <div>
                  <label htmlFor="reg-user" className="mb-1 block font-bold text-slate-700">Tên đăng nhập</label>
                  <input
                    id="reg-user"
                    type="text"
                    required
                    spellCheck={false}
                    autoComplete="username"
                    value={username}
                    onChange={(e) => setUsername(e.target.value)}
                    placeholder="minhanh9a"
                    className="h-10 w-full rounded-xl border border-slate-300 px-3 font-mono text-xs font-medium text-slate-900"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-2.5">
                <div>
                  <label htmlFor="reg-school" className="mb-1 block font-bold text-slate-700">Trường</label>
                  <input
                    id="reg-school"
                    type="text"
                    value={school}
                    onChange={(e) => setSchool(e.target.value)}
                    className="h-10 w-full rounded-xl border border-slate-300 px-3 text-xs font-medium text-slate-900"
                  />
                </div>
                <div>
                  <label htmlFor="reg-cls" className="mb-1 block font-bold text-slate-700">Lớp / Tổ</label>
                  <input
                    id="reg-cls"
                    type="text"
                    value={className}
                    onChange={(e) => setClassName(e.target.value)}
                    className="h-10 w-full rounded-xl border border-slate-300 px-3 text-xs font-medium text-slate-900"
                  />
                </div>
              </div>

              <div>
                <label htmlFor="reg-email" className="mb-1 block font-bold text-slate-700">Email (tùy chọn)</label>
                <input
                  id="reg-email"
                  type="email"
                  spellCheck={false}
                  autoComplete="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="hocsinh@truong.edu.vn"
                  className="h-10 w-full rounded-xl border border-slate-300 px-3 text-xs font-medium text-slate-900"
                />
              </div>

              <div>
                <label htmlFor="reg-pw" className="mb-1 block font-bold text-slate-700">Mật khẩu (tối thiểu 6 ký tự)</label>
                <input
                  id="reg-pw"
                  type="password"
                  required
                  minLength={6}
                  autoComplete="new-password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="••••••••"
                  className="h-10 w-full rounded-xl border border-slate-300 px-3 text-xs font-medium text-slate-900"
                />
              </div>

              {role === 'teacher' && (
                <div className="rounded-xl border border-emerald-200 bg-emerald-50/70 p-3">
                  <label htmlFor="reg-invite" className="mb-1 flex items-center gap-1.5 font-bold text-emerald-900">
                    <ShieldCheck className="h-4 w-4 text-emerald-700" aria-hidden="true" />
                    <span>Mã mời giáo viên (xác thực phía máy chủ)</span>
                  </label>
                  <input
                    id="reg-invite"
                    type="text"
                    required
                    spellCheck={false}
                    value={teacherInviteCode}
                    onChange={(e) => setTeacherInviteCode(e.target.value)}
                    placeholder="Nhập TEACHER_INVITE_CODE…"
                    className="h-9 w-full rounded-lg border border-emerald-300 bg-white px-3 font-mono text-xs font-bold text-slate-900"
                  />
                </div>
              )}
            </>
          )}

          {error && (
            <p role="alert" className="rounded-xl border border-rose-200 bg-rose-50 px-3 py-2 font-bold text-rose-700">
              {error}
            </p>
          )}

          <button
            type="submit"
            disabled={busy}
            className="min-h-[42px] w-full rounded-xl bg-blue-700 text-xs font-bold text-white hover:bg-blue-800 disabled:opacity-50"
          >
            {busy ? 'Đang xử lý…' : mode === 'login' ? 'Đăng nhập' : 'Tạo tài khoản'}
          </button>
        </form>

        <div className="border-t border-slate-200 pt-3">
          <p className="mb-2 text-center text-[11px] font-semibold text-slate-500">Hoặc dùng thử nhanh tài khoản mẫu:</p>
          <div className="grid grid-cols-2 gap-2">
            <button
              type="button"
              disabled={busy}
              onClick={() => void handleQuickDemo('student')}
              className="min-h-[36px] rounded-xl border border-blue-200 bg-blue-50 text-xs font-bold text-blue-800 hover:bg-blue-100"
            >
              HS mẫu (hocsinh)
            </button>
            <button
              type="button"
              disabled={busy}
              onClick={() => void handleQuickDemo('teacher')}
              className="min-h-[36px] rounded-xl border border-emerald-200 bg-emerald-50 text-xs font-bold text-emerald-800 hover:bg-emerald-100"
            >
              GV mẫu (giaovien)
            </button>
          </div>
        </div>
      </div>
    </Modal>
  );
}
