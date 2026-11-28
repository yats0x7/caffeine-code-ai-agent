"use client";

import { useId, useRef } from "react";
import { useVoiceLevel } from "./useVoiceLevel";

export type Pose = "welcome" | "present" | "listen";

// Prof. Mug: an original coffee-mug-headed teacher. A still drawing that only
// moves where it counts: mouth follows the voice, steam rises, eyes blink.
export function Professor({ pose = "welcome", className = "" }: { pose?: Pose; className?: string }) {
  const ref = useRef<SVGSVGElement>(null);
  const uid = useId().replace(/:/g, "");
  useVoiceLevel(ref);

  const look = pose === "present" ? -7 : 0;
  const brow = pose === "listen" ? -6 : 0;

  return (
    <svg
      ref={ref}
      viewBox="0 0 400 400"
      preserveAspectRatio="xMidYMid meet"
      className={className}
      role="img"
      aria-label="Prof. Mug, your teacher"
      style={{ ["--lvl" as string]: 0 }}
    >
      <defs>
        <linearGradient id={`mug-${uid}`} x1="0" x2="1">
          <stop offset="0" stopColor="#d9cbb5" />
          <stop offset="0.35" stopColor="#f6efe3" />
          <stop offset="0.75" stopColor="#efe5d4" />
          <stop offset="1" stopColor="#cdbda5" />
        </linearGradient>
        <linearGradient id={`knit-${uid}`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#3f6b6a" />
          <stop offset="1" stopColor="#2c4e4d" />
        </linearGradient>
      </defs>

      {/* bookshelf hint behind, out of focus */}
      <g opacity="0.22">
        <rect x="18" y="60" width="64" height="210" rx="4" fill="#5b4030" />
        <rect x="26" y="74" width="10" height="56" fill="#c0412b" />
        <rect x="38" y="80" width="8" height="50" fill="#e6a85e" />
        <rect x="48" y="70" width="12" height="60" fill="#3f6b6a" />
        <rect x="26" y="150" width="14" height="50" fill="#e6a85e" />
        <rect x="42" y="144" width="9" height="56" fill="#f4ece2" />
        <rect x="318" y="90" width="66" height="180" rx="4" fill="#5b4030" />
        <rect x="326" y="104" width="12" height="52" fill="#3f6b6a" />
        <rect x="340" y="110" width="9" height="46" fill="#c0412b" />
        <rect x="352" y="100" width="11" height="56" fill="#f4ece2" />
      </g>

      <g className="breathe">
        {/* shoulders: cardigan over shirt */}
        <path d="M54 400 C 62 330 118 300 200 298 C 282 300 338 330 346 400 Z" fill={`url(#knit-${uid})`} />
        <path d="M170 300 L200 352 L230 300 Z" fill="#f4ece2" />
        <path d="M150 304 L200 400 M250 304 L200 400" stroke="#25403f" strokeWidth="5" fill="none" />
        <circle cx="200" cy="372" r="3.5" fill="#e6a85e" />
        <circle cx="200" cy="390" r="3.5" fill="#e6a85e" />
        {/* bow tie */}
        <path d="M200 312 L178 302 L178 324 Z M200 312 L222 302 L222 324 Z" fill="#c0412b" />
        <rect x="194" y="306" width="12" height="12" rx="3" fill="#9e3322" />

        {/* where the mug sits (illustration, not a UI shadow) taste-skill-ignore */}
        <ellipse cx="200" cy="298" rx="82" ry="10" fill="#000" opacity="0.28" />

        {/* handle */}
        <path d="M268 162 C 318 160 322 248 270 250" stroke="#e8dcc8" strokeWidth="20" fill="none" strokeLinecap="round" />
        <path d="M268 162 C 318 160 322 248 270 250" stroke="#cdbda5" strokeWidth="6" fill="none" strokeLinecap="round" opacity="0.6" />

        {/* mug body */}
        <path d="M128 118 L272 118 L264 278 Q 262 294 246 294 L154 294 Q 138 294 136 278 Z" fill={`url(#mug-${uid})`} />
        <path d="M136 262 L264 262" stroke="#e6a85e" strokeWidth="6" opacity="0.9" />
        <path d="M137 272 L263 272" stroke="#c0412b" strokeWidth="2.5" opacity="0.7" />
        {/* rim and coffee */}
        <ellipse cx="200" cy="118" rx="72" ry="15" fill="#e8dcc8" />
        <ellipse cx="200" cy="119" rx="62" ry="10" fill="#4a2a19" />
        <ellipse cx="190" cy="117" rx="26" ry="3.5" fill="#7a4a2c" opacity="0.7" />

        {/* steam */}
        <g fill="none" stroke="#f4ece2" strokeWidth="5" strokeLinecap="round">
          <path className="steam" d="M178 100 C 170 88 186 80 178 66" style={{ animationDelay: "0s" }} />
          <path className="steam" d="M202 98 C 194 84 212 76 202 58" style={{ animationDelay: "1.1s" }} />
          <path className="steam" d="M224 100 C 216 88 232 80 224 68" style={{ animationDelay: "2.2s" }} />
        </g>

        {/* face */}
        <g transform={`translate(0 ${brow})`} stroke="#2b1d16" strokeWidth="4" strokeLinecap="round" fill="none">
          <path d="M160 160 Q 174 152 188 158" />
          <path d="M212 158 Q 226 152 240 160" />
        </g>
        <g>
          <circle cx="174" cy="186" r="21" fill="#fff" opacity="0.35" />
          <circle cx="226" cy="186" r="21" fill="#fff" opacity="0.35" />
          <g transform={`translate(${look} 0)`}>
            <ellipse className="blink" cx="174" cy="187" rx="7.5" ry="10" fill="#2b1d16" />
            <ellipse className="blink" cx="226" cy="187" rx="7.5" ry="10" fill="#2b1d16" />
            <circle cx="176.5" cy="183" r="2.4" fill="#fff" />
            <circle cx="228.5" cy="183" r="2.4" fill="#fff" />
          </g>
          <g stroke="#2b1d16" strokeWidth="4" fill="none">
            <circle cx="174" cy="186" r="21" />
            <circle cx="226" cy="186" r="21" />
            <path d="M195 184 Q 200 179 205 184" />
            <path d="M153 182 L136 176 M247 182 L264 176" />
          </g>
        </g>
        <ellipse cx="156" cy="222" rx="11" ry="6" fill="#e58f7a" opacity="0.35" />
        <ellipse cx="244" cy="222" rx="11" ry="6" fill="#e58f7a" opacity="0.35" />

        {/* mouth: the smile stays, the open part follows the voice */}
        <path d="M178 224 Q 200 238 222 224" stroke="#2b1d16" strokeWidth="4.5" fill="none" strokeLinecap="round" />
        <g
          style={{
            transformBox: "fill-box",
            transformOrigin: "50% 0%",
            transform: "scaleY(calc(var(--lvl) * 1.1))",
          }}
        >
          <path d="M180 226 Q 200 262 220 226 Q 200 236 180 226 Z" fill="#5a2418" />
          <path d="M189 244 Q 200 254 211 244 Q 200 240 189 244 Z" fill="#c0412b" opacity="0.8" />
        </g>
      </g>
    </svg>
  );
}

export function MugMark({ className = "" }: { className?: string }) {
  return (
    <svg viewBox="0 0 32 32" className={className} aria-hidden="true">
      <path d="M7 10 h15 l-1 14 q0 3 -3 3 h-7 q-3 0 -3 -3 z" fill="#f4ece2" />
      <path d="M22 13 c5 0 5 8 0 8" stroke="#f4ece2" strokeWidth="2.6" fill="none" strokeLinecap="round" />
      <ellipse cx="14.5" cy="10" rx="7.5" ry="1.8" fill="#4a2a19" />
      <path d="M11 7 c-1 -2 1 -3 0 -5 M15 7 c-1 -2 1 -3 0 -5" stroke="#e6a85e" strokeWidth="1.6" fill="none" strokeLinecap="round" />
      <circle cx="12" cy="17" r="1.2" fill="#2b1d16" />
      <circle cx="17" cy="17" r="1.2" fill="#2b1d16" />
      <path d="M12 21 q2.5 2 5 0" stroke="#2b1d16" strokeWidth="1.3" fill="none" strokeLinecap="round" />
    </svg>
  );
}
