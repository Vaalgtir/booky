import type { ProjectDTO, UserDTO } from '@booky/shared';
import { useQueryClient } from '@tanstack/react-query';
import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router';
import { toast } from 'sonner';
import { Booky, type BookyMood } from '../../components/brand/Booky';
import { Button, cx, Modal } from '../../components/ui';
import { api } from '../../lib/api';
import { useMe } from '../../lib/queries';

interface Step {
  mood: BookyMood;
  title: string;
  body: string;
}

const STEPS: Step[] = [
  {
    mood: 'sourit',
    title: 'Bonjour, moi c’est Booky',
    body: 'Je vais vous montrer en une minute comment ranger votre livre ici : un projet par livre, des lignes pour vos personnages, des notes pour vos recherches, et vos chapitres écrits à la main.',
  },
  {
    mood: 'neutre',
    title: 'Une ligne par personnage',
    body: 'Dans chaque projet, la section Vue graphique donne une ligne à chaque personnage. Double-cliquez sur une ligne pour poser une scène. Quand plusieurs personnages sont dans la même scène, leurs lignes s’y rejoignent.',
  },
  {
    mood: 'lit',
    title: 'Le curseur du temps',
    body: 'Déplacez le curseur orange : Booky vous dit ce que fait chaque personnage à ce moment-là. Depuis une scène, « Écrire le chapitre » ouvre le chapitre lié, « Recherches » son dossier de notes.',
  },
  {
    mood: 'ecrit',
    title: 'Des chapitres écrits à la main',
    body: 'Dans la barre de gauche, l’explorateur range vos chapitres, recherches et personnages. Les notes acceptent le copier-coller ; les chapitres, non : ils s’écrivent au clavier, et Booky en garde la preuve. ⌘J ouvre vos notes à côté du chapitre.',
  },
  {
    mood: 'neutre',
    title: 'Rien ne se perd',
    body: 'Le bouton Historique montre les versions de chaque texte : comparez-les, restaurez-en une, ou repartez d’une ancienne version dans un nouveau document. Envie d’essayer sur un vrai projet ?',
  },
];

export function Tour() {
  const me = useMe();
  const qc = useQueryClient();
  const nav = useNavigate();
  const [step, setStep] = useState(0);
  const [creating, setCreating] = useState(false);
  const [closed, setClosed] = useState(false);

  const pending = !!me.data && !me.data.onboardedAt;
  // Relancée depuis l'aide : la visite repart du début.
  useEffect(() => {
    if (pending) {
      setClosed(false);
      setStep(0);
    }
  }, [pending]);

  const open = !!me.data && !me.data.onboardedAt && !closed;
  const s = STEPS[step] as Step;
  const last = step === STEPS.length - 1;

  const finish = async () => {
    setClosed(true);
    try {
      const user = await api.post<UserDTO>('/api/me/onboarded');
      qc.setQueryData(['me'], user);
    } catch {
      // La visite reviendra à la prochaine connexion : rien de grave.
    }
  };

  const createExample = async () => {
    setCreating(true);
    try {
      const project = await api.post<ProjectDTO>('/api/projects/example');
      await qc.invalidateQueries({ queryKey: ['projects'] });
      await finish();
      nav(`/app/p/${project.id}`);
    } catch {
      toast.error('Le projet d’exemple n’a pas pu être créé.');
    } finally {
      setCreating(false);
    }
  };

  return (
    <Modal open={open} onClose={finish} title="Visite guidée" width={480}>
      <div className="flex flex-col items-center gap-3 pt-2 text-center">
        <Booky mood={s.mood} size={96} className="text-strong" />
        <h2 className="font-serif text-xl font-semibold text-strong">{s.title}</h2>
        <p className="text-[14.5px] leading-relaxed text-ink">{s.body}</p>
      </div>
      <div className="flex justify-center gap-1.5" aria-hidden>
        {STEPS.map((x, i) => (
          <span
            key={x.title}
            className={cx('h-1.5 w-1.5 rounded-full', i === step ? 'bg-accent' : 'bg-line')}
          />
        ))}
      </div>
      <div className="flex items-center gap-2">
        <Button variant="ghost" size="sm" onClick={finish} className="text-muted">
          Passer
        </Button>
        <span className="flex-1 text-center text-xs text-muted">
          {step + 1} / {STEPS.length}
        </span>
        {step > 0 && (
          <Button size="sm" onClick={() => setStep(step - 1)}>
            Retour
          </Button>
        )}
        {last ? (
          <>
            <Button size="sm" onClick={finish}>
              Commencer
            </Button>
            <Button size="sm" variant="primary" disabled={creating} onClick={createExample}>
              {creating ? 'Création…' : 'Projet d’exemple'}
            </Button>
          </>
        ) : (
          <Button size="sm" variant="primary" onClick={() => setStep(step + 1)}>
            Suivant
          </Button>
        )}
      </div>
    </Modal>
  );
}

/** Relance la visite (depuis l'aide). */
export function useRestartTour() {
  const qc = useQueryClient();
  return async () => {
    const user = await api.post<UserDTO>('/api/me/onboarding/reset');
    qc.setQueryData(['me'], user);
  };
}
