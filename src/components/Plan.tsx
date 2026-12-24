import { COURSE_DAYS, Plan, planMinutes, PlanStep } from '../theory/course';
import { gainOf, Item } from '../theory/progress';
import { More, Pic, PicName, Tiles } from './Pics';

const KIND: Record<PlanStep['kind'], { label: string; pic: PicName }> = {
  warm: { label: 'Warm up', pic: 'warmup' },
  learn: { label: 'Learn', pic: 'sight' },
  alone: { label: 'On your own', pic: 'solo' },
  back: { label: 'Come back to', pic: 'tr-same' },
  tune: { label: 'Play', pic: 'tune' },
  jam: { label: 'Jam on', pic: 'jam' },
};

interface PlanProps {
  plan: Plan;
  done: string[];
  /** Course days finished. */
  courseDays: number;
  path: 'course' | 'daily';
  level: number;
  titleOf: (s: PlanStep) => string;
  onStart: (i: number) => void;
  onMore: () => void;
  onPath: (p: 'course' | 'daily') => void;
  onLevel: (n: number) => void;
}

/** Today: three pictures on a path, and one button. */
export function PlanPanel({ plan, done, courseDays, path, level, titleOf, onStart, onMore, onPath, onLevel }: PlanProps) {
  const at = plan.steps.findIndex((s) => !done.includes(s.id));
  const finished = at < 0;
  return (
    <section className={`panel plan${finished ? ' finished' : ''}${plan.courseDay ? ' course' : ''}`} aria-label="Today's plan">
      <div className="plan-head">
        <h2>{plan.courseDay ? `Day ${plan.courseDay} · ${plan.title}` : 'Today'}</h2>
        {planMinutes(plan) > 0 && <span className="plan-min">About {planMinutes(plan)} minutes</span>}
        {plan.courseDay && (
          <span className="plan-days" role="img" aria-label={`${courseDays} of ${COURSE_DAYS} days done`}>
            {Array.from({ length: COURSE_DAYS }, (_, i) => (
              <i key={i} className={i < courseDays ? 'full' : i === plan.courseDay! - 1 ? 'half' : ''} />
            ))}
          </span>
        )}
      </div>
      <div className="plan-steps">
        {plan.steps.map((s, i) => (
          <button key={s.id} className={`plan-step k-${s.kind}${done.includes(s.id) ? ' ticked' : ''}${i === at ? ' next' : ''}`} onClick={() => onStart(i)}>
            <Pic name={KIND[s.kind].pic} />
            <small>{KIND[s.kind].label}</small>
            <b>{titleOf(s)}</b>
          </button>
        ))}
      </div>
      <button className="btn btn-primary plan-go" onClick={() => (finished ? onMore() : onStart(at))}>
        {finished ? 'Done for today · keep going?' : at === 0 ? '▶ Start' : '▶ Carry on'}
      </button>
      <More label={plan.courseDay === 1 ? 'Play already? Change the plan' : 'Change the plan'}>
        <Tiles
          label="Kind of plan"
          cols={2}
          items={[
            { id: 'course', label: 'Ten-day course', pic: 'session', on: path === 'course', disabled: courseDays >= COURSE_DAYS, onClick: () => onPath('course'), title: 'From three notes to reading plain music, a few minutes a day' },
            { id: 'daily', label: 'Everyday plan', pic: 'practice', on: path === 'daily', onClick: () => onPath('daily'), title: 'A scale, something to come back to, a tune and a jam' },
          ]}
        />
        <span className="nv-label">{path === 'daily' ? 'How hard' : 'Play already? How hard'}</span>
        <div className="plan-levels" role="group" aria-label="How hard">
          {[1, 2, 3, 4, 5].map((n) => (
            <button key={n} className={path === 'daily' && n === level ? 'on' : ''} aria-pressed={path === 'daily' && n === level} aria-label={`Level ${n} of 5`} title={`Everyday plan, level ${n} of 5`} onClick={() => onLevel(n)}>
              <i style={{ height: `${n * 20}%` }} />
            </button>
          ))}
        </div>
      </More>
    </section>
  );
}

/** Tempos over time: every take a dot (hollow when it was rough), climbing to the right. */
export function Climb({ item, big }: { item: Item; big?: boolean }) {
  const takes = item.takes.slice(big ? -20 : -12);
  const W = big ? 260 : 96;
  const H = big ? 84 : 32;
  const p = big ? 10 : 5;
  const lo = Math.min(...takes.map((t) => t.tempo));
  const hi = Math.max(...takes.map((t) => t.tempo), lo + 8);
  const x = (i: number) => (takes.length === 1 ? W / 2 : p + (i / (takes.length - 1)) * (W - 2 * p));
  const y = (t: number) => H - p - ((t - lo) / (hi - lo)) * (H - 2 * p);
  return (
    <svg className={`climb${big ? ' big' : ''}`} viewBox={`0 0 ${W} ${H}`} width={W} height={H} role="img" aria-label={`Tempo from ${takes[0].tempo} to ${takes.at(-1)!.tempo}`}>
      <polyline points={takes.map((t, i) => `${x(i)},${y(t.tempo)}`).join(' ')} />
      {takes.map((t, i) => (
        <circle key={i} cx={x(i)} cy={y(t.tempo)} r={big ? 5 : 3} className={`c${t.feel}`} />
      ))}
    </svg>
  );
}

/** Everything played more than once: where it started, and how fast it goes now. Tap to play it. */
export function GettingBetter({ items, onPlay }: { items: Item[]; onPlay: (item: Item) => void }) {
  const rows = items
    .map((item) => ({ item, gain: gainOf(item) }))
    .filter((r): r is { item: Item; gain: NonNullable<typeof r.gain> } => !!r.gain)
    .sort((a, b) => b.item.takes.at(-1)!.day.localeCompare(a.item.takes.at(-1)!.day) || b.gain.to - b.gain.from - (a.gain.to - a.gain.from));
  if (!rows.length) return null;
  const row = ({ item, gain }: (typeof rows)[number]) => (
    <button key={item.id} className="gb-row" onClick={() => onPlay(item)} title={`Play it at ${item.next} bpm`}>
      <b>{item.title}</b>
      <Climb item={item} />
      <span>
        {gain.to > gain.from ? (
          <>
            {gain.from} → <em>{gain.to}</em>
          </>
        ) : (
          <em>{gain.to}</em>
        )}
        <small>{gain.done && item.ref.kind === 'song' ? 'full speed ✓' : 'bpm'}</small>
      </span>
    </button>
  );
  return (
    <section className="panel getting-better">
      <h2>Getting better</h2>
      {rows.slice(0, 4).map(row)}
      {rows.length > 4 && <More label={`${rows.length - 4} more`}>{rows.slice(4).map(row)}</More>}
    </section>
  );
}
