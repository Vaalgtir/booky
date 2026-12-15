import { describe, expect, it } from 'vitest';
import { nowAt } from './cursor';
import { docToPlainText, plainTextToDoc } from './plaintext';
import { applyOps, coalesceOps, diffToOp } from './textops';

describe('diffToOp / applyOps', () => {
  it('rejoue une suite de modifications', () => {
    const states = ['', 'L', 'Le', 'Le v', 'Le vent', 'Le ent', 'Le vent', 'Le vent\nIl', 'Il'];
    const ops = [];
    for (let i = 1; i < states.length; i++) {
      const op = diffToOp(states[i - 1], states[i], i);
      if (op) ops.push(op);
    }
    expect(applyOps('', ops).text).toBe('Il');
    expect(applyOps('', coalesceOps(ops)).text).toBe('Il');
  });
  it('rend les textes supprimés', () => {
    const op = diffToOp('abcdef', 'abef', 1)!;
    expect(applyOps('abcdef', [op]).deleted).toEqual(['cd']);
  });
});

describe('docToPlainText', () => {
  it('sépare les blocs par un retour à la ligne', () => {
    const doc = {
      type: 'doc',
      content: [
        { type: 'heading', attrs: { level: 2 }, content: [{ type: 'text', text: 'Titre' }] },
        {
          type: 'paragraph',
          content: [
            { type: 'text', text: 'Un ' },
            { type: 'text', text: 'deux', marks: [] },
          ],
        },
        { type: 'paragraph' },
        { type: 'blockquote', content: [{ type: 'paragraph', content: [{ type: 'text', text: 'cit' }] }] },
        {
          type: 'paragraph',
          content: [{ type: 'text', text: 'a' }, { type: 'hardBreak' }, { type: 'text', text: 'b' }],
        },
      ],
    };
    expect(docToPlainText(doc)).toBe('Titre\nUn deux\n\ncit\na\nb');
    expect(docToPlainText(plainTextToDoc('x\n\ny'))).toBe('x\n\ny');
  });
});

describe('nowAt', () => {
  it('donne la dernière scène de chaque ligne', () => {
    const lanes = [
      { id: 'a', name: 'A', color: '#000000' },
      { id: 'b', name: 'B', color: '#000000' },
    ];
    const nodes = [
      { id: 'n1', title: 'Début', time: 1, lanes: [{ storylineId: 'a', action: 'part' }] },
      {
        id: 'n2',
        title: 'Rencontre',
        time: 3,
        lanes: [
          { storylineId: 'a', action: '' },
          { storylineId: 'b', action: 'arrive' },
        ],
      },
    ];
    expect(nowAt(lanes, nodes, 2).map((r) => r.text)).toEqual(['part', 'Pas encore entré en scène']);
    expect(nowAt(lanes, nodes, 3).map((r) => r.text)).toEqual(['Rencontre', 'arrive']);
  });
});
