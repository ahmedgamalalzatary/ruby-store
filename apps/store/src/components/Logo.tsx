/** The mark, redrawn from the Ruby Store badge: a graphite hexagon with a ruby rim, a crown over a phone,
 *  and a cut ruby on the phone's screen. Plain shapes only (no ids), so it can sit on a page many times. */
export function LogoMark({ size = 38 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 48 48" aria-hidden="true">
      <path d="M24 1 44 12.5v23L24 47 4 35.5v-23Z" fill="#1d2127" stroke="#c8102e" strokeWidth="1.8" strokeLinejoin="round" />
      <path d="M24 4.4 41 14.2v19.6L24 43.6 7 33.8V14.2Z" fill="none" stroke="#8d96a0" strokeWidth=".7" strokeLinejoin="round" />
      <path d="M18.6 15.6 17.9 10.3l3.1 2.4L24 8.6l3 4.1 3.1-2.4-.7 5.3Z" fill="#e6e9ec" />
      <circle cx="24" cy="12.6" r=".95" fill="#c8102e" />
      <rect x="18.4" y="17.2" width="11.2" height="18.6" rx="2.4" fill="none" stroke="#e6e9ec" strokeWidth="1.3" />
      <path d="M24 21 27.7 23.5v5L24 31l-3.7-2.5v-5Z" fill="#c8102e" />
      <path d="M24 23.2 25.9 24.5v2.6L24 28.4l-1.9-1.3v-2.6Z" fill="#f0566a" />
      <circle cx="24" cy="33.4" r=".8" fill="#e6e9ec" />
    </svg>
  );
}

export function Logo() {
  return (
    <span className="logo">
      <LogoMark size={46} />
      <span className="logo-text">
        <span className="logo-word" dir="ltr" lang="en">
          Ruby<span>Store</span>
        </span>
        <span className="logo-tag">
          لإكسسوارات التليفونات • <span lang="en">ACCESSORIES &amp; MORE</span>
        </span>
      </span>
    </span>
  );
}
