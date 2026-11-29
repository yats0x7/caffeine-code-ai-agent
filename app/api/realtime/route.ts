import { z } from "zod";
import { teacherContext } from "@/lib/ask";
import { config, hasRealtime } from "@/lib/config";
import { openai } from "@/lib/openai";
import { friendlyError } from "@/lib/prepare";
import { capReached, limited, overDailyCap, tooMany } from "@/lib/rate-limit";
import { BoardStepSchema } from "@/lib/schema";
import { getLesson, isLessonId } from "@/lib/store";

const boardParams = z.toJSONSchema(z.object({ item: BoardStepSchema }));

// Hands the browser a short-lived secret for one live voice session.
// The real API key never leaves the server.
export async function POST(req: Request) {
  if (!hasRealtime()) {
    return Response.json({ error: "Live voice needs an OpenAI key." }, { status: 409 });
  }
  const body = (await req.json().catch(() => null)) as
    | { lessonId?: string; stepId?: string | null }
    | null;
  if (!body?.lessonId || !isLessonId(body.lessonId)) {
    return Response.json({ error: "Lesson not found" }, { status: 404 });
  }
  const lesson = await getLesson(body.lessonId);
  if (!lesson) return Response.json({ error: "Lesson not found" }, { status: 404 });
  // the sample lesson answers from its recordings; live voice is for real lessons only
  if (lesson.sample) {
    return Response.json({ error: "The sample lesson takes typed questions only." }, { status: 409 });
  }
  if (limited(req, "realtime", 30, 10 * 60_000)) return tooMany();
  if (overDailyCap("realtime", "DAILY_VOICE_CAP", 150)) return capReached("Voice questions are used up for today. You can still type your question.");

  const instructions = `You are the student's teacher, "Prof. Mug", in a one-on-one video call called Office Hours. The prepared lesson is paused because the student wants to ask something.

- Wait for the student to speak. Answer in 1-3 short, warm, spoken sentences, grounded in their notes. Say where in the notes it comes from when that helps.
- When a picture would help, call show_on_board with one board item (formula in KaTeX, graph with math.js expressions in x, example, points, flow or table), then keep talking about it.
- After answering, check they've got it in a few words. Don't start new topics. If they say they're fine, tell them you'll pick the lesson back up.
- Match the student's language.

${teacherContext(lesson, body.stepId ?? null)}`;

  try {
    const secret = await openai().realtime.clientSecrets.create({
      expires_after: { anchor: "created_at", seconds: 600 },
      session: {
        type: "realtime",
        model: config.realtimeModel,
        instructions,
        output_modalities: ["audio"],
        audio: {
          input: {
            turn_detection: { type: "server_vad" },
            noise_reduction: { type: "near_field" },
            transcription: { model: config.transcribeModel },
          },
          output: { voice: config.ttsVoice },
        },
        tools: [
          {
            type: "function",
            name: "show_on_board",
            description: "Put one item on the shared board while explaining.",
            parameters: boardParams,
          },
        ],
        tool_choice: "auto",
      },
    });
    return Response.json({ secret: secret.value, model: config.realtimeModel });
  } catch (err) {
    return Response.json({ error: friendlyError(err) }, { status: 502 });
  }
}
