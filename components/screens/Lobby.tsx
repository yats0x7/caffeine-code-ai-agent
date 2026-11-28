"use client";

import { useEffect, useState } from "react";
import type { ClientLesson } from "@/lib/schema";
import { LogoMark } from "../LogoMark";
import { Camera, CameraOff } from "../Icons";
import { StudentTile, TeacherTile } from "../Tiles";

export function Lobby({
  lesson,
  name,
  setName,
  camera,
  setCamera,
  onJoin,
}: {
  lesson: ClientLesson;
  name: string;
  setName: (n: string) => void;
  camera: MediaStream | null;
  setCamera: (s: MediaStream | null) => void;
  onJoin: () => void;
}) {
  const [camError, setCamError] = useState<string | null>(null);

  async function toggleCamera() {
    if (camera) {
      camera.getTracks().forEach((t) => t.stop());
      setCamera(null);
      return;
    }
    try {
      setCamera(await navigator.mediaDevices.getUserMedia({ video: { width: 640, height: 360 } }));
      setCamError(null);
    } catch {
      setCamError("Camera is blocked or missing. You can join without it.");
    }
  }

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Enter" && (e.target as HTMLElement).tagName !== "BUTTON") onJoin();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onJoin]);

  return (
    <main className="mx-auto flex min-h-dvh max-w-6xl flex-col px-5 py-6 sm:px-8">
      <header className="flex items-center gap-2.5">
        <LogoMark className="size-8" />
        <span className="text-lg font-semibold tracking-tight">Office Hours</span>
      </header>
      <div className="grid flex-1 items-center gap-10 py-8 lg:grid-cols-[1.4fr_1fr]">
        <div>
          <div className="relative">
            <StudentTile name={name} stream={camera} muted className="relative aspect-video w-full" />
            <button
              onClick={toggleCamera}
              aria-label={camera ? "Turn off camera" : "Turn on camera"}
              className={`absolute bottom-4 left-1/2 flex size-12 -translate-x-1/2 items-center justify-center rounded-full text-xl transition-colors ${
                camera ? "bg-roast/60 text-milk hover:bg-roast/80" : "bg-danger text-white hover:bg-[#e2584d]"
              }`}
            >
              {camera ? <Camera /> : <CameraOff />}
            </button>
          </div>
          {camError && <p className="mt-3 text-sm text-milk-2">{camError}</p>}
        </div>

        <div className="lg:pl-4">
          <h1 className="text-[clamp(1.8rem,3.4vw,2.4rem)] font-semibold leading-tight tracking-tight">Ready to join?</h1>
          <p className="mt-2 text-milk-2">{lesson.title}</p>
          <div className="mt-6 flex items-center gap-3">
            <TeacherTile pose="welcome" label="" className="relative size-14 shrink-0 rounded-full" />
            <p className="text-milk-2">
              <span className="font-medium text-milk">Prof. Mug</span> is in the call and has the
              board ready.
            </p>
          </div>
          <label className="mt-8 block text-sm font-medium text-milk-2" htmlFor="name">
            Your name
          </label>
          <input
            id="name"
            value={name}
            onChange={(e) => setName(e.target.value)}
            maxLength={40}
            autoComplete="given-name"
            className="mt-2 w-full max-w-sm rounded-xl border border-roast-4 bg-roast-2 px-4 py-3 text-milk placeholder:text-milk-3 focus:border-milk-2 focus:outline-none"
            placeholder="Riya"
          />
          <div className="mt-6">
            <button
              onClick={onJoin}
              className="rounded-full bg-milk px-8 py-3.5 text-lg font-semibold text-crema-ink transition-[background-color,transform] hover:bg-crema-2 active:scale-[0.98]"
            >
              Join now
            </button>
          </div>
          <p className="mt-4 max-w-[44ch] text-sm text-milk-3">
            Turn your sound on. The microphone is only used when you raise your hand to ask something.
          </p>
        </div>
      </div>
    </main>
  );
}
