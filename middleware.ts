/**
 * The door on the web address: friends type a password once on each device, and until then nothing
 * of the app is sent. Runs on Vercel in front of every file (not in the one-file build, nor with
 * `npm run dev`). Only a scrambled form of the password is here; to change it, run
 * `python3 scripts/new_password.py`, which prints a new one and rewrites the two lines below.
 */
const SALT = '02ef5c24417d637eb6158ebf5d877cec';
const SCRAMBLED = '4587c4a011acf85cb145a22f33226577b66106a103e28be052a281fb50238440';

const COOKIE = 'woodshed-door';
const DAYS = 180;
/** What a browser fetches without its cookies: icons and the install card. They show nothing of the app. */
const OPEN = new Set(['/favicon.svg', '/favicon-32.png', '/apple-touch-icon.png', '/icon.svg', '/icon-192.png', '/icon-512.png', '/manifest.webmanifest']);

const hex = (b: ArrayBuffer) => [...new Uint8Array(b)].map((x) => x.toString(16).padStart(2, '0')).join('');
const bytes = (s: string) => new TextEncoder().encode(s);
/** Capitals, spaces and dashes don't matter: phones add them. */
const plain = (s: string) => s.toLowerCase().replace(/[^a-z0-9]/g, '');

async function scramble(password: string): Promise<string> {
  const key = await crypto.subtle.importKey('raw', bytes(plain(password)), 'PBKDF2', false, ['deriveBits']);
  return hex(await crypto.subtle.deriveBits({ name: 'PBKDF2', hash: 'SHA-256', salt: bytes(SALT), iterations: 100000 }, key, 256));
}
/** The pass a device keeps. A new password makes every old one worthless. */
const pass = async () => hex(await crypto.subtle.digest('SHA-256', bytes(`pass:${SALT}:${SCRAMBLED}`)));

const same = (a: string, b: string) => {
  let d = a.length ^ b.length;
  for (let i = 0; i < b.length; i++) d |= (a.charCodeAt(i) || 0) ^ b.charCodeAt(i);
  return d === 0;
};

export const config = { matcher: '/:path*' };

export default async function middleware(req: Request): Promise<Response | undefined> {
  const url = new URL(req.url);
  if (OPEN.has(url.pathname)) return undefined;
  const has = (req.headers.get('cookie') ?? '').split(/;\s*/).find((c) => c.startsWith(`${COOKIE}=`))?.slice(COOKIE.length + 1) ?? '';
  const good = await pass();
  if (same(has, good)) return undefined;
  if (req.method === 'POST') {
    const form = await req.formData().catch(() => null);
    const said = String(form?.get('password') ?? '').slice(0, 200);
    if (same(await scramble(said), SCRAMBLED))
      return new Response(null, {
        status: 303,
        headers: { location: '/', 'cache-control': 'no-store', 'set-cookie': `${COOKIE}=${good}; Path=/; Max-Age=${DAYS * 86400}; HttpOnly; Secure; SameSite=Lax` },
      });
    return door(true);
  }
  return door(false);
}

const door = (wrong: boolean) =>
  new Response(
    `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><meta name="robots" content="noindex"><title>Woodshed</title><link rel="icon" href="/favicon.svg"><link rel="apple-touch-icon" href="/apple-touch-icon.png">
<style>
*{box-sizing:border-box}body{margin:0;min-height:100vh;min-height:100dvh;display:grid;place-items:center;padding:20px;background:#14161b;color:#14162a;font:17px/1.45 system-ui,sans-serif}
form{width:min(400px,100%);background:#f4ead2;padding:34px 28px 28px;border-radius:6px;display:grid;gap:14px}
img{width:60px;border-radius:12px}h1{margin:0;font:800 32px/1.1 Rockwell,"Roboto Slab",Georgia,serif}p{margin:0}
label{font-weight:700}input{width:100%;min-height:50px;padding:10px 14px;font:inherit;border:2px solid #14162a;border-radius:8px;background:#fffaf0;color:inherit}
button{min-height:52px;border:0;border-radius:26px;background:#14162a;color:#fdf8ea;font:inherit;font-weight:700;cursor:pointer}
:focus-visible{outline:3px solid #a93425;outline-offset:2px}.no{color:#a02c1e;font-weight:700}
</style></head><body><form method="post" action="/"><img src="/icon-192.png" alt=""><h1>Woodshed</h1><p>Still being tested by friends.</p>
<label for="p">Password</label><input id="p" name="password" type="password" autocomplete="current-password" autocapitalize="none" required autofocus>${wrong ? '<p class="no" role="alert">That’s not it. Try again.</p>' : ''}<button>Come in</button></form></body></html>`,
    { status: wrong ? 403 : 401, headers: { 'content-type': 'text/html; charset=utf-8', 'cache-control': 'no-store', 'x-robots-tag': 'noindex' } },
  );
