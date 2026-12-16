import type { ProjectDTO } from '@booky/shared';
import { useQueryClient } from '@tanstack/react-query';
import { type FormEvent, useState } from 'react';
import { useNavigate } from 'react-router';
import { toast } from 'sonner';
import { Button, Modal, TextField } from '../../components/ui';
import { ApiError, api } from '../../lib/api';
import { useSpace } from '../../lib/space';

/**
 * Renommer un projet, changer sa phrase de présentation, ou le supprimer (avec tout ce qu'il
 * contient). La suppression n'existe pas dans la démo, qui n'a qu'un projet.
 */
export function ProjectSettingsModal({
  project,
  open,
  onClose,
}: {
  project: Pick<ProjectDTO, 'id' | 'title' | 'description'>;
  open: boolean;
  onClose: () => void;
}) {
  const space = useSpace();
  const qc = useQueryClient();
  const nav = useNavigate();
  const [busy, setBusy] = useState(false);
  const [confirming, setConfirming] = useState(false);
  const [typed, setTyped] = useState('');

  const close = () => {
    setConfirming(false);
    setTyped('');
    onClose();
  };

  const save = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const f = new FormData(e.currentTarget);
    const title = String(f.get('title') ?? '').trim();
    if (!title) return;
    setBusy(true);
    try {
      await api.patch<ProjectDTO>(`${space.apiBase}/projects/${project.id}`, {
        title,
        description: String(f.get('description') ?? '').trim(),
      });
      await Promise.all([
        qc.invalidateQueries({ queryKey: [space.apiBase, 'project', project.id] }),
        qc.invalidateQueries({ queryKey: ['projects'] }),
      ]);
      toast.success('Projet mis à jour');
      close();
    } catch (err) {
      toast.error(err instanceof ApiError ? err.message : 'Enregistrement impossible');
    } finally {
      setBusy(false);
    }
  };

  const remove = async () => {
    setBusy(true);
    try {
      await api.del(`${space.apiBase}/projects/${project.id}`);
      qc.removeQueries({ queryKey: [space.apiBase, 'project', project.id] });
      await qc.invalidateQueries({ queryKey: ['projects'] });
      toast.success(`« ${project.title} » a été supprimé`);
      close();
      nav('/app');
    } catch (err) {
      toast.error(err instanceof ApiError ? err.message : 'Suppression impossible');
    } finally {
      setBusy(false);
    }
  };

  return (
    <Modal open={open} onClose={close} title="Paramètres du projet">
      <form onSubmit={save} className="flex flex-col gap-4">
        <h2 className="m-0 font-serif text-xl font-semibold text-strong">Paramètres du projet</h2>
        <TextField
          label="Titre du livre"
          name="title"
          required
          maxLength={120}
          defaultValue={project.title}
          autoFocus
        />
        <TextField
          label="En une phrase (facultatif)"
          name="description"
          maxLength={500}
          defaultValue={project.description ?? ''}
        />
        <div className="flex justify-end gap-2">
          <Button onClick={close}>Annuler</Button>
          <Button type="submit" variant="primary" disabled={busy}>
            Enregistrer
          </Button>
        </div>
      </form>

      {!space.demo && (
        <section className="flex flex-col gap-3 border-t border-line pt-4">
          <h3 className="m-0 text-sm font-semibold text-strong">Supprimer le projet</h3>
          {!confirming ? (
            <div className="flex flex-wrap items-center justify-between gap-3">
              <p className="m-0 flex-1 text-[13px] text-muted">
                Chapitres, notes, versions, preuves d’écriture et vue graphique seront effacés définitivement.
              </p>
              <Button variant="danger" onClick={() => setConfirming(true)}>
                Supprimer…
              </Button>
            </div>
          ) : (
            <>
              <TextField
                label={`Pour confirmer, tapez le titre : ${project.title}`}
                value={typed}
                onChange={(e) => setTyped(e.target.value)}
                autoComplete="off"
                autoFocus
              />
              <div className="flex justify-end gap-2">
                <Button
                  onClick={() => {
                    setConfirming(false);
                    setTyped('');
                  }}
                >
                  Garder le projet
                </Button>
                <Button
                  variant="danger"
                  disabled={busy || typed.trim() !== project.title.trim()}
                  onClick={remove}
                >
                  Supprimer définitivement
                </Button>
              </div>
            </>
          )}
        </section>
      )}
    </Modal>
  );
}
