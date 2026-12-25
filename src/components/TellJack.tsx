import { VERSION } from '../version';
import { Pic } from './Pics';

/** Where feedback goes: VITE_FEEDBACK_EMAIL, set by Jack in the Vercel project. Without it there is no button. */
const TO: string = import.meta.env.VITE_FEEDBACK_EMAIL ?? '';

/** Opens an email to Jack with what he needs to know already filled in. The app itself sends nothing. */
export function TellJack({ playing }: { playing: string }) {
  if (!TO.includes('@')) return null;
  const about = () => {
    const night = document.documentElement.dataset.mode === 'night';
    const body = `What I was doing:\n\n\nWhat happened, or what I'd like:\n\n\n\n(Woodshed ${VERSION}, ${playing}, ${night ? 'night' : 'paper'}, ${window.innerWidth} x ${window.innerHeight}, ${navigator.userAgent})`;
    return `mailto:${TO}?subject=${encodeURIComponent('Woodshed feedback')}&body=${encodeURIComponent(body)}`;
  };
  return (
    <div className="tell">
      <a className="tell-go" href={about()} onClick={(e) => (e.currentTarget.href = about())}>
        <Pic name="tell" />
        Tell Jack
      </a>
      <p>
        Something odd, or something you’d love? Email <span>{TO}</span>
      </p>
    </div>
  );
}
