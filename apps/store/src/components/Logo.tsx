/** The mark: a phone case whose camera ring is a cut ruby. */
export function LogoMark({ size = 36 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 40 40" aria-hidden="true">
      <rect x="8" y="2" width="25" height="36" rx="8" fill="#c8102e" />
      <rect x="8" y="2" width="25" height="36" rx="8" fill="url(#logo-gloss)" />
      <path d="M12.5 11.2 15.4 7.6h6.2l2.9 3.6-6 7.2-6-7.2Z" fill="#fff" />
      <path d="M12.5 11.2h12M15.4 7.6l3.1 3.6 3.1-3.6M18.5 11.2v7.2" stroke="#c8102e" strokeWidth=".9" fill="none" />
      <defs>
        <linearGradient id="logo-gloss" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#fff" stopOpacity=".35" />
          <stop offset=".5" stopColor="#fff" stopOpacity="0" />
        </linearGradient>
      </defs>
    </svg>
  );
}

export function Logo() {
  return (
    <span className="logo">
      <LogoMark />
      <span className="logo-word">
        روبي<span>ستور</span>
      </span>
    </span>
  );
}
