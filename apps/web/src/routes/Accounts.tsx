import type { AdminUserDTO, AdminUserPasswordDTO } from '@booky/shared';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { type FormEvent, useState } from 'react';
import { Navigate } from 'react-router';
import { toast } from 'sonner';
import { Button, Modal, Spinner, TextField } from '../components/ui';
import { IconPlus } from '../components/ui/icons';
import { ApiError, api } from '../lib/api';
import { useMe } from '../lib/queries';

const fmtDate = (iso: string) =>
  new Intl.DateTimeFormat('fr-FR', { day: 'numeric', month: 'short', year: 'numeric' }).format(new Date(iso));

/** Page Comptes : un super admin crée les comptes (les inscriptions sont fermées). */
export function Accounts() {
  const me = useMe();
  const qc = useQueryClient();
  const users = useQuery({
    queryKey: ['admin', 'users'],
    queryFn: () => api.get<AdminUserDTO[]>('/api/admin/users'),
    enabled: !!me.data?.isSuperAdmin,
  });
  const [creating, setCreating] = useState(false);
  const [issued, setIssued] = useState<AdminUserPasswordDTO | null>(null);

  if (me.data && !me.data.isSuperAdmin) return <Navigate to="/app" replace />;

  const reset = async (u: AdminUserDTO) => {
    if (!window.confirm(`Générer un nouveau mot de passe pour ${u.email} ? L’ancien ne marchera plus.`))
      return;
    try {
      setIssued(await api.post<AdminUserPasswordDTO>(`/api/admin/users/${u.id}/password`));
    } catch {
      toast.error('Impossible de réinitialiser le mot de passe');
    }
  };

  return (
    <main className="flex-1 overflow-auto bg-page">
      <div className="mx-auto flex max-w-4xl flex-col gap-6 px-6 py-10 md:px-10">
        <header className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <p className="m-0 text-sm text-muted">Super admin</p>
            <h1 className="m-0 font-serif text-3xl font-semibold text-strong">Comptes</h1>
          </div>
          <Button variant="primary" onClick={() => setCreating(true)}>
            <IconPlus /> Nouveau compte
          </Button>
        </header>
        {users.isLoading && <Spinner />}
        {users.data && (
          <div className="overflow-x-auto rounded-xl border border-line bg-bg">
            <table className="w-full border-collapse text-left text-sm">
              <thead className="text-xs text-muted">
                <tr>
                  <th className="px-4 py-3 font-medium">Compte</th>
                  <th className="px-4 py-3 font-medium">Projets</th>
                  <th className="px-4 py-3 font-medium">Créé le</th>
                  <th className="px-4 py-3" />
                </tr>
              </thead>
              <tbody>
                {users.data.map((u) => (
                  <tr key={u.id} className="border-t border-line">
                    <td className="px-4 py-3">
                      <div className="font-medium text-strong">
                        {u.name || u.email}
                        {u.isSuperAdmin && (
                          <span className="ml-2 rounded bg-accent-soft px-1.5 py-0.5 text-xs font-normal text-accent-soft-text">
                            super admin
                          </span>
                        )}
                      </div>
                      {u.name && <div className="text-xs text-muted">{u.email}</div>}
                    </td>
                    <td className="px-4 py-3 tabular-nums">{u.projects}</td>
                    <td className="px-4 py-3 text-muted">{fmtDate(u.createdAt)}</td>
                    <td className="px-4 py-3 text-right">
                      {u.id !== me.data?.id && (
                        <Button size="sm" variant="ghost" onClick={() => reset(u)}>
                          Nouveau mot de passe
                        </Button>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
      <CreateAccount
        open={creating}
        onClose={() => setCreating(false)}
        onCreated={async (res) => {
          setCreating(false);
          setIssued(res);
          await qc.invalidateQueries({ queryKey: ['admin', 'users'] });
        }}
      />
      <IssuedPassword issued={issued} onClose={() => setIssued(null)} />
    </main>
  );
}

function CreateAccount({
  open,
  onClose,
  onCreated,
}: {
  open: boolean;
  onClose: () => void;
  onCreated: (res: AdminUserPasswordDTO) => void;
}) {
  const [email, setEmail] = useState('');
  const [name, setName] = useState('');
  const [isSuperAdmin, setSuperAdmin] = useState(false);
  const [busy, setBusy] = useState(false);

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    setBusy(true);
    try {
      onCreated(await api.post<AdminUserPasswordDTO>('/api/admin/users', { email, name, isSuperAdmin }));
      setEmail('');
      setName('');
      setSuperAdmin(false);
    } catch (err) {
      toast.error(err instanceof ApiError ? err.message : 'Impossible de créer le compte');
    } finally {
      setBusy(false);
    }
  };

  return (
    <Modal open={open} onClose={onClose} title="Nouveau compte">
      <form onSubmit={submit} className="flex flex-col gap-4">
        <h2 className="m-0 text-lg font-semibold text-strong">Nouveau compte</h2>
        <TextField
          label="E-mail"
          type="email"
          required
          autoFocus
          value={email}
          onChange={(e) => setEmail(e.target.value)}
        />
        <TextField label="Nom (facultatif)" value={name} onChange={(e) => setName(e.target.value)} />
        <label className="flex items-start gap-2 text-sm text-ink">
          <input
            type="checkbox"
            className="mt-0.5"
            checked={isSuperAdmin}
            onChange={(e) => setSuperAdmin(e.target.checked)}
          />
          <span>
            Super admin
            <span className="block text-xs text-muted">Peut lui aussi créer des comptes.</span>
          </span>
        </label>
        <div className="flex justify-end gap-2">
          <Button onClick={onClose}>Annuler</Button>
          <Button type="submit" variant="primary" disabled={busy}>
            {busy ? 'Création…' : 'Créer le compte'}
          </Button>
        </div>
      </form>
    </Modal>
  );
}

/** Mot de passe généré : affiché une seule fois, à transmettre à la personne. */
function IssuedPassword({ issued, onClose }: { issued: AdminUserPasswordDTO | null; onClose: () => void }) {
  const copy = async () => {
    if (!issued) return;
    await navigator.clipboard.writeText(`${issued.user.email}\n${issued.password}`);
    toast('Identifiants copiés');
  };
  return (
    <Modal open={!!issued} onClose={onClose} title="Identifiants du compte">
      <h2 className="m-0 text-lg font-semibold text-strong">Compte prêt</h2>
      <p className="m-0 text-sm text-muted">
        Transmettez ces identifiants à la personne. Le mot de passe ne sera plus affiché.
      </p>
      <dl className="m-0 grid grid-cols-[auto_1fr] gap-x-4 gap-y-2 rounded-lg border border-line bg-page p-4 text-sm">
        <dt className="text-muted">E-mail</dt>
        <dd className="m-0 font-medium text-strong">{issued?.user.email}</dd>
        <dt className="text-muted">Mot de passe</dt>
        <dd className="m-0 font-mono font-medium text-strong select-all">{issued?.password}</dd>
      </dl>
      <div className="flex justify-end gap-2">
        <Button onClick={copy}>Copier</Button>
        <Button variant="primary" onClick={onClose}>
          Fermer
        </Button>
      </div>
    </Modal>
  );
}
