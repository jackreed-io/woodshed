import { describe, expect, it } from 'vitest';
import { DEFAULT_DRILL, MATERIALS, PATTERNS } from '../src/theory/drills';
import { addTo, cleanLists, drillOf, fits, itemOf, listNow, neighbour, newList, NO_LISTS, READY_LISTS, takeOut } from '../src/theory/drillList';

describe('drill playlists', () => {
  it('every ready-made drill exists and fits its scale', () => {
    for (const l of READY_LISTS) for (const x of l.items) {
      const m = MATERIALS.find((y) => y.id === x.material);
      expect(m, `${l.id} ${x.material}`).toBeTruthy();
      expect(fits(m!, x.pattern, x.span ?? '1'), `${l.id} ${x.material} ${x.pattern}`).toBe(true);
    }
  });
  it('ready-made drills keep your key; your own keep theirs', () => {
    const now = { ...DEFAULT_DRILL, tonicPc: 3 };
    expect(drillOf(READY_LISTS[0].items[0], now).tonicPc).toBe(3);
    expect(drillOf(itemOf({ ...now, tonicPc: 7 }), now).tonicPc).toBe(7);
  });
  it('next then previous comes back, and next visits every scale', () => {
    let d = { ...DEFAULT_DRILL };
    expect(neighbour(neighbour(d, 1), -1)).toMatchObject({ material: d.material, pattern: d.pattern });
    const seen = new Set<string>();
    for (let i = 0; i < MATERIALS.length * PATTERNS.length; i++) {
      d = neighbour(d, 1);
      seen.add(d.material);
    }
    expect(seen.size).toBe(MATERIALS.length);
  });
  it('makes, grows, shrinks and removes a playlist of your own', () => {
    let s = newList(NO_LISTS, [itemOf(DEFAULT_DRILL)]);
    s = addTo(s, 'my-1', itemOf({ ...DEFAULT_DRILL, pattern: 'thirds' }));
    expect(listNow(s)?.items).toHaveLength(2);
    expect(cleanLists(JSON.parse(JSON.stringify(s)))).toEqual(s);
    s = takeOut(takeOut(s, 'my-1', 0), 'my-1', 0);
    expect(s.mine).toHaveLength(0);
    expect(s.open).toBeNull();
  });
  it('drops anything it does not know', () => {
    expect(cleanLists({ mine: [{ id: 'my-1', name: 'x', items: [{ material: 'nope', pattern: 'updown' }] }], open: 'gone', at: 9, rounds: 77 })).toMatchObject({ open: null, at: 0, rounds: 2 });
  });
});
