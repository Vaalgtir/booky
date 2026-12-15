import { diffWordsWithSpace } from 'diff';
import { useMemo } from 'react';

/** Comparaison mot à mot : en rouge barré ce qui a disparu, en vert ce qui a été ajouté. */
export function DiffView({ before, after }: { before: string; after: string }) {
  const parts = useMemo(() => diffWordsWithSpace(before, after), [before, after]);
  const added = parts.filter((p) => p.added).reduce((s, p) => s + (p.value.match(/\S+/g)?.length ?? 0), 0);
  const removed = parts
    .filter((p) => p.removed)
    .reduce((s, p) => s + (p.value.match(/\S+/g)?.length ?? 0), 0);
  return (
    <div className="flex flex-col gap-3">
      <span className="self-start rounded-full bg-chip px-2.5 py-1 text-xs text-muted">
        <span className="text-green-700 dark:text-green-300">
          +{added} {added > 1 ? 'mots' : 'mot'}
        </span>{' '}
        ·{' '}
        <span className="text-red-700 dark:text-red-300">
          −{removed} {removed > 1 ? 'mots' : 'mot'}
        </span>{' '}
        par rapport à cette version
      </span>
      <div className="font-manuscript text-base leading-relaxed whitespace-pre-wrap text-ink">
        {parts.map((p, i) =>
          p.added ? (
            <span
              key={i}
              className="rounded-sm bg-green-100 text-green-900 dark:bg-green-900/40 dark:text-green-200"
            >
              {p.value}
            </span>
          ) : p.removed ? (
            <span
              key={i}
              className="rounded-sm bg-red-100 text-red-900 line-through dark:bg-red-900/40 dark:text-red-200"
            >
              {p.value}
            </span>
          ) : (
            <span key={i}>{p.value}</span>
          ),
        )}
      </div>
    </div>
  );
}
