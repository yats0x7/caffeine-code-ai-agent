import { connection } from "next/server";
import { hasRealtime, isLive } from "@/lib/config";

export async function GET() {
  await connection();
  return Response.json({ live: isLive(), realtime: hasRealtime() });
}
