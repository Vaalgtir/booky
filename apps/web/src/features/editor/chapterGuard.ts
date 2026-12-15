import { WRITING_RULES } from '@booky/shared';
import { Extension } from '@tiptap/core';
import { Plugin, PluginKey, type Transaction } from '@tiptap/pm/state';

export type BlockedKind = 'PASTE_BLOCKED' | 'INJECTION_BLOCKED';

interface GuardOptions {
  onBlocked: (kind: BlockedKind, size: number) => void;
}

const key = new PluginKey('booky-chapter-guard');

function insertedText(tr: Transaction): number {
  let size = 0;
  for (const step of tr.steps) {
    const slice = (
      step as unknown as {
        slice?: { content: { size: number; textBetween: (a: number, b: number, s: string) => string } };
      }
    ).slice;
    if (slice) size += slice.content.textBetween(0, slice.content.size, '\n').length;
  }
  return size;
}

const isHistory = (tr: Transaction) =>
  Object.keys((tr as unknown as { meta: Record<string, unknown> }).meta ?? {}).some((k) =>
    k.startsWith('history$'),
  );

/**
 * Garde des chapitres : on n'y écrit qu'au clavier.
 *  - le collage venu d'ailleurs est refusé (le texte copié dans le même chapitre reste collable,
 *    pour déplacer un paragraphe) ;
 *  - le glisser-déposer de texte externe est refusé (déplacer dans le chapitre reste possible) ;
 *  - toute autre insertion de plus de ~40 caractères d'un coup (extension de navigateur, script)
 *    est bloquée.
 * Le serveur refait ces contrôles : ceci n'est que la première barrière.
 */
export const ChapterGuard = Extension.create<GuardOptions>({
  name: 'chapterGuard',
  addOptions() {
    return { onBlocked: () => {} };
  },
  addProseMirrorPlugins() {
    let internalClipboard = '';
    const { onBlocked } = this.options;
    const remember = (text: string) => {
      internalClipboard = text;
    };
    return [
      new Plugin({
        key,
        props: {
          handleDOMEvents: {
            copy: (view) => {
              const { from, to } = view.state.selection;
              remember(view.state.doc.textBetween(from, to, '\n'));
              return false;
            },
            cut: (view) => {
              const { from, to } = view.state.selection;
              remember(view.state.doc.textBetween(from, to, '\n'));
              return false;
            },
          },
          handlePaste: (_view, event, slice) => {
            const text = slice.content.textBetween(0, slice.content.size, '\n');
            const clip = event.clipboardData?.getData('text/plain') ?? text;
            const norm = (s: string) => s.replace(/\s+/g, ' ').trim();
            if (internalClipboard && norm(clip) === norm(internalClipboard)) return false;
            onBlocked('PASTE_BLOCKED', clip.length);
            return true;
          },
          handleDrop: (_view, _event, slice, moved) => {
            if (moved) return false;
            onBlocked('PASTE_BLOCKED', slice.content.size);
            return true;
          },
        },
        filterTransaction: (tr) => {
          if (!tr.docChanged || isHistory(tr) || tr.getMeta('preventUpdate') || tr.getMeta('booky-allow'))
            return true;
          const ui = tr.getMeta('uiEvent');
          if (ui === 'paste' || ui === 'drop') return true;
          const size = insertedText(tr);
          if (size > WRITING_RULES.maxFreeInsert) {
            onBlocked('INJECTION_BLOCKED', size);
            return false;
          }
          return true;
        },
      }),
    ];
  },
});
