/**
 * Texte brut d'un document TipTap (JSON ProseMirror).
 * Même fonction côté navigateur et côté serveur : c'est sur ce texte que le
 * journal de frappe est rejoué et vérifié, il doit donc être identique des deux côtés.
 * Règle : chaque bloc de texte (paragraphe, titre…) devient une ligne, les blocs sont
 * séparés par « \n », un retour à la ligne forcé (hardBreak) vaut aussi « \n ».
 */
export interface PMNode {
  type: string;
  text?: string;
  content?: PMNode[];
  attrs?: Record<string, unknown>;
  marks?: unknown[];
}

function isTextblock(node: PMNode): boolean {
  if (!node.content || node.content.length === 0) {
    return node.type === 'paragraph' || node.type === 'heading' || node.type === 'codeBlock';
  }
  return node.content.every((c) => c.type === 'text' || c.type === 'hardBreak');
}

function collect(node: PMNode, out: string[]): void {
  if (node.type === 'text') return;
  if (isTextblock(node)) {
    let line = '';
    for (const child of node.content ?? []) {
      if (child.type === 'text') line += child.text ?? '';
      else if (child.type === 'hardBreak') line += '\n';
    }
    out.push(line);
    return;
  }
  for (const child of node.content ?? []) collect(child, out);
}

export function docToPlainText(doc: unknown): string {
  if (!doc || typeof doc !== 'object') return '';
  const out: string[] = [];
  collect(doc as PMNode, out);
  return out.join('\n');
}

export function countWords(text: string): number {
  const m = text.match(/[\p{L}\p{N}’'-]+/gu);
  return m ? m.length : 0;
}

/** Document TipTap à partir d'un texte brut (un paragraphe par ligne). */
export function plainTextToDoc(text: string): PMNode {
  return {
    type: 'doc',
    content: text
      .split('\n')
      .map((line) =>
        line ? { type: 'paragraph', content: [{ type: 'text', text: line }] } : { type: 'paragraph' },
      ),
  };
}
