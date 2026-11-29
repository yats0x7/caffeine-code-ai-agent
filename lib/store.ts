import "server-only";
import { mkdir, readFile, writeFile, rename, rm, stat } from "node:fs/promises";
import path from "node:path";
import { createHash, randomBytes } from "node:crypto";
import { config } from "./config";
import type { Lesson, LessonStatus } from "./schema";

const ROOT = path.join(process.cwd(), "data", "lessons");
// lessons committed to the repo, so a fresh server already has the demo lesson
const SEED = path.join(process.cwd(), "seed", "lessons");
// notes hash -> lesson id, so the same notes uploaded twice reuse one lesson
const CACHE = path.join(process.cwd(), "data", "cache");
const ID_RE = /^[a-f0-9]{12}$/;
const SEG_RE = /^[a-z0-9-]{1,40}$/;

export function newLessonId() {
  return randomBytes(6).toString("hex");
}

export function isLessonId(id: string) {
  return ID_RE.test(id);
}

export function isSegmentId(id: string) {
  return SEG_RE.test(id);
}

function dir(id: string) {
  if (!isLessonId(id)) throw new Error("bad lesson id");
  return path.join(ROOT, id);
}

function seedDir(id: string) {
  dir(id);
  return path.join(SEED, id);
}

async function writeJson(file: string, value: unknown) {
  // write then rename so a reader never sees half a file
  const tmp = `${file}.${randomBytes(6).toString("hex")}.tmp`;
  await writeFile(tmp, JSON.stringify(value, null, 2));
  await rename(tmp, file);
}

async function readJson<T>(file: string): Promise<T | null> {
  try {
    return JSON.parse(await readFile(file, "utf8")) as T;
  } catch {
    return null;
  }
}

export async function saveStatus(id: string, status: LessonStatus) {
  await mkdir(dir(id), { recursive: true });
  // a failed lesson stays failed, whatever a straggling worker writes later
  if (status.state !== "failed" && (await getStatus(id))?.state === "failed") return;
  await writeJson(path.join(dir(id), "status.json"), status);
}

export async function getStatus(id: string) {
  return (
    (await readJson<LessonStatus>(path.join(dir(id), "status.json"))) ??
    readJson<LessonStatus>(path.join(seedDir(id), "status.json"))
  );
}

export async function saveLesson(lesson: Lesson) {
  await mkdir(dir(lesson.id), { recursive: true });
  await writeJson(path.join(dir(lesson.id), "lesson.json"), lesson);
}

export async function getLesson(id: string) {
  return (
    (await readJson<Lesson>(path.join(dir(id), "lesson.json"))) ??
    readJson<Lesson>(path.join(seedDir(id), "lesson.json"))
  );
}

export function audioFile(id: string, segment: string) {
  if (!isSegmentId(segment)) throw new Error("bad segment id");
  return path.join(dir(id), "audio", `${segment}.mp3`);
}

export async function saveAudio(id: string, segment: string, data: Buffer) {
  await mkdir(path.join(dir(id), "audio"), { recursive: true });
  await writeFile(audioFile(id, segment), data);
}

export async function readAudio(id: string, segment: string) {
  try {
    return await readFile(audioFile(id, segment));
  } catch {
    return readFile(path.join(seedDir(id), "audio", `${segment}.mp3`)).catch(() => null);
  }
}

function notesKey(notes: string) {
  // case is kept: n and N can mean different things in maths notes
  const norm = notes.replace(/\[Page \d+\]/g, " ").replace(/\s+/g, " ").trim();
  // keyed per provider, so switching keys doesn't serve the other provider's lesson
  return createHash("sha256").update(`${config.provider}\n${norm}`).digest("hex");
}

export async function cachedLessonFor(notes: string) {
  const hit = await readJson<{ id: string }>(path.join(CACHE, `${notesKey(notes)}.json`));
  return hit && isLessonId(hit.id) ? hit.id : null;
}

// seconds since the status last changed; prep updates it after every clip
export async function statusAge(id: string) {
  const s = await stat(path.join(dir(id), "status.json")).catch(() => null);
  return s ? (Date.now() - s.mtimeMs) / 1000 : Infinity;
}

// only if the entry still points at this lesson; a newer upload may have replaced it
export async function forgetLesson(notes: string, id: string) {
  if ((await cachedLessonFor(notes)) !== id) return;
  await rm(path.join(CACHE, `${notesKey(notes)}.json`), { force: true });
}

export async function rememberLesson(notes: string, id: string) {
  await mkdir(CACHE, { recursive: true });
  await writeJson(path.join(CACHE, `${notesKey(notes)}.json`), { id });
}
