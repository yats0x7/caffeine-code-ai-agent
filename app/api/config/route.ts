import { connection } from "next/server";
import { isLive } from "@/lib/config";

export async function GET() {
  await connection();
  return Response.json({ live: isLive() });
}
