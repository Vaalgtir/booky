import type { ComponentType } from 'react';
import { Link, NavLink, useParams } from 'react-router';
import { toast } from 'sonner';
import { Booky } from '../components/brand/Booky';
import { Button, cx } from '../components/ui';
import Dossiers from '../content/aide/dossiers-notes-schemas.mdx';
import Chapitre from '../content/aide/ecrire-un-chapitre.mdx';
import Faq from '../content/aide/faq.mdx';
import Lignes from '../content/aide/lignes-et-curseur.mdx';
import Preuve from '../content/aide/preuve-d-ecriture.mdx';
import Raccourcis from '../content/aide/raccourcis.mdx';
import Versions from '../content/aide/versions.mdx';
import { useTour } from '../features/onboarding/Tour';
import { ACCESS_MAILTO, CONTACT_EMAIL } from '../lib/contact';

interface Article {
  slug: string;
  title: string;
  summary: string;
  Body: ComponentType;
}

export const ARTICLES: Article[] = [
  {
    slug: 'lignes-et-curseur',
    title: 'Lignes de narration et curseur',
    summary: 'Poser des scènes, croiser des personnages, suivre le temps.',
    Body: Lignes,
  },
  {
    slug: 'dossiers-notes-schemas',
    title: 'Dossiers, notes et schémas',
    summary: 'Ranger ses recherches, dessiner un plan.',
    Body: Dossiers,
  },
  {
    slug: 'ecrire-un-chapitre',
    title: 'Écrire un chapitre',
    summary: 'L’éditeur, le mode focus et le panneau de notes.',
    Body: Chapitre,
  },
  {
    slug: 'versions',
    title: 'Versions : comparer, restaurer',
    summary: 'Retrouver un ancien texte sans rien perdre.',
    Body: Versions,
  },
  {
    slug: 'preuve-d-ecriture',
    title: 'La preuve d’écriture',
    summary: 'Pourquoi le collage est bloqué, et comment relire sa frappe.',
    Body: Preuve,
  },
  {
    slug: 'faq',
    title: 'Questions fréquentes',
    summary: 'Les réponses courtes aux questions courantes.',
    Body: Faq,
  },
  {
    slug: 'raccourcis',
    title: 'Raccourcis clavier',
    summary: 'Aller plus vite sans la souris.',
    Body: Raccourcis,
  },
];

function Home() {
  const tour = useTour();
  return (
    <>
      <div className="flex items-center gap-5">
        <Booky mood="lit" size={84} className="shrink-0 text-strong" />
        <div>
          <h1 className="font-serif text-3xl font-semibold text-strong">Aide et tutoriels</h1>
          <p className="mt-1 text-muted">Tout ce qu’il faut pour écrire votre livre avec Booky.</p>
        </div>
      </div>
      <div className="mt-8 grid gap-3 sm:grid-cols-2">
        {ARTICLES.map((a) => (
          <Link
            key={a.slug}
            to={`/app/aide/${a.slug}`}
            className="rounded-xl border border-line bg-bg p-4 text-ink no-underline transition-colors hover:bg-hover"
          >
            <div className="font-medium text-strong">{a.title}</div>
            <div className="mt-1 text-[13px] text-muted">{a.summary}</div>
          </Link>
        ))}
      </div>
      <div className="mt-8 flex flex-wrap items-center gap-3 rounded-xl border border-line bg-side p-4">
        <div className="min-w-0 flex-1">
          <div className="font-medium text-strong">Revoir la visite guidée</div>
          <div className="text-[13px] text-muted">
            Booky vous refait le tour dans le projet d’exemple, outil par outil, puis vous ramène ici.
          </div>
        </div>
        <Button onClick={() => tour.start().catch(() => toast.error('La visite n’a pas pu être relancée.'))}>
          Relancer la visite
        </Button>
      </div>
      {CONTACT_EMAIL && (
        <p className="mt-6 text-sm text-muted">
          Une question sans réponse ici ? Écrivez à{' '}
          <a href={ACCESS_MAILTO} className="text-accent-text">
            {CONTACT_EMAIL}
          </a>
          .
        </p>
      )}
    </>
  );
}

export default function Help() {
  const { slug } = useParams();
  const article = ARTICLES.find((a) => a.slug === slug);

  return (
    <main className="flex-1 overflow-y-auto bg-page">
      <div className="mx-auto flex max-w-5xl gap-10 px-6 py-10 md:px-10">
        <nav aria-label="Articles d’aide" className="hidden w-52 shrink-0 flex-col gap-0.5 lg:flex">
          <NavLink
            to="/app/aide"
            end
            className={({ isActive }) =>
              cx(
                'rounded-md px-2 py-1.5 text-sm no-underline hover:bg-hover',
                isActive ? 'bg-hover text-strong' : 'text-muted',
              )
            }
          >
            Accueil de l’aide
          </NavLink>
          {ARTICLES.map((a) => (
            <NavLink
              key={a.slug}
              to={`/app/aide/${a.slug}`}
              className={({ isActive }) =>
                cx(
                  'rounded-md px-2 py-1.5 text-sm no-underline hover:bg-hover',
                  isActive ? 'bg-hover text-strong' : 'text-muted',
                )
              }
            >
              {a.title}
            </NavLink>
          ))}
        </nav>
        <div className="min-w-0 max-w-2xl flex-1">
          {slug && !article && <p className="text-muted">Cet article n’existe pas (ou plus).</p>}
          {article ? (
            <>
              <Link to="/app/aide" className="text-sm text-muted no-underline hover:text-ink lg:hidden">
                ← Aide
              </Link>
              <article className="prose-help mt-2">
                <article.Body />
              </article>
            </>
          ) : (
            !slug && <Home />
          )}
        </div>
      </div>
    </main>
  );
}
