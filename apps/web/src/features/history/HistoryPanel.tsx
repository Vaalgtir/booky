import type { DocumentDTO, VersionDTO } from '@booky/shared';
import { useState } from 'react';
import { useNavigate } from 'react-router';
import { toast } from 'sonner';
import { Button, cx, IconButton, Spinner } from '../../components/ui';
import { IconClose } from '../../components/ui/icons';
import { ApiError, api } from '../../lib/api';
import { useInvalidate, useVersions } from '../../lib/queries';
import { useSpace } from '../../lib/space';

const fmt = (iso: string) =>
  new Intl.DateTimeFormat('fr-FR', {
    weekday: 'short',
    day: 'numeric',
    month: 'short',
    hour: '2-digit',
    minute: '2-digit',
  }).format(new Date(iso));

const SOURCE: Record<VersionDTO['source'], string> = {
  INITIAL: 'Création',
  AUTO: 'Auto',
  MANUAL: 'Enregistrée',
  RESTORE: 'Restauration',
};

interface Props {
  doc: DocumentDTO;
  tab: 'versions' | 'proof';
  onTab: (t: 'versions' | 'proof') => void;
  selected: string | null;
  onSelect: (vid: string | null) => void;
  onRestored: () => void;
  onClose: () => void;
  proof: React.ReactNode;
  flush: () => Promise<void>;
}

export function HistoryPanel({
  doc,
  tab,
  onTab,
  selected,
  onSelect,
  onRestored,
  onClose,
  proof,
  flush,
}: Props) {
  const space = useSpace();
  const nav = useNavigate();
  const versions = useVersions(doc.id);
  const invalidate = useInvalidate();
  const [busy, setBusy] = useState(false);
  const chapter = doc.kind === 'CHAPTER';
  const byId = new Map(versions.data?.map((v) => [v.id, v]));

  const act = async (fn: () => Promise<void>) => {
    setBusy(true);
    try {
      await flush();
      await fn();
    } catch (e) {
      toast.error(e instanceof ApiError ? e.message : 'Action impossible');
    } finally {
      setBusy(false);
    }
  };

  const saveVersion = () =>
    act(async () => {
      const label = prompt('Nom de la version (facultatif) :', '') ?? null;
      if (label === null) return;
      await api.post(`${space.apiBase}/documents/${doc.id}/versions`, { label });
      await invalidate('versions', doc.id);
      toast.success('Version enregistrée');
    });

  const restore = (v: VersionDTO) =>
    act(async () => {
      if (!confirm('Restaurer cette version ? L’état actuel est gardé dans l’historique.')) return;
      await api.post(`${space.apiBase}/documents/${doc.id}/versions/${v.id}/restore`);
      await Promise.all([invalidate('versions', doc.id), invalidate('proof', doc.id)]);
      onSelect(null);
      onRestored();
      toast.success('Version restaurée');
    });

  const branch = (v: VersionDTO) =>
    act(async () => {
      const d = await api.post<{ id: string }>(
        `${space.apiBase}/documents/${doc.id}/versions/${v.id}/branch`,
      );
      await invalidate('tree', doc.projectId);
      toast.success('Nouvelle variante créée à partir de cette version');
      nav(space.docPath(doc.projectId, d.id));
    });

  return (
    <aside
      className="flex w-full shrink-0 flex-col border-l border-line bg-page md:w-[420px]"
      aria-label="Historique"
    >
      <div className="flex items-center gap-1 border-b border-line px-3 py-2.5">
        <div className="flex flex-1 gap-1 rounded-lg bg-chip p-0.5" role="tablist">
          {(['versions', ...(chapter ? ['proof'] : [])] as const).map((t) => (
            <button
              key={t}
              type="button"
              role="tab"
              aria-selected={tab === t}
              onClick={() => onTab(t as 'versions' | 'proof')}
              className={cx(
                'flex-1 rounded-md py-1.5 text-sm font-medium',
                tab === t ? 'bg-bg text-strong shadow-sm' : 'text-muted',
              )}
            >
              {t === 'versions' ? 'Versions' : 'Preuve d’écriture'}
            </button>
          ))}
        </div>
        <IconButton label="Fermer l’historique" onClick={onClose}>
          <IconClose size={15} />
        </IconButton>
      </div>

      {tab === 'proof' ? (
        proof
      ) : (
        <div className="flex min-h-0 flex-1 flex-col gap-2 overflow-auto p-4">
          {!space.readOnly && (
            <Button variant="primary" onClick={saveVersion} disabled={busy}>
              Enregistrer une version
            </Button>
          )}
          <p className="m-0 text-xs text-muted">
            Choisissez une version pour la comparer au texte actuel. Une version est aussi créée
            automatiquement toutes les 5 minutes d’écriture.
          </p>
          {versions.isLoading && <Spinner />}
          {versions.data?.map((v, i) => {
            const older = versions.data[i + 1];
            const branched = v.parentId && older && v.parentId !== older.id;
            const isSel = v.id === selected;
            return (
              <div
                key={v.id}
                className={cx(
                  'flex flex-col gap-2 rounded-xl border p-3',
                  isSel ? 'border-[#F5C8B8] bg-accent-soft dark:border-accent/40' : 'border-line bg-bg',
                )}
              >
                <button
                  type="button"
                  onClick={() => onSelect(isSel ? null : v.id)}
                  className="flex flex-col gap-0.5 text-left"
                  aria-pressed={isSel}
                  data-version-item
                >
                  <span className="flex items-baseline justify-between gap-2">
                    <strong className="truncate text-sm text-strong">
                      {v.isHead ? 'Version actuelle' : v.label || SOURCE[v.source]}
                    </strong>
                    <span className="shrink-0 text-xs text-muted">{fmt(v.createdAt)}</span>
                  </span>
                  <span className="text-xs text-muted">
                    {SOURCE[v.source]}
                    {v.isHead && v.label ? ` · ${v.label}` : ''} · {v.wordCount.toLocaleString('fr-FR')} mots
                    {branched && byId.get(v.parentId!)
                      ? ` · issue de « ${byId.get(v.parentId!)!.label || fmt(byId.get(v.parentId!)!.createdAt)} »`
                      : ''}
                  </span>
                </button>
                {isSel && !v.isHead && !space.readOnly && (
                  <div className="flex gap-1.5">
                    <Button size="sm" className="flex-1" onClick={() => restore(v)} disabled={busy}>
                      Restaurer
                    </Button>
                    <Button size="sm" className="flex-1" onClick={() => branch(v)} disabled={busy}>
                      Repartir de cette version
                    </Button>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}
    </aside>
  );
}
