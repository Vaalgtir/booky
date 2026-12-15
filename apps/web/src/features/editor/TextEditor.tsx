import { countWords, diffToOp, docToPlainText } from '@booky/shared';
import Highlight from '@tiptap/extension-highlight';
import { FontFamily, FontSize, TextStyle } from '@tiptap/extension-text-style';
import { Placeholder } from '@tiptap/extensions';
import { type Editor, EditorContent, useEditor, useEditorState } from '@tiptap/react';
import StarterKit from '@tiptap/starter-kit';
import { useEffect, useRef, useState } from 'react';
import { toast } from 'sonner';
import { cx } from '../../components/ui';
import { type BlockedKind, ChapterGuard } from './chapterGuard';
import { CommentMark, Uppercase } from './marks';
import { SelectionMenu } from './SelectionMenu';
import type { SaveState } from './useSaver';

interface Props {
  content: unknown;
  chapter: boolean;
  readOnly: boolean;
  onChange: (content: unknown, op: ReturnType<typeof diffToOp>) => void;
  onBlocked?: (kind: BlockedKind, size: number) => void;
  onEditor?: (editor: Editor | null) => void;
  typewriter?: boolean;
  variant?: 'manuscript' | 'note';
  placeholder?: string;
  /** Bouton « Commenter » du menu de sélection. */
  onComment?: (sel: { from: number; to: number; quote: string }) => void;
  /** Clic sur un passage commenté. */
  onCommentClick?: (id: string) => void;
}

/** Éditeur de texte (TipTap). En mode chapitre, il tient le journal de frappe. */
export function TextEditor({
  content,
  chapter,
  readOnly,
  onChange,
  onBlocked,
  onEditor,
  typewriter,
  variant = 'manuscript',
  placeholder,
  onComment,
  onCommentClick,
}: Props) {
  const lastPlain = useRef(docToPlainText(content));
  const lastToast = useRef(0);
  const cbs = useRef({ onChange, onBlocked, typewriter });
  cbs.current = { onChange, onBlocked, typewriter };

  const editor = useEditor({
    immediatelyRender: true,
    editable: !readOnly,
    content: content as object,
    extensions: [
      StarterKit.configure({
        heading: { levels: [1, 2, 3] },
        link: false,
        code: false,
        codeBlock: false,
      }),
      Highlight.configure({ multicolor: true }),
      TextStyle,
      FontFamily,
      FontSize,
      Uppercase,
      CommentMark,
      Placeholder.configure({
        placeholder: placeholder ?? (chapter ? 'Il était une fois…' : 'Écrivez ou collez vos notes…'),
      }),
      ...(chapter
        ? [
            ChapterGuard.configure({
              onBlocked: (kind, size) => {
                cbs.current.onBlocked?.(kind, size);
                if (Date.now() - lastToast.current > 3000) {
                  lastToast.current = Date.now();
                  toast('Ici, on écrit à la main.', {
                    description:
                      'Le collage est désactivé dans les chapitres. Collez plutôt dans une note de recherche.',
                  });
                }
              },
            }),
          ]
        : []),
    ],
    editorProps: {
      attributes: { spellcheck: 'true', 'aria-label': chapter ? 'Texte du chapitre' : 'Texte de la note' },
    },
    onUpdate: ({ editor: ed }) => {
      const json = ed.getJSON();
      let op = null;
      if (chapter) {
        const plain = docToPlainText(json);
        op = diffToOp(lastPlain.current, plain, Date.now());
        lastPlain.current = plain;
      }
      cbs.current.onChange(json, op);
    },
    onSelectionUpdate: ({ editor: ed }) => {
      if (!cbs.current.typewriter) return;
      // Mode machine à écrire : la ligne en cours reste vers le milieu de l'écran.
      requestAnimationFrame(() => {
        try {
          const { top } = ed.view.coordsAtPos(ed.state.selection.head);
          const scroller = ed.view.dom.closest('[data-scroller]') as HTMLElement | null;
          if (!scroller) return;
          const rect = scroller.getBoundingClientRect();
          const target = rect.top + rect.height * 0.42;
          scroller.scrollBy({ top: top - target, behavior: 'smooth' });
        } catch {
          /* position hors du document pendant une mise à jour */
        }
      });
    },
  });

  useEffect(() => {
    onEditor?.(editor);
    return () => onEditor?.(null);
  }, [editor, onEditor]);

  useEffect(() => {
    editor?.setEditable(!readOnly);
  }, [editor, readOnly]);

  return (
    <div
      className={cx('manuscript', variant === 'note' && 'note')}
      onClick={(e) => {
        const id = (e.target as HTMLElement).closest('[data-comment-id]')?.getAttribute('data-comment-id');
        if (id) onCommentClick?.(id);
      }}
    >
      <EditorContent editor={editor} />
      {editor && !readOnly && <SelectionMenu editor={editor} onComment={onComment} />}
    </div>
  );
}

/** Nombre de mots du texte, recalculé à chaque modification (et dès que l'éditeur est prêt). */
export function useWordCount(editor: Editor | null) {
  const [words, setWords] = useState(0);
  useEffect(() => {
    if (!editor) return;
    const count = () => setWords(countWords(docToPlainText(editor.getJSON())));
    count();
    editor.on('update', count);
    return () => {
      editor.off('update', count);
    };
  }, [editor]);
  return words;
}

export function Toolbar({
  editor,
  state,
  words,
}: {
  editor: Editor | null;
  state: SaveState;
  words: number;
}) {
  const active = useEditorState({
    editor,
    selector: ({ editor: ed }) => ({
      h2: ed?.isActive('heading', { level: 2 }) ?? false,
      bold: ed?.isActive('bold') ?? false,
      italic: ed?.isActive('italic') ?? false,
      quote: ed?.isActive('blockquote') ?? false,
      list: ed?.isActive('bulletList') ?? false,
    }),
  });
  if (!editor) return null;
  const btn = (on: boolean) =>
    cx(
      'h-8 min-w-8 rounded-md px-2 text-sm text-ink hover:bg-hover disabled:opacity-40',
      on && 'bg-hover text-strong',
    );
  const ro = !editor.isEditable;
  return (
    <div
      role="toolbar"
      aria-label="Mise en forme"
      className="flex flex-wrap items-center justify-center gap-0.5"
    >
      <button
        type="button"
        disabled={ro}
        aria-pressed={active?.h2}
        className={cx(btn(!!active?.h2), 'font-semibold text-[13px]')}
        onClick={() => editor.chain().focus().toggleHeading({ level: 2 }).run()}
      >
        Titre
      </button>
      <button
        type="button"
        disabled={ro}
        aria-label="Gras"
        aria-pressed={active?.bold}
        className={cx(btn(!!active?.bold), 'font-bold')}
        onClick={() => editor.chain().focus().toggleBold().run()}
      >
        B
      </button>
      <button
        type="button"
        disabled={ro}
        aria-label="Italique"
        aria-pressed={active?.italic}
        className={cx(btn(!!active?.italic), 'font-serif italic')}
        onClick={() => editor.chain().focus().toggleItalic().run()}
      >
        I
      </button>
      <button
        type="button"
        disabled={ro}
        aria-label="Citation"
        aria-pressed={active?.quote}
        className={cx(btn(!!active?.quote), 'font-serif text-base')}
        onClick={() => editor.chain().focus().toggleBlockquote().run()}
      >
        “
      </button>
      <button
        type="button"
        disabled={ro}
        aria-label="Liste"
        aria-pressed={active?.list}
        className={btn(!!active?.list)}
        onClick={() => editor.chain().focus().toggleBulletList().run()}
      >
        • —
      </button>
      <span className="mx-2 h-4 w-px bg-line" />
      <span className="text-xs text-muted">
        {words.toLocaleString('fr-FR')} mots · <SaveLabel state={state} />
      </span>
    </div>
  );
}

export function SaveLabel({ state }: { state: SaveState }) {
  const map: Record<SaveState, string> = {
    saved: 'enregistré',
    pending: 'modifications…',
    saving: 'enregistrement…',
    error: 'non enregistré',
    readonly: 'lecture seule',
  };
  return (
    <span className={state === 'error' ? 'text-red-600 dark:text-red-300' : undefined}>{map[state]}</span>
  );
}
