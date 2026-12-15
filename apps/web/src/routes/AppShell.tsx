import { useQueryClient } from '@tanstack/react-query';
import { Link, NavLink, Outlet, useNavigate, useParams } from 'react-router';
import { toast } from 'sonner';
import { Booky } from '../components/brand/Booky';
import { IconHelp, IconLogout, IconMoon, IconPlus, IconSun } from '../components/ui/icons';
import { Tour } from '../features/onboarding/Tour';
import { NewProjectButton } from '../features/projects/NewProject';
import { api } from '../lib/api';
import { ACCESS_MAILTO } from '../lib/contact';
import { useMe, useProjects } from '../lib/queries';
import { demoSpace, useSpace } from '../lib/space';
import { useTheme } from '../lib/theme';

export function DemoBanner() {
  const qc = useQueryClient();
  const nav = useNavigate();
  const reset = async () => {
    if (!window.confirm('Effacer vos modifications et revenir à la démo d’origine ?')) return;
    const { resetDemo } = await import('../demo/backend');
    resetDemo();
    await qc.resetQueries({ queryKey: [demoSpace.apiBase] });
    nav('/demo');
    toast('La démo est revenue à son état d’origine.');
  };
  return (
    <div
      data-demo-banner
      className="flex shrink-0 flex-wrap items-center justify-center gap-x-3 gap-y-2 border-b border-[#F5C8B8] bg-accent-soft px-4 py-2 text-[13px] text-accent-soft-text dark:border-line"
    >
      <span>
        <strong>Démo.</strong> Modifiez tout librement : rien n’est envoyé au serveur, vos changements restent
        dans cet onglet et disparaissent à sa fermeture.
      </span>
      <button
        type="button"
        onClick={reset}
        className="rounded-md border border-[#F5C8B8] px-3 py-1.5 font-medium hover:bg-bg/60 dark:border-line"
      >
        Réinitialiser
      </button>
      <a
        href={ACCESS_MAILTO}
        className="rounded-md bg-primary px-3 py-1.5 font-medium text-primary-text no-underline"
      >
        Demander un accès
      </a>
    </div>
  );
}

export function ThemeToggle({ compact = false }: { compact?: boolean }) {
  const { resolved, setPref } = useTheme();
  const dark = resolved === 'dark';
  return (
    <button
      type="button"
      onClick={() => setPref(dark ? 'light' : 'dark')}
      className="flex items-center gap-2 rounded-md px-2 py-2 text-left text-sm text-ink hover:bg-hover"
      aria-label={dark ? 'Passer au thème clair' : 'Passer au thème sombre'}
    >
      {dark ? <IconSun /> : <IconMoon />}
      {!compact && (dark ? 'Thème clair' : 'Thème sombre')}
    </button>
  );
}

function Sidebar() {
  const space = useSpace();
  // La démo ne demande rien au serveur hormis son projet.
  const me = useMe(!space.demo);
  const projects = useProjects(!space.demo);
  const qc = useQueryClient();
  const nav = useNavigate();
  const { pid } = useParams();

  const logout = async () => {
    await api.post('/api/auth/logout');
    qc.clear();
    nav('/');
  };

  return (
    <aside className="flex w-full shrink-0 flex-col gap-1 border-b border-line bg-side px-2.5 py-3.5 md:h-screen md:w-60 md:border-r md:border-b-0">
      <Link
        to={space.demo ? '/' : '/app'}
        className="flex items-center gap-2 px-2 pt-1 pb-3 text-base font-bold text-strong no-underline"
      >
        <Booky mood="mini" size={28} />
        Booky
      </Link>
      {space.demo ? (
        <>
          <span className="px-2 pt-2 pb-1 text-xs font-semibold text-muted">Démo</span>
          <NavLink
            to="/demo"
            end
            className="rounded-md bg-hover px-2 py-2 text-sm font-medium text-ink no-underline"
          >
            Le Phare d’Ys
          </NavLink>
        </>
      ) : (
        <>
          <span className="px-2 pt-2 pb-1 text-xs font-semibold text-muted">Projets</span>
          <nav aria-label="Projets" className="flex max-h-[50vh] flex-col gap-0.5 overflow-auto">
            {projects.data?.map((p) => (
              <NavLink
                key={p.id}
                to={`/app/p/${p.id}`}
                className={`truncate rounded-md px-2 py-2 text-sm text-ink no-underline hover:bg-hover ${p.id === pid ? 'bg-hover font-medium' : ''}`}
              >
                {p.title}
              </NavLink>
            ))}
          </nav>
          <NewProjectButton className="flex items-center gap-2 rounded-md px-2 py-2 text-left text-sm text-muted hover:bg-hover hover:text-ink">
            <IconPlus /> Nouveau projet
          </NewProjectButton>
        </>
      )}
      <div className="flex-1" />
      <ThemeToggle />
      {space.demo ? (
        <Link
          to="/"
          className="flex items-center gap-2 rounded-md px-2 py-2 text-sm text-ink no-underline hover:bg-hover"
        >
          <IconLogout /> Quitter la démo
        </Link>
      ) : (
        <>
          <NavLink
            to="/app/aide"
            className="flex items-center gap-2 rounded-md px-2 py-2 text-sm text-ink no-underline hover:bg-hover"
          >
            <IconHelp /> Aide et tutoriels
          </NavLink>
          <button
            type="button"
            onClick={logout}
            className="flex items-center gap-2 rounded-md px-2 py-2 text-left text-sm text-muted hover:bg-hover hover:text-ink"
          >
            <IconLogout /> Se déconnecter
            <span className="ml-auto truncate text-xs">{me.data?.name || me.data?.email}</span>
          </button>
        </>
      )}
    </aside>
  );
}

export function AppShell() {
  const space = useSpace();
  return (
    <div className="flex min-h-screen flex-col md:h-screen md:flex-row md:overflow-hidden">
      <Sidebar />
      <div className="flex min-w-0 flex-1 flex-col md:overflow-hidden">
        {space.demo && <DemoBanner />}
        <Outlet />
      </div>
      {!space.demo && <Tour />}
    </div>
  );
}
