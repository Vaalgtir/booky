import { lazy, Suspense } from 'react';
import { Navigate, Outlet, Route, Routes, useLocation } from 'react-router';
import { Spinner } from './components/ui';
import { useMe } from './lib/queries';
import { appSpace, demoSpace, SpaceProvider } from './lib/space';
import { AppShell } from './routes/AppShell';
import { DemoProject } from './routes/Demo';
import { Landing } from './routes/Landing';
import { Login } from './routes/Login';
import { NotFound } from './routes/NotFound';
import { ProjectPage } from './routes/ProjectPage';
import { Projects } from './routes/Projects';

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
  if (me.isLoading) return <Loading />;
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

export function App() {
  return (
    <Suspense fallback={<Loading />}>
      <Routes>
        <Route path="/" element={<Landing />} />
        <Route path="/login" element={<Login />} />
        <Route path="/demo" element={<DemoSpace />}>
          <Route element={<AppShell />}>
            <Route index element={<DemoProject />} />
          </Route>
          <Route path="d/:docId" element={<DocumentPage />} />
        </Route>
        <Route path="/app" element={<RequireAuth />}>
          <Route element={<AppShell />}>
            <Route index element={<Projects />} />
            <Route path="aide" element={<Help />} />
            <Route path="aide/:slug" element={<Help />} />
            <Route path="p/:pid" element={<ProjectPage />} />
          </Route>
          <Route path="p/:pid/d/:docId" element={<DocumentPage />} />
        </Route>
        <Route path="*" element={<NotFound />} />
      </Routes>
    </Suspense>
  );
}
