import { lazy, Suspense } from 'react';
import { Navigate, Outlet, Route, Routes, useLocation } from 'react-router';
import { Spinner } from './components/ui';
import { TourProvider, useAutoStartTour } from './features/onboarding/Tour';
import { useMe } from './lib/queries';
import { appSpace, demoSpace, SpaceProvider } from './lib/space';
import { Accounts } from './routes/Accounts';
import { AppShell } from './routes/AppShell';
import { Landing } from './routes/Landing';
import { Login } from './routes/Login';
import { NotFound } from './routes/NotFound';
import { AppProjectLayout, DemoProjectLayout } from './routes/ProjectLayout';
import { Projects } from './routes/Projects';
import { Dashboard } from './routes/project/Dashboard';
import { GraphPage } from './routes/project/GraphPage';
import { SearchPage } from './routes/project/SearchPage';

const DocumentPage = lazy(() => import('./routes/DocumentPage'));
const Help = lazy(() => import('./routes/Help'));

function Loading() {
  return (
    <div className="flex h-screen items-center justify-center">
      <Spinner />
    </div>
  );
}

function RequireAuth() {
  const me = useMe();
  const loc = useLocation();
  // Première connexion : on part faire la visite guidée dans la démo.
  const touring = useAutoStartTour(me.data);
  if (me.isLoading || touring) return <Loading />;
  if (!me.data) return <Navigate to={`/login?next=${encodeURIComponent(loc.pathname)}`} replace />;
  return (
    <SpaceProvider space={appSpace}>
      <Outlet />
    </SpaceProvider>
  );
}

function DemoSpace() {
  return (
    <SpaceProvider space={demoSpace}>
      <Outlet />
    </SpaceProvider>
  );
}

/** Sections d'un projet, communes à l'app et à la démo. */
const projectRoutes = [
  <Route key="dash" index element={<Dashboard />} />,
  <Route key="graph" path="graphe" element={<GraphPage />} />,
  <Route key="search" path="recherche" element={<SearchPage />} />,
  <Route key="doc" path="d/:docId" element={<DocumentPage />} />,
];

export function App() {
  return (
    <TourProvider>
      <Suspense fallback={<Loading />}>
        <Routes>
          <Route path="/" element={<Landing />} />
          <Route path="/login" element={<Login />} />
          <Route path="/demo" element={<DemoSpace />}>
            <Route element={<DemoProjectLayout />}>{projectRoutes}</Route>
          </Route>
          <Route path="/app" element={<RequireAuth />}>
            <Route element={<AppShell />}>
              <Route index element={<Projects />} />
              <Route path="aide" element={<Help />} />
              <Route path="aide/:slug" element={<Help />} />
              <Route path="comptes" element={<Accounts />} />
            </Route>
            <Route path="p/:pid" element={<AppProjectLayout />}>
              {projectRoutes}
            </Route>
          </Route>
          <Route path="*" element={<NotFound />} />
        </Routes>
      </Suspense>
    </TourProvider>
  );
}
