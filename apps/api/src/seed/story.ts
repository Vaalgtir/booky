import { applyOps, coalesceOps, countWords, plainTextToDoc, type TextOp, WRITING_RULES } from '@booky/shared';
import type { Prisma } from '@prisma/client';
import { createProjectWithFolders } from '../lib/projects';
import { createVersion } from '../lib/versions';
import { genesisHash, makeDiff, snapshotHash } from '../lib/writing';
import { CHAPTERS, CHARACTERS, type LaneKey, NODES, RESEARCH, STORYLINES } from './story-content';

type Tx = Prisma.TransactionClient;

/** Générateur pseudo-aléatoire déterministe (la démo est toujours la même). */
function rng(seed: number) {
  let s = seed >>> 0;
  return () => {
    s = (s + 0x6d2b79f5) >>> 0;
    let t = s;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/**
 * Simule la frappe humaine d'un texte : délais variables, pauses sur la ponctuation et
 * entre les paragraphes, quelques fautes corrigées, plusieurs séances. Renvoie le journal.
 */
export function simulateTyping(text: string, start: number, seed: number): TextOp[] {
  const r = rng(seed);
  const ops: TextOp[] = [];
  let t = start;
  let pos = 0;
  const neighbours = 'azertyuiopqsdfghjklmwxcvbn';
  for (let i = 0; i < text.length; i++) {
    const ch = text[i];
    t += 110 + Math.floor(r() * 210);
    if (',;:'.includes(ch)) t += 250 + r() * 500;
    if ('.!?'.includes(ch)) t += 500 + r() * 1200;
    if (ch === '\n') {
      t += 4000 + r() * 9000;
      // Une pause café de temps en temps : nouvelle séance.
      if (r() < 0.25) t += 3 * 3_600_000 + r() * 20 * 3_600_000;
    }
    if (/\p{L}/u.test(ch) && r() < 0.025) {
      const wrong = neighbours[Math.floor(r() * neighbours.length)];
      ops.push({ t, at: pos, del: 0, ins: wrong });
      t += 300 + r() * 500;
      ops.push({ t, at: pos, del: 1, ins: '' });
      t += 120 + r() * 200;
    }
    ops.push({ t, at: pos, del: 0, ins: ch });
    pos++;
  }
  return ops;
}

/** Écrit le journal et les instantanés chaînés d'un chapitre « tapé » par simulateTyping. */
async function writeProof(tx: Tx, documentId: string, ops: TextOp[]) {
  const coalesced = coalesceOps(ops);
  // Un lot d'événements toutes les ~2 s de frappe.
  const events: { ts: Date; ops: TextOp[] }[] = [];
  for (const op of coalesced) {
    const last = events[events.length - 1];
    if (last && op.t - last.ops[0].t < 2000) last.ops.push(op);
    else events.push({ ts: new Date(op.t), ops: [op] });
  }
  let text = '';
  let prevHash = genesisHash(documentId);
  let prevSnapText = '';
  let lastSnapT = 0;
  let seq = 0;
  let pendingAdded = 0;
  let pendingRemoved = 0;
  let pendingTimes: number[] = [];
  const snaps: Prisma.WritingSnapshotCreateManyInput[] = [];
  const evRows: Prisma.WritingEventCreateManyInput[] = [];
  const flush = (ts: Date) => {
    if (text === prevSnapText) return;
    const diff = makeDiff(prevSnapText, text);
    const hash = snapshotHash(prevHash, ts, diff);
    let active = 0;
    for (let i = 1; i < pendingTimes.length; i++) {
      const g = pendingTimes[i] - pendingTimes[i - 1];
      if (g > 0 && g < 30_000) active += g;
    }
    snaps.push({
      documentId,
      seq: ++seq,
      ts,
      plainText: text,
      diff: diff as unknown as Prisma.InputJsonValue,
      charsAdded: pendingAdded,
      charsRemoved: pendingRemoved,
      activeMs: active,
      prevHash,
      hash,
    });
    prevHash = hash;
    prevSnapText = text;
    lastSnapT = ts.getTime();
    pendingAdded = 0;
    pendingRemoved = 0;
    pendingTimes = [];
  };
  for (const ev of events) {
    const deleted: string[] = [];
    let added = 0;
    let removed = 0;
    for (const op of ev.ops) {
      if (op.del) deleted.push(text.slice(op.at, op.at + op.del));
      text = text.slice(0, op.at) + op.ins + text.slice(op.at + op.del);
      added += op.ins.length;
      removed += op.del;
      pendingTimes.push(op.t);
    }
    const ts = new Date(ev.ops[ev.ops.length - 1].t);
    evRows.push({
      documentId,
      ts,
      kind: 'TYPING',
      ops: ev.ops as unknown as Prisma.InputJsonValue,
      deleted,
      charsAdded: added,
      charsRemoved: removed,
    });
    pendingAdded += added;
    pendingRemoved += removed;
    if (ts.getTime() - lastSnapT >= WRITING_RULES.snapshotIntervalMs) flush(ts);
  }
  if (events.length) flush(new Date(events[events.length - 1].ops.at(-1)!.t + 1000));
  await tx.writingEvent.createMany({ data: evRows });
  await tx.writingSnapshot.createMany({ data: snaps });
  return text;
}

const doc = (text: string) => plainTextToDoc(text) as unknown as Prisma.InputJsonValue;

export async function seedStory(tx: Tx, ownerId: string, opts: { isDemo: boolean }) {
  const { project, folders } = await createProjectWithFolders(
    tx,
    ownerId,
    'Le Phare d’Ys',
    'Un village breton, un phare qui ne s’allume plus, une lettre cachée sous un plancher.',
    opts.isDemo,
  );

  // Fiches personnages
  const characterDocs: Partial<Record<LaneKey, string>> = {};
  for (const [i, s] of STORYLINES.entries()) {
    const text = CHARACTERS[s.key];
    const d = await tx.document.create({
      data: {
        projectId: project.id,
        folderId: folders.CHARACTERS.id,
        title: s.name,
        kind: 'NOTE',
        content: doc(text),
        plainText: text,
        wordCount: countWords(text),
        position: i,
      },
    });
    await createVersion(tx, d, 'INITIAL', 'Création');
    characterDocs[s.key] = d.id;
  }

  // Lignes de narration
  const lanes: Partial<Record<LaneKey, string>> = {};
  for (const [i, s] of STORYLINES.entries()) {
    const sl = await tx.storyline.create({
      data: {
        projectId: project.id,
        name: s.name,
        color: s.color,
        position: i,
        characterDocId: characterDocs[s.key],
      },
    });
    lanes[s.key] = sl.id;
  }

  // Recherches
  const researchFolders: Record<string, string> = {};
  for (const [fi, group] of RESEARCH.entries()) {
    const f = await tx.folder.create({
      data: { projectId: project.id, parentId: folders.RESEARCH.id, name: group.folder, position: fi },
    });
    researchFolders[group.folder] = f.id;
    for (const [ni, n] of group.notes.entries()) {
      const d = await tx.document.create({
        data: {
          projectId: project.id,
          folderId: f.id,
          title: n.title,
          kind: 'NOTE',
          content: doc(n.text),
          plainText: n.text,
          wordCount: countWords(n.text),
          position: ni,
        },
      });
      await createVersion(tx, d, 'INITIAL', 'Création');
    }
  }
  // Un schéma : le plan du port
  const plan = await tx.document.create({
    data: {
      projectId: project.id,
      folderId: researchFolders['Phares du Finistère'],
      title: 'Plan du port',
      type: 'DRAWING',
      kind: 'NOTE',
      content: drawingOfPort() as unknown as Prisma.InputJsonValue,
      plainText: 'Café\nQuai nord\nPhare de l’île',
      wordCount: 5,
      position: 9,
    },
  });
  await createVersion(tx, plan, 'INITIAL', 'Création');

  // Scènes, et chapitres écrits « à la main »
  const day = 86_400_000;
  let chapterStart = Date.now() - 12 * day;
  let chapterPos = 0;
  for (const [i, n] of NODES.entries()) {
    let chapterDocId: string | null = null;
    if (n.chapter) {
      const finalText = CHAPTERS[n.chapter];
      const d = await tx.document.create({
        data: {
          projectId: project.id,
          folderId: folders.CHAPTERS.id,
          title: n.title,
          kind: 'CHAPTER',
          content: doc(''),
          position: chapterPos++,
        },
      });
      const ops = simulateTyping(finalText, chapterStart, 1000 + i);
      const typed = await writeProof(tx, d.id, ops);
      chapterStart = ops[ops.length - 1].t + 2 * day;
      const updated = await tx.document.update({
        where: { id: d.id },
        data: {
          content: doc(typed),
          plainText: typed,
          wordCount: countWords(typed),
          lastWriteAt: new Date(ops[ops.length - 1].t),
          rev: 1,
        },
      });
      // Deux versions automatiques en cours d'écriture, pour que l'historique ait de quoi comparer.
      let head: string | null = null;
      for (const frac of [0.35, 0.7]) {
        const upto = ops.slice(0, Math.floor(ops.length * frac));
        const partial = applyOps('', upto).text;
        const v: { id: string } = await tx.documentVersion.create({
          data: {
            documentId: d.id,
            parentId: head,
            content: doc(partial),
            plainText: partial,
            wordCount: countWords(partial),
            source: 'AUTO',
            createdAt: new Date(upto[upto.length - 1].t),
          },
        });
        head = v.id;
      }
      await createVersion(tx, { ...updated, headVersionId: head }, 'MANUAL', 'Premier jet');
      chapterDocId = d.id;
    }
    await tx.storyNode.create({
      data: {
        projectId: project.id,
        title: n.title,
        summary: n.summary,
        time: n.time,
        timeLabel: n.timeLabel,
        chapterDocId,
        researchFolderId: n.key === 'phare' ? researchFolders['Phares du Finistère'] : null,
        lanes: {
          create: Object.entries(n.lanes).map(([k, action]) => ({
            storylineId: lanes[k as LaneKey]!,
            action: action ?? '',
          })),
        },
      },
    });
  }
  return project;
}

function drawingOfPort() {
  const base = {
    angle: 0,
    strokeColor: '#1e1e1e',
    backgroundColor: 'transparent',
    fillStyle: 'solid',
    strokeWidth: 2,
    strokeStyle: 'solid',
    roughness: 1,
    opacity: 100,
    groupIds: [],
    frameId: null,
    roundness: null,
    seed: 1,
    version: 1,
    versionNonce: 1,
    isDeleted: false,
    boundElements: null,
    updated: 1,
    link: null,
    locked: false,
  };
  const rect = (id: string, x: number, y: number, width: number, height: number) => ({
    ...base,
    id,
    type: 'rectangle',
    x,
    y,
    width,
    height,
    roundness: { type: 3 },
  });
  const text = (id: string, x: number, y: number, t: string) => ({
    ...base,
    id,
    type: 'text',
    x,
    y,
    width: t.length * 11,
    height: 25,
    text: t,
    originalText: t,
    fontSize: 20,
    fontFamily: 5,
    textAlign: 'left',
    verticalAlign: 'top',
    containerId: null,
    autoResize: true,
    lineHeight: 1.25,
  });
  return {
    elements: [
      rect('cafe', 40, 40, 160, 90),
      text('cafe-t', 80, 72, 'Café'),
      rect('quai', 40, 220, 420, 60),
      text('quai-t', 190, 236, 'Quai nord'),
      {
        ...base,
        id: 'rampe',
        type: 'arrow',
        x: 120,
        y: 135,
        width: 0,
        height: 80,
        points: [
          [0, 0],
          [0, 80],
        ],
        lastCommittedPoint: null,
        startBinding: null,
        endBinding: null,
        startArrowhead: null,
        endArrowhead: 'arrow',
        elbowed: false,
      },
      { ...base, id: 'phare', type: 'ellipse', x: 600, y: 60, width: 70, height: 70, strokeColor: '#e0583a' },
      text('phare-t', 560, 140, 'Phare de l’île'),
    ],
    files: {},
  };
}
