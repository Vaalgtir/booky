# Graph Report - Booky  (2026-12-16)

## Corpus Check
- 110 files · ~123,844 words
- Verdict: corpus is large enough that graph structure adds value.

## Summary
- 788 nodes · 1546 edges · 45 communities (42 shown, 3 thin omitted)
- Extraction: 98% EXTRACTED · 2% INFERRED · 0% AMBIGUOUS · INFERRED: 29 edges (avg confidence: 0.8)
- Token cost: 0 input · 0 output

## Graph Freshness
- Built from commit: `2660b6a6`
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
- [[_COMMUNITY_Community 36|Community 36]]
- [[_COMMUNITY_Community 37|Community 37]]
- [[_COMMUNITY_Community 38|Community 38]]
- [[_COMMUNITY_Community 39|Community 39]]
- [[_COMMUNITY_Community 40|Community 40]]
- [[_COMMUNITY_Community 41|Community 41]]
- [[_COMMUNITY_Community 42|Community 42]]
- [[_COMMUNITY_Community 44|Community 44]]
- [[_COMMUNITY_Community 45|Community 45]]

## God Nodes (most connected - your core abstractions)
1. `useSpace()` - 40 edges
2. `cx()` - 24 edges
3. `useMe()` - 21 edges
4. `ApiError` - 16 edges
5. `DocumentScreen()` - 15 edges
6. `prisma` - 15 edges
7. `api` - 15 edges
8. `Button` - 14 edges
9. `useInvalidate()` - 14 edges
10. `Booky()` - 12 edges

## Surprising Connections (you probably didn't know these)
- `StoryGraph()` --calls--> `nowAt()`  [INFERRED]
  apps/web/src/features/story-graph/StoryGraph.tsx → packages/shared/src/cursor.ts
- `DocumentScreen()` --calls--> `docToPlainText()`  [INFERRED]
  apps/web/src/routes/DocumentPage.tsx → packages/shared/src/plaintext.ts
- `createSnapshot()` --calls--> `activeMsOf()`  [INFERRED]
  apps/api/src/lib/writing.ts → packages/shared/src/proof.ts
- `createSnapshot()` --calls--> `makeDiff()`  [INFERRED]
  apps/api/src/lib/writing.ts → packages/shared/src/proof.ts
- `verifyProof()` --calls--> `verifyProofChain()`  [INFERRED]
  apps/api/src/lib/writing.ts → packages/shared/src/proof.ts

## Import Cycles
- None detected.

## Communities (45 total, 3 thin omitted)

### Community 0 - "Community 0"
Cohesion: 0.22
Nodes (7): createExampleProject(), NewProjectButton(), Kbd(), Modal(), Spinner(), TextField, Variant

### Community 1 - "Community 1"
Cohesion: 0.16
Nodes (27): documentFor(), folderFor(), projectFor(), Viewer, badRequest(), forbidden(), notFound(), parse() (+19 more)

### Community 2 - "Community 2"
Cohesion: 0.14
Nodes (17): HttpError, authPlugin, createSession(), destroySession(), FastifyRequest, hashToken(), requireSuperAdmin(), requireUser() (+9 more)

### Community 3 - "Community 3"
Cohesion: 0.10
Nodes (21): ProjectContext, ProjectCtx, useProjectCtx(), useGraph(), useProject(), useSearch(), useTour(), Dashboard() (+13 more)

### Community 4 - "Community 4"
Cohesion: 0.21
Nodes (16): HistoryPanel(), Props, SOURCE, api, ApiError, useInvalidate(), useProofVerify(), useVersions() (+8 more)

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
Nodes (17): DragItem, Explorer(), Props, IconBooks(), IconChevron(), IconDoc(), IconFolder(), IconHelp() (+9 more)

### Community 9 - "Community 9"
Cohesion: 0.07
Nodes (26): AdminUserCreateInput, adminUserCreateSchema, CommentCreateInput, commentCreateSchema, CommentUpdateInput, commentUpdateSchema, ContentSaveInput, contentSaveSchema (+18 more)

### Community 10 - "Community 10"
Cohesion: 0.08
Nodes (26): AdminUserDTO, AdminUserPasswordDTO, CommentDTO, DemoDocument, DemoEvent, DemoSnapshot, DemoSnapshotRecord, DemoVersion (+18 more)

### Community 11 - "Community 11"
Cohesion: 0.10
Nodes (20): devDependencies, @biomejs/biome, concurrently, playwright, typescript, engines, node, license (+12 more)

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
Cohesion: 0.25
Nodes (7): Booky, Configuration, Créer un compte, Développement, Lancer Booky, Organisation, Production

### Community 24 - "Community 24"
Cohesion: 0.09
Nodes (34): CommentCard(), CommentDraft, CommentsPanel(), Props, when(), NotesPanel(), PanelNote(), PanelNoteEditor() (+26 more)

### Community 25 - "Community 25"
Cohesion: 0.07
Nodes (40): assertFolder(), assertProject(), badRequest(), checkLanes(), clone(), commentOf(), createSnapshot(), createVersion() (+32 more)

### Community 26 - "Community 26"
Cohesion: 0.18
Nodes (16): createProjectWithFolders(), Rect, CHAPTERS, CHARACTERS, LaneKey, NODES, RESEARCH, SeedNode (+8 more)

### Community 27 - "Community 27"
Cohesion: 0.10
Nodes (20): BlockedKind, ChapterGuard, GuardOptions, key, Commands, commentAnchors(), CommentMark, FONTS (+12 more)

### Community 28 - "Community 28"
Cohesion: 0.33
Nodes (5): Booky, graphify, Règles produit à ne pas casser, Stack, Tests

### Community 29 - "Community 29"
Cohesion: 0.11
Nodes (26): DrawingContent, DrawingEditor(), apply(), listeners, setThemePref(), ThemePref, useTheme(), ThemeToggle() (+18 more)

### Community 30 - "Community 30"
Cohesion: 0.26
Nodes (12): hashPassword(), ensureAdmin(), ensureDemo(), buildApp(), env, silent, Client, docOf() (+4 more)

### Community 31 - "Community 31"
Cohesion: 0.26
Nodes (10): ChapterSaveInput, createSnapshot(), genesisHash(), lockChain(), maybeSnapshot(), recordRejected(), snapshotHash(), Tx (+2 more)

### Community 32 - "Community 32"
Cohesion: 0.17
Nodes (11): CursorLane, CursorNode, nowAt(), NowRow, applyOps(), ApplyResult, coalesceOps(), diffToOp() (+3 more)

### Community 33 - "Community 33"
Cohesion: 0.15
Nodes (16): getProof(), activeMsOf(), applyDiff(), buildProof(), ChapterReplayInput, genesisHash(), ProofEventRecord, ProofSnapshotRecord (+8 more)

### Community 34 - "Community 34"
Cohesion: 0.36
Nodes (8): checkChapterSave(), collect(), countWords(), docToPlainText(), isTextblock(), PMNode, replayChapterOps(), applyOp()

### Community 35 - "Community 35"
Cohesion: 0.13
Nodes (8): BookyMood, At, Ctx, placeCard(), Step, STEPS, TourApi, TourOverlay()

### Community 36 - "Community 36"
Cohesion: 0.47
Nodes (4): GraphLayout, LANE_COLORS, layoutGraph(), sharedNodeY()

### Community 37 - "Community 37"
Cohesion: 0.33
Nodes (7): Certificate(), dur(), ProofPanel(), Replay, ReplayText(), SPEEDS, when()

### Community 38 - "Community 38"
Cohesion: 0.10
Nodes (22): useMe(), useProjects(), appSpace, Ctx, demoSpace, Space, SpaceProvider(), TourProvider() (+14 more)

### Community 39 - "Community 39"
Cohesion: 0.04
Nodes (36): Créer et ranger, Dossiers, notes et schémas, Notes et schémas, Rechercher, Commenter un passage, Le mode focus, Le panneau de notes, Mettre en forme une sélection (+28 more)

### Community 41 - "Community 41"
Cohesion: 0.18
Nodes (11): createVersion(), maybeAutoVersion(), restoreVersion(), Tx, generatePassword(), args, [email, name = '', given], normalized (+3 more)

### Community 42 - "Community 42"
Cohesion: 0.40
Nodes (3): Booky(), Props, NotFound()

### Community 44 - "Community 44"
Cohesion: 0.22
Nodes (8): Architecture, Comptes, Déploiement de Booky, Héberger son propre Booky, Images construites par GitHub Actions, Mise en place (une fois), Retour arrière, Sauvegardes

## Knowledge Gaps
- **291 isolated node(s):** `DocumentPage`, `Help`, `projectRoutes`, `At`, `STEPS` (+286 more)
  These have ≤1 connection - possible missing edges or undocumented components.
- **3 thin communities (<3 nodes) omitted from report** — run `graphify query` to explore isolated nodes.

## Suggested Questions
_Questions this graph is uniquely positioned to answer:_

- **Why does `docToPlainText()` connect `Community 34` to `Community 24`, `Community 32`?**
  _High betweenness centrality (0.131) - this node is a cross-community bridge._
- **Why does `DocumentScreen()` connect `Community 24` to `Community 34`, `Community 3`, `Community 4`, `Community 38`, `Community 27`?**
  _High betweenness centrality (0.079) - this node is a cross-community bridge._
- **Why does `checkChapterSave()` connect `Community 34` to `Community 1`, `Community 31`?**
  _High betweenness centrality (0.065) - this node is a cross-community bridge._
- **What connects `DocumentPage`, `Help`, `projectRoutes` to the rest of the system?**
  _291 weakly-connected nodes found - possible documentation gaps or missing edges._
- **Should `Community 2` be split into smaller, more focused modules?**
  _Cohesion score 0.14492753623188406 - nodes in this community are weakly interconnected._
- **Should `Community 3` be split into smaller, more focused modules?**
  _Cohesion score 0.1028225806451613 - nodes in this community are weakly interconnected._
- **Should `Community 5` be split into smaller, more focused modules?**
  _Cohesion score 0.05128205128205128 - nodes in this community are weakly interconnected._