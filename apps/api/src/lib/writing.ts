import { createHash } from 'node:crypto';
import {
  activeMsOf,
  buildProof,
  docToPlainText,
  genesisHash as genesisHashWith,
  makeDiff,
  type ProofDTO,
  type ProofSnapshotRecord,
  type ProofVerifyDTO,
  replayChapterOps,
  type SnapDiff,
  snapshotHash as snapshotHashWith,
  type TextOp,
  verifyProofChain,
  WRITING_RULES,
  WritingRuleError,
} from '@booky/shared';
import type { Document, Prisma, WritingSnapshot } from '@prisma/client';
import { prisma } from '../db';
import { HttpError } from './http';

export { applyDiff, makeDiff, type SnapDiff } from '@booky/shared';

const sha256 = (input: string) => createHash('sha256').update(input).digest('hex');
export const genesisHash = (docId: string) => genesisHashWith(sha256, docId);
export const snapshotHash = (prevHash: string, ts: Date, diff: SnapDiff) =>
  snapshotHashWith(sha256, prevHash, ts.toISOString(), diff);

type Tx = Prisma.TransactionClient;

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

/** Contrôle serveur d'une sauvegarde de chapitre (règles : `replayChapterOps`). */
export async function checkChapterSave(doc: Document, input: ChapterSaveInput, now: Date) {
  const plainText = docToPlainText(input.content);
  const recent = await prisma.writingEvent.findMany({
    where: {
      documentId: doc.id,
      ts: { gte: new Date(now.getTime() - WRITING_RULES.recentDeletionWindowMs) },
    },
    select: { deleted: true },
  });
  try {
    const r = replayChapterOps({
      text: doc.plainText,
      plainText,
      ops: input.ops,
      recentDeleted: recent.flatMap((e) => (e.deleted as string[]) ?? []),
      lastWriteAt: doc.lastWriteAt?.getTime() ?? null,
      now: now.getTime(),
    });
    return { plainText, ...r };
  } catch (e) {
    if (e instanceof WritingRuleError) throw new HttpError(e.status, e.code, e.message, e.details);
    throw e;
  }
}

export async function recordRejected(docId: string, kind: 'INJECTION_BLOCKED', size: number) {
  await prisma.writingEvent.create({ data: { documentId: docId, kind, size } });
}

export const toSnapshotRecord = (s: WritingSnapshot): ProofSnapshotRecord => ({
  seq: s.seq,
  ts: s.ts.toISOString(),
  plainText: s.plainText,
  diff: s.diff as unknown as SnapDiff,
  charsAdded: s.charsAdded,
  charsRemoved: s.charsRemoved,
  activeMs: s.activeMs,
  prevHash: s.prevHash,
  hash: s.hash,
});

export async function getProof(doc: Document): Promise<ProofDTO> {
  const [events, snapshots] = await Promise.all([
    prisma.writingEvent.findMany({ where: { documentId: doc.id }, orderBy: [{ ts: 'asc' }, { id: 'asc' }] }),
    prisma.writingSnapshot.findMany({ where: { documentId: doc.id }, orderBy: { seq: 'asc' } }),
  ]);
  return buildProof(
    doc,
    events.map((e) => ({
      t: e.ts.getTime(),
      kind: e.kind,
      ops: (e.ops as unknown as TextOp[]) ?? [],
      size: e.size,
    })),
    snapshots.map(toSnapshotRecord),
  );
}

/** Recalcule la chaîne d'instantanés et rejoue tout le journal. */
export async function verifyProof(doc: Document): Promise<ProofVerifyDTO> {
  const [snapshots, events] = await Promise.all([
    prisma.writingSnapshot.findMany({ where: { documentId: doc.id }, orderBy: { seq: 'asc' } }),
    prisma.writingEvent.findMany({
      where: { documentId: doc.id },
      orderBy: [{ ts: 'asc' }, { id: 'asc' }],
      select: { ops: true },
    }),
  ]);
  return verifyProofChain(
    sha256,
    doc,
    events.map((e) => ({ ops: (e.ops as unknown as TextOp[]) ?? [] })),
    snapshots.map(toSnapshotRecord),
  );
}
