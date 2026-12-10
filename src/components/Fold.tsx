import { ReactNode, useState } from 'react';

const KEY = 'woodshed.folds.v1';
const read = (): Record<string, boolean> => {
  try {
    return JSON.parse(localStorage.getItem(KEY) ?? '{}');
  } catch {
    return {};
  }
};

interface Props {
  id: string;
  /** What this is, e.g. "Band". */
  label: string;
  /** How it is set right now, shown when folded, e.g. "Swing · as written". */
  summary?: ReactNode;
  defaultOpen?: boolean;
  children: ReactNode;
  className?: string;
  /** Word on the button when folded: "Change" for settings, "Open" for a section. */
  verb?: string;
}

/**
 * A section that stays out of the way: one line saying what it is and how it
 * is set, opened with a tap. Remembers whether you left it open.
 */
export function Fold({ id, label, summary, defaultOpen = false, children, className = '', verb = 'Change' }: Props) {
  const [open, setOpen] = useState(() => read()[id] ?? defaultOpen);
  const toggle = () => {
    setOpen((o) => {
      try {
        localStorage.setItem(KEY, JSON.stringify({ ...read(), [id]: !o }));
      } catch {
        /* storage may be unavailable */
      }
      return !o;
    });
  };
  return (
    <div className={`fold${open ? ' open' : ''} ${className}`}>
      <button className="fold-head" onClick={toggle} aria-expanded={open}>
        <span className="fold-label">{label}</span>
        {summary && <span className="fold-summary">{summary}</span>}
        <span className="fold-chev" aria-hidden="true">
          {open ? (verb === 'Open' ? 'Close ▴' : 'Done ▴') : `${verb} ▾`}
        </span>
      </button>
      {open && <div className="fold-body">{children}</div>}
    </div>
  );
}
