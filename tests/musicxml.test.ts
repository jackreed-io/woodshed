import { DOMParser } from '@xmldom/xmldom';
import { describe, expect, it } from 'vitest';
import { parseChart } from '../src/theory/chart';
import { musicXmlToChartText, XmlParser } from '../src/theory/musicxml';

const parse: XmlParser = (xml) => new DOMParser().parseFromString(xml, 'text/xml') as unknown as ReturnType<XmlParser>;

const note = (step: string, octave: number, dur: number, extra = '') =>
  `<note>${extra.includes('<chord/>') ? '<chord/>' : ''}<pitch><step>${step[0]}</step>${step[1] ? `<alter>${step[1] === '#' ? 1 : -1}</alter>` : ''}<octave>${octave}</octave></pitch><duration>${dur}</duration><voice>1</voice>${extra.replace('<chord/>', '')}</note>`;
const rest = (dur: number) => `<note><rest/><duration>${dur}</duration><voice>1</voice></note>`;
const harmony = (step: string, kind: string, extra = '') =>
  `<harmony><root><root-step>${step[0]}</root-step>${step[1] ? `<root-alter>${step[1] === '#' ? 1 : -1}</root-alter>` : ''}</root><kind>${kind}</kind>${extra}</harmony>`;

// A made-up four-bar lead sheet in F with a one-beat pickup, written for B♭ instrument (sounds a major 2nd lower).
const score = (transposed: boolean) => `<?xml version="1.0"?>
<score-partwise><work><work-title>Test Tune</work-title></work>
<part id="P1">
<measure number="0" implicit="yes">
  <attributes><divisions>2</divisions><key><fifths>${transposed ? 1 : -1}</fifths><mode>major</mode></key><time><beats>4</beats><beat-type>4</beat-type></time>
  ${transposed ? '<transpose><diatonic>-1</diatonic><chromatic>-2</chromatic></transpose>' : ''}</attributes>
  <direction><direction-type><words>Swing</words></direction-type><sound tempo="132"/></direction>
  ${transposed ? note('D', 4, 1) + note('E', 4, 1) : note('C', 4, 1) + note('D', 4, 1)}
</measure>
<measure number="1">
  ${harmony('F', 'major-seventh')}
  ${transposed ? note('G', 4, 4) + note('G', 4, 4, '<tie type="start"/>') : note('F', 4, 4) + note('F', 4, 4, '<tie type="start"/>')}
</measure>
<measure number="2">
  ${harmony('G', 'minor-seventh')}
  ${transposed ? note('G', 4, 2, '<tie type="stop"/>') : note('F', 4, 2, '<tie type="stop"/>')}${rest(2)}
  ${harmony('C', 'dominant', '<degree><degree-value>9</degree-value><degree-alter>-1</degree-alter><degree-type>add</degree-type></degree>')}
  ${note('E', 4, 2)}${note('B', 4, 2, '<chord/>')}${rest(2)}
</measure>
<measure number="3">
  ${harmony('F', 'major-sixth')}
  <note><pitch><step>A</step><octave>3</octave></pitch><duration>1</duration><voice>1</voice></note>
  <note><pitch><step>B</step><alter>-1</alter><octave>3</octave></pitch><duration>1</duration><voice>1</voice></note>
  ${rest(6)}
  <backup><duration>8</duration></backup>
  <note><pitch><step>F</step><octave>2</octave></pitch><duration>8</duration><voice>2</voice></note>
</measure>
</part></score-partwise>`;

describe('MusicXML import', () => {
  it('turns a lead sheet into chart text with chords and melody', () => {
    const { text, warnings } = musicXmlToChartText(score(false), parse);
    expect(warnings).toEqual([]);
    expect(text).toBe(
      [
        'title: Test Tune',
        'key: F',
        'tempo: 132',
        'style: swing',
        '| N.C. | Fmaj7 | Gm7 C7b9 | F6 |',
        '> r r r [C4 D4] | F4 . F4 . | . r E4 r | [A3 Bb3] r r r |',
      ].join('\n'),
    );
    const { chart, warnings: w2 } = parseChart(text);
    expect(w2).toEqual([]);
    expect(chart.bars).toHaveLength(4);
    // tied F lasts 2 + 1 beats; the pickup sits on beat 4 of the first bar
    expect(chart.melody.find((n) => n.start === 6)).toMatchObject({ beats: 3, midi: 65 });
    expect(chart.melody[0]).toMatchObject({ start: 3, beats: 0.5, midi: 60 });
  });

  it('converts a transposed part back to concert pitch', () => {
    const concert = musicXmlToChartText(score(false), parse).text.split('\n').pop()!;
    const fromBb = musicXmlToChartText(score(true), parse).text.split('\n').pop()!;
    // E4 in bar 3 was written as E in both fixtures, so compare the bars that were transposed
    expect(fromBb.split('|').slice(0, 2)).toEqual(concert.split('|').slice(0, 2));
  });

  it('rejects non-scores gently', () => {
    expect(musicXmlToChartText('<html></html>', parse).warnings[0]).toMatch(/MusicXML/);
  });
});
