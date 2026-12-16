import { useQuery } from '@tanstack/react-query';
import { type KeyboardEvent, type ReactNode, Suspense, useMemo, useRef, useState } from 'react';
import { Link, NavLink, Outlet, useMatch, useParams } from 'react-router';
import { Booky } from '../components/brand/Booky';
import { cx, Spinner } from '../components/ui';
import { IconBack, IconGraph, IconHelp, IconHome, IconLogout, IconSearch } from '../components/ui/icons';
import { Explorer } from '../features/explorer/Explorer';
import { useTour } from '../features/onboarding/Tour';
import { api } from '../lib/api';
import { type ProjectContext, ProjectCtx } from '../lib/project';
import { useMe, useProject, useTree } from '../lib/queries';
import { useSpace } from '../lib/space';
import { DemoBanner, ThemeToggle } from './AppShell';

export const SIDE_MIN = 220;
export const SIDE_MAX = 480;
const SIDE_DEFAULT = 272;
const SIDE_KEY = 'booky-side-w';

/** Projet de l'app : l'id vient de l'URL. */
export function AppProjectLayout() {
  const { pid } = useParams();
  return <ProjectLayout key={pid} pid={pid!} />;
}

/** Projet de la démo : un seul projet, dont l'id vient du backend de démo. */
export function DemoProjectLayout() {
  const demo = useQuery({
    queryKey: ['demo-project'],
    queryFn: () => api.get<{ id: string }>('/api/demo/project'),
  });
  if (demo.isLoading)
    return (
      <div className="flex h-screen items-center justify-center">
        <Spinner />
      </div>
    );
  if (!demo.data) return <p className="p-8 text-muted">La démo n’est pas disponible pour le moment.</p>;
  return <ProjectLayout pid={demo.data.id} />;
}

/**
 * Un projet : barre latérale (sections du projet et explorateur de fichiers) à gauche, la
 * section choisie à droite. La barre reste montée d'une page à l'autre, donc l'explorateur
 * garde ses dossiers ouverts ; sa largeur se règle à la souris ou au clavier.
 */
function ProjectLayout({ pid }: { pid: string }) {
  const space = useSpace();
  const [reveal, setReveal] = useState<{ id: string; n: number } | null>(null);
  const [immersive, setImmersive] = useState(false);
  const ctx = useMemo<ProjectContext>(
    () => ({
      pid,
      revealFolder: (id) => setReveal((r) => ({ id, n: (r?.n ?? 0) + 1 })),
      setImmersive,
    }),
    [pid],
  );

  return (
    <ProjectCtx.Provider value={ctx}>
      <div className="flex min-h-screen flex-col md:h-screen md:flex-row md:overflow-hidden">
        {!immersive && <ProjectSidebar pid={pid} reveal={reveal} />}
        <div className="flex min-w-0 flex-1 flex-col md:overflow-hidden">
          {space.demo && !immersive && <DemoBanner />}
          <Suspense
            fallback={
              <div className="p-8">
                <Spinner />
              </div>
            }
          >
            <Outlet />
          </Suspense>
        </div>
      </div>
    </ProjectCtx.Provider>
  );
}

function ProjectSidebar({ pid, reveal }: { pid: string; reveal: { id: string; n: number } | null }) {
  const space = useSpace();
  const tour = useTour();
  const me = useMe(space.demo && tour.step !== null);
  const project = useProject(pid);
  const tree = useTree(pid);
  const base = space.projectPath(pid);
  const docMatch = useMatch(space.docPath(pid, ':docId'));
  const [width, setWidth] = useState(() => {
    const saved = Number(localStorage.getItem(SIDE_KEY));
    return saved >= SIDE_MIN && saved <= SIDE_MAX ? saved : SIDE_DEFAULT;
  });
  const commit = (w: number) => {
    const v = Math.max(SIDE_MIN, Math.min(SIDE_MAX, w));
    setWidth(v);
    localStorage.setItem(SIDE_KEY, String(v));
  };

  return (
    <aside
      aria-label="Navigation du projet"
      className="relative flex w-full shrink-0 flex-col border-b border-line bg-side md:h-screen md:w-[var(--side-w)] md:border-r md:border-b-0"
      style={{ '--side-w': `${width}px` } as React.CSSProperties}
    >
      <div className="flex flex-col gap-0.5 px-2.5 pt-3.5">
        <Link
          to={space.demo ? '/' : '/app'}
          className="flex items-center gap-2 px-2 pt-1 pb-2 text-base font-bold text-strong no-underline"
        >
          <Booky mood="mini" size={26} />
          Booky
        </Link>
        {!space.demo && (
          <Link
            to="/app"
            className="flex items-center gap-1.5 rounded-md px-2 py-1.5 text-[13px] text-muted no-underline hover:bg-hover hover:text-ink"
          >
            <IconBack size={13} /> Tous les projets
          </Link>
        )}
        <div className="px-2 pt-2 pb-2">
          <div className="truncate text-[15px] font-semibold text-strong" title={project.data?.title}>
            {project.data?.title ?? ' '}
          </div>
          {project.data?.description && (
            <div className="line-clamp-2 text-xs text-muted">{project.data.description}</div>
          )}
        </div>
        <nav aria-label="Sections du projet" data-tour="sections" className="flex flex-col gap-0.5">
          <SectionLink to={base} end icon={<IconHome size={15} />}>
            Tableau de bord
          </SectionLink>
          <SectionLink to={`${base}/graphe`} icon={<IconGraph size={15} />}>
            Vue graphique
          </SectionLink>
          <SectionLink to={`${base}/recherche`} icon={<IconSearch size={15} />}>
            Recherche
          </SectionLink>
        </nav>
      </div>

      <div className="mt-3 flex items-center px-4 pb-1 text-xs font-semibold text-muted">Fichiers</div>
      <div data-tour="explorer" className="min-h-0 flex-1 overflow-auto px-2 pb-2 max-md:max-h-[40vh]">
        {tree.data ? (
          <Explorer
            pid={pid}
            tree={tree.data}
            reveal={reveal}
            activeDocId={docMatch?.params.docId}
            compact={width < 300}
          />
        ) : (
          <div className="p-2">
            <Spinner />
          </div>
        )}
      </div>

      <div className="flex flex-col gap-0.5 border-t border-line px-2.5 py-2">
        {!space.demo && (
          <NavLink
            to="/app/aide"
            className="flex items-center gap-2 rounded-md px-2 py-2 text-sm text-ink no-underline hover:bg-hover"
          >
            <IconHelp /> Aide et tutoriels
          </NavLink>
        )}
        <ThemeToggle />
        {space.demo &&
          (tour.step !== null && me.data ? (
            <button
              type="button"
              onClick={() => tour.finish()}
              className="flex items-center gap-2 rounded-md px-2 py-2 text-left text-sm text-ink hover:bg-hover"
            >
              <IconLogout /> Retour à mon compte
            </button>
          ) : (
            <Link
              to="/"
              className="flex items-center gap-2 rounded-md px-2 py-2 text-sm text-ink no-underline hover:bg-hover"
            >
              <IconLogout /> Quitter la démo
            </Link>
          ))}
      </div>

      <SideResize width={width} onWidth={setWidth} onCommit={commit} />
    </aside>
  );
}

function SectionLink({
  to,
  end,
  icon,
  children,
}: {
  to: string;
  end?: boolean;
  icon: ReactNode;
  children: ReactNode;
}) {
  return (
    <NavLink
      to={to}
      end={end}
      className={({ isActive }) =>
        cx(
          'flex items-center gap-2 rounded-md px-2 py-1.5 text-sm no-underline hover:bg-hover',
          isActive ? 'bg-hover font-medium text-strong' : 'text-ink',
        )
      }
    >
      <span className="text-muted">{icon}</span>
      {children}
    </NavLink>
  );
}

/** Poignée du bord droit de la barre latérale (double-clic : largeur par défaut). */
function SideResize({
  width,
  onWidth,
  onCommit,
}: {
  width: number;
  onWidth: (w: number) => void;
  onCommit: (w: number) => void;
}) {
  const drag = useRef<{ x: number; w: number } | null>(null);
  const [dragging, setDragging] = useState(false);
  const onKey = (e: KeyboardEvent) => {
    if (e.key === 'ArrowLeft') onCommit(width - 20);
    if (e.key === 'ArrowRight') onCommit(width + 20);
  };
  return (
    <button
      type="button"
      aria-label={`Redimensionner la barre latérale (${width} px)`}
      title="Glisser pour élargir · double-clic : largeur par défaut"
      className="group absolute top-0 -right-1.5 bottom-0 z-20 hidden w-3 cursor-col-resize touch-none justify-center md:flex"
      onPointerDown={(e) => {
        e.currentTarget.setPointerCapture(e.pointerId);
        drag.current = { x: e.clientX, w: width };
        setDragging(true);
      }}
      onPointerMove={(e) => {
        if (!drag.current) return;
        onWidth(Math.max(SIDE_MIN, Math.min(SIDE_MAX, drag.current.w + e.clientX - drag.current.x)));
      }}
      onPointerUp={() => {
        drag.current = null;
        setDragging(false);
        onCommit(width);
      }}
      onDoubleClick={() => onCommit(SIDE_DEFAULT)}
      onKeyDown={onKey}
    >
      <span
        className={cx(
          'h-full w-0.5 transition-colors',
          dragging ? 'bg-accent' : 'bg-transparent group-hover:bg-accent/50 group-focus-visible:bg-accent',
        )}
      />
    </button>
  );
}
