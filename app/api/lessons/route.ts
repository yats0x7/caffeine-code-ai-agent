import { existsSync } from "node:fs";
import path from "node:path";
import { after } from "next/server";
import { isLive } from "@/lib/config";
import { MAX_NOTES_CHARS, notesFromUpload, prepareLesson } from "@/lib/prepare";
import { capReached, limited, overDailyCap, tooMany } from "@/lib/rate-limit";
import { sampleLesson } from "@/lib/sample-lesson";
import { cachedLessonFor, getStatus, newLessonId, rememberLesson, saveLesson, saveStatus, statusAge } from "@/lib/store";

export const maxDuration = 300;

const MAX_UPLOAD = 15 * 1024 * 1024;

export async function POST(req: Request) {
  if (limited(req, "create", 20, 10 * 60_000)) return tooMany();
  // refuse oversized or unsized bodies before reading them into memory
  const length = req.headers.get("content-length");
  if (!length) return Response.json({ error: "Upload size is missing." }, { status: 411 });
  if (Number(length) > MAX_UPLOAD + 64 * 1024) {
    return Response.json({ error: "That file is over 15 MB. Try a smaller PDF." }, { status: 413 });
  }
  let form: FormData;
  try {
    form = await req.formData();
  } catch {
    return Response.json({ error: "Send the notes as a form upload." }, { status: 400 });
  }

  const id = newLessonId();
  const wantsSample = form.get("sample") === "1";

  if (wantsSample || !isLive()) {
    const recorded = existsSync(path.join(process.cwd(), "public", "sample-audio", "intro.mp3"));
    await saveLesson(sampleLesson(id, recorded));
    await saveStatus(id, { state: "ready" });
    return Response.json({ id, sample: true });
  }

  const file = form.get("file");
  const pasted = String(form.get("text") ?? "").trim().slice(0, MAX_NOTES_CHARS);
  let notes = pasted;
  if (file instanceof File && file.size > 0) {
    if (file.size > MAX_UPLOAD) {
      return Response.json({ error: "That file is over 15 MB. Try a smaller PDF." }, { status: 413 });
    }
    try {
      notes = await notesFromUpload(file);
    } catch {
      return Response.json(
        { error: "Couldn't read that file. Upload a PDF or .txt, or paste the text." },
        { status: 422 },
      );
    }
  }

  if (notes.replace(/\[Page \d+\]/g, "").trim().length < 200) {
    return Response.json(
      {
        error:
          "There isn't enough text to teach from. Scanned PDFs have no text layer, so paste the notes instead.",
      },
      { status: 422 },
    );
  }

  // same notes as an earlier upload: reuse that lesson instead of making a new one
  const cachedId = await cachedLessonFor(notes);
  if (cachedId) {
    const state = (await getStatus(cachedId))?.state;
    // a "preparing" lesson that stopped moving died with a restart; make a fresh one
    const alive = state === "preparing" && (await statusAge(cachedId)) < 6 * 60;
    if (state === "ready" || alive) {
      return Response.json({ id: cachedId, sample: false, cached: true });
    }
  }

  if (limited(req, "lessons", 6, 10 * 60_000)) return tooMany();
  if (overDailyCap("lessons", "DAILY_LESSON_CAP", 40)) return capReached("Today's free lessons are used up. Try the sample lesson, or come back tomorrow.");

  await saveStatus(id, { state: "preparing", stage: "Reading your notes", done: 0, total: 1 });
  await rememberLesson(notes, id);
  after(() => prepareLesson(id, notes));
  return Response.json({ id, sample: false });
}
