import { describe, expect, it } from 'vitest';
import { parseChart } from '../src/theory/chart';
import { PRESETS } from '../src/data/presets';
import { keyAhead, keyCentres } from '../src/theory/keycentres';
import { keyShort } from '../src/theory/keys';
import { transposeChart } from '../src/theory/arrange';

const analyse = (text: string) => {
  const { chart, warnings } = parseChart(text);
  expect(warnings).toEqual([]);
  const kc = keyCentres(chart);
  /** One bar as "key:numeral numeral", with the key named where it changes and "-" for a chord in no key. */
  const bar = (n: number) =>
    chart.bars[n - 1].spans
      .map((_, j) => {
        const k = kc.bars[n - 1][j];
        return k.centre === null ? '-' : `${k.enters ? keyShort(kc.centres[k.centre].key) + ':' : ''}${k.numeral}`;
      })
      .join(' ');
  const bars = (from: number, to: number) => Array.from({ length: to - from + 1 }, (_, i) => bar(from + i)).join(' | ');
  return { chart, kc, bar, bars, keys: kc.centres.map((c) => `${keyShort(c.key)}${c.home ? '*' : ''}`) };
};
const preset = (id: string) => analyse(PRESETS.find((p) => p.id === id)!.text);
const quick = (key: string, bars: string) => analyse(`key: ${key}\n${bars}`);

describe('key centres', () => {
  it('a ii–V–I is its key; the chord after the I that still fits stays in it', () => {
    const { keys, bars } = quick('C', '| Dm7 | G7 | Cmaj7 | Fmaj7 |');
    expect(keys).toEqual(['C*']);
    expect(bars(1, 4)).toBe('C:ii | V | I | IV');
  });

  it('Autumn Leaves: B♭ major and G minor take turns, with a ii–V–I in E♭ near the end', () => {
    const { keys, bars, kc } = preset('autumn-leaves');
    expect(keys).toEqual(['Gm*', 'B♭', 'E♭']);
    expect(kc.centres.map((c) => c.slot)).toEqual([0, 1, 2]);
    expect(bars(1, 8)).toBe('B♭:ii | V | I | IV | Gm:iiø | V | i | i');
    expect(bars(17, 20)).toBe('iiø | V | i | i');
    // Gm7 is the arrival in G minor and also starts the walk down: C7 is V of the Fm7 that follows.
    expect(bars(25, 32)).toBe('Gm:iiø | V | i E♭:V/ii | ii V | I | Gm:iiø V | i | i');
  });

  it('All The Things You Are: five keys, each with its ii–V–I', () => {
    const { keys, bars } = preset('all-the-things');
    expect(keys).toEqual(['A♭*', 'C', 'E♭', 'G', 'E']);
    expect(bars(1, 8)).toBe('A♭:vi | ii | V | I | IV | C:ii V | I | I');
    expect(bars(9, 16)).toBe('E♭:vi | ii | V | I | IV | G:ii V | I | I');
    expect(bars(21, 24)).toBe('E:ii | V | I | A♭:V/vi');
    // the borrowed iv and the passing diminished stay in A♭; the last bar is a ii–V back to the Fm7 at the top
    expect(bars(29, 36)).toBe('IV | iv | iii | ♭iii° | ii | V | I | iiø/vi V/vi');
  });

  it('Laura: down a whole step each time (G, F, E♭), home to C only at the end', () => {
    const { keys, bars } = preset('laura');
    expect(keys).toEqual(['C*', 'G', 'F', 'E♭']);
    expect(bars(1, 12)).toBe('G:ii | V | I | I | F:ii | V | I | I | E♭:ii | V | I | I');
    expect(bars(13, 16)).toBe('G:iiø | V | ii/ii | V/ii');
    expect(bars(25, 32)).toBe('C:iiø | V | I | G:ii | V | C:ii V | I | I');
  });

  it('Misty: the backdoor ii–V is spelled as the chart spells it (G♭, not F♯)', () => {
    const { keys, bars } = preset('misty');
    expect(keys).toEqual(['E♭*', 'A♭', 'G♭', 'G']);
    expect(bars(1, 8)).toBe('E♭:I | A♭:ii V | I | G♭:ii V | E♭:I vi | ii V | ii/ii V/ii | ii V');
    expect(bars(21, 24)).toBe('G:ii | V - | E♭:ii/ii V/ii | ii V');
  });

  it('rhythm changes: the bridge is III7–VI7–II7–V of the home key', () => {
    const { keys, bars } = preset('rhythm-changes');
    expect(keys).toEqual(['B♭*', 'E♭']);
    expect(bars(1, 4)).toBe('B♭:I V/ii | ii V | ii/ii V/ii | ii V');
    expect(bars(5, 6)).toBe('E♭:ii V | I -');
    expect(bars(17, 24)).toBe('III7 | III7 | VI7 | VI7 | II7 | II7 | V | V');
  });

  it('a blues stays in its home key: I7, IV7, and a ii–V of IV', () => {
    expect(preset('blues-a').bars(1, 12)).toBe('A:I7 | IV7 | I7 | I7 | IV7 | IV7 | I7 | I7 | V | IV7 | I7 | V');
    const f = preset('jazz-blues-f');
    expect(f.keys).toEqual(['F*']);
    expect(f.bars(4, 8)).toBe('ii/IV V/IV | IV7 | ♯iv° | I7 | ii/ii V/ii');
    expect(preset('minor-blues-c').bars(9, 12)).toBe('♭VI7 | V | i | V');
  });

  it('songs without ii–V–I\'s: chords of the home key are in it, the rest are in none', () => {
    expect(preset('pop-axis').bars(1, 4)).toBe('G:I | V | vi | IV');
    const fazon = preset('fazon');
    expect(fazon.keys).toEqual(['G*']);
    expect(fazon.bars(7, 8)).toBe('G:ii | V');
    expect(fazon.bars(31, 32)).toBe('- | -'); // the E part is outside G
  });

  it('every bundled song: one entry per chord, and the same reading in any key', () => {
    for (const p of PRESETS) {
      const { chart } = parseChart(p.text);
      const kc = keyCentres(chart);
      expect(kc.bars.map((b) => b.length), p.id).toEqual(chart.bars.map((b) => b.spans.length));
      const up = keyCentres(transposeChart(chart, 5));
      expect(up.bars.map((b) => b.map((s) => `${s.centre}${s.numeral}`)), p.id).toEqual(kc.bars.map((b) => b.map((s) => `${s.centre}${s.numeral}`)));
      expect(up.centres.map((c) => c.slot), p.id).toEqual(kc.centres.map((c) => c.slot));
    }
  });
});

describe('the key that is coming', () => {
  const kc = keyCentres(parseChart('key: F\n| Gm7 C7 | Fmaj7 | Bbm7 Eb7 | Abmaj7 | Gm7 C7 | Fmaj7 |').chart);
  const name = (i: number | null) => (i === null ? null : keyShort(kc.centres[i].key));
  it('counts the bars to it, and goes round at the end', () => {
    const a = keyAhead(kc, 0, 0);
    expect([name(a.now), name(a.next), a.inBars]).toEqual(['F', 'A♭', 2]);
    const b = keyAhead(kc, 3, 0);
    expect([name(b.now), name(b.next), b.inBars]).toEqual(['A♭', 'F', 1]);
    const c = keyAhead(kc, 5, 0);
    expect([name(c.now), name(c.next), c.inBars]).toEqual(['F', 'A♭', 3]);
  });
  it('says there is none when the tune stays put', () => {
    const one = keyCentres(parseChart('key: C\n| Dm7 G7 | Cmaj7 |').chart);
    expect(keyAhead(one, 0, 0).next).toBeNull();
  });
});
