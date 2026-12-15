import type { CommentDTO } from '@booky/shared';
import { useEffect, useMemo, useRef, useState } from 'react';
import { Button, cx, IconButton } from '../../components/ui';
import { IconCheck, IconClose, IconComment, IconDots } from '../../components/ui/icons';
import { ResizeHandle } from './NotesPanel';

export interface CommentDraft {
  from: number;
  to: number;
  quote: string;
}

interface Props {
  comments: CommentDTO[];
  /** Position et texte actuels de chaque passage commenté (absent : passage supprimé du texte). */
  anchors: Map<string, { from: number; to: number; text: string }>;
  draft: CommentDraft | null;
  active: string | null;
  width: number;
  onWidth: (w: number) => void;
  onWidthCommit: (w: number) => void;
  onActive: (id: string | null) => void;
  onReveal: (id: string) => void;
  onCreate: (body: string) => Promise<void>;
  onCancelDraft: () => void;
  onEdit: (id: string, body: string) => Promise<void>;
  onResolve: (id: string, resolved: boolean) => Promise<void>;
  onDelete: (id: string) => Promise<void>;
  onClose: () => void;
}

const when = (iso: string) =>
  new Intl.DateTimeFormat('fr-FR', {
    day: 'numeric',
    month: 'short',
    hour: '2-digit',
    minute: '2-digit',
  }).format(new Date(iso));

/**
 * Commentaires du document, dans l'ordre du texte. Survoler ou choisir un commentaire
 * surligne son passage ; cliquer sur un passage commenté ouvre son commentaire.
 */
export function CommentsPanel(p: Props) {
  const [showResolved, setShowResolved] = useState(false);
  const list = useMemo(() => {
    const sorted = [...p.comments].sort((a, b) => {
      const pa = p.anchors.get(a.id)?.from ?? Number.MAX_SAFE_INTEGER;
      const pb = p.anchors.get(b.id)?.from ?? Number.MAX_SAFE_INTEGER;
      return pa - pb || a.createdAt.localeCompare(b.createdAt);
    });
    return sorted.filter((c) => showResolved || !c.resolved);
  }, [p.comments, p.anchors, showResolved]);
  const resolvedCount = p.comments.filter((c) => c.resolved).length;

  useEffect(() => {
    if (p.active) document.getElementById(`comment-${p.active}`)?.scrollIntoView({ block: 'nearest' });
  }, [p.active]);

  return (
    <section
      aria-label="Commentaires"
      className="absolute top-0 right-0 bottom-0 z-20 flex flex-col border-l border-line bg-page shadow-[-18px_0_40px_-24px_rgba(0,0,0,.35)]"
      style={{ width: p.width }}
    >
      <ResizeHandle
        label="le panneau de commentaires"
        width={p.width}
        onWidth={p.onWidth}
        onWidthCommit={p.onWidthCommit}
      />
      <div className="flex items-center justify-between px-4 pt-3 pb-2">
        <strong className="text-[15px] text-strong">Commentaires</strong>
        <IconButton label="Fermer les commentaires" onClick={p.onClose}>
          <IconClose size={15} />
        </IconButton>
      </div>

      <div className="flex min-h-0 flex-1 flex-col gap-2 overflow-auto px-3.5 pb-4">
        {p.draft && <DraftCard draft={p.draft} onCreate={p.onCreate} onCancel={p.onCancelDraft} />}

        {list.map((c) => (
          <CommentCard
            key={c.id}
            comment={c}
            anchor={p.anchors.get(c.id)}
            active={p.active === c.id}
            onHover={(on) => p.onActive(on ? c.id : null)}
            onReveal={() => p.onReveal(c.id)}
            onEdit={(body) => p.onEdit(c.id, body)}
            onResolve={() => p.onResolve(c.id, !c.resolved)}
            onDelete={() => p.onDelete(c.id)}
          />
        ))}

        {list.length === 0 && !p.draft && (
          <div className="flex flex-col items-center gap-2 px-4 py-10 text-center text-sm text-muted">
            <IconComment size={22} />
            <p className="m-0">
              Sélectionnez un passage puis choisissez <strong className="text-ink">Commenter</strong> dans le
              menu qui apparaît.
            </p>
          </div>
        )}

        {resolvedCount > 0 && (
          <button
            type="button"
            onClick={() => setShowResolved((v) => !v)}
            className="mt-1 self-start rounded-md px-2 py-1 text-xs text-muted hover:bg-hover hover:text-ink"
          >
            {showResolved
              ? 'Masquer les commentaires résolus'
              : `Voir ${resolvedCount} commentaire${resolvedCount > 1 ? 's' : ''} résolu${resolvedCount > 1 ? 's' : ''}`}
          </button>
        )}
      </div>
    </section>
  );
}

function DraftCard({
  draft,
  onCreate,
  onCancel,
}: {
  draft: CommentDraft;
  onCreate: (body: string) => Promise<void>;
  onCancel: () => void;
}) {
  const [body, setBody] = useState('');
  const [busy, setBusy] = useState(false);
  const submit = async () => {
    if (!body.trim() || busy) return;
    setBusy(true);
    try {
      await onCreate(body.trim());
    } finally {
      setBusy(false);
    }
  };
  return (
    <div className="flex flex-col gap-2 rounded-xl border border-accent bg-bg p-3">
      <Quote text={draft.quote} />
      <textarea
        // biome-ignore lint/a11y/noAutofocus: on vient de demander à commenter
        autoFocus
        aria-label="Nouveau commentaire"
        value={body}
        onChange={(e) => setBody(e.target.value)}
        onKeyDown={(e) => {
          if (e.key === 'Enter' && (e.metaKey || e.ctrlKey)) void submit();
          if (e.key === 'Escape') onCancel();
        }}
        rows={3}
        placeholder="Votre commentaire…"
        className="w-full resize-y rounded-md border border-line bg-bg px-2.5 py-2 text-sm text-ink outline-none focus:border-accent"
      />
      <div className="flex items-center justify-end gap-2">
        <span className="mr-auto text-[11px] text-muted">⌘↵ pour publier</span>
        <Button size="sm" onClick={onCancel}>
          Annuler
        </Button>
        <Button size="sm" variant="primary" onClick={submit} disabled={!body.trim() || busy}>
          Commenter
        </Button>
      </div>
    </div>
  );
}

function CommentCard({
  comment: c,
  anchor,
  active,
  onHover,
  onReveal,
  onEdit,
  onResolve,
  onDelete,
}: {
  comment: CommentDTO;
  anchor: { text: string } | undefined;
  active: boolean;
  onHover: (on: boolean) => void;
  onReveal: () => void;
  onEdit: (body: string) => Promise<void>;
  onResolve: () => Promise<void>;
  onDelete: () => Promise<void>;
}) {
  const [editing, setEditing] = useState(false);
  const [body, setBody] = useState(c.body);
  const [menu, setMenu] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!menu) return;
    const h = (e: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) setMenu(false);
    };
    document.addEventListener('mousedown', h);
    return () => document.removeEventListener('mousedown', h);
  }, [menu]);

  return (
    <article
      id={`comment-${c.id}`}
      aria-label={`Commentaire : ${c.body.slice(0, 60)}`}
      onMouseEnter={() => onHover(true)}
      onMouseLeave={() => onHover(false)}
      className={cx(
        'relative flex flex-col gap-2 rounded-xl border bg-bg p-3 transition-colors',
        active ? 'border-accent shadow-sm' : 'border-line',
        c.resolved && 'opacity-70',
      )}
    >
      <button
        type="button"
        onClick={onReveal}
        disabled={!anchor}
        className="text-left disabled:cursor-default"
        title={anchor ? 'Aller au passage' : undefined}
      >
        {anchor ? (
          <Quote text={anchor.text} />
        ) : (
          <span className="block text-xs text-muted italic">
            Passage supprimé du texte
            {c.quote ? ` : « ${c.quote.slice(0, 80)}${c.quote.length > 80 ? '…' : ''} »` : ''}
          </span>
        )}
      </button>

      {editing ? (
        <div className="flex flex-col gap-2">
          <textarea
            // biome-ignore lint/a11y/noAutofocus: modification demandée
            autoFocus
            aria-label="Modifier le commentaire"
            value={body}
            onChange={(e) => setBody(e.target.value)}
            rows={3}
            className="w-full resize-y rounded-md border border-line bg-bg px-2.5 py-2 text-sm text-ink outline-none focus:border-accent"
          />
          <div className="flex justify-end gap-2">
            <Button
              size="sm"
              onClick={() => {
                setBody(c.body);
                setEditing(false);
              }}
            >
              Annuler
            </Button>
            <Button
              size="sm"
              variant="primary"
              disabled={!body.trim()}
              onClick={async () => {
                await onEdit(body.trim());
                setEditing(false);
              }}
            >
              Enregistrer
            </Button>
          </div>
        </div>
      ) : (
        <p className="m-0 text-sm whitespace-pre-wrap text-ink">{c.body}</p>
      )}

      <div className="flex items-center gap-1 text-[11px] text-muted">
        <span>{when(c.createdAt)}</span>
        <span className="flex-1" />
        <IconButton
          label={c.resolved ? 'Rouvrir le commentaire' : 'Marquer comme résolu'}
          onClick={onResolve}
          className={cx('h-7 w-7', c.resolved && 'text-ok')}
        >
          <IconCheck size={14} />
        </IconButton>
        <span className="relative" ref={menuRef}>
          <IconButton label="Options du commentaire" onClick={() => setMenu((m) => !m)} className="h-7 w-7">
            <IconDots size={14} />
          </IconButton>
          {menu && (
            <div
              role="menu"
              className="absolute top-8 right-0 z-30 flex min-w-[140px] flex-col rounded-lg border border-line bg-bg p-1 shadow-lg"
            >
              <button
                type="button"
                role="menuitem"
                onClick={() => {
                  setMenu(false);
                  setEditing(true);
                }}
                className="rounded-md px-2.5 py-1.5 text-left text-sm text-ink hover:bg-hover"
              >
                Modifier
              </button>
              <button
                type="button"
                role="menuitem"
                onClick={() => {
                  setMenu(false);
                  if (confirm('Supprimer ce commentaire ?')) void onDelete();
                }}
                className="rounded-md px-2.5 py-1.5 text-left text-sm text-red-700 hover:bg-hover dark:text-red-300"
              >
                Supprimer
              </button>
            </div>
          )}
        </span>
      </div>
    </article>
  );
}

function Quote({ text }: { text: string }) {
  return (
    <span className="block border-l-[3px] border-[#E0A33A] pl-2 text-[13px] leading-snug text-muted">
      {text.length > 160 ? `${text.slice(0, 159)}…` : text}
    </span>
  );
}
