/**
 * Adresse de contact (demandes d'accès), réglée par la variable CONTACT_EMAIL :
 * servie par /config.js (nginx en production, Vite en développement), chargé avant l'app.
 * Vide : les liens « Demander un accès » sont masqués.
 */
declare global {
  interface Window {
    BOOKY_CONFIG?: { contactEmail?: string };
  }
}

export const CONTACT_EMAIL =
  (typeof window !== 'undefined' && window.BOOKY_CONFIG?.contactEmail?.trim()) || '';
export const ACCESS_MAILTO = CONTACT_EMAIL
  ? `mailto:${CONTACT_EMAIL}?subject=${encodeURIComponent('Demande d’accès à Booky')}`
  : '';
