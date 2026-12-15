import type { DocumentDTO, DocumentSummaryDTO, TreeDTO } from '@booky/shared';
import { type KeyboardEvent, useEffect, useMemo, useRef, useState } from 'react';
import { Link } from 'react-router';
import { cx, IconButton, Spinner } from '../../components/ui';
import { IconClose, IconSearch } from '../../components/ui/icons';
import { useDocument } from '../../lib/queries';
import { useSpace } from '../../lib/space';
import { TextEditor } from './TextEditor';
import { useSaver } from './useSaver';

export const PANEL_MIN = 320;
export const PANEL_MAX = 720;

interface Props {
  pid: string;
  tree: TreeDTO;
  /** Dossier de recherches de la scène du chapitre : ses notes sont proposées en premier. */
  linkedFolderId: string | null;
  sceneTitle: string | null;
  width: number;
  onWidth: (w: number) => void;
  onWidthCommit: (w: number) => void;
  onClose: () => void;
  dark?: boolean;
}

/**
 * Panneau de notes glissant (⌘J) : lire et modifier ses notes sans quitter le chapitre.
 * Le collage y est autorisé. Sa largeur se règle entre 320 et 720 px.
 */
export function NotesPanel({
  pid,
  tree,
  linkedFolderId,
  sceneTitle,
  width,
  onWidth,
  onWidthCommit,
  onClose,
}: Props) {
  const space = useSpace();
  const storeKey = `booky-notes-tabs-${pid}`;
  const notes = useMemo(
    () => tree.documents.filter((d) => d.kind === 'NOTE' && d.type === 'TEXT'),
    [tree.documents],
  );
  const linked = useMemo(() => {
    if (!linkedFolderId) return [] as DocumentSummaryDTO[];
    const inside = new Set([linkedFolderId]);
    let grew = true;
    while (grew) {
      grew = false;
      for (const f of tree.folders) {
        if (f.parentId && inside.has(f.parentId) && !inside.has(f.id)) {
          inside.add(f.id);
          grew = true;
        }
      }
    }
    return notes.filter((n) => n.folderId && inside.has(n.folderId));
  }, [linkedFolderId, notes, tree.folders]);

  const [tabs, setTabs] = useState<string[]>(() => {
    try {
      const saved = JSON.parse(localStorage.getItem(storeKey) ?? '[]') as string[];
      const valid = saved.filter((id) => notes.some((n) => n.id === id));
      return valid.length ? valid : linked.slice(0, 3).map((n) => n.id);
    } catch {
      return [];
    }
  });
  const [current, setCurrent] = useState<string | null>(tabs[0] ?? null);
  const [q, setQ] = useState('');

  useEffect(() => {
    localStorage.setItem(storeKey, JSON.stringify(tabs));
  }, [tabs, storeKey]);

  const open = (id: string) => {
    setTabs((t) => (t.includes(id) ? t : [...t, id].slice(-6)));
    setCurrent(id);
    setQ('');
  };
  const closeTab = (id: string) => {
    setTabs((t) => t.filter((x) => x !== id));
    if (current === id) setCurrent(tabs.find((x) => x !== id) ?? null);
  };

  const results = q.trim()
    ? notes.filter((n) => n.title.toLowerCase().includes(q.trim().toLowerCase())).slice(0, 8)
    : [...linked, ...notes.filter((n) => !linked.includes(n))]
        .filter((n) => !tabs.includes(n.id))
        .slice(0, 6);

  return (
    <section
      aria-label="Panneau de notes"
      className="absolute top-0 right-0 bottom-0 z-20 flex flex-col border-l border-line bg-page shadow-[-18px_0_40px_-24px_rgba(0,0,0,.35)]"
      style={{ width }}
    >
      <ResizeHandle
        label="le panneau de notes"
        width={width}
        onWidth={onWidth}
        onWidthCommit={onWidthCommit}
      />

      <div className="flex items-center justify-between px-4 pt-3 pb-2">
        <strong className="text-[15px] text-strong">Notes</strong>
        <IconButton label="Fermer le panneau (⌘J)" onClick={onClose}>
          <IconClose size={15} />
        </IconButton>
      </div>
      {tabs.length > 0 && (
        <div className="flex flex-wrap gap-1.5 px-3.5 pb-2.5" role="tablist">
          {tabs.map((id) => {
            const n = notes.find((x) => x.id === id);
            if (!n) return null;
            return (
              <span
                key={id}
                className={cx(
                  'flex items-center rounded-md border text-[13px]',
                  id === current
                    ? 'border-primary bg-primary text-primary-text'
                    : 'border-line bg-bg text-ink',
                )}
              >
                <button
                  type="button"
                  role="tab"
                  aria-selected={id === current}
                  onClick={() => setCurrent(id)}
                  className="max-w-[160px] truncate py-1 pr-1 pl-2.5"
                >
                  {n.title}
                </button>
                <button
                  type="button"
                  aria-label={`Fermer l’onglet ${n.title}`}
                  onClick={() => closeTab(id)}
                  className="px-1.5 py-1 opacity-60 hover:opacity-100"
                >
                  ×
                </button>
              </span>
            );
          })}
        </div>
      )}
      <div className="relative px-3.5 pb-3">
        <label className="flex h-9 items-center gap-2 rounded-lg border border-line bg-bg px-2.5 text-muted focus-within:border-accent">
          <IconSearch size={14} />
          <input
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder="Ouvrir une note…"
            aria-label="Ouvrir une note"
            className="min-w-0 flex-1 bg-transparent text-[13px] text-ink outline-none"
          />
        </label>
        {(q || !current) && results.length > 0 && (
          <div className="absolute right-3.5 left-3.5 z-10 mt-1 flex flex-col rounded-lg border border-line bg-bg p-1 shadow-lg">
            {!q && linked.length > 0 && (
              <span className="px-2 py-1 text-[11px] font-semibold text-muted">Liées à « {sceneTitle} »</span>
            )}
            {results.map((n) => (
              <button
                key={n.id}
                type="button"
                onClick={() => open(n.id)}
                className="truncate rounded-md px-2 py-1.5 text-left text-sm text-ink hover:bg-hover"
              >
                {n.title}
              </button>
            ))}
          </div>
        )}
      </div>
      <div className="mx-3.5 mb-3.5 flex min-h-0 flex-1 flex-col overflow-hidden rounded-xl border border-line bg-bg">
        {current ? (
          <PanelNote key={current} docId={current} pid={pid} />
        ) : (
          <p className="m-0 p-5 text-sm text-muted">
            Ouvrez une note pour la lire ou la modifier ici, sans quitter votre chapitre.
          </p>
        )}
      </div>
      <div className="flex justify-between px-4 pb-3 text-xs text-muted">
        <span>{sceneTitle ? `Scène : ${sceneTitle}` : 'Notes du projet'}</span>
        <span>{space.readOnly ? 'Lecture seule' : 'Collage autorisé'}</span>
      </div>
    </section>
  );
}

function PanelNote({ docId, pid }: { docId: string; pid: string }) {
  const doc = useDocument(docId);
  const [key, setKey] = useState(0);
  if (doc.isLoading || !doc.data) {
    return (
      <div className="p-5">
        <Spinner />
      </div>
    );
  }
  return (
    <PanelNoteEditor
      key={key}
      doc={doc.data}
      pid={pid}
      onReload={() => {
        void doc.refetch().then(() => setKey((k) => k + 1));
      }}
    />
  );
}

function PanelNoteEditor({ doc, pid, onReload }: { doc: DocumentDTO; pid: string; onReload: () => void }) {
  const space = useSpace();
  const saver = useSaver({ docId: doc.id, initialRev: doc.rev, chapter: false, onReload });
  return (
    <div className="flex min-h-0 flex-1 flex-col">
      <div className="flex items-center justify-between gap-2 px-5 pt-4 text-xs text-muted">
        <Link to={space.docPath(pid, doc.id)} className="truncate text-muted no-underline hover:text-ink">
          {doc.title} ↗
        </Link>
        <span>{saver.state === 'saved' ? 'Enregistrée' : saver.state === 'readonly' ? '' : 'Modifiée…'}</span>
      </div>
      <div className="min-h-0 flex-1 overflow-auto px-5 py-2">
        <TextEditor
          content={doc.content}
          chapter={false}
          readOnly={space.readOnly}
          variant="note"
          onChange={(c) => saver.change(c)}
        />
      </div>
    </div>
  );
}

/** Poignée sur le bord gauche d'un panneau latéral droit (souris ou flèches du clavier). */
export function ResizeHandle({
  label,
  width,
  onWidth,
  onWidthCommit,
}: {
  label: string;
  width: number;
  onWidth: (w: number) => void;
  onWidthCommit: (w: number) => void;
}) {
  const drag = useRef<{ x: number; w: number } | null>(null);
  const [dragging, setDragging] = useState(false);
  const onKey = (e: KeyboardEvent) => {
    if (e.key === 'ArrowLeft') onWidthCommit(Math.min(PANEL_MAX, width + 20));
    if (e.key === 'ArrowRight') onWidthCommit(Math.max(PANEL_MIN, width - 20));
  };
  return (
    <button
      type="button"
      aria-label={`Redimensionner ${label} (${width} px)`}
      className="absolute top-0 bottom-0 -left-1.5 z-10 flex w-3 cursor-col-resize touch-none items-center justify-center bg-transparent"
      onPointerDown={(e) => {
        e.currentTarget.setPointerCapture(e.pointerId);
        drag.current = { x: e.clientX, w: width };
        setDragging(true);
      }}
      onPointerMove={(e) => {
        if (!drag.current) return;
        onWidth(Math.max(PANEL_MIN, Math.min(PANEL_MAX, drag.current.w - (e.clientX - drag.current.x))));
      }}
      onPointerUp={() => {
        drag.current = null;
        setDragging(false);
        onWidthCommit(width);
      }}
      onKeyDown={onKey}
    >
      <span className={cx('h-11 w-1 rounded-full', dragging ? 'bg-accent' : 'bg-line')} />
    </button>
  );
}
