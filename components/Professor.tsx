"use client";

import { useRef } from "react";
import { useVoiceLevel } from "./useVoiceLevel";

export type Pose = "welcome" | "present" | "listen";

// Prof. Mug: a grey-bearded professor in tweed with his coffee. A flat drawing
// that only moves where it counts: the mouth follows the voice, the coffee
// steams, the eyes blink and look toward the board while presenting.
export function Professor({ pose = "welcome", className = "" }: { pose?: Pose; className?: string }) {
  const ref = useRef<SVGSVGElement>(null);
  useVoiceLevel(ref);

  const look = pose === "present" ? -5 : 0;
  const brow = pose === "listen" ? -5 : 0;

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
      {/* study behind him, kept dim */}
      <g opacity="0.2">
        <rect x="14" y="70" width="70" height="230" fill="#5b4030" />
        <rect x="22" y="86" width="10" height="58" fill="#8a3a2c" />
        <rect x="34" y="92" width="8" height="52" fill="#c49a5a" />
        <rect x="44" y="82" width="12" height="62" fill="#3f5b5a" />
        <rect x="22" y="168" width="14" height="52" fill="#c49a5a" />
        <rect x="38" y="160" width="9" height="60" fill="#e9e2d6" />
        <rect x="316" y="96" width="70" height="200" fill="#5b4030" />
        <rect x="324" y="110" width="12" height="56" fill="#3f5b5a" />
        <rect x="338" y="116" width="9" height="50" fill="#8a3a2c" />
        <rect x="350" y="106" width="11" height="60" fill="#e9e2d6" />
      </g>

      <g className="breathe">
        {/* tweed jacket over shirt and tie */}
        <path d="M64 400 C72 326 126 296 200 293 C274 296 328 326 336 400 Z" fill="#5a4a3a" />
        <path d="M200 352 L156 298 L140 306 L184 400 L200 400 Z" fill="#4b3d30" />
        <path d="M200 352 L244 298 L260 306 L216 400 L200 400 Z" fill="#4b3d30" />
        <path d="M170 294 L200 346 L230 294 Z" fill="#ece6dc" />
        <path d="M194 304 L206 304 L211 364 L200 378 L189 364 Z" fill="#6b2d24" />
        <rect x="193" y="296" width="14" height="11" rx="2" fill="#5a241c" />

        {/* neck, ears, head */}
        <rect x="183" y="250" width="34" height="50" fill="#c4977a" />
        <ellipse cx="141" cy="206" rx="10" ry="16" fill="#cfa385" />
        <ellipse cx="259" cy="206" rx="10" ry="16" fill="#cfa385" />
        <ellipse cx="200" cy="200" rx="59" ry="70" fill="#d6ad8e" />

        {/* receding grey hair */}
        <path
          d="M141 204 C136 146 166 124 200 124 C238 124 266 146 259 204 C254 176 240 160 224 158 C212 152 190 152 178 158 C162 162 148 176 141 204 Z"
          fill="#b9b4ab"
        />

        {/* brows */}
        <g transform={`translate(0 ${brow})`} stroke="#8f8a82" strokeWidth="5" strokeLinecap="round" fill="none">
          <path d="M162 178 Q 176 172 190 176" />
          <path d="M210 176 Q 224 172 238 178" />
        </g>

        {/* eyes */}
        <g transform={`translate(${look} 0)`}>
          <ellipse className="blink" cx="177" cy="198" rx="3.4" ry="3.8" fill="#1d1a17" />
          <ellipse className="blink" cx="223" cy="198" rx="3.4" ry="3.8" fill="#1d1a17" />
        </g>

        {/* glasses */}
        <g stroke="#1d1a17" strokeWidth="2.6" fill="none">
          <rect x="159" y="186" width="36" height="24" rx="8" />
          <rect x="205" y="186" width="36" height="24" rx="8" />
          <path d="M195 196 Q 200 192 205 196" />
          <path d="M159 194 L144 190 M241 194 L256 190" />
        </g>

        <path d="M200 206 C196 222 193 230 203 232" stroke="#b88a6c" strokeWidth="3" fill="none" strokeLinecap="round" />

        {/* beard */}
        <path
          d="M144 214 C148 264 172 290 200 292 C228 290 252 264 256 214 C248 234 238 242 226 244 C216 238 206 236 200 236 C194 236 184 238 174 244 C162 242 152 234 144 214 Z"
          fill="#b9b4ab"
        />

        {/* mouth: opens with the voice, under the moustache */}
        <g
          style={{
            transformBox: "fill-box",
            transformOrigin: "50% 0%",
            transform: "scaleY(calc(0.15 + var(--lvl) * 1.1))",
          }}
        >
          <ellipse cx="200" cy="252" rx="13" ry="8" fill="#4a1f17" />
        </g>
        <path
          d="M176 242 C186 233 195 235 200 240 C205 235 214 233 224 242 C214 249 206 247 200 245 C194 247 186 249 176 242 Z"
          fill="#a8a39a"
        />

        {/* his coffee */}
        <g fill="none" stroke="#e9e2d6" strokeWidth="3.5" strokeLinecap="round">
          <path className="steam" d="M288 304 C282 294 294 288 288 278" style={{ animationDelay: "0s" }} />
          <path className="steam" d="M302 304 C296 294 308 288 302 278" style={{ animationDelay: "1.5s" }} />
        </g>
        <path d="M318 328 C334 328 334 352 318 352" stroke="#cfc8bc" strokeWidth="7" fill="none" strokeLinecap="round" />
        <rect x="276" y="312" width="44" height="54" rx="5" fill="#d8d2c8" />
        <ellipse cx="298" cy="312" rx="22" ry="5" fill="#cfc8bc" />
        <ellipse cx="298" cy="312" rx="17" ry="3.2" fill="#3b2418" />
        <path d="M272 340 C266 352 270 368 284 370 L298 370 C304 364 302 350 292 344 Z" fill="#d6ad8e" />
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
