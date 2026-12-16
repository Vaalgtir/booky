# Graph Report - Booky  (2026-12-16)

## Corpus Check
- 107 files · ~120,999 words
- Verdict: corpus is large enough that graph structure adds value.

## Summary
- 768 nodes · 1511 edges · 46 communities (44 shown, 2 thin omitted)
- Extraction: 98% EXTRACTED · 2% INFERRED · 0% AMBIGUOUS · INFERRED: 27 edges (avg confidence: 0.8)
- Token cost: 0 input · 0 output

## Graph Freshness
- Built from commit: `fceb5b73`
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

## God Nodes (most connected - your core abstractions)
1. `useSpace()` - 40 edges
2. `cx()` - 24 edges
3. `useMe()` - 17 edges
4. `ApiError` - 16 edges
5. `prisma` - 15 edges
6. `api` - 15 edges
7. `DocumentScreen()` - 15 edges
8. `Button` - 14 edges
9. `useInvalidate()` - 14 edges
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

## Communities (46 total, 2 thin omitted)

### Community 0 - "Community 0"
Cohesion: 0.21
Nodes (22): Explorer(), HistoryPanel(), useProjectCtx(), useComments(), useGraph(), useInvalidate(), useProject(), useProof() (+14 more)

### Community 1 - "Community 1"
Cohesion: 0.13
Nodes (32): documentFor(), folderFor(), projectFor(), Viewer, badRequest(), forbidden(), notFound(), parse() (+24 more)

### Community 2 - "Community 2"
Cohesion: 0.14
Nodes (18): HttpError, sendError(), authPlugin, createSession(), destroySession(), FastifyRequest, hashToken(), requireSuperAdmin() (+10 more)

### Community 3 - "Community 3"
Cohesion: 0.06
Nodes (53): Booky(), BookyMood, Props, Props, SOURCE, api, ApiError, Window (+45 more)

### Community 4 - "Community 4"
Cohesion: 0.25
Nodes (7): Booky m’a dit « Écriture trop rapide pour être humaine », Comment avoir un compte pour un ami ?, Mes textes sont-ils enregistrés si je ferme l’onglet ?, Pourquoi je ne peux pas coller de texte dans un chapitre ?, Puis-je écrire sur mon téléphone ?, Que se passe-t-il si je restaure une ancienne version ?, Questions fréquentes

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
Nodes (17): DragItem, Props, nf(), IconBooks(), IconChevron(), IconDoc(), IconFocus(), IconFolder() (+9 more)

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
Cohesion: 0.11
Nodes (22): CommentCard(), CommentDraft, CommentsPanel(), Props, when(), NotesPanel(), PanelNote(), PanelNoteEditor() (+14 more)

### Community 25 - "Community 25"
Cohesion: 0.07
Nodes (38): assertFolder(), assertProject(), badRequest(), checkLanes(), clone(), commentOf(), createSnapshot(), createVersion() (+30 more)

### Community 26 - "Community 26"
Cohesion: 0.24
Nodes (11): CHAPTERS, CHARACTERS, LaneKey, NODES, RESEARCH, SeedNode, STORYLINES, drawingOfPort() (+3 more)

### Community 27 - "Community 27"
Cohesion: 0.10
Nodes (21): BlockedKind, ChapterGuard, GuardOptions, key, Commands, commentAnchors(), CommentMark, FONTS (+13 more)

### Community 28 - "Community 28"
Cohesion: 0.33
Nodes (5): Booky, graphify, Règles produit à ne pas casser, Stack, Tests

### Community 29 - "Community 29"
Cohesion: 0.10
Nodes (28): DrawingContent, DrawingEditor(), apply(), listeners, setThemePref(), ThemePref, useTheme(), ThemeToggle() (+20 more)

### Community 30 - "Community 30"
Cohesion: 0.23
Nodes (14): hashPassword(), ensureAdmin(), ensureDemo(), buildApp(), Db, prisma, env, silent (+6 more)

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
Cohesion: 0.27
Nodes (10): checkChapterSave(), doc(), collect(), countWords(), docToPlainText(), isTextblock(), plainTextToDoc(), PMNode (+2 more)

### Community 35 - "Community 35"
Cohesion: 0.29
Nodes (6): Commenter un passage, Le mode focus, Le panneau de notes, Mettre en forme une sélection, Pas de collage dans un chapitre, Écrire un chapitre

### Community 36 - "Community 36"
Cohesion: 0.33
Nodes (5): generatePassword(), args, [email, name = '', given], normalized, superAdmin

### Community 37 - "Community 37"
Cohesion: 0.20
Nodes (12): DiffView(), Certificate(), dur(), ProofPanel(), Replay, ReplayText(), SPEEDS, useReplay() (+4 more)

### Community 38 - "Community 38"
Cohesion: 0.24
Nodes (7): ProjectContext, ProjectCtx, DemoBanner(), ProjectLayout(), IconBack(), IconHome(), IconLogout()

### Community 39 - "Community 39"
Cohesion: 0.40
Nodes (4): Créer et ranger, Dossiers, notes et schémas, Notes et schémas, Rechercher

### Community 40 - "Community 40"
Cohesion: 0.40
Nodes (4): Construire le graphe, De la scène au chapitre, Le curseur, Lignes de narration et curseur

### Community 41 - "Community 41"
Cohesion: 0.40
Nodes (4): Ce que fait Booky, Ce que la preuve ne dit pas, La preuve d’écriture, La relecture

### Community 42 - "Community 42"
Cohesion: 0.40
Nodes (4): Dans le graphe, Dans un chapitre ou une note, Partout dans un projet, Raccourcis clavier

### Community 43 - "Community 43"
Cohesion: 0.40
Nodes (4): Comparer, Quand une version est créée, Restaurer ou repartir d’une version, Versions : comparer, restaurer

### Community 44 - "Community 44"
Cohesion: 0.22
Nodes (8): Architecture, Comptes, Déploiement de Booky, Héberger son propre Booky, Images construites par GitHub Actions, Mise en place (une fois), Retour arrière, Sauvegardes

## Knowledge Gaps
- **288 isolated node(s):** `name`, `version`, `private`, `type`, `dev` (+283 more)
  These have ≤1 connection - possible missing edges or undocumented components.
- **2 thin communities (<3 nodes) omitted from report** — run `graphify query` to explore isolated nodes.

## Suggested Questions
_Questions this graph is uniquely positioned to answer:_

- **Why does `docToPlainText()` connect `Community 34` to `Community 24`, `Community 0`, `Community 32`?**
  _High betweenness centrality (0.146) - this node is a cross-community bridge._
- **Why does `DocumentScreen()` connect `Community 0` to `Community 34`, `Community 3`, `Community 37`, `Community 24`, `Community 27`?**
  _High betweenness centrality (0.086) - this node is a cross-community bridge._
- **Why does `checkChapterSave()` connect `Community 34` to `Community 1`, `Community 31`?**
  _High betweenness centrality (0.080) - this node is a cross-community bridge._
- **What connects `name`, `version`, `private` to the rest of the system?**
  _288 weakly-connected nodes found - possible documentation gaps or missing edges._
- **Should `Community 1` be split into smaller, more focused modules?**
  _Cohesion score 0.13205128205128205 - nodes in this community are weakly interconnected._
- **Should `Community 2` be split into smaller, more focused modules?**
  _Cohesion score 0.13666666666666666 - nodes in this community are weakly interconnected._
- **Should `Community 3` be split into smaller, more focused modules?**
  _Cohesion score 0.05663474692202462 - nodes in this community are weakly interconnected._