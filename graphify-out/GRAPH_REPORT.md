# Graph Report - Booky  (2026-12-15)

## Corpus Check
- 94 files · ~62,652 words
- Verdict: corpus is large enough that graph structure adds value.

## Summary
- 655 nodes · 1246 edges · 36 communities (35 shown, 1 thin omitted)
- Extraction: 98% EXTRACTED · 2% INFERRED · 0% AMBIGUOUS · INFERRED: 21 edges (avg confidence: 0.8)
- Token cost: 0 input · 0 output

## Graph Freshness
- Built from commit: `9cc96381`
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
- [[_COMMUNITY_Community 24|Community 24]]
- [[_COMMUNITY_Community 25|Community 25]]
- [[_COMMUNITY_Community 26|Community 26]]
- [[_COMMUNITY_Community 27|Community 27]]
- [[_COMMUNITY_Community 28|Community 28]]
- [[_COMMUNITY_Community 29|Community 29]]
- [[_COMMUNITY_Community 30|Community 30]]
- [[_COMMUNITY_Community 31|Community 31]]
- [[_COMMUNITY_Community 32|Community 32]]
- [[_COMMUNITY_Community 33|Community 33]]
- [[_COMMUNITY_Community 34|Community 34]]
- [[_COMMUNITY_Community 35|Community 35]]

## God Nodes (most connected - your core abstractions)
1. `useSpace()` - 34 edges
2. `cx()` - 15 edges
3. `ApiError` - 15 edges
4. `useMe()` - 15 edges
5. `prisma` - 14 edges
6. `api` - 14 edges
7. `useInvalidate()` - 14 edges
8. `DocumentScreen()` - 13 edges
9. `Button` - 12 edges
10. `compilerOptions` - 12 edges

## Surprising Connections (you probably didn't know these)
- `createSnapshot()` --calls--> `makeDiff()`  [INFERRED]
  apps/api/src/lib/writing.ts → packages/shared/src/proof.ts
- `verifyProof()` --calls--> `verifyProofChain()`  [INFERRED]
  apps/api/src/lib/writing.ts → packages/shared/src/proof.ts
- `verifyProof()` --calls--> `applyOp()`  [INFERRED]
  apps/api/src/lib/writing.ts → packages/shared/src/textops.ts
- `writeProof()` --calls--> `coalesceOps()`  [INFERRED]
  apps/api/src/seed/story.ts → packages/shared/src/textops.ts
- `doc()` --calls--> `plainTextToDoc()`  [INFERRED]
  apps/api/src/seed/story.ts → packages/shared/src/plaintext.ts

## Import Cycles
- None detected.

## Communities (36 total, 1 thin omitted)

### Community 0 - "Community 0"
Cohesion: 0.21
Nodes (19): Explorer(), HistoryPanel(), Props, SOURCE, useGraph(), useInvalidate(), useProject(), useProof() (+11 more)

### Community 1 - "Community 1"
Cohesion: 0.07
Nodes (58): documentFor(), folderFor(), projectFor(), Viewer, badRequest(), forbidden(), HttpError, notFound() (+50 more)

### Community 2 - "Community 2"
Cohesion: 0.11
Nodes (28): createProjectWithFolders(), ChapterSaveInput, createSnapshot(), genesisHash(), getProof(), lockChain(), maybeSnapshot(), recordRejected() (+20 more)

### Community 3 - "Community 3"
Cohesion: 0.11
Nodes (21): useMe(), useProjects(), appSpace, Ctx, demoSpace, Space, SpaceProvider(), Tour() (+13 more)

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
Nodes (27): dependencies, bcryptjs, @booky/shared, fastify, @fastify/cookie, fastify-plugin, @fastify/rate-limit, prisma (+19 more)

### Community 8 - "Community 8"
Cohesion: 0.10
Nodes (19): DragItem, MenuItem(), Props, Props, IconBack(), IconChevron(), IconClose(), IconDoc() (+11 more)

### Community 9 - "Community 9"
Cohesion: 0.10
Nodes (20): ContentSaveInput, contentSaveSchema, documentCreateSchema, documentKindSchema, documentTypeSchema, documentUpdateSchema, folderCreateSchema, folderUpdateSchema (+12 more)

### Community 10 - "Community 10"
Cohesion: 0.09
Nodes (23): DemoDocument, DemoEvent, DemoSnapshot, DemoSnapshotRecord, DemoVersion, DocumentDTO, DocumentKind, DocumentSummaryDTO (+15 more)

### Community 11 - "Community 11"
Cohesion: 0.11
Nodes (18): devDependencies, @biomejs/biome, concurrently, playwright, typescript, engines, node, name (+10 more)

### Community 12 - "Community 12"
Cohesion: 0.13
Nodes (14): dependencies, diff, zod, devDependencies, vitest, main, name, private (+6 more)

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

### Community 18 - "Community 18"
Cohesion: 0.29
Nodes (6): Booky, Créer un compte, Développement, Lancer Booky, Organisation, Production

### Community 24 - "Community 24"
Cohesion: 0.23
Nodes (9): CursorLane, CursorNode, nowAt(), NowRow, applyOps(), ApplyResult, coalesceOps(), diffToOp() (+1 more)

### Community 25 - "Community 25"
Cohesion: 0.07
Nodes (36): assertFolder(), assertProject(), badRequest(), checkLanes(), clone(), createSnapshot(), createVersion(), docOf() (+28 more)

### Community 26 - "Community 26"
Cohesion: 0.11
Nodes (14): DrawingContent, DrawingEditor(), apply(), listeners, setThemePref(), ThemePref, useTheme(), ThemeToggle() (+6 more)

### Community 27 - "Community 27"
Cohesion: 0.18
Nodes (18): BlockedKind, NotesPanel(), PanelNote(), PanelNoteEditor(), Props, Props, SaveLabel(), TextEditor() (+10 more)

### Community 28 - "Community 28"
Cohesion: 0.33
Nodes (5): Booky, graphify, Règles produit à ne pas casser, Stack, Tests

### Community 29 - "Community 29"
Cohesion: 0.18
Nodes (13): createExampleProject(), NewProjectButton(), GraphLayout, LANE_COLORS, layoutGraph(), Props, IconPlus(), Button (+5 more)

### Community 30 - "Community 30"
Cohesion: 0.15
Nodes (15): applyDiff(), ChapterReplayInput, genesisHash(), ProofEventRecord, ProofSnapshotRecord, Sha256, SnapDiff, snapshotHash() (+7 more)

### Community 31 - "Community 31"
Cohesion: 0.27
Nodes (5): Options, SaveState, api, ApiError, queryClient

### Community 32 - "Community 32"
Cohesion: 0.29
Nodes (6): Booky(), BookyMood, Props, Step, STEPS, NotFound()

### Community 33 - "Community 33"
Cohesion: 0.31
Nodes (9): checkChapterSave(), collect(), countWords(), docToPlainText(), isTextblock(), plainTextToDoc(), PMNode, replayChapterOps() (+1 more)

### Community 34 - "Community 34"
Cohesion: 0.33
Nodes (7): Certificate(), dur(), ProofPanel(), Replay, ReplayText(), SPEEDS, when()

### Community 35 - "Community 35"
Cohesion: 0.33
Nodes (3): ChapterGuard, GuardOptions, key

## Knowledge Gaps
- **254 isolated node(s):** `name`, `version`, `private`, `type`, `dev` (+249 more)
  These have ≤1 connection - possible missing edges or undocumented components.
- **1 thin communities (<3 nodes) omitted from report** — run `graphify query` to explore isolated nodes.

## Suggested Questions
_Questions this graph is uniquely positioned to answer:_

- **Why does `docToPlainText()` connect `Community 33` to `Community 0`, `Community 24`, `Community 27`?**
  _High betweenness centrality (0.184) - this node is a cross-community bridge._
- **Why does `checkChapterSave()` connect `Community 33` to `Community 1`, `Community 2`?**
  _High betweenness centrality (0.120) - this node is a cross-community bridge._
- **Why does `DocumentScreen()` connect `Community 0` to `Community 3`, `Community 33`, `Community 27`?**
  _High betweenness centrality (0.113) - this node is a cross-community bridge._
- **What connects `name`, `version`, `private` to the rest of the system?**
  _254 weakly-connected nodes found - possible documentation gaps or missing edges._
- **Should `Community 1` be split into smaller, more focused modules?**
  _Cohesion score 0.07092907092907093 - nodes in this community are weakly interconnected._
- **Should `Community 2` be split into smaller, more focused modules?**
  _Cohesion score 0.10606060606060606 - nodes in this community are weakly interconnected._
- **Should `Community 3` be split into smaller, more focused modules?**
  _Cohesion score 0.11396011396011396 - nodes in this community are weakly interconnected._