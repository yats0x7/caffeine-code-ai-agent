import { getLesson, getStatus, isLessonId } from "@/lib/store";

export async function GET(_req: Request, ctx: RouteContext<"/api/lessons/[id]">) {
  const { id } = await ctx.params;
  if (!isLessonId(id)) return Response.json({ error: "Not found" }, { status: 404 });

  const status = await getStatus(id);
  if (!status) return Response.json({ error: "Not found" }, { status: 404 });
  if (status.state !== "ready") return Response.json({ status });

  const lesson = await getLesson(id);
  if (!lesson) return Response.json({ error: "Not found" }, { status: 404 });
  // the raw notes stay on the server
  const { notes: _notes, ...rest } = lesson;
  void _notes;
  return Response.json({ status, lesson: rest });
}
