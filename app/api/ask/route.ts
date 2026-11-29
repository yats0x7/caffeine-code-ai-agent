import { answerFromLesson, answerLive } from "@/lib/ask";
import { isLive } from "@/lib/config";
import { friendlyError, speak } from "@/lib/prepare";
import { limited, tooMany } from "@/lib/rate-limit";
import { getLesson, isLessonId } from "@/lib/store";

// Typed questions. Spoken ones go through /api/realtime instead.
export async function POST(req: Request) {
  const body = (await req.json().catch(() => null)) as
    | { lessonId?: string; stepId?: string | null; question?: string }
    | null;
  const question = body?.question?.trim().slice(0, 500);
  if (!body?.lessonId || !isLessonId(body.lessonId) || !question) {
    return Response.json({ error: "Ask a question first." }, { status: 400 });
  }
  const lesson = await getLesson(body.lessonId);
  if (!lesson) return Response.json({ error: "Lesson not found" }, { status: 404 });

  if (!isLive() || lesson.sample) {
    return Response.json(answerFromLesson(lesson, question));
  }
  if (limited(req, "ask", 60, 10 * 60_000)) return tooMany();
  try {
    const answer = await answerLive(lesson, body.stepId ?? null, question);
    // speak it in the lesson's own voice; if that fails the browser reads it instead
    const audio = await speak(answer.say).catch(() => null);
    return Response.json({
      ...answer,
      audioUrl: audio
        ? `data:audio/${audio.subarray(0, 4).toString() === "RIFF" ? "wav" : "mpeg"};base64,${audio.toString("base64")}`
        : undefined,
    });
  } catch (err) {
    return Response.json({ error: friendlyError(err) }, { status: 502 });
  }
}
