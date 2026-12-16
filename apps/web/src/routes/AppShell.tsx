import { useQueryClient } from '@tanstack/react-query';
import { Link, NavLink, Outlet, useNavigate } from 'react-router';
import { toast } from 'sonner';
import { Booky } from '../components/brand/Booky';
import { IconBooks, IconHelp, IconLogout, IconMoon, IconSun, IconUsers } from '../components/ui/icons';
import { useTour } from '../features/onboarding/Tour';
import { api } from '../lib/api';
import { ACCESS_MAILTO } from '../lib/contact';
import { useMe } from '../lib/queries';
import { demoSpace } from '../lib/space';
import { useTheme } from '../lib/theme';

export function DemoBanner() {
  const qc = useQueryClient();
  const nav = useNavigate();
  const me = useMe();
  const tour = useTour();
  const reset = async () => {
    if (!window.confirm('Effacer vos modifications et revenir à la démo d’origine ?')) return;
    const { resetDemo } = await import('../demo/backend');
    resetDemo();
    await qc.resetQueries({ queryKey: [demoSpace.apiBase] });
    nav('/demo');
    toast('La démo est revenue à son état d’origine.');
  };
  if (tour.step !== null && me.data)
    return (
      <div
        data-demo-banner
        className="flex shrink-0 items-center justify-center border-b border-[#F5C8B8] bg-accent-soft px-4 py-2 text-[13px] text-accent-soft-text dark:border-line"
      >
        <span>
          <strong>Visite guidée.</strong> Vous êtes dans un projet d’exemple : rien n’est enregistré. À la fin
          de la visite, vous retrouvez votre compte.
        </span>
      </div>
    );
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
      {tour.step === null && (
        <button
          type="button"
          onClick={() => tour.start()}
          className="rounded-md border border-[#F5C8B8] px-3 py-1.5 font-medium hover:bg-bg/60 dark:border-line"
        >
          Visite guidée
        </button>
      )}
      {ACCESS_MAILTO && (
        <a
          href={ACCESS_MAILTO}
          className="rounded-md bg-primary px-3 py-1.5 font-medium text-primary-text no-underline"
        >
          Demander un accès
        </a>
      )}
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

/** Barre latérale hors projet : la liste des projets est la page elle-même. */
function Sidebar() {
  const me = useMe();
  const qc = useQueryClient();
  const nav = useNavigate();

  const logout = async () => {
    await api.post('/api/auth/logout');
    qc.clear();
    nav('/');
  };
  const item = ({ isActive }: { isActive: boolean }) =>
    `flex items-center gap-2 rounded-md px-2 py-2 text-sm no-underline hover:bg-hover ${isActive ? 'bg-hover font-medium text-strong' : 'text-ink'}`;

  return (
    <aside className="flex w-full shrink-0 flex-col gap-1 border-b border-line bg-side px-2.5 py-3.5 md:h-screen md:w-56 md:border-r md:border-b-0">
      <Link
        to="/app"
        className="flex items-center gap-2 px-2 pt-1 pb-3 text-base font-bold text-strong no-underline"
      >
        <Booky mood="mini" size={28} />
        Booky
      </Link>
      <NavLink to="/app" end className={item}>
        <IconBooks /> Mes projets
      </NavLink>
      <NavLink to="/app/aide" className={item}>
        <IconHelp /> Aide et tutoriels
      </NavLink>
      {me.data?.isSuperAdmin && (
        <NavLink to="/app/comptes" className={item}>
          <IconUsers /> Comptes
        </NavLink>
      )}
      <div className="flex-1" />
      <ThemeToggle />
      <button
        type="button"
        onClick={logout}
        className="flex items-center gap-2 rounded-md px-2 py-2 text-left text-sm text-muted hover:bg-hover hover:text-ink"
      >
        <IconLogout /> Se déconnecter
        <span className="ml-auto truncate text-xs">{me.data?.name || me.data?.email}</span>
      </button>
    </aside>
  );
}

/** Pages hors projet (liste des projets, aide). */
export function AppShell() {
  return (
    <div className="flex min-h-screen flex-col md:h-screen md:flex-row md:overflow-hidden">
      <Sidebar />
      <div className="flex min-w-0 flex-1 flex-col md:overflow-hidden">
        <Outlet />
      </div>
    </div>
  );
}
