/**
 * How human the band plays, 0 (a machine: dead on the beat, every note the same)
 * to 1 (loose players). Pure: band.ts adds `dt` seconds to a note and multiplies
 * its loudness by `v`. Each player leans their own way, as people do: the bass a
 * hair ahead, the piano laid back, the drums in the middle holding it together.
 */
export type Player = 'cymbal' | 'drum' | 'bass' | 'keys' | 'lead';

/** Seconds, at fully human: where a player tends to sit, and how much they wander. */
const LEAN: Record<Player, { sit: number; wander: number; touch: number }> = {
  cymbal: { sit: 0, wander: 0.006, touch: 0.14 },
  drum: { sit: 0.005, wander: 0.009, touch: 0.22 },
  bass: { sit: -0.006, wander: 0.011, touch: 0.16 },
  keys: { sit: 0.014, wander: 0.016, touch: 0.24 },
  lead: { sit: 0.012, wander: 0.012, touch: 0.12 },
};

/** Roughly bell-shaped, -1 to 1: mostly small slips, the odd bigger one. */
const slip = (rng: () => number) => (rng() + rng() + rng()) / 1.5 - 1;

export function humanize(player: Player, amount: number, step: number, rng: () => number = Math.random): { dt: number; v: number } {
  const h = Math.max(0, Math.min(1, amount));
  if (h === 0) return { dt: 0, v: 1 };
  const p = LEAN[player];
  // the whole band breathes together, pushing and settling over a few bars
  const breath = Math.sin(step / 11) * 0.004;
  const dt = h * (p.sit + breath + slip(rng) * p.wander);
  // beats 2 and 4 lean in, the offbeats sit back
  const accent = step % 2 === 1 ? -0.08 : (step / 2) % 2 === 1 ? 0.08 : 0;
  return { dt, v: Math.max(0.4, 1 + h * (accent + slip(rng) * p.touch)) };
}

/** Seconds between the notes of a chord as a hand lands on it: together for a machine, rolled a little by a person. */
export const roll = (amount: number) => Math.max(0, Math.min(1, amount)) * 0.013;
