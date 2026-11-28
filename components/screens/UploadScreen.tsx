"use client";

import { useRef, useState } from "react";
import { LogoMark } from "../LogoMark";
import { TeacherTile } from "../Tiles";
import { ArrowRight, FileText, Upload } from "../Icons";

export function UploadScreen({
  live,
  onCreated,
}: {
  live: boolean | null;
  onCreated: (id: string) => void;
}) {
  const [file, setFile] = useState<File | null>(null);
  const [text, setText] = useState("");
  const [mode, setMode] = useState<"file" | "paste">("file");
  const [busy, setBusy] = useState<"notes" | "sample" | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [dragging, setDragging] = useState(false);
  const input = useRef<HTMLInputElement>(null);

  async function submit(sample: boolean) {
    setError(null);
    setBusy(sample ? "sample" : "notes");
    const form = new FormData();
    if (sample) form.set("sample", "1");
    else if (mode === "file" && file) form.set("file", file);
    else form.set("text", text);
    try {
      const res = await fetch("/api/lessons", { method: "POST", body: form });
      const body = (await res.json()) as { id?: string; error?: string };
      if (!res.ok || !body.id) throw new Error(body.error ?? "Upload failed. Try again.");
      onCreated(body.id);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Upload failed. Try again.");
      setBusy(null);
    }
  }

  const hasNotes = mode === "file" ? Boolean(file) : text.trim().length > 0;

  return (
    <main className="mx-auto flex min-h-dvh max-w-6xl flex-col px-5 py-6 sm:px-8">
      <header className="flex items-center gap-2.5">
        <LogoMark className="size-8" />
        <span className="text-lg font-semibold tracking-tight">Office Hours</span>
      </header>

      <div className="grid flex-1 items-center gap-10 py-10 lg:grid-cols-[1.05fr_1fr] lg:gap-14">
        <div className="order-2 lg:order-1">
          <h1 className="max-w-[16ch] text-[clamp(1.5rem,2.4vw,2rem)] font-semibold leading-[1.15] tracking-[-0.03em] text-balance">
            Stuck on your notes? Book a one-on-one.
          </h1>
          <p className="mt-5 max-w-[52ch] text-lg leading-relaxed text-milk-2">
            Upload this week&apos;s notes. Prof. Mug reads them, prepares a short lesson, then
            teaches it to you on a call: drawing it out on the board, and stopping whenever you
            ask something. A three-question check before and after shows what changed.
          </p>
          <TeacherTile pose="welcome" className="relative mt-8 aspect-video w-full max-w-xl" />
        </div>

        <div className="order-1 lg:order-2">
          <div className="rounded-3xl bg-roast-2 p-5 sm:p-7">
            <div role="tablist" aria-label="How to add notes" className="flex gap-1 rounded-xl bg-roast p-1">
              {(["file", "paste"] as const).map((m) => (
                <button
                  key={m}
                  role="tab"
                  aria-selected={mode === m}
                  onClick={() => setMode(m)}
                  className={`flex-1 rounded-lg px-3 py-2 text-sm font-medium transition-colors ${
                    mode === m ? "bg-roast-3 text-milk" : "text-milk-2 hover:text-milk"
                  }`}
                >
                  {m === "file" ? "Upload a PDF" : "Paste text"}
                </button>
              ))}
            </div>

            {mode === "file" ? (
              <label
                onDragOver={(e) => {
                  e.preventDefault();
                  setDragging(true);
                }}
                onDragLeave={() => setDragging(false)}
                onDrop={(e) => {
                  e.preventDefault();
                  setDragging(false);
                  const f = e.dataTransfer.files[0];
                  if (f) setFile(f);
                }}
                className={`mt-4 flex min-h-52 cursor-pointer flex-col items-center justify-center gap-3 rounded-2xl border-2 border-dashed px-6 py-8 text-center transition-colors ${
                  dragging ? "border-milk bg-roast-3" : "border-roast-4 hover:border-milk-3"
                }`}
              >
                <input
                  ref={input}
                  type="file"
                  accept=".pdf,.txt,.md,application/pdf,text/plain"
                  className="sr-only"
                  onChange={(e) => setFile(e.target.files?.[0] ?? null)}
                />
                {file ? (
                  <>
                    <FileText className="size-8 text-milk" />
                    <span className="max-w-full truncate font-medium">{file.name}</span>
                    <span className="text-sm text-milk-2">{(file.size / 1024 / 1024).toFixed(1)} MB. Click to change.</span>
                  </>
                ) : (
                  <>
                    <Upload className="size-8 text-milk-2" />
                    <span className="font-medium">Drop your notes here, or click to choose</span>
                    <span className="text-sm text-milk-2">PDF with selectable text, or a .txt file. Up to 15 MB.</span>
                  </>
                )}
              </label>
            ) : (
              <textarea
                value={text}
                onChange={(e) => setText(e.target.value)}
                placeholder="Paste a lecture's worth of notes here..."
                className="mt-4 min-h-52 w-full resize-y rounded-2xl border border-roast-4 bg-roast p-4 text-base leading-relaxed text-milk placeholder:text-milk-3 focus:border-milk-2 focus:outline-none"
              />
            )}

            {live === false && (
              <p className="mt-4 rounded-xl bg-roast-3 px-4 py-3 text-sm leading-relaxed text-milk-2">
                No OpenAI key is set on this server, so you&apos;ll get the recorded sample lesson
                on Big-O. Add a key to teach from your own notes.
              </p>
            )}

            {error && (
              <p role="alert" className="mt-4 rounded-xl bg-negative-bg px-4 py-3 text-sm text-negative">
                {error}
              </p>
            )}

            <div className="mt-5 flex flex-col gap-3 sm:flex-row sm:items-center">
              <button
                type="button"
                disabled={busy !== null || (live !== false && !hasNotes)}
                onClick={() => submit(live === false)}
                className="inline-flex items-center justify-center gap-2 rounded-full bg-milk px-6 py-3 font-semibold text-crema-ink transition-[background-color,transform] hover:bg-crema-2 active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-50"
              >
                {busy === "notes"
                  ? "Sending your notes..."
                  : live === false
                    ? "Start the sample lesson"
                    : "Prepare my lesson"}
                <ArrowRight className="size-5" />
              </button>
              {live !== false && (
                <button
                  type="button"
                  disabled={busy !== null}
                  onClick={() => submit(true)}
                  className="rounded-full px-4 py-3 text-sm font-medium text-milk-2 underline decoration-roast-4 underline-offset-4 transition-colors hover:text-milk hover:decoration-milk-3 disabled:opacity-50"
                >
                  {busy === "sample" ? "Opening the sample..." : "Or try the sample lesson (Big-O)"}
                </button>
              )}
            </div>
          </div>
          <p className="mt-4 px-2 text-sm text-milk-3">
            Your notes stay on this server. The OpenAI API only sees them to prepare the lesson.
          </p>
        </div>
      </div>
    </main>
  );
}
