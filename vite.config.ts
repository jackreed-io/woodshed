import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import { viteSingleFile } from 'vite-plugin-singlefile';
// @ts-expect-error node's own module; this file runs in node, the app has no node types
import { readdirSync, readFileSync } from 'node:fs';

/** `virtual:samples`: the recorded instruments as base64 for the one-file build (which has no files beside it), empty otherwise. */
const samples = (inline: boolean) => ({
  name: 'woodshed-samples',
  resolveId: (id: string) => (id === 'virtual:samples' ? '\0samples' : undefined),
  load(id: string) {
    if (id !== '\0samples') return undefined;
    const out: Record<string, string> = {};
    if (inline) for (const set of readdirSync('public/samples')) for (const f of readdirSync(`public/samples/${set}`)) out[`${set}/${f}`] = readFileSync(`public/samples/${set}/${f}`).toString('base64');
    return `export default ${JSON.stringify(out)}`;
  },
});

/** `virtual:chordnet`: the chord model, inside the one-file build only. */
const chordnet = (inline: boolean) => ({
  name: 'woodshed-chordnet',
  resolveId: (id: string) => (id === 'virtual:chordnet' ? '\0chordnet' : undefined),
  load: (id: string) => (id === '\0chordnet' ? `export default ${JSON.stringify(inline ? readFileSync('public/models/chords.bin').toString('base64') : '')}` : undefined),
});

// `vite build --mode single` inlines everything into one HTML file
// (handy for sharing a build as a single page).
export default defineConfig(({ mode }) => ({
  base: './',
  plugins: [react(), samples(mode === 'single'), chordnet(mode === 'single'), ...(mode === 'single' ? [viteSingleFile()] : [])],
  build: {
    outDir: mode === 'single' ? 'dist-single' : 'dist',
    chunkSizeWarningLimit: 2500,
  },
  test: {
    environment: 'node',
    include: ['tests/**/*.test.ts'],
  },
}));
