import { Link } from 'react-router-dom';

interface LogoMarkProps {
  size?: number;
  onDark?: boolean;
}

/** The margin. mark: a handwritten m, a full height margin line and a highlighter swipe. */
export function LogoMark({ size = 40, onDark = false }: Readonly<LogoMarkProps>) {
  const ink = onDark ? '#F5F0E6' : '#5A2230';
  const line = onDark ? '#C98A98' : '#782F40';
  return (
    <svg width={size} height={size} viewBox="0 0 48 48" aria-hidden="true" focusable="false">
      <path d="M19 40.6 C 27 38.2, 35.5 37, 44.5 36.6" fill="none" stroke="#FFD23F" strokeWidth="4.6" strokeLinecap="round" />
      <path
        d="M15 34 V22 M15 24.5 C15 18.5, 24.5 18.5, 24.5 24.5 V34 M24.5 24.5 C24.5 18.5, 34 18.5, 34 24.5 V31 C34 35.5, 39 36, 41 32.5"
        fill="none"
        stroke={ink}
        strokeWidth="5"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <rect x="9" y="4" width="2.8" height="40" rx="1.4" fill={line} />
    </svg>
  );
}

interface LogoProps extends LogoMarkProps {
  to?: string;
  wordSize?: number;
}

export function Logo({ to = '/', size = 44, wordSize = 27, onDark = false }: Readonly<LogoProps>) {
  return (
    <Link to={to} className={`logo${onDark ? ' on-dark' : ''}`} aria-label="margin. home">
      <LogoMark size={size} onDark={onDark} />
      <span className="logo-word" style={{ fontSize: wordSize }}>
        margin<span className="logo-dot">.</span>
      </span>
    </Link>
  );
}
