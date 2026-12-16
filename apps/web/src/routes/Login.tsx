import type { UserDTO } from '@booky/shared';
import { useQueryClient } from '@tanstack/react-query';
import { type FormEvent, useState } from 'react';
import { Link, Navigate, useNavigate, useSearchParams } from 'react-router';
import { Booky } from '../components/brand/Booky';
import { Button, TextField } from '../components/ui';
import { ApiError, api } from '../lib/api';
import { ACCESS_MAILTO } from '../lib/contact';
import { useMe } from '../lib/queries';

export function Login() {
  const me = useMe();
  const qc = useQueryClient();
  const nav = useNavigate();
  const [params] = useSearchParams();
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const next = params.get('next')?.startsWith('/app') ? params.get('next')! : '/app';

  if (me.data) return <Navigate to={next} replace />;

  const submit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const f = new FormData(e.currentTarget);
    setBusy(true);
    setError('');
    try {
      const user = await api.post<UserDTO>('/api/auth/login', {
        email: f.get('email'),
        password: f.get('password'),
      });
      qc.setQueryData(['me'], user);
      nav(next, { replace: true });
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Connexion impossible');
    } finally {
      setBusy(false);
    }
  };

  return (
    <main className="flex min-h-screen items-center justify-center bg-page p-6">
      <div className="flex w-full max-w-[400px] flex-col items-center gap-6">
        <Link to="/" aria-label="Accueil" className="text-strong">
          <Booky mood="sourit" size={96} />
        </Link>
        <form
          onSubmit={submit}
          className="flex w-full flex-col gap-4 rounded-2xl border border-line bg-bg p-7 shadow-sm"
        >
          <h1 className="m-0 font-serif text-2xl font-semibold text-strong">Se connecter</h1>
          <TextField label="E-mail" name="email" type="email" autoComplete="email" required autoFocus />
          <TextField
            label="Mot de passe"
            name="password"
            type="password"
            autoComplete="current-password"
            required
          />
          {error && (
            <p role="alert" className="m-0 text-sm text-red-700 dark:text-red-300">
              {error}
            </p>
          )}
          <Button type="submit" variant="primary" disabled={busy} className="h-10">
            {busy ? 'Connexion…' : 'Se connecter'}
          </Button>
        </form>
        <p className="m-0 text-center text-sm text-muted">
          Pas encore de compte ?{' '}
          {ACCESS_MAILTO && (
            <>
              <a href={ACCESS_MAILTO} className="text-ink underline">
                Demander un accès
              </a>{' '}
              ou{' '}
            </>
          )}
          <Link to="/demo" className="text-ink underline">
            tester la démo
          </Link>
          .
        </p>
      </div>
    </main>
  );
}
