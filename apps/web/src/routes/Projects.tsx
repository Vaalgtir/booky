import type { ProjectDTO } from '@booky/shared';
import { useQueryClient } from '@tanstack/react-query';
import { useState } from 'react';
import { Link, useNavigate } from 'react-router';
import { toast } from 'sonner';
import { Booky } from '../components/brand/Booky';
import { Button, IconButton, Spinner } from '../components/ui';
import { IconPlus, IconSettings } from '../components/ui/icons';
import { createExampleProject, NewProjectButton } from '../features/projects/NewProject';
import { ProjectSettingsModal } from '../features/projects/ProjectSettings';
import { useMe, useProjects } from '../lib/queries';

const fmtDate = (iso: string) =>
  new Intl.DateTimeFormat('fr-FR', {
    day: 'numeric',
    month: 'short',
    hour: '2-digit',
    minute: '2-digit',
  }).format(new Date(iso));

export function Projects() {
  const me = useMe();
  const projects = useProjects();
  const qc = useQueryClient();
  const nav = useNavigate();
  const [busy, setBusy] = useState(false);
  const [editing, setEditing] = useState<ProjectDTO | null>(null);

  const example = async () => {
    setBusy(true);
    try {
      const p = await createExampleProject();
      await qc.invalidateQueries({ queryKey: ['projects'] });
      nav(`/app/p/${p.id}`);
    } catch {
      toast.error('Impossible de créer le projet d’exemple');
    } finally {
      setBusy(false);
    }
  };

  return (
    <main className="flex-1 overflow-auto bg-page">
      <div className="mx-auto flex max-w-5xl flex-col gap-8 px-6 py-10 md:px-10">
        <header className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <p className="m-0 text-sm text-muted">Bonjour {me.data?.name || ''}</p>
            <h1 className="m-0 font-serif text-3xl font-semibold text-strong">Vos projets</h1>
          </div>
          <NewProjectButton className="inline-flex h-9 items-center gap-2 rounded-lg bg-primary px-3.5 text-sm font-medium text-primary-text">
            <IconPlus /> Nouveau projet
          </NewProjectButton>
        </header>
        {projects.isLoading && <Spinner />}
        {projects.data?.length === 0 && (
          <section className="flex flex-col items-center gap-4 rounded-2xl border border-dashed border-line bg-bg px-6 py-14 text-center">
            <Booky mood="dort" size={120} className="text-strong" />
            <h2 className="m-0 text-lg font-semibold text-strong">Aucun projet pour l’instant</h2>
            <p className="m-0 max-w-md text-sm text-muted">
              Créez votre livre, ou partez d’un projet d’exemple déjà rempli pour découvrir Booky.
            </p>
            <div className="flex flex-wrap justify-center gap-2">
              <NewProjectButton className="inline-flex h-9 items-center gap-2 rounded-lg bg-primary px-3.5 text-sm font-medium text-primary-text">
                <IconPlus /> Nouveau projet
              </NewProjectButton>
              <Button onClick={example} disabled={busy}>
                {busy ? 'Création…' : 'Créer le projet d’exemple'}
              </Button>
            </div>
          </section>
        )}
        <div className="grid gap-4 [grid-template-columns:repeat(auto-fill,minmax(260px,1fr))]">
          {projects.data?.map((p) => (
            <Link
              key={p.id}
              to={`/app/p/${p.id}`}
              className="group relative flex flex-col gap-2 rounded-xl border border-line bg-bg p-5 text-ink no-underline transition-shadow hover:shadow-md"
            >
              <IconButton
                label={`Paramètres de « ${p.title} »`}
                className="absolute top-3 right-3 opacity-0 group-hover:opacity-100 focus-visible:opacity-100 [@media(hover:none)]:opacity-100"
                onClick={(e) => {
                  e.preventDefault();
                  e.stopPropagation();
                  setEditing(p);
                }}
              >
                <IconSettings size={16} />
              </IconButton>
              <strong className="pr-8 font-serif text-lg font-semibold text-strong">{p.title}</strong>
              {p.description && <span className="line-clamp-2 text-sm text-muted">{p.description}</span>}
              <span className="mt-auto pt-2 text-xs text-muted">
                {p.counts?.chapters ?? 0} chapitre{(p.counts?.chapters ?? 0) > 1 ? 's' : ''} ·{' '}
                {(p.counts?.words ?? 0).toLocaleString('fr-FR')} mots · {fmtDate(p.updatedAt)}
              </span>
            </Link>
          ))}
        </div>
      </div>
      {editing && <ProjectSettingsModal project={editing} open onClose={() => setEditing(null)} />}
    </main>
  );
}
