"use client";

import { useEffect, useState } from "react";
import type { ClientLesson, LessonStatus } from "@/lib/schema";
import { TeacherTile } from "../Tiles";

export function PreparingScreen({
  id,
  onReady,
  onBack,
}: {
  id: string;
  onReady: (lesson: ClientLesson) => void;
  onBack: () => void;
}) {
  const [status, setStatus] = useState<LessonStatus>({
    state: "preparing",
    stage: "Reading your notes",
    done: 0,
    total: 1,
  });

  useEffect(() => {
    let alive = true;
    let timer = 0;
    const started = Date.now();
    const poll = async () => {
      if (Date.now() - started > 8 * 60_000) {
        setStatus({ state: "failed", error: "Preparing took more than 8 minutes. Try a shorter set of notes." });
        return;
      }
      try {
        const res = await fetch(`/api/lessons/${id}`, { cache: "no-store" });
        const body = (await res.json()) as { status?: LessonStatus; lesson?: ClientLesson };
        if (!alive) return;
        if (body.status) setStatus(body.status);
        if (body.status?.state === "ready" && body.lesson) return onReady(body.lesson);
        if (body.status?.state === "failed") return;
      } catch {
        // network blip: keep polling
      }
      if (alive) timer = window.setTimeout(poll, 1200);
    };
    poll();
    return () => {
      alive = false;
      clearTimeout(timer);
    };
  }, [id, onReady]);

  const failed = status.state === "failed";
  const pct =
    status.state === "preparing" && status.total > 1 ? Math.round((status.done / status.total) * 100) : null;

  return (
    <main className="mx-auto flex min-h-dvh max-w-3xl flex-col items-center justify-center px-6 py-10 text-center">
      <TeacherTile pose={failed ? "listen" : "present"} className="relative aspect-video w-full max-w-md" />
      {failed ? (
        <>
          <h1 className="mt-8 text-2xl font-semibold tracking-tight">That didn&apos;t work</h1>
          <p role="alert" className="mt-3 max-w-[48ch] text-milk-2">
            {status.error}
          </p>
          <button
            onClick={onBack}
            className="mt-6 rounded-full bg-milk px-6 py-3 font-semibold text-roast hover:bg-[#e6e6e6]"
          >
            Try other notes
          </button>
        </>
      ) : (
        <>
          <h1 className="mt-8 text-2xl font-semibold tracking-tight" aria-live="polite">
            {status.state === "preparing" ? status.stage : "Ready"}
          </h1>
          <p className="mt-3 max-w-[50ch] text-milk-2">
            Prof. Mug is turning your notes into a lesson and recording it, so nothing has to load
            once the call starts. This usually takes a minute or two.
          </p>
          <div className="mt-6 h-1.5 w-full max-w-sm overflow-hidden rounded-full bg-roast-3" aria-hidden="true">
            <div
              className={`h-full rounded-full bg-crema transition-[width] duration-700 ${pct === null ? "w-1/4" : ""}`}
              style={pct === null ? undefined : { width: `${Math.max(6, pct)}%` }}
            />
          </div>
          {pct !== null && status.state === "preparing" && (
            <p className="mt-2 text-sm text-milk-3 tabular">
              {status.done} of {status.total} clips recorded
            </p>
          )}
        </>
      )}
    </main>
  );
}
