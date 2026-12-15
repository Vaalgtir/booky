import { Link } from 'react-router';
import { Booky } from '../components/brand/Booky';

export function NotFound() {
  return (
    <main className="flex min-h-screen flex-col items-center justify-center gap-5 bg-page p-8 text-center">
      <Booky mood="surpris" size={140} className="text-strong" />
      <h1 className="font-serif text-3xl font-semibold text-strong">Cette page n’existe pas</h1>
      <p className="text-muted">Booky a cherché partout, même entre les pages.</p>
      <Link
        to="/"
        className="rounded-lg bg-primary px-4 py-2.5 text-sm font-medium text-primary-text no-underline"
      >
        Revenir à l’accueil
      </Link>
    </main>
  );
}
