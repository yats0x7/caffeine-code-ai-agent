import "server-only";

// Small in-memory limiter, enough to stop one visitor burning the OpenAI key.
// It resets on restart and isn't shared between instances, which is fine for a single server.
const hits = new Map<string, number[]>();

export function clientIp(req: Request) {
  return req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || req.headers.get("x-real-ip") || "local";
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
  return false;
}

export function tooMany() {
  return Response.json({ error: "Too many requests. Wait a few minutes and try again." }, { status: 429 });
}
