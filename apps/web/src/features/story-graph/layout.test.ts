import { describe, expect, it } from 'vitest';
import { sharedNodeY } from './layout';

describe('sharedNodeY', () => {
  const lanes = [0, 76, 152, 228];
  it('pose la scène au milieu de lignes voisines', () => {
    expect(sharedNodeY([0, 76], lanes)).toBe(38);
  });
  it('ne pose pas la scène sur la ligne d’un personnage absent', () => {
    // A (0) et C (152) se retrouvent, B (76) passe entre eux.
    const y = sharedNodeY([0, 152], lanes);
    expect(Math.abs(y - 76)).toBeGreaterThanOrEqual(24);
    expect(y).toBeGreaterThan(0);
    expect(y).toBeLessThan(152);
  });
  it('garde le milieu quand aucune ligne absente n’y passe', () => {
    expect(sharedNodeY([0, 76, 152], lanes)).toBe(76);
    expect(sharedNodeY([76], lanes)).toBe(76);
  });
});
