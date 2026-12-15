# Graph Report - Booky  (2026-12-15)

## Corpus Check
- 102 files · ~68,417 words
- Verdict: corpus is large enough that graph structure adds value.

## Summary
- 718 nodes · 1413 edges · 34 communities (33 shown, 1 thin omitted)
- Extraction: 98% EXTRACTED · 2% INFERRED · 0% AMBIGUOUS · INFERRED: 26 edges (avg confidence: 0.8)
- Token cost: 0 input · 0 output

## Graph Freshness
- Built from commit: `7ca76fbc`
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
- [[_COMMUNITY_Community 25|Community 25]]
- [[_COMMUNITY_Community 26|Community 26]]
- [[_COMMUNITY_Community 27|Community 27]]
- [[_COMMUNITY_Community 28|Community 28]]
- [[_COMMUNITY_Community 29|Community 29]]
- [[_COMMUNITY_Community 31|Community 31]]
- [[_COMMUNITY_Community 32|Community 32]]
- [[_COMMUNITY_Community 36|Community 36]]
- [[_COMMUNITY_Community 37|Community 37]]
- [[_COMMUNITY_Community 38|Community 38]]

## God Nodes (most connected - your core abstractions)
1. `useSpace()` - 40 edges
2. `cx()` - 24 edges
3. `ApiError` - 15 edges
4. `useMe()` - 15 edges
5. `DocumentScreen()` - 15 edges
6. `prisma` - 14 edges
7. `api` - 14 edges
8. `useInvalidate()` - 14 edges
9. `Button` - 13 edges
10. `Booky()` - 12 edges

## Surprising Connections (you probably didn't know these)
- `docOf()` --calls--> `plainTextToDoc()`  [INFERRED]
  apps/api/src/test/helpers.ts → packages/shared/src/plaintext.ts
- `createSnapshot()` --calls--> `activeMsOf()`  [INFERRED]
  apps/web/src/demo/backend.ts → packages/shared/src/proof.ts
- `createSnapshot()` --calls--> `makeDiff()`  [INFERRED]
  apps/web/src/demo/backend.ts → packages/shared/src/proof.ts
- `StoryGraph()` --calls--> `nowAt()`  [INFERRED]
  apps/web/src/features/story-graph/StoryGraph.tsx → packages/shared/src/cursor.ts
- `DocumentScreen()` --calls--> `docToPlainText()`  [INFERRED]
  apps/web/src/routes/DocumentPage.tsx → packages/shared/src/plaintext.ts

## Import Cycles
- None detected.

## Communities (34 total, 1 thin omitted)

### Community 0 - "Community 0"
Cohesion: 0.16
Nodes (26): PanelNote(), PanelNoteEditor(), Props, useWordCount(), useSaver(), DiffView(), HistoryPanel(), useReplay() (+18 more)

### Community 1 - "Community 1"
Cohesion: 0.06
Nodes (70): documentFor(), folderFor(), projectFor(), Viewer, badRequest(), forbidden(), HttpError, notFound() (+62 more)

### Community 2 - "Community 2"
Cohesion: 0.06
Nodes (52): TextEditor(), createProjectWithFolders(), checkChapterSave(), genesisHash(), snapshotHash(), verifyProof(), CHAPTERS, CHARACTERS (+44 more)

### Community 3 - "Community 3"
Cohesion: 0.14
Nodes (16): useMe(), useProjects(), appSpace, Ctx, demoSpace, Space, SpaceProvider(), Tour() (+8 more)

### Community 4 - "Community 4"
Cohesion: 0.04
Nodes (37): Créer et ranger, Dossiers, notes et schémas, Notes et schémas, Rechercher, Commenter un passage, Le mode focus, Le panneau de notes, Mettre en forme une sélection (+29 more)

### Community 5 - "Community 5"
Cohesion: 0.05
Nodes (38): dependencies, @booky/shared, diff, @excalidraw/excalidraw, @fontsource/carlito, @fontsource-variable/inter, @fontsource-variable/literata, react (+30 more)

### Community 6 - "Community 6"
Cohesion: 0.06
Nodes (31): noStaticElementInteractions, noSvgWithoutTitle, useKeyWithClickEvents, useSemanticElements, useExhaustiveDependencies, css, parser, files (+23 more)

### Community 7 - "Community 7"
Cohesion: 0.07
Nodes (27): dependencies, bcryptjs, @booky/shared, fastify, @fastify/cookie, fastify-plugin, @fastify/rate-limit, prisma (+19 more)

### Community 8 - "Community 8"
Cohesion: 0.12
Nodes (17): DragItem, Props, DemoBanner(), AppProjectLayout(), DemoProjectLayout(), ProjectLayout(), IconBack(), IconBooks() (+9 more)

### Community 9 - "Community 9"
Cohesion: 0.08
Nodes (24): CommentCreateInput, commentCreateSchema, CommentUpdateInput, commentUpdateSchema, ContentSaveInput, contentSaveSchema, documentCreateSchema, documentKindSchema (+16 more)

### Community 10 - "Community 10"
Cohesion: 0.09
Nodes (24): CommentDTO, DemoDocument, DemoEvent, DemoSnapshot, DemoSnapshotRecord, DemoVersion, DocumentDTO, DocumentKind (+16 more)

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

### Community 25 - "Community 25"
Cohesion: 0.07
Nodes (37): assertFolder(), assertProject(), badRequest(), checkLanes(), clone(), commentOf(), createSnapshot(), createVersion() (+29 more)

### Community 26 - "Community 26"
Cohesion: 0.29
Nodes (6): Booky(), BookyMood, Props, Step, STEPS, NotFound()

### Community 27 - "Community 27"
Cohesion: 0.09
Nodes (22): BlockedKind, ChapterGuard, GuardOptions, key, Commands, commentAnchors(), CommentMark, FONTS (+14 more)

### Community 28 - "Community 28"
Cohesion: 0.33
Nodes (5): Booky, graphify, Règles produit à ne pas casser, Stack, Tests

### Community 29 - "Community 29"
Cohesion: 0.11
Nodes (14): DrawingContent, DrawingEditor(), apply(), listeners, setThemePref(), ThemePref, useTheme(), ThemeToggle() (+6 more)

### Community 31 - "Community 31"
Cohesion: 0.47
Nodes (4): GraphLayout, LANE_COLORS, layoutGraph(), sharedNodeY()

### Community 32 - "Community 32"
Cohesion: 0.11
Nodes (24): Explorer(), Props, SOURCE, api, ApiError, useInvalidate(), createExampleProject(), NewProjectButton() (+16 more)

### Community 36 - "Community 36"
Cohesion: 0.15
Nodes (13): CommentCard(), CommentDraft, CommentsPanel(), Props, when(), NotesPanel(), ResizeHandle(), MenuItem() (+5 more)

### Community 37 - "Community 37"
Cohesion: 0.33
Nodes (7): Certificate(), dur(), ProofPanel(), Replay, ReplayText(), SPEEDS, when()

### Community 38 - "Community 38"
Cohesion: 0.14
Nodes (11): ProjectContext, ProjectCtx, useProjectCtx(), useSearch(), nf(), GraphPage(), SearchPage(), IconGraph() (+3 more)

## Knowledge Gaps
- **268 isolated node(s):** `name`, `version`, `private`, `type`, `dev` (+263 more)
  These have ≤1 connection - possible missing edges or undocumented components.
- **1 thin communities (<3 nodes) omitted from report** — run `graphify query` to explore isolated nodes.

## Suggested Questions
_Questions this graph is uniquely positioned to answer:_

- **Why does `docToPlainText()` connect `Community 2` to `Community 0`?**
  _High betweenness centrality (0.183) - this node is a cross-community bridge._
- **Why does `DocumentScreen()` connect `Community 0` to `Community 32`, `Community 2`, `Community 3`, `Community 36`, `Community 38`?**
  _High betweenness centrality (0.110) - this node is a cross-community bridge._
- **Why does `checkChapterSave()` connect `Community 2` to `Community 1`?**
  _High betweenness centrality (0.108) - this node is a cross-community bridge._
- **What connects `name`, `version`, `private` to the rest of the system?**
  _268 weakly-connected nodes found - possible documentation gaps or missing edges._
- **Should `Community 1` be split into smaller, more focused modules?**
  _Cohesion score 0.05750350631136045 - nodes in this community are weakly interconnected._
- **Should `Community 2` be split into smaller, more focused modules?**
  _Cohesion score 0.058699101004759384 - nodes in this community are weakly interconnected._
- **Should `Community 3` be split into smaller, more focused modules?**
  _Cohesion score 0.1368421052631579 - nodes in this community are weakly interconnected._