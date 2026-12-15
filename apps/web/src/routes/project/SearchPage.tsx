import { useState } from 'react';
import { Link } from 'react-router';
import { IconSearch } from '../../components/ui/icons';
import { useProjectCtx } from '../../lib/project';
import { useSearch } from '../../lib/queries';
import { useSpace } from '../../lib/space';

/** Recherche plein texte dans les chapitres et les notes du projet. */
export function SearchPage() {
  const { pid } = useProjectCtx();
  const space = useSpace();
  const [q, setQ] = useState('');
  const search = useSearch(pid, q);
  const active = q.trim().length >= 2;

  return (
    <main className="flex min-h-0 flex-1 flex-col md:overflow-hidden">
      <header className="flex h-[52px] shrink-0 items-center border-b border-line px-6">
        <h1 className="m-0 text-[15px] font-semibold text-strong">Recherche</h1>
      </header>
      <div className="min-h-0 flex-1 overflow-auto">
        <div className="mx-auto flex max-w-[760px] flex-col gap-3 px-6 py-7">
          <label className="flex h-11 items-center gap-2 rounded-lg border border-line px-3 text-muted focus-within:border-accent">
            <IconSearch size={16} />
            <input
              // biome-ignore lint/a11y/noAutofocus: la page ne sert qu'à chercher
              autoFocus
              value={q}
              onChange={(e) => setQ(e.target.value)}
              placeholder="Un mot, un nom, une phrase…"
              aria-label="Rechercher dans le projet"
              className="min-w-0 flex-1 bg-transparent text-[15px] text-ink outline-none placeholder:text-muted"
            />
          </label>
          {active ? (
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
            <p className="m-0 text-sm text-muted">
              La recherche parcourt les titres et le texte de tous les chapitres et notes du projet.
            </p>
          )}
        </div>
      </div>
    </main>
  );
}
