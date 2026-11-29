import "server-only";
import { extractText, getDocumentProxy } from "unpdf";
import { zodTextFormat } from "openai/helpers/zod";
import { config } from "./config";
import { openai } from "./openai";
import { geminiJson, geminiSpeak } from "./gemini";
import { checkLessonGraphs } from "./graph-check";
import { LessonDraftSchema, fromDraft, speechSegments, type Lesson } from "./schema";
import { forgetLesson, saveAudio, saveLesson, saveStatus } from "./store";

export const MAX_NOTES_CHARS = 60_000;

export async function notesFromUpload(file: File): Promise<string> {
  const buf = new Uint8Array(await file.arrayBuffer());
  const isPdf =
    file.type === "application/pdf" || file.name.toLowerCase().endsWith(".pdf");
  if (!isPdf) return new TextDecoder().decode(buf).slice(0, MAX_NOTES_CHARS);

  const pdf = await getDocumentProxy(buf);
  const { text } = await extractText(pdf, { mergePages: false });
  return text
    .map((page, i) => `[Page ${i + 1}]\n${page.trim()}`)
    .join("\n\n")
    .slice(0, MAX_NOTES_CHARS);
}

const LESSON_INSTRUCTIONS = `You are a warm, sharp college teacher preparing a short one-on-one lesson from a student's own notes. The lesson will be spoken aloud while a board shows one item per step.

Write:
- intro: 2-3 spoken sentences. Say you read their notes and name the 3 things you'll cover.
- 3 concepts (4 at most), in teaching order. Each has 3-5 steps.
- Each step: "say" is what you speak (1-2 short sentences, under 40 words, natural speech, no markdown, no symbols that sound odd read aloud) and "board" is the one item that appears while you say it.
- Board kinds: heading, points (2-4 short items), formula (KaTeX LaTeX), graph, flow (3-6 short nodes, read left to right in pairs or a chain), table (max 5 columns, 4 rows), quote, example, check.
- Use at least one quote per lesson: copy a sentence word for word from the notes, and set source to the page like "p. 3" when the notes show [Page N] markers.
- Graphs are the most memorable thing on the board, so include at least one graph in the lesson whenever the topic has any quantity that changes: a response over time, growth, decay, a distribution, a trade-off, a relationship between two variables. Draw the idea, not exact data: for example a control system's step response as "1 - exp(-x)", an overshooting one as "1 - exp(-0.5*x)*cos(2*x)", a normal distribution as "exp(-x^2/2)/sqrt(2*pi)", supply and demand as two straight lines. Compare 2-3 curves on one graph when that shows the point (low vs high gain, before vs after). Label each curve in a few words and set xLabel and yLabel. Skip graphs only when the topic has no quantities at all.
- curves[].expr must be a math.js expression in x using + - * / ^, exp, log, log2, sqrt, sin, cos, abs, pi, e. Choose xMin and xMax so the interesting part fills the plot, and avoid ranges where the expression divides by zero or takes the log of a negative number.
- End every concept with a check step: one question, 3-4 options, the correct answerIndex (0-based) and a one-sentence spoken explanation. On a check step, "say" only asks the question out loud (for example "Quick check: ...?") and never hints at or gives the answer. The explanation is spoken after the student picks, so it must not start with "That's right" or "The correct answer is"; just explain why.
- Examples should be concrete and relatable to Indian college students. Do not invent facts that contradict the notes.
- quiz: exactly 3 multiple-choice questions with 4 options each that test the concepts. These are asked before and after the lesson, so make them answerable only if the concept was understood.
- outro: 1-2 encouraging spoken sentences.
- Match the language of the notes.`;

export async function draftLesson(notes: string) {
  if (config.provider === "gemini") {
    return geminiJson(config.geminiTextModel, LESSON_INSTRUCTIONS, `Student's notes:\n\n${notes}`, LessonDraftSchema, "lesson");
  }
  const res = await openai().responses.parse({
    model: config.textModel,
    instructions: LESSON_INSTRUCTIONS,
    input: `Student's notes:\n\n${notes}`,
    text: { format: zodTextFormat(LessonDraftSchema, "lesson") },
  });
  if (!res.output_parsed) throw new Error("The model returned no lesson");
  return res.output_parsed;
}

export async function speak(text: string) {
  if (config.provider === "gemini") return geminiSpeak(text);
  const res = await openai().audio.speech.create({
    model: config.ttsModel,
    voice: config.ttsVoice,
    input: text,
    instructions:
      "Speak like a friendly, upbeat college teacher in a one-on-one session. Clear, warm, unhurried.",
    response_format: "mp3",
  }, { timeout: 60_000, maxRetries: 1 });
  return Buffer.from(await res.arrayBuffer());
}

// Runs fn over items, `size` at a time. The first error stops every worker.
async function pool<T>(items: T[], size: number, fn: (item: T) => Promise<void>) {
  let next = 0;
  let failed = false;
  const workers = Array.from({ length: Math.min(size, items.length) }, async () => {
    while (!failed && next < items.length) {
      const item = items[next++];
      try {
        await fn(item);
      } catch (err) {
        failed = true;
        throw err;
      }
    }
  });
  const results = await Promise.allSettled(workers);
  const err = results.find((r) => r.status === "rejected");
  if (err) throw (err as PromiseRejectedResult).reason;
}

export async function prepareLesson(id: string, notes: string) {
  try {
    await saveStatus(id, { state: "preparing", stage: "Reading your notes", done: 0, total: 1 });
    const draft = await draftLesson(notes);
    const lesson: Lesson = checkLessonGraphs(fromDraft(id, draft, notes));
    if (lesson.concepts.length === 0 || lesson.quiz.length === 0) {
      throw new Error("The lesson came back empty. Try notes with more text in them.");
    }
    await saveLesson(lesson);

    const segments = speechSegments(lesson);
    let done = 0;
    await saveStatus(id, {
      state: "preparing",
      stage: "Recording the explanations",
      done,
      total: segments.length,
    });
    // Gemini's free tier can refuse voice requests; a line with no clip is read
    // out by the browser instead, so a voice failure doesn't sink the lesson there.
    const gemini = config.provider === "gemini";
    await pool(segments, gemini ? 2 : 4, async (seg) => {
      const clip = gemini ? await speak(seg.text).catch(() => null) : await speak(seg.text);
      if (clip) {
        await saveAudio(id, seg.id, clip);
        lesson.audio[seg.id] = `/api/lessons/${id}/audio/${seg.id}`;
      }
      done++;
      await saveStatus(id, {
        state: "preparing",
        stage: "Recording the explanations",
        done,
        total: segments.length,
      });
    });

    await saveLesson(lesson);
    // a lesson missing some voice clips still plays, but shouldn't be handed to the next upload
    if (Object.keys(lesson.audio).length < new Set(segments.map((s) => s.id)).size) {
      await forgetLesson(notes, id);
    }
    await saveStatus(id, { state: "ready" });
  } catch (err) {
    console.error("lesson prep failed", id, err);
    await saveStatus(id, { state: "failed", error: friendlyError(err) });
  }
}

export function friendlyError(err: unknown) {
  const status = (err as { status?: number })?.status;
  const who = config.provider === "gemini" ? "Gemini" : "OpenAI";
  const key = config.provider === "gemini" ? "GEMINI_API_KEY" : "OPENAI_API_KEY";
  const gemini = config.provider === "gemini";
  const msg = err instanceof Error ? err.message : "";
  if (status === 401 || (gemini && (status === 403 || /api key/i.test(msg)))) {
    return `The ${who} key was rejected. Check ${key}.`;
  }
  if (status === 429) {
    return gemini
      ? "Gemini's free tier limit was hit. Wait a minute and try again."
      : "OpenAI rate limit or quota hit. Wait a minute or check billing.";
  }
  if (status === 404) return "A model in the settings isn't available on this account.";
  return err instanceof Error ? err.message : "Something went wrong preparing the lesson.";
}
