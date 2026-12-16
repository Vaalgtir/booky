import { type CSSProperties, type ReactNode, useEffect, useRef } from 'react';
import { Link } from 'react-router';
import { Booky } from '../components/brand/Booky';
import { IconMoon, IconSun } from '../components/ui/icons';
import { ACCESS_MAILTO, CONTACT_EMAIL } from '../lib/contact';
import { useMe } from '../lib/queries';
import { useTheme } from '../lib/theme';

/**
 * Landing : une section par page de l'app (tableau de bord, graphe, fichiers, éditeur,
 * focus, historique), et juste après le graphe la preuve d'écriture sans IA, mise en avant. Les captures viennent de scripts/screenshots.mjs, recadrées sur la
 * fonctionnalité, en clair et en sombre (<nom>-light.jpg / <nom>-dark.jpg).
 */

const SECTIONS = [
  { id: 'tableau', n: '01', name: 'Tableau de bord', line: 'Où en est le livre', tint: '#E0583A' },
  { id: 'graphe', n: '02', name: 'Vue graphique', line: 'Une ligne par personnage', tint: '#2F6FDB' },
  {
    id: 'fichiers',
    n: '03',
    name: 'Fichiers et notes',
    line: 'Recherches à portée de main',
    tint: '#16A34A',
  },
  { id: 'editeur', n: '04', name: 'Éditeur', line: 'Mettre en forme, annoter', tint: '#8B5CF6' },
  { id: 'focus', n: '05', name: 'Mode focus', line: 'Rien que le texte', tint: '#D97706' },
  { id: 'preuve', n: '06', name: 'Historique et preuve', line: 'Écrit de votre main', tint: '#DB2777' },
] as const;
type SectionId = (typeof SECTIONS)[number]['id'];
const sec = (id: SectionId) => SECTIONS.find((s) => s.id === id)!;

/** Apparition au défilement, une seule fois par section ; les enfants `.reveal` suivent. */
function useReveal<T extends HTMLElement>() {
  const ref = useRef<T>(null);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    if (!('IntersectionObserver' in window)) {
      el.dataset.in = '';
      return;
    }
    const io = new IntersectionObserver(
      ([e]) => {
        if (e.isIntersecting) {
          el.dataset.in = '';
          io.disconnect();
        }
      },
      { rootMargin: '0px 0px -12% 0px' },
    );
    io.observe(el);
    return () => io.disconnect();
  }, []);
  return ref;
}

/** Délai d'apparition d'un élément `.reveal` (ms) et distance de montée (px). */
const r = (d: number, rise = 14): CSSProperties =>
  ({ '--d': `${d}ms`, '--rise': `${rise}px` }) as CSSProperties;

function Shot({
  name,
  alt,
  eager,
  className,
}: {
  name: string;
  alt: string;
  eager?: boolean;
  className?: string;
}) {
  const { resolved } = useTheme();
  return (
    <img
      src={`/screens/${name}-${resolved === 'dark' ? 'dark' : 'light'}.jpg`}
      alt={alt}
      loading={eager ? 'eager' : 'lazy'}
      decoding="async"
      className={className ?? 'block h-auto w-full'}
    />
  );
}

/** Cadre d'une capture : bord fin, coins arrondis, ombre en couches. */
function Frame({ children, className }: { children: ReactNode; className?: string }) {
  return (
    <div
      className={`overflow-hidden rounded-xl border border-line bg-bg shadow-[0_1px_2px_rgba(0,0,0,.06),0_12px_32px_-12px_rgba(0,0,0,.22),0_40px_80px_-40px_rgba(0,0,0,.28)] ${className ?? ''}`}
    >
      {children}
    </div>
  );
}

/** Scène teintée derrière les captures d'une section. */
function Stage({ tint, children, className }: { tint: string; children: ReactNode; className?: string }) {
  return (
    <div
      className={`landing-stage relative rounded-[28px] border border-line ${className ?? ''}`}
      style={{ '--tint': tint } as CSSProperties}
    >
      {children}
    </div>
  );
}

function Eyebrow({ id, dark }: { id: SectionId; dark?: boolean }) {
  const s = sec(id);
  return (
    <span className="reveal flex items-center gap-2.5 text-[13px] font-medium" style={r(0, 8)}>
      <span className="font-mono text-xs tabular-nums" style={{ color: s.tint }}>
        {s.n}
      </span>
      <span className="h-px w-6" style={{ background: s.tint }} />
      <span className={dark ? 'text-[#8E9198]' : 'text-muted'}>{s.name}</span>
    </span>
  );
}

function Points({ tint, items }: { tint: string; items: string[] }) {
  return (
    <ul className="reveal m-0 flex list-none flex-col gap-2.5 p-0" style={r(160, 8)}>
      {items.map((t) => (
        <li key={t} className="flex gap-3 text-[15px] leading-relaxed text-ink">
          <svg width="18" height="18" viewBox="0 0 24 24" className="mt-0.5 shrink-0" aria-hidden="true">
            <circle cx="12" cy="12" r="10" fill={tint} opacity="0.14" />
            <path
              d="m8 12.5 2.6 2.5L16 9.5"
              fill="none"
              stroke={tint}
              strokeWidth="2.2"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          </svg>
          {t}
        </li>
      ))}
    </ul>
  );
}

const H2 =
  'm-0 font-serif text-[2rem] leading-[1.15] font-semibold tracking-[-0.01em] text-strong md:text-[2.5rem]';

/** Section « texte + visuel », le visuel à droite ou à gauche. */
function Feature({
  id,
  title,
  text,
  points,
  visual,
  flip,
}: {
  id: SectionId;
  title: ReactNode;
  text: string;
  points: string[];
  visual: ReactNode;
  flip?: boolean;
}) {
  const ref = useReveal<HTMLElement>();
  return (
    <section id={id} ref={ref} className="landing-section mx-auto max-w-6xl scroll-mt-20 px-6 py-20 md:py-28">
      <div
        className={`grid items-center gap-12 lg:gap-16 ${flip ? 'lg:grid-cols-[1.35fr_1fr]' : 'lg:grid-cols-[1fr_1.35fr]'}`}
      >
        <div className={`flex flex-col gap-5 ${flip ? 'lg:order-2' : ''}`}>
          <Eyebrow id={id} />
          <h2 className={`reveal ${H2}`} style={r(0)}>
            {title}
          </h2>
          <p className="reveal m-0 text-[17px] leading-relaxed text-ink" style={r(80, 10)}>
            {text}
          </p>
          <Points tint={sec(id).tint} items={points} />
        </div>
        <div className="reveal" style={r(120, 28)}>
          {visual}
        </div>
      </div>
    </section>
  );
}

function Ctas({ center }: { center?: boolean }) {
  return (
    <div className={`flex flex-wrap gap-3 ${center ? 'justify-center' : ''}`}>
      <Link
        to="/demo"
        className="landing-btn inline-flex h-11 items-center rounded-full bg-primary px-5 text-[15px] font-medium text-primary-text no-underline"
      >
        Essayer la démo
      </Link>
      {ACCESS_MAILTO && (
        <a
          href={ACCESS_MAILTO}
          className="landing-btn inline-flex h-11 items-center rounded-full border border-line bg-bg px-5 text-[15px] font-medium text-ink no-underline hover:bg-hover"
        >
          Demander un accès
        </a>
      )}
    </div>
  );
}

function Hero() {
  const ref = useReveal<HTMLElement>();
  return (
    <section ref={ref} className="landing-section relative overflow-hidden">
      <div
        className="landing-glow pointer-events-none absolute inset-x-0 top-0 h-[720px]"
        aria-hidden="true"
      />
      <div className="relative mx-auto flex max-w-6xl flex-col items-center px-6 pt-20 text-center md:pt-28">
        <span
          className="reveal inline-flex items-center gap-2 rounded-full border border-line bg-bg/70 px-3 py-1 text-[13px] text-muted backdrop-blur"
          style={r(0, 8)}
        >
          <span className="h-1.5 w-1.5 rounded-full bg-accent" />{' '}
          <span>
            Gratuit<span className="hidden sm:inline"> · sur invitation</span> · pas d’IA dans vos chapitres
          </span>
        </span>
        <h1
          className="reveal m-0 mt-6 max-w-4xl font-serif text-[2.75rem] leading-[1.04] font-semibold tracking-[-0.025em] text-strong md:text-[4.5rem]"
          style={r(60, 18)}
        >
          Votre livre,
          <br />
          écrit de <em className="whitespace-nowrap text-accent-text">votre main</em>.
        </h1>
        <p
          className="reveal m-0 mt-6 max-w-2xl text-lg leading-relaxed text-ink md:text-xl"
          style={r(160, 12)}
        >
          Le plan, les recherches et le manuscrit d’un roman, au même endroit. Suivez chaque personnage sur sa
          ligne, gardez vos notes à côté du texte, écrivez en plein focus : chaque mot tapé reste le vôtre, et
          Booky le prouve.
        </p>
        <div className="reveal mt-8" style={r(240, 10)}>
          <Ctas center />
        </div>
        <p className="reveal m-0 mt-4 text-sm text-muted" style={r(280, 0)}>
          La démo s’ouvre sans compte : modifiez tout, rien n’est enregistré.
        </p>

        <div className="reveal relative mt-16 w-full max-w-5xl md:mt-20" style={r(340, 40)}>
          <Frame>
            <Shot
              name="graphe"
              alt="Vue graphique : une ligne par personnage, les scènes partagées et le curseur du temps"
              eager
            />
          </Frame>
          <div
            className="reveal absolute -bottom-6 -left-3 hidden items-center gap-2.5 rounded-full border border-line bg-bg px-4 py-2.5 text-sm text-ink shadow-lg md:flex"
            style={r(640, 10)}
          >
            <span className="h-2 w-2 rounded-full bg-ok" /> Chaîne d’instantanés intacte · 0 collage
          </div>
          <div className="reveal absolute -top-14 -right-3 hidden md:block" style={r(720, 10)}>
            <Booky mood="sourit" size={84} className="text-strong" />
          </div>
        </div>
      </div>
    </section>
  );
}

/** Sommaire : une carte par page de l'app, qui renvoie vers sa section. */
function Contents() {
  const ref = useReveal<HTMLElement>();
  return (
    <section ref={ref} className="landing-section mx-auto max-w-6xl px-6 pt-28 pb-4">
      <p
        className="reveal m-0 text-center text-[13px] font-medium tracking-[0.08em] text-muted uppercase"
        style={r(0, 6)}
      >
        Six pages pour tout le livre
      </p>
      <ol className="m-0 mt-6 grid list-none grid-cols-2 gap-3 p-0 md:grid-cols-3 lg:grid-cols-6">
        {SECTIONS.map((s, i) => (
          <li key={s.id} className="reveal" style={r(60 + i * 45 - i * i * 3, 10)}>
            <a
              href={`#${s.id}`}
              className="landing-card flex h-full flex-col gap-1 rounded-2xl border border-line bg-bg p-4 no-underline"
              style={{ '--tint': s.tint } as CSSProperties}
            >
              <span className="font-mono text-xs" style={{ color: s.tint }}>
                {s.n}
              </span>
              <span className="text-[15px] font-semibold text-strong">{s.name}</span>
              <span className="text-[13px] text-muted">{s.line}</span>
            </a>
          </li>
        ))}
      </ol>
    </section>
  );
}

/** Le graphe a besoin de largeur : texte centré au-dessus, capture pleine largeur dessous. */
function GraphSection() {
  const ref = useReveal<HTMLElement>();
  return (
    <section
      id="graphe"
      ref={ref}
      className="landing-section mx-auto max-w-6xl scroll-mt-20 px-6 py-20 md:py-28"
    >
      <div className="mx-auto flex max-w-3xl flex-col items-center gap-5 text-center">
        <Eyebrow id="graphe" />
        <h2 className={`reveal ${H2}`} style={r(0)}>
          Chaque personnage a sa ligne.
          <br />
          Les scènes les font se croiser.
        </h2>
        <p className="reveal m-0 text-[17px] leading-relaxed text-ink" style={r(80, 10)}>
          Posez vos scènes sur un axe commun. Quand plusieurs personnages se retrouvent, leurs lignes se
          rejoignent sur la même scène. Glissez le curseur : Booky vous dit ce que fait chacun au même moment.
        </p>
      </div>
      <div className="reveal mt-12" style={r(140, 28)}>
        <Stage tint={sec('graphe').tint} className="p-3 md:p-8">
          <Frame>
            <Shot
              name="graphe"
              alt="Les lignes de Maëlle, Yann, Soizic et Corentin, et le panneau « À ce moment »"
            />
          </Frame>
        </Stage>
      </div>
      <div className="reveal mx-auto mt-10 grid max-w-4xl gap-6 md:grid-cols-3" style={r(200, 8)}>
        {[
          ['Double-clic', 'sur une ligne pour poser une scène, glisser pour la déplacer dans le temps.'],
          ['« À ce moment »', 'donne la dernière scène de chaque personnage à l’endroit du curseur.'],
          ['Écrire le chapitre', 'depuis une scène : le chapitre et son dossier de recherches y sont liés.'],
        ].map(([t, d]) => (
          <p key={t} className="m-0 text-[15px] leading-relaxed text-muted">
            <strong className="text-strong">{t}</strong> {d}
          </p>
        ))}
      </div>
    </section>
  );
}

function FocusBand() {
  const ref = useReveal<HTMLElement>();
  return (
    <section id="focus" ref={ref} className="landing-section scroll-mt-20 bg-[#141518] text-[#D4D5D2]">
      <div className="mx-auto flex max-w-6xl flex-col items-center gap-5 px-6 pt-24 text-center md:pt-32">
        <Eyebrow id="focus" dark />
        <h2
          className="reveal m-0 max-w-3xl font-serif text-[2.25rem] leading-[1.1] font-semibold tracking-[-0.015em] text-[#F2F2EF] md:text-[3.25rem]"
          style={r(40, 16)}
        >
          Plus rien autour. Juste la page.
        </h2>
        <p className="reveal m-0 max-w-2xl text-[17px] leading-relaxed text-[#B9BBB8]" style={r(120, 10)}>
          Le mode focus passe en plein écran et efface tout le reste, barre latérale comprise. La ligne en
          cours reste au milieu de l’écran, comme sur une machine à écrire. Vos notes et vos commentaires
          restent à un raccourci : <kbd className="landing-kbd">⌘J</kbd> et{' '}
          <kbd className="landing-kbd">⌘⌥M</kbd>.
        </p>
      </div>
      <div className="reveal relative mx-auto mt-14 max-w-6xl px-6" style={r(200, 36)}>
        <div className="landing-fade aspect-[16/8] overflow-hidden rounded-t-2xl border border-b-0 border-white/10">
          <img
            src="/screens/focus-dark.jpg"
            alt="Le mode focus : une colonne de texte, rien d’autre"
            loading="lazy"
            decoding="async"
            className="block h-full w-full object-cover object-top"
          />
        </div>
      </div>
    </section>
  );
}

/** Journal affiché dans la section « Sans IA » : ce que Booky retient d'une séance. */
const JOURNAL: { t: string; kind: 'add' | 'refuse' | 'seal'; text: ReactNode }[] = [
  { t: '21:04:12', kind: 'add', text: '« Le train s’arrêta »' },
  { t: '21:04:19', kind: 'add', text: '« à Ys un peu avant midi. »' },
  { t: '21:04:47', kind: 'refuse', text: 'collage refusé · 1 240 caractères' },
  { t: '21:05:00', kind: 'seal', text: 'instantané 12 · 9f3a…c1e0 ← 4b7d…02aa' },
  { t: '21:05:31', kind: 'add', text: '« Maëlle fut la seule à descendre. »' },
  { t: '21:06:00', kind: 'seal', text: 'instantané 13 · e81c…77d4 ← 9f3a…c1e0' },
];

const GARANTIES = [
  {
    k: 'Collage refusé',
    v: 'Coller, glisser-déposer ou injecter un bloc de texte dans un chapitre : refusé. Les notes, elles, acceptent tout.',
  },
  {
    k: 'Frappe rejouée',
    v: 'Le serveur rejoue votre journal de frappe et vérifie qu’il redonne exactement votre texte, à une vitesse humaine.',
  },
  {
    k: 'Empreintes chaînées',
    v: 'Une photo du texte par minute, scellée en SHA-256 avec la précédente. Une retouche après coup casse la chaîne.',
  },
  {
    k: 'Certificat',
    v: 'Relecture mot à mot, courbe de frappe et certificat vérifiable, à joindre à un manuscrit ou un concours.',
  },
];

function SansIA() {
  const ref = useReveal<HTMLElement>();
  const tint = '#DB2777';
  return (
    <section
      id="sans-ia"
      ref={ref}
      className="landing-section landing-stage scroll-mt-16 border-y border-line"
      style={{ '--tint': tint } as CSSProperties}
    >
      <div className="mx-auto max-w-6xl px-6 py-20 md:py-28">
        <div className="mx-auto flex max-w-3xl flex-col items-center gap-5 text-center">
          <span
            className="reveal flex items-center gap-2.5 text-[13px] font-medium text-muted"
            style={r(0, 8)}
          >
            <span className="h-1.5 w-1.5 rounded-full" style={{ background: tint }} />
            Sans IA, et c’est prouvé
          </span>
          <h2 className={`reveal ${H2} md:text-[3rem]`} style={r(40, 16)}>
            Pas une ligne d’IA.
            <br />
            <span style={{ color: tint }}>Et on peut le montrer.</span>
          </h2>
          <p className="reveal m-0 text-[17px] leading-relaxed text-ink md:text-lg" style={r(120, 10)}>
            Dans un chapitre, chaque mot passe par vos doigts. Booky tient le journal de votre frappe, lettre
            après lettre, et le serveur le rejoue pour vérifier que rien n’est arrivé d’ailleurs. Chaque
            minute, un instantané est scellé par une empreinte qui dépend de toutes les précédentes :
            impossible de réécrire le passé sans que la chaîne se brise. Votre manuscrit garde ainsi la trace
            de sa propre naissance, du premier mot au point final.
          </p>
        </div>

        <div className="mt-14 grid items-center gap-10 lg:grid-cols-[1.1fr_1fr] lg:gap-14">
          <div className="reveal" style={r(160, 28)}>
            <Stage tint={tint} className="p-3 md:p-8">
              <div className="overflow-hidden rounded-xl border border-white/10 bg-[#17181B] font-mono text-[11.5px] md:text-[12.5px] leading-relaxed text-[#C9CAC6] shadow-[0_12px_32px_-12px_rgba(0,0,0,.35),0_40px_80px_-40px_rgba(0,0,0,.4)]">
                <div className="flex items-center justify-between border-b border-white/10 px-4 py-2.5 text-[11px] text-[#8E9198]">
                  <span>Journal d’écriture · L’enterrement</span>
                  <span>jeu. 10 déc.</span>
                </div>
                <ol className="m-0 flex list-none flex-col gap-1.5 p-4">
                  {JOURNAL.map((l, i) => (
                    <li key={l.t} className="reveal flex gap-3" style={r(240 + i * 70 - i * i * 4, 6)}>
                      <span className="shrink-0 text-[#6B6E75] tabular-nums">{l.t}</span>
                      <span
                        className="w-3 shrink-0 text-center"
                        style={{
                          color: l.kind === 'add' ? '#4ADE80' : l.kind === 'refuse' ? '#F87171' : tint,
                        }}
                      >
                        {l.kind === 'add' ? '+' : l.kind === 'refuse' ? '×' : '◆'}
                      </span>
                      <span className={l.kind === 'add' ? 'text-[#E6E6E3]' : 'text-[#9A9DA3]'}>{l.text}</span>
                    </li>
                  ))}
                </ol>
                <div className="flex items-center gap-2 border-t border-white/10 px-4 py-2.5 text-[11px] text-[#9A9DA3]">
                  <span className="h-1.5 w-1.5 rounded-full bg-[#4ADE80]" />
                  Chaîne intacte · texte reconstruit à l’identique
                </div>
              </div>
            </Stage>
          </div>

          <div className="flex flex-col gap-6">
            <dl className="m-0 grid gap-x-8 gap-y-6 sm:grid-cols-2">
              {GARANTIES.map((g, i) => (
                <div key={g.k} className="reveal flex flex-col gap-1.5" style={r(200 + i * 60, 10)}>
                  <dt className="flex items-center gap-2 text-[15px] font-semibold text-strong">
                    <span className="font-mono text-xs" style={{ color: tint }}>
                      0{i + 1}
                    </span>
                    {g.k}
                  </dt>
                  <dd className="m-0 text-[15px] leading-relaxed text-ink">{g.v}</dd>
                </div>
              ))}
            </dl>
            <p
              className="reveal m-0 border-l-2 pl-4 text-sm leading-relaxed text-muted"
              style={{ ...r(440, 6), borderColor: tint }}
            >
              Booky ne lit pas dans les pensées : il atteste que chaque mot a été tapé dans l’éditeur, un à
              un, au rythme d’une main humaine. Vos notes et recherches, elles, restent libres.
            </p>
          </div>
        </div>
      </div>
    </section>
  );
}

function Closing() {
  const ref = useReveal<HTMLElement>();
  return (
    <section ref={ref} className="landing-section relative overflow-hidden">
      <div
        className="landing-glow pointer-events-none absolute inset-x-0 bottom-0 h-[520px] rotate-180"
        aria-hidden="true"
      />
      <div className="relative mx-auto flex max-w-3xl flex-col items-center gap-6 px-6 py-28 text-center md:py-36">
        <div className="reveal" style={r(0, 10)}>
          <Booky mood="ecrit" size={112} className="text-strong" />
        </div>
        <h2
          className="reveal m-0 font-serif text-[2.25rem] leading-[1.1] font-semibold tracking-[-0.015em] text-strong md:text-[3rem]"
          style={r(60, 14)}
        >
          Envie d’écrire avec Booky ?
        </h2>
        <p className="reveal m-0 max-w-xl text-[17px] leading-relaxed text-ink" style={r(120, 10)}>
          Booky est gratuit. Les comptes sont ouverts à la main pour garder le serveur léger : écrivez-moi, je
          vous crée un accès. En attendant, la démo est ouverte à tous.
        </p>
        <div className="reveal" style={r(180, 8)}>
          <Ctas center />
        </div>
      </div>
    </section>
  );
}

export function Landing() {
  const me = useMe();
  const { resolved, setPref } = useTheme();

  return (
    <div className="min-h-screen bg-page text-ink">
      <header className="sticky top-0 z-20 border-b border-line/70 bg-page/80 backdrop-blur-md">
        <div className="mx-auto flex h-16 max-w-6xl items-center gap-8 px-6">
          <Link
            to="/"
            className="flex items-center gap-2 font-serif text-lg font-semibold text-strong no-underline"
          >
            <Booky mood="mini" size={28} /> Booky
          </Link>
          <nav aria-label="Sections" className="hidden flex-1 gap-6 text-sm lg:flex">
            {SECTIONS.filter((s) => s.id !== 'tableau').flatMap((s) => [
              <a
                key={s.id}
                href={`#${s.id}`}
                className="text-muted no-underline transition-colors duration-150 hover:text-ink"
              >
                {s.name}
              </a>,
              ...(s.id === 'graphe'
                ? [
                    <a
                      key="sans-ia"
                      href="#sans-ia"
                      className="text-muted no-underline transition-colors duration-150 hover:text-ink"
                    >
                      Sans IA
                    </a>,
                  ]
                : []),
            ])}
          </nav>
          <div className="ml-auto flex items-center gap-2">
            <button
              type="button"
              aria-label={resolved === 'dark' ? 'Passer au thème clair' : 'Passer au thème sombre'}
              onClick={() => setPref(resolved === 'dark' ? 'light' : 'dark')}
              className="inline-flex h-9 w-9 items-center justify-center rounded-full text-muted hover:bg-hover hover:text-ink"
            >
              {resolved === 'dark' ? <IconSun /> : <IconMoon />}
            </button>
            <Link
              to={me.data ? '/app' : '/login'}
              className="hidden h-9 items-center rounded-full px-3.5 text-sm text-ink no-underline hover:bg-hover sm:inline-flex"
            >
              {me.data ? 'Mes projets' : 'Se connecter'}
            </Link>
            <Link
              to="/demo"
              className="landing-btn inline-flex h-9 items-center rounded-full bg-primary px-4 text-sm font-medium text-primary-text no-underline"
            >
              Tester la démo
            </Link>
          </div>
        </div>
      </header>

      <main>
        <Hero />
        <Contents />

        <Feature
          id="tableau"
          title="Où en est votre livre, d’un coup d’œil."
          text="En ouvrant un projet, vous arrivez sur son tableau de bord : les mots écrits, les chapitres dans l’ordre de l’histoire, les personnages et ce que vous avez touché en dernier."
          points={[
            'Un bouton « Reprendre » rouvre le dernier chapitre en cours.',
            'Chaque chapitre montre sa scène, son moment et sa longueur.',
            'Vue graphique, fichiers et recherche ont chacun leur section, dans la barre de gauche.',
          ]}
          visual={
            <Stage tint={sec('tableau').tint} className="p-4 md:p-8">
              <Frame>
                <Shot name="tableau" alt="Tableau de bord d’un projet : chiffres, chapitres, personnages" />
              </Frame>
            </Stage>
          }
        />

        <GraphSection />
        <SansIA />

        <Feature
          id="fichiers"
          flip
          title="Vos recherches, à côté du chapitre."
          text="L’explorateur range le livre en Chapitres, Recherches et Personnages, avec autant de sous-dossiers que vous voulez. Il reste ouvert pendant que vous passez d’une note à l’autre."
          points={[
            '⌘J ouvre vos notes dans un panneau, sans quitter le chapitre.',
            'Les notes acceptent le copier-coller et se modifient sur place.',
            'Les notes de la scène en cours sont proposées en premier.',
          ]}
          visual={
            <Stage tint={sec('fichiers').tint} className="p-4 md:py-14 md:pr-8 md:pl-[27%]">
              <Frame>
                <Shot name="notes" alt="Le panneau de notes ouvert à côté d’un chapitre" />
              </Frame>
              <Frame className="hidden md:absolute md:inset-y-6 md:left-6 md:block md:w-[24%]">
                <Shot
                  name="fichiers"
                  alt="L’explorateur de fichiers du projet"
                  className="block h-full w-full object-cover object-top"
                />
              </Frame>
            </Stage>
          }
        />

        <Feature
          id="editeur"
          title="Sélectionnez, mettez en forme, annotez."
          text="Sélectionnez quelques mots : un menu apparaît au-dessus. Gras, souligné, barré, surlignage, majuscules, police. Et pour les passages à reprendre, un commentaire s’accroche au texte."
          points={[
            'Les commentaires s’affichent à droite, dans l’ordre du texte.',
            'Chaque passage commenté est surligné ; un clic retrouve son commentaire.',
            'La mise en forme ne touche pas au texte tapé : la preuve d’écriture reste intacte.',
          ]}
          visual={
            <Stage tint={sec('editeur').tint} className="p-4 md:p-8 md:pb-20">
              <Frame>
                <Shot name="commentaires" alt="Deux commentaires sur des passages surlignés du chapitre" />
              </Frame>
              <Frame className="mt-4 md:absolute md:-bottom-6 md:-left-6 md:mt-0 md:w-[50%]">
                <Shot name="selection" alt="Le menu de mise en forme posé sur une sélection" />
              </Frame>
            </Stage>
          }
        />

        <div className="h-12 md:h-20" />
        <FocusBand />

        <Feature
          id="preuve"
          flip
          title={
            <>
              Rien ne se perd.
              <br />
              <span className="text-muted">Tout se prouve.</span>
            </>
          }
          text="Chaque texte garde ses versions : comparez-les mot à mot, restaurez-en une, ou repartez d’un ancien jet dans un nouveau document. Rien n’est jamais effacé, et l’arbre des versions garde chaque bifurcation."
          points={[
            'La relecture rejoue l’écriture, du premier mot au dernier.',
            'Les instantanés sont chaînés par empreinte : une retouche après coup se voit.',
            'Un certificat d’écriture s’exporte pour chaque chapitre.',
          ]}
          visual={
            <Stage tint={sec('preuve').tint} className="p-4 md:p-8 md:pr-[30%]">
              <Frame>
                <Shot name="historique" alt="Comparaison avec une version précédente du chapitre" />
              </Frame>
              <Frame className="mt-4 md:absolute md:top-1/2 md:right-6 md:mt-0 md:w-[32%] md:-translate-y-1/2">
                <Shot
                  name="preuve"
                  alt="La preuve d’écriture : relecture, courbe de frappe et chaîne vérifiée"
                />
              </Frame>
            </Stage>
          }
        />

        <Closing />
      </main>

      <footer className="border-t border-line">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-4 px-6 py-8 text-sm text-muted">
          <span className="flex items-center gap-2">
            <Booky mood="mini" size={20} /> Booky · écrire un livre, à la main
          </span>
          {CONTACT_EMAIL && (
            <a href={ACCESS_MAILTO} className="text-muted">
              {CONTACT_EMAIL}
            </a>
          )}
        </div>
      </footer>
    </div>
  );
}
