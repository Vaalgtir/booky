import { diffWordsWithSpace } from 'diff';
import { countWords } from './plaintext';
import { applyOp, InvalidOpError, type TextOp } from './textops';
import type { ProofDTO, ProofVerifyDTO } from './types';
import { WRITING_RULES } from './writing';

/*
 * Logique pure de la preuve d'écriture, partagée par l'API et par la démo (qui tourne
 * entièrement dans le navigateur) : mêmes règles, mêmes empreintes, mêmes statistiques.
 */

/** Diff compact d'un instantané : nombre = caractères gardés, ['+', texte], ['-', longueur]. */
export type SnapDiff = (number | ['+', string] | ['-', number])[];

/** `diffWordsWithSpace` et non `diffWords`, qui perd des espaces et rend le diff irréversible. */
export function makeDiff(prev: string, next: string): SnapDiff {
  const out: SnapDiff = [];
  for (const part of diffWordsWithSpace(prev, next)) {
    if (part.added) out.push(['+', part.value]);
    else if (part.removed) out.push(['-', part.value.length]);
    else out.push(part.value.length);
  }
  return out;
}

export function applyDiff(prev: string, diff: SnapDiff): string {
  let i = 0;
  let out = '';
  for (const d of diff) {
    if (typeof d === 'number') {
      out += prev.slice(i, i + d);
      i += d;
    } else if (d[0] === '+') out += d[1];
    else i += d[1];
  }
  return out;
}

/** Fonction de hachage SHA-256 (hexadécimal) fournie par chaque côté. */
export type Sha256 = (input: string) => string;

export const genesisHash = (sha: Sha256, docId: string) => sha(`booky:${docId}`);

export const snapshotHash = (sha: Sha256, prevHash: string, tsIso: string, diff: SnapDiff) =>
  sha(`${prevHash}|${tsIso}|${JSON.stringify(diff)}`);

/** Temps de frappe active : somme des écarts entre frappes inférieurs à 30 s. */
export function activeMsOf(times: number[]) {
  let ms = 0;
  for (let i = 1; i < times.length; i++) {
    const gap = times[i] - times[i - 1];
    if (gap > 0 && gap < 30_000) ms += gap;
  }
  return ms;
}

/** Refus d'une sauvegarde de chapitre, traduit en erreur HTTP par l'appelant. */
export class WritingRuleError extends Error {
  constructor(
    public status: number,
    public code: 'PASTE_REJECTED' | 'TOO_FAST' | 'DESYNC',
    message: string,
    public details?: Record<string, unknown>,
  ) {
    super(message);
  }
}

export interface ChapterReplayInput {
  /** Texte brut enregistré avant cette sauvegarde. */
  text: string;
  /** Texte brut de la nouvelle version envoyée. */
  plainText: string;
  ops: TextOp[];
  /** Passages supprimés récemment (fenêtre `recentDeletionWindowMs`), recollables. */
  recentDeleted: string[];
  lastWriteAt: number | null;
  now: number;
}

/**
 * Contrôle d'une sauvegarde de chapitre. On ne fait pas confiance au navigateur :
 *  1. le journal rejoué sur le texte enregistré doit donner exactement le nouveau texte ;
 *  2. une insertion de plus de `maxFreeInsert` caractères n'est acceptée que si ce texte
 *     était déjà dans le chapitre (copier/couper-coller interne, annuler) ;
 *  3. le volume tapé doit rester compatible avec une vitesse de frappe humaine.
 */
export function replayChapterOps(input: ChapterReplayInput) {
  const ops = input.ops.map((o) => ({ ...o })).sort((a, b) => a.t - b.t);
  // Les horloges des navigateurs dérivent : on recale le lot sur l'heure de référence.
  if (ops.length) {
    const offset = input.now - (ops[ops.length - 1] as TextOp).t;
    if (Math.abs(offset) > 5_000) for (const op of ops) op.t += offset;
  }

  let text = input.text;
  const deleted: string[] = [];
  let typed = 0;
  let added = 0;
  let removed = 0;
  for (const op of ops) {
    if (op.ins.length > WRITING_RULES.maxFreeInsert) {
      const known =
        text.includes(op.ins) || [...input.recentDeleted, ...deleted].some((d) => d.includes(op.ins));
      if (!known) {
        throw new WritingRuleError(
          422,
          'PASTE_REJECTED',
          'Ce texte n’a pas été tapé dans le chapitre : le collage est désactivé ici.',
          { size: op.ins.length },
        );
      }
    } else {
      typed += op.ins.length;
    }
    try {
      const r = applyOp(text, op);
      text = r.text;
      if (r.deleted) deleted.push(r.deleted);
    } catch (e) {
      if (e instanceof InvalidOpError)
        throw new WritingRuleError(409, 'DESYNC', 'Journal de frappe incohérent');
      throw e;
    }
    added += op.ins.length;
    removed += op.del;
  }
  if (text !== input.plainText) {
    throw new WritingRuleError(409, 'DESYNC', 'Le texte ne correspond pas au journal de frappe');
  }

  const elapsedMs = input.lastWriteAt ? Math.min(input.now - input.lastWriteAt, 60_000) : 60_000;
  const allowed = (WRITING_RULES.maxCharsPerSecond * elapsedMs) / 1000 + WRITING_RULES.burstAllowance;
  if (typed > allowed) {
    throw new WritingRuleError(422, 'TOO_FAST', 'Vitesse de frappe impossible pour un humain', {
      typed,
      allowed,
    });
  }
  return { ops, deleted, added, removed, wordCount: countWords(input.plainText) };
}

export interface ProofEventRecord {
  t: number;
  kind: string;
  ops: TextOp[];
  size: number;
}

export interface ProofSnapshotRecord {
  seq: number;
  ts: string;
  plainText: string;
  diff: SnapDiff;
  charsAdded: number;
  charsRemoved: number;
  activeMs: number;
  prevHash: string;
  hash: string;
}

/** Statistiques et relecture d'un chapitre ; événements et instantanés triés dans l'ordre. */
export function buildProof(
  doc: { id: string; title: string; wordCount: number },
  events: ProofEventRecord[],
  snapshots: ProofSnapshotRecord[],
): ProofDTO {
  const typing = events.filter((e) => e.kind === 'TYPING');
  const times = typing.flatMap((e) => e.ops.map((o) => o.t)).sort((a, b) => a - b);
  let sessions = times.length ? 1 : 0;
  for (let i = 1; i < times.length; i++) if (times[i] - times[i - 1] > 30 * 60_000) sessions++;
  const perMinute = new Map<number, number>();
  for (const e of typing)
    for (const o of e.ops) {
      const m = Math.floor(o.t / 60_000) * 60_000;
      perMinute.set(m, (perMinute.get(m) ?? 0) + o.ins.length);
    }
  return {
    documentId: doc.id,
    title: doc.title,
    baseText: '',
    events: events.filter((e) => e.ops.length > 0 || e.kind !== 'TYPING'),
    snapshots: snapshots.map((s) => ({
      seq: s.seq,
      ts: s.ts,
      charsAdded: s.charsAdded,
      charsRemoved: s.charsRemoved,
      activeMs: s.activeMs,
      hash: s.hash,
    })),
    stats: {
      activeMs: activeMsOf(times),
      sessions,
      snapshots: snapshots.length,
      blockedPastes: events.filter((e) => e.kind === 'PASTE_BLOCKED').length,
      blockedInjections: events.filter((e) => e.kind === 'INJECTION_BLOCKED').length,
      charsTyped: typing.reduce((s, e) => s + e.ops.reduce((a, o) => a + o.ins.length, 0), 0),
      words: doc.wordCount,
      firstAt: times.length ? new Date(times[0] as number).toISOString() : null,
      lastAt: times.length ? new Date(times[times.length - 1] as number).toISOString() : null,
      perMinute: [...perMinute.entries()]
        .sort((a, b) => a[0] - b[0])
        .map(([m, chars]) => ({ minute: new Date(m).toISOString(), chars })),
    },
    chainHead: snapshots.length ? (snapshots[snapshots.length - 1] as ProofSnapshotRecord).hash : null,
  };
}

/** Recalcule la chaîne d'instantanés et rejoue tout le journal. */
export function verifyProofChain(
  sha: Sha256,
  doc: { id: string; plainText: string },
  events: { ops: TextOp[] }[],
  snapshots: ProofSnapshotRecord[],
): ProofVerifyDTO {
  const problems: string[] = [];
  let prevHash = genesisHash(sha, doc.id);
  let prevText = '';
  for (const s of snapshots) {
    if (s.prevHash !== prevHash) problems.push(`Instantané ${s.seq} : maillon précédent modifié`);
    if (snapshotHash(sha, prevHash, s.ts, s.diff) !== s.hash)
      problems.push(`Instantané ${s.seq} : empreinte invalide`);
    if (applyDiff(prevText, s.diff) !== s.plainText) problems.push(`Instantané ${s.seq} : contenu modifié`);
    prevHash = s.hash;
    prevText = s.plainText;
  }
  let text = '';
  try {
    for (const e of events) for (const op of e.ops) text = applyOp(text, op).text;
    if (text !== doc.plainText) problems.push('Le journal de frappe ne redonne pas le texte actuel');
  } catch {
    problems.push('Journal de frappe illisible');
  }
  return {
    ok: problems.length === 0,
    checkedSnapshots: snapshots.length,
    problems,
    chainHead: snapshots.length ? (snapshots[snapshots.length - 1] as ProofSnapshotRecord).hash : null,
  };
}
