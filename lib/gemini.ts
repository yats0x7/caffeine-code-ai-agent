import "server-only";
import { z } from "zod";
import { zodResponseFormat } from "openai/helpers/zod";
import { config } from "./config";
import { geminiChat } from "./openai";

// Structured output on Gemini's OpenAI-compatible endpoint. Its JSON schema support
// is a subset, so if the schema is refused we ask for plain JSON and check it here.
export async function geminiJson<T extends z.ZodType>(
  model: string,
  instructions: string,
  input: string,
  schema: T,
  name: string,
): Promise<z.infer<T>> {
  const messages = [
    { role: "system" as const, content: instructions },
    { role: "user" as const, content: input },
  ];
  try {
    const res = await geminiChat().chat.completions.parse({
      model,
      messages,
      response_format: zodResponseFormat(schema, name),
    });
    const parsed = res.choices[0]?.message.parsed;
    if (parsed) return parsed as z.infer<T>;
  } catch (err) {
    // a 400 means the schema was refused, unless it's the key
    const status = (err as { status?: number }).status;
    if (status !== 400 || /api key/i.test(err instanceof Error ? err.message : "")) throw err;
  }
  const res = await geminiChat().chat.completions.create({
    model,
    messages: [
      {
        role: "system",
        content: `${instructions}\n\nReply with JSON only, matching this JSON schema:\n${JSON.stringify(z.toJSONSchema(schema))}`,
      },
      { role: "user", content: input },
    ],
    response_format: { type: "json_object" },
  });
  const text = res.choices[0]?.message.content ?? "";
  return schema.parse(JSON.parse(text.replace(/^```(?:json)?\s*|\s*```$/g, "")));
}

// Gemini text to speech. Comes back as raw 16-bit PCM (or WAV); we always store WAV.
export async function geminiSpeak(text: string): Promise<Buffer> {
  const res = await fetch(
    `https://generativelanguage.googleapis.com/v1beta/models/${config.geminiTtsModel}:generateContent`,
    {
      method: "POST",
      headers: { "content-type": "application/json", "x-goog-api-key": config.geminiKey },
      body: JSON.stringify({
        contents: [{ parts: [{ text: `Say warmly, like a friendly college teacher: ${text}` }] }],
        generationConfig: {
          responseModalities: ["AUDIO"],
          speechConfig: { voiceConfig: { prebuiltVoiceConfig: { voiceName: config.geminiVoice } } },
        },
      }),
      signal: AbortSignal.timeout(60_000),
    },
  );
  if (!res.ok) {
    const err = new Error(`Gemini voice failed (${res.status})`) as Error & { status: number };
    err.status = res.status;
    throw err;
  }
  const body = (await res.json()) as {
    candidates?: { content?: { parts?: { inlineData?: { mimeType?: string; data?: string } }[] } }[];
  };
  const part = body.candidates?.[0]?.content?.parts?.find((p) => p.inlineData?.data)?.inlineData;
  if (!part?.data) throw new Error("Gemini returned no audio");
  const audio = Buffer.from(part.data, "base64");
  if (audio.subarray(0, 4).toString() === "RIFF") return audio;
  const rate = Number(part.mimeType?.match(/rate=(\d+)/)?.[1] ?? 24000);
  return wav(audio, rate);
}

function wav(pcm: Buffer, rate: number) {
  const h = Buffer.alloc(44);
  h.write("RIFF", 0);
  h.writeUInt32LE(36 + pcm.length, 4);
  h.write("WAVE", 8);
  h.write("fmt ", 12);
  h.writeUInt32LE(16, 16);
  h.writeUInt16LE(1, 20);
  h.writeUInt16LE(1, 22);
  h.writeUInt32LE(rate, 24);
  h.writeUInt32LE(rate * 2, 28);
  h.writeUInt16LE(2, 32);
  h.writeUInt16LE(16, 34);
  h.write("data", 36);
  h.writeUInt32LE(pcm.length, 40);
  return Buffer.concat([h, pcm]);
}
