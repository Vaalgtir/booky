import { describe, expect, it } from 'vitest';
import { applyDiff, makeDiff } from './writing';

describe('diff des instantanés', () => {
  const cases: [string, string][] = [
    ['Yann l’attendait ', 'Yann l’attendait au bout de la jetée.'],
    ['Soizic serra son ', 'Soizic serra son châle contre elle.'],
    ['au sommet du phare. ', 'au sommet du phare. Le vent tournait dou'],
    ['Un  double  espace\n\nEt des lignes', 'Un double espace\nEt  des lignes  '],
    ['abc def', ''],
    ['', '  début '],
  ];
  it.each(cases)('reconstruit exactement le texte (%j → %j)', (prev, next) => {
    expect(applyDiff(prev, makeDiff(prev, next))).toBe(next);
  });
});
