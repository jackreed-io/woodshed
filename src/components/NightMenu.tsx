import { ReactNode, useEffect } from 'react';
import { Pic, PicName } from './Pics';

export interface MenuTab {
  id: string;
  label: string;
  icon: PicName;
  content: ReactNode;
}

interface Props {
  tabs: MenuTab[];
  tab: string;
  onTab: (id: string) => void;
  onClose: () => void;
}

/**
 * The one menu of the night views. Everything that is not playing (what to
 * practise, which piece, the song, the band, how it looks) lives here, in tabs,
 * so the bar at the top stays down to play, tempo, menu and exit. A panel on
 * the right on a wide screen, a sheet from the bottom on a phone.
 */
export function NightMenu({ tabs, tab, onTab, onClose }: Props) {
  const current = tabs.find((t) => t.id === tab) ?? tabs[0];
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && onClose();
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose]);
  return (
    <>
      <div className="nm-scrim" onClick={onClose} aria-hidden="true" />
      <div className="night-menu" role="dialog" aria-label="Menu">
        <div className="nm-tabs">
          <div className="nm-tablist" role="tablist">
          {tabs.map((t) => (
            <button key={t.id} role="tab" aria-selected={t.id === current.id} className={t.id === current.id ? 'on' : ''} onClick={() => onTab(t.id)}>
              <Pic name={t.icon} />
              <span>{t.label}</span>
            </button>
          ))}
          </div>
          <button className="nm-close" onClick={onClose} aria-label="Close menu">
            ✕
          </button>
        </div>
        <div className="nm-body">{current.content}</div>
      </div>
    </>
  );
}

/** One labelled group of controls inside a menu tab. */
export function MenuGroup({ label, hint, children }: { label: string; hint?: ReactNode; children: ReactNode }) {
  return (
    <div className="nm-group">
      <span className="nv-label">{label}</span>
      <div className="nm-row">{children}</div>
      {hint && <p className="band-hint">{hint}</p>}
    </div>
  );
}

/** A page inside a tab, opened from one of its pictures: a way back, its name, its controls. */
export function MenuPage({ title, onBack, children }: { title: string; onBack: () => void; children: ReactNode }) {
  return (
    <>
      <div className="nm-page">
        <button onClick={onBack} aria-label="Back">
          ‹
        </button>
        <b>{title}</b>
      </div>
      {children}
    </>
  );
}
