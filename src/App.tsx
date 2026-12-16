import { Navigate, Outlet, Route, Routes, useLocation } from 'react-router-dom';
import { AuthPage } from './auth/AuthPage';
import { useAuth } from './auth/AuthContext';
import { AppShell } from './components/AppShell';
import { AppSkeleton } from './components/Skeleton';
import { DashboardPage } from './pages/DashboardPage';
import { ExercisesPage } from './pages/ExercisesPage';
import { HistoryPage } from './pages/HistoryPage';
import { LandingPage } from './pages/LandingPage';
import { PlansPage } from './pages/PlansPage';
import { SessionPage } from './pages/SessionPage';
import { SettingsPage } from './pages/SettingsPage';

export function App() {
  const { isAuthenticated, isInitializing } = useAuth();
  const location = useLocation();

  if (isInitializing) return <AppSkeleton />;

  return (
    <Routes>
      <Route
        path="/login"
        element={isAuthenticated
          ? <Navigate to="/" replace />
          : <AuthPage />}
      />

      {!isAuthenticated ? (
        <>
          <Route path="/" element={<LandingPage />} />
          <Route
            path="*"
            element={<Navigate to="/login" replace state={{ from: `${location.pathname}${location.search}` }} />}
          />
        </>
      ) : (
        <Route element={<AppShell />}>
          <Route index element={<DashboardPage />} />
          <Route path="plans" element={<PlansPage />} />
          <Route path="session" element={<SessionPage />} />
          <Route path="exercises" element={<ExercisesPage />} />
          <Route path="history" element={<HistoryPage />} />
          <Route path="configuracoes" element={<SettingsPage />} />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Route>
      )}
    </Routes>
  );
}
