import "server-only";

// Model ids live in env so they can be swapped without code changes.
// Check them against the models your account lists.
const openaiKey = process.env.OPENAI_API_KEY ?? "";
const geminiKey = process.env.GEMINI_API_KEY ?? "";

// OpenAI when its key is set, otherwise Gemini (a free key from Google AI Studio).
// AI_PROVIDER=gemini picks Gemini even when both keys are there.
const provider: "openai" | "gemini" | "none" =
  process.env.AI_PROVIDER === "gemini" && geminiKey
    ? "gemini"
    : openaiKey
      ? "openai"
      : geminiKey
        ? "gemini"
        : "none";

export const config = {
  provider,
  apiKey: openaiKey,
  geminiKey,
  // writes the lesson once per upload: quality over speed
  textModel: process.env.OPENAI_TEXT_MODEL ?? "gpt-5.6-sol",
  // typed answers during the call: fast enough to feel live
  answerModel: process.env.OPENAI_ANSWER_MODEL ?? "gpt-5.6-terra",
  ttsModel: process.env.OPENAI_TTS_MODEL ?? "gpt-4o-mini-tts-2025-12-15",
  ttsVoice: process.env.OPENAI_TTS_VOICE ?? "marin",
  realtimeModel: process.env.OPENAI_REALTIME_MODEL ?? "gpt-realtime-2.1",
  transcribeModel: process.env.OPENAI_TRANSCRIBE_MODEL ?? "gpt-transcribe",
  geminiTextModel: process.env.GEMINI_TEXT_MODEL ?? "gemini-3.6-flash",
  geminiAnswerModel: process.env.GEMINI_ANSWER_MODEL ?? "gemini-3.5-flash-lite",
  geminiTtsModel: process.env.GEMINI_TTS_MODEL ?? "gemini-3.8-flash-tts",
  geminiVoice: process.env.GEMINI_TTS_VOICE ?? "Kore",
  // Hard stop for runaway costs while testing.
  forceMock: process.env.OFFICE_HOURS_MOCK === "1",
};

// a key is set, so real lessons can be prepared
export function isLive() {
  return config.provider !== "none" && !config.forceMock;
}

// spoken questions over a live session need OpenAI; with Gemini the browser listens
export function hasRealtime() {
  return config.provider === "openai" && !config.forceMock;
}
