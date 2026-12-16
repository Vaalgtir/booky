import type { GraphDTO, ProjectDTO, UserDTO } from '@booky/shared';
import { useQueryClient } from '@tanstack/react-query';
import {
  createContext,
  type ReactNode,
  useCallback,
  useContext,
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import { createPortal } from 'react-dom';
import { useLocation, useNavigate } from 'react-router';
import { toast } from 'sonner';
import { Booky, type BookyMood } from '../../components/brand/Booky';
import { Button } from '../../components/ui';
import { api } from '../../lib/api';
import { useMe } from '../../lib/queries';
import { demoSpace } from '../../lib/space';
import { TOUR_SELECT_SCENE } from './events';

/*
 * Visite guidée. Elle se déroule dans la démo (un vrai projet d'exemple, modifiable, jamais
 * enregistré) : chaque étape mène à la bonne page, met en surbrillance l'élément dont elle
 * parle et, quand c'est utile, laisse la personne s'en servir. À la première connexion, on
 * bascule dans la démo le temps de la visite, puis on revient sur le compte.
 */

type At = 'dash' | 'graph' | 'doc' | 'any';

interface Step {
  at: At;
  /** Valeur `data-tour` de l'élément à montrer ; sans cible, la bulle est centrée. */
  target?: string;
  mood: BookyMood;
  title: string;
  body: string;
  /** Ce que la personne peut faire elle-même : la zone en surbrillance reste cliquable. */
  todo?: string;
  /** Étape réussie (on passe à la suivante) quand l'action attendue est faite. */
  done?: (path: string) => boolean;
  /** Bouton « suivant » remplacé : fait l'action à la place de la personne. */
  next?: { label: string; run: () => void };
  /** Relancée tant que la cible manque (ex. sélectionner une scène). */
  prepare?: () => void;
}

const q = (target: string) => document.querySelector<HTMLElement>(`[data-tour="${target}"]`);
const selectScene = () => window.dispatchEvent(new Event(TOUR_SELECT_SCENE));

const STEPS: Step[] = [
  {
    at: 'dash',
    mood: 'sourit',
    title: 'Bonjour, moi c’est Booky',
    body: 'Je vous emmène dans un projet d’exemple, un petit roman déjà commencé, pour vous montrer chaque outil en vrai. Touchez à tout : rien n’est enregistré. À la fin, vous retrouvez votre compte.',
  },
  {
    at: 'dash',
    target: 'sections',
    mood: 'neutre',
    title: 'Les sections du projet',
    body: 'Chaque livre a son tableau de bord, sa vue graphique et sa recherche plein texte. Cette barre reste en place quand vous passez d’une page à l’autre.',
  },
  {
    at: 'dash',
    target: 'explorer',
    mood: 'lit',
    title: 'L’explorateur de fichiers',
    body: 'Tout le livre est rangé ici : chapitres, recherches, personnages. Survolez un dossier pour y ajouter un chapitre, une note ou un schéma ; le menu « … » le renomme ou le déplace.',
  },
  {
    at: 'dash',
    target: 'stats',
    mood: 'neutre',
    title: 'Où en est le livre',
    body: 'Mots écrits, chapitres, personnages, scènes : le tableau de bord fait le point dès que vous ouvrez le projet.',
  },
  {
    at: 'dash',
    target: 'chapters',
    mood: 'lit',
    title: 'Les chapitres dans l’ordre de l’histoire',
    body: 'Ils sont classés selon le moment de leur scène dans la vue graphique, pas selon leur date d’écriture. Le cadenas rappelle qu’un chapitre s’écrit à la main.',
  },
  {
    at: 'dash',
    target: 'dash-graph',
    mood: 'sourit',
    title: 'Direction la vue graphique',
    body: 'C’est le cœur de Booky : l’histoire vue comme des lignes qui se croisent.',
    todo: 'Cliquez sur « Vue graphique ».',
    done: (path) => path === '/demo/graphe',
  },
  {
    at: 'graph',
    target: 'graph',
    mood: 'neutre',
    title: 'Une ligne par personnage',
    body: 'Chaque couleur suit un personnage dans le temps, de gauche à droite. Quand plusieurs personnages vivent la même scène, leurs lignes s’y rejoignent sur un point plus gros. Un point plein signale une scène qui a déjà son chapitre.',
  },
  {
    at: 'graph',
    target: 'add-line',
    mood: 'ecrit',
    title: 'Ajouter un personnage',
    body: '« Ligne » crée un personnage, ou une intrigue. Pour en renommer un ou changer sa couleur, cliquez sur son nom à gauche du graphe.',
  },
  {
    at: 'graph',
    target: 'graph',
    mood: 'ecrit',
    title: 'Poser et déplacer les scènes',
    body: 'Double-cliquez sur une ligne pour y poser une nouvelle scène. Faites glisser une scène pour la déplacer dans le temps.',
    todo: 'Essayez : c’est la démo, rien ne casse.',
  },
  {
    at: 'graph',
    target: 'cursor',
    mood: 'lit',
    title: 'Le curseur du temps',
    body: 'Il fait voyager une ligne orange dans l’histoire. À chaque position, Booky dit ce que fait chaque personnage à ce moment-là.',
    todo: 'Faites glisser le curseur.',
  },
  {
    at: 'graph',
    target: 'graph-side',
    mood: 'lit',
    title: 'À ce moment',
    body: 'Ce panneau suit le curseur : une carte par personnage, avec son action du moment. Cliquez sur une carte pour ouvrir la scène.',
  },
  {
    at: 'graph',
    target: 'graph',
    mood: 'neutre',
    title: 'Ouvrir une scène',
    body: 'Une scène réunit un titre, un moment, un résumé et ce que fait chaque personnage présent.',
    todo: 'Cliquez sur un point d’une ligne.',
    done: () => !!q('scene'),
    next: { label: 'Montrez-moi', run: selectScene },
  },
  {
    at: 'graph',
    target: 'scene',
    mood: 'neutre',
    title: 'La fiche de la scène',
    body: 'Tout s’y modifie sur place. « Recherches » ouvre dans l’explorateur le dossier de notes de la scène : documentation, plans, schémas.',
    prepare: selectScene,
  },
  {
    at: 'graph',
    target: 'open-chapter',
    mood: 'ecrit',
    title: 'Du graphe au chapitre',
    body: 'Chaque scène peut avoir son chapitre. S’il n’existe pas encore, Booky le crée et le range pour vous.',
    todo: 'Cliquez sur le bouton du chapitre, en surbrillance.',
    done: (path) => path.startsWith('/demo/d/'),
    prepare: selectScene,
    next: { label: 'Ouvrir le chapitre', run: () => q('open-chapter')?.click() },
  },
  {
    at: 'doc',
    target: 'doc-text',
    mood: 'ecrit',
    title: 'Un chapitre s’écrit à la main',
    body: 'Ici, pas de copier-coller : Booky garde le journal de votre frappe, qui prouve que le livre est bien de vous. Les notes, elles, acceptent le collage.',
    todo: 'Écrivez une phrase, puis essayez de coller un texte.',
  },
  {
    at: 'doc',
    target: 'doc-toolbar',
    mood: 'neutre',
    title: 'Mise en forme et enregistrement',
    body: 'Gras, titres, listes, et le nombre de mots. Sélectionnez un passage : un menu apparaît (surlignage, majuscules, police, commentaire). La mise en forme ne touche pas aux mots, donc pas à la preuve. Tout s’enregistre seul.',
  },
  {
    at: 'doc',
    target: 'doc-notes',
    mood: 'lit',
    title: 'Vos notes à côté du chapitre',
    body: '⌘J ouvre un panneau de notes à droite : relisez et modifiez vos recherches sans quitter l’écriture. Sa largeur se règle à la souris.',
  },
  {
    at: 'doc',
    target: 'doc-comments',
    mood: 'neutre',
    title: 'Les commentaires',
    body: 'Sélectionnez un passage puis « Commenter » : le passage est surligné, et la discussion se range dans ce panneau.',
  },
  {
    at: 'doc',
    target: 'doc-history',
    mood: 'neutre',
    title: 'Rien ne se perd',
    body: 'L’historique garde chaque version : comparez-les, restaurez-en une, ou repartez d’une ancienne dans un nouveau document. Pour un chapitre, il montre aussi la preuve d’écriture, rejouable frappe par frappe.',
  },
  {
    at: 'doc',
    target: 'doc-focus',
    mood: 'dort',
    title: 'Le mode focus',
    body: 'Plein écran, rien que votre texte : la barre latérale disparaît. Vos notes restent à portée avec ⌘J, et Échap vous ramène ici.',
  },
  {
    at: 'any',
    mood: 'sourit',
    title: 'À vous d’écrire',
    body: 'La visite est finie. Vous pourrez la relancer à tout moment depuis « Aide et tutoriels », où chaque outil a aussi sa fiche.',
  },
];

const LAST = STEPS.length - 1;

/* ---------- État de la visite (gardé pour l'onglet) ---------- */

const KEY = 'booky-tour';
const DONE_KEY = 'booky-tour-done';

interface TourApi {
  /** Étape en cours, ou null hors visite. */
  step: number | null;
  /** La visite a été terminée ou quittée dans cet onglet : ne pas la relancer d'office. */
  doneThisTab: boolean;
  start: () => Promise<void>;
  go: (step: number) => void;
  /** Termine la visite ; connecté, revient sur le compte (ou sur `to`). */
  finish: (to?: string) => Promise<void>;
}

const Ctx = createContext<TourApi | null>(null);

export function useTour() {
  const ctx = useContext(Ctx);
  if (!ctx) throw new Error('useTour hors de TourProvider');
  return ctx;
}

const readStep = () => {
  const n = Number(sessionStorage.getItem(KEY));
  return sessionStorage.getItem(KEY) !== null && n >= 0 && n <= LAST ? n : null;
};

const resetDemoData = async () => {
  const { resetDemo } = await import('../../demo/backend');
  resetDemo();
};

export function TourProvider({ children }: { children: ReactNode }) {
  const qc = useQueryClient();
  const nav = useNavigate();
  const me = useMe();
  const [step, setStep] = useState<number | null>(readStep);
  const [doneThisTab, setDone] = useState(() => sessionStorage.getItem(DONE_KEY) === '1');

  const go = useCallback((n: number) => {
    const v = Math.max(0, Math.min(LAST, n));
    sessionStorage.setItem(KEY, String(v));
    setStep(v);
  }, []);

  const start = useCallback(async () => {
    // Connecté : la démo repart de son état d'origine, pour que la visite tombe juste.
    if (me.data) {
      await resetDemoData();
      qc.removeQueries({ queryKey: [demoSpace.apiBase] });
    }
    go(0);
    nav('/demo');
  }, [me.data, qc, nav, go]);

  const finish = useCallback(
    async (to?: string) => {
      sessionStorage.removeItem(KEY);
      sessionStorage.setItem(DONE_KEY, '1');
      setStep(null);
      setDone(true);
      if (!me.data) return; // Visiteur de la démo : il y reste.
      try {
        const user = await api.post<UserDTO>('/api/me/onboarded');
        qc.setQueryData(['me'], user);
      } catch {
        // La visite reviendra à la prochaine connexion : rien de grave.
      }
      nav(to ?? '/app');
      await resetDemoData();
      qc.removeQueries({ queryKey: [demoSpace.apiBase] });
    },
    [me.data, qc, nav],
  );

  const value = useMemo(
    () => ({ step, doneThisTab, start, go, finish }),
    [step, doneThisTab, start, go, finish],
  );
  return (
    <Ctx.Provider value={value}>
      {children}
      {step !== null && <TourOverlay step={step} />}
    </Ctx.Provider>
  );
}

/* ---------- Affichage ---------- */

const PAD = 6;
const GAP = 14;
const CARD_W = 360;

interface Rect {
  top: number;
  left: number;
  width: number;
  height: number;
}

const sameRect = (a: Rect | null, b: Rect | null) =>
  a === b ||
  (!!a && !!b && a.top === b.top && a.left === b.left && a.width === b.width && a.height === b.height);

/**
 * L'adresse réelle : react-router navigue en transition (pages chargées à la demande), donc la
 * location rendue peut retarder sur l'URL ; c'est l'URL qui fait foi pour la visite.
 */
const currentPath = () => window.location.pathname;

const onRoute = (at: At, path: string) =>
  at === 'any' ||
  (at === 'dash' && path === '/demo') ||
  (at === 'graph' && path === '/demo/graphe') ||
  (at === 'doc' && path.startsWith('/demo/d/'));

/** Le chapitre que la visite ouvre si l'on y arrive sans passer par la scène. */
async function chapterPath() {
  const { id } = await api.get<{ id: string }>('/api/demo/project');
  const graph = await api.get<GraphDTO>(`/api/demo/projects/${id}/graph`);
  const node =
    graph.nodes.find((n) => n.chapterDocId && n.lanes.length > 1) ?? graph.nodes.find((n) => n.chapterDocId);
  return node?.chapterDocId ? demoSpace.docPath(id, node.chapterDocId) : '/demo';
}

function TourOverlay({ step }: { step: number }) {
  const { go, finish } = useTour();
  const me = useMe();
  const qc = useQueryClient();
  const nav = useNavigate();
  const { pathname } = useLocation();
  const s = STEPS[step] as Step;
  const inDemo = pathname === '/demo' || pathname.startsWith('/demo/');

  const [rect, setRect] = useState<Rect | null>(null);
  const [view, setView] = useState({ w: window.innerWidth, h: window.innerHeight });
  const [cardH, setCardH] = useState(240);
  const [creating, setCreating] = useState(false);
  const card = useRef<HTMLDivElement>(null);
  const primary = useRef<HTMLButtonElement>(null);

  // Chaque étape mène à sa page, seulement au changement d'étape : on ne ramène pas de force
  // quelqu'un qui explore pendant une étape interactive (et `nav` change à chaque navigation).
  const navRef = useRef(nav);
  navRef.current = nav;
  useEffect(() => {
    const at = STEPS[step]!.at;
    if (onRoute(at, currentPath())) return;
    const go = navRef.current;
    if (at === 'dash') go('/demo');
    else if (at === 'graph') go('/demo/graphe');
    else if (at === 'doc') chapterPath().then(go, () => go('/demo'));
  }, [step]);

  // Suivre la cible à chaque image (défilement, redimensionnement, chargement), et repérer
  // l'action attendue. `armed` : l'étape a été vue sur sa page, pour qu'un retour en arrière
  // ne la valide pas d'office.
  useEffect(() => {
    let raf = 0;
    let armed = false;
    let lastPrep = 0;
    let scrolled = false;
    const tick = (now: number) => {
      const st = STEPS[step]!;
      const p = currentPath();
      if (onRoute(st.at, p)) armed = true;
      if (armed && st.done?.(p)) {
        go(step + 1);
        return;
      }
      const el = st.target ? q(st.target) : null;
      const r = el?.getBoundingClientRect();
      const next =
        r && r.width > 0 && r.height > 0
          ? { top: r.top, left: r.left, width: r.width, height: r.height }
          : null;
      setRect((old) => (sameRect(old, next) ? old : next));
      if (el && !scrolled) {
        scrolled = true;
        el.scrollIntoView({ block: 'nearest', inline: 'nearest' });
      }
      if (!el && st.prepare && onRoute(st.at, p) && now - lastPrep > 400) {
        lastPrep = now;
        st.prepare();
      }
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    const onResize = () => setView({ w: window.innerWidth, h: window.innerHeight });
    window.addEventListener('resize', onResize);
    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener('resize', onResize);
    };
  }, [step, go]);

  useLayoutEffect(() => {
    if (card.current) setCardH(card.current.offsetHeight);
  });

  // Sur une étape à lire, le focus va au bouton ; sur une étape à faire, on le laisse à la page.
  useEffect(() => {
    if (!STEPS[step]!.todo) primary.current?.focus({ preventScroll: true });
  }, [step]);

  const copyExample = async () => {
    setCreating(true);
    try {
      const project = await api.post<ProjectDTO>('/api/projects/example');
      await qc.invalidateQueries({ queryKey: ['projects'] });
      await finish(`/app/p/${project.id}`);
    } catch {
      toast.error('Le projet d’exemple n’a pas pu être créé.');
    } finally {
      setCreating(false);
    }
  };

  // Sortie de la démo en pleine visite (retour arrière du navigateur…) : la visite attend.
  if (!inDemo) {
    return createPortal(
      <div className="fixed right-4 bottom-4 z-[200] flex items-center gap-3 rounded-xl border border-line bg-bg px-4 py-3 shadow-2xl">
        <Booky mood="mini" size={28} />
        <span className="text-sm text-ink">Visite guidée en pause</span>
        <Button
          size="sm"
          variant="primary"
          onClick={() => nav(STEPS[step]!.at === 'graph' ? '/demo/graphe' : '/demo')}
        >
          Reprendre
        </Button>
        <Button size="sm" variant="ghost" onClick={() => finish(pathname)}>
          Terminer
        </Button>
      </div>,
      document.body,
    );
  }

  const hole = rect && {
    top: rect.top - PAD,
    left: rect.left - PAD,
    width: rect.width + PAD * 2,
    height: rect.height + PAD * 2,
  };
  const cardW = Math.min(CARD_W, view.w - 24);
  const pos = placeCard(hole, cardW, cardH, view.w, view.h);
  const interactive = !!s.todo;
  const last = step === LAST;

  return createPortal(
    <div className="pointer-events-none fixed inset-0 z-[200]" aria-live="polite">
      {hole ? (
        <>
          {/* Voile autour de la cible ; la cible elle-même reste visible. */}
          <div
            className="tour-hole pointer-events-none fixed rounded-xl transition-all duration-300 ease-out motion-reduce:transition-none"
            style={{ ...hole, boxShadow: '0 0 0 2px var(--accent), 0 0 0 9999px rgba(12, 13, 16, 0.62)' }}
          />
          {/* Bloque les clics hors de la cible (et sur la cible si l'étape n'est qu'à lire). */}
          <div
            className="pointer-events-auto fixed inset-x-0 top-0"
            style={{ height: Math.max(0, hole.top) }}
          />
          <div
            className="pointer-events-auto fixed inset-x-0 bottom-0"
            style={{ top: hole.top + hole.height }}
          />
          <div
            className="pointer-events-auto fixed left-0"
            style={{ top: hole.top, height: hole.height, width: Math.max(0, hole.left) }}
          />
          <div
            className="pointer-events-auto fixed right-0"
            style={{ top: hole.top, height: hole.height, left: hole.left + hole.width }}
          />
          {!interactive && <div className="pointer-events-auto fixed" style={hole} />}
        </>
      ) : (
        <div className="pointer-events-auto fixed inset-0 bg-[rgba(12,13,16,0.62)]" />
      )}

      <div
        ref={card}
        role="dialog"
        aria-label={`Visite guidée, étape ${step + 1} sur ${STEPS.length} : ${s.title}`}
        className="pointer-events-auto fixed flex flex-col gap-3 rounded-2xl border border-line bg-bg p-4 text-ink shadow-2xl transition-[top,left] duration-300 ease-out motion-reduce:transition-none"
        style={{ width: cardW, top: pos.top, left: pos.left }}
      >
        <div className="flex items-start gap-3">
          <Booky mood={s.mood} size={52} className="shrink-0 text-strong" />
          <div className="min-w-0">
            <div className="text-[11px] font-semibold tracking-wide text-accent-text uppercase">
              Visite guidée · {step + 1} / {STEPS.length}
            </div>
            <h2 className="m-0 mt-0.5 text-[16px] font-semibold text-strong">{s.title}</h2>
          </div>
        </div>
        <p className="m-0 text-[14px] leading-relaxed">{s.body}</p>
        {s.todo && (
          <p className="m-0 flex items-start gap-2 rounded-lg bg-accent-soft px-3 py-2 text-[13.5px] font-medium text-accent-soft-text">
            <span className="mt-1.5 h-2 w-2 shrink-0 animate-pulse rounded-full bg-accent" />
            {s.todo}
          </p>
        )}
        <div className="h-1 overflow-hidden rounded-full bg-chip" aria-hidden>
          <div
            className="h-full rounded-full bg-accent transition-[width] duration-300"
            style={{ width: `${((step + 1) / STEPS.length) * 100}%` }}
          />
        </div>
        {last ? (
          <div className="flex flex-wrap items-center justify-end gap-2">
            <Button size="sm" variant="ghost" onClick={() => go(step - 1)}>
              Retour
            </Button>
            {me.data && (
              <Button size="sm" disabled={creating} onClick={copyExample}>
                {creating ? 'Création…' : 'Copier ce projet chez moi'}
              </Button>
            )}
            <Button ref={primary} size="sm" variant="primary" onClick={() => finish()}>
              {me.data ? 'Aller à mes projets' : 'Terminer'}
            </Button>
          </div>
        ) : (
          <div className="flex items-center gap-2">
            <Button size="sm" variant="ghost" className="text-muted" onClick={() => finish()}>
              Quitter la visite
            </Button>
            <span className="flex-1" />
            {step > 0 && (
              <Button size="sm" onClick={() => go(step - 1)}>
                Retour
              </Button>
            )}
            <Button
              ref={primary}
              size="sm"
              variant="primary"
              onClick={() => (s.next ? s.next.run() : go(step + 1))}
            >
              {s.next?.label ?? (step === 0 ? 'C’est parti' : 'Suivant')}
            </Button>
          </div>
        )}
      </div>
    </div>,
    document.body,
  );
}

/** Place la bulle à côté de la cible : dessous, à droite, dessus, à gauche, sinon en bas à droite. */
function placeCard(hole: Rect | null, w: number, h: number, vw: number, vh: number) {
  const m = 12;
  const clampX = (x: number) => Math.max(m, Math.min(vw - w - m, x));
  const clampY = (y: number) => Math.max(m, Math.min(vh - h - m, y));
  if (!hole) return { top: clampY((vh - h) / 2), left: clampX((vw - w) / 2) };
  const bottom = hole.top + hole.height;
  const right = hole.left + hole.width;
  if (bottom + GAP + h <= vh - m) return { top: bottom + GAP, left: clampX(hole.left) };
  if (right + GAP + w <= vw - m) return { top: clampY(hole.top), left: right + GAP };
  if (hole.top - GAP - h >= m) return { top: hole.top - GAP - h, left: clampX(hole.left) };
  if (hole.left - GAP - w >= m) return { top: clampY(hole.top), left: hole.left - GAP - w };
  // Cible trop grande (le graphe, le texte) : la bulle se pose dans un coin, par-dessus.
  return { top: vh - h - m - 8, left: vw - w - m - 8 };
}

/** À la première connexion, la visite démarre d'elle-même (une fois par onglet). */
export function useAutoStartTour(user: UserDTO | null | undefined) {
  const tour = useTour();
  const pending = !!user && !user.onboardedAt && tour.step === null && !tour.doneThisTab;
  const started = useRef(false);
  useEffect(() => {
    if (pending && !started.current) {
      started.current = true;
      tour.start();
    }
  }, [pending, tour]);
  return pending;
}
