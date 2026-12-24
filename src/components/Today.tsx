import { useEffect, useState, useSyncExternalStore } from 'react';
import { dayKey, GOALS, lastWeek, secsOn, streak, timeWords, totals } from '../theory/practiceLog';
import { onGoalReached, practiceLog, setGoal, subscribePractice } from '../state/practiceStore';
import { backupText, restoreBackup } from '../state/libraryStore';
import { readBackup } from '../theory/library';

const useLog = () => useSyncExternalStore(subscribePractice, practiceLog, practiceLog);
const today = () => dayKey(new Date());

/** The ring that fills as today's minutes approach the goal. */
function Ring({ part, size = 30, done }: { part: number; size?: number; done: boolean }) {
  const r = size / 2 - 3;
  const c = 2 * Math.PI * r;
  return (
    <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`} className={`today-ring${done ? ' done' : ''}`} aria-hidden="true">
      <circle cx={size / 2} cy={size / 2} r={r} className="tr-track" />
      <circle cx={size / 2} cy={size / 2} r={r} className="tr-fill" strokeDasharray={`${c * Math.min(1, part)} ${c}`} transform={`rotate(-90 ${size / 2} ${size / 2})`} />
      {done && (
        <path d={`M${size * 0.3} ${size * 0.52} l${size * 0.14} ${size * 0.14} l${size * 0.26} -${size * 0.28}`} className="tr-tick" />
      )}
    </svg>
  );
}

function Week({ big }: { big?: boolean }) {
  const log = useLog();
  const w = lastWeek(log, today());
  const top = Math.max(log.goal, ...w.map((d) => d.mins));
  return (
    <span className={`today-week${big ? ' big' : ''}`} aria-label="The last seven days">
      {w.map((d, i) => (
        <span key={d.day} className={`tw-day${d.met ? ' met' : d.mins ? ' some' : ''}${i === 6 ? ' tw-today' : ''}`} title={`${d.mins} min`}>
          {big ? (
            <>
              <i style={{ height: `${Math.max(d.mins ? 8 : 3, (d.mins / top) * 100)}%` }} />
              <small>{d.mins || ''}</small>
              <b>{d.letter}</b>
            </>
          ) : (
            <b>{d.letter}</b>
          )}
        </span>
      ))}
    </span>
  );
}

/** One line on Home: today's minutes against the goal, the week and the streak. Tap it for the record. */
export function TodayStrip() {
  const log = useLog();
  const [open, setOpen] = useState(false);
  const t = today();
  const secs = secsOn(log, t);
  const goal = log.goal * 60;
  const s = streak(log, t);
  const done = secs >= goal;
  const fresh = !Object.keys(log.days).length;
  return (
    <>
      <div className={`today${done ? ' done' : ''}${fresh ? ' fresh' : ''}`}>
        <button className="today-main" onClick={() => setOpen(true)} title="Your practice record">
          <Ring part={secs / goal} done={done} />
          <span className="today-words">
            <b>
              {fresh ? (
                <>
                  <span className="tail">Today's goal: </span>
                  {log.goal} minutes<span className="tail"> of playing</span>
                </>
              ) : done ? (
                <>
                  Done<span className="tail"> for today</span> · {timeWords(secs)}
                </>
              ) : (
                <>
                  {Math.floor(secs / 60)} of {log.goal} min<span className="tail"> today</span>
                </>
              )}
            </b>
            <small>
              {s.days > 1 ? (
                <>
                  {s.days}-day streak{!done && <span className="tail"> · play today to keep it</span>}
                </>
              ) : s.days === 1 ? (
                done ? (
                  'Day 1 of a streak'
                ) : (
                  <>
                    1 day so far<span className="tail"> · play today to make it 2</span>
                  </>
                )
              ) : fresh ? (
                <span className="lead-in">Today's goal</span>
              ) : (
                'Start a streak today'
              )}
            </small>
          </span>
          <Week />
        </button>
      </div>
      {open && <PracticePanel onClose={() => setOpen(false)} />}
    </>
  );
}

/**
 * Save everything kept on this device, and put it back. In a browser tab it is
 * a file. Inside an embedded viewer (the Claude link), where a page can't save
 * files, it is text to copy and paste instead.
 */
function BackupRow() {
  const [msg, setMsg] = useState<{ text: string; bad?: boolean } | null>(null);
  const [ready, setReady] = useState<{ data: Record<string, string>; made?: string } | null>(null);
  const [box, setBox] = useState<'copy' | 'paste' | null>(null);
  const [text, setText] = useState('');
  const embedded = import.meta.env.MODE === 'single' && location.protocol !== 'file:';
  const save = () => {
    try {
      const url = URL.createObjectURL(new Blob([backupText()], { type: 'application/json' }));
      const a = document.createElement('a');
      a.href = url;
      a.download = `woodshed-backup-${dayKey(new Date())}.json`;
      document.body.appendChild(a);
      a.click();
      a.remove();
      setTimeout(() => URL.revokeObjectURL(url), 4000);
      setMsg({ text: 'Saved to your downloads. Keep it somewhere safe: it has your songs, stars, practice record and settings (not your recordings).' });
    } catch {
      setMsg({ text: "This browser wouldn't save the file.", bad: true });
    }
  };
  // the Claude viewer can hand over a file itself, when it is allowed to
  const [viewer, setViewer] = useState<{ save: (f: { filename: string; data: Blob }) => Promise<unknown> } | null>(null);
  useEffect(() => {
    let live = true;
    const c = (window as unknown as { claude?: { use?: (n: string) => Promise<unknown> } }).claude;
    if (embedded) void c?.use?.('downloads').then((d) => live && d && setViewer(d as never), () => undefined);
    return () => {
      live = false;
    };
  }, [embedded]);
  const saveInViewer = async () => {
    try {
      await viewer!.save({ filename: `woodshed-backup-${dayKey(new Date())}.json`, data: new Blob([backupText()], { type: 'application/json' }) });
      setMsg({ text: 'Saved. Keep it somewhere safe: it has your songs, stars, practice record and settings (not your recordings).' });
    } catch {
      setMsg({ text: 'Not saved. You can copy the backup as text instead.', bad: true });
    }
  };
  const copy = async () => {
    const t = backupText();
    setText(t);
    setBox('copy');
    setReady(null);
    try {
      await navigator.clipboard.writeText(t);
      setMsg({ text: 'Copied. Paste it into a note or an email to yourself to keep it: it has your songs, stars, practice record and settings (not your recordings).' });
    } catch {
      setMsg({ text: 'Tap in the box, select all, and copy. Paste it into a note or an email to yourself to keep it.' });
    }
  };
  const look = (t: string) => {
    const r = readBackup(t);
    if ('error' in r) {
      setReady(null);
      setMsg(t.trim() ? { text: r.error, bad: true } : null);
      return;
    }
    setReady(r);
    setMsg({ text: `A backup${r.made ? ` from ${new Date(r.made).toLocaleDateString(undefined, { day: 'numeric', month: 'long', year: 'numeric' })}` : ''}. Putting it back replaces the songs, practice record and settings on this device.` });
  };
  return (
    <div className="pp-data">
      <span className="pp-label">Your data</span>
      {embedded ? (
        <>
          {viewer && (
            <button className="btn btn-small btn-primary" onClick={() => void saveInViewer()}>
              Save a backup
            </button>
          )}
          <button className="btn btn-small" onClick={() => void copy()}>
            Copy a backup
          </button>
          <button
            className="btn btn-small"
            onClick={() => {
              setBox('paste');
              setText('');
              setReady(null);
              setMsg(null);
            }}
          >
            Paste a backup
          </button>
        </>
      ) : (
        <button className="btn btn-small" onClick={save}>
          Save a backup
        </button>
      )}
      <label className="btn btn-small file-btn">
        Open a backup{embedded ? ' file' : ''}
        <input
          type="file"
          accept=".json,.txt,application/json,text/plain"
          onChange={(e) => {
            const f = e.target.files?.[0];
            if (f)
              void f
                .text()
                .catch(() => '')
                .then((t) => look(t || ' '));
            e.target.value = '';
          }}
        />
      </label>
      {box === 'copy' && <textarea className="pp-data-box" readOnly value={text} rows={3} onFocus={(e) => e.currentTarget.select()} aria-label="Your backup, as text" />}
      {box === 'paste' && (
        <textarea
          className="pp-data-box"
          value={text}
          rows={3}
          placeholder="Paste the backup text here"
          aria-label="Paste a backup"
          spellCheck={false}
          onChange={(e) => {
            setText(e.target.value);
            look(e.target.value);
          }}
        />
      )}
      {ready && (
        <button
          className="btn btn-small btn-primary"
          onClick={() => {
            if (restoreBackup(ready.data)) location.reload();
            else setMsg({ text: "This browser wouldn't keep it.", bad: true });
          }}
        >
          Put it back
        </button>
      )}
      {msg && <p className={`pp-data-msg${msg.bad ? ' bad' : ''}`} role="status">{msg.text}</p>}
    </div>
  );
}

export function PracticePanel({ onClose }: { onClose: () => void }) {
  const log = useLog();
  const t = today();
  const secs = secsOn(log, t);
  const s = streak(log, t);
  const all = totals(log);
  useEffect(() => {
    const esc = (e: KeyboardEvent) => e.key === 'Escape' && onClose();
    window.addEventListener('keydown', esc);
    return () => window.removeEventListener('keydown', esc);
  }, [onClose]);
  return (
    <div className="sheet-back" onClick={onClose}>
      <div className="pop-sheet practice-panel" role="dialog" aria-label="Your practice" onClick={(e) => e.stopPropagation()}>
        <button className="sheet-close" onClick={onClose} aria-label="Close">
          ×
        </button>
        <h2>Your practice</h2>
        <div className="pp-top">
          <div className="pp-stat">
            <Ring part={secs / (log.goal * 60)} size={64} done={secs >= log.goal * 60} />
            <span>
              <b>{timeWords(secs)}</b>
              <small>today, of {log.goal} min</small>
            </span>
          </div>
          <div className="pp-stat">
            <span className="pp-flame" aria-hidden="true">
              {s.days ? '🔥' : '·'}
            </span>
            <span>
              <b>{s.days} day{s.days === 1 ? '' : 's'}</b>
              <small>{s.restUsed ? 'in a row · rest day used this week' : 'in a row'}</small>
            </span>
          </div>
          <div className="pp-stat">
            <span>
              <b>{timeWords(all.secs)}</b>
              <small>
                in all, over {all.days} day{all.days === 1 ? '' : 's'}
              </small>
            </span>
          </div>
        </div>
        <Week big />
        <div className="pp-row">
          <span className="pp-label">Daily goal</span>
          <div className="seg" role="group" aria-label="Daily goal in minutes">
            {GOALS.map((g) => (
              <button key={g} className={`seg-btn${log.goal === g ? ' on' : ''}`} onClick={() => setGoal(g)}>
                {g} min
              </button>
            ))}
          </div>
        </div>
        {all.top.length > 0 && (
          <div className="pp-top-list">
            <span className="pp-label">Most played</span>
            {all.top.map((x) => (
              <div key={x.what} className="pp-item">
                <span>{x.what}</span>
                <i style={{ width: `${Math.max(4, (x.secs / all.top[0].secs) * 100)}%` }} />
                <b>{timeWords(x.secs)}</b>
              </div>
            ))}
          </div>
        )}
        <BackupRow />
        <p className="pp-note">The clock runs while the band or a recording is playing. A day counts when you reach your goal. One day off a week doesn't break a streak. Kept on this device only.</p>
      </div>
    </div>
  );
}

/** A small cheer when today's goal is reached, shown over whatever view is open. */
export function GoalToast() {
  const [msg, setMsg] = useState<string | null>(null);
  useEffect(
    () =>
      onGoalReached((log) => {
        const s = streak(log, today());
        setMsg(s.days > 1 ? `${log.goal} minutes done · ${s.days} days in a row` : `${log.goal} minutes done · that's today's goal`);
        setTimeout(() => setMsg(null), 6000);
      }),
    [],
  );
  if (!msg) return null;
  return (
    <div className="goal-toast" role="status">
      <span aria-hidden="true">🔥</span> {msg}
    </div>
  );
}
