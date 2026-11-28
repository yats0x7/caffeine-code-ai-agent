// Office Hours mark: a clock whose hands form a check mark.
// The hours you put in, and proof that it landed.
export function LogoMark({ className = "" }: { className?: string }) {
  return (
    <svg viewBox="0 0 32 32" className={className} aria-hidden="true">
      <circle cx="16" cy="16" r="13" fill="none" stroke="#f6f1ea" strokeWidth="2.6" />
      <circle cx="16" cy="5.6" r="1.15" fill="#f6f1ea" />
      <circle cx="26.4" cy="16" r="1.15" fill="#f6f1ea" />
      <circle cx="16" cy="26.4" r="1.15" fill="#f6f1ea" />
      <circle cx="5.6" cy="16" r="1.15" fill="#f6f1ea" />
      <path
        d="M10.4 15.2 L14.6 19.4 L22.4 9.8"
        fill="none"
        stroke="#e8a95b"
        strokeWidth="3.2"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}
