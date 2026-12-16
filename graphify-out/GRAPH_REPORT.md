# Graph Report - Booky  (2026-12-16)

## Corpus Check
- 111 files · ~124,409 words
- Verdict: corpus is large enough that graph structure adds value.

## Summary
- 791 nodes · 1575 edges · 53 communities (51 shown, 2 thin omitted)
- Extraction: 98% EXTRACTED · 2% INFERRED · 0% AMBIGUOUS · INFERRED: 29 edges (avg confidence: 0.8)
- Token cost: 0 input · 0 output

## Graph Freshness
- Built from commit: `e4ff2b27`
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
- [[_COMMUNITY_Community 43|Community 43]]
- [[_COMMUNITY_Community 44|Community 44]]
- [[_COMMUNITY_Community 45|Community 45]]
- [[_COMMUNITY_Community 46|Community 46]]
- [[_COMMUNITY_Community 47|Community 47]]
- [[_COMMUNITY_Community 48|Community 48]]
- [[_COMMUNITY_Community 49|Community 49]]
- [[_COMMUNITY_Community 50|Community 50]]
- [[_COMMUNITY_Community 51|Community 51]]
- [[_COMMUNITY_Community 52|Community 52]]

## God Nodes (most connected - your core abstractions)
1. `useSpace()` - 42 edges
2. `cx()` - 24 edges
3. `useMe()` - 21 edges
4. `ApiError` - 17 edges
5. `api` - 16 edges
6. `prisma` - 15 edges
7. `Button` - 15 edges
8. `DocumentScreen()` - 15 edges
9. `useInvalidate()` - 14 edges
10. `Booky()` - 12 edges

## Surprising Connections (you probably didn't know these)
- `createSnapshot()` --calls--> `makeDiff()`  [INFERRED]
  apps/api/src/lib/writing.ts → packages/shared/src/proof.ts
- `verifyProof()` --calls--> `verifyProofChain()`  [INFERRED]
  apps/api/src/lib/writing.ts → packages/shared/src/proof.ts
- `verifyProof()` --calls--> `applyOp()`  [INFERRED]
  apps/api/src/lib/writing.ts → packages/shared/src/textops.ts
- `writeProof()` --calls--> `coalesceOps()`  [INFERRED]
  apps/api/src/seed/story.ts → packages/shared/src/textops.ts
- `seedStory()` --calls--> `countWords()`  [INFERRED]
  apps/api/src/seed/story.ts → packages/shared/src/plaintext.ts

## Import Cycles
- None detected.

## Communities (53 total, 2 thin omitted)

### Community 0 - "Community 0"
Cohesion: 0.20
Nodes (8): CommentCard(), CommentDraft, CommentsPanel(), Props, when(), IconCheck(), IconComment(), IconDots()

### Community 1 - "Community 1"
Cohesion: 0.14
Nodes (30): documentFor(), folderFor(), projectFor(), Viewer, badRequest(), forbidden(), notFound(), parse() (+22 more)

### Community 2 - "Community 2"
Cohesion: 0.11
Nodes (22): HttpError, restoreVersion(), Tx, createSession(), destroySession(), FastifyRequest, generatePassword(), hashToken() (+14 more)

### Community 3 - "Community 3"
Cohesion: 0.13
Nodes (14): ProjectContext, ProjectCtx, useProjectCtx(), useGraph(), useSearch(), Dashboard(), nf(), GraphPage() (+6 more)

### Community 4 - "Community 4"
Cohesion: 0.15
Nodes (16): Props, SOURCE, api, ApiError, App(), queryClient, Props, IconClose() (+8 more)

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
Cohesion: 0.11
Nodes (16): DragItem, Explorer(), Props, IconBooks(), IconChevron(), IconDoc(), IconFocus(), IconFolder() (+8 more)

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
Cohesion: 0.17
Nodes (26): NotesPanel(), PanelNote(), PanelNoteEditor(), Props, useWordCount(), Options, useSaver(), DiffView() (+18 more)

### Community 25 - "Community 25"
Cohesion: 0.07
Nodes (40): assertFolder(), assertProject(), badRequest(), checkLanes(), clone(), commentOf(), createSnapshot(), createVersion() (+32 more)

### Community 26 - "Community 26"
Cohesion: 0.27
Nodes (10): CHAPTERS, CHARACTERS, LaneKey, NODES, RESEARCH, SeedNode, STORYLINES, rng() (+2 more)

### Community 27 - "Community 27"
Cohesion: 0.18
Nodes (10): BlockedKind, ChapterGuard, GuardOptions, key, CommentMark, Uppercase, SelectionMenu(), Props (+2 more)

### Community 28 - "Community 28"
Cohesion: 0.33
Nodes (5): Booky, graphify, Règles produit à ne pas casser, Stack, Tests

### Community 29 - "Community 29"
Cohesion: 0.10
Nodes (28): DrawingContent, DrawingEditor(), apply(), listeners, setThemePref(), ThemePref, useTheme(), ThemeToggle() (+20 more)

### Community 30 - "Community 30"
Cohesion: 0.26
Nodes (12): hashPassword(), ensureAdmin(), ensureDemo(), buildApp(), env, silent, Client, docOf() (+4 more)

### Community 31 - "Community 31"
Cohesion: 0.20
Nodes (13): ChapterSaveInput, createSnapshot(), genesisHash(), getProof(), lockChain(), maybeSnapshot(), recordRejected(), snapshotHash() (+5 more)

### Community 32 - "Community 32"
Cohesion: 0.23
Nodes (9): CursorLane, CursorNode, nowAt(), NowRow, applyOps(), ApplyResult, coalesceOps(), diffToOp() (+1 more)

### Community 33 - "Community 33"
Cohesion: 0.15
Nodes (15): applyDiff(), ChapterReplayInput, genesisHash(), ProofEventRecord, ProofSnapshotRecord, Sha256, SnapDiff, snapshotHash() (+7 more)

### Community 34 - "Community 34"
Cohesion: 0.24
Nodes (11): TextEditor(), checkChapterSave(), doc(), collect(), countWords(), docToPlainText(), isTextblock(), plainTextToDoc() (+3 more)

### Community 35 - "Community 35"
Cohesion: 0.12
Nodes (10): BookyMood, At, Ctx, placeCard(), Rect, Step, STEPS, TourApi (+2 more)

### Community 36 - "Community 36"
Cohesion: 0.47
Nodes (4): GraphLayout, LANE_COLORS, layoutGraph(), sharedNodeY()

### Community 37 - "Community 37"
Cohesion: 0.31
Nodes (8): Certificate(), dur(), ProofPanel(), Replay, ReplayText(), SPEEDS, when(), useProofVerify()

### Community 38 - "Community 38"
Cohesion: 0.14
Nodes (16): useMe(), appSpace, Ctx, demoSpace, Space, SpaceProvider(), TourProvider(), useAutoStartTour() (+8 more)

### Community 39 - "Community 39"
Cohesion: 0.25
Nodes (7): Booky m’a dit « Écriture trop rapide pour être humaine », Comment avoir un compte pour un ami ?, Mes textes sont-ils enregistrés si je ferme l’onglet ?, Pourquoi je ne peux pas coller de texte dans un chapitre ?, Puis-je écrire sur mon téléphone ?, Que se passe-t-il si je restaure une ancienne version ?, Questions fréquentes

### Community 40 - "Community 40"
Cohesion: 0.29
Nodes (7): sendError(), ipSeen(), trustedHops(), authPlugin, demoRoutes(), registerReadRoutes(), writeRoutes()

### Community 41 - "Community 41"
Cohesion: 0.27
Nodes (6): Commands, commentAnchors(), FONTS, HIGHLIGHTS, SIZES, Props

### Community 42 - "Community 42"
Cohesion: 0.12
Nodes (16): Booky(), Props, Window, useProjects(), createExampleProject(), NewProjectButton(), ProjectSettingsModal(), AppShell() (+8 more)

### Community 43 - "Community 43"
Cohesion: 0.29
Nodes (8): ResizeHandle(), Btn(), Item(), Toolbar(), MenuItem(), FocusToggle(), SideResize(), cx()

### Community 44 - "Community 44"
Cohesion: 0.22
Nodes (8): Architecture, Comptes, Déploiement de Booky, Héberger son propre Booky, Images construites par GitHub Actions, Mise en place (une fois), Retour arrière, Sauvegardes

### Community 46 - "Community 46"
Cohesion: 0.29
Nodes (6): Commenter un passage, Le mode focus, Le panneau de notes, Mettre en forme une sélection, Pas de collage dans un chapitre, Écrire un chapitre

### Community 47 - "Community 47"
Cohesion: 0.33
Nodes (5): useTour(), DemoBanner(), Article, ARTICLES, Home()

### Community 48 - "Community 48"
Cohesion: 0.40
Nodes (4): Créer et ranger, Dossiers, notes et schémas, Notes et schémas, Rechercher

### Community 49 - "Community 49"
Cohesion: 0.40
Nodes (4): Construire le graphe, De la scène au chapitre, Le curseur, Lignes de narration et curseur

### Community 50 - "Community 50"
Cohesion: 0.40
Nodes (4): Ce que fait Booky, Ce que la preuve ne dit pas, La preuve d’écriture, La relecture

### Community 51 - "Community 51"
Cohesion: 0.40
Nodes (4): Dans le graphe, Dans un chapitre ou une note, Partout dans un projet, Raccourcis clavier

### Community 52 - "Community 52"
Cohesion: 0.40
Nodes (4): Comparer, Quand une version est créée, Restaurer ou repartir d’une version, Versions : comparer, restaurer

## Knowledge Gaps
- **291 isolated node(s):** `name`, `version`, `private`, `type`, `dev` (+286 more)
  These have ≤1 connection - possible missing edges or undocumented components.
- **2 thin communities (<3 nodes) omitted from report** — run `graphify query` to explore isolated nodes.

## Suggested Questions
_Questions this graph is uniquely positioned to answer:_

- **Why does `docToPlainText()` connect `Community 34` to `Community 24`, `Community 32`?**
  _High betweenness centrality (0.130) - this node is a cross-community bridge._
- **Why does `DocumentScreen()` connect `Community 24` to `Community 43`, `Community 34`, `Community 3`, `Community 38`?**
  _High betweenness centrality (0.078) - this node is a cross-community bridge._
- **Why does `checkChapterSave()` connect `Community 34` to `Community 1`, `Community 31`?**
  _High betweenness centrality (0.065) - this node is a cross-community bridge._
- **What connects `name`, `version`, `private` to the rest of the system?**
  _291 weakly-connected nodes found - possible documentation gaps or missing edges._
- **Should `Community 1` be split into smaller, more focused modules?**
  _Cohesion score 0.14264264264264265 - nodes in this community are weakly interconnected._
- **Should `Community 2` be split into smaller, more focused modules?**
  _Cohesion score 0.10752688172043011 - nodes in this community are weakly interconnected._
- **Should `Community 3` be split into smaller, more focused modules?**
  _Cohesion score 0.13 - nodes in this community are weakly interconnected._