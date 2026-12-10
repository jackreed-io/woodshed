import { ReactNode, useState } from 'react';

export type GameId = 'rush' | 'ear' | 'voicing';

interface Game {
  id: GameId | 'night' | 'warmup';
  title: string;
  /** One line: what it is. */
  what: string;
  /** What it trains. */
  trains: string;
  /** How to play, in three short steps. */
  how: string[];
  icon: string;
}

interface Props {
  /** The night view's name for this instrument, e.g. "Night clarinet". */
  nightName: string;
  onNight: () => void;
  /** Clarinet: open the night view and start the quick warm-up. */
  onWarmup?: () => void;
  /** Draws a game once it is chosen. */
  render: (id: GameId) => ReactNode;
}

/**
 * The Games tab: a card for each game saying what it is, what it trains and
 * how to play, and only the game you pick is open. Back goes to the cards.
 */
export function GamesTab({ nightName, onNight, onWarmup, render }: Props) {
  const [open, setOpen] = useState<GameId | null>(null);
  const games: Game[] = [
    ...(onWarmup
      ? [
          {
            id: 'warmup' as const,
            icon: '🌅',
            title: 'Quick warm-up',
            what: 'Four short warm-ups with the band, one after another. About three minutes.',
            trains: 'Tone, air, tonguing and finger agility before you play',
            how: ['Tap to start: it opens the night view', 'Play each warm-up as it comes', 'It moves on by itself'],
          },
        ]
      : []),
    {
      id: 'night',
      icon: '☾',
      title: nightName,
      what: 'The full-screen jam road: notes come at you over the band.',
      trains: 'Playing along: reading, fingerings, notes that fit each chord',
      how: ['Pick a song or a sight-reading piece from the Menu', 'Press play', 'Play what reaches the line'],
    },
    {
      id: 'rush',
      icon: '⚡',
      title: 'Reharm Rush',
      what: 'Make a chord progression jazzier while the band plays it.',
      trains: 'Knowing your chord substitutions, and hearing what they do',
      how: ['Press Start: the band loops a short progression', 'Before each chord arrives, tap a swap card (or press 1–3)', 'Different swaps in a row build a combo'],
    },
    {
      id: 'ear',
      icon: '👂',
      title: 'Name That Swap',
      what: 'The band changes one chord. Can you hear which swap it was?',
      trains: 'Ear training: hearing substitutions in context',
      how: ['Press Start: listen to the progression', 'One chord (the ? tile) has been swapped', 'Pick the swap you heard before it comes round twice'],
    },
    {
      id: 'voicing',
      icon: '🎹',
      title: 'Voicing Builder',
      what: 'A chord name appears. Build it on the keyboard or neck.',
      trains: 'Jazz chord shapes for piano or guitar, until they are automatic',
      how: ['Pick a voicing style (e.g. rootless, shells)', 'Tap the notes of the chord shown', 'Press Check; Show me if you are stuck'],
    },
  ];

  if (open) {
    const g = games.find((x) => x.id === open)!;
    return (
      <div className="game-open">
        <div className="game-open-head">
          <button className="btn" onClick={() => setOpen(null)}>
            ← All games
          </button>
          <span className="game-open-title">
            {g.icon} {g.title}
          </span>
          <span className="muted small game-open-how">{g.how.join(' → ')}</span>
        </div>
        {render(open)}
      </div>
    );
  }

  return (
    <>
      <p className="tab-intro">Practice that feels like play. Pick one.</p>
      <div className="game-cards">
        {games.map((g) => (
          <button key={g.id} className={`game-card gc-${g.id}`} onClick={() => (g.id === 'night' ? onNight() : g.id === 'warmup' ? onWarmup?.() : setOpen(g.id))}>
            <span className="gc-icon" aria-hidden="true">
              {g.icon}
            </span>
            <b className="gc-title">{g.title}</b>
            <span className="gc-what">{g.what}</span>
            <span className="gc-trains">
              <small>Trains</small> {g.trains}
            </span>
            <ol className="gc-how">
              {g.how.map((h) => (
                <li key={h}>{h}</li>
              ))}
            </ol>
            <span className="gc-play">{g.id === 'night' ? 'Open ▸' : g.id === 'warmup' ? 'Start ▸' : 'Play ▸'}</span>
          </button>
        ))}
      </div>
    </>
  );
}
