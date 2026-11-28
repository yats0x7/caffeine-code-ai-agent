"use client";

import katex from "katex";
import "katex/dist/katex.min.css";
import { useEffect, useRef } from "react";
import type { BoardStep } from "@/lib/schema";
import { Check, Cross } from "../Icons";
import { Graph } from "./Graph";

export type BoardEntry = { key: string; step: BoardStep; fromAnswer?: boolean };

const FIGURES = new Set(["formula", "graph", "table", "flow"]);

function writeTime(text: string) {
  return `${Math.min(2600, Math.max(500, text.length * 26))}ms`;
}

function Ink({ text, delay = 0, className = "" }: { text: string; delay?: number; className?: string }) {
  return (
    <span
      className={`ink inline-block ${className}`}
      style={{ ["--write" as string]: writeTime(text), ["--delay" as string]: `${delay}ms` }}
    >
      {text}
    </span>
  );
}

function Formula({ latex, caption }: { latex: string; caption: string | null }) {
  const html = katex.renderToString(latex, { throwOnError: false, displayMode: true });
  return (
    <figure>
      <div
        className="ink text-[1.6rem] text-ink [&_.katex-display]:my-2"
        style={{ ["--write" as string]: "1200ms" }}
        dangerouslySetInnerHTML={{ __html: html }}
      />
      {caption && (
        <figcaption className="font-hand text-lg text-ink-2">
          <Ink text={caption} delay={900} />
        </figcaption>
      )}
    </figure>
  );
}

function Flow({ nodes }: { nodes: string[] }) {
  return (
    <ol className="flex flex-wrap items-center gap-x-2 gap-y-3" aria-label="Flow">
      {nodes.map((n, i) => (
        <li key={i} className="flex items-center gap-2">
          <span
            className="ink rounded-[10px_14px_12px_9px] border-2 border-ink px-3 py-1 font-hand text-lg text-ink"
            style={{ ["--delay" as string]: `${i * 420}ms`, ["--write" as string]: "500ms" }}
          >
            {n}
          </span>
          {i < nodes.length - 1 && (
            <svg width="30" height="14" viewBox="0 0 30 14" aria-hidden="true" className="ink text-marker" style={{ ["--delay" as string]: `${i * 420 + 300}ms` }}>
              <path d="M2 7 H25 M19 2 L26 7 L19 12" stroke="currentColor" strokeWidth="2.4" fill="none" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
          )}
        </li>
      ))}
    </ol>
  );
}

function Table({ headers, rows }: { headers: string[]; rows: string[][] }) {
  return (
    <div className="overflow-x-auto">
      <table className="w-full border-collapse font-hand text-lg text-ink tabular">
        <thead>
          <tr>
            {headers.map((h, i) => (
              <th key={i} className="border-b-2 border-ink px-3 pb-1 text-left font-bold">
                <Ink text={h} delay={i * 120} />
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.map((r, ri) => (
            <tr key={ri}>
              {r.map((c, ci) => (
                <td key={ci} className="border-b border-ink/20 px-3 py-1">
                  <Ink text={c} delay={400 + ri * 450 + ci * 80} />
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

function CheckCard({
  step,
  answerable,
  picked,
  onAnswer,
}: {
  step: Extract<BoardStep, { kind: "check" }>;
  answerable: boolean;
  picked: number | null;
  onAnswer?: (choice: number) => void;
}) {
  const done = picked !== null;
  return (
    <div className="rounded-xl border-2 border-dashed border-ink/40 p-4">
      <p className="font-hand text-[1.45rem] font-bold leading-snug text-ink">
        <Ink text={step.question} />
      </p>
      <div className="mt-3 grid gap-2 sm:grid-cols-2">
        {step.options.map((o, i) => {
          const right = i === step.answerIndex;
          const state = !done ? "idle" : right ? "right" : i === picked ? "wrong" : "dim";
          return (
            <button
              key={i}
              type="button"
              disabled={!answerable || done}
              onClick={() => onAnswer?.(i)}
              className={`rise-in flex items-center justify-between gap-2 rounded-lg border-2 px-3 py-2 text-left font-hand text-lg transition-colors ${
                state === "right"
                  ? "border-leaf bg-leaf/10 text-leaf"
                  : state === "wrong"
                    ? "border-marker bg-marker/10 text-marker"
                    : state === "dim"
                      ? "border-ink/15 text-ink/50"
                      : "border-ink/30 text-ink enabled:hover:border-ink enabled:hover:bg-ink/5"
              } disabled:cursor-default`}
              style={{ animationDelay: `${600 + i * 120}ms` }}
            >
              {o}
              {state === "right" && <Check className="size-5 shrink-0" />}
              {state === "wrong" && <Cross className="size-5 shrink-0" />}
            </button>
          );
        })}
      </div>
      {done && <p className="rise-in mt-3 font-hand text-lg text-ink-2">{step.explanation}</p>}
    </div>
  );
}

export function BoardItem({
  step,
  answerable = false,
  picked = null,
  onAnswer,
}: {
  step: BoardStep;
  answerable?: boolean;
  picked?: number | null;
  onAnswer?: (choice: number) => void;
}) {
  switch (step.kind) {
    case "heading":
      return (
        <h3 className="font-hand text-[2.1rem] font-bold leading-tight text-ink">
          <Ink text={step.text} />
        </h3>
      );
    case "points":
      return (
        <ul className="space-y-2 font-hand text-[1.45rem] leading-snug text-ink">
          {step.items.map((it, i) => (
            <li key={i} className="flex gap-3">
              <span className="ink mt-[0.55em] size-2 shrink-0 rounded-full bg-marker" style={{ ["--delay" as string]: `${i * 700}ms`, ["--write" as string]: "200ms" }} />
              <Ink text={it} delay={i * 700} />
            </li>
          ))}
        </ul>
      );
    case "quote":
      return (
        <blockquote className="rounded-lg bg-paper-2/70 px-4 py-3">
          <p className="font-hand text-[1.3rem] leading-snug text-ink">
            <Ink text={`"${step.text}"`} />
          </p>
          <footer className="mt-1 text-sm font-medium text-gold">
            From your notes{step.source ? `, ${step.source}` : ""}
          </footer>
        </blockquote>
      );
    case "example":
      return (
        <div>
          <p className="font-hand text-[1.45rem] font-bold text-marker">
            <Ink text={`e.g. ${step.title}`} />
          </p>
          <p className="mt-1 whitespace-pre-line font-hand text-[1.3rem] leading-snug text-ink">
            <Ink text={step.body} delay={500} />
          </p>
        </div>
      );
    case "check":
      return <CheckCard step={step} answerable={answerable} picked={picked} onAnswer={onAnswer} />;
    case "formula":
      return <Formula latex={step.latex} caption={step.caption} />;
    case "graph":
      return <Graph {...step} />;
    case "flow":
      return <Flow nodes={step.nodes} />;
    case "table":
      return <Table headers={step.headers} rows={step.rows} />;
  }
}

export function Board({
  title,
  counter,
  entries,
  activeKey,
  picks = {},
  onAnswer,
}: {
  title: string;
  counter?: string;
  entries: BoardEntry[];
  activeKey: string | null;
  picks?: Record<string, number>;
  onAnswer?: (key: string, choice: number) => void;
}) {
  const text = entries.filter((e) => !FIGURES.has(e.step.kind));
  const figures = entries.filter((e) => FIGURES.has(e.step.kind));
  const figure = figures[figures.length - 1];
  const scroller = useRef<HTMLDivElement>(null);

  // keep the newest item in view, above the captions
  useEffect(() => {
    const el = scroller.current;
    if (el) el.scrollTo({ top: el.scrollHeight, behavior: "smooth" });
  }, [entries.length]);

  return (
    <section
      aria-label="Board"
      className="relative flex h-full min-h-0 flex-col overflow-hidden rounded-2xl bg-paper text-ink"
    >
      <header className="flex items-baseline justify-between gap-4 border-b border-ink/15 bg-paper/90 px-6 pb-2 pt-4">
        <h2 key={title} className="ink font-hand text-[1.6rem] font-bold text-ink">
          {title}
        </h2>
        {counter && <span className="shrink-0 text-sm font-semibold text-ink-2 tabular">{counter}</span>}
      </header>
      <div
        ref={scroller}
        className={`grid min-h-0 flex-1 gap-6 overflow-y-auto px-6 pb-32 pt-5 ${figure && text.length ? "lg:grid-cols-[minmax(0,5fr)_minmax(0,6fr)]" : ""}`}
      >
        <div className={text.length ? "space-y-5" : "hidden"}>
          {text.map((e) => (
            <div key={e.key} className={e.key === activeKey ? "" : "opacity-90"}>
              {e.fromAnswer && <p className="mb-1 text-sm font-medium text-marker">From your question</p>}
              <BoardItem
                step={e.step}
                answerable={e.key === activeKey}
                picked={picks[e.key] ?? null}
                onAnswer={(c) => onAnswer?.(e.key, c)}
              />
            </div>
          ))}
        </div>
        {figure && (
          <div key={figure.key} className={`min-w-0 self-start lg:sticky lg:top-0 ${text.length ? "" : "mx-auto w-full max-w-3xl"}`}>
            {figure.fromAnswer && <p className="mb-1 text-sm font-medium text-marker">From your question</p>}
            <BoardItem step={figure.step} />
          </div>
        )}
      </div>
    </section>
  );
}
