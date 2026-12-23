/** The Woodshed mark: a shed with a note standing in the doorway. (The same drawing as public/icon.svg.) */
export function Logo({ big }: { big?: boolean }) {
  return (
    <span className={`logo${big ? ' big' : ''}`} aria-hidden="true">
      <svg viewBox="0 0 512 512">
        <path d="M112 236 L256 118 L400 236 V400 H112 Z" fill="#1a1730" stroke="#1a1730" strokeWidth="28" strokeLinejoin="round" />
        <ellipse cx="236" cy="352" rx="42" ry="31" transform="rotate(-22 236 352)" fill="#f2b84b" />
        <rect x="262" y="212" width="18" height="142" rx="6" fill="#f2b84b" />
        <path d="M271 212 C 312 226 334 252 326 292 C 318 262 300 250 271 250 Z" fill="#f2b84b" />
      </svg>
    </span>
  );
}
