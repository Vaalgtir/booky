export type DocumentType = 'TEXT' | 'DRAWING';
export type DocumentKind = 'CHAPTER' | 'NOTE';
export type FolderRole = 'CHAPTERS' | 'RESEARCH' | 'CHARACTERS' | 'NONE';
export type VersionSource = 'INITIAL' | 'AUTO' | 'MANUAL' | 'RESTORE';

export interface UserDTO {
  id: string;
  email: string;
  name: string;
  onboardedAt: string | null;
  prefs: { theme?: 'light' | 'dark' | 'system'; notesPanelWidth?: number };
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
