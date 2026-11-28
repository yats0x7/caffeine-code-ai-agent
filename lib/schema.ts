import { z } from "zod";

// Plain unions (not discriminatedUnion) so the JSON schema comes out as anyOf,
// which OpenAI structured outputs accept.
export const BoardStepSchema = z.union([
  z.object({ kind: z.literal("heading"), text: z.string() }),
  z.object({ kind: z.literal("points"), items: z.array(z.string()) }),
  z.object({
    kind: z.literal("formula"),
    latex: z.string(),
    caption: z.string().nullable(),
  }),
  z.object({
    kind: z.literal("graph"),
    title: z.string().nullable(),
    xLabel: z.string().nullable(),
    yLabel: z.string().nullable(),
    xMin: z.number(),
    xMax: z.number(),
    curves: z.array(z.object({ expr: z.string(), label: z.string() })),
  }),
  z.object({ kind: z.literal("flow"), nodes: z.array(z.string()) }),
  z.object({
    kind: z.literal("table"),
    headers: z.array(z.string()),
    rows: z.array(z.array(z.string())),
  }),
  z.object({
    kind: z.literal("quote"),
    text: z.string(),
    source: z.string().nullable(),
  }),
  z.object({ kind: z.literal("example"), title: z.string(), body: z.string() }),
  z.object({
    kind: z.literal("check"),
    question: z.string(),
    options: z.array(z.string()),
    answerIndex: z.number().int(),
    explanation: z.string(),
  }),
]);
export type BoardStep = z.infer<typeof BoardStepSchema>;
export type BoardKind = BoardStep["kind"];

const QuizQuestionDraft = z.object({
  question: z.string(),
  options: z.array(z.string()),
  answerIndex: z.number().int(),
  explanation: z.string(),
});

// What the model writes. Ids, audio and the source text are added by us.
export const LessonDraftSchema = z.object({
  title: z.string(),
  subject: z.string(),
  intro: z.string(),
  outro: z.string(),
  concepts: z.array(
    z.object({
      title: z.string(),
      steps: z.array(z.object({ say: z.string(), board: BoardStepSchema })),
    }),
  ),
  quiz: z.array(QuizQuestionDraft),
});
export type LessonDraft = z.infer<typeof LessonDraftSchema>;

export type Step = { id: string; say: string; board: BoardStep };
export type Concept = { id: string; title: string; steps: Step[] };
export type QuizQuestion = z.infer<typeof QuizQuestionDraft> & { id: string };

export type Lesson = {
  id: string;
  title: string;
  subject: string;
  intro: string;
  outro: string;
  concepts: Concept[];
  quiz: QuizQuestion[];
  notes: string;
  sample: boolean;
  createdAt: string;
  // segment id -> url of a prepared audio file
  audio: Record<string, string>;
};

export type LessonStatus =
  | { state: "preparing"; stage: string; done: number; total: number }
  | { state: "ready" }
  | { state: "failed"; error: string };

export function stepExplainId(stepId: string) {
  return `${stepId}-explain`;
}

export function fromDraft(
  id: string,
  draft: LessonDraft,
  notes: string,
  sample = false,
): Lesson {
  return {
    id,
    title: draft.title,
    subject: draft.subject,
    intro: draft.intro,
    outro: draft.outro,
    concepts: draft.concepts.map((c, ci) => ({
      id: `c${ci}`,
      title: c.title,
      steps: c.steps.map((s, si) => ({
        id: `c${ci}-s${si}`,
        say: s.say,
        board: normalizeStep(s.board),
      })),
    })),
    quiz: draft.quiz.map((q, qi) => ({ ...q, id: `quiz-${qi}` })),
    notes,
    sample,
    createdAt: new Date().toISOString(),
    audio: {},
  };
}

// Models sometimes return an out-of-range answer index or an empty list.
export function normalizeStep(step: BoardStep): BoardStep {
  if (step.kind === "check") {
    const max = Math.max(0, step.options.length - 1);
    return { ...step, answerIndex: Math.min(Math.max(0, step.answerIndex), max) };
  }
  if (step.kind === "graph") {
    const lo = Math.min(step.xMin, step.xMax);
    const hi = Math.max(step.xMin, step.xMax);
    return { ...step, xMin: lo, xMax: hi === lo ? lo + 1 : hi };
  }
  return step;
}

// Every piece of speech in a lesson, in playback order.
export function speechSegments(lesson: Lesson): { id: string; text: string }[] {
  const out: { id: string; text: string }[] = [{ id: "intro", text: lesson.intro }];
  for (const c of lesson.concepts) {
    for (const s of c.steps) {
      out.push({ id: s.id, text: s.say });
      if (s.board.kind === "check") {
        out.push({ id: stepExplainId(s.id), text: s.board.explanation });
      }
    }
  }
  for (const q of lesson.quiz) out.push({ id: q.id, text: q.question });
  out.push({ id: "outro", text: lesson.outro });
  return out;
}

// What the browser gets: everything except the raw notes.
export type ClientLesson = Omit<Lesson, "notes">;
