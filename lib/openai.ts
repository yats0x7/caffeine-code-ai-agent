import "server-only";
import OpenAI from "openai";
import { config } from "./config";

let client: OpenAI | null = null;

export function openai() {
  if (!config.apiKey) throw new Error("OPENAI_API_KEY is not set");
  client ??= new OpenAI({ apiKey: config.apiKey });
  return client;
}
