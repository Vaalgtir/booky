import { type ContentSaveInput, coalesceOps, type TextOp } from '@booky/shared';
import { useQueryClient } from '@tanstack/react-query';
import { useCallback, useEffect, useRef, useState } from 'react';
import { toast } from 'sonner';
import { ApiError, api } from '../../lib/api';
import { useSpace } from '../../lib/space';
import type { BlockedKind } from './chapterGuard';

export type SaveState = 'saved' | 'pending' | 'saving' | 'error' | 'readonly';

interface Options {
  docId: string;
  initialRev: number;
  chapter: boolean;
  /** Appelé quand le serveur refuse : il faut recharger le document depuis le serveur. */
  onReload: () => void;
  onSaved?: (r: { rev: number; wordCount: number }) => void;
}

/**
 * Sauvegarde automatique d'un document. Pour un chapitre, chaque envoi porte le journal
 * de frappe depuis le précédent ; le serveur le rejoue et le vérifie.
 */
export function useSaver({ docId, initialRev, chapter, onReload, onSaved }: Options) {
  const { readOnly, apiBase } = useSpace();
  const qc = useQueryClient();
  const rev = useRef(initialRev);
  const pending = useRef<{ content: unknown } | null>(null);
  const ops = useRef<TextOp[]>([]);
  const blocked = useRef<ContentSaveInput['blocked']>([]);
  const inflight = useRef<Promise<void> | null>(null);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const firstChangeAt = useRef<number | null>(null);
  const [state, setState] = useState<SaveState>(readOnly ? 'readonly' : 'saved');

  const flush = useCallback(async (): Promise<void> => {
    if (readOnly) return;
    if (inflight.current) {
      await inflight.current;
    }
    if (!pending.current && !blocked.current?.length) return;
    const content = pending.current?.content;
    const body: ContentSaveInput = { content, rev: rev.current };
    if (chapter) {
      body.ops = coalesceOps(ops.current);
      body.blocked = blocked.current;
    }
    const sentOps = ops.current.length;
    const sentBlocked = blocked.current?.length ?? 0;
    if (content === undefined) return;
    pending.current = null;
    firstChangeAt.current = null;
    setState('saving');
    inflight.current = (async () => {
      try {
        const r = await api.put<{ rev: number; wordCount: number }>(
          `${apiBase}/documents/${docId}/content`,
          body,
        );
        rev.current = r.rev;
        ops.current = ops.current.slice(sentOps);
        blocked.current = blocked.current?.slice(sentBlocked);
        setState(pending.current ? 'pending' : 'saved');
        onSaved?.(r);
      } catch (e) {
        setState('error');
        ops.current = [];
        blocked.current = [];
        if (e instanceof ApiError && ['CONFLICT', 'DESYNC', 'PASTE_REJECTED', 'TOO_FAST'].includes(e.code)) {
          const msg =
            e.code === 'CONFLICT'
              ? 'Ce document a été modifié dans un autre onglet : la dernière version est rechargée.'
              : e.code === 'TOO_FAST'
                ? 'Écriture trop rapide pour être humaine : le dernier passage n’a pas été gardé.'
                : e.code === 'PASTE_REJECTED'
                  ? 'Ce texte n’a pas été tapé dans le chapitre : il n’a pas été gardé.'
                  : 'Le texte et le journal de frappe ne correspondent plus : rechargement.';
          toast.error(msg);
          await qc.invalidateQueries({ queryKey: [apiBase, 'doc', docId] });
          onReload();
        } else {
          pending.current = { content };
          toast.error('Enregistrement impossible, nouvel essai dans quelques secondes.');
          timer.current = setTimeout(() => void flush(), 5000);
        }
      } finally {
        inflight.current = null;
      }
    })();
    await inflight.current;
  }, [docId, chapter, readOnly, apiBase, qc, onReload, onSaved]);

  const schedule = useCallback(() => {
    if (timer.current) clearTimeout(timer.current);
    const now = Date.now();
    firstChangeAt.current ??= now;
    // Au plus 2 s entre deux envois pendant la frappe, 1 s après la dernière frappe.
    const wait = Math.max(0, Math.min(1000, firstChangeAt.current + 2000 - now));
    timer.current = setTimeout(() => void flush(), wait);
  }, [flush]);

  const change = useCallback(
    (content: unknown, op?: TextOp | null) => {
      if (readOnly) return;
      pending.current = { content };
      if (op) ops.current.push(op);
      setState('pending');
      schedule();
    },
    [readOnly, schedule],
  );

  const block = useCallback((kind: BlockedKind, size: number) => {
    blocked.current?.push({ t: Date.now(), kind, size });
  }, []);

  // Envoie ce qui reste avant de quitter. `flush` change d'identité avec les rappels du parent :
  // on passe par une ref pour que ce nettoyage ne tourne qu'au démontage.
  const flushRef = useRef(flush);
  flushRef.current = flush;
  useEffect(() => {
    const before = (e: BeforeUnloadEvent) => {
      if (pending.current) {
        void flushRef.current();
        e.preventDefault();
      }
    };
    window.addEventListener('beforeunload', before);
    return () => {
      window.removeEventListener('beforeunload', before);
      if (timer.current) clearTimeout(timer.current);
      void flushRef.current().then(() => {
        if (chapter && !readOnly) void api.post(`${apiBase}/documents/${docId}/proof/flush`).catch(() => {});
      });
    };
  }, [chapter, docId, readOnly, apiBase]);

  return { state, change, block, flush };
}
