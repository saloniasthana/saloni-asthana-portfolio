import type { SVGProps } from 'react';

type P = SVGProps<SVGSVGElement> & { size?: number };

export function GitHubIcon({ size = 16, ...rest }: P) {
  return (
    <svg viewBox="0 0 24 24" width={size} height={size} fill="currentColor" aria-hidden="true" {...rest}>
      <path d="M12 .5C5.65.5.5 5.65.5 12a11.5 11.5 0 0 0 7.86 10.92c.58.1.79-.25.79-.56v-2c-3.2.7-3.87-1.37-3.87-1.37-.52-1.33-1.28-1.69-1.28-1.69-1.04-.71.08-.7.08-.7 1.15.08 1.76 1.19 1.76 1.19 1.03 1.76 2.69 1.25 3.35.96.1-.74.4-1.25.73-1.54-2.55-.29-5.24-1.28-5.24-5.69 0-1.26.45-2.29 1.19-3.1-.12-.29-.52-1.46.11-3.05 0 0 .97-.31 3.17 1.18a11 11 0 0 1 5.77 0c2.2-1.49 3.17-1.18 3.17-1.18.63 1.59.23 2.76.11 3.05.74.81 1.19 1.84 1.19 3.1 0 4.42-2.69 5.39-5.25 5.68.41.36.78 1.06.78 2.14v3.17c0 .31.21.67.8.56A11.5 11.5 0 0 0 23.5 12C23.5 5.65 18.35.5 12 .5Z" />
    </svg>
  );
}

export function LinkedInIcon({ size = 16, ...rest }: P) {
  return (
    <svg viewBox="0 0 24 24" width={size} height={size} fill="currentColor" aria-hidden="true" {...rest}>
      <path d="M4.98 3.5a2.5 2.5 0 1 1 0 5 2.5 2.5 0 0 1 0-5ZM3 9h4v12H3V9Zm7 0h3.8v1.7h.05c.53-1 1.83-2.05 3.77-2.05C21.4 8.65 22 11 22 14.1V21h-4v-6.1c0-1.45-.03-3.3-2-3.3-2.02 0-2.33 1.57-2.33 3.2V21H10V9Z" />
    </svg>
  );
}

/** The site's mark: a faceted crystal. */
export function CrystalMark({ size = 28, ...rest }: P) {
  return (
    <svg viewBox="0 0 64 64" width={size} height={size} aria-hidden="true" {...rest}>
      <circle cx="32" cy="32" r="29" fill="#0B1026" stroke="#C9A45C" strokeWidth="2" opacity=".9" />
      <path d="M32 9 L43 31 L32 55 L21 31 Z" fill="#5BB8FF" />
      <path d="M32 9 L43 31 L32 35 Z" fill="#BFE6FF" />
      <path d="M21 31 L32 35 L32 55 Z" fill="#2F6FB8" />
      <path d="M32 9 L43 31 L32 55 L21 31 Z" fill="none" stroke="#E8CF8E" strokeWidth="2" strokeLinejoin="round" />
    </svg>
  );
}

/** Small diamond used as a list bullet and section glyph. */
export function Diamond({ color = '#C9A45C', size = 8 }: { color?: string; size?: number }) {
  return (
    <svg viewBox="0 0 10 10" width={size} height={size} aria-hidden="true">
      <path d="M5 0 L10 5 L5 10 L0 5 Z" fill={color} />
    </svg>
  );
}

/** Gold corner flourishes for panels. */
export function Ornaments() {
  const corner = (
    <svg viewBox="0 0 40 40" width="40" height="40" aria-hidden="true">
      <path d="M2 30 V8 Q2 2 8 2 H30" fill="none" stroke="#C9A45C" strokeWidth="1.4" opacity=".75" />
      <path d="M8 18 V10 Q8 8 10 8 H18" fill="none" stroke="#E8CF8E" strokeWidth="1" opacity=".5" />
      <path d="M2 2 L6 6" stroke="#E8CF8E" strokeWidth="1.4" />
    </svg>
  );
  return (
    <div className="pointer-events-none absolute inset-0" aria-hidden="true">
      <div className="absolute left-2 top-2">{corner}</div>
      <div className="absolute right-2 top-2 -scale-x-100">{corner}</div>
      <div className="absolute bottom-2 left-2 -scale-y-100">{corner}</div>
      <div className="absolute bottom-2 right-2 -scale-100">{corner}</div>
    </div>
  );
}
