import "server-only";
import OpenAI from "openai";
import { config } from "./config";

let client: OpenAI | null = null;
let gemini: OpenAI | null = null;

export function openai() {
  if (!config.apiKey) throw new Error("OPENAI_API_KEY is not set");
  client ??= new OpenAI({ apiKey: config.apiKey });
  return client;
}

// Gemini takes the same chat calls on its OpenAI-compatible endpoint.
export function geminiChat() {
  if (!config.geminiKey) throw new Error("GEMINI_API_KEY is not set");
  gemini ??= new OpenAI({
    apiKey: config.geminiKey,
    baseURL: "https://generativelanguage.googleapis.com/v1beta/openai/",
  });
  return gemini;
}
