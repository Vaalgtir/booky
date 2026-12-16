export type DocumentType = 'TEXT' | 'DRAWING';
export type DocumentKind = 'CHAPTER' | 'NOTE';
export type FolderRole = 'CHAPTERS' | 'RESEARCH' | 'CHARACTERS' | 'NONE';
export type VersionSource = 'INITIAL' | 'AUTO' | 'MANUAL' | 'RESTORE';

export interface UserDTO {
  id: string;
  email: string;
  name: string;
  isSuperAdmin: boolean;
  onboardedAt: string | null;
  prefs: { theme?: 'light' | 'dark' | 'system'; notesPanelWidth?: number };
}

/** Compte vu par un super admin (page Comptes). */
export interface AdminUserDTO {
  id: string;
  email: string;
  name: string;
  isSuperAdmin: boolean;
  createdAt: string;
  projects: number;
}

/** Réponse à la création d'un compte ou à la réinitialisation d'un mot de passe : affiché une seule fois. */
export interface AdminUserPasswordDTO {
  user: AdminUserDTO;
  password: string;
}

export interface ProjectDTO {
  id: string;
  title: string;
  description: string;
  updatedAt: string;
  isDemo: boolean;
  counts?: { chapters: number; notes: number; words: number };
}

export interface FolderDTO {
  id: string;
  parentId: string | null;
  name: string;
  role: FolderRole;
  position: number;
}

export interface DocumentSummaryDTO {
  id: string;
  folderId: string | null;
  title: string;
  type: DocumentType;
  kind: DocumentKind;
  position: number;
  wordCount: number;
  updatedAt: string;
}

export interface DocumentDTO extends DocumentSummaryDTO {
  projectId: string;
  content: unknown;
  plainText: string;
  rev: number;
  storyNodeId: string | null;
}

export interface TreeDTO {
  folders: FolderDTO[];
  documents: DocumentSummaryDTO[];
}

/** Commentaire sur un passage : le passage porte une marque `comment` (attribut `id`) dans le contenu. */
export interface CommentDTO {
  id: string;
  documentId: string;
  body: string;
  quote: string;
  resolved: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface VersionDTO {
  id: string;
  parentId: string | null;
  label: string | null;
  source: VersionSource;
  wordCount: number;
  createdAt: string;
  isHead: boolean;
}

export interface VersionFullDTO extends VersionDTO {
  content: unknown;
  plainText: string;
}

export interface StorylineDTO {
  id: string;
  name: string;
  color: string;
  position: number;
  characterDocId: string | null;
}

export interface StoryNodeDTO {
  id: string;
  title: string;
  summary: string;
  time: number;
  timeLabel: string;
  chapterDocId: string | null;
  researchFolderId: string | null;
  lanes: { storylineId: string; action: string }[];
}

export interface GraphDTO {
  storylines: StorylineDTO[];
  nodes: StoryNodeDTO[];
}

export interface SearchHitDTO {
  id: string;
  title: string;
  kind: DocumentKind;
  type: DocumentType;
  folderId: string | null;
  excerpt: string;
}

export interface ProofEventDTO {
  t: number;
  kind: string;
  ops: { t: number; at: number; del: number; ins: string }[];
  size: number;
}

export interface ProofSnapshotDTO {
  seq: number;
  ts: string;
  charsAdded: number;
  charsRemoved: number;
  activeMs: number;
  hash: string;
}

export interface ProofDTO {
  documentId: string;
  title: string;
  baseText: string;
  events: ProofEventDTO[];
  snapshots: ProofSnapshotDTO[];
  stats: {
    activeMs: number;
    sessions: number;
    snapshots: number;
    blockedPastes: number;
    blockedInjections: number;
    charsTyped: number;
    words: number;
    firstAt: string | null;
    lastAt: string | null;
    perMinute: { minute: string; chars: number }[];
  };
  chainHead: string | null;
}

export interface ProofVerifyDTO {
  ok: boolean;
  checkedSnapshots: number;
  problems: string[];
  chainHead: string | null;
}

/* ---------- Démo : projet d'exemple livré en un bloc, puis modifié dans le navigateur ---------- */

export interface DemoDocument extends Omit<DocumentDTO, 'projectId' | 'storyNodeId'> {
  headVersionId: string | null;
  lastWriteAt: string | null;
  createdAt: string;
}

export interface DemoVersion {
  id: string;
  documentId: string;
  parentId: string | null;
  label: string | null;
  source: VersionSource;
  content: unknown;
  plainText: string;
  wordCount: number;
  createdAt: string;
}

export interface DemoEvent {
  documentId: string;
  t: number;
  kind: string;
  ops: { t: number; at: number; del: number; ins: string }[];
  deleted: string[];
  charsAdded: number;
  charsRemoved: number;
  size: number;
}

export interface DemoSnapshotRecord {
  documentId: string;
  seq: number;
  ts: string;
  plainText: string;
  diff: (number | ['+', string] | ['-', number])[];
  charsAdded: number;
  charsRemoved: number;
  activeMs: number;
  prevHash: string;
  hash: string;
}

export interface DemoSnapshot {
  project: ProjectDTO;
  folders: FolderDTO[];
  documents: DemoDocument[];
  versions: DemoVersion[];
  storylines: StorylineDTO[];
  nodes: StoryNodeDTO[];
  events: DemoEvent[];
  snapshots: DemoSnapshotRecord[];
  comments: CommentDTO[];
}
