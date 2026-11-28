// Prints the OpenAI models this key can use that matter to Office Hours.
// Run: npm run models   (reads OPENAI_API_KEY from .env.local; never prints it)
import { readFileSync } from "node:fs";
import OpenAI from "openai";

const env = readFileSync(".env.local", "utf8");
const apiKey = env.match(/^OPENAI_API_KEY=(.+)$/m)?.[1]?.trim();
if (!apiKey) {
  console.error("No OPENAI_API_KEY in .env.local");
  process.exit(1);
}

const client = new OpenAI({ apiKey });
const ids: string[] = [];
for await (const m of client.models.list()) ids.push(m.id);

const groups: Record<string, RegExp> = {
  text: /^gpt-5/,
  realtime: /realtime/,
  speech: /tts/,
  transcribe: /transcribe|whisper/,
};
for (const [name, re] of Object.entries(groups)) {
  const hits = ids.filter((id) => re.test(id)).sort();
  console.log(`${name}: ${hits.join(", ") || "(none)"}`);
}
