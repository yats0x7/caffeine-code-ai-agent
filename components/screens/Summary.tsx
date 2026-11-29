"use client";

import { useEffect, useRef, useState } from "react";
import type { ClientLesson } from "@/lib/schema";
import { LogoMark } from "../LogoMark";
import { Check, Cross, Rewind, Upload } from "../Icons";

function Mark({ ok, skipped }: { ok: boolean; skipped: boolean }) {
  if (skipped) return <span className="text-milk-3">Skipped</span>;
  return ok ? (
    <span className="inline-flex items-center gap-1 text-positive">
      <Check className="size-4" /> Right
    </span>
  ) : (
    <span className="inline-flex items-center gap-1 text-negative">
      <Cross className="size-4" /> Wrong
    </span>
  );
}

function LinkIcon({ className }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={1.8}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      className={className}
    >
      <path d="M10 14a4 4 0 0 0 5.7 0l3-3a4 4 0 0 0-5.7-5.7l-1 1" />
      <path d="M14 10a4 4 0 0 0-5.7 0l-3 3a4 4 0 0 0 5.7 5.7l1-1" />
    </svg>
  );
}

function ShareLesson({ id }: { id: string }) {
  const [copied, setCopied] = useState(false);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  useEffect(() => () => {
    if (timer.current) clearTimeout(timer.current);
  }, []);

  async function copy() {
    const url = `${window.location.origin}/?lesson=${id}`;
    try {
      await navigator.clipboard.writeText(url);
    } catch {
      // no clipboard access (http, old browser): let them copy it by hand
      window.prompt("Copy this link", url);
      return;
    }
    setCopied(true);
    if (timer.current) clearTimeout(timer.current);
    timer.current = setTimeout(() => setCopied(false), 2000);
  }

  return (
    <div className="mt-6">
      <button
        onClick={copy}
        className="inline-flex items-center gap-2 rounded-full border border-roast-4 px-6 py-3 font-medium text-milk hover:border-milk-3"
      >
        {copied ? <Check className="size-5" /> : <LinkIcon className="size-5" />}
        <span aria-live="polite">{copied ? "Link copied" : "Share this lesson"}</span>
      </button>
      <p className="mt-2 text-sm text-milk-3">Anyone with this link can watch it free. No upload, no sign-in.</p>
    </div>
  );
}

export function Summary({
  lesson,
  pre,
  post,
  onReplay,
  onNew,
}: {
  lesson: ClientLesson;
  pre: (number | null)[];
  post: (number | null)[];
  onReplay: () => void;
  onNew: () => void;
}) {
  const score = (a: (number | null)[]) => lesson.quiz.filter((q, i) => a[i] === q.answerIndex).length;
  const before = score(pre);
  const after = score(post);
  const n = lesson.quiz.length;
  const missed = lesson.quiz.filter((q, i) => post[i] !== q.answerIndex);

  const leftEarly = post.every((p) => p === null);
  const headline = leftEarly
    ? `You left before the final check. You had ${before} of ${n} before the call.`
    : after > before
      ? `You went from ${before} of ${n} to ${after} of ${n}.`
      : after === n
        ? `${after} of ${n}, before and after. You already had this.`
        : `${before} of ${n} before, ${after} of ${n} after. Worth one more pass.`;

  return (
    <main className="mx-auto min-h-dvh max-w-3xl px-6 py-6">
      <header className="flex items-center gap-2.5">
        <LogoMark className="size-8" />
        <span className="font-semibold">Office Hours</span>
      </header>
      <section className="py-12">
        <p className="text-milk-2">Call ended. {lesson.title}</p>
        <h1 className="mt-3 max-w-[22ch] text-[clamp(1.5rem,2.4vw,2rem)] font-semibold leading-[1.15] tracking-[-0.03em] text-balance">
          {headline}
        </h1>

        <table className="mt-10 w-full border-collapse text-left">
          <thead>
            <tr className="border-b border-roast-4 text-sm text-milk-2">
              <th className="py-2 pr-4 font-medium">Question</th>
              <th className="w-28 py-2 pr-4 font-medium">Before</th>
              <th className="w-28 py-2 font-medium">After</th>
            </tr>
          </thead>
          <tbody>
            {lesson.quiz.map((q, i) => (
              <tr key={q.id} className="border-b border-roast-3 align-top">
                <td className="py-3 pr-4">{q.question}</td>
                <td className="py-3 pr-4 text-sm">
                  <Mark ok={pre[i] === q.answerIndex} skipped={pre[i] === null} />
                </td>
                <td className="py-3 text-sm">
                  <Mark ok={post[i] === q.answerIndex} skipped={post[i] === null} />
                </td>
              </tr>
            ))}
          </tbody>
        </table>

        {missed.length > 0 && (
          <div className="mt-10">
            <h2 className="text-lg font-semibold">Go over these again</h2>
            <ul className="mt-3 space-y-3">
              {missed.map((q) => (
                <li key={q.id} className="rounded-2xl bg-roast-2 px-5 py-4">
                  <p className="font-medium">{q.question}</p>
                  <p className="mt-1 text-milk-2">
                    Answer: {q.options[q.answerIndex]}. {q.explanation}
                  </p>
                </li>
              ))}
            </ul>
          </div>
        )}

        <div className="mt-10 flex flex-wrap gap-3">
          <button
            onClick={onReplay}
            className="inline-flex items-center gap-2 rounded-full bg-milk px-6 py-3 font-semibold text-roast hover:bg-[#e6e6e6]"
          >
            <Rewind className="size-5" /> Replay the lesson
          </button>
          <button
            onClick={onNew}
            className="inline-flex items-center gap-2 rounded-full border border-roast-4 px-6 py-3 font-medium text-milk hover:border-milk-3"
          >
            <Upload className="size-5" /> New notes
          </button>
        </div>
        <ShareLesson id={lesson.id} />
      </section>
    </main>
  );
}
