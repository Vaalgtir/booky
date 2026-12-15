import { type DocumentDTO, docToPlainText } from '@booky/shared';
import type { Editor } from '@tiptap/react';
import { lazy, Suspense, useCallback, useEffect, useState } from 'react';
import { Link, useParams } from 'react-router';
import { toast } from 'sonner';
import { Booky } from '../components/brand/Booky';
import { Button, cx, Kbd, Spinner } from '../components/ui';
import { IconBack, IconFocus, IconHistory, IconLock, IconPanel } from '../components/ui/icons';
import { NotesPanel, PANEL_MAX, PANEL_MIN } from '../features/editor/NotesPanel';
import { SaveLabel, TextEditor, Toolbar, useWordCount } from '../features/editor/TextEditor';
import { useSaver } from '../features/editor/useSaver';
import { Explorer } from '../features/explorer/Explorer';
import { DiffView } from '../features/history/DiffView';
import { HistoryPanel } from '../features/history/HistoryPanel';
import { ProofPanel, ReplayText, useReplay } from '../features/history/Proof';
import { ApiError, api } from '../lib/api';
import { useDocument, useGraph, useInvalidate, useMe, useProof, useTree, useVersion } from '../lib/queries';
import { useSpace } from '../lib/space';
import { DemoBanner, ThemeToggle } from './AppShell';

const DrawingEditor = lazy(() => import('../features/editor/DrawingEditor'));

export default function DocumentPage() {
  const { docId } = useParams();
  const doc = useDocument(docId);
  const [reloadKey, setReloadKey] = useState(0);

  if (doc.isLoading) {
    return (
      <div className="flex h-screen items-center justify-center">
        <Spinner />
      </div>
    );
  }
  if (!doc.data) {
    return (
      <main className="flex h-screen flex-col items-center justify-center gap-4 text-center">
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
  const [notesOpen, setNotesOpen] = useState(false);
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

  const toggleNotes = useCallback(() => setNotesOpen((o) => !o), []);
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'j') {
        e.preventDefault();
        toggleNotes();
      }
      if ((e.metaKey || e.ctrlKey) && e.shiftKey && e.key.toLowerCase() === 'f') {
        e.preventDefault();
        setFocus((f) => !f);
      }
      if (e.key === 'Escape' && focus && !notesOpen) setFocus(false);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [toggleNotes, focus, notesOpen]);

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

  const node = graph.data?.nodes.find((n) => n.id === doc.storyNodeId) ?? null;
  const showDiff = history === 'versions' && !!selectedVersion && !drawing;
  const showReplay = history === 'proof' && !!replay;
  const currentPlain = editor ? docToPlainText(editor.getJSON()) : doc.plainText;

  return (
    <div className={cx('flex h-screen overflow-hidden', focus ? 'bg-bg' : '')}>
      {!focus && (
        <aside className="hidden w-60 shrink-0 flex-col gap-1 overflow-auto border-r border-line bg-side px-2.5 py-3.5 lg:flex">
          <Link
            to={space.projectPath(doc.projectId)}
            className="flex items-center gap-2 px-2 pb-2 text-sm font-semibold text-strong no-underline"
          >
            <Booky mood="mini" size={26} />
            <span className="truncate">{space.demo ? 'Le Phare d’Ys' : 'Projet'}</span>
          </Link>
          <Link
            to={space.projectPath(doc.projectId)}
            className="flex items-center gap-1.5 rounded-md px-2 py-2 text-sm text-muted no-underline hover:bg-hover"
          >
            <IconBack size={14} /> Vue graphique
          </Link>
          {tree.data && <Explorer pid={doc.projectId} tree={tree.data} activeDocId={doc.id} compact />}
          <div className="flex-1" />
          <ThemeToggle />
        </aside>
      )}

      <main className="relative flex min-w-0 flex-1 flex-col">
        {space.demo && !focus && <DemoBanner />}
        {!focus && (
          <header className="flex h-[52px] shrink-0 items-center gap-2 border-b border-line px-4 md:px-6">
            <Link
              to={space.projectPath(doc.projectId)}
              className="text-muted lg:hidden"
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
                onClick={toggleNotes}
                aria-pressed={notesOpen}
                className={notesOpen ? 'bg-chip' : ''}
              >
                <IconPanel size={15} /> Notes <Kbd>⌘J</Kbd>
              </Button>
            )}
            <Button
              size="sm"
              onClick={() => setHistory((h) => (h ? null : chapter ? 'proof' : 'versions'))}
              aria-pressed={!!history}
            >
              <IconHistory size={15} /> <span className="hidden sm:inline">Historique</span>
            </Button>
            {!drawing && (
              <Button size="sm" variant="primary" onClick={() => setFocus(true)}>
                <IconFocus size={15} /> <span className="hidden sm:inline">Mode focus</span>
              </Button>
            )}
          </header>
        )}
        {!focus && !drawing && (
          <div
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
              <div className="mx-auto px-6 pt-10" style={{ width: 'min(668px, 100%)' }}>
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

        {notesOpen && tree.data && (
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
                onClose={() => setNotesOpen(false)}
              />
            </div>
          </div>
        )}

        {focus && (
          <>
            <div className="fixed top-4 right-6 left-6 z-30 flex items-center justify-between text-[13px] text-muted">
              <span className="truncate">{doc.title}</span>
              <span className="flex items-center gap-4">
                {chapter && (
                  <span className="flex items-center gap-1.5 rounded-full bg-accent-soft px-2.5 py-1 text-accent-soft-text">
                    <IconLock size={12} /> Manuscrit protégé
                  </span>
                )}
                <button type="button" onClick={() => setFocus(false)} className="text-muted hover:text-ink">
                  Quitter le focus · Échap
                </button>
              </span>
            </div>
            <div className="fixed right-6 bottom-4 left-6 z-30 flex items-center justify-between text-[13px] text-muted">
              <span>{words.toLocaleString('fr-FR')} mots</span>
              <span className="flex items-center gap-2">
                <span
                  className={cx('h-1.5 w-1.5 rounded-full', saver.state === 'saved' ? 'bg-ok' : 'bg-accent')}
                />
                <SaveLabel state={saver.state} /> · <Kbd>⌘J</Kbd> notes
              </span>
            </div>
          </>
        )}
      </main>
    </div>
  );
}
