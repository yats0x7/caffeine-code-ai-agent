// Records the sample lesson with Kokoro (open-source TTS, runs locally) so the
// no-key demo sounds natural instead of using the browser's robotic voice.
// Run: npm run record:sample   (first run downloads the model, about 330 MB)
import { execFileSync } from "node:child_process";
import { mkdirSync, rmSync } from "node:fs";
import path from "node:path";
import { KokoroTTS } from "kokoro-js";
import { SAMPLE_EXTRA_LINES, sampleLesson } from "../lib/sample-lesson";
import { speechSegments } from "../lib/schema";

const VOICE = process.env.SAMPLE_VOICE ?? "af_heart";
const out = path.join(process.cwd(), "public", "sample-audio");
mkdirSync(out, { recursive: true });

const lesson = sampleLesson("000000000000");
const segments = [
  ...speechSegments(lesson),
  ...Object.entries(SAMPLE_EXTRA_LINES).map(([id, text]) => ({ id, text })),
];

const tts = await KokoroTTS.from_pretrained("onnx-community/Kokoro-82M-v1.0-ONNX", {
  dtype: "fp32",
  device: "cpu",
});

for (const seg of segments) {
  const wav = path.join(out, `${seg.id}.wav`);
  const mp3 = path.join(out, `${seg.id}.mp3`);
  const audio = await tts.generate(seg.text, { voice: VOICE as "af_heart" });
  await audio.save(wav);
  execFileSync("ffmpeg", ["-y", "-loglevel", "error", "-i", wav, "-codec:a", "libmp3lame", "-b:a", "64k", mp3]);
  rmSync(wav);
  console.log("recorded", seg.id);
}
console.log(`done: ${segments.length} clips in public/sample-audio with voice ${VOICE}`);
