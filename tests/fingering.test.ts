import { describe, expect, it } from 'vitest';
import { applyPattern, drillLadder, MATERIALS } from '../src/theory/drills';
import { pianoFingering } from '../src/theory/fingering';

const ladder = (id: string, tonicPc: number, span: '1' | '2' = '1', low = 60) =>
  drillLadder(MATERIALS.find((m) => m.id === id)!, tonicPc, span, { transpose: 0, low, high: low + 24, top: 96 });
const updown = (id: string, pc: number, span: '1' | '2' = '1', low = 60) => applyPattern(ladder(id, pc, span, low), 'updown');

describe('piano fingering', () => {
  it('C major, both hands, one octave up and down', () => {
    expect(pianoFingering(updown('major', 0), 'R')).toEqual([1, 2, 3, 1, 2, 3, 4, 5, 4, 3, 2, 1, 3, 2, 1]);
    expect(pianoFingering(updown('major', 0, '1', 48), 'L')).toEqual([5, 4, 3, 2, 1, 3, 2, 1, 2, 3, 1, 2, 3, 4, 5]);
  });

  it('keeps the thumb off black keys (F and G major, right hand)', () => {
    const f = ladder('major', 5);
    expect(pianoFingering(f, 'R').slice(0, 7)).toEqual([1, 2, 3, 4, 1, 2, 3]); // B♭ on 4, never the thumb
    expect(pianoFingering(ladder('major', 7), 'R')).toEqual([1, 2, 3, 1, 2, 3, 4, 5]);
    for (const pc of [1, 3, 6, 8, 10]) {
      const notes = ladder('major', pc);
      const fingers = pianoFingering(notes, 'R');
      notes.forEach((m, i) => {
        if ([1, 3, 6, 8, 10].includes(m % 12)) expect(fingers[i], `key ${pc} note ${m}`).not.toBe(1);
      });
    }
  });

  it('C major arpeggio is 1-2-3-5 in the right hand and 5-4-2-1 in the left', () => {
    expect(pianoFingering(ladder('arp-maj', 0), 'R')).toEqual([1, 2, 3, 5]);
    expect(['5,4,2,1', '5,3,2,1']).toContain(pianoFingering(ladder('arp-maj', 0, '1', 48), 'L').join(','));
  });

  it('a five-finger position needs no thumb crossing', () => {
    expect(pianoFingering([60, 62, 64, 65, 67, 65, 64, 62, 60], 'R')).toEqual([1, 2, 3, 4, 5, 4, 3, 2, 1]);
    expect(pianoFingering([48, 50, 52, 53, 55], 'L')).toEqual([5, 4, 3, 2, 1]);
  });

  it('two-octave scales stay playable (no impossible jumps) in every key', () => {
    for (let pc = 0; pc < 12; pc++) {
      for (const hand of ['R', 'L'] as const) {
        const notes = updown('major', pc, '2', hand === 'R' ? 60 : 48);
        const f = pianoFingering(notes, hand);
        expect(f).toHaveLength(notes.length);
        for (let i = 1; i < f.length; i++) if (notes[i] !== notes[i - 1]) expect(f[i], `pc ${pc} ${hand} @${i}`).not.toBe(f[i - 1]);
      }
    }
  });
});

describe('melody fingering', () => {
  it('uses neighbouring fingers for steps (opening of Bye Bye Blackbird)', () => {
    // A A A A | Bb A A | A G G | G F F
    const f = pianoFingering([69, 69, 69, 69, 70, 69, 69, 69, 67, 67, 67, 65, 65], 'R');
    expect(new Set(f.slice(0, 4)).size).toBe(1); // repeated note keeps its finger
    expect(f[4] - f[3]).toBe(1); // up a half step → next finger
    expect(f[5]).toBe(f[3]);
    expect(f[8]).toBe(f[7] - 1);
    expect(f[11]).toBe(f[10] - 1);
  });
});

describe('one hand position', () => {
  it('gives each note its own finger, in either hand', () => {
    expect(pianoFingering([64, 62, 60, 60, 62, 64], 'R')).toEqual([3, 2, 1, 1, 2, 3]);
    expect(pianoFingering([60, 62, 64, 65, 67], 'R')).toEqual([1, 2, 3, 4, 5]);
    expect(pianoFingering([48, 50, 52, 53, 55], 'L')).toEqual([5, 4, 3, 2, 1]);
  });
});
