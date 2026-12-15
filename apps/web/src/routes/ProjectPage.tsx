import { useEffect, useRef, useState } from 'react';
import { Link, useParams } from 'react-router';
import { Spinner } from '../components/ui';
import { IconSearch } from '../components/ui/icons';
import { Explorer } from '../features/explorer/Explorer';
import { StoryGraph } from '../features/story-graph/StoryGraph';
import { useGraph, useProject, useSearch, useTree } from '../lib/queries';
import { useSpace } from '../lib/space';

const fmt = (iso: string) => {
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

export function ProjectPage() {
  const { pid } = useParams();
  return <ProjectView pid={pid!} />;
}

export function ProjectView({ pid }: { pid: string }) {
  const space = useSpace();
  const project = useProject(pid);
  const tree = useTree(pid);
  const graph = useGraph(pid);
  const [q, setQ] = useState('');
  const search = useSearch(pid, q);
  const [focusFolder, setFocusFolder] = useState<string | null>(null);
  const [graphH, setGraphH] = useState(() => Number(localStorage.getItem('booky-graph-h')) || 430);
  const resizing = useRef<{ y: number; h: number } | null>(null);

  useEffect(() => {
    localStorage.setItem('booky-graph-h', String(graphH));
  }, [graphH]);

  if (project.isLoading || tree.isLoading || graph.isLoading) {
    return (
      <div className="p-8">
        <Spinner />
      </div>
    );
  }
  if (!project.data || !tree.data || !graph.data)
    return <p className="p-8 text-muted">Projet introuvable.</p>;

  const recent = [...tree.data.documents].sort((a, b) => b.updatedAt.localeCompare(a.updatedAt)).slice(0, 6);

  return (
    <main className="flex min-h-0 flex-1 flex-col md:overflow-hidden">
      <header className="flex h-[52px] shrink-0 items-center gap-2 border-b border-line px-6">
        {!space.readOnly && (
          <Link to="/app" className="text-sm text-muted no-underline hover:text-ink">
            Projets /
          </Link>
        )}
        <h1 className="m-0 truncate text-[15px] font-semibold text-strong">{project.data.title}</h1>
        {project.data.description && (
          <span className="hidden truncate text-sm text-muted lg:inline">· {project.data.description}</span>
        )}
      </header>

      <StoryGraph pid={pid} graph={graph.data} height={graphH} onOpenFolder={setFocusFolder} />
      <div
        role="separator"
        aria-orientation="horizontal"
        aria-label="Redimensionner la vue graphique"
        aria-valuenow={graphH}
        aria-valuemin={200}
        tabIndex={0}
        className="hidden h-1.5 shrink-0 cursor-row-resize bg-transparent hover:bg-accent/30 md:block"
        onPointerDown={(e) => {
          e.currentTarget.setPointerCapture(e.pointerId);
          resizing.current = { y: e.clientY, h: graphH };
        }}
        onPointerMove={(e) => {
          if (!resizing.current) return;
          setGraphH(
            Math.max(
              200,
              Math.min(window.innerHeight - 220, resizing.current.h + e.clientY - resizing.current.y),
            ),
          );
        }}
        onPointerUp={() => {
          resizing.current = null;
        }}
        onKeyDown={(e) => {
          if (e.key === 'ArrowUp') setGraphH((h) => Math.max(200, h - 30));
          if (e.key === 'ArrowDown') setGraphH((h) => h + 30);
        }}
      />

      <section className="flex min-h-0 flex-1 flex-col md:flex-row">
        <div className="flex w-full shrink-0 flex-col gap-2 overflow-auto border-line p-4 md:w-[380px] md:border-r">
          <strong className="px-1.5 text-sm text-strong">Explorateur</strong>
          <Explorer pid={pid} tree={tree.data} focusFolderId={focusFolder} />
        </div>
        <div className="flex min-w-0 flex-1 flex-col gap-3 overflow-auto p-4 md:px-6">
          <label className="flex h-10 items-center gap-2 rounded-lg border border-line px-3 text-muted focus-within:border-accent">
            <IconSearch size={15} />
            <input
              value={q}
              onChange={(e) => setQ(e.target.value)}
              placeholder="Rechercher dans le projet…"
              aria-label="Rechercher dans le projet"
              className="min-w-0 flex-1 bg-transparent text-sm text-ink outline-none placeholder:text-muted"
            />
          </label>
          {q.trim().length >= 2 ? (
            <div className="flex flex-col gap-1">
              <strong className="text-[13px] text-muted">
                {search.data
                  ? `${search.data.length} résultat${search.data.length > 1 ? 's' : ''}`
                  : 'Recherche…'}
              </strong>
              {search.data?.map((h) => (
                <Link
                  key={h.id}
                  to={space.docPath(pid, h.id)}
                  className="flex flex-col gap-0.5 rounded-lg px-3 py-2 text-ink no-underline hover:bg-hover"
                >
                  <span className="text-sm font-medium text-strong">{h.title}</span>
                  <span className="line-clamp-2 text-[13px] text-muted">{h.excerpt}</span>
                </Link>
              ))}
            </div>
          ) : (
            <>
              <strong className="text-[13px] text-muted">Modifiés récemment</strong>
              <div className="grid gap-3 [grid-template-columns:repeat(auto-fill,minmax(200px,1fr))]">
                {recent.map((d) => (
                  <Link
                    key={d.id}
                    to={space.docPath(pid, d.id)}
                    className="flex flex-col gap-1 rounded-xl border border-line p-3.5 text-ink no-underline hover:bg-hover"
                  >
                    <strong className="truncate text-sm text-strong">{d.title}</strong>
                    <span className="text-xs text-muted">
                      {d.kind === 'CHAPTER' ? 'Chapitre' : d.type === 'DRAWING' ? 'Schéma' : 'Note'}
                      {d.type === 'TEXT' ? ` · ${d.wordCount.toLocaleString('fr-FR')} mots` : ''} ·{' '}
                      {fmt(d.updatedAt)}
                    </span>
                  </Link>
                ))}
              </div>
            </>
          )}
        </div>
      </section>
    </main>
  );
}
