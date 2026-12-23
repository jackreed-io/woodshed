import { describe, expect, it } from 'vitest';
import { parseChart } from '../src/theory/chart';
import { irealChord, irealToChartText, readIReal, scramble, unscramble, writeIReal } from '../src/theory/ireal';

// Made-up tunes, written in iReal's tokens for these tests (no real song is stored here).
const tune = (music: string, more: Partial<{ title: string; composer: string; style: string; key: string; bpm: number }> = {}) => ({ title: 'Shed Tune, The', composer: 'Reed Jack', style: 'Medium Swing', key: 'F', bpm: 132, music, ...more });
const chartOf = (music: string, more = {}) => irealToChartText(readIReal(writeIReal([tune(music, more)])).songs[0]);
const bars = (text: string) => parseChart(text).chart.bars.map((b) => b.spans.map((s) => `${s.symbol ?? 'NC'}:${s.beats}`).join(' '));

describe('reading iReal Pro links', () => {
  it('unscrambles what it scrambles, for any length', () => {
    for (const n of [0, 7, 49, 50, 51, 52, 99, 100, 101, 173, 400]) {
      const s = Array.from({ length: n }, (_, i) => 'ABCDEFG-^7|xyz LZ'[i % 17]).join('');
      expect(unscramble(scramble(s))).toBe(s);
    }
    expect(scramble('x'.repeat(10) + 'ABCDE' + 'y'.repeat(100))).not.toBe('x'.repeat(10) + 'ABCDE' + 'y'.repeat(100));
  });
  it('finds every tune in a playlist link, and its name', () => {
    const link = writeIReal([tune('[T44C^7XyQ|D-7 G7 Z'), tune('[T44F7XyQZ', { title: 'Second One', key: 'Bb-' })], 'My set');
    const r = readIReal(`<a href="${link}">open</a>`);
    expect(r.name).toBe('My set');
    expect(r.songs.map((s) => s.title)).toEqual(['The Shed Tune', 'Second One']);
    expect(r.songs[0].composer).toBe('Jack Reed');
    expect(r.songs[1].key).toBe('Bb-');
    expect(readIReal('nothing here').songs).toEqual([]);
  });
  it('writes the header: title and composer, key, tempo, style, time', () => {
    const { text } = chartOf('[T34A-XyQ|D7XyQZ', { key: 'A-', style: 'Bossa Nova', bpm: 0 });
    expect(text.split('\n').slice(0, 5)).toEqual(['title: The Shed Tune (Jack Reed)', 'key: A minor', 'tempo: 130', 'style: bossa', 'time: 3/4']);
    expect(parseChart(text).warnings).toEqual([]);
  });
  it('gives each chord its share of the bar from where it sits', () => {
    const { text } = chartOf('[T44C^7XyQ|D-7 G7LZC^7 A7 D-7 G7LZE-7XyQ|sA7,D7,G7,C7,lZ');
    expect(bars(text)).toEqual(['Cmaj7:4', 'Dm7:2 G7:2', 'Cmaj7:1 A7:1 Dm7:1 G7:1', 'Em7:4', 'A7:1 D7:1 G7:1 C7:1']);
  });
  it('repeats a bar for the repeat sign, and two bars for the two-bar sign', () => {
    expect(bars(chartOf('[T44F7XyQKcl LZBb7XyQ|F7XyQZ').text)).toEqual(['F7:4', 'F7:4', 'Bb7:4', 'F7:4']);
    expect(bars(chartOf('[T44C6XyQ|A-7XyQ| r|XyQLZD-7XyQZ').text)).toEqual(['C6:4', 'Am7:4', 'C6:4', 'Am7:4', 'Dm7:4']);
  });
  it('plays repeats twice, with first and second endings in order', () => {
    const { text } = chartOf('{*AT44C^7XyQ|D-7XyQ|N1E-7XyQ|A7XyQ}N2G7XyQ|C6XyQ][*BF^7XyQ|G7XyQZ');
    expect(bars(text).map((b) => b.split(':')[0])).toEqual(['Cmaj7', 'Dm7', 'Em7', 'A7', 'Cmaj7', 'Dm7', 'G7', 'C6', 'Fmaj7', 'G7']);
    expect(parseChart(text).chart.bars.map((b) => b.section).filter(Boolean)).toEqual(['A', 'B']);
    // "3x" plays it three times
    expect(bars(chartOf('{T44C7XyQ|F7XyQ<3x>}').text).length).toBe(6);
  });
  it('follows D.C. al Fine and D.S. al Coda', () => {
    const fine = chartOf('[T44C6XyQ|<Fine>G7XyQ|F6XyQ|<D.C. al Fine>D7XyQZ').text;
    expect(bars(fine).map((b) => b.split(':')[0])).toEqual(['C6', 'G7', 'F6', 'D7', 'C6', 'G7']);
    const coda = chartOf('[T44C6XyQ|SA-7XyQ|D-7XyQ|QG7XyQ|<D.S. al Coda>E7XyQ|QF6XyQ|C6XyQZ').text;
    expect(bars(coda).map((b) => b.split(':')[0])).toEqual(['C6', 'Am7', 'Dm7', 'G7', 'E7', 'Am7', 'Dm7', 'F6', 'C6']);
  });
  it('writes chord qualities the way this app does', () => {
    const want: Record<string, string> = { 'C^7': 'Cmaj7', 'C^9': 'Cmaj9', 'C-7': 'Cm7', 'C-': 'Cm', 'Ch7': 'Cm7b5', 'Co7': 'Cdim7', Co: 'Cdim', 'C+': 'Caug', 'C-^7': 'CmMaj7', 'C-6': 'Cm6', C69: 'C69', 'C7b9': 'C7b9', 'C7#9': 'C7#9', 'C7#11': 'C7#11', 'C7alt': 'C7alt', C7sus: 'C7sus4', Csus: 'Csus4', 'C13': 'C13', 'C9': 'C9', 'Bb^7#11': 'Bbmaj7#11', 'F#-7/B': 'F#m7/B', 'E7/G#': 'E7/G#', C: 'C', 'C^': 'C', C6: 'C6', 'C-9': 'Cm9', 'C-11': 'Cm11' };
    for (const [from, to] of Object.entries(want)) expect(irealChord(from)?.symbol, from).toBe(to);
    expect(irealChord('H7')).toBeNull();
  });
  it('every iReal chord type becomes a chord this app knows (a few written more simply)', () => {
    const types = ['', '5', '2', 'add9', '+', 'o', 'h', 'sus', '^', '-', '^7', '-7', '7', '7sus', 'h7', 'o7', '^9', '^13', '6', '69', '^7#11', '^9#11', '^7#5', '-6', '-69', '-^7', '-^9', '-9', '-11', '-7b5', 'h9', '-b6', '-#5', '9', '7b9', '7#9', '7#11', '7b5', '7#5', '9#11', '9b5', '9#5', '7b13', '7#9#5', '7#9b5', '7#9#11', '7b9#11', '7b9b5', '7b9#5', '7b9#9', '7b9b13', '7alt', '13', '13#11', '13b9', '13#9', '7b9sus', '7susadd3', '9sus', '13sus', '7b13sus', '11'];
    const simplified: string[] = [];
    for (const t of types) {
      const c = irealChord(`D${t}`);
      expect(c, t).not.toBeNull();
      expect(parseChart(`| ${c!.symbol} |`).warnings, `${t} → ${c!.symbol}`).toEqual([]);
      if (c!.simplified) simplified.push(`${t}→${c!.symbol.slice(1)}`);
    }
    expect(simplified.length, simplified.join(' ')).toBeLessThanOrEqual(12);
  });
  it('leaves out alternate chords, keeps no-chord bars and the bass of a slash chord with no root', () => {
    expect(bars(chartOf('[T44C^7(E-7)XyQ|nXyQ|D-7 W/GLZC6XyQZ').text)).toEqual(['Cmaj7:4', 'NC:4', 'Dm7:2 Dm7/G:2', 'C6:4']);
  });
  it('reads the older irealbook links too', () => {
    const r = readIReal('irealbook://Old%20One=Reed%20Jack=Medium%20Swing=C=n=%5BT44C%5E7%20%20%20%7CD-7%20G7%20Z');
    expect(r.songs.length).toBe(1);
    expect(bars(irealToChartText(r.songs[0]).text)).toEqual(['Cmaj7:4', 'Dm7:2 G7:2']);
  });
});
