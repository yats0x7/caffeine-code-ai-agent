import "server-only";

// Model ids live in env so they can be swapped without code changes.
// Check them against the models your OpenAI account lists.
export const config = {
  apiKey: process.env.OPENAI_API_KEY ?? "",
  // writes the lesson once per upload: quality over speed
  textModel: process.env.OPENAI_TEXT_MODEL ?? "gpt-5.6-sol",
  // typed answers during the call: fast enough to feel live
  answerModel: process.env.OPENAI_ANSWER_MODEL ?? "gpt-5.6-terra",
  ttsModel: process.env.OPENAI_TTS_MODEL ?? "gpt-4o-mini-tts-2025-12-15",
  ttsVoice: process.env.OPENAI_TTS_VOICE ?? "marin",
  realtimeModel: process.env.OPENAI_REALTIME_MODEL ?? "gpt-realtime-2.1",
  transcribeModel: process.env.OPENAI_TRANSCRIBE_MODEL ?? "gpt-transcribe",
  // Hard stop for runaway costs while testing.
  forceMock: process.env.OFFICE_HOURS_MOCK === "1",
};

export function isLive() {
  return Boolean(config.apiKey) && !config.forceMock;
}
