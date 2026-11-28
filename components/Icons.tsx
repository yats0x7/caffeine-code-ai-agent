import type { SVGProps } from "react";

type P = SVGProps<SVGSVGElement>;

function Base({ children, ...p }: P) {
  return (
    <svg
      viewBox="0 0 24 24"
      width="1em"
      height="1em"
      fill="none"
      stroke="currentColor"
      strokeWidth={1.8}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      {...p}
    >
      {children}
    </svg>
  );
}

export const Mic = (p: P) => (
  <Base {...p}>
    <rect x="9" y="3" width="6" height="11" rx="3" />
    <path d="M5.5 11a6.5 6.5 0 0 0 13 0M12 17.5V21M8.5 21h7" />
  </Base>
);
export const MicOff = (p: P) => (
  <Base {...p}>
    <path d="M15 9.5V6a3 3 0 0 0-5.6-1.5M9 9v2a3 3 0 0 0 4.8 2.4M18.5 11a6.5 6.5 0 0 1-1 3.4M5.5 11a6.5 6.5 0 0 0 10 5.5M12 17.5V21M8.5 21h7M3 3l18 18" />
  </Base>
);
export const Camera = (p: P) => (
  <Base {...p}>
    <rect x="3" y="6.5" width="12.5" height="11" rx="2.5" />
    <path d="M15.5 10.5l5-3v9l-5-3" />
  </Base>
);
export const CameraOff = (p: P) => (
  <Base {...p}>
    <path d="M10 6.5h3a2.5 2.5 0 0 1 2.5 2.5v2l5-3v9l-3-1.8M15.5 15v.5a2.5 2.5 0 0 1-2.5 2.5H5.5A2.5 2.5 0 0 1 3 15.5V9a2.5 2.5 0 0 1 1.6-2.3M3 3l18 18" />
  </Base>
);
export const Hand = (p: P) => (
  <Base {...p}>
    <path d="M8 12V5.5a1.5 1.5 0 0 1 3 0V11M11 10.5V4a1.5 1.5 0 0 1 3 0v6.5M14 10.5V5.5a1.5 1.5 0 0 1 3 0V13M17 9.5a1.5 1.5 0 0 1 3 0V14a7 7 0 0 1-7 7h-1a7 7 0 0 1-5.6-2.8L3.6 14.6a1.6 1.6 0 0 1 2.5-2l1.9 2.1" />
  </Base>
);
export const Captions = (p: P) => (
  <Base {...p}>
    <rect x="3" y="5" width="18" height="14" rx="3" />
    <path d="M10.5 10.2a2.2 2.2 0 1 0 0 3.6M17 10.2a2.2 2.2 0 1 0 0 3.6" />
  </Base>
);
export const PhoneEnd = (p: P) => (
  <Base {...p}>
    <path d="M3.2 13.6c4.9-4.4 12.7-4.4 17.6 0 .6.6.6 1.5 0 2.1l-1.6 1.5a1.4 1.4 0 0 1-1.8.1l-2-1.5a1.4 1.4 0 0 1-.5-1.3l.2-1.4a10.5 10.5 0 0 0-6.2 0l.2 1.4c.1.5-.1 1-.5 1.3l-2 1.5a1.4 1.4 0 0 1-1.8-.1L3.2 15.7a1.5 1.5 0 0 1 0-2.1z" />
  </Base>
);
export const Upload = (p: P) => (
  <Base {...p}>
    <path d="M12 15V4M7.5 8.5 12 4l4.5 4.5M4 15v3a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-3" />
  </Base>
);
export const FileText = (p: P) => (
  <Base {...p}>
    <path d="M14 3H7a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V8z" />
    <path d="M14 3v5h5M9 13h6M9 17h4" />
  </Base>
);
export const Check = (p: P) => (
  <Base {...p}>
    <path d="M5 12.5 10 17.5 19 7" />
  </Base>
);
export const Cross = (p: P) => (
  <Base {...p}>
    <path d="M6 6l12 12M18 6 6 18" />
  </Base>
);
export const ArrowRight = (p: P) => (
  <Base {...p}>
    <path d="M5 12h14M13 6l6 6-6 6" />
  </Base>
);
export const Play = (p: P) => (
  <Base {...p}>
    <path d="M7 5.5v13l11-6.5z" />
  </Base>
);
export const Send = (p: P) => (
  <Base {...p}>
    <path d="M4 12 20 4l-4 16-4-7z" />
    <path d="M12 13 20 4" />
  </Base>
);
export const Keyboard = (p: P) => (
  <Base {...p}>
    <rect x="2.5" y="6" width="19" height="12" rx="2.5" />
    <path d="M6.5 10h1M10 10h1M13.5 10h1M17 10h.5M7 14h10" />
  </Base>
);
export const Rewind = (p: P) => (
  <Base {...p}>
    <path d="M4 12a8 8 0 1 0 2.4-5.7M4 4v4h4" />
  </Base>
);
