import { type DocumentDTO, docToPlainText } from '@booky/shared';
import type { Editor } from '@tiptap/react';
import { lazy, Suspense, useCallback, useEffect, useMemo, useState } from 'react';
import { Link, useParams } from 'react-router';
import { toast } from 'sonner';
import { Booky } from '../components/brand/Booky';
import { Button, cx, Kbd, Spinner } from '../components/ui';
import { IconBack, IconComment, IconFocus, IconHistory, IconLock, IconPanel } from '../components/ui/icons';
import { type CommentDraft, CommentsPanel } from '../features/editor/CommentsPanel';
import { commentAnchors } from '../features/editor/marks';
import { NotesPanel, PANEL_MAX, PANEL_MIN } from '../features/editor/NotesPanel';
import { SaveLabel, TextEditor, Toolbar, useWordCount } from '../features/editor/TextEditor';
import { useSaver } from '../features/editor/useSaver';
import { DiffView } from '../features/history/DiffView';
import { HistoryPanel } from '../features/history/HistoryPanel';
import { ProofPanel, ReplayText, useReplay } from '../features/history/Proof';
import { ApiError, api } from '../lib/api';
import { useProjectCtx } from '../lib/project';
import {
  useComments,
  useDocument,
  useGraph,
  useInvalidate,
  useMe,
  useProof,
  useTree,
  useVersion,
} from '../lib/queries';
import { useSpace } from '../lib/space';

const DrawingEditor = lazy(() => import('../features/editor/DrawingEditor'));

export default function DocumentPage() {
  const { docId } = useParams();
  const doc = useDocument(docId);
  const [reloadKey, setReloadKey] = useState(0);

  if (doc.isLoading) {
    return (
      <div className="flex flex-1 items-center justify-center">
        <Spinner />
      </div>
    );
  }
  if (!doc.data) {
    return (
      <main className="flex flex-1 flex-col items-center justify-center gap-4 text-center">
        <Booky mood="surpris" size={110} className="text-strong" />
        <p className="text-muted">Ce document est introuvable.</p>
      </main>
    );
  }
  return (
    <DocumentScreen
      key={`${doc.data.id}-${reloadKey}`}
      doc={doc.data}
      onReload={() => {
        void doc.refetch().then(() => setReloadKey((k) => k + 1));
      }}
    />
  );
}

function DocumentScreen({ doc, onReload }: { doc: DocumentDTO; onReload: () => void }) {
  const space = useSpace();
  const me = useMe(!space.demo);
  const invalidate = useInvalidate();
  const tree = useTree(doc.projectId);
  const graph = useGraph(doc.projectId);
  const chapter = doc.kind === 'CHAPTER';
  const drawing = doc.type === 'DRAWING';
  const [editor, setEditor] = useState<Editor | null>(null);
  const [title, setTitle] = useState(doc.title);
  const [focus, setFocus] = useState(false);
  const [side, setSide] = useState<null | 'notes' | 'comments'>(null);
  const notesOpen = side !== null;
  const { setImmersive } = useProjectCtx();
  const comments = useComments(doc.id);
  const [draft, setDraft] = useState<CommentDraft | null>(null);
  const [activeComment, setActiveComment] = useState<string | null>(null);
  const [anchorsRev, setAnchorsRev] = useState(0);
  const [notesW, setNotesW] = useState(() => {
    const saved = me.data?.prefs.notesPanelWidth ?? Number(localStorage.getItem('booky-notes-w'));
    return saved >= PANEL_MIN && saved <= PANEL_MAX ? saved : 460;
  });
  const [history, setHistory] = useState<null | 'versions' | 'proof'>(null);
  const [selectedVersion, setSelectedVersion] = useState<string | null>(null);
  const version = useVersion(doc.id, selectedVersion);
  const proof = useProof(doc.id, chapter && history === 'proof');
  const replay = useReplay(proof.data);
  const [replayIndex, setReplayIndex] = useState(0);
  const words = useWordCount(editor);

  const saver = useSaver({
    docId: doc.id,
    initialRev: doc.rev,
    chapter,
    onReload,
    onSaved: () => {
      if (history === 'proof') void invalidate('proof', doc.id);
    },
  });

  useEffect(() => {
    if (replay) setReplayIndex(replay.total);
  }, [replay]);

  const toggleNotes = useCallback(() => setSide((o) => (o === 'notes' ? null : 'notes')), []);
  const toggleComments = useCallback(() => setSide((o) => (o === 'comments' ? null : 'comments')), []);

  // Le mode focus masque aussi la barre latérale du projet.
  useEffect(() => {
    setImmersive(focus);
    return () => setImmersive(false);
  }, [focus, setImmersive]);

  // Positions des passages commentés, recalculées quand le texte change.
  useEffect(() => {
    if (!editor) return;
    const bump = () => setAnchorsRev((r) => r + 1);
    editor.on('update', bump);
    return () => {
      editor.off('update', bump);
    };
  }, [editor]);
  // biome-ignore lint/correctness/useExhaustiveDependencies: anchorsRev suit les modifications du texte
  const anchors = useMemo(
    () =>
      editor
        ? commentAnchors(editor.state.doc)
        : new Map<string, { from: number; to: number; text: string }>(),
    [editor, anchorsRev],
  );
  const openComments = (comments.data ?? []).filter((c) => !c.resolved);
  const openCount = openComments.filter((c) => anchors.has(c.id)).length;
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'j') {
        e.preventDefault();
        toggleNotes();
      }
      if ((e.metaKey || e.ctrlKey) && e.altKey && e.code === 'KeyM') {
        e.preventDefault();
        toggleComments();
      }
      if ((e.metaKey || e.ctrlKey) && e.shiftKey && e.key.toLowerCase() === 'f') {
        e.preventDefault();
        setFocus((f) => !f);
      }
      if (e.key === 'Escape' && focus) {
        // Échap dans un champ (brouillon de commentaire…) ne concerne que ce champ.
        const t = e.target as HTMLElement | null;
        if (t?.closest('textarea, input')) return;
        if (notesOpen) setSide(null);
        else setFocus(false);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [toggleNotes, toggleComments, focus, notesOpen]);

  useEffect(() => {
    if (focus) {
      setHistory(null);
      document.documentElement.requestFullscreen?.().catch(() => {});
    } else if (document.fullscreenElement) {
      document.exitFullscreen().catch(() => {});
    }
  }, [focus]);
  useEffect(() => {
    const onFs = () => {
      if (!document.fullscreenElement) setFocus(false);
    };
    document.addEventListener('fullscreenchange', onFs);
    return () => document.removeEventListener('fullscreenchange', onFs);
  }, []);

  const saveTitle = async () => {
    if (space.readOnly || !title.trim() || title === doc.title) return;
    try {
      await api.patch(`${space.apiBase}/documents/${doc.id}`, { title: title.trim() });
      await invalidate('tree', doc.projectId);
    } catch (e) {
      toast.error(e instanceof ApiError ? e.message : 'Renommage impossible');
    }
  };

  const commitNotesW = (w: number) => {
    setNotesW(w);
    localStorage.setItem('booky-notes-w', String(w));
    if (!space.readOnly) void api.patch(`${space.apiBase}/me/prefs`, { notesPanelWidth: w }).catch(() => {});
  };

  const fail = (e: unknown) => toast.error(e instanceof ApiError ? e.message : 'Action impossible');
  const startComment = (sel: CommentDraft) => {
    setDraft(sel);
    setSide('comments');
  };
  const createComment = async (body: string) => {
    if (!draft || !editor) return;
    try {
      const c = await api.post<{ id: string }>(`${space.apiBase}/documents/${doc.id}/comments`, {
        body,
        quote: draft.quote,
      });
      editor
        .chain()
        .setTextSelection({ from: draft.from, to: draft.to })
        .setComment(c.id)
        .setTextSelection(draft.to)
        .run();
      setDraft(null);
      setActiveComment(c.id);
      await invalidate('comments', doc.id);
    } catch (e) {
      fail(e);
    }
  };
  const editComment = async (id: string, patch: { body?: string; resolved?: boolean }) => {
    try {
      await api.patch(`${space.apiBase}/comments/${id}`, patch);
      await invalidate('comments', doc.id);
    } catch (e) {
      fail(e);
    }
  };
  const deleteComment = async (id: string) => {
    try {
      await api.del(`${space.apiBase}/comments/${id}`);
      editor?.commands.unsetCommentEverywhere(id);
      if (activeComment === id) setActiveComment(null);
      await invalidate('comments', doc.id);
    } catch (e) {
      fail(e);
    }
  };
  const revealComment = (id: string) => {
    const a = anchors.get(id);
    if (!editor || !a) return;
    setActiveComment(id);
    editor.chain().focus().setTextSelection(a.from).run();
    editor.view.dom.querySelector(`[data-comment-id="${CSS.escape(id)}"]`)?.scrollIntoView({
      block: 'center',
      behavior: 'smooth',
    });
  };
  // Passages commentés surlignés : les commentaires ouverts, plus fort pour celui qu'on regarde.
  const commentCss = [
    openComments.length
      ? `${openComments.map((c) => `.manuscript [data-comment-id="${CSS.escape(c.id)}"]`).join(',')}{background:rgba(224,163,58,.16);box-shadow:inset 0 -2px 0 rgba(224,163,58,.75);cursor:pointer}`
      : '',
    activeComment
      ? `.manuscript [data-comment-id="${CSS.escape(activeComment)}"]{background:rgba(224,163,58,.38);box-shadow:inset 0 -2px 0 #E0A33A}`
      : '',
  ].join('');

  const node = graph.data?.nodes.find((n) => n.id === doc.storyNodeId) ?? null;
  const showDiff = history === 'versions' && !!selectedVersion && !drawing;
  const showReplay = history === 'proof' && !!replay;
  const currentPlain = editor ? docToPlainText(editor.getJSON()) : doc.plainText;

  return (
    <div className={cx('flex min-h-0 flex-1 overflow-hidden', focus ? 'h-screen bg-bg' : 'max-md:h-[85vh]')}>
      {commentCss && <style>{commentCss}</style>}

      <main className="relative flex min-w-0 flex-1 flex-col">
        {!focus && (
          <header className="flex h-[52px] shrink-0 items-center gap-2 border-b border-line px-4 md:px-6">
            <Link
              to={space.projectPath(doc.projectId)}
              className="text-muted md:hidden"
              aria-label="Retour au projet"
            >
              <IconBack />
            </Link>
            <input
              aria-label="Titre du document"
              value={title}
              disabled={space.readOnly}
              onChange={(e) => setTitle(e.target.value)}
              onBlur={saveTitle}
              onKeyDown={(e) => e.key === 'Enter' && e.currentTarget.blur()}
              className="min-w-0 flex-1 truncate rounded-md border border-transparent bg-transparent px-1.5 py-1 text-[15px] font-semibold text-strong outline-none hover:border-line focus:border-accent disabled:hover:border-transparent"
            />
            {chapter && (
              <span
                data-tour="doc-lock"
                className="hidden shrink-0 items-center gap-1.5 rounded-full bg-accent-soft px-2.5 py-1 text-xs font-medium text-accent-soft-text sm:flex"
                title="Les chapitres s’écrivent au clavier : le collage y est désactivé."
              >
                <IconLock size={12} /> Manuscrit protégé
              </span>
            )}
            {!chapter && (
              <span className="hidden shrink-0 text-xs text-muted sm:inline">
                {drawing ? 'Schéma' : 'Note'}
              </span>
            )}
            {!drawing && (
              <Button
                size="sm"
                data-tour="doc-notes"
                onClick={toggleNotes}
                aria-pressed={side === 'notes'}
                className={side === 'notes' ? 'bg-chip' : ''}
              >
                <IconPanel size={15} /> Notes <Kbd>⌘J</Kbd>
              </Button>
            )}
            {!drawing && (
              <Button
                size="sm"
                data-tour="doc-comments"
                onClick={toggleComments}
                aria-pressed={side === 'comments'}
                className={side === 'comments' ? 'bg-chip' : ''}
                title="Commentaires (⌘⌥M)"
              >
                <IconComment size={15} /> <span className="hidden sm:inline">Commentaires</span>
                {openCount > 0 && (
                  <span className="rounded-full bg-accent-soft px-1.5 text-[11px] font-semibold text-accent-soft-text">
                    {openCount}
                  </span>
                )}
              </Button>
            )}
            <Button
              size="sm"
              data-tour="doc-history"
              onClick={() => setHistory((h) => (h ? null : chapter ? 'proof' : 'versions'))}
              aria-pressed={!!history}
            >
              <IconHistory size={15} /> <span className="hidden sm:inline">Historique</span>
            </Button>
            {!drawing && (
              <Button size="sm" variant="primary" data-tour="doc-focus" onClick={() => setFocus(true)}>
                <IconFocus size={15} /> <span className="hidden sm:inline">Mode focus</span>
              </Button>
            )}
          </header>
        )}
        {!focus && !drawing && (
          <div
            data-tour="doc-toolbar"
            className="flex min-h-11 shrink-0 items-center border-b border-line px-4 transition-[padding] duration-300"
            style={{ paddingRight: notesOpen ? notesW : undefined }}
          >
            <Toolbar editor={editor} state={saver.state} words={words} />
          </div>
        )}

        <div className="flex min-h-0 flex-1">
          {drawing ? (
            <div className="relative min-w-0 flex-1">
              <Suspense
                fallback={
                  <div className="p-8">
                    <Spinner label="Chargement du schéma…" />
                  </div>
                }
              >
                <DrawingEditor
                  content={doc.content}
                  readOnly={space.readOnly}
                  onChange={(c) => saver.change(c)}
                />
              </Suspense>
              <span className="pointer-events-none absolute bottom-3 left-1/2 -translate-x-1/2 rounded-full bg-bg/90 px-3 py-1 text-xs text-muted">
                <SaveLabel state={saver.state} />
              </span>
            </div>
          ) : (
            <div
              data-scroller
              className={cx(
                'min-w-0 flex-1 overflow-auto transition-[padding] duration-300',
                focus && 'pt-[18vh]',
              )}
              style={{ paddingRight: notesOpen ? notesW : undefined }}
            >
              <div data-tour="doc-text" className="mx-auto px-6 pt-10" style={{ width: 'min(668px, 100%)' }}>
                {showDiff &&
                  (version.data ? (
                    <DiffView before={version.data.plainText} after={currentPlain} />
                  ) : (
                    <Spinner />
                  ))}
                {showReplay && replay && <ReplayText replay={replay} index={replayIndex} />}
                <div hidden={showDiff || showReplay}>
                  <TextEditor
                    content={doc.content}
                    chapter={chapter}
                    readOnly={space.readOnly}
                    onChange={(c, op) => saver.change(c, op)}
                    onBlocked={saver.block}
                    onEditor={setEditor}
                    typewriter={focus}
                    onComment={startComment}
                    onCommentClick={(id) => {
                      if (!openComments.some((c) => c.id === id)) return;
                      setActiveComment(id);
                      setSide('comments');
                    }}
                  />
                </div>
              </div>
            </div>
          )}

          {history && !focus && (
            <HistoryPanel
              doc={doc}
              tab={history}
              onTab={setHistory}
              selected={selectedVersion}
              onSelect={setSelectedVersion}
              onRestored={onReload}
              onClose={() => {
                setHistory(null);
                setSelectedVersion(null);
              }}
              flush={saver.flush}
              proof={
                <ProofPanel
                  proof={proof.data}
                  replay={replay}
                  index={replayIndex}
                  onIndex={setReplayIndex}
                  docId={doc.id}
                />
              }
            />
          )}
        </div>

        {side === 'comments' && (
          <div
            className={cx('pointer-events-none absolute right-0 bottom-0', focus ? 'top-0' : 'top-[96px]')}
            style={{ width: notesW }}
          >
            <div className="pointer-events-auto relative h-full">
              <CommentsPanel
                comments={comments.data ?? []}
                anchors={anchors}
                draft={draft}
                active={activeComment}
                width={notesW}
                onWidth={setNotesW}
                onWidthCommit={commitNotesW}
                onActive={setActiveComment}
                onReveal={revealComment}
                onCreate={createComment}
                onCancelDraft={() => setDraft(null)}
                onEdit={(id, body) => editComment(id, { body })}
                onResolve={(id, resolved) => editComment(id, { resolved })}
                onDelete={deleteComment}
                onClose={() => {
                  setSide(null);
                  setDraft(null);
                  setActiveComment(null);
                }}
              />
            </div>
          </div>
        )}

        {side === 'notes' && tree.data && (
          <div
            className={cx('pointer-events-none absolute right-0 bottom-0', focus ? 'top-0' : 'top-[96px]')}
            style={{ width: notesW }}
          >
            <div className="pointer-events-auto relative h-full">
              <NotesPanel
                pid={doc.projectId}
                tree={tree.data}
                linkedFolderId={node?.researchFolderId ?? null}
                sceneTitle={node?.title ?? null}
                width={notesW}
                onWidth={setNotesW}
                onWidthCommit={commitNotesW}
                onClose={() => setSide(null)}
              />
            </div>
          </div>
        )}

        {focus && (
          <>
            <div
              className="fixed top-4 left-6 z-30 flex items-center justify-between gap-4 text-[13px] text-muted transition-[right] duration-300"
              style={{ right: notesOpen ? notesW + 24 : 24 }}
            >
              <span className="truncate">{doc.title}</span>
              <span className="flex shrink-0 items-center gap-2">
                <FocusToggle on={side === 'notes'} onClick={toggleNotes} label="Notes" kbd="⌘J">
                  <IconPanel size={14} />
                </FocusToggle>
                <FocusToggle
                  on={side === 'comments'}
                  onClick={toggleComments}
                  label="Commentaires"
                  kbd="⌘⌥M"
                  count={openCount}
                >
                  <IconComment size={14} />
                </FocusToggle>
                {chapter && (
                  <span className="flex items-center gap-1.5 rounded-full bg-accent-soft px-2.5 py-1 text-accent-soft-text">
                    <IconLock size={12} /> Manuscrit protégé
                  </span>
                )}
                <button
                  type="button"
                  onClick={() => setFocus(false)}
                  className="ml-2 text-muted hover:text-ink"
                >
                  Quitter le focus · Échap
                </button>
              </span>
            </div>
            <div
              className="fixed bottom-4 left-6 z-30 flex items-center justify-between text-[13px] text-muted transition-[right] duration-300"
              style={{ right: notesOpen ? notesW + 24 : 24 }}
            >
              <span>{words.toLocaleString('fr-FR')} mots</span>
              <span className="flex items-center gap-2">
                <span
                  className={cx('h-1.5 w-1.5 rounded-full', saver.state === 'saved' ? 'bg-ok' : 'bg-accent')}
                />
                <SaveLabel state={saver.state} />
              </span>
            </div>
          </>
        )}
      </main>
    </div>
  );
}

/** Bouton discret de la barre du mode focus (notes, commentaires). */
function FocusToggle({
  on,
  onClick,
  label,
  kbd,
  count,
  children,
}: {
  on: boolean;
  onClick: () => void;
  label: string;
  kbd: string;
  count?: number;
  children: React.ReactNode;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-pressed={on}
      title={`${label} (${kbd})`}
      className={cx(
        'flex items-center gap-1.5 rounded-md px-2 py-1 hover:bg-hover hover:text-ink',
        on ? 'bg-hover text-ink' : 'text-muted',
      )}
    >
      {children}
      <span className="hidden md:inline">{label}</span>
      {!!count && (
        <span className="rounded-full bg-accent-soft px-1.5 text-[11px] font-semibold text-accent-soft-text">
          {count}
        </span>
      )}
      <Kbd>{kbd}</Kbd>
    </button>
  );
}
