import type { ProjectDTO } from '@booky/shared';
import { useQueryClient } from '@tanstack/react-query';
import { type FormEvent, type ReactNode, useState } from 'react';
import { useNavigate } from 'react-router';
import { toast } from 'sonner';
import { Button, Modal, TextField } from '../../components/ui';
import { ApiError, api } from '../../lib/api';

export function NewProjectButton({ className, children }: { className?: string; children: ReactNode }) {
  const [open, setOpen] = useState(false);
  const [busy, setBusy] = useState(false);
  const qc = useQueryClient();
  const nav = useNavigate();

  const submit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const f = new FormData(e.currentTarget);
    setBusy(true);
    try {
      const p = await api.post<ProjectDTO>('/api/projects', {
        title: f.get('title'),
        description: f.get('description'),
      });
      await qc.invalidateQueries({ queryKey: ['projects'] });
      setOpen(false);
      nav(`/app/p/${p.id}`);
    } catch (err) {
      toast.error(err instanceof ApiError ? err.message : 'Création impossible');
    } finally {
      setBusy(false);
    }
  };

  return (
    <>
      <button type="button" className={className} onClick={() => setOpen(true)}>
        {children}
      </button>
      <Modal open={open} onClose={() => setOpen(false)} title="Nouveau projet">
        <form onSubmit={submit} className="flex flex-col gap-4">
          <h2 className="m-0 font-serif text-xl font-semibold text-strong">Nouveau projet</h2>
          <TextField label="Titre du livre" name="title" required maxLength={120} autoFocus />
          <TextField label="En une phrase (facultatif)" name="description" maxLength={500} />
          <p className="m-0 text-[13px] text-muted">
            Booky crée trois dossiers pour commencer : Chapitres, Recherches et Personnages.
          </p>
          <div className="flex justify-end gap-2">
            <Button onClick={() => setOpen(false)}>Annuler</Button>
            <Button type="submit" variant="primary" disabled={busy}>
              Créer le projet
            </Button>
          </div>
        </form>
      </Modal>
    </>
  );
}

export async function createExampleProject() {
  return api.post<ProjectDTO>('/api/projects/example');
}
