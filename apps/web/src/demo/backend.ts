import {
  activeMsOf,
  buildProof,
  type CommentDTO,
  commentCreateSchema,
  commentUpdateSchema,
  contentSaveSchema,
  countWords,
  type DemoDocument,
  type DemoEvent,
  type DemoSnapshot,
  type DemoSnapshotRecord,
  type DemoVersion,
  type DocumentDTO,
  type DocumentSummaryDTO,
  diffToOp,
  docToPlainText,
  documentCreateSchema,
  documentUpdateSchema,
  type FolderDTO,
  type FolderRole,
  folderCreateSchema,
  folderUpdateSchema,
  type GraphDTO,
  genesisHash,
  makeDiff,
  nodeCreateSchema,
  nodeUpdateSchema,
  type ProjectDTO,
  prefsSchema,
  projectUpdateSchema,
  replayChapterOps,
  type SearchHitDTO,
  type StoryNodeDTO,
  snapshotHash,
  storylineCreateSchema,
  storylineUpdateSchema,
  type TextOp,
  type TreeDTO,
  type VersionDTO,
  type VersionFullDTO,
  type VersionSource,
  verifyProofChain,
  WRITING_RULES,
  WritingRuleError,
} from '@booky/shared';
import type { z } from 'zod';
import { ApiError } from '../lib/apiError';
import { sha256 } from './sha256';

/*
 * Backend de la démo, entièrement dans le navigateur. Le projet d'exemple est chargé une fois
 * depuis /api/demo/snapshot, puis chaque requête /api/demo/* est traitée ici, sur cet état :
 * rien n'est envoyé au serveur. Les règles sont celles de l'API (mêmes schémas, même contrôle
 * de la frappe, même chaîne d'empreintes), pour que la démo se comporte comme la vraie app.
 * L'état survit à un rechargement de l'onglet (sessionStorage) et disparaît avec lui.
 */

export const DEMO_PREFIX = '/api/demo';
const STORAGE_KEY = 'booky-demo-state-v2';
const EMPTY_DOC = { type: 'doc', content: [{ type: 'paragraph' }] };
const EMPTY_DRAWING = { elements: [], files: {} };
const AUTO_VERSION_INTERVAL_MS = 5 * 60_000;

let db: DemoSnapshot | null = null;
let loading: Promise<DemoSnapshot> | null = null;
let saveTimer: ReturnType<typeof setTimeout> | null = null;
let idSeq = 0;

const newId = () =>
  `demo${Date.now().toString(36)}${(idSeq++).toString(36)}${Math.random().toString(36).slice(2, 8)}`;
const nowIso = () => new Date().toISOString();
const clone = <T>(v: T): T => (v === undefined ? v : structuredClone(v));

async function load(): Promise<DemoSnapshot> {
  if (db) return db;
  if (!loading) {
    loading = (async () => {
      try {
        const saved = sessionStorage.getItem(STORAGE_KEY);
        if (saved) {
          db = JSON.parse(saved) as DemoSnapshot;
          return db;
        }
      } catch {
        // État illisible : on repart de la démo d'origine.
      }
      const res = await fetch(`${DEMO_PREFIX}/snapshot`, { credentials: 'omit' });
      if (!res.ok)
        throw new ApiError(res.status, 'DEMO_UNAVAILABLE', 'La démo est indisponible pour le moment');
      db = (await res.json()) as DemoSnapshot;
      return db;
    })().finally(() => {
      loading = null;
    });
  }
  return loading;
}

function persist() {
  if (saveTimer) clearTimeout(saveTimer);
  saveTimer = setTimeout(() => {
    try {
      if (db) sessionStorage.setItem(STORAGE_KEY, JSON.stringify(db));
    } catch {
      // Quota dépassé (grosses images dans un schéma) : l'état reste en mémoire.
    }
  }, 300);
}

/** Oublie toutes les modifications : la démo repart du projet d'origine. */
export function resetDemo() {
  db = null;
  if (saveTimer) clearTimeout(saveTimer);
  try {
    sessionStorage.removeItem(STORAGE_KEY);
  } catch {
    /* rien à effacer */
  }
}

/* ---------- Erreurs et validation, comme l'API ---------- */

const notFound = (message = 'Introuvable') => new ApiError(404, 'NOT_FOUND', message);
const badRequest = (message: string) => new ApiError(400, 'BAD_REQUEST', message);
const forbidden = (message: string) => new ApiError(403, 'FORBIDDEN', message);

function parse<S extends z.ZodType>(schema: S, body: unknown): z.infer<S> {
  const r = schema.safeParse(body ?? {});
  if (!r.success) throw new ApiError(400, 'VALIDATION', 'Données invalides', r.error.issues);
  return r.data;
}

/* ---------- Accès à l'état ---------- */

function docOf(s: DemoSnapshot, id: string) {
  const d = s.documents.find((x) => x.id === id);
  if (!d) throw notFound('Document introuvable');
  return d;
}

function folderOf(s: DemoSnapshot, id: string) {
  const f = s.folders.find((x) => x.id === id);
  if (!f) throw notFound('Dossier introuvable');
  return f;
}

function assertProject(s: DemoSnapshot, pid: string) {
  if (pid !== s.project.id) throw notFound('Projet introuvable');
}

function assertFolder(s: DemoSnapshot, folderId: string | null | undefined) {
  if (folderId && !s.folders.some((f) => f.id === folderId)) throw badRequest('Dossier invalide');
}

function rootRoleOf(s: DemoSnapshot, folderId: string | null): FolderRole {
  let id = folderId;
  for (let guard = 0; id && guard < 100; guard++) {
    const f = s.folders.find((x) => x.id === id);
    if (!f) return 'NONE';
    if (!f.parentId) return f.role;
    id = f.parentId;
  }
  return 'NONE';
}

function isInsideFolder(s: DemoSnapshot, folderId: string, ancestorId: string) {
  let id: string | null = folderId;
  for (let guard = 0; id && guard < 100; guard++) {
    if (id === ancestorId) return true;
    id = s.folders.find((x) => x.id === id)?.parentId ?? null;
  }
  return false;
}

const touchProject = (s: DemoSnapshot) => {
  s.project.updatedAt = nowIso();
};

const byPosition = <T extends { position: number }>(a: T, b: T) => a.position - b.position;

function drawingPlainText(content: unknown): string {
  const els =
    (content as { elements?: { type?: string; text?: string; isDeleted?: boolean }[] })?.elements ?? [];
  return els
    .filter((e) => e.type === 'text' && !e.isDeleted && e.text)
    .map((e) => e.text)
    .join('\n');
}

/* ---------- DTO ---------- */

const toSummary = (d: DemoDocument): DocumentSummaryDTO => ({
  id: d.id,
  folderId: d.folderId,
  title: d.title,
  type: d.type,
  kind: d.kind,
  position: d.position,
  wordCount: d.wordCount,
  updatedAt: d.updatedAt,
});

const toDocument = (s: DemoSnapshot, d: DemoDocument): DocumentDTO => ({
  ...toSummary(d),
  projectId: s.project.id,
  content: d.content,
  plainText: d.plainText,
  rev: d.rev,
  storyNodeId: s.nodes.find((n) => n.chapterDocId === d.id)?.id ?? null,
});

const toVersion = (v: DemoVersion, headId: string | null): VersionDTO => ({
  id: v.id,
  parentId: v.parentId,
  label: v.label,
  source: v.source,
  wordCount: v.wordCount,
  createdAt: v.createdAt,
  isHead: v.id === headId,
});

/* ---------- Versions ---------- */

function createVersion(s: DemoSnapshot, d: DemoDocument, source: VersionSource, label?: string | null) {
  const v: DemoVersion = {
    id: newId(),
    documentId: d.id,
    parentId: d.headVersionId,
    label: label || null,
    source,
    content: clone(d.content),
    plainText: d.plainText,
    wordCount: d.wordCount,
    createdAt: nowIso(),
  };
  s.versions.push(v);
  d.headVersionId = v.id;
  return v;
}

function maybeAutoVersion(s: DemoSnapshot, d: DemoDocument, now = Date.now()) {
  const head = d.headVersionId ? s.versions.find((v) => v.id === d.headVersionId) : null;
  if (head && now - Date.parse(head.createdAt) < AUTO_VERSION_INTERVAL_MS) return;
  if (head && JSON.stringify(head.content) === JSON.stringify(d.content)) return;
  createVersion(s, d, head ? 'AUTO' : 'INITIAL');
}

/* ---------- Preuve d'écriture ---------- */

const snapshotsOf = (s: DemoSnapshot, docId: string) =>
  s.snapshots.filter((x) => x.documentId === docId).sort((a, b) => a.seq - b.seq);
const eventsOf = (s: DemoSnapshot, docId: string) =>
  s.events.filter((e) => e.documentId === docId).sort((a, b) => a.t - b.t);

function createSnapshot(s: DemoSnapshot, docId: string, plainText: string, ts: number) {
  const snaps = snapshotsOf(s, docId);
  const last = snaps[snaps.length - 1];
  const prevText = last?.plainText ?? '';
  if (last && prevText === plainText) return;
  const since = last ? Date.parse(last.ts) : 0;
  const events = eventsOf(s, docId).filter((e) => e.t > since && e.t <= ts);
  const times = events.flatMap((e) => e.ops.map((o) => o.t)).sort((a, b) => a - b);
  const diff = makeDiff(prevText, plainText);
  const prevHash = last?.hash ?? genesisHash(sha256, docId);
  const tsIso = new Date(ts).toISOString();
  const snap: DemoSnapshotRecord = {
    documentId: docId,
    seq: (last?.seq ?? 0) + 1,
    ts: tsIso,
    plainText,
    diff,
    charsAdded: events.reduce((n, e) => n + e.charsAdded, 0),
    charsRemoved: events.reduce((n, e) => n + e.charsRemoved, 0),
    activeMs: activeMsOf(times),
    prevHash,
    hash: snapshotHash(sha256, prevHash, tsIso, diff),
  };
  s.snapshots.push(snap);
}

function maybeSnapshot(s: DemoSnapshot, docId: string, plainText: string, now: number) {
  const snaps = snapshotsOf(s, docId);
  const last = snaps[snaps.length - 1];
  if (last && now - Date.parse(last.ts) < WRITING_RULES.snapshotIntervalMs) return;
  createSnapshot(s, docId, plainText, now);
}

function addEvent(s: DemoSnapshot, e: Partial<DemoEvent> & Pick<DemoEvent, 'documentId' | 'kind'>) {
  s.events.push({ t: Date.now(), ops: [], deleted: [], charsAdded: 0, charsRemoved: 0, size: 0, ...e });
}

/* ---------- Routes ---------- */

type Handler = (s: DemoSnapshot, p: Record<string, string>, body: unknown, query: URLSearchParams) => unknown;
const routes: { method: string; pattern: RegExp; keys: string[]; handler: Handler }[] = [];

function route(method: string, path: string, handler: Handler) {
  const keys: string[] = [];
  const pattern = new RegExp(
    `^${path.replace(/:(\w+)/g, (_m, k: string) => {
      keys.push(k);
      return '([^/]+)';
    })}$`,
  );
  routes.push({ method, pattern, keys, handler });
}

/* Projet */

route('GET', '/project', (s) => ({ id: s.project.id }));
route('GET', '/projects/:pid', (s, p): ProjectDTO => {
  assertProject(s, p.pid as string);
  return s.project;
});
route('PATCH', '/projects/:pid', (s, p, body) => {
  assertProject(s, p.pid as string);
  Object.assign(s.project, parse(projectUpdateSchema, body), { updatedAt: nowIso() });
  return s.project;
});

route('GET', '/projects/:pid/tree', (s, p): TreeDTO => {
  assertProject(s, p.pid as string);
  return {
    folders: [...s.folders].sort(byPosition),
    documents: [...s.documents].sort(byPosition).map(toSummary),
  };
});

route('GET', '/projects/:pid/graph', (s, p): GraphDTO => {
  assertProject(s, p.pid as string);
  return {
    storylines: [...s.storylines].sort(byPosition),
    nodes: [...s.nodes].sort((a, b) => a.time - b.time),
  };
});

route('GET', '/projects/:pid/search', (s, p, _b, query): SearchHitDTO[] => {
  assertProject(s, p.pid as string);
  const q = (query.get('q') ?? '').trim().toLowerCase();
  if (q.length < 2) return [];
  return s.documents
    .filter((d) => d.title.toLowerCase().includes(q) || d.plainText.toLowerCase().includes(q))
    .sort((a, b) => b.updatedAt.localeCompare(a.updatedAt))
    .slice(0, 30)
    .map((d) => {
      const i = d.plainText.toLowerCase().indexOf(q);
      const excerpt =
        i < 0
          ? d.plainText.slice(0, 120)
          : `${i > 40 ? '…' : ''}${d.plainText.slice(Math.max(0, i - 40), i + 80)}…`;
      return { id: d.id, title: d.title, kind: d.kind, type: d.type, folderId: d.folderId, excerpt };
    });
});

/* Dossiers */

route('POST', '/projects/:pid/folders', (s, p, body): FolderDTO => {
  assertProject(s, p.pid as string);
  const input = parse(folderCreateSchema, body);
  if (!input.parentId) throw badRequest('Un dossier se crée dans Chapitres, Recherches ou Personnages');
  assertFolder(s, input.parentId);
  const folder: FolderDTO = {
    id: newId(),
    parentId: input.parentId,
    name: input.name,
    role: 'NONE',
    position: s.folders.filter((f) => f.parentId === input.parentId).length,
  };
  s.folders.push(folder);
  touchProject(s);
  return folder;
});

route('PATCH', '/folders/:id', (s, p, body) => {
  const folder = folderOf(s, p.id as string);
  const input = parse(folderUpdateSchema, body);
  if (input.parentId !== undefined) {
    if (!folder.parentId) throw forbidden('Les dossiers principaux ne se déplacent pas');
    if (!input.parentId) throw badRequest('Destination invalide');
    assertFolder(s, input.parentId);
    if (isInsideFolder(s, input.parentId, folder.id))
      throw badRequest('Un dossier ne peut pas aller dans lui-même');
    if (rootRoleOf(s, folder.id) !== rootRoleOf(s, input.parentId))
      throw forbidden('Un dossier reste dans sa section (Chapitres, Recherches ou Personnages)');
  }
  Object.assign(folder, input);
  touchProject(s);
  return folder;
});

route('DELETE', '/folders/:id', (s, p) => {
  const folder = folderOf(s, p.id as string);
  if (!folder.parentId) throw forbidden('Les dossiers principaux ne se suppriment pas');
  const ids = new Set([folder.id]);
  for (let grew = true; grew; ) {
    grew = false;
    for (const f of s.folders) {
      if (f.parentId && ids.has(f.parentId) && !ids.has(f.id)) {
        ids.add(f.id);
        grew = true;
      }
    }
  }
  for (const d of s.documents.filter((x) => x.folderId && ids.has(x.folderId))) removeDocument(s, d.id);
  s.folders = s.folders.filter((f) => !ids.has(f.id));
  for (const n of s.nodes) if (n.researchFolderId && ids.has(n.researchFolderId)) n.researchFolderId = null;
  touchProject(s);
  return { ok: true };
});

/* Documents */

function newDocument(
  s: DemoSnapshot,
  data: Pick<DemoDocument, 'folderId' | 'title' | 'type' | 'kind'> & Partial<DemoDocument>,
): DemoDocument {
  const now = nowIso();
  const d: DemoDocument = {
    id: newId(),
    position: s.documents.filter((x) => x.folderId === data.folderId).length,
    content: data.type === 'DRAWING' ? clone(EMPTY_DRAWING) : clone(EMPTY_DOC),
    plainText: '',
    wordCount: 0,
    rev: 0,
    headVersionId: null,
    lastWriteAt: null,
    createdAt: now,
    updatedAt: now,
    ...data,
  };
  s.documents.push(d);
  return d;
}

function removeDocument(s: DemoSnapshot, id: string) {
  s.documents = s.documents.filter((d) => d.id !== id);
  s.versions = s.versions.filter((v) => v.documentId !== id);
  s.events = s.events.filter((e) => e.documentId !== id);
  s.snapshots = s.snapshots.filter((x) => x.documentId !== id);
  s.comments = s.comments.filter((c) => c.documentId !== id);
  for (const n of s.nodes) if (n.chapterDocId === id) n.chapterDocId = null;
  for (const l of s.storylines) if (l.characterDocId === id) l.characterDocId = null;
}

route('POST', '/projects/:pid/documents', (s, p, body) => {
  assertProject(s, p.pid as string);
  const input = parse(documentCreateSchema, body);
  assertFolder(s, input.folderId);
  const role = rootRoleOf(s, input.folderId ?? null);
  if (role === 'CHAPTERS' && input.type === 'DRAWING') throw badRequest('Un chapitre est un texte');
  const d = newDocument(s, {
    folderId: input.folderId ?? null,
    title: input.title,
    type: input.type,
    kind: role === 'CHAPTERS' ? 'CHAPTER' : 'NOTE',
  });
  createVersion(s, d, 'INITIAL', 'Création');
  touchProject(s);
  return toSummary(d);
});

route('GET', '/documents/:id', (s, p) => toDocument(s, docOf(s, p.id as string)));

route('PATCH', '/documents/:id', (s, p, body) => {
  const d = docOf(s, p.id as string);
  const input = parse(documentUpdateSchema, body);
  if (input.folderId !== undefined) {
    assertFolder(s, input.folderId);
    const role = rootRoleOf(s, input.folderId);
    if (d.kind === 'CHAPTER' && role !== 'CHAPTERS') throw forbidden('Un chapitre reste dans Chapitres');
    if (d.kind === 'NOTE' && role === 'CHAPTERS')
      throw forbidden('Une note ne peut pas devenir un chapitre : les chapitres s’écrivent à la main');
  }
  Object.assign(d, input, { updatedAt: nowIso() });
  return toSummary(d);
});

route('DELETE', '/documents/:id', (s, p) => {
  docOf(s, p.id as string);
  removeDocument(s, p.id as string);
  touchProject(s);
  return { ok: true };
});

route('PUT', '/documents/:id/content', (s, p, body) => {
  const d = docOf(s, p.id as string);
  const input = parse(contentSaveSchema, body);
  if (input.rev !== d.rev) {
    throw new ApiError(409, 'CONFLICT', 'Le document a été modifié ailleurs', { rev: d.rev });
  }
  const now = Date.now();

  if (d.kind === 'CHAPTER') {
    const plainText = docToPlainText(input.content);
    const recentDeleted = eventsOf(s, d.id)
      .filter((e) => e.t >= now - WRITING_RULES.recentDeletionWindowMs)
      .flatMap((e) => e.deleted);
    let checked: ReturnType<typeof replayChapterOps>;
    try {
      checked = replayChapterOps({
        text: d.plainText,
        plainText,
        ops: (input.ops ?? []) as TextOp[],
        recentDeleted,
        lastWriteAt: d.lastWriteAt ? Date.parse(d.lastWriteAt) : null,
        now,
      });
    } catch (e) {
      if (e instanceof WritingRuleError) {
        if (e.code === 'PASTE_REJECTED' || e.code === 'TOO_FAST') {
          addEvent(s, { documentId: d.id, kind: 'INJECTION_BLOCKED', size: Number(e.details?.size ?? 0) });
          persist();
        }
        throw new ApiError(e.status, e.code, e.message, e.details);
      }
      throw e;
    }
    for (const b of input.blocked ?? [])
      addEvent(s, { documentId: d.id, kind: b.kind, size: b.size, t: b.t });
    if (checked.ops.length) {
      addEvent(s, {
        documentId: d.id,
        t: now,
        kind: 'TYPING',
        ops: checked.ops,
        deleted: checked.deleted,
        charsAdded: checked.added,
        charsRemoved: checked.removed,
      });
    }
    Object.assign(d, {
      content: clone(input.content),
      plainText,
      wordCount: checked.wordCount,
      rev: d.rev + 1,
      lastWriteAt: checked.ops.length ? new Date(now).toISOString() : d.lastWriteAt,
      updatedAt: new Date(now).toISOString(),
    });
    maybeSnapshot(s, d.id, plainText, now);
  } else {
    const plainText = d.type === 'DRAWING' ? drawingPlainText(input.content) : docToPlainText(input.content);
    Object.assign(d, {
      content: clone(input.content),
      plainText,
      wordCount: countWords(plainText),
      rev: d.rev + 1,
      updatedAt: new Date(now).toISOString(),
    });
  }
  maybeAutoVersion(s, d, now);
  touchProject(s);
  return { rev: d.rev, wordCount: d.wordCount, updatedAt: d.updatedAt };
});

/* Versions */

route('GET', '/documents/:id/versions', (s, p) => {
  const d = docOf(s, p.id as string);
  return s.versions
    .filter((v) => v.documentId === d.id)
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
    .slice(0, 200)
    .map((v) => toVersion(v, d.headVersionId));
});

function versionOf(s: DemoSnapshot, docId: string, vid: string) {
  const v = s.versions.find((x) => x.id === vid && x.documentId === docId);
  if (!v) throw notFound('Version introuvable');
  return v;
}

route('GET', '/documents/:id/versions/:vid', (s, p): VersionFullDTO => {
  const d = docOf(s, p.id as string);
  const v = versionOf(s, d.id, p.vid as string);
  return { ...toVersion(v, d.headVersionId), content: v.content, plainText: v.plainText };
});

route('POST', '/documents/:id/versions', (s, p, body) => {
  const d = docOf(s, p.id as string);
  const label = (body as { label?: string } | undefined)?.label?.trim().slice(0, 120);
  return { id: createVersion(s, d, 'MANUAL', label).id };
});

route('POST', '/documents/:id/versions/:vid/restore', (s, p) => {
  const d = docOf(s, p.id as string);
  const version = versionOf(s, d.id, p.vid as string);
  // On garde l'état actuel avant de restaurer.
  maybeAutoVersion(s, d, Number.MAX_SAFE_INTEGER);
  const plainText = d.type === 'TEXT' ? docToPlainText(version.content) : version.plainText;
  const now = Date.now();
  if (d.kind === 'CHAPTER') {
    const op = diffToOp(d.plainText, plainText, now);
    if (op) {
      addEvent(s, {
        documentId: d.id,
        t: now,
        kind: 'RESTORE',
        ops: [op],
        deleted: [d.plainText.slice(op.at, op.at + op.del)],
        charsAdded: op.ins.length,
        charsRemoved: op.del,
        size: op.ins.length,
      });
    }
  }
  Object.assign(d, {
    content: clone(version.content),
    plainText,
    wordCount: countWords(plainText),
    rev: d.rev + 1,
    updatedAt: new Date(now).toISOString(),
  });
  const v: DemoVersion = {
    id: newId(),
    documentId: d.id,
    parentId: version.id,
    content: clone(version.content),
    plainText,
    wordCount: d.wordCount,
    label: version.label ? `Restauration de « ${version.label} »` : 'Restauration',
    source: 'RESTORE',
    createdAt: new Date(now).toISOString(),
  };
  s.versions.push(v);
  d.headVersionId = v.id;
  if (d.kind === 'CHAPTER') createSnapshot(s, d.id, plainText, now);
  return toDocument(s, d);
});

route('POST', '/documents/:id/versions/:vid/branch', (s, p) => {
  const src = docOf(s, p.id as string);
  const v = versionOf(s, src.id, p.vid as string);
  const d = newDocument(s, {
    folderId: src.folderId,
    title: `${src.title} (variante)`,
    type: src.type,
    kind: src.kind,
    content: clone(v.content),
    plainText: v.plainText,
    wordCount: v.wordCount,
    position: src.position + 1,
  });
  if (d.kind === 'CHAPTER' && v.plainText) {
    // Le texte vient d'un chapitre déjà écrit à la main : on le note comme import.
    const now = Date.now();
    addEvent(s, {
      documentId: d.id,
      t: now,
      kind: 'IMPORT',
      ops: [{ t: now, at: 0, del: 0, ins: v.plainText }],
      charsAdded: v.plainText.length,
      size: v.plainText.length,
    });
    createSnapshot(s, d.id, v.plainText, now);
  }
  createVersion(s, d, 'INITIAL', `Issue de « ${src.title} »`);
  touchProject(s);
  return toSummary(d);
});

route('GET', '/documents/:id/proof', (s, p) => {
  const d = docOf(s, p.id as string);
  if (d.kind !== 'CHAPTER') throw notFound('Pas de preuve d’écriture pour une note');
  return buildProof(d, eventsOf(s, d.id), snapshotsOf(s, d.id));
});

route('GET', '/documents/:id/proof/verify', (s, p) => {
  const d = docOf(s, p.id as string);
  if (d.kind !== 'CHAPTER') throw notFound('Pas de preuve d’écriture pour une note');
  return verifyProofChain(sha256, d, eventsOf(s, d.id), snapshotsOf(s, d.id));
});

route('POST', '/documents/:id/proof/flush', (s, p) => {
  const d = docOf(s, p.id as string);
  if (d.kind === 'CHAPTER') createSnapshot(s, d.id, d.plainText, Date.now());
  return { ok: true };
});

/* Commentaires */

route('GET', '/documents/:id/comments', (s, p): CommentDTO[] => {
  const d = docOf(s, p.id as string);
  return s.comments.filter((c) => c.documentId === d.id);
});
route('POST', '/documents/:id/comments', (s, p, body): CommentDTO => {
  const d = docOf(s, p.id as string);
  const input = parse(commentCreateSchema, body);
  const now = nowIso();
  const c: CommentDTO = {
    id: newId(),
    documentId: d.id,
    ...input,
    resolved: false,
    createdAt: now,
    updatedAt: now,
  };
  s.comments.push(c);
  return c;
});
const commentOf = (s: DemoSnapshot, id: string) => {
  const c = s.comments.find((x) => x.id === id);
  if (!c) throw notFound('Commentaire introuvable');
  return c;
};
route('PATCH', '/comments/:id', (s, p, body): CommentDTO => {
  const c = commentOf(s, p.id as string);
  Object.assign(c, parse(commentUpdateSchema, body), { updatedAt: nowIso() });
  return c;
});
route('DELETE', '/comments/:id', (s, p) => {
  const c = commentOf(s, p.id as string);
  s.comments = s.comments.filter((x) => x !== c);
  return { ok: true };
});

/* Graphe */

route('POST', '/projects/:pid/storylines', (s, p, body) => {
  assertProject(s, p.pid as string);
  const input = parse(storylineCreateSchema, body);
  const line = {
    id: newId(),
    name: input.name,
    color: input.color,
    characterDocId: input.characterDocId ?? null,
    position: s.storylines.length,
  };
  s.storylines.push(line);
  return line;
});

function storylineOf(s: DemoSnapshot, id: string) {
  const l = s.storylines.find((x) => x.id === id);
  if (!l) throw notFound('Ligne introuvable');
  return l;
}

route('PATCH', '/storylines/:id', (s, p, body) => {
  const l = storylineOf(s, p.id as string);
  Object.assign(l, parse(storylineUpdateSchema, body));
  return l;
});

route('DELETE', '/storylines/:id', (s, p) => {
  const l = storylineOf(s, p.id as string);
  s.storylines = s.storylines.filter((x) => x.id !== l.id);
  for (const n of s.nodes) n.lanes = n.lanes.filter((x) => x.storylineId !== l.id);
  // Une scène sans plus aucune ligne disparaît.
  s.nodes = s.nodes.filter((n) => n.lanes.length > 0);
  return { ok: true };
});

function checkLanes(s: DemoSnapshot, lanes: { storylineId: string }[]) {
  const ids = new Set(lanes.map((l) => l.storylineId));
  if (ids.size !== lanes.length || [...ids].some((id) => !s.storylines.some((l) => l.id === id)))
    throw badRequest('Lignes invalides');
}

function nodeOf(s: DemoSnapshot, id: string) {
  const n = s.nodes.find((x) => x.id === id);
  if (!n) throw notFound('Scène introuvable');
  return n;
}

route('POST', '/projects/:pid/nodes', (s, p, body) => {
  assertProject(s, p.pid as string);
  const input = parse(nodeCreateSchema, body);
  checkLanes(s, input.lanes);
  const node: StoryNodeDTO = {
    id: newId(),
    title: input.title,
    summary: input.summary,
    time: input.time,
    timeLabel: input.timeLabel,
    chapterDocId: null,
    researchFolderId: null,
    lanes: input.lanes.map((l) => ({ storylineId: l.storylineId, action: l.action })),
  };
  s.nodes.push(node);
  return node;
});

route('PATCH', '/nodes/:id', (s, p, body) => {
  const n = nodeOf(s, p.id as string);
  const { lanes, ...rest } = parse(nodeUpdateSchema, body);
  if (lanes) {
    checkLanes(s, lanes);
    n.lanes = lanes.map((l) => ({ storylineId: l.storylineId, action: l.action }));
  }
  Object.assign(n, rest);
  if (rest.title && n.chapterDocId) {
    // Le titre du chapitre lié suit celui de la scène.
    const d = s.documents.find((x) => x.id === n.chapterDocId);
    if (d) d.title = rest.title;
  }
  return n;
});

route('DELETE', '/nodes/:id', (s, p) => {
  nodeOf(s, p.id as string);
  s.nodes = s.nodes.filter((n) => n.id !== p.id);
  return { ok: true };
});

route('POST', '/nodes/:id/chapter', (s, p) => {
  const n = nodeOf(s, p.id as string);
  if (n.chapterDocId) return { documentId: n.chapterDocId };
  const root = s.folders.find((f) => f.role === 'CHAPTERS' && !f.parentId);
  const d = newDocument(s, { folderId: root?.id ?? null, title: n.title, type: 'TEXT', kind: 'CHAPTER' });
  createVersion(s, d, 'INITIAL', 'Création');
  n.chapterDocId = d.id;
  touchProject(s);
  return { documentId: d.id };
});

route('POST', '/nodes/:id/research', (s, p) => {
  const n = nodeOf(s, p.id as string);
  if (n.researchFolderId && s.folders.some((f) => f.id === n.researchFolderId)) {
    return { folderId: n.researchFolderId };
  }
  const root = s.folders.find((f) => f.role === 'RESEARCH' && !f.parentId);
  if (!root) throw notFound('Dossier Recherches introuvable');
  const folder: FolderDTO = {
    id: newId(),
    parentId: root.id,
    name: n.title,
    role: 'NONE',
    position: s.folders.filter((f) => f.parentId === root.id).length,
  };
  s.folders.push(folder);
  n.researchFolderId = folder.id;
  touchProject(s);
  return { folderId: folder.id };
});

/* Préférences : sans compte, rien à garder. */
route('PATCH', '/me/prefs', (_s, _p, body) => {
  parse(prefsSchema, body);
  return { ok: true };
});

/** Point d'entrée de l'intercepteur : traite une requête /api/demo/* sur l'état local. */
export async function handleDemoRequest(method: string, url: string, body?: unknown): Promise<unknown> {
  const s = await load();
  const u = new URL(url, 'http://demo.local');
  const path = u.pathname.slice(DEMO_PREFIX.length) || '/';
  for (const r of routes) {
    if (r.method !== method) continue;
    const m = r.pattern.exec(path);
    if (!m) continue;
    const params: Record<string, string> = {};
    r.keys.forEach((k, i) => {
      params[k] = decodeURIComponent(m[i + 1] as string);
    });
    const result = r.handler(s, params, clone(body), u.searchParams);
    if (method !== 'GET') persist();
    // Copie : le cache de requêtes ne doit jamais partager d'objets avec l'état.
    return clone(result);
  }
  throw notFound();
}
