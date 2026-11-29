import { isLessonId, isSegmentId, readAudio } from "@/lib/store";

// Safari and iOS only play media that answers byte-range requests.
export async function GET(req: Request, ctx: RouteContext<"/api/lessons/[id]/audio/[segment]">) {
  const { id, segment } = await ctx.params;
  if (!isLessonId(id) || !isSegmentId(segment)) {
    return new Response("Not found", { status: 404 });
  }
  const data = await readAudio(id, segment);
  if (!data) return new Response("Not found", { status: 404 });

  const size = data.length;
  const headers = {
    // Gemini clips are WAV, OpenAI ones MP3
    "Content-Type": data.subarray(0, 4).toString() === "RIFF" ? "audio/wav" : "audio/mpeg",
    "Accept-Ranges": "bytes",
    "Cache-Control": "private, max-age=31536000, immutable",
  };

  const range = req.headers.get("range")?.match(/^bytes=(\d*)-(\d*)$/);
  if (!range || (!range[1] && !range[2])) {
    return new Response(new Uint8Array(data), { headers: { ...headers, "Content-Length": String(size) } });
  }

  let start = range[1] ? Number(range[1]) : NaN;
  let end = range[2] ? Number(range[2]) : size - 1;
  if (Number.isNaN(start)) {
    // "bytes=-500" means the last 500 bytes
    start = Math.max(0, size - end);
    end = size - 1;
  }
  end = Math.min(end, size - 1);
  if (start > end || start >= size) {
    return new Response(null, { status: 416, headers: { "Content-Range": `bytes */${size}` } });
  }
  return new Response(new Uint8Array(data.subarray(start, end + 1)), {
    status: 206,
    headers: {
      ...headers,
      "Content-Range": `bytes ${start}-${end}/${size}`,
      "Content-Length": String(end - start + 1),
    },
  });
}
