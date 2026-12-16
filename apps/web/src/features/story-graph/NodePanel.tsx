import type { StorylineDTO, StoryNodeDTO } from '@booky/shared';
import { useState } from 'react';
import { useNavigate } from 'react-router';
import { toast } from 'sonner';
import { Button, IconButton } from '../../components/ui';
import { IconClose, IconPen, IconTrash } from '../../components/ui/icons';
import { ApiError, api } from '../../lib/api';
import { useInvalidate } from '../../lib/queries';
import { useSpace } from '../../lib/space';

interface Props {
  pid: string;
  node: StoryNodeDTO;
  storylines: StorylineDTO[];
  onClose: () => void;
  onOpenFolder: (folderId: string) => void;
}

export function NodePanel({ pid, node, storylines, onClose, onOpenFolder }: Props) {
  const space = useSpace();
  const nav = useNavigate();
  const invalidate = useInvalidate();
  const [title, setTitle] = useState(node.title);
  const [summary, setSummary] = useState(node.summary);
  const [timeLabel, setTimeLabel] = useState(node.timeLabel);
  const [lanes, setLanes] = useState(node.lanes);
  const ro = space.readOnly;

  const save = async (patch: Partial<StoryNodeDTO>) => {
    if (ro) return;
    try {
      await api.patch(`${space.apiBase}/nodes/${node.id}`, patch);
      await invalidate('graph', pid);
      if (patch.title) await invalidate('tree', pid);
    } catch (e) {
      toast.error(e instanceof ApiError ? e.message : 'Enregistrement impossible');
    }
  };

  const toggleLane = (id: string) => {
    const has = lanes.some((l) => l.storylineId === id);
    if (has && lanes.length === 1) {
      toast.info('Une scène garde au moins un personnage.');
      return;
    }
    const next = has
      ? lanes.filter((l) => l.storylineId !== id)
      : [...lanes, { storylineId: id, action: '' }];
    setLanes(next);
    save({ lanes: next });
  };

  const openChapter = async () => {
    try {
      let docId = node.chapterDocId;
      if (!docId) {
        docId = (await api.post<{ documentId: string }>(`${space.apiBase}/nodes/${node.id}/chapter`))
          .documentId;
        await Promise.all([invalidate('graph', pid), invalidate('tree', pid)]);
      }
      nav(space.docPath(pid, docId));
    } catch (e) {
      toast.error(e instanceof ApiError ? e.message : 'Action impossible');
    }
  };

  const openResearch = async () => {
    try {
      let folderId = node.researchFolderId;
      if (!folderId) {
        folderId = (await api.post<{ folderId: string }>(`${space.apiBase}/nodes/${node.id}/research`))
          .folderId;
        await Promise.all([invalidate('graph', pid), invalidate('tree', pid)]);
      }
      onOpenFolder(folderId);
    } catch (e) {
      toast.error(e instanceof ApiError ? e.message : 'Action impossible');
    }
  };

  const remove = async () => {
    if (!confirm(`Supprimer la scène « ${node.title} » ? Son chapitre éventuel est conservé.`)) return;
    await api.del(`${space.apiBase}/nodes/${node.id}`);
    await invalidate('graph', pid);
    onClose();
  };

  const field =
    'w-full rounded-md border border-transparent bg-transparent px-2 py-1.5 text-sm text-ink outline-none hover:border-line focus:border-accent disabled:hover:border-transparent';

  return (
    <div data-tour="scene" className="flex flex-col gap-3 p-4">
      <div className="flex items-center justify-between">
        <span className="text-xs text-muted">Scène</span>
        <IconButton label="Fermer" onClick={onClose}>
          <IconClose size={15} />
        </IconButton>
      </div>
      <input
        aria-label="Titre de la scène"
        className={`${field} -mx-2 text-base font-semibold text-strong`}
        value={title}
        disabled={ro}
        onChange={(e) => setTitle(e.target.value)}
        onBlur={() => title.trim() && title !== node.title && save({ title: title.trim() })}
      />
      <div className="flex items-center gap-2">
        <label className="text-xs text-muted" htmlFor={`tl-${node.id}`}>
          Moment
        </label>
        <input
          id={`tl-${node.id}`}
          className={`${field} flex-1`}
          placeholder="ex. Jour 3, matin"
          value={timeLabel}
          disabled={ro}
          onChange={(e) => setTimeLabel(e.target.value)}
          onBlur={() => timeLabel !== node.timeLabel && save({ timeLabel })}
        />
      </div>
      <textarea
        aria-label="Résumé de la scène"
        className={`${field} -mx-2 min-h-[64px] resize-y leading-relaxed`}
        placeholder="Ce qui se passe dans cette scène…"
        value={summary}
        disabled={ro}
        onChange={(e) => setSummary(e.target.value)}
        onBlur={() => summary !== node.summary && save({ summary })}
      />
      <div className="flex gap-2">
        {(node.chapterDocId || !ro) && (
          <Button
            variant="primary"
            size="sm"
            className="flex-1"
            data-tour="open-chapter"
            onClick={openChapter}
          >
            <IconPen size={14} />{' '}
            {node.chapterDocId ? (ro ? 'Lire le chapitre' : 'Ouvrir le chapitre') : 'Écrire le chapitre'}
          </Button>
        )}
        {(node.researchFolderId || !ro) && (
          <Button size="sm" className="flex-1" onClick={openResearch}>
            Recherches
          </Button>
        )}
      </div>
      <div className="flex flex-col gap-2 pt-1">
        <span className="text-xs font-semibold text-muted">Personnages présents</span>
        {storylines.map((s) => {
          const lane = lanes.find((l) => l.storylineId === s.id);
          return (
            <div key={s.id} className="flex flex-col gap-1 rounded-lg bg-side px-2.5 py-2">
              <label className="flex items-center gap-2 text-sm font-medium" style={{ color: s.color }}>
                <input
                  type="checkbox"
                  checked={!!lane}
                  disabled={ro}
                  onChange={() => toggleLane(s.id)}
                  className="accent-[var(--accent)]"
                />
                {s.name}
              </label>
              {lane && (
                <input
                  aria-label={`Ce que fait ${s.name}`}
                  className={field}
                  placeholder={`Ce que fait ${s.name}…`}
                  value={lane.action}
                  disabled={ro}
                  onChange={(e) =>
                    setLanes(
                      lanes.map((l) => (l.storylineId === s.id ? { ...l, action: e.target.value } : l)),
                    )
                  }
                  onBlur={() => {
                    const before = node.lanes.find((l) => l.storylineId === s.id)?.action;
                    if (before !== lane.action) save({ lanes });
                  }}
                />
              )}
            </div>
          );
        })}
      </div>
      {!ro && (
        <Button variant="danger" size="sm" onClick={remove} className="self-start">
          <IconTrash size={14} /> Supprimer la scène
        </Button>
      )}
    </div>
  );
}
