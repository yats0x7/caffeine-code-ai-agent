"use client";

import { useEffect, useRef } from "react";
import { Professor, type Pose } from "./Professor";
import { MicOff } from "./Icons";
import { useVoiceLevel } from "./useVoiceLevel";

// Prof. Mug's study, flat: the bookshelves in the drawing give it depth.
export const TEACHER_BG = "#2b1e18";

function SpeakingBars() {
  return (
    <span className="flex h-7 w-7 items-center justify-center gap-[3px] rounded-full bg-crema text-crema-ink" aria-hidden="true">
      {[0.6, 1, 0.75].map((k, i) => (
        <span
          key={i}
          className="w-[3px] rounded-full bg-current"
          style={{ height: `calc(4px + var(--lvl, 0) * ${12 * k}px)` }}
        />
      ))}
    </span>
  );
}

export function TeacherTile({
  pose,
  className = "",
  label = "Prof. Mug",
}: {
  pose: Pose;
  className?: string;
  label?: string;
}) {
  const ref = useRef<HTMLDivElement>(null);
  useVoiceLevel(ref);
  return (
    <div
      ref={ref}
      className={`overflow-hidden rounded-2xl ${className}`}
      style={{
        background: TEACHER_BG,
        outline: "calc(var(--lvl, 0) * 5px) solid rgb(230 168 94 / calc(var(--lvl, 0) * 1.4))",
        outlineOffset: "-1px",
      }}
    >
      <Professor pose={pose} className="absolute inset-0 h-full w-full" />
      <div className="absolute left-3 top-3">
        <SpeakingBars />
      </div>
      <span className="absolute bottom-3 left-3 rounded-md bg-roast/70 px-2 py-0.5 text-sm font-medium text-milk">
        {label}
      </span>
    </div>
  );
}

export function StudentTile({
  name,
  stream,
  muted,
  className = "",
}: {
  name: string;
  stream: MediaStream | null;
  muted: boolean;
  className?: string;
}) {
  const video = useRef<HTMLVideoElement>(null);
  useEffect(() => {
    if (video.current) video.current.srcObject = stream;
  }, [stream]);
  const initial = (name.trim()[0] ?? "Y").toUpperCase();
  return (
    <div className={`overflow-hidden rounded-2xl bg-[#3b2f4a] ${className}`}>
      {stream ? (
        <video ref={video} autoPlay playsInline muted className="h-full w-full -scale-x-100 object-cover" />
      ) : (
        <div className="flex h-full w-full items-center justify-center">
          <span className="flex size-16 items-center justify-center rounded-full bg-[#7b5ea7] text-2xl font-semibold text-white">
            {initial}
          </span>
        </div>
      )}
      <span className="absolute bottom-3 left-3 flex items-center gap-1.5 rounded-md bg-roast/70 px-2 py-0.5 text-sm font-medium text-milk">
        {muted && <MicOff className="size-3.5" />}
        {name.trim() || "You"}
      </span>
    </div>
  );
}
