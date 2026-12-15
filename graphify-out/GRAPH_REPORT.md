# Graph Report - Booky  (2026-12-15)

## Corpus Check
- 88 files · ~56,768 words
- Verdict: corpus is large enough that graph structure adds value.

## Summary
- 578 nodes · 1106 edges · 24 communities (22 shown, 2 thin omitted)
- Extraction: 99% EXTRACTED · 1% INFERRED · 0% AMBIGUOUS · INFERRED: 13 edges (avg confidence: 0.8)
- Token cost: 0 input · 0 output

## Graph Freshness
- Built from commit: `cf7992be`
- Run `git rev-parse HEAD` and compare to check if the graph is stale.
- Run `graphify update .` after code changes (no API cost).

## Community Hubs (Navigation)
- [[_COMMUNITY_Community 0|Community 0]]
- [[_COMMUNITY_Community 1|Community 1]]
- [[_COMMUNITY_Community 2|Community 2]]
- [[_COMMUNITY_Community 3|Community 3]]
- [[_COMMUNITY_Community 4|Community 4]]
- [[_COMMUNITY_Community 5|Community 5]]
- [[_COMMUNITY_Community 6|Community 6]]
- [[_COMMUNITY_Community 7|Community 7]]
- [[_COMMUNITY_Community 8|Community 8]]
- [[_COMMUNITY_Community 9|Community 9]]
- [[_COMMUNITY_Community 10|Community 10]]
- [[_COMMUNITY_Community 11|Community 11]]
- [[_COMMUNITY_Community 12|Community 12]]
- [[_COMMUNITY_Community 13|Community 13]]
- [[_COMMUNITY_Community 14|Community 14]]
- [[_COMMUNITY_Community 15|Community 15]]
- [[_COMMUNITY_Community 16|Community 16]]
- [[_COMMUNITY_Community 17|Community 17]]
- [[_COMMUNITY_Community 18|Community 18]]

## God Nodes (most connected - your core abstractions)
1. `useSpace()` - 32 edges
2. `cx()` - 15 edges
3. `useMe()` - 15 edges
4. `prisma` - 14 edges
5. `api` - 14 edges
6. `useInvalidate()` - 14 edges
7. `ApiError` - 13 edges
8. `DocumentScreen()` - 13 edges
9. `Button` - 12 edges
10. `compilerOptions` - 12 edges

## Surprising Connections (you probably didn't know these)
- `docOf()` --calls--> `plainTextToDoc()`  [INFERRED]
  apps/api/src/test/helpers.ts → packages/shared/src/plaintext.ts
- `TextEditor()` --calls--> `docToPlainText()`  [INFERRED]
  apps/web/src/features/editor/TextEditor.tsx → packages/shared/src/plaintext.ts
- `StoryGraph()` --calls--> `nowAt()`  [INFERRED]
  apps/web/src/features/story-graph/StoryGraph.tsx → packages/shared/src/cursor.ts
- `DocumentScreen()` --calls--> `docToPlainText()`  [INFERRED]
  apps/web/src/routes/DocumentPage.tsx → packages/shared/src/plaintext.ts
- `checkChapterSave()` --calls--> `countWords()`  [INFERRED]
  apps/api/src/lib/writing.ts → packages/shared/src/plaintext.ts

## Import Cycles
- None detected.

## Communities (24 total, 2 thin omitted)

### Community 0 - "Community 0"
Cohesion: 0.06
Nodes (67): Booky(), BookyMood, Props, BlockedKind, ChapterGuard, GuardOptions, key, NotesPanel() (+59 more)

### Community 1 - "Community 1"
Cohesion: 0.07
Nodes (59): documentFor(), folderFor(), projectFor(), Viewer, badRequest(), forbidden(), HttpError, notFound() (+51 more)

### Community 2 - "Community 2"
Cohesion: 0.06
Nodes (48): activeMsOf(), applyDiff(), ChapterSaveInput, checkChapterSave(), createSnapshot(), genesisHash(), getProof(), lockChain() (+40 more)

### Community 3 - "Community 3"
Cohesion: 0.06
Nodes (40): DrawingContent, DrawingEditor(), useMe(), useProjects(), appSpace, Ctx, demoSpace, Space (+32 more)

### Community 4 - "Community 4"
Cohesion: 0.05
Nodes (34): Créer et ranger, Dossiers, notes et schémas, Notes et schémas, Rechercher, Le mode focus, Le panneau de notes, Pas de collage dans un chapitre, Écrire un chapitre (+26 more)

### Community 5 - "Community 5"
Cohesion: 0.05
Nodes (36): dependencies, @booky/shared, diff, @excalidraw/excalidraw, @fontsource/carlito, @fontsource-variable/inter, @fontsource-variable/literata, react (+28 more)

### Community 6 - "Community 6"
Cohesion: 0.06
Nodes (31): noStaticElementInteractions, noSvgWithoutTitle, useKeyWithClickEvents, useSemanticElements, useExhaustiveDependencies, css, parser, files (+23 more)

### Community 7 - "Community 7"
Cohesion: 0.07
Nodes (28): dependencies, bcryptjs, @booky/shared, diff, fastify, @fastify/cookie, fastify-plugin, @fastify/rate-limit (+20 more)

### Community 8 - "Community 8"
Cohesion: 0.10
Nodes (18): DragItem, MenuItem(), Props, IconBack(), IconChevron(), IconClose(), IconDoc(), IconDots() (+10 more)

### Community 9 - "Community 9"
Cohesion: 0.10
Nodes (20): ContentSaveInput, contentSaveSchema, documentCreateSchema, documentKindSchema, documentTypeSchema, documentUpdateSchema, folderCreateSchema, folderUpdateSchema (+12 more)

### Community 10 - "Community 10"
Cohesion: 0.10
Nodes (20): DocumentDTO, DocumentKind, DocumentSummaryDTO, DocumentType, FolderDTO, FolderRole, GraphDTO, ProjectDTO (+12 more)

### Community 11 - "Community 11"
Cohesion: 0.11
Nodes (18): devDependencies, @biomejs/biome, concurrently, playwright, typescript, engines, node, name (+10 more)

### Community 12 - "Community 12"
Cohesion: 0.14
Nodes (13): dependencies, zod, devDependencies, vitest, main, name, private, scripts (+5 more)

### Community 13 - "Community 13"
Cohesion: 0.15
Nodes (12): compilerOptions, esModuleInterop, forceConsistentCasingInFileNames, isolatedModules, module, moduleResolution, noUncheckedIndexedAccess, resolveJsonModule (+4 more)

### Community 14 - "Community 14"
Cohesion: 0.32
Nodes (6): hideBanner(), openChapter(), openDemo(), out, shot(), slider

### Community 15 - "Community 15"
Cohesion: 0.29
Nodes (6): compilerOptions, jsx, lib, types, extends, include

### Community 16 - "Community 16"
Cohesion: 0.40
Nodes (4): compilerOptions, types, extends, include

## Knowledge Gaps
- **239 isolated node(s):** `name`, `version`, `private`, `type`, `dev` (+234 more)
  These have ≤1 connection - possible missing edges or undocumented components.
- **2 thin communities (<3 nodes) omitted from report** — run `graphify query` to explore isolated nodes.

## Suggested Questions
_Questions this graph is uniquely positioned to answer:_

- **Why does `docToPlainText()` connect `Community 2` to `Community 0`?**
  _High betweenness centrality (0.221) - this node is a cross-community bridge._
- **Why does `checkChapterSave()` connect `Community 2` to `Community 1`?**
  _High betweenness centrality (0.154) - this node is a cross-community bridge._
- **Why does `DocumentScreen()` connect `Community 0` to `Community 2`, `Community 3`?**
  _High betweenness centrality (0.133) - this node is a cross-community bridge._
- **What connects `name`, `version`, `private` to the rest of the system?**
  _239 weakly-connected nodes found - possible documentation gaps or missing edges._
- **Should `Community 0` be split into smaller, more focused modules?**
  _Cohesion score 0.06207044673539519 - nodes in this community are weakly interconnected._
- **Should `Community 1` be split into smaller, more focused modules?**
  _Cohesion score 0.0688088283024992 - nodes in this community are weakly interconnected._
- **Should `Community 2` be split into smaller, more focused modules?**
  _Cohesion score 0.06352087114337568 - nodes in this community are weakly interconnected._