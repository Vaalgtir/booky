import { useState } from 'react';
import { Link } from 'react-router';
import { Booky } from '../components/brand/Booky';
import { IconMoon, IconSun } from '../components/ui/icons';
import { ACCESS_MAILTO, CONTACT_EMAIL } from '../lib/contact';
import { useMe } from '../lib/queries';
import { useTheme } from '../lib/theme';

const FEATURES = [
  {
    shot: 'graphe',
    title: 'Une ligne par personnage',
    text: 'Placez vos scènes sur un axe commun. Quand deux personnages se rencontrent, leurs lignes se rejoignent sur la même scène.',
  },
  {
    shot: 'curseur',
    title: 'Le curseur « à ce moment-là »',
    text: 'Glissez le curseur : Booky vous dit ce que fait chaque personnage au même instant. Fini les incohérences de chronologie.',
  },
  {
    shot: 'recherches',
    title: 'Recherches, notes et schémas',
    text: 'Dossiers et sous-dossiers, notes libres où le copier-coller est permis, schémas dessinés à main levée. Chaque scène peut avoir son dossier.',
  },
  {
    shot: 'focus',
    title: 'Le mode focus',
    text: 'Plein écran, une colonne de texte, rien d’autre. La ligne en cours reste au milieu de l’écran, comme sur une machine à écrire.',
  },
  {
    shot: 'historique',
    title: 'Toutes vos versions',
    text: 'Comparez deux versions mot à mot, revenez en arrière ou repartez d’un ancien jet sans rien perdre du reste.',
  },
  {
    shot: 'sombre',
    title: 'Clair ou sombre',
    text: 'Un thème clair pour la journée, un thème sombre pour les sessions de nuit. Booky suit votre système ou votre choix.',
  },
];

/** Capture d'écran générée par scripts/screenshots.ts ; cadre vide tant qu'elle n'existe pas. */
function Shot({ name, alt }: { name: string; alt: string }) {
  const [missing, setMissing] = useState(false);
  return (
    <div className="aspect-[16/10] overflow-hidden rounded-xl border border-line bg-side">
      {missing ? (
        <div className="flex h-full items-center justify-center text-muted">
          <Booky mood="dort" size={56} />
        </div>
      ) : (
        <img
          src={`/screens/${name}.png`}
          alt={alt}
          loading="lazy"
          onError={() => setMissing(true)}
          className="h-full w-full object-cover object-top"
        />
      )}
    </div>
  );
}

const LANES = [
  {
    name: 'Maëlle',
    color: '#E0583A',
    d: 'M 20 40 C 120 40, 140 90, 220 90 L 300 90 C 360 90, 380 40, 470 40 L 580 40',
  },
  { name: 'Yann', color: '#3B82F6', d: 'M 20 90 L 300 90 C 360 90, 380 140, 470 140 L 580 140' },
  {
    name: 'Soizic',
    color: '#16A34A',
    d: 'M 20 140 C 100 140, 130 190, 200 190 L 400 190 C 440 190, 460 210, 580 210',
  },
  { name: 'Corentin', color: '#A855F7', d: 'M 20 240 C 120 240, 150 210, 220 210 L 580 210' },
];

/** Illustration du hero : les lignes de narration de la démo, en SVG. */
function HeroGraph() {
  return (
    <div className="rounded-2xl border border-line bg-bg p-4 shadow-sm">
      <div className="mb-2 flex items-center justify-between text-xs text-muted">
        <span>Le Phare d’Ys · lignes de narration</span>
        <span className="rounded bg-accent-soft px-1.5 py-0.5 text-accent-soft-text">Jour 4</span>
      </div>
      <svg
        viewBox="0 0 600 270"
        className="w-full"
        role="img"
        aria-label="Quatre lignes de personnages qui se croisent"
      >
        {LANES.map((l) => (
          <path key={l.name} d={l.d} fill="none" stroke={l.color} strokeWidth={3} strokeLinecap="round" />
        ))}
        {[
          [220, 90],
          [300, 90],
          [470, 40],
          [470, 140],
          [200, 190],
          [400, 190],
          [520, 210],
        ].map(([x, y]) => (
          <circle
            key={`${x}-${y}`}
            cx={x}
            cy={y}
            r={7}
            fill="var(--bg)"
            stroke="var(--strong)"
            strokeWidth={2}
          />
        ))}
        <line x1={430} y1={10} x2={430} y2={260} stroke="#E0583A" strokeDasharray="4 4" strokeWidth={1.5} />
        {LANES.map((l, i) => (
          <text key={l.name} x={24} y={[30, 80, 130, 262][i]} fontSize={11} fill="var(--muted)">
            {l.name}
          </text>
        ))}
      </svg>
      <ul className="mt-2 grid gap-1 text-[13px] text-ink sm:grid-cols-2">
        <li>
          <b className="text-[#E0583A]">Maëlle</b> repart seule vers le phare
        </li>
        <li>
          <b className="text-[#3B82F6]">Yann</b> fouille les archives
        </li>
        <li>
          <b className="text-[#16A34A]">Soizic</b> retrouve Corentin au port
        </li>
        <li>
          <b className="text-[#A855F7]">Corentin</b> retrouve Soizic au port
        </li>
      </ul>
    </div>
  );
}

const ACTIVITY = [8, 14, 22, 30, 26, 18, 34, 41, 38, 29, 12, 6, 0, 0, 10, 24, 36, 44, 40, 33, 27, 31, 22, 15];

function ProofCard() {
  const max = Math.max(...ACTIVITY);
  return (
    <div className="rounded-2xl border border-line bg-bg p-5 shadow-sm">
      <div className="flex items-center justify-between text-xs text-muted">
        <span>Chapitre 7 · caractères par minute</span>
        <span>3 h 12 de frappe</span>
      </div>
      <div className="mt-4 flex h-28 items-end gap-1" aria-hidden>
        {ACTIVITY.map((v, i) => (
          <div
            key={i}
            className="flex-1 rounded-t bg-accent/70"
            style={{ height: `${Math.max(2, (v / max) * 100)}%` }}
          />
        ))}
      </div>
      <div className="mt-4 flex flex-wrap gap-2 text-xs">
        {['Aucun collage', '212 instantanés', 'Chaîne vérifiée'].map((t) => (
          <span key={t} className="rounded-full bg-chip px-2.5 py-1 text-ink">
            ✓ {t}
          </span>
        ))}
      </div>
    </div>
  );
}

function Ctas() {
  return (
    <div className="flex flex-wrap gap-3">
      <a
        href={ACCESS_MAILTO}
        className="rounded-lg bg-primary px-4 py-2.5 text-sm font-medium text-primary-text no-underline hover:opacity-90"
      >
        Demander un accès
      </a>
      <Link
        to="/demo"
        className="rounded-lg border border-line bg-bg px-4 py-2.5 text-sm font-medium text-ink no-underline hover:bg-hover"
      >
        Tester la démo
      </Link>
    </div>
  );
}

export function Landing() {
  const me = useMe();
  const { resolved, setPref } = useTheme();

  return (
    <div className="min-h-screen bg-page text-ink">
      <header className="sticky top-0 z-10 border-b border-line bg-page/90 backdrop-blur">
        <div className="mx-auto flex h-14 max-w-6xl items-center gap-6 px-6">
          <Link
            to="/"
            className="flex items-center gap-2 font-serif text-lg font-semibold text-strong no-underline"
          >
            <Booky mood="mini" size={28} /> Booky
          </Link>
          <nav className="hidden flex-1 gap-5 text-sm md:flex">
            <a href="#fonctionnalites" className="text-muted no-underline hover:text-ink">
              Fonctionnalités
            </a>
            <a href="#ecriture-humaine" className="text-muted no-underline hover:text-ink">
              Écriture humaine
            </a>
            <Link to="/demo" className="text-muted no-underline hover:text-ink">
              Démo
            </Link>
          </nav>
          <div className="ml-auto flex items-center gap-2">
            <button
              type="button"
              aria-label="Changer de thème"
              onClick={() => setPref(resolved === 'dark' ? 'light' : 'dark')}
              className="inline-flex h-8 w-8 items-center justify-center rounded-md text-muted hover:bg-hover hover:text-ink"
            >
              {resolved === 'dark' ? <IconSun /> : <IconMoon />}
            </button>
            <Link
              to={me.data ? '/app' : '/login'}
              className="rounded-lg border border-line bg-bg px-3 py-1.5 text-sm text-ink no-underline hover:bg-hover"
            >
              {me.data ? 'Mes projets' : 'Se connecter'}
            </Link>
          </div>
        </div>
      </header>

      <main>
        <section className="mx-auto grid max-w-6xl items-center gap-12 px-6 py-16 md:grid-cols-[1fr_1.1fr] md:py-24">
          <div className="flex flex-col gap-5">
            <span className="w-fit rounded-full bg-accent-soft px-3 py-1 text-xs font-medium text-accent-soft-text">
              Gratuit · sur invitation
            </span>
            <h1 className="font-serif text-4xl font-semibold leading-tight text-strong md:text-5xl">
              Votre livre, écrit de votre main.
            </h1>
            <p className="text-lg leading-relaxed text-ink">
              Suivez chaque personnage sur sa ligne de narration, rangez vos recherches, puis écrivez vos
              chapitres en mode focus. Booky garde la trace de chaque mot tapé : votre manuscrit prouve qu’il
              est humain.
            </p>
            <Ctas />
            <p className="text-sm text-muted">
              La démo s’ouvre sans compte, sur un projet d’exemple : modifiez tout, rien n’est enregistré.
            </p>
          </div>
          <HeroGraph />
        </section>

        <section id="fonctionnalites" className="mx-auto max-w-6xl scroll-mt-16 px-6 py-16">
          <h2 className="font-serif text-3xl font-semibold text-strong">Tout votre livre au même endroit</h2>
          <div className="mt-10 grid gap-x-8 gap-y-12 md:grid-cols-2 lg:grid-cols-3">
            {FEATURES.map((f) => (
              <article key={f.shot} className="flex flex-col gap-3">
                <Shot name={f.shot} alt={`Capture : ${f.title}`} />
                <h3 className="font-semibold text-strong">{f.title}</h3>
                <p className="text-[15px] leading-relaxed text-ink">{f.text}</p>
              </article>
            ))}
          </div>
        </section>

        <section id="ecriture-humaine" className="scroll-mt-16 border-y border-line bg-side">
          <div className="mx-auto grid max-w-6xl items-center gap-12 px-6 py-20 md:grid-cols-2">
            <div className="flex flex-col gap-4">
              <span className="text-sm font-medium text-accent-text">Écriture humaine</span>
              <h2 className="font-serif text-3xl font-semibold text-strong">
                Pas de texte généré dans vos chapitres.
              </h2>
              <p className="leading-relaxed text-ink">
                Dans un chapitre, on écrit au clavier : le collage est désactivé. Chaque minute, Booky
                enregistre ce qui a changé. Vous pouvez rejouer l’écriture et montrer que le texte a grandi
                mot après mot, sans bloc tombé d’un coup.
              </p>
              <p className="text-sm text-muted">Vos notes de recherche, elles, acceptent le copier-coller.</p>
            </div>
            <ProofCard />
          </div>
        </section>

        <section className="mx-auto flex max-w-3xl flex-col items-center gap-5 px-6 py-24 text-center">
          <Booky mood="ecrit" size={110} className="text-strong" />
          <h2 className="font-serif text-3xl font-semibold text-strong">Envie d’écrire avec Booky ?</h2>
          <p className="leading-relaxed text-ink">
            Booky est gratuit. Les comptes sont ouverts à la main pour garder le serveur léger : écrivez-moi,
            je vous crée un accès.
          </p>
          <Ctas />
        </section>
      </main>

      <footer className="border-t border-line py-8 text-center text-sm text-muted">
        Booky ·{' '}
        <a href={ACCESS_MAILTO} className="text-muted">
          {CONTACT_EMAIL}
        </a>
      </footer>
    </div>
  );
}
