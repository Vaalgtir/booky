import type { DocumentSummaryDTO, StoryNodeDTO } from '@booky/shared';
import { type ReactNode, useState } from 'react';
import { Link } from 'react-router';
import { Booky } from '../../components/brand/Booky';
import { Spinner } from '../../components/ui';
import { IconGraph, IconLock, IconPen, IconSettings } from '../../components/ui/icons';
import { ProjectSettingsModal } from '../../features/projects/ProjectSettings';
import { useProjectCtx } from '../../lib/project';
import { useGraph, useProject, useTree } from '../../lib/queries';
import { useSpace } from '../../lib/space';

export const fmtWhen = (iso: string) => {
  const d = new Date(iso);
  const diff = (Date.now() - d.getTime()) / 60_000;
  if (diff < 1) return 'à l’instant';
  if (diff < 60) return `il y a ${Math.round(diff)} min`;
  return new Intl.DateTimeFormat('fr-FR', {
    day: 'numeric',
    month: 'short',
    hour: '2-digit',
    minute: '2-digit',
  }).format(d);
};

const nf = (n: number) => n.toLocaleString('fr-FR');
const kindLabel = (d: DocumentSummaryDTO) =>
  d.kind === 'CHAPTER' ? 'Chapitre' : d.type === 'DRAWING' ? 'Schéma' : 'Note';

/** Page d'arrivée d'un projet : où en est le livre, et par où reprendre. */
export function Dashboard() {
  const { pid } = useProjectCtx();
  const space = useSpace();
  const project = useProject(pid);
  const tree = useTree(pid);
  const graph = useGraph(pid);
  const [settings, setSettings] = useState(false);

  if (project.isLoading || tree.isLoading || graph.isLoading) {
    return (
      <div className="p-8">
        <Spinner />
      </div>
    );
  }
  if (!project.data || !tree.data || !graph.data)
    return <p className="p-8 text-muted">Projet introuvable.</p>;

  const docs = tree.data.documents;
  const nodeOfChapter = new Map<string, StoryNodeDTO>();
  for (const n of graph.data.nodes) if (n.chapterDocId) nodeOfChapter.set(n.chapterDocId, n);
  const chapters = docs
    .filter((d) => d.kind === 'CHAPTER')
    .sort((a, b) => {
      const ta = nodeOfChapter.get(a.id)?.time ?? Number.POSITIVE_INFINITY;
      const tb = nodeOfChapter.get(b.id)?.time ?? Number.POSITIVE_INFINITY;
      return ta - tb || a.position - b.position;
    });
  const notes = docs.filter((d) => d.kind !== 'CHAPTER');
  const words = chapters.reduce((s, d) => s + d.wordCount, 0);
  const maxWords = Math.max(1, ...chapters.map((d) => d.wordCount));
  const lastChapter = [...chapters].sort((a, b) => b.updatedAt.localeCompare(a.updatedAt))[0];
  const recent = [...docs].sort((a, b) => b.updatedAt.localeCompare(a.updatedAt)).slice(0, 6);
  const lines = [...graph.data.storylines].sort((a, b) => a.position - b.position);
  const base = space.projectPath(pid);

  return (
    <main className="flex min-h-0 flex-1 flex-col md:overflow-hidden">
      <ProjectSettingsModal project={project.data} open={settings} onClose={() => setSettings(false)} />
      <header className="flex h-[52px] shrink-0 items-center border-b border-line px-6">
        <h1 className="m-0 text-[15px] font-semibold text-strong">Tableau de bord</h1>
      </header>
      <div className="min-h-0 flex-1 overflow-auto">
        <div className="mx-auto flex max-w-[1080px] flex-col gap-6 px-6 py-7">
          <section className="flex flex-wrap items-center gap-5">
            <div className="min-w-0 flex-1">
              <h2 className="m-0 text-2xl font-bold text-strong">{project.data.title}</h2>
              {project.data.description && (
                <p className="m-0 mt-1 text-sm text-muted">{project.data.description}</p>
              )}
            </div>
            <div className="flex flex-wrap gap-2">
              {lastChapter && (
                <Link
                  to={space.docPath(pid, lastChapter.id)}
                  className="inline-flex h-9 items-center gap-2 rounded-lg bg-primary px-3.5 text-sm font-medium text-primary-text no-underline"
                >
                  <IconPen size={15} /> Reprendre « {lastChapter.title} »
                </Link>
              )}
              <Link
                to={`${base}/graphe`}
                data-tour="dash-graph"
                className="inline-flex h-9 items-center gap-2 rounded-lg border border-line px-3.5 text-sm font-medium text-ink no-underline hover:bg-hover"
              >
                <IconGraph size={15} /> Vue graphique
              </Link>
              <button
                type="button"
                onClick={() => setSettings(true)}
                className="inline-flex h-9 items-center gap-2 rounded-lg border border-line bg-bg px-3.5 text-sm font-medium text-ink hover:bg-hover"
              >
                <IconSettings size={15} /> Paramètres
              </button>
            </div>
          </section>

          <section
            aria-label="Chiffres du projet"
            data-tour="stats"
            className="grid gap-3 [grid-template-columns:repeat(auto-fit,minmax(150px,1fr))]"
          >
            <Stat label="Mots écrits" value={nf(words)} hint="dans les chapitres" />
            <Stat label="Chapitres" value={nf(chapters.length)} />
            <Stat label="Personnages" value={nf(lines.length)} />
            <Stat label="Scènes" value={nf(graph.data.nodes.length)} />
            <Stat label="Notes et schémas" value={nf(notes.length)} />
          </section>

          <div className="grid gap-6 lg:grid-cols-[minmax(0,1.5fr)_minmax(0,1fr)]">
            <Card title="Chapitres" aside="dans l’ordre de l’histoire" tour="chapters">
              {chapters.length === 0 ? (
                <Empty>
                  Pas encore de chapitre. Dans la vue graphique, choisissez une scène puis « Écrire le
                  chapitre ».
                </Empty>
              ) : (
                <ol className="m-0 flex list-none flex-col p-0">
                  {chapters.map((d, i) => {
                    const node = nodeOfChapter.get(d.id);
                    return (
                      <li key={d.id}>
                        <Link
                          to={space.docPath(pid, d.id)}
                          className="grid grid-cols-[28px_minmax(0,1fr)_auto] items-center gap-x-3 rounded-lg px-2 py-2 text-ink no-underline hover:bg-hover"
                        >
                          <span className="text-right text-xs text-muted tabular-nums">{i + 1}</span>
                          <span className="min-w-0">
                            <span className="flex items-center gap-1.5 truncate text-sm font-medium text-strong">
                              {d.title}
                              <IconLock size={11} className="shrink-0 text-accent-text" />
                            </span>
                            <span className="block truncate text-xs text-muted">
                              {node
                                ? `${node.timeLabel || `Temps ${node.time}`} · ${node.title}`
                                : 'Hors du graphe'}
                            </span>
                          </span>
                          <span className="flex w-28 flex-col items-end gap-1">
                            <span className="text-xs text-muted tabular-nums">{nf(d.wordCount)} mots</span>
                            <span className="h-1 w-full overflow-hidden rounded-full bg-chip">
                              <span
                                className="block h-full rounded-full bg-accent"
                                style={{ width: `${(d.wordCount / maxWords) * 100}%` }}
                              />
                            </span>
                          </span>
                        </Link>
                      </li>
                    );
                  })}
                </ol>
              )}
            </Card>

            <div className="flex flex-col gap-6">
              <Card title="Personnages" aside={<Link to={`${base}/graphe`}>voir les lignes</Link>}>
                {lines.length === 0 ? (
                  <Empty>Ajoutez une ligne par personnage dans la vue graphique.</Empty>
                ) : (
                  <ul className="m-0 flex list-none flex-col gap-0.5 p-0">
                    {lines.map((l) => {
                      const scenes = graph.data.nodes.filter((n) =>
                        n.lanes.some((x) => x.storylineId === l.id),
                      );
                      return (
                        <li key={l.id} className="flex items-center gap-2.5 rounded-lg px-2 py-1.5">
                          <span
                            className="h-2.5 w-2.5 shrink-0 rounded-full"
                            style={{ background: l.color }}
                          />
                          <span className="min-w-0 flex-1 truncate text-sm font-medium text-strong">
                            {l.name}
                          </span>
                          <span className="text-xs text-muted">
                            {scenes.length} scène{scenes.length > 1 ? 's' : ''}
                          </span>
                        </li>
                      );
                    })}
                  </ul>
                )}
              </Card>

              <Card title="Modifiés récemment">
                <ul className="m-0 flex list-none flex-col p-0">
                  {recent.map((d) => (
                    <li key={d.id}>
                      <Link
                        to={space.docPath(pid, d.id)}
                        className="flex items-baseline gap-2 rounded-lg px-2 py-1.5 text-ink no-underline hover:bg-hover"
                      >
                        <span className="min-w-0 flex-1 truncate text-sm text-strong">{d.title}</span>
                        <span className="shrink-0 text-xs text-muted">
                          {kindLabel(d)} · {fmtWhen(d.updatedAt)}
                        </span>
                      </Link>
                    </li>
                  ))}
                </ul>
              </Card>
            </div>
          </div>
        </div>
      </div>
    </main>
  );
}

function Stat({ label, value, hint }: { label: string; value: string; hint?: string }) {
  return (
    <div className="flex flex-col gap-0.5 rounded-xl border border-line px-4 py-3">
      <span className="text-xs text-muted">{label}</span>
      <span className="text-2xl font-bold text-strong tabular-nums">{value}</span>
      {hint && <span className="text-[11px] text-muted">{hint}</span>}
    </div>
  );
}

function Card({
  title,
  aside,
  tour,
  children,
}: {
  title: string;
  aside?: ReactNode;
  tour?: string;
  children: ReactNode;
}) {
  return (
    <section data-tour={tour} className="flex flex-col gap-2 rounded-xl border border-line p-3">
      <div className="flex items-baseline justify-between px-2 pt-1">
        <h3 className="m-0 text-sm font-semibold text-strong">{title}</h3>
        {aside && <span className="text-xs text-muted">{aside}</span>}
      </div>
      {children}
    </section>
  );
}

function Empty({ children }: { children: ReactNode }) {
  return (
    <div className="flex items-center gap-3 px-2 py-3 text-sm text-muted">
      <Booky mood="dort" size={44} className="shrink-0 text-strong" />
      <p className="m-0">{children}</p>
    </div>
  );
}
