import { useEffect, useState } from 'react';
import QRCode from 'qrcode';
import {
  ArrowDownToLine,
  Check,
  CheckCircle2,
  Copy,
  DatabaseBackup,
  Eye,
  EyeOff,
  FolderOpen,
  Minimize2,
  QrCode,
  RefreshCw,
  RotateCcw,
  Settings2,
  ShieldCheck,
  Sparkles,
  Wifi,
  WifiOff,
  X
} from 'lucide-react';
import type {
  DesktopServerStatus,
  DesktopUpdateCheckResult,
  DesktopUpdateProgress,
  DesktopUpdateState
} from '../types/desktop';

function formatBytes(bytes = 0) {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

export function DesktopLanModal({
  open,
  initialTab = 'lan',
  status,
  onClose,
  onStatusUpdated
}: {
  open: boolean;
  initialTab?: 'lan' | 'updates';
  status: DesktopServerStatus | null;
  onClose: () => void;
  onStatusUpdated: (next: DesktopServerStatus) => void;
}) {
  const [activeTab, setActiveTab] = useState<'lan' | 'updates'>(initialTab);
  const [toggling, setToggling] = useState(false);
  const [backingUp, setBackingUp] = useState(false);
  const [backupNotice, setBackupNotice] = useState<string | null>(null);
  const [copiedKey, setCopiedKey] = useState<string | null>(null);
  const [showInvite, setShowInvite] = useState(false);
  const [qrDataUrl, setQrDataUrl] = useState<string>('');

  // Dual-tier Updater state
  const [updateState, setUpdateState] = useState<DesktopUpdateState | null>(null);
  const [urlDraft, setUrlDraft] = useState('');
  const [savingUrl, setSavingUrl] = useState(false);
  const [checking, setChecking] = useState(false);
  const [checkResult, setCheckResult] = useState<DesktopUpdateCheckResult | null>(null);
  const [downloadingTier, setDownloadingTier] = useState<'delta' | 'shell' | null>(null);
  const [progress, setProgress] = useState<DesktopUpdateProgress | null>(null);
  const [updateError, setUpdateError] = useState<string | null>(null);
  const [deltaAppliedInfo, setDeltaAppliedInfo] = useState<string | null>(null);
  const [shellReady, setShellReady] = useState(false);

  const primaryLanUrl = status?.lanUrls?.[0] ?? '';

  useEffect(() => {
    if (open) setActiveTab(initialTab);
  }, [open, initialTab]);

  useEffect(() => {
    if (!open || !window.khoahocDesktop) return;
    let alive = true;
    window.khoahocDesktop
      .getUpdateState()
      .then((st) => {
        if (alive) {
          setUpdateState(st);
          setUrlDraft(st.updateUrl);
        }
      })
      .catch(() => {
        // ignore
      });

    const offProgress = window.khoahocDesktop.onUpdateProgress((p) => {
      if (alive) setProgress(p);
    });
    return () => {
      alive = false;
      offProgress();
    };
  }, [open]);

  useEffect(() => {
    if (!open || activeTab !== 'lan' || !status?.lanEnabled || !primaryLanUrl) {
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
  }, [open, activeTab, status?.lanEnabled, primaryLanUrl]);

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
        setBackupNotice(
          `Đã sao lưu thành công (${res.sizeKb ?? 0} KB, ${res.copiedUploads ?? 0} ảnh 3D) vào: ${res.targetDir}`
        );
      } else {
        setBackupNotice(`Sao lưu thất bại: ${res.error ?? 'Lỗi không xác định'}`);
      }
    } finally {
      setBackingUp(false);
    }
  };

  const handleSaveUpdateUrl = async (nextUrl?: string) => {
    setSavingUrl(true);
    setUpdateError(null);
    try {
      const st = await desktop.setUpdateUrl(nextUrl ?? urlDraft);
      setUpdateState(st);
      setUrlDraft(st.updateUrl);
    } catch (err) {
      setUpdateError(err instanceof Error ? err.message : String(err));
    } finally {
      setSavingUrl(false);
    }
  };

  const handleCheckUpdates = async () => {
    setChecking(true);
    setUpdateError(null);
    setDeltaAppliedInfo(null);
    setProgress(null);
    try {
      if (updateState && urlDraft.trim() && urlDraft.trim() !== updateState.updateUrl) {
        const saved = await desktop.setUpdateUrl(urlDraft.trim());
        setUpdateState(saved);
      }
      const res = await desktop.checkForUpdates();
      setCheckResult(res);
    } catch (err) {
      setUpdateError(err instanceof Error ? err.message : String(err));
    } finally {
      setChecking(false);
    }
  };

  const handleApplyDelta = async () => {
    setDownloadingTier('delta');
    setUpdateError(null);
    setDeltaAppliedInfo(null);
    try {
      const res = await desktop.applyDeltaUpdate();
      setDeltaAppliedInfo(
        `Đã tải chỉ ${res.changedFiles}/${res.totalFiles} tệp thay đổi (${formatBytes(res.downloadedBytes)}, tiết kiệm ${res.savedPercent}%). Sẵn sàng khởi động lại lên v${res.contentVersion}!`
      );
      const st = await desktop.getUpdateState();
      setUpdateState(st);
    } catch (err) {
      setUpdateError(err instanceof Error ? err.message : String(err));
    } finally {
      setDownloadingTier(null);
    }
  };

  const handleDownloadShell = async () => {
    setDownloadingTier('shell');
    setUpdateError(null);
    try {
      const res = await desktop.downloadShellUpdate();
      if (res.ready) setShellReady(true);
    } catch (err) {
      setUpdateError(err instanceof Error ? err.message : String(err));
    } finally {
      setDownloadingTier(null);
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
        className="max-h-[90vh] w-full max-w-2xl overflow-y-auto rounded-2xl border border-slate-200 bg-white p-6 shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-3">
          <div>
            <p className="text-[11px] font-bold uppercase tracking-wider text-blue-700">
              KhoaHoc3D THCS Desktop · v{status.contentVersion}
              {status.isPatched ? ' (Delta)' : ''}
            </p>
            <h2 id="desktop-lan-title" className="mt-0.5 text-lg font-extrabold text-slate-900">
              Trung tâm Máy chủ Desktop &amp; Cập nhật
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

        {/* Navigation Tabs */}
        <div className="mt-4 flex gap-2 border-b border-slate-200 pb-3" role="tablist">
          <button
            type="button"
            role="tab"
            aria-selected={activeTab === 'lan'}
            onClick={() => setActiveTab('lan')}
            className={`inline-flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-bold transition-colors ${
              activeTab === 'lan'
                ? 'bg-slate-900 text-white shadow-sm'
                : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
            }`}
          >
            <Wifi className="h-3.5 w-3.5" />
            <span>Mạng LAN &amp; Mã QR</span>
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={activeTab === 'updates'}
            onClick={() => setActiveTab('updates')}
            className={`inline-flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-bold transition-colors ${
              activeTab === 'updates'
                ? 'bg-blue-700 text-white shadow-sm'
                : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
            }`}
          >
            <Sparkles className="h-3.5 w-3.5" />
            <span>Cập nhật Delta &amp; .exe</span>
          </button>
        </div>

        {activeTab === 'lan' ? (
          <>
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
                      <img src={qrDataUrl} alt={`Mã QR truy cập ${primaryLanUrl}`} className="h-36 w-36 rounded-lg" />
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
                    <p className="text-xs font-bold text-emerald-900">Địa chỉ truy cập cho học sinh (cùng Wi-Fi):</p>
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
                        <span className="font-semibold text-slate-700">Mở cổng Windows Firewall (nếu máy khác chưa vào được):</span>
                        <button
                          type="button"
                          onClick={() => void handleCopy('fw', firewallCmd)}
                          className="inline-flex shrink-0 items-center gap-1 font-bold text-blue-700 hover:underline"
                        >
                          {copiedKey === 'fw' ? <Check className="h-3 w-3" /> : <Copy className="h-3 w-3" />}
                          <span>{copiedKey === 'fw' ? 'Đã chép' : 'Chép lệnh'}</span>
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
          </>
        ) : (
          /* TAB 2: DUAL-TIER DELTA + .BLOCKMAP UPDATER */
          <div className="mt-4 space-y-4">
            {/* Version Summary Cards */}
            <div className="grid gap-3 sm:grid-cols-2">
              <div className="rounded-xl border border-blue-200 bg-blue-50/50 p-3.5">
                <p className="text-[11px] font-bold uppercase tracking-wider text-blue-700">
                  Tầng 1 · Nội dung 3D &amp; Server (Delta)
                </p>
                <div className="mt-1 flex items-center gap-2">
                  <span className="font-mono text-lg font-extrabold text-slate-900">
                    v{updateState?.contentVersion ?? status.contentVersion}
                  </span>
                  <span
                    className={`rounded-md px-2 py-0.5 text-[10px] font-bold ${
                      updateState?.isPatched ? 'bg-emerald-100 text-emerald-800' : 'bg-slate-200 text-slate-700'
                    }`}
                  >
                    {updateState?.isPatched ? 'Đang dùng bản vá Delta' : 'Bản gốc theo .exe'}
                  </span>
                </div>
                <p className="mt-1 text-[11px] text-slate-600">
                  Chỉ tải đúng các tệp thay đổi (~20–500 KB), xác thực chữ ký Ed25519 + SHA-256.
                </p>
              </div>

              <div className="rounded-xl border border-slate-200 bg-slate-50 p-3.5">
                <p className="text-[11px] font-bold uppercase tracking-wider text-slate-600">
                  Tầng 2 · Vỏ Desktop Electron (.blockmap)
                </p>
                <div className="mt-1 flex items-center gap-2">
                  <span className="font-mono text-lg font-extrabold text-slate-900">
                    v{updateState?.shellVersion ?? status.appVersion}
                  </span>
                  <span className="rounded-md bg-slate-200 px-2 py-0.5 text-[10px] font-bold text-slate-700">
                    {updateState?.isPortable ? 'Portable' : 'Setup NSIS'}
                  </span>
                </div>
                <p className="mt-1 text-[11px] text-slate-600">
                  {updateState?.shellUpdaterSupported
                    ? 'Hỗ trợ tải block khác biệt (.blockmap) khi nâng cấp nhân Electron.'
                    : updateState?.shellUpdaterReason || 'Tự động tải block khác biệt trên bản Setup .exe.'}
                </p>
              </div>
            </div>

            {/* Configurable Update Source URL */}
            <div className="rounded-xl border border-slate-200 p-3.5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <label htmlFor="update-source-url" className="text-xs font-bold text-slate-800">
                  Nguồn máy chủ cập nhật (GitHub hoặc Máy chủ LAN nội bộ):
                </label>
                <div className="flex items-center gap-1.5">
                  {updateState && (
                    <>
                      <button
                        type="button"
                        onClick={() => void handleSaveUpdateUrl(updateState.defaultUpdateUrl)}
                        className="rounded-lg border border-slate-200 bg-slate-50 px-2 py-1 text-[10.5px] font-bold text-slate-700 hover:bg-slate-100"
                      >
                        GitHub (Mặc định)
                      </button>
                      <button
                        type="button"
                        onClick={() => void handleSaveUpdateUrl(updateState.localServerUpdateUrl)}
                        className="rounded-lg border border-emerald-200 bg-emerald-50 px-2 py-1 text-[10.5px] font-bold text-emerald-800 hover:bg-emerald-100"
                      >
                        Máy chủ LAN này
                      </button>
                    </>
                  )}
                </div>
              </div>
              <div className="mt-2 flex gap-2">
                <input
                  id="update-source-url"
                  type="url"
                  value={urlDraft}
                  onChange={(e) => setUrlDraft(e.target.value)}
                  placeholder="https://raw.githubusercontent.com/... hoặc http://10.10.24.59:3800/updates"
                  className="min-w-0 flex-1 rounded-xl border border-slate-300 px-3 py-2 font-mono text-xs text-slate-900 focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-500/20"
                />
                <button
                  type="button"
                  disabled={savingUrl}
                  onClick={() => void handleSaveUpdateUrl()}
                  className="shrink-0 rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs font-bold text-slate-800 hover:bg-slate-50 disabled:opacity-60"
                >
                  {savingUrl ? 'Đang lưu…' : 'Lưu nguồn'}
                </button>
              </div>
            </div>

            {/* Check Button */}
            <div className="flex flex-wrap items-center justify-between gap-2">
              <button
                type="button"
                disabled={checking || downloadingTier !== null}
                onClick={() => void handleCheckUpdates()}
                className="inline-flex items-center gap-2 rounded-xl bg-blue-700 px-4 py-2.5 text-xs font-bold text-white shadow-sm hover:bg-blue-800 disabled:opacity-60"
              >
                <RefreshCw className={`h-4 w-4 ${checking ? 'animate-spin' : ''}`} />
                <span>{checking ? 'Đang kiểm tra cập nhật…' : 'Kiểm tra cập nhật ngay'}</span>
              </button>

              {updateState?.isPatched && (
                <button
                  type="button"
                  onClick={() => void desktop.rollbackDeltaPatch()}
                  className="inline-flex items-center gap-1.5 rounded-xl border border-amber-300 bg-amber-50 px-3 py-2 text-xs font-bold text-amber-900 hover:bg-amber-100"
                >
                  <RotateCcw className="h-3.5 w-3.5" />
                  <span>Khôi phục bản gốc (.exe)</span>
                </button>
              )}
            </div>

            {/* Error Banner */}
            {updateError && (
              <div className="rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-xs font-semibold text-rose-800">
                {updateError}
              </div>
            )}

            {/* Live Progress Bar */}
            {progress && (
              <div className="rounded-xl border border-blue-200 bg-blue-50 p-3.5">
                <div className="flex items-center justify-between text-xs font-bold text-blue-900">
                  <span>
                    {progress.tier === 'delta'
                      ? progress.phase === 'applying'
                        ? 'Đang ráp bản vá nguyên tử & xác thực SHA-256…'
                        : progress.phase === 'ready'
                          ? 'Đã áp dụng bản vá Delta thành công!'
                          : `Đang tải các tệp mới (${progress.doneBlobs ?? 0}/${progress.totalBlobs ?? 0})…`
                      : progress.phase === 'ready'
                        ? 'Đã tải xong bản nâng cấp nhân .exe!'
                        : 'Đang tải block khác biệt (.blockmap)…'}
                  </span>
                  <span className="font-mono tabular-nums">{progress.percent}%</span>
                </div>
                <div className="mt-2 h-2 w-full overflow-hidden rounded-full bg-blue-200">
                  <div
                    className="h-full rounded-full bg-blue-700 transition-all duration-150"
                    style={{ width: `${Math.min(100, Math.max(0, progress.percent))}%` }}
                  />
                </div>
                {progress.totalDownloadBytes > 0 && (
                  <p className="mt-1.5 font-mono text-[11px] text-blue-800 tabular-nums">
                    Đã tải: {formatBytes(progress.downloadedBytes)} / {formatBytes(progress.totalDownloadBytes)}
                  </p>
                )}
              </div>
            )}

            {/* Delta Applied Notice + Restart CTA */}
            {(deltaAppliedInfo || updateState?.deltaReadyToRestart) && (
              <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-emerald-300 bg-emerald-50 p-3.5">
                <div className="flex items-start gap-2.5 text-xs font-semibold text-emerald-900">
                  <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-700" />
                  <span>{deltaAppliedInfo || 'Bản cập nhật Delta mới đã sẵn sàng áp dụng.'}</span>
                </div>
                <button
                  type="button"
                  onClick={() => void desktop.installAndRestart('delta')}
                  className="inline-flex shrink-0 items-center gap-1.5 rounded-xl bg-emerald-700 px-3.5 py-2 text-xs font-bold text-white hover:bg-emerald-800"
                >
                  <RefreshCw className="h-3.5 w-3.5" />
                  <span>Khởi động lại ngay</span>
                </button>
              </div>
            )}

            {/* Check Results Panel */}
            {checkResult && (
              <div className="space-y-3">
                {/* Tier 1 Delta Result */}
                <div className="rounded-xl border border-slate-200 p-4">
                  <p className="text-xs font-extrabold text-slate-900">Kết quả Tầng 1 — Cập nhật Delta theo tệp</p>
                  {checkResult.deltaError ? (
                    <p className="mt-1.5 text-xs text-rose-700">{checkResult.deltaError}</p>
                  ) : checkResult.delta?.upToDate ? (
                    <p className="mt-1.5 inline-flex items-center gap-1.5 text-xs font-semibold text-emerald-700">
                      <CheckCircle2 className="h-4 w-4" />
                      <span>
                        Bạn đang ở phiên bản nội dung mới nhất (v{checkResult.delta.latestContentVersion}).
                      </span>
                    </p>
                  ) : checkResult.delta?.requiresShellUpdate ? (
                    <div className="mt-1.5 space-y-1 text-xs text-amber-900">
                      <p className="font-bold">
                        Bản v{checkResult.delta.latestContentVersion} yêu cầu nâng cấp vỏ Desktop lên tối thiểu v
                        {checkResult.delta.minShellVersion} (Tầng 2 bên dưới).
                      </p>
                      {checkResult.delta.notes && <p className="text-slate-600">{checkResult.delta.notes}</p>}
                    </div>
                  ) : checkResult.delta?.hasUpdate ? (
                    <div className="mt-2 space-y-2.5">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div>
                          <p className="text-sm font-extrabold text-blue-800">
                            Có bản mới v{checkResult.delta.latestContentVersion}
                          </p>
                          {checkResult.delta.notes && (
                            <p className="text-xs text-slate-600">{checkResult.delta.notes}</p>
                          )}
                        </div>
                        <span className="rounded-full bg-emerald-100 px-2.5 py-1 font-mono text-[11px] font-extrabold text-emerald-800 tabular-nums">
                          Tiết kiệm {checkResult.delta.savedPercent}% băng thông
                        </span>
                      </div>

                      <div className="grid grid-cols-3 gap-2 rounded-lg bg-slate-50 p-2.5 text-center text-[11px] tabular-nums">
                        <div>
                          <p className="text-slate-500">Tệp thay đổi</p>
                          <p className="font-mono text-sm font-extrabold text-slate-900">
                            {checkResult.delta.changedFiles}/{checkResult.delta.totalFiles}
                          </p>
                        </div>
                        <div>
                          <p className="text-slate-500">Giữ nguyên cũ</p>
                          <p className="font-mono text-sm font-extrabold text-emerald-700">
                            {checkResult.delta.reusedFiles} tệp
                          </p>
                        </div>
                        <div>
                          <p className="text-slate-500">Cần tải về</p>
                          <p className="font-mono text-sm font-extrabold text-blue-700">
                            {formatBytes(checkResult.delta.downloadBytes)}
                          </p>
                        </div>
                      </div>

                      <div className="flex items-center justify-between gap-2">
                        <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-emerald-700">
                          <ShieldCheck className="h-3.5 w-3.5" />
                          <span>Chữ ký số Ed25519 hợp lệ</span>
                        </span>
                        <button
                          type="button"
                          disabled={downloadingTier !== null}
                          onClick={() => void handleApplyDelta()}
                          className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-700 px-3.5 py-2 text-xs font-bold text-white hover:bg-emerald-800 disabled:opacity-60"
                        >
                          <ArrowDownToLine className="h-3.5 w-3.5" />
                          <span>Tải phần mới ({formatBytes(checkResult.delta.downloadBytes)})</span>
                        </button>
                      </div>
                    </div>
                  ) : null}
                </div>

                {/* Tier 2 Shell (.blockmap) Result */}
                <div className="rounded-xl border border-slate-200 p-4">
                  <p className="text-xs font-extrabold text-slate-900">Kết quả Tầng 2 — Nhân Desktop .exe (.blockmap)</p>
                  {checkResult.shellError ? (
                    <p className="mt-1.5 text-xs text-slate-600">
                      Chưa phát hành bản Setup .exe mới hơn trên GitHub Releases ({checkResult.shellError}).
                    </p>
                  ) : !checkResult.shell?.supported ? (
                    <p className="mt-1.5 text-xs text-slate-600">{checkResult.shell?.reason}</p>
                  ) : !checkResult.shell.hasUpdate ? (
                    <p className="mt-1.5 inline-flex items-center gap-1.5 text-xs font-semibold text-emerald-700">
                      <CheckCircle2 className="h-4 w-4" />
                      <span>Vỏ Desktop .exe đã ở phiên bản mới nhất (v{checkResult.shell.latestVersion}).</span>
                    </p>
                  ) : (
                    <div className="mt-2 flex flex-wrap items-center justify-between gap-2">
                      <div>
                        <p className="text-sm font-extrabold text-blue-800">
                          Có bản vỏ Desktop v{checkResult.shell.latestVersion} (chỉ tải block khác biệt)
                        </p>
                        {checkResult.shell.releaseNotes && (
                          <p className="text-xs text-slate-600">{checkResult.shell.releaseNotes}</p>
                        )}
                      </div>
                      {shellReady ? (
                        <button
                          type="button"
                          onClick={() => void desktop.installAndRestart('shell')}
                          className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-700 px-3.5 py-2 text-xs font-bold text-white hover:bg-emerald-800"
                        >
                          <RefreshCw className="h-3.5 w-3.5" />
                          <span>Cài đặt &amp; khởi động lại</span>
                        </button>
                      ) : (
                        <button
                          type="button"
                          disabled={downloadingTier !== null}
                          onClick={() => void handleDownloadShell()}
                          className="inline-flex items-center gap-1.5 rounded-xl bg-slate-900 px-3.5 py-2 text-xs font-bold text-white hover:bg-slate-800 disabled:opacity-60"
                        >
                          <ArrowDownToLine className="h-3.5 w-3.5" />
                          <span>Tải nâng cấp .blockmap</span>
                        </button>
                      )}
                    </div>
                  )}
                </div>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
