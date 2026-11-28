import "server-only";

// Small in-memory limiter, enough to stop one visitor burning the OpenAI key.
// It resets on restart and isn't shared between instances, which is fine for a single server.
const hits = new Map<string, number[]>();

// The last x-forwarded-for hop is the one our own proxy added, so it can't be faked
// by the client the way the first one can.
export function clientIp(req: Request) {
  return req.headers.get("x-forwarded-for")?.split(",").at(-1)?.trim() || req.headers.get("x-real-ip") || "local";
}

export function limited(req: Request, bucket: string, max: number, windowMs: number) {
  const key = `${bucket}:${clientIp(req)}`;
  const now = Date.now();
  const recent = (hits.get(key) ?? []).filter((t) => now - t < windowMs);
  if (recent.length >= max) {
    hits.set(key, recent);
    return true;
  }
  recent.push(now);
  hits.set(key, recent);
  if (hits.size > 5000) {
    for (const [k, times] of hits) if (times.every((t) => now - t >= windowMs)) hits.delete(k);
  }
  return false;
}

export function tooMany() {
  return Response.json({ error: "Too many requests. Wait a few minutes and try again." }, { status: 429 });
}
