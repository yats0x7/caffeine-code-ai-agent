import "server-only";
import { z } from "zod";
import { zodTextFormat } from "openai/helpers/zod";
import { config } from "./config";
import { openai } from "./openai";
import { geminiJson } from "./gemini";
import { checkGraph } from "./graph-check";
import { SAMPLE_EXTRA_LINES } from "./sample-lesson";
import { BoardStepSchema, normalizeStep, type BoardStep, type Lesson, type Step } from "./schema";

// clips: prepared audio segments to play instead of speaking the text live
export type Answer = { say: string; board: BoardStep | null; clips?: string[] };

export function findStep(lesson: Lesson, stepId: string | null) {
  for (const c of lesson.concepts) {
    const s = c.steps.find((s) => s.id === stepId);
    if (s) return { concept: c, step: s };
  }
  return null;
}

export function teacherContext(lesson: Lesson, stepId: string | null) {
  const here = findStep(lesson, stepId);
  const outline = lesson.concepts
    .map((c, i) => `${i + 1}. ${c.title}`)
    .join("\n");
  return [
    `Lesson: ${lesson.title} (${lesson.subject})`,
    `Outline:\n${outline}`,
    here
      ? `Right now we are on "${here.concept.title}". You just said: "${here.step.say}"`
      : "The lesson is just starting.",
    `The student's notes (the source of truth):\n${lesson.notes.slice(0, 20_000)}`,
  ].join("\n\n");
}

const AnswerSchema = z.object({
  say: z.string(),
  board: BoardStepSchema.nullable(),
});

export async function answerLive(lesson: Lesson, stepId: string | null, question: string) {
  const instructions = `You are the student's teacher in a one-on-one call. Answer their question in 1-3 short spoken sentences, based on their notes. If a board item would help (a formula, graph, example, points), include one; otherwise board is null. Graph expressions use math.js syntax in x.\n\n${teacherContext(lesson, stepId)}`;
  if (config.provider === "gemini") {
    const out = await geminiJson(config.geminiAnswerModel, instructions, question, AnswerSchema, "answer");
    return { say: out.say, board: out.board ? checkGraph(normalizeStep(out.board)) : null };
  }
  const res = await openai().responses.parse({
    model: config.answerModel,
    instructions,
    input: question,
    text: { format: zodTextFormat(AnswerSchema, "answer") },
  });
  const out = res.output_parsed;
  if (!out) throw new Error("No answer came back");
  return { say: out.say, board: out.board ? checkGraph(normalizeStep(out.board)) : null };
}

const STOP = new Set(
  "a an the is are was what why how do does did i you it of to in on for and or but this that with can be my me so if at as".split(" "),
);

function words(text: string) {
  return text
    .toLowerCase()
    .replace(/[^a-z0-9²\s]/g, " ")
    .split(/\s+/)
    .filter((w) => w.length > 1 && !STOP.has(w));
}

function stepText(s: Step) {
  return `${s.say} ${JSON.stringify(s.board)}`;
}

// No-key fallback: point back at the closest prepared step.
export function answerFromLesson(lesson: Lesson, question: string): Answer {
  const q = new Set(words(question));
  let best: Step | null = null;
  let bestScore = 0;
  for (const c of lesson.concepts) {
    for (const s of c.steps) {
      const score = words(stepText(s)).filter((w) => q.has(w)).length;
      if (score > bestScore) {
        best = s;
        bestScore = score;
      }
    }
  }
  if (!best) {
    return { say: SAMPLE_EXTRA_LINES["ask-outside"], board: null, clips: ["ask-outside"] };
  }
  const board = best.board.kind === "check" ? null : best.board;
  return { say: `${SAMPLE_EXTRA_LINES["ask-again"]} ${best.say}`, board, clips: ["ask-again", best.id] };
}
