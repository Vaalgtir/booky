import { applyOp, type ProofDTO, type TextOp } from '@booky/shared';
import { useEffect, useMemo, useRef, useState } from 'react';
import { Button, Modal, Spinner } from '../../components/ui';
import { useProofVerify } from '../../lib/queries';

const CHECKPOINT = 400;

export interface Replay {
  ops: TextOp[];
  total: number;
  textAt: (k: number) => string;
  timeAt: (k: number) => number | null;
}

/** Rejoue le journal de frappe : le texte tel qu'il était après la k-ième opération. */
export function useReplay(proof: ProofDTO | undefined): Replay | null {
  return useMemo(() => {
    if (!proof) return null;
    const ops = proof.events.flatMap((e) => e.ops);
    const checkpoints: string[] = [proof.baseText];
    let text = proof.baseText;
    ops.forEach((op, i) => {
      text = applyOp(text, op).text;
      if ((i + 1) % CHECKPOINT === 0) checkpoints.push(text);
    });
    const textAt = (k: number) => {
      const c = Math.floor(k / CHECKPOINT);
      let t = checkpoints[c];
      for (let i = c * CHECKPOINT; i < k; i++) t = applyOp(t, ops[i]).text;
      return t;
    };
    return {
      ops,
      total: ops.length,
      textAt,
      timeAt: (k) => (k > 0 ? (ops[k - 1]?.t ?? null) : (ops[0]?.t ?? null)),
    };
  }, [proof]);
}

const dur = (ms: number) => {
  const m = Math.round(ms / 60_000);
  return m >= 60 ? `${Math.floor(m / 60)} h ${String(m % 60).padStart(2, '0')}` : `${m} min`;
};
const when = (t: number | string | null) =>
  t
    ? new Intl.DateTimeFormat('fr-FR', {
        weekday: 'short',
        day: 'numeric',
        month: 'short',
        hour: '2-digit',
        minute: '2-digit',
      }).format(new Date(t))
    : '—';

export function ReplayText({ replay, index }: { replay: Replay; index: number }) {
  const text = replay.textAt(index);
  return (
    <p className="m-0 font-manuscript text-base leading-relaxed whitespace-pre-wrap text-ink">
      {text}
      <span className="ml-px inline-block h-[18px] w-0.5 translate-y-[3px] bg-accent" />
    </p>
  );
}

const SPEEDS = [1, 5, 20, 100];

export function ProofPanel({
  proof,
  replay,
  index,
  onIndex,
  docId,
}: {
  proof: ProofDTO | undefined;
  replay: Replay | null;
  index: number;
  onIndex: (k: number) => void;
  docId: string;
}) {
  const [playing, setPlaying] = useState(false);
  const [speed, setSpeed] = useState(20);
  const [cert, setCert] = useState(false);
  const verify = useProofVerify(docId);
  const idx = useRef(index);
  idx.current = index;

  useEffect(() => {
    if (!playing || !replay) return;
    let timer: ReturnType<typeof setTimeout>;
    const step = () => {
      const k = idx.current;
      if (k >= replay.total) {
        setPlaying(false);
        return;
      }
      const gap = k > 0 ? replay.ops[k].t - replay.ops[k - 1].t : 0;
      timer = setTimeout(
        () => {
          onIndex(k + 1);
          step();
        },
        Math.min(Math.max(gap, 0), 1500) / speed,
      );
    };
    step();
    return () => clearTimeout(timer);
  }, [playing, speed, replay, onIndex]);

  if (!proof || !replay) {
    return (
      <div className="p-4">
        <Spinner />
      </div>
    );
  }
  const s = proof.stats;
  const minutes = s.perMinute.slice(-48);
  const max = Math.max(60, ...minutes.map((m) => m.chars));
  const cutTime = replay.timeAt(index) ?? 0;
  const blocked = proof.events.filter((e) => e.kind === 'PASTE_BLOCKED' || e.kind === 'INJECTION_BLOCKED');

  return (
    <div className="flex min-h-0 flex-1 flex-col gap-3 overflow-auto p-4">
      <section className="flex flex-col gap-2 rounded-xl border border-line bg-bg p-3.5">
        <div className="flex items-center justify-between">
          <strong className="text-sm text-strong">Relecture de l’écriture</strong>
          <div className="flex gap-1" role="group" aria-label="Vitesse">
            {SPEEDS.map((v) => (
              <button
                key={v}
                type="button"
                aria-pressed={speed === v}
                onClick={() => setSpeed(v)}
                className={`rounded px-1.5 py-0.5 text-xs ${speed === v ? 'bg-chip font-semibold text-strong' : 'text-muted'}`}
              >
                ×{v}
              </button>
            ))}
          </div>
        </div>
        <div className="flex items-center gap-2">
          <Button
            size="sm"
            variant="primary"
            onClick={() => {
              if (index >= replay.total) onIndex(0);
              setPlaying((p) => !p);
            }}
            aria-label={playing ? 'Pause' : 'Lecture'}
          >
            {playing ? '❚❚' : '▶'}
          </Button>
          <input
            type="range"
            min={0}
            max={replay.total}
            value={index}
            onChange={(e) => {
              setPlaying(false);
              onIndex(Number(e.target.value));
            }}
            aria-label="Position de la relecture"
            className="flex-1 accent-[var(--accent)]"
          />
        </div>
        <div className="flex justify-between text-xs text-muted">
          <span>{when(s.firstAt)}</span>
          <span className="font-semibold text-ink">{when(cutTime)}</span>
          <span>{when(s.lastAt)}</span>
        </div>
      </section>

      <section className="flex flex-col gap-2 rounded-xl border border-line bg-bg p-3.5">
        <div className="flex items-center justify-between">
          <strong className="text-sm text-strong">Caractères par minute</strong>
          <span className="text-xs text-muted">
            {s.sessions} séance{s.sessions > 1 ? 's' : ''}
          </span>
        </div>
        <div
          className="flex h-24 items-end gap-[3px]"
          role="img"
          aria-label="Activité de frappe minute par minute"
        >
          {minutes.map((m) => (
            <div
              key={m.minute}
              title={`${when(m.minute)} : ${m.chars} caractères`}
              className="min-w-[3px] flex-1 rounded-sm"
              style={{
                height: `${Math.max(3, (m.chars / max) * 96)}px`,
                background: new Date(m.minute).getTime() <= cutTime ? 'var(--accent)' : 'var(--border)',
              }}
            />
          ))}
        </div>
        <span className="text-xs text-muted">
          {minutes.length
            ? `Au plus ${Math.max(...minutes.map((m) => m.chars))} caractères en une minute.`
            : 'Pas encore de frappe.'}
        </span>
      </section>

      <div className="grid grid-cols-3 gap-2">
        <Stat value={dur(s.activeMs)} label="de frappe" />
        <Stat value={String(s.snapshots)} label="instantanés" />
        <Stat value={String(s.blockedPastes + s.blockedInjections)} label="collages refusés" />
      </div>

      <section className="flex flex-col gap-1.5 text-[13px]">
        {verify.isLoading ? (
          <Spinner label="Vérification de la chaîne…" />
        ) : verify.data?.ok ? (
          <span className="flex items-center gap-2">
            <span className="h-2 w-2 rounded-full bg-ok" /> Chaîne d’instantanés intacte, texte reconstruit à
            l’identique
          </span>
        ) : (
          <span className="flex items-start gap-2 text-red-700 dark:text-red-300">
            <span className="mt-1.5 h-2 w-2 shrink-0 rounded-full bg-red-600" />{' '}
            {verify.data?.problems.join(' · ') || 'Vérification impossible'}
          </span>
        )}
        {blocked.slice(-5).map((e, i) => (
          <span key={i} className="flex items-center gap-2 text-muted">
            <span className="h-2 w-2 rounded-full bg-accent" /> {when(e.t)} :{' '}
            {e.kind === 'PASTE_BLOCKED' ? 'collage' : 'insertion'} de {e.size} caractères refusé
          </span>
        ))}
      </section>
      <Button onClick={() => setCert(true)}>Exporter le certificat d’écriture</Button>
      <Certificate open={cert} onClose={() => setCert(false)} proof={proof} verified={!!verify.data?.ok} />
    </div>
  );
}

function Stat({ value, label }: { value: string; label: string }) {
  return (
    <div className="flex flex-col gap-0.5 rounded-xl border border-line bg-bg p-3">
      <strong className="text-lg text-strong">{value}</strong>
      <span className="text-xs text-muted">{label}</span>
    </div>
  );
}

function Certificate({
  open,
  onClose,
  proof,
  verified,
}: {
  open: boolean;
  onClose: () => void;
  proof: ProofDTO;
  verified: boolean;
}) {
  const s = proof.stats;
  return (
    <Modal open={open} onClose={onClose} title="Certificat d’écriture" width={620}>
      <div id="certificate" className="flex flex-col gap-4">
        <span className="text-xs font-semibold tracking-wider text-accent-text uppercase">
          Booky · certificat d’écriture
        </span>
        <h2 className="m-0 font-serif text-2xl font-semibold text-strong">{proof.title}</h2>
        <p className="m-0 text-sm leading-relaxed">
          Ce chapitre a été écrit dans Booky, où le collage est désactivé. Chaque frappe a été journalisée et
          vérifiée par le serveur, et un instantané du texte a été pris chaque minute d’écriture, chaîné au
          précédent par une empreinte SHA-256.
        </p>
        <dl className="m-0 grid grid-cols-2 gap-x-6 gap-y-2 text-sm">
          <dt className="text-muted">Mots</dt>
          <dd className="m-0">{s.words.toLocaleString('fr-FR')}</dd>
          <dt className="text-muted">Temps de frappe</dt>
          <dd className="m-0">{dur(s.activeMs)}</dd>
          <dt className="text-muted">Séances</dt>
          <dd className="m-0">{s.sessions}</dd>
          <dt className="text-muted">Caractères tapés</dt>
          <dd className="m-0">{s.charsTyped.toLocaleString('fr-FR')}</dd>
          <dt className="text-muted">Première frappe</dt>
          <dd className="m-0">{when(s.firstAt)}</dd>
          <dt className="text-muted">Dernière frappe</dt>
          <dd className="m-0">{when(s.lastAt)}</dd>
          <dt className="text-muted">Collages refusés</dt>
          <dd className="m-0">{s.blockedPastes + s.blockedInjections}</dd>
          <dt className="text-muted">Instantanés</dt>
          <dd className="m-0">{s.snapshots}</dd>
          <dt className="text-muted">Vérification</dt>
          <dd className="m-0">{verified ? 'Chaîne intacte' : 'Non vérifiée'}</dd>
        </dl>
        <div className="flex flex-col gap-1">
          <span className="text-xs text-muted">Empreinte finale de la chaîne</span>
          <code className="rounded-md bg-side p-2 text-[11px] break-all">{proof.chainHead ?? '—'}</code>
        </div>
        <p className="m-0 text-xs text-muted">
          Vérifiable à tout moment sur Booky (vérification de la preuve du document {proof.documentId}). Ce
          certificat atteste une écriture au clavier, progressive ; il ne dit rien de l’origine des idées.
        </p>
      </div>
      <div className="flex justify-end gap-2 print:hidden">
        <Button onClick={onClose}>Fermer</Button>
        <Button
          variant="primary"
          onClick={() => {
            const html = document.getElementById('certificate')?.outerHTML ?? '';
            const w = window.open('', '_blank');
            if (!w) return;
            w.document.write(
              `<!doctype html><html lang="fr"><head><meta charset="utf-8"><title>Certificat d’écriture — ${proof.title}</title>${[...document.querySelectorAll('style,link[rel=stylesheet]')].map((n) => n.outerHTML).join('')}</head><body style="padding:48px;max-width:720px;margin:auto">${html}</body></html>`,
            );
            w.document.close();
            setTimeout(() => w.print(), 400);
          }}
        >
          Imprimer / PDF
        </Button>
      </div>
    </Modal>
  );
}
