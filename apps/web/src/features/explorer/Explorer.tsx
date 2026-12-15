import type { DocumentSummaryDTO, FolderDTO, TreeDTO } from '@booky/shared';
import { type DragEvent, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Link, useNavigate } from 'react-router';
import { toast } from 'sonner';
import { cx, IconButton } from '../../components/ui';
import {
  IconChevron,
  IconDoc,
  IconDots,
  IconFolder,
  IconLock,
  IconPlus,
  IconShapes,
} from '../../components/ui/icons';
import { ApiError, api } from '../../lib/api';
import { useInvalidate } from '../../lib/queries';
import { useSpace } from '../../lib/space';

interface Props {
  pid: string;
  tree: TreeDTO;
  /** Dossier à ouvrir et montrer (`n` change à chaque demande, même pour le même dossier). */
  reveal?: { id: string; n: number } | null;
  activeDocId?: string;
  compact?: boolean;
}

type DragItem = { kind: 'doc' | 'folder'; id: string };
const fail = (e: unknown) => toast.error(e instanceof ApiError ? e.message : 'Action impossible');

export function Explorer({ pid, tree, reveal, activeDocId, compact = false }: Props) {
  const space = useSpace();
  const nav = useNavigate();
  const invalidate = useInvalidate();
  // Les dossiers ouverts sont mémorisés par projet : naviguer d'une note à l'autre ne les referme pas.
  const openKey = `booky-explorer-open-${pid}`;
  const [open, setOpen] = useState<Set<string>>(() => {
    try {
      const saved = localStorage.getItem(openKey);
      if (saved) return new Set(JSON.parse(saved) as string[]);
    } catch {
      /* valeur illisible : on repart des dossiers racine */
    }
    return new Set(tree.folders.filter((f) => !f.parentId).map((f) => f.id));
  });
  useEffect(() => {
    localStorage.setItem(openKey, JSON.stringify([...open]));
  }, [open, openKey]);
  const focusFolderId = reveal?.id ?? null;
  const [renaming, setRenaming] = useState<string | null>(null);
  const [menu, setMenu] = useState<string | null>(null);
  const [dropTarget, setDropTarget] = useState<string | null>(null);
  const dragItem = useRef<DragItem | null>(null);
  const ro = space.readOnly;

  const byParent = useMemo(() => {
    const m = new Map<string | null, FolderDTO[]>();
    for (const f of tree.folders) m.set(f.parentId, [...(m.get(f.parentId) ?? []), f]);
    return m;
  }, [tree.folders]);
  const docsIn = useMemo(() => {
    const m = new Map<string | null, DocumentSummaryDTO[]>();
    for (const d of tree.documents) m.set(d.folderId, [...(m.get(d.folderId) ?? []), d]);
    return m;
  }, [tree.documents]);
  const folderById = useMemo(() => new Map(tree.folders.map((f) => [f.id, f])), [tree.folders]);
  const roleOf = (id: string | null): FolderDTO['role'] => {
    let f = id ? folderById.get(id) : undefined;
    while (f?.parentId) f = folderById.get(f.parentId);
    return f?.role ?? 'NONE';
  };

  const openAncestors = useCallback(
    (folderId: string | null) => {
      if (!folderId) return;
      setOpen((prev) => {
        const next = new Set(prev);
        let f = folderById.get(folderId);
        while (f) {
          next.add(f.id);
          f = f.parentId ? folderById.get(f.parentId) : undefined;
        }
        return next.size === prev.size ? prev : next;
      });
    },
    [folderById],
  );

  // Ouvre et montre un dossier demandé depuis le graphe (« Recherches » d'une scène).
  // biome-ignore lint/correctness/useExhaustiveDependencies: `reveal.n` redemande le même dossier
  useEffect(() => {
    if (!reveal) return;
    openAncestors(reveal.id);
    setTimeout(
      () =>
        document
          .getElementById(`folder-${reveal.id}`)
          ?.scrollIntoView({ block: 'center', behavior: 'smooth' }),
      50,
    );
  }, [reveal?.id, reveal?.n, openAncestors]);

  // Le document ouvert reste visible dans l'arbre.
  const activeFolder = tree.documents.find((d) => d.id === activeDocId)?.folderId ?? null;
  useEffect(() => {
    openAncestors(activeFolder);
  }, [activeFolder, openAncestors]);

  const toggle = (id: string) =>
    setOpen((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });

  const createDoc = async (folderId: string, type: 'TEXT' | 'DRAWING') => {
    setMenu(null);
    const chapter = roleOf(folderId) === 'CHAPTERS';
    const title = chapter ? 'Nouveau chapitre' : type === 'DRAWING' ? 'Nouveau schéma' : 'Nouvelle note';
    try {
      const d = await api.post<DocumentSummaryDTO>(`${space.apiBase}/projects/${pid}/documents`, {
        title,
        type,
        folderId,
      });
      await invalidate('tree', pid);
      nav(space.docPath(pid, d.id));
    } catch (e) {
      fail(e);
    }
  };
  const createFolder = async (parentId: string) => {
    setMenu(null);
    try {
      const f = await api.post<FolderDTO>(`${space.apiBase}/projects/${pid}/folders`, {
        name: 'Nouveau dossier',
        parentId,
      });
      setOpen((prev) => new Set(prev).add(parentId));
      await invalidate('tree', pid);
      setRenaming(f.id);
    } catch (e) {
      fail(e);
    }
  };
  const rename = async (kind: 'doc' | 'folder', id: string, name: string, before: string) => {
    setRenaming(null);
    if (!name.trim() || name === before) return;
    try {
      if (kind === 'doc') await api.patch(`${space.apiBase}/documents/${id}`, { title: name.trim() });
      else await api.patch(`${space.apiBase}/folders/${id}`, { name: name.trim() });
      await invalidate('tree', pid);
    } catch (e) {
      fail(e);
    }
  };
  const remove = async (kind: 'doc' | 'folder', id: string, name: string) => {
    setMenu(null);
    const msg =
      kind === 'folder'
        ? `Supprimer le dossier « ${name} » et tout ce qu’il contient ?`
        : `Supprimer « ${name} » et tout son historique ?`;
    if (!confirm(msg)) return;
    try {
      await api.del(kind === 'doc' ? `${space.apiBase}/documents/${id}` : `${space.apiBase}/folders/${id}`);
      await Promise.all([invalidate('tree', pid), invalidate('graph', pid)]);
    } catch (e) {
      fail(e);
    }
  };

  const onDrop = async (e: DragEvent, folderId: string) => {
    e.preventDefault();
    setDropTarget(null);
    const item = dragItem.current;
    dragItem.current = null;
    if (!item || item.id === folderId) return;
    try {
      if (item.kind === 'doc') await api.patch(`${space.apiBase}/documents/${item.id}`, { folderId });
      else await api.patch(`${space.apiBase}/folders/${item.id}`, { parentId: folderId });
      setOpen((prev) => new Set(prev).add(folderId));
      await invalidate('tree', pid);
    } catch (err) {
      fail(err);
    }
  };

  const rowCls = 'group flex h-8 items-center gap-1.5 rounded-md pr-1 text-sm text-ink hover:bg-hover';

  const renderFolder = (f: FolderDTO, depth: number) => {
    const isOpen = open.has(f.id);
    const kids = byParent.get(f.id) ?? [];
    const docs = docsIn.get(f.id) ?? [];
    const chapters = roleOf(f.id) === 'CHAPTERS';
    return (
      <li key={f.id} id={`folder-${f.id}`}>
        <div
          className={cx(
            rowCls,
            dropTarget === f.id && 'bg-accent-soft ring-1 ring-accent',
            focusFolderId === f.id && 'bg-hover',
          )}
          style={{ paddingLeft: 6 + depth * 16 }}
          draggable={!ro && !!f.parentId}
          onDragStart={() => {
            dragItem.current = { kind: 'folder', id: f.id };
          }}
          onDragOver={(e) => {
            if (ro || !dragItem.current) return;
            e.preventDefault();
            setDropTarget(f.id);
          }}
          onDragLeave={() => setDropTarget((t) => (t === f.id ? null : t))}
          onDrop={(e) => onDrop(e, f.id)}
        >
          <button
            type="button"
            onClick={() => toggle(f.id)}
            className="flex min-w-0 flex-1 items-center gap-1.5 text-left"
            aria-expanded={isOpen}
          >
            <IconChevron open={isOpen} size={14} className="shrink-0 text-muted" />
            {!f.parentId ? null : <IconFolder size={15} className="shrink-0 text-muted" />}
            {renaming === f.id ? (
              <RenameInput initial={f.name} onDone={(v) => rename('folder', f.id, v, f.name)} />
            ) : (
              <span className={cx('truncate', !f.parentId && 'font-semibold text-strong')}>{f.name}</span>
            )}
            <span className="ml-1 text-xs text-muted">{docs.length + kids.length || ''}</span>
          </button>
          {!ro && (
            <span className="relative flex opacity-0 group-focus-within:opacity-100 group-hover:opacity-100">
              <IconButton
                label={`Ajouter dans ${f.name}`}
                onClick={() => setMenu(menu === `add-${f.id}` ? null : `add-${f.id}`)}
                className="h-7 w-7"
              >
                <IconPlus size={14} />
              </IconButton>
              {f.parentId && (
                <IconButton
                  label={`Options de ${f.name}`}
                  onClick={() => setMenu(menu === `opt-${f.id}` ? null : `opt-${f.id}`)}
                  className="h-7 w-7"
                >
                  <IconDots size={14} />
                </IconButton>
              )}
              {menu === `add-${f.id}` && (
                <Menu onClose={() => setMenu(null)}>
                  <MenuItem onClick={() => createDoc(f.id, 'TEXT')}>
                    {chapters ? 'Chapitre' : 'Note'}
                  </MenuItem>
                  {!chapters && <MenuItem onClick={() => createDoc(f.id, 'DRAWING')}>Schéma</MenuItem>}
                  <MenuItem onClick={() => createFolder(f.id)}>Sous-dossier</MenuItem>
                </Menu>
              )}
              {menu === `opt-${f.id}` && (
                <Menu onClose={() => setMenu(null)}>
                  <MenuItem
                    onClick={() => {
                      setMenu(null);
                      setRenaming(f.id);
                    }}
                  >
                    Renommer
                  </MenuItem>
                  <MenuItem danger onClick={() => remove('folder', f.id, f.name)}>
                    Supprimer
                  </MenuItem>
                </Menu>
              )}
            </span>
          )}
        </div>
        {isOpen && (
          <ul className="m-0 list-none p-0">
            {kids.map((k) => renderFolder(k, depth + 1))}
            {docs.map((d) => renderDoc(d, depth + 1))}
            {kids.length === 0 && docs.length === 0 && (
              <li className="py-1 text-xs text-muted" style={{ paddingLeft: 28 + depth * 16 }}>
                {ro ? 'Vide' : 'Vide · le bouton + ajoute un élément'}
              </li>
            )}
          </ul>
        )}
      </li>
    );
  };

  const renderDoc = (d: DocumentSummaryDTO, depth: number) => {
    const Icon = d.type === 'DRAWING' ? IconShapes : d.kind === 'CHAPTER' ? IconPen2 : IconDoc;
    return (
      <li key={d.id}>
        <div
          className={cx(rowCls, d.id === activeDocId && 'bg-hover font-medium')}
          style={{ paddingLeft: 26 + depth * 16 }}
          draggable={!ro}
          onDragStart={() => {
            dragItem.current = { kind: 'doc', id: d.id };
          }}
        >
          {renaming === d.id ? (
            <span className="flex min-w-0 flex-1 items-center gap-1.5">
              <Icon size={15} className="shrink-0 text-muted" />
              <RenameInput initial={d.title} onDone={(v) => rename('doc', d.id, v, d.title)} />
            </span>
          ) : (
            <Link
              to={space.docPath(pid, d.id)}
              className="flex min-w-0 flex-1 items-center gap-1.5 text-ink no-underline"
            >
              <Icon size={15} className="shrink-0 text-muted" />
              <span className="truncate">{d.title}</span>
              {d.kind === 'CHAPTER' && !compact && (
                <span
                  className="ml-auto flex shrink-0 items-center gap-1 text-[11px] text-accent-text"
                  title="Manuscrit protégé : écrit à la main"
                >
                  <IconLock size={11} /> protégé
                </span>
              )}
            </Link>
          )}
          {!ro && (
            <span className="relative flex opacity-0 group-focus-within:opacity-100 group-hover:opacity-100">
              <IconButton
                label={`Options de ${d.title}`}
                onClick={() => setMenu(menu === `doc-${d.id}` ? null : `doc-${d.id}`)}
                className="h-7 w-7"
              >
                <IconDots size={14} />
              </IconButton>
              {menu === `doc-${d.id}` && (
                <Menu onClose={() => setMenu(null)}>
                  <MenuItem
                    onClick={() => {
                      setMenu(null);
                      setRenaming(d.id);
                    }}
                  >
                    Renommer
                  </MenuItem>
                  <MenuItem danger onClick={() => remove('doc', d.id, d.title)}>
                    Supprimer
                  </MenuItem>
                </Menu>
              )}
            </span>
          )}
        </div>
      </li>
    );
  };

  return (
    <ul className="m-0 flex list-none flex-col gap-0.5 p-0" aria-label="Dossiers et documents">
      {(byParent.get(null) ?? []).map((f) => renderFolder(f, 0))}
    </ul>
  );
}

const IconPen2 = (p: { size?: number; className?: string }) => (
  <svg
    width={p.size}
    height={p.size}
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth={2}
    className={p.className}
    aria-hidden="true"
  >
    <path d="M4 19.5V5a2 2 0 0 1 2-2h12v16H6a2 2 0 0 0-2 2" />
    <path d="M8 7h6" />
  </svg>
);

function RenameInput({ initial, onDone }: { initial: string; onDone: (v: string) => void }) {
  const [v, setV] = useState(initial);
  return (
    <input
      // biome-ignore lint/a11y/noAutofocus: renommage en place, le focus est attendu
      autoFocus
      aria-label="Nouveau nom"
      value={v}
      onChange={(e) => setV(e.target.value)}
      onFocus={(e) => e.currentTarget.select()}
      onBlur={() => onDone(v)}
      onKeyDown={(e) => {
        if (e.key === 'Enter') onDone(v);
        if (e.key === 'Escape') onDone(initial);
      }}
      className="min-w-0 flex-1 rounded border border-accent bg-bg px-1 text-sm text-ink outline-none"
    />
  );
}

function Menu({ children, onClose }: { children: React.ReactNode; onClose: () => void }) {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const h = (e: MouseEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node)) onClose();
    };
    document.addEventListener('mousedown', h);
    return () => document.removeEventListener('mousedown', h);
  }, [onClose]);
  return (
    <div
      ref={ref}
      role="menu"
      className="absolute top-8 right-0 z-30 flex min-w-[150px] flex-col rounded-lg border border-line bg-bg p-1 shadow-lg"
    >
      {children}
    </div>
  );
}

function MenuItem({
  children,
  onClick,
  danger,
}: {
  children: React.ReactNode;
  onClick: () => void;
  danger?: boolean;
}) {
  return (
    <button
      type="button"
      role="menuitem"
      onClick={onClick}
      className={cx(
        'rounded-md px-2.5 py-1.5 text-left text-sm hover:bg-hover',
        danger ? 'text-red-700 dark:text-red-300' : 'text-ink',
      )}
    >
      {children}
    </button>
  );
}
