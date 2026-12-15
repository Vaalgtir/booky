import type { StorylineDTO } from '@booky/shared';
import { type FormEvent, useState } from 'react';
import { toast } from 'sonner';
import { Button, Modal, TextField } from '../../components/ui';
import { ApiError, api } from '../../lib/api';
import { useInvalidate } from '../../lib/queries';
import { useSpace } from '../../lib/space';
import { LANE_COLORS } from './layout';

export function StorylineModal({
  pid,
  storyline,
  index,
  onClose,
}: {
  pid: string;
  storyline: StorylineDTO | null;
  index: number;
  onClose: () => void;
}) {
  const invalidate = useInvalidate();
  const { apiBase } = useSpace();
  const [color, setColor] = useState(storyline?.color ?? LANE_COLORS[index % LANE_COLORS.length]);
  const [busy, setBusy] = useState(false);

  const submit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const name = String(new FormData(e.currentTarget).get('name'));
    setBusy(true);
    try {
      if (storyline) await api.patch(`${apiBase}/storylines/${storyline.id}`, { name, color });
      else await api.post(`${apiBase}/projects/${pid}/storylines`, { name, color });
      await invalidate('graph', pid);
      onClose();
    } catch (err) {
      toast.error(err instanceof ApiError ? err.message : 'Enregistrement impossible');
    } finally {
      setBusy(false);
    }
  };

  const remove = async () => {
    if (!storyline) return;
    if (
      !confirm(
        `Supprimer la ligne « ${storyline.name} » ? Les scènes où ce personnage est seul seront supprimées.`,
      )
    )
      return;
    await api.del(`${apiBase}/storylines/${storyline.id}`);
    await invalidate('graph', pid);
    onClose();
  };

  return (
    <Modal open onClose={onClose} title={storyline ? 'Modifier la ligne' : 'Nouvelle ligne'}>
      <form onSubmit={submit} className="flex flex-col gap-4">
        <h2 className="m-0 font-serif text-xl font-semibold text-strong">
          {storyline ? storyline.name : 'Nouvelle ligne'}
        </h2>
        <TextField
          label="Personnage ou intrigue"
          name="name"
          defaultValue={storyline?.name}
          required
          maxLength={60}
          autoFocus
        />
        <fieldset className="m-0 flex flex-col gap-2 border-0 p-0">
          <legend className="mb-2 text-[13px] font-medium">Couleur</legend>
          <div className="flex flex-wrap gap-2">
            {LANE_COLORS.map((c) => (
              <button
                key={c}
                type="button"
                aria-label={`Couleur ${c}`}
                aria-pressed={c === color}
                onClick={() => setColor(c)}
                className="h-8 w-8 rounded-full border-2"
                style={{
                  background: c,
                  borderColor: c === color ? 'var(--strong)' : 'transparent',
                  outline: c === color ? '2px solid var(--bg)' : undefined,
                  outlineOffset: -4,
                }}
              />
            ))}
          </div>
        </fieldset>
        <div className="flex items-center gap-2">
          {storyline && (
            <Button variant="danger" onClick={remove}>
              Supprimer
            </Button>
          )}
          <div className="flex-1" />
          <Button onClick={onClose}>Annuler</Button>
          <Button type="submit" variant="primary" disabled={busy}>
            Enregistrer
          </Button>
        </div>
      </form>
    </Modal>
  );
}
