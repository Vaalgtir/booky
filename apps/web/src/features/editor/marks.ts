import { Mark, mergeAttributes } from '@tiptap/core';
import type { Node as PMNode } from '@tiptap/pm/model';

declare module '@tiptap/core' {
  interface Commands<ReturnType> {
    uppercase: { toggleUppercase: () => ReturnType };
    comment: {
      setComment: (id: string) => ReturnType;
      unsetCommentEverywhere: (id: string) => ReturnType;
    };
  }
}

/**
 * Majuscules d'affichage : une marque (text-transform), pas une réécriture du texte. Le texte
 * tapé reste tel quel, donc le journal de frappe d'un chapitre n'est pas touché.
 */
export const Uppercase = Mark.create({
  name: 'uppercase',
  parseHTML: () => [{ tag: 'span[data-case="upper"]' }],
  renderHTML: ({ HTMLAttributes }) => [
    'span',
    mergeAttributes(HTMLAttributes, { 'data-case': 'upper', style: 'text-transform: uppercase' }),
    0,
  ],
  addCommands() {
    return {
      toggleUppercase:
        () =>
        ({ commands }) =>
          commands.toggleMark(this.name),
    };
  },
});

/**
 * Ancre d'un commentaire : le passage commenté porte l'id du commentaire. Les commentaires
 * peuvent se chevaucher (excludes vide) et la marque ne s'étend pas quand on tape à sa suite.
 */
export const CommentMark = Mark.create({
  name: 'comment',
  inclusive: false,
  excludes: '',
  addAttributes: () => ({
    id: {
      default: null,
      parseHTML: (el) => el.getAttribute('data-comment-id'),
      renderHTML: (attrs) => ({ 'data-comment-id': attrs.id }),
    },
  }),
  parseHTML: () => [{ tag: 'span[data-comment-id]' }],
  renderHTML: ({ HTMLAttributes }) => [
    'span',
    mergeAttributes(HTMLAttributes, { class: 'comment-anchor' }),
    0,
  ],
  addCommands() {
    return {
      setComment:
        (id) =>
        ({ commands }) =>
          commands.setMark(this.name, { id }),
      unsetCommentEverywhere:
        (id) =>
        ({ tr, state, dispatch }) => {
          const type = state.schema.marks.comment;
          state.doc.descendants((node, pos) => {
            for (const m of node.marks) {
              if (m.type === type && m.attrs.id === id) tr.removeMark(pos, pos + node.nodeSize, m);
            }
          });
          if (dispatch) dispatch(tr);
          return true;
        },
    };
  },
});

/** Premier endroit et texte de chaque commentaire ancré dans le document. */
export function commentAnchors(doc: PMNode) {
  const out = new Map<string, { from: number; to: number; text: string }>();
  doc.descendants((node, pos) => {
    if (!node.isText) return;
    for (const m of node.marks) {
      if (m.type.name !== 'comment' || !m.attrs.id) continue;
      const cur = out.get(m.attrs.id);
      if (!cur) out.set(m.attrs.id, { from: pos, to: pos + node.nodeSize, text: node.text ?? '' });
      else {
        cur.to = pos + node.nodeSize;
        cur.text += node.text ?? '';
      }
    }
  });
  return out;
}

export const FONTS = [
  { label: 'Carlito', value: null },
  { label: 'Georgia', value: 'Georgia, "Times New Roman", serif' },
  { label: 'Palatino', value: '"Palatino Linotype", Palatino, "Book Antiqua", serif' },
  { label: 'Machine à écrire', value: '"Courier Prime", "Courier New", monospace' },
  { label: 'Sans', value: 'Inter, system-ui, sans-serif' },
] as const;

export const SIZES = [
  { label: 'Petit', value: '14px' },
  { label: 'Normal', value: null },
  { label: 'Grand', value: '20px' },
  { label: 'Très grand', value: '26px' },
] as const;

export const HIGHLIGHTS = [
  { label: 'Jaune', value: 'rgba(250, 204, 21, 0.45)' },
  { label: 'Vert', value: 'rgba(74, 222, 128, 0.4)' },
  { label: 'Bleu', value: 'rgba(96, 165, 250, 0.42)' },
  { label: 'Rose', value: 'rgba(244, 114, 182, 0.4)' },
] as const;
