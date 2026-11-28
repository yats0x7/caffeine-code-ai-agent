import { answerFromLesson, answerLive } from "@/lib/ask";
import { isLive } from "@/lib/config";
import { friendlyError } from "@/lib/prepare";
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
    return Response.json(await answerLive(lesson, body.stepId ?? null, question));
  } catch (err) {
    return Response.json({ error: friendlyError(err) }, { status: 502 });
  }
}
