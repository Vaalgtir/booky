# Graph Report - Booky  (2026-12-15)

## Corpus Check
- 102 files · ~117,505 words
- Verdict: corpus is large enough that graph structure adds value.

## Summary
- 733 nodes · 1451 edges · 40 communities (38 shown, 2 thin omitted)
- Extraction: 98% EXTRACTED · 2% INFERRED · 0% AMBIGUOUS · INFERRED: 27 edges (avg confidence: 0.8)
- Token cost: 0 input · 0 output

## Graph Freshness
- Built from commit: `28debd2a`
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
- [[_COMMUNITY_Community 33|Community 33]]
- [[_COMMUNITY_Community 34|Community 34]]
- [[_COMMUNITY_Community 35|Community 35]]
- [[_COMMUNITY_Community 36|Community 36]]
- [[_COMMUNITY_Community 37|Community 37]]
- [[_COMMUNITY_Community 38|Community 38]]
- [[_COMMUNITY_Community 39|Community 39]]
- [[_COMMUNITY_Community 46|Community 46]]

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
- `createSnapshot()` --calls--> `activeMsOf()`  [INFERRED]
  apps/api/src/lib/writing.ts → packages/shared/src/proof.ts
- `createSnapshot()` --calls--> `makeDiff()`  [INFERRED]
  apps/api/src/lib/writing.ts → packages/shared/src/proof.ts
- `verifyProof()` --calls--> `verifyProofChain()`  [INFERRED]
  apps/api/src/lib/writing.ts → packages/shared/src/proof.ts
- `verifyProof()` --calls--> `applyOp()`  [INFERRED]
  apps/api/src/lib/writing.ts → packages/shared/src/textops.ts
- `writeProof()` --calls--> `coalesceOps()`  [INFERRED]
  apps/api/src/seed/story.ts → packages/shared/src/textops.ts

## Import Cycles
- None detected.

## Communities (40 total, 2 thin omitted)

### Community 0 - "Community 0"
Cohesion: 0.16
Nodes (27): NotesPanel(), PanelNote(), PanelNoteEditor(), Props, useWordCount(), Options, useSaver(), Explorer() (+19 more)

### Community 1 - "Community 1"
Cohesion: 0.16
Nodes (26): documentFor(), folderFor(), projectFor(), Viewer, badRequest(), forbidden(), notFound(), parse() (+18 more)

### Community 2 - "Community 2"
Cohesion: 0.17
Nodes (17): createVersion(), maybeAutoVersion(), restoreVersion(), Tx, CHAPTERS, CHARACTERS, LaneKey, NODES (+9 more)

### Community 3 - "Community 3"
Cohesion: 0.11
Nodes (24): useMe(), useProjects(), appSpace, Ctx, demoSpace, Space, SpaceProvider(), Tour() (+16 more)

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
Cohesion: 0.09
Nodes (16): DragItem, Props, nf(), IconChevron(), IconDoc(), IconDots(), IconFocus(), IconFolder() (+8 more)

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
Cohesion: 0.27
Nodes (6): clean(), comment(), menu(), openDoc(), out, select()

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
Cohesion: 0.19
Nodes (16): hashPassword(), [email, name = '', given], normalized, ensureAdmin(), ensureDemo(), buildApp(), Db, prisma (+8 more)

### Community 25 - "Community 25"
Cohesion: 0.07
Nodes (38): assertFolder(), assertProject(), badRequest(), checkLanes(), clone(), commentOf(), createSnapshot(), createVersion() (+30 more)

### Community 26 - "Community 26"
Cohesion: 0.29
Nodes (5): Booky(), BookyMood, Props, Step, NotFound()

### Community 27 - "Community 27"
Cohesion: 0.07
Nodes (32): BlockedKind, ChapterGuard, GuardOptions, key, CommentCard(), CommentDraft, CommentsPanel(), Props (+24 more)

### Community 28 - "Community 28"
Cohesion: 0.33
Nodes (5): Booky, graphify, Règles produit à ne pas casser, Stack, Tests

### Community 29 - "Community 29"
Cohesion: 0.10
Nodes (27): DrawingContent, DrawingEditor(), apply(), listeners, setThemePref(), ThemePref, useTheme(), ThemeToggle() (+19 more)

### Community 30 - "Community 30"
Cohesion: 0.18
Nodes (14): HttpError, sendError(), authPlugin, createSession(), destroySession(), FastifyRequest, hashToken(), requireUser() (+6 more)

### Community 31 - "Community 31"
Cohesion: 0.47
Nodes (4): GraphLayout, LANE_COLORS, layoutGraph(), sharedNodeY()

### Community 33 - "Community 33"
Cohesion: 0.15
Nodes (16): getProof(), activeMsOf(), applyDiff(), buildProof(), ChapterReplayInput, genesisHash(), ProofEventRecord, ProofSnapshotRecord (+8 more)

### Community 34 - "Community 34"
Cohesion: 0.22
Nodes (11): ChapterSaveInput, createSnapshot(), genesisHash(), lockChain(), maybeSnapshot(), recordRejected(), snapshotHash(), toSnapshotRecord() (+3 more)

### Community 35 - "Community 35"
Cohesion: 0.23
Nodes (9): CursorLane, CursorNode, nowAt(), NowRow, applyOps(), ApplyResult, coalesceOps(), diffToOp() (+1 more)

### Community 36 - "Community 36"
Cohesion: 0.15
Nodes (19): Props, SOURCE, api, ApiError, useInvalidate(), STEPS, App(), queryClient (+11 more)

### Community 37 - "Community 37"
Cohesion: 0.33
Nodes (7): Certificate(), dur(), ProofPanel(), Replay, ReplayText(), SPEEDS, when()

### Community 38 - "Community 38"
Cohesion: 0.17
Nodes (13): ProjectContext, ProjectCtx, useProjectCtx(), useSearch(), GraphPage(), SearchPage(), AppProjectLayout(), DemoProjectLayout() (+5 more)

### Community 39 - "Community 39"
Cohesion: 0.27
Nodes (10): TextEditor(), checkChapterSave(), collect(), countWords(), docToPlainText(), isTextblock(), plainTextToDoc(), PMNode (+2 more)

## Knowledge Gaps
- **268 isolated node(s):** `name`, `version`, `private`, `type`, `dev` (+263 more)
  These have ≤1 connection - possible missing edges or undocumented components.
- **2 thin communities (<3 nodes) omitted from report** — run `graphify query` to explore isolated nodes.

## Suggested Questions
_Questions this graph is uniquely positioned to answer:_

- **Why does `docToPlainText()` connect `Community 39` to `Community 0`, `Community 35`?**
  _High betweenness centrality (0.147) - this node is a cross-community bridge._
- **Why does `DocumentScreen()` connect `Community 0` to `Community 3`, `Community 36`, `Community 38`, `Community 39`, `Community 27`?**
  _High betweenness centrality (0.086) - this node is a cross-community bridge._
- **Why does `checkChapterSave()` connect `Community 39` to `Community 1`, `Community 34`?**
  _High betweenness centrality (0.078) - this node is a cross-community bridge._
- **What connects `name`, `version`, `private` to the rest of the system?**
  _268 weakly-connected nodes found - possible documentation gaps or missing edges._
- **Should `Community 3` be split into smaller, more focused modules?**
  _Cohesion score 0.10752688172043011 - nodes in this community are weakly interconnected._
- **Should `Community 4` be split into smaller, more focused modules?**
  _Cohesion score 0.043478260869565216 - nodes in this community are weakly interconnected._
- **Should `Community 5` be split into smaller, more focused modules?**
  _Cohesion score 0.05128205128205128 - nodes in this community are weakly interconnected._