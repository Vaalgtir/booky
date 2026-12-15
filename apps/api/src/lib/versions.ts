import { countWords, diffToOp, docToPlainText } from '@booky/shared';
import type { Document, Prisma, VersionSource } from '@prisma/client';
import { prisma } from '../db';
import { notFound } from './http';

export const AUTO_VERSION_INTERVAL_MS = 5 * 60_000;

type Tx = Prisma.TransactionClient;

/** Fige le contenu courant du document en une version, enfant de la version de tête. */
export async function createVersion(
  tx: Tx,
  doc: Pick<Document, 'id' | 'content' | 'plainText' | 'wordCount' | 'headVersionId'>,
  source: VersionSource,
  label?: string | null,
) {
  const v = await tx.documentVersion.create({
    data: {
      documentId: doc.id,
      parentId: doc.headVersionId,
      content: doc.content as Prisma.InputJsonValue,
      plainText: doc.plainText,
      wordCount: doc.wordCount,
      label: label || null,
      source,
    },
  });
  await tx.document.update({ where: { id: doc.id }, data: { headVersionId: v.id } });
  return v;
}

/** Version automatique si le contenu a changé depuis la tête et que la tête date de plus de 5 min. */
export async function maybeAutoVersion(tx: Tx, doc: Document, now = new Date()) {
  const head = doc.headVersionId
    ? await tx.documentVersion.findUnique({ where: { id: doc.headVersionId } })
    : null;
  if (head && now.getTime() - head.createdAt.getTime() < AUTO_VERSION_INTERVAL_MS) return null;
  if (head && JSON.stringify(head.content) === JSON.stringify(doc.content)) return null;
  return createVersion(tx, doc, head ? 'AUTO' : 'INITIAL');
}

/**
 * Restaure une version : le contenu redevient celui de la version, et une nouvelle version
 * RESTORE (dont le parent est la version restaurée) devient la tête. Rien n'est perdu.
 * Pour un chapitre, l'opération est inscrite au journal de frappe (événement RESTORE).
 */
export async function restoreVersion(docId: string, versionId: string) {
  return prisma.$transaction(async (tx) => {
    const doc = await tx.document.findUniqueOrThrow({ where: { id: docId } });
    const version = await tx.documentVersion.findFirst({ where: { id: versionId, documentId: docId } });
    if (!version) throw notFound('Version introuvable');
    // On garde l'état actuel avant de restaurer.
    await maybeAutoVersion(tx, doc, new Date(0x7fffffffffff));
    const fresh = await tx.document.findUniqueOrThrow({ where: { id: docId } });
    const plainText = doc.type === 'TEXT' ? docToPlainText(version.content) : version.plainText;
    const now = Date.now();
    if (doc.kind === 'CHAPTER') {
      const op = diffToOp(fresh.plainText, plainText, now);
      if (op) {
        await tx.writingEvent.create({
          data: {
            documentId: docId,
            kind: 'RESTORE',
            ops: [op] as unknown as Prisma.InputJsonValue,
            deleted: [fresh.plainText.slice(op.at, op.at + op.del)],
            charsAdded: op.ins.length,
            charsRemoved: op.del,
            size: op.ins.length,
          },
        });
      }
    }
    const updated = await tx.document.update({
      where: { id: docId },
      data: {
        content: version.content as Prisma.InputJsonValue,
        plainText,
        wordCount: countWords(plainText),
        rev: { increment: 1 },
      },
    });
    const v = await tx.documentVersion.create({
      data: {
        documentId: docId,
        parentId: version.id,
        content: version.content as Prisma.InputJsonValue,
        plainText,
        wordCount: updated.wordCount,
        label: version.label ? `Restauration de « ${version.label} »` : 'Restauration',
        source: 'RESTORE',
      },
    });
    return tx.document.update({ where: { id: docId }, data: { headVersionId: v.id } });
  });
}
