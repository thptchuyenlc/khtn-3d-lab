import { lazy, Suspense, useState } from 'react';
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { Header } from './components/Header';
import { ErrorBoundary } from './components/ErrorBoundary';
import { getActiveProfile, switchDemoRole } from './services/authAndStore';
import type { UserProfile } from './types/science';

// Code-split every major page for tiny initial JS footprint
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
  const [profile, setProfile] = useState<UserProfile | null>(() => getActiveProfile());

  const handleSwitchRole = (role: 'student' | 'teacher') => {
    const next = switchDemoRole(role);
    setProfile(next);
  };

  return (
    <BrowserRouter>
      <div className="flex h-full w-full flex-col overflow-hidden bg-canvas text-ink">
        <Header profile={profile} onSwitchRole={handleSwitchRole} />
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
                  element={<AssignmentsPage profile={profile} onSwitchRole={handleSwitchRole} />}
                />
                <Route path="/guide" element={<GuidePage />} />
                <Route path="*" element={<Navigate to="/" replace />} />
              </Routes>
            </Suspense>
          </ErrorBoundary>
        </div>
      </div>
    </BrowserRouter>
  );
}
