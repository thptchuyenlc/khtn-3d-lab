import { useEffect, useState } from 'react';
import QRCode from 'qrcode';
import {
  Check,
  Copy,
  DatabaseBackup,
  Eye,
  EyeOff,
  FolderOpen,
  Minimize2,
  QrCode,
  Settings2,
  ShieldCheck,
  Wifi,
  WifiOff,
  X
} from 'lucide-react';
import type { DesktopServerStatus } from '../types/desktop';

export function DesktopLanModal({
  open,
  status,
  onClose,
  onStatusUpdated
}: {
  open: boolean;
  status: DesktopServerStatus | null;
  onClose: () => void;
  onStatusUpdated: (next: DesktopServerStatus) => void;
}) {
  const [toggling, setToggling] = useState(false);
  const [backingUp, setBackingUp] = useState(false);
  const [backupNotice, setBackupNotice] = useState<string | null>(null);
  const [copiedKey, setCopiedKey] = useState<string | null>(null);
  const [showInvite, setShowInvite] = useState(false);
  const [qrDataUrl, setQrDataUrl] = useState<string>('');

  const primaryLanUrl = status?.lanUrls?.[0] ?? '';

  useEffect(() => {
    if (!open || !status?.lanEnabled || !primaryLanUrl) {
      setQrDataUrl('');
      return;
    }
    let alive = true;
    QRCode.toDataURL(primaryLanUrl, {
      width: 220,
      margin: 1,
      color: { dark: '#0f172a', light: '#ffffff' }
    })
      .then((url) => {
        if (alive) setQrDataUrl(url);
      })
      .catch(() => {
        if (alive) setQrDataUrl('');
      });
    return () => {
      alive = false;
    };
  }, [open, status?.lanEnabled, primaryLanUrl]);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onClose]);

  if (!open || !status || !window.khoahocDesktop) return null;

  const desktop = window.khoahocDesktop;

  const handleCopy = async (key: string, text: string) => {
    await desktop.copyText(text);
    setCopiedKey(key);
    setTimeout(() => setCopiedKey((prev) => (prev === key ? null : prev)), 1800);
  };

  const handleToggleLan = async () => {
    setToggling(true);
    try {
      const next = await desktop.setLanEnabled(!status.lanEnabled);
      onStatusUpdated(next);
    } finally {
      setToggling(false);
    }
  };

  const handleBackup = async () => {
    setBackingUp(true);
    setBackupNotice(null);
    try {
      const res = await desktop.backupNow();
      if (res.ok) {
        setBackupNotice(`Đã sao lưu thành công (${res.sizeKb ?? 0} KB, ${res.copiedUploads ?? 0} ảnh 3D) vào: ${res.targetDir}`);
      } else {
        setBackupNotice(`Sao lưu thất bại: ${res.error ?? 'Lỗi không xác định'}`);
      }
    } finally {
      setBackingUp(false);
    }
  };

  const firewallCmd = `New-NetFirewallRule -DisplayName "KhoaHoc3D THCS LAN (TCP ${status.port})" -Direction Inbound -Protocol TCP -LocalPort ${status.port} -Profile Private -Action Allow`;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-4 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-labelledby="desktop-lan-title"
      onClick={onClose}
    >
      <div
        className="max-h-[90vh] w-full max-w-xl overflow-y-auto rounded-2xl border border-slate-200 bg-white p-6 shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-3">
          <div>
            <p className="text-[11px] font-bold uppercase tracking-wider text-blue-700">
              KhoaHoc3D THCS Desktop v{status.appVersion}
            </p>
            <h2 id="desktop-lan-title" className="mt-0.5 text-lg font-extrabold text-slate-900">
              Máy chủ Nội bộ &amp; Lớp học LAN
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Đóng hộp thoại"
            className="flex h-9 w-9 items-center justify-center rounded-xl border border-slate-200 text-slate-500 hover:bg-slate-100 hover:text-slate-900"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* LAN Toggle Card */}
        <div className="mt-4 flex items-center justify-between gap-4 rounded-xl border border-slate-200 bg-slate-50 p-4">
          <div className="flex items-start gap-3">
            <span
              className={`mt-0.5 flex h-10 w-10 shrink-0 items-center justify-center rounded-xl ${
                status.lanEnabled ? 'bg-emerald-100 text-emerald-700' : 'bg-slate-200 text-slate-600'
              }`}
            >
              {status.lanEnabled ? <Wifi className="h-5 w-5" /> : <WifiOff className="h-5 w-5" />}
            </span>
            <div>
              <p className="text-sm font-bold text-slate-900">Chia sẻ mạng LAN cho lớp học (Wi-Fi)</p>
              <p className="mt-0.5 text-xs text-slate-600">
                {status.lanEnabled
                  ? 'Học sinh cùng mạng Wi-Fi có thể truy cập trực tiếp. Đóng cửa sổ sẽ tự thu nhỏ xuống System Tray.'
                  : 'Đang chạy riêng tư trên máy này (127.0.0.1). Đóng cửa sổ sẽ thoát hoàn toàn ứng dụng.'}
              </p>
            </div>
          </div>

          <button
            type="button"
            role="switch"
            aria-checked={status.lanEnabled}
            disabled={toggling}
            onClick={() => void handleToggleLan()}
            className={`relative inline-flex h-7 w-12 shrink-0 items-center rounded-full transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 disabled:opacity-60 ${
              status.lanEnabled ? 'bg-emerald-600' : 'bg-slate-300'
            }`}
          >
            <span
              className={`inline-block h-5 w-5 transform rounded-full bg-white shadow transition-transform ${
                status.lanEnabled ? 'translate-x-6' : 'translate-x-1'
              }`}
            />
          </button>
        </div>

        {/* QR Code & LAN URLs */}
        {status.lanEnabled && (
          <div className="mt-4 rounded-xl border border-emerald-200 bg-emerald-50/50 p-4">
            <div className="flex flex-col items-center gap-4 sm:flex-row sm:items-start">
              <div className="flex shrink-0 flex-col items-center rounded-xl border border-emerald-200 bg-white p-2.5 shadow-sm">
                {qrDataUrl ? (
                  <img
                    src={qrDataUrl}
                    alt={`Mã QR truy cập ${primaryLanUrl}`}
                    className="h-36 w-36 rounded-lg"
                  />
                ) : (
                  <div className="flex h-36 w-36 items-center justify-center rounded-lg bg-slate-100 text-slate-400">
                    <QrCode className="h-10 w-10" />
                  </div>
                )}
                <span className="mt-1.5 text-[10px] font-bold uppercase tracking-wider text-emerald-700">
                  Quét để vào lớp học
                </span>
              </div>

              <div className="min-w-0 flex-1 space-y-2.5">
                <p className="text-xs font-bold text-emerald-900">
                  Địa chỉ truy cập cho học sinh (cùng Wi-Fi):
                </p>
                {status.lanUrls.length > 0 ? (
                  status.lanUrls.map((url) => (
                    <div
                      key={url}
                      className="flex items-center justify-between gap-2 rounded-lg border border-emerald-200 bg-white px-3 py-2"
                    >
                      <code className="truncate font-mono text-xs font-bold text-slate-900">{url}</code>
                      <button
                        type="button"
                        onClick={() => void handleCopy(url, url)}
                        className="inline-flex shrink-0 items-center gap-1 rounded-md bg-emerald-700 px-2.5 py-1 text-[11px] font-bold text-white hover:bg-emerald-800"
                      >
                        {copiedKey === url ? <Check className="h-3.5 w-3.5" /> : <Copy className="h-3.5 w-3.5" />}
                        <span>{copiedKey === url ? 'Đã chép' : 'Chép'}</span>
                      </button>
                    </div>
                  ))
                ) : (
                  <p className="text-xs text-amber-800">
                    Chưa phát hiện địa chỉ IPv4 Wi-Fi/LAN. Hãy kết nối Wi-Fi rồi mở lại bảng này.
                  </p>
                )}

                <div className="rounded-lg border border-slate-200 bg-white/90 p-2.5 text-[11px] text-slate-600">
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-semibold text-slate-700">Nếu máy khác chưa vào được (Windows Firewall):</span>
                    <button
                      type="button"
                      onClick={() => void handleCopy('fw', firewallCmd)}
                      className="inline-flex items-center gap-1 font-bold text-blue-700 hover:underline"
                    >
                      {copiedKey === 'fw' ? <Check className="h-3 w-3" /> : <Copy className="h-3 w-3" />}
                      <span>{copiedKey === 'fw' ? 'Đã chép lệnh' : 'Chép lệnh mở cổng'}</span>
                    </button>
                  </div>
                  <p className="mt-1 truncate font-mono text-[10px] text-slate-500">{firewallCmd}</p>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* Teacher Invite Code & Storage info */}
        <div className="mt-4 grid gap-3 sm:grid-cols-2">
          <div className="rounded-xl border border-slate-200 p-3">
            <div className="flex items-center justify-between gap-2">
              <span className="inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-slate-500">
                <ShieldCheck className="h-3.5 w-3.5 text-blue-600" />
                Mã mời Giáo viên
              </span>
              <div className="flex items-center gap-1">
                <button
                  type="button"
                  onClick={() => setShowInvite((v) => !v)}
                  aria-label={showInvite ? 'Ẩn mã mời' : 'Hiện mã mời'}
                  className="rounded-md p-1 text-slate-500 hover:bg-slate-100"
                >
                  {showInvite ? <EyeOff className="h-3.5 w-3.5" /> : <Eye className="h-3.5 w-3.5" />}
                </button>
                <button
                  type="button"
                  onClick={() => void handleCopy('invite', status.teacherInviteCode)}
                  aria-label="Sao chép mã mời"
                  className="rounded-md p-1 text-slate-500 hover:bg-slate-100"
                >
                  {copiedKey === 'invite' ? (
                    <Check className="h-3.5 w-3.5 text-emerald-600" />
                  ) : (
                    <Copy className="h-3.5 w-3.5" />
                  )}
                </button>
              </div>
            </div>
            <p className="mt-1.5 font-mono text-sm font-extrabold tracking-wider text-slate-900">
              {showInvite ? status.teacherInviteCode : '••••••••••••••••'}
            </p>
          </div>

          <div className="rounded-xl border border-slate-200 p-3">
            <span className="text-[11px] font-bold uppercase tracking-wider text-slate-500">
              Địa chỉ cục bộ &amp; CSDL SQLite
            </span>
            <p className="mt-1 font-mono text-xs font-bold text-slate-800">{status.localUrl}</p>
            <p className="mt-0.5 truncate text-[11px] text-slate-500" title={status.dataDir}>
              {status.dataDir}
            </p>
          </div>
        </div>

        {backupNotice && (
          <div className="mt-3 rounded-xl border border-blue-200 bg-blue-50 px-3 py-2 text-xs font-medium text-blue-900">
            {backupNotice}
          </div>
        )}

        {/* Quick Actions */}
        <div className="mt-5 flex flex-wrap items-center justify-between gap-2 border-t border-slate-100 pt-4">
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              disabled={backingUp}
              onClick={() => void handleBackup()}
              className="inline-flex items-center gap-1.5 rounded-xl bg-slate-900 px-3 py-2 text-xs font-bold text-white hover:bg-slate-800 disabled:opacity-60"
            >
              <DatabaseBackup className="h-4 w-4" />
              <span>{backingUp ? 'Đang sao lưu…' : 'Sao lưu SQLite'}</span>
            </button>
            <button
              type="button"
              onClick={() => void desktop.openDataFolder()}
              className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-bold text-slate-700 hover:bg-slate-50"
            >
              <FolderOpen className="h-4 w-4" />
              <span>Thư mục dữ liệu</span>
            </button>
            <button
              type="button"
              onClick={() => void desktop.openEnvFile()}
              className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-bold text-slate-700 hover:bg-slate-50"
            >
              <Settings2 className="h-4 w-4" />
              <span>File .env</span>
            </button>
          </div>

          <button
            type="button"
            onClick={() => {
              onClose();
              void desktop.minimizeToTray();
            }}
            className="inline-flex items-center gap-1.5 rounded-xl border border-blue-200 bg-blue-50 px-3 py-2 text-xs font-bold text-blue-800 hover:bg-blue-100"
          >
            <Minimize2 className="h-4 w-4" />
            <span>Thu xuống khay</span>
          </button>
        </div>
      </div>
    </div>
  );
}
