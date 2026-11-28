import { isLessonId, isSegmentId, readAudio } from "@/lib/store";

export async function GET(
  _req: Request,
  ctx: RouteContext<"/api/lessons/[id]/audio/[segment]">,
) {
  const { id, segment } = await ctx.params;
  if (!isLessonId(id) || !isSegmentId(segment)) {
    return new Response("Not found", { status: 404 });
  }
  const data = await readAudio(id, segment);
  if (!data) return new Response("Not found", { status: 404 });
  return new Response(new Uint8Array(data), {
    headers: {
      "Content-Type": "audio/mpeg",
      "Cache-Control": "private, max-age=31536000, immutable",
    },
  });
}
