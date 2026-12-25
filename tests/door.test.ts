import { describe, expect, it } from 'vitest';
import middleware from '../middleware';

const at = (path: string, init?: RequestInit) => middleware(new Request(`https://example.test${path}`, init));

describe('the password on the web address', () => {
  it('sends nothing of the app without a pass', async () => {
    for (const p of ['/', '/index.html', '/assets/index-abc.js', '/models/chords.bin', '/samples/fiddle/G4.mp3', '/share.jpg', '/sw.js', '//', '/%2e/']) {
      const r = await at(p);
      expect(r?.status, p).toBe(401);
      expect(r?.headers.get('cache-control')).toBe('no-store');
    }
  });
  it('lets the icons through, and nothing named like them', async () => {
    expect(await at('/favicon.svg')).toBeUndefined();
    expect((await at('/favicon.svg/x'))?.status).toBe(401);
    expect((await at('/assets/x.js?/favicon.svg'))?.status).toBe(401);
  });
  it('turns away a wrong password and a made-up pass', async () => {
    const r = await at('/', { method: 'POST', body: new URLSearchParams({ password: 'let me in' }) });
    expect(r?.status).toBe(403);
    expect(r?.headers.get('set-cookie')).toBeNull();
    for (const c of ['woodshed-door=', 'woodshed-door=1', 'x=woodshed-door']) expect((await at('/', { headers: { cookie: c } }))?.status).toBe(401);
    expect((await at('/', { method: 'POST', body: 'junk' }))?.status).toBe(403);
  });
});
