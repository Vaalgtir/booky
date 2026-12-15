/** Règles de l'écriture humaine dans les chapitres. */
export const WRITING_RULES = {
  /** Au-delà, une insertion d'un seul coup est considérée comme un collage. */
  maxFreeInsert: 40,
  /** Vitesse de frappe maximale tolérée, en caractères par seconde (≈ 300 mots/min). */
  maxCharsPerSecond: 25,
  /** Marge accordée à chaque envoi (latence, rafale de début), en caractères. */
  burstAllowance: 80,
  /** Intervalle entre deux instantanés de preuve. */
  snapshotIntervalMs: 60_000,
  /** Durée pendant laquelle un passage supprimé peut être recollé (déplacer un paragraphe). */
  recentDeletionWindowMs: 30 * 60_000,
} as const;

export type WritingEventKind = 'TYPING' | 'PASTE_BLOCKED' | 'INJECTION_BLOCKED' | 'RESTORE' | 'IMPORT';
