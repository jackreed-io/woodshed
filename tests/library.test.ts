import { describe, expect, it } from 'vitest';
import { addSongs, cleanLibrary, EMPTY_LIBRARY, makeBackup, readBackup, readShare, RECENT_MAX, removeSong, searchSongs, shareCode, songIdOf, toggleFav, touchRecent } from '../src/theory/library';
import { PRESETS } from '../src/data/presets';

const A = { title: 'First', text: 'title: First\n| C | F | G7 | C |', from: 'typed' as const };
const B = { title: 'Second', text: 'title: Second\n| Dm7 | G7 | Cmaj7 | % |', from: 'ireal' as const };

describe('my songs', () => {
  it('adds charts once, whatever the spacing', () => {
    const one = addSongs(EMPTY_LIBRARY, [A, B], 5);
    expect(one.added).toBe(2);
    expect(one.lib.songs.map((s) => s.title)).toEqual(['First', 'Second']);
    expect(one.ids.every((id) => id.startsWith('my-'))).toBe(true);
    const two = addSongs(one.lib, [{ ...A, text: A.text.replace(/\n/g, '\r\n  ') }], 9);
    expect(two.added).toBe(0);
    expect(two.ids).toEqual([one.ids[0]]);
    expect(two.lib.songs.length).toBe(2);
    expect(songIdOf(A.text)).toBe(one.ids[0]);
  });
  it('stars, recents and removal', () => {
    let { lib, ids } = addSongs(EMPTY_LIBRARY, [A, B], 1);
    lib = toggleFav(lib, ids[0]);
    lib = toggleFav(lib, 'blues-f');
    expect(lib.favs).toEqual(['blues-f', ids[0]]);
    lib = toggleFav(lib, 'blues-f');
    expect(lib.favs).toEqual([ids[0]]);
    for (let i = 0; i < 20; i++) lib = touchRecent(lib, `s${i}`);
    lib = touchRecent(lib, 's15');
    expect(lib.recent.length).toBe(RECENT_MAX);
    expect(lib.recent.slice(0, 3)).toEqual(['s15', 's19', 's18']);
    lib = touchRecent(lib, ids[0]);
    lib = removeSong(lib, ids[0]);
    expect(lib.songs.length).toBe(1);
    expect(lib.favs).toEqual([]);
    expect(lib.recent.includes(ids[0])).toBe(false);
  });
  it('search finds titles by word starts, without accents, best match first', () => {
    const list = ['Blue Room Study', 'Désafinado Changes', 'Rhythm in Blue', 'Minor Blues', 'A Bluesette Idea'].map((title) => ({ title }));
    expect(searchSongs(list, 'desaf').map((x) => x.title)).toEqual(['Désafinado Changes']);
    expect(searchSongs(list, 'blue').map((x) => x.title)).toEqual(['Blue Room Study', 'Rhythm in Blue', 'Minor Blues', 'A Bluesette Idea']);
    expect(searchSongs(list, 'blue rhy').map((x) => x.title)).toEqual(['Rhythm in Blue']);
    expect(searchSongs(list, '  ').length).toBe(5);
    expect(searchSongs(list, 'zzz')).toEqual([]);
  });
  it('cleans what was saved', () => {
    const c = cleanLibrary({ songs: [{ id: 'my-1', title: 'T', text: 'x' }, { id: 'bad', title: 'T', text: 'x' }, null], favs: ['a', 'a', 3], recent: 'no' });
    expect(c.songs).toEqual([{ id: 'my-1', title: 'T', text: 'x', added: 0, from: 'typed' }]);
    expect(c.favs).toEqual(['a']);
    expect(c.recent).toEqual([]);
    expect(cleanLibrary(null)).toEqual(EMPTY_LIBRARY);
  });
});

describe('share codes', () => {
  it('carry the chart and how it is set up', () => {
    const s = { text: PRESETS[0].text, keyShift: -3, tempo: 96, loop: [4, 7] as [number, number] };
    const code = shareCode(s);
    expect(code).toMatch(/^WS1\.[A-Za-z0-9\-_]+$/);
    expect(readShare(code)).toEqual(s);
    expect(readShare(`try this: https://example.test/#s=${code} see you Thursday`)).toEqual(s);
    expect(readShare(shareCode({ text: 'title: é ♭\n| C |', keyShift: 0, tempo: null, loop: null }))).toEqual({ text: 'title: é ♭\n| C |', keyShift: 0, tempo: null, loop: null });
  });
  it('are short enough to send: every built-in chart fits in a message', () => {
    for (const p of PRESETS) expect(shareCode({ text: p.text, keyShift: 0, tempo: null, loop: null }).length, p.id).toBeLessThan(1800);
  });
  it('refuse what is not a code, or a damaged one', () => {
    expect(readShare('hello')).toBeNull();
    expect(readShare('WS1.AAAA')).toBeNull();
    const code = shareCode({ text: A.text, keyShift: 0, tempo: null, loop: null });
    expect(readShare(code.slice(0, code.length - 6))).toBeNull();
    expect(readShare(shareCode({ text: A.text, keyShift: 40, tempo: 9000, loop: null }))).toEqual({ text: A.text, keyShift: 0, tempo: null, loop: null });
  });
});

describe('backup', () => {
  it('keeps this app\'s entries and gives them back', () => {
    const text = makeBackup({ 'woodshed.practice.v1': '{"goal":10}', 'woodshed.library.v1': '{}', 'other.app': 'no' }, Date.UTC(2026, 11, 22));
    const back = readBackup(text);
    expect('data' in back && back.data).toEqual({ 'woodshed.practice.v1': '{"goal":10}', 'woodshed.library.v1': '{}' });
    expect('made' in back && back.made).toBe('2026-12-22T00:00:00.000Z');
  });
  it('says why a file can\'t be used', () => {
    expect(readBackup('not json')).toHaveProperty('error');
    expect(readBackup('{"app":"other","data":{}}')).toHaveProperty('error');
    expect(readBackup('{"app":"woodshed","data":{"x":"y"}}')).toHaveProperty('error');
    expect(readBackup('{"app":"woodshed","backup":2,"data":{"woodshed.a":"y"}}')).toHaveProperty('error');
  });
});
