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
import type { UserProfile } from './types/science';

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

  useEffect(() => {
    let alive = true;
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
        />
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
      </div>
    </BrowserRouter>
  );
}
