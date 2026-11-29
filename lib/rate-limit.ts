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

// One cap for everybody, so a public link can't run up the OpenAI bill.
// Set DAILY_LESSON_CAP / DAILY_VOICE_CAP to change it, 0 turns it off.
const daily = new Map<string, { day: string; count: number }>();

export function overDailyCap(bucket: string, envName: string, fallback: number) {
  const max = Number(process.env[envName] ?? fallback);
  if (!max) return false;
  const day = new Date().toISOString().slice(0, 10);
  const cur = daily.get(bucket);
  const count = cur?.day === day ? cur.count : 0;
  if (count >= max) return true;
  daily.set(bucket, { day, count: count + 1 });
  return false;
}

export function capReached(error: string) {
  return Response.json({ error }, { status: 429 });
}
