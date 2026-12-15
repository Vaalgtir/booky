import type { Editor } from '@tiptap/react';
import { useEditorState } from '@tiptap/react';
import { BubbleMenu } from '@tiptap/react/menus';
import { type ReactNode, useState } from 'react';
import { cx } from '../../components/ui';
import { IconComment, IconHighlight } from '../../components/ui/icons';
import { FONTS, HIGHLIGHTS, SIZES } from './marks';

interface Props {
  editor: Editor;
  /** Absent : pas de bouton « Commenter » (notes du panneau latéral). */
  onComment?: (sel: { from: number; to: number; quote: string }) => void;
}

/**
 * Menu de mise en forme posé sur la sélection : gras, italique, souligné, barré, surlignage,
 * majuscules, police, taille et commentaire. Ce ne sont que des marques : le texte ne change
 * pas, donc la preuve d'écriture d'un chapitre reste intacte.
 */
export function SelectionMenu({ editor, onComment }: Props) {
  const [open, setOpen] = useState<null | 'color' | 'font' | 'size'>(null);
  const s = useEditorState({
    editor,
    selector: ({ editor: ed }) => ({
      bold: ed.isActive('bold'),
      italic: ed.isActive('italic'),
      underline: ed.isActive('underline'),
      strike: ed.isActive('strike'),
      highlight: ed.isActive('highlight'),
      upper: ed.isActive('uppercase'),
      font: (ed.getAttributes('textStyle').fontFamily as string | undefined) ?? null,
      size: (ed.getAttributes('textStyle').fontSize as string | undefined) ?? null,
    }),
  });
  const chain = () => editor.chain().focus();
  const fontLabel = FONTS.find((f) => f.value === s.font)?.label ?? 'Police';
  const sizeLabel = SIZES.find((f) => f.value === s.size)?.label ?? 'Taille';

  return (
    <BubbleMenu
      editor={editor}
      options={{ placement: 'top', offset: 8, onHide: () => setOpen(null) }}
      shouldShow={({ editor: ed, from, to }) => ed.isEditable && from !== to && !ed.isActive('image')}
      className="z-40"
    >
      <div
        role="toolbar"
        aria-label="Mise en forme de la sélection"
        className="relative flex items-center gap-0.5 rounded-lg border border-line bg-bg p-1 text-ink shadow-[0_8px_28px_-8px_rgba(0,0,0,.35)]"
        // Garder la sélection de l'éditeur quand on clique dans le menu.
        onMouseDown={(e) => {
          if ((e.target as HTMLElement).tagName !== 'INPUT') e.preventDefault();
        }}
      >
        <Btn label="Gras (⌘B)" on={s.bold} onClick={() => chain().toggleBold().run()} className="font-bold">
          B
        </Btn>
        <Btn
          label="Italique (⌘I)"
          on={s.italic}
          onClick={() => chain().toggleItalic().run()}
          className="font-serif italic"
        >
          I
        </Btn>
        <Btn
          label="Souligné (⌘U)"
          on={s.underline}
          onClick={() => chain().toggleUnderline().run()}
          className="underline underline-offset-2"
        >
          U
        </Btn>
        <Btn
          label="Barré (⌘⇧S)"
          on={s.strike}
          onClick={() => chain().toggleStrike().run()}
          className="line-through"
        >
          S
        </Btn>
        <Sep />
        <span className="relative">
          <Btn label="Surligner" on={s.highlight} onClick={() => setOpen(open === 'color' ? null : 'color')}>
            <IconHighlight size={15} />
          </Btn>
          {open === 'color' && (
            <Pop>
              <div className="flex items-center gap-1.5 p-1">
                {HIGHLIGHTS.map((h) => (
                  <button
                    key={h.value}
                    type="button"
                    aria-label={`Surligner en ${h.label.toLowerCase()}`}
                    title={h.label}
                    onClick={() => {
                      chain().setHighlight({ color: h.value }).run();
                      setOpen(null);
                    }}
                    className="h-6 w-6 rounded-full border border-line"
                    style={{ background: h.value }}
                  />
                ))}
                <button
                  type="button"
                  onClick={() => {
                    chain().unsetHighlight().run();
                    setOpen(null);
                  }}
                  className="rounded-md px-2 py-1 text-xs text-muted hover:bg-hover"
                >
                  Aucun
                </button>
              </div>
            </Pop>
          )}
        </span>
        <Btn
          label="Majuscules"
          on={s.upper}
          onClick={() => chain().toggleUppercase().run()}
          className="text-[12px] font-semibold tracking-wide"
        >
          AA
        </Btn>
        <Sep />
        <span className="relative">
          <button
            type="button"
            aria-haspopup="menu"
            aria-expanded={open === 'font'}
            onClick={() => setOpen(open === 'font' ? null : 'font')}
            className="h-8 max-w-[120px] truncate rounded-md px-2 text-[13px] hover:bg-hover"
          >
            {fontLabel} ▾
          </button>
          {open === 'font' && (
            <Pop>
              {FONTS.map((f) => (
                <Item
                  key={f.label}
                  on={f.value === s.font}
                  style={{ fontFamily: f.value ?? 'var(--font-manuscript)' }}
                  onClick={() => {
                    if (f.value) chain().setFontFamily(f.value).run();
                    else chain().unsetFontFamily().run();
                    setOpen(null);
                  }}
                >
                  {f.label}
                </Item>
              ))}
            </Pop>
          )}
        </span>
        <span className="relative">
          <button
            type="button"
            aria-haspopup="menu"
            aria-expanded={open === 'size'}
            onClick={() => setOpen(open === 'size' ? null : 'size')}
            className="h-8 rounded-md px-2 text-[13px] hover:bg-hover"
          >
            {sizeLabel} ▾
          </button>
          {open === 'size' && (
            <Pop>
              {SIZES.map((f) => (
                <Item
                  key={f.label}
                  on={f.value === s.size}
                  onClick={() => {
                    if (f.value) chain().setFontSize(f.value).run();
                    else chain().unsetFontSize().run();
                    setOpen(null);
                  }}
                >
                  {f.label}
                </Item>
              ))}
            </Pop>
          )}
        </span>
        {onComment && (
          <>
            <Sep />
            <button
              type="button"
              onClick={() => {
                const { from, to } = editor.state.selection;
                onComment({ from, to, quote: editor.state.doc.textBetween(from, to, '\n').slice(0, 600) });
              }}
              className="flex h-8 items-center gap-1.5 rounded-md px-2 text-[13px] font-medium hover:bg-hover"
            >
              <IconComment size={15} /> Commenter
            </button>
          </>
        )}
      </div>
    </BubbleMenu>
  );
}

function Btn({
  label,
  on,
  onClick,
  className,
  children,
}: {
  label: string;
  on: boolean;
  onClick: () => void;
  className?: string;
  children: ReactNode;
}) {
  return (
    <button
      type="button"
      aria-label={label}
      title={label}
      aria-pressed={on}
      onClick={onClick}
      className={cx(
        'flex h-8 min-w-8 items-center justify-center rounded-md px-1.5 text-sm hover:bg-hover',
        on && 'bg-chip text-strong',
        className,
      )}
    >
      {children}
    </button>
  );
}

const Sep = () => <span className="mx-1 h-5 w-px bg-line" />;

function Pop({ children }: { children: ReactNode }) {
  return (
    <div
      role="menu"
      className="absolute top-[calc(100%+6px)] left-0 z-50 flex min-w-[150px] flex-col rounded-lg border border-line bg-bg p-1 shadow-lg"
    >
      {children}
    </div>
  );
}

function Item({
  on,
  onClick,
  style,
  children,
}: {
  on: boolean;
  onClick: () => void;
  style?: React.CSSProperties;
  children: ReactNode;
}) {
  return (
    <button
      type="button"
      role="menuitemradio"
      aria-checked={on}
      onClick={onClick}
      style={style}
      className={cx(
        'rounded-md px-2.5 py-1.5 text-left text-sm hover:bg-hover',
        on && 'bg-hover font-semibold',
      )}
    >
      {children}
    </button>
  );
}
