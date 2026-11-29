import "server-only";
import { mkdir, readFile, writeFile, rename } from "node:fs/promises";
import path from "node:path";
import { randomBytes } from "node:crypto";
import type { Lesson, LessonStatus } from "./schema";

const ROOT = path.join(process.cwd(), "data", "lessons");
// lessons committed to the repo, so a fresh server already has the demo lesson
const SEED = path.join(process.cwd(), "seed", "lessons");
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
