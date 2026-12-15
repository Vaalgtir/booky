/**
 * Opérations d'édition sur le texte brut d'un chapitre.
 * Une opération = à l'instant `t` (ms epoch), à la position `at`, on supprime `del`
 * caractères puis on insère `ins`.
 */
export interface TextOp {
  t: number;
  at: number;
  del: number;
  ins: string;
}

/** Plus petite opération qui transforme `prev` en `next`. Null si identiques. */
export function diffToOp(prev: string, next: string, t: number): TextOp | null {
  if (prev === next) return null;
  let start = 0;
  const minLen = Math.min(prev.length, next.length);
  while (start < minLen && prev.charCodeAt(start) === next.charCodeAt(start)) start++;
  let endPrev = prev.length;
  let endNext = next.length;
  while (
    endPrev > start &&
    endNext > start &&
    prev.charCodeAt(endPrev - 1) === next.charCodeAt(endNext - 1)
  ) {
    endPrev--;
    endNext--;
  }
  return { t, at: start, del: endPrev - start, ins: next.slice(start, endNext) };
}

export interface ApplyResult {
  text: string;
  /** Textes supprimés, dans l'ordre. */
  deleted: string[];
}

export class InvalidOpError extends Error {}

export function applyOp(text: string, op: TextOp): { text: string; deleted: string } {
  if (!Number.isInteger(op.at) || !Number.isInteger(op.del) || op.at < 0 || op.del < 0) {
    throw new InvalidOpError('opération invalide');
  }
  if (op.at + op.del > text.length) throw new InvalidOpError('opération hors du texte');
  const deleted = text.slice(op.at, op.at + op.del);
  return { text: text.slice(0, op.at) + op.ins + text.slice(op.at + op.del), deleted };
}

export function applyOps(text: string, ops: TextOp[]): ApplyResult {
  const deleted: string[] = [];
  let cur = text;
  for (const op of ops) {
    const r = applyOp(cur, op);
    cur = r.text;
    if (r.deleted) deleted.push(r.deleted);
  }
  return { text: cur, deleted };
}

/**
 * Fusionne les frappes consécutives (insertion juste après la précédente, sans suppression)
 * pour alléger le journal. Les temps restent ceux de la première frappe ; `t` de la suivante
 * reste visible dans l'opération suivante non fusionnable.
 */
export function coalesceOps(ops: TextOp[], maxGapMs = 1500): TextOp[] {
  const out: TextOp[] = [];
  for (const op of ops) {
    const last = out[out.length - 1];
    if (
      last &&
      op.del === 0 &&
      last.del === 0 &&
      op.at === last.at + last.ins.length &&
      op.t - last.t <= maxGapMs &&
      last.ins.length < 200
    ) {
      last.ins += op.ins;
      continue;
    }
    out.push({ ...op });
  }
  return out;
}
