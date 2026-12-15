import { createHash } from 'node:crypto';
import {
  applyOp,
  countWords,
  docToPlainText,
  InvalidOpError,
  type ProofDTO,
  type ProofVerifyDTO,
  type TextOp,
  WRITING_RULES,
} from '@booky/shared';
import type { Document, Prisma } from '@prisma/client';
import { diffWordsWithSpace } from 'diff';
import { prisma } from '../db';
import { HttpError } from './http';

/** Diff compact d'un instantané : nombre = caractères gardés, ['+', texte], ['-', longueur]. */
export type SnapDiff = (number | ['+', string] | ['-', number])[];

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

export const genesisHash = (docId: string) => createHash('sha256').update(`booky:${docId}`).digest('hex');

export function snapshotHash(prevHash: string, ts: Date, diff: SnapDiff) {
  return createHash('sha256')
    .update(`${prevHash}|${ts.toISOString()}|${JSON.stringify(diff)}`)
    .digest('hex');
}

type Tx = Prisma.TransactionClient;

/** Temps de frappe active : somme des écarts entre frappes inférieurs à 30 s. */
function activeMsOf(times: number[]) {
  let ms = 0;
  for (let i = 1; i < times.length; i++) {
    const gap = times[i] - times[i - 1];
    if (gap > 0 && gap < 30_000) ms += gap;
  }
  return ms;
}

/** Sérialise les écritures de la chaîne d'un document jusqu'à la fin de la transaction. */
export async function lockChain(tx: Tx, docId: string) {
  await tx.$executeRaw`SELECT pg_advisory_xact_lock(hashtext(${docId}))`;
}

export async function createSnapshot(tx: Tx, docId: string, plainText: string, ts: Date) {
  await lockChain(tx, docId);
  const last = await tx.writingSnapshot.findFirst({ where: { documentId: docId }, orderBy: { seq: 'desc' } });
  const prevText = last?.plainText ?? '';
  if (last && prevText === plainText) return null;
  const since = last?.ts ?? new Date(0);
  const events = await tx.writingEvent.findMany({
    where: { documentId: docId, ts: { gt: since, lte: ts } },
    select: { ops: true, charsAdded: true, charsRemoved: true },
  });
  const times = events.flatMap((e) => (e.ops as unknown as TextOp[]).map((o) => o.t)).sort((a, b) => a - b);
  const diff = makeDiff(prevText, plainText);
  const prevHash = last?.hash ?? genesisHash(docId);
  return tx.writingSnapshot.create({
    data: {
      documentId: docId,
      seq: (last?.seq ?? 0) + 1,
      ts,
      plainText,
      diff: diff as unknown as Prisma.InputJsonValue,
      charsAdded: events.reduce((s, e) => s + e.charsAdded, 0),
      charsRemoved: events.reduce((s, e) => s + e.charsRemoved, 0),
      activeMs: activeMsOf(times),
      prevHash,
      hash: snapshotHash(prevHash, ts, diff),
    },
  });
}

export async function maybeSnapshot(tx: Tx, doc: Pick<Document, 'id'>, plainText: string, now: Date) {
  await lockChain(tx, doc.id);
  const last = await tx.writingSnapshot.findFirst({
    where: { documentId: doc.id },
    orderBy: { seq: 'desc' },
    select: { ts: true },
  });
  if (last && now.getTime() - last.ts.getTime() < WRITING_RULES.snapshotIntervalMs) return null;
  return createSnapshot(tx, doc.id, plainText, now);
}

export interface ChapterSaveInput {
  content: unknown;
  ops: TextOp[];
  blocked: { t: number; kind: 'PASTE_BLOCKED' | 'INJECTION_BLOCKED'; size: number }[];
}

/**
 * Contrôle serveur d'une sauvegarde de chapitre. On ne fait pas confiance au navigateur :
 *  1. le journal rejoué sur le texte enregistré doit donner exactement le nouveau texte ;
 *  2. une insertion de plus de `maxFreeInsert` caractères n'est acceptée que si ce texte
 *     était déjà dans le chapitre (copier/couper-coller interne, annuler) ;
 *  3. le volume tapé doit rester compatible avec une vitesse de frappe humaine.
 * Renvoie le texte brut et les données d'événement à enregistrer.
 */
export async function checkChapterSave(doc: Document, input: ChapterSaveInput, now: Date) {
  const plainText = docToPlainText(input.content);
  const ops = [...input.ops].sort((a, b) => a.t - b.t);

  // Les horloges des navigateurs dérivent : on recale le lot sur l'heure du serveur.
  if (ops.length) {
    const offset = now.getTime() - ops[ops.length - 1].t;
    if (Math.abs(offset) > 5_000) for (const op of ops) op.t += offset;
  }

  const recent = await prisma.writingEvent.findMany({
    where: {
      documentId: doc.id,
      ts: { gte: new Date(now.getTime() - WRITING_RULES.recentDeletionWindowMs) },
    },
    select: { deleted: true },
  });
  const recentDeleted: string[] = recent.flatMap((e) => (e.deleted as string[]) ?? []);

  let text = doc.plainText;
  const deleted: string[] = [];
  let typed = 0;
  let added = 0;
  let removed = 0;
  for (const op of ops) {
    if (op.ins.length > WRITING_RULES.maxFreeInsert) {
      const known = text.includes(op.ins) || [...recentDeleted, ...deleted].some((d) => d.includes(op.ins));
      if (!known) {
        throw new HttpError(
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
      if (e instanceof InvalidOpError) throw new HttpError(409, 'DESYNC', 'Journal de frappe incohérent');
      throw e;
    }
    added += op.ins.length;
    removed += op.del;
  }
  if (text !== plainText) {
    throw new HttpError(409, 'DESYNC', 'Le texte ne correspond pas au journal de frappe');
  }

  const elapsedMs = doc.lastWriteAt ? Math.min(now.getTime() - doc.lastWriteAt.getTime(), 60_000) : 60_000;
  const allowed = (WRITING_RULES.maxCharsPerSecond * elapsedMs) / 1000 + WRITING_RULES.burstAllowance;
  if (typed > allowed) {
    throw new HttpError(422, 'TOO_FAST', 'Vitesse de frappe impossible pour un humain', { typed, allowed });
  }

  return { plainText, ops, deleted, added, removed, wordCount: countWords(plainText) };
}

export async function recordRejected(docId: string, kind: 'INJECTION_BLOCKED', size: number) {
  await prisma.writingEvent.create({ data: { documentId: docId, kind, size } });
}

export async function getProof(doc: Document): Promise<ProofDTO> {
  const [events, snapshots] = await Promise.all([
    prisma.writingEvent.findMany({ where: { documentId: doc.id }, orderBy: [{ ts: 'asc' }, { id: 'asc' }] }),
    prisma.writingSnapshot.findMany({ where: { documentId: doc.id }, orderBy: { seq: 'asc' } }),
  ]);
  const evs = events.map((e) => ({
    t: e.ts.getTime(),
    kind: e.kind,
    ops: (e.ops as unknown as TextOp[]) ?? [],
    size: e.size,
  }));
  const typing = evs.filter((e) => e.kind === 'TYPING');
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
    events: evs.filter((e) => e.ops.length > 0 || e.kind !== 'TYPING'),
    snapshots: snapshots.map((s) => ({
      seq: s.seq,
      ts: s.ts.toISOString(),
      charsAdded: s.charsAdded,
      charsRemoved: s.charsRemoved,
      activeMs: s.activeMs,
      hash: s.hash,
    })),
    stats: {
      activeMs: activeMsOf(times),
      sessions,
      snapshots: snapshots.length,
      blockedPastes: evs.filter((e) => e.kind === 'PASTE_BLOCKED').length,
      blockedInjections: evs.filter((e) => e.kind === 'INJECTION_BLOCKED').length,
      charsTyped: typing.reduce((s, e) => s + e.ops.reduce((a, o) => a + o.ins.length, 0), 0),
      words: doc.wordCount,
      firstAt: times.length ? new Date(times[0]).toISOString() : null,
      lastAt: times.length ? new Date(times[times.length - 1]).toISOString() : null,
      perMinute: [...perMinute.entries()]
        .sort((a, b) => a[0] - b[0])
        .map(([m, chars]) => ({ minute: new Date(m).toISOString(), chars })),
    },
    chainHead: snapshots.length ? snapshots[snapshots.length - 1].hash : null,
  };
}

/** Recalcule la chaîne d'instantanés et rejoue tout le journal. */
export async function verifyProof(doc: Document): Promise<ProofVerifyDTO> {
  const problems: string[] = [];
  const snapshots = await prisma.writingSnapshot.findMany({
    where: { documentId: doc.id },
    orderBy: { seq: 'asc' },
  });
  let prevHash = genesisHash(doc.id);
  let prevText = '';
  for (const s of snapshots) {
    const diff = s.diff as unknown as SnapDiff;
    if (s.prevHash !== prevHash) problems.push(`Instantané ${s.seq} : maillon précédent modifié`);
    if (snapshotHash(prevHash, s.ts, diff) !== s.hash)
      problems.push(`Instantané ${s.seq} : empreinte invalide`);
    if (applyDiff(prevText, diff) !== s.plainText) problems.push(`Instantané ${s.seq} : contenu modifié`);
    prevHash = s.hash;
    prevText = s.plainText;
  }
  const events = await prisma.writingEvent.findMany({
    where: { documentId: doc.id },
    orderBy: [{ ts: 'asc' }, { id: 'asc' }],
    select: { ops: true },
  });
  let text = '';
  try {
    for (const e of events) for (const op of e.ops as unknown as TextOp[]) text = applyOp(text, op).text;
    if (text !== doc.plainText) problems.push('Le journal de frappe ne redonne pas le texte actuel');
  } catch {
    problems.push('Journal de frappe illisible');
  }
  return {
    ok: problems.length === 0,
    checkedSnapshots: snapshots.length,
    problems,
    chainHead: snapshots.at(-1)?.hash ?? null,
  };
}
