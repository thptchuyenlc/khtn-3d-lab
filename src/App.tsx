import { lazy, Suspense, useEffect, useState } from 'react';
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { Header } from './components/Header';
import { AuthModal } from './components/AuthModal';
import { ErrorBoundary } from './components/ErrorBoundary';
import {
  fetchCurrentUser,
  logoutAccount,
  quickDemoLogin,
  type BackendMode
} from './services/authAndStore';
import type { DesktopAvailableUpdate, DesktopServerStatus } from './types/desktop';
import type { UserProfile } from './types/science';

const DesktopLanModal = lazy(() =>
  import('./components/DesktopLanModal').then((m) => ({ default: m.DesktopLanModal }))
);

const HomePage = lazy(() => import('./pages/HomePage'));
const LabPage = lazy(() => import('./pages/LabPage'));
const VideosPage = lazy(() => import('./pages/VideosPage'));
const QuizPage = lazy(() => import('./pages/QuizPage'));
const IslandPage = lazy(() => import('./pages/IslandPage'));
const AssignmentsPage = lazy(() => import('./pages/AssignmentsPage'));
const GuidePage = lazy(() => import('./pages/GuidePage'));

function PageFallback() {
  return (
    <div className="flex h-full w-full items-center justify-center bg-canvas text-xs font-bold text-slate-500">
      Đang tải phân hệ…
    </div>
  );
}

export default function App() {
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [backendMode, setBackendMode] = useState<BackendMode>('local-demo');
  const [authReady, setAuthReady] = useState(false);
  const [authOpen, setAuthOpen] = useState(false);
  const [desktopStatus, setDesktopStatus] = useState<DesktopServerStatus | null>(null);
  const [desktopLanOpen, setDesktopLanOpen] = useState(false);
  const [desktopTab, setDesktopTab] = useState<'lan' | 'updates'>('lan');
  const [availableUpdate, setAvailableUpdate] = useState<DesktopAvailableUpdate | null>(null);

  useEffect(() => {
    let alive = true;
    const desktop = window.khoahocDesktop;
    let unsubscribe: (() => void) | undefined;
    let unsubOpenUpdates: (() => void) | undefined;
    let unsubUpdateAvailable: (() => void) | undefined;
    if (desktop?.isDesktop) {
      desktop
        .getServerStatus()
        .then((st) => {
          if (alive) setDesktopStatus(st);
        })
        .catch(() => {
          // ignore
        });
      unsubscribe = desktop.onStatusChanged((st) => {
        if (alive) setDesktopStatus(st);
      });
      unsubOpenUpdates = desktop.onOpenUpdatesPanel(() => {
        if (alive) {
          setDesktopTab('updates');
          setDesktopLanOpen(true);
        }
      });
      unsubUpdateAvailable = desktop.onUpdateAvailable?.((info) => {
        if (alive) setAvailableUpdate(info);
      });
    }
    fetchCurrentUser()
      .then(({ user, mode }) => {
        if (alive) {
          setProfile(user);
          setBackendMode(mode);
          setAuthReady(true);
        }
      })
      .catch(() => {
        if (alive) setAuthReady(true);
      });
    return () => {
      alive = false;
      unsubscribe?.();
      unsubOpenUpdates?.();
      unsubUpdateAvailable?.();
    };
  }, []);

  const handleLogout = async () => {
    await logoutAccount();
    setProfile(null);
  };

  const handleQuickRole = async (role: 'student' | 'teacher') => {
    const user = await quickDemoLogin(role);
    setProfile(user);
  };

  return (
    <BrowserRouter>
      <div className="flex h-full w-full flex-col overflow-hidden bg-canvas text-ink">
        <Header
          profile={profile}
          onOpenAuth={() => setAuthOpen(true)}
          onLogout={() => void handleLogout()}
          desktopStatus={desktopStatus}
          hasUpdateNotice={Boolean(availableUpdate)}
          onOpenDesktopLan={() => {
            setDesktopTab(availableUpdate ? 'updates' : 'lan');
            setDesktopLanOpen(true);
          }}
        />
        {availableUpdate && (
          <div className="flex shrink-0 flex-wrap items-center justify-between gap-2 border-b border-blue-200 bg-blue-50 px-4 py-1.5 text-xs text-blue-950">
            <span className="font-semibold">
              Đã có bản cập nhật <strong>v{availableUpdate.latestContentVersion}</strong>
              {!availableUpdate.requiresShellUpdate && availableUpdate.downloadBytes > 0
                ? ` (chỉ tải ${(availableUpdate.downloadBytes / 1024).toFixed(1)} KB, tiết kiệm ${availableUpdate.savedPercent}%)`
                : ' (cập nhật bộ cài .exe)'}
              {availableUpdate.notes ? ` — ${availableUpdate.notes}` : ''}
            </span>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => {
                  setDesktopTab('updates');
                  setDesktopLanOpen(true);
                }}
                className="rounded-lg bg-blue-700 px-2.5 py-1 text-[11px] font-bold text-white hover:bg-blue-800"
              >
                Cập nhật ngay
              </button>
              <button
                type="button"
                onClick={() => setAvailableUpdate(null)}
                aria-label="Ẩn thông báo cập nhật"
                className="rounded-lg px-2 py-1 text-[11px] font-bold text-blue-700 hover:bg-blue-100"
              >
                Để sau
              </button>
            </div>
          </div>
        )}
        <div className="min-h-0 flex-1 overflow-hidden">
          <ErrorBoundary scopeLabel="ứng dụng">
            <Suspense fallback={<PageFallback />}>
              <Routes>
                <Route path="/" element={<HomePage />} />
                <Route path="/lab/:experimentId" element={<LabPage />} />
                <Route path="/lab" element={<Navigate to="/lab/khtn6-ly-lo-xo" replace />} />
                <Route path="/videos" element={<VideosPage />} />
                <Route path="/quiz" element={<QuizPage />} />
                <Route path="/island" element={<IslandPage />} />
                <Route
                  path="/assignments"
                  element={
                    <AssignmentsPage
                      profile={profile}
                      authReady={authReady}
                      backendMode={backendMode}
                      onOpenAuth={() => setAuthOpen(true)}
                      onSwitchDemoRole={(r) => void handleQuickRole(r)}
                    />
                  }
                />
                <Route path="/guide" element={<GuidePage />} />
                <Route path="*" element={<Navigate to="/" replace />} />
              </Routes>
            </Suspense>
          </ErrorBoundary>
        </div>

        <AuthModal
          open={authOpen}
          onClose={() => setAuthOpen(false)}
          onSuccess={(user) => setProfile(user)}
        />
        {desktopLanOpen && (
          <Suspense fallback={null}>
            <DesktopLanModal
              open={desktopLanOpen}
              initialTab={desktopTab}
              status={desktopStatus}
              onClose={() => setDesktopLanOpen(false)}
              onStatusUpdated={(next) => setDesktopStatus(next)}
            />
          </Suspense>
        )}
      </div>
    </BrowserRouter>
  );
}
