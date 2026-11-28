"use client";

import { useState } from "react";
import type { ClientLesson } from "@/lib/schema";
import { LogoMark } from "../LogoMark";
import { ArrowRight } from "../Icons";

export function PreQuiz({
  lesson,
  onDone,
}: {
  lesson: ClientLesson;
  onDone: (answers: (number | null)[]) => void;
}) {
  const [i, setI] = useState(0);
  const [answers, setAnswers] = useState<(number | null)[]>(() => lesson.quiz.map(() => null));
  const q = lesson.quiz[i];
  const last = i === lesson.quiz.length - 1;

  function next(choice: number | null) {
    const a = [...answers];
    a[i] = choice;
    setAnswers(a);
    if (last) onDone(a);
    else setI(i + 1);
  }

  return (
    <main className="mx-auto flex min-h-dvh max-w-2xl flex-col px-6 py-6">
      <header className="flex items-center gap-2.5">
        <LogoMark className="size-8" />
        <span className="font-semibold">{lesson.title}</span>
      </header>
      <div className="flex flex-1 flex-col justify-center py-10">
        <p className="text-milk-2">
          Before the call: {lesson.quiz.length} quick questions, so we can see what changes. Guessing is fine.
        </p>
        <div key={q.id} className="rise-in mt-8">
          <p className="text-sm font-medium text-milk-2 tabular">
            Question {i + 1} of {lesson.quiz.length}
          </p>
          <h1 className="mt-2 text-[clamp(1.5rem,3.2vw,2rem)] font-semibold leading-snug tracking-tight text-balance">
            {q.question}
          </h1>
          <div className="mt-6 grid gap-2.5">
            {q.options.map((o, oi) => (
              <button
                key={oi}
                onClick={() => next(oi)}
                className="flex items-center gap-3 rounded-2xl border border-roast-4 bg-roast-2 px-4 py-3.5 text-left text-lg transition-colors hover:border-milk-3 hover:bg-roast-3"
              >
                <span className="flex size-7 shrink-0 items-center justify-center rounded-full border border-roast-4 text-sm font-semibold text-milk-2">
                  {String.fromCharCode(65 + oi)}
                </span>
                {o}
              </button>
            ))}
          </div>
          <button
            onClick={() => next(null)}
            className="mt-5 inline-flex items-center gap-1.5 text-sm font-medium text-milk-2 hover:text-milk"
          >
            I don&apos;t know yet <ArrowRight className="size-4" />
          </button>
        </div>
      </div>
    </main>
  );
}
