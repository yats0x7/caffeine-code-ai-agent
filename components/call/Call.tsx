"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { startLiveSession, type LiveSession } from "@/lib/live-session";
import { stepExplainId, type BoardStep, type ClientLesson } from "@/lib/schema";
import { voice } from "@/lib/voice";
import { Board, type BoardEntry } from "../board/Board";
import { Camera, CameraOff, Captions, Hand, Mic, MicOff, PhoneEnd, Send } from "../Icons";
import { StudentTile, TeacherTile } from "../Tiles";

type Item =
  | { kind: "intro" }
  | { kind: "step"; ci: number; si: number }
  | { kind: "quiz"; qi: number }
  | { kind: "outro" };

type Caption = { who: string; text: string } | null;
type Asking = false | "connecting" | "open";

const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

function useClock() {
  const [now, setNow] = useState<Date | null>(null);
  useEffect(() => {
    const tick = () => setNow(new Date());
    tick();
    const t = setInterval(tick, 15_000);
    return () => clearInterval(t);
  }, []);
  return now?.toLocaleTimeString([], { hour: "numeric", minute: "2-digit" }) ?? "";
}

function ControlButton({
  label,
  onClick,
  active = false,
  danger = false,
  off = false,
  wide = false,
  disabled = false,
  children,
}: {
  label: string;
  onClick: () => void;
  active?: boolean;
  danger?: boolean;
  off?: boolean;
  wide?: boolean;
  disabled?: boolean;
  children: React.ReactNode;
}) {
  return (
    <button
      type="button"
      aria-label={label}
      title={label}
      aria-pressed={active}
      disabled={disabled}
      onClick={onClick}
      className={`flex h-12 items-center justify-center gap-2 rounded-full text-[1.35rem] transition-colors disabled:opacity-40 ${
        wide ? "px-5 text-base font-semibold" : "w-12"
      } ${
        danger
          ? "w-16 bg-danger text-white hover:bg-[#e2584d]"
          : active
            ? "bg-milk text-roast hover:bg-[#e6e6e6]"
            : off
              ? "bg-[#f6d5cf] text-[#7d1f12] hover:bg-[#f9e1dc]"
              : "bg-roast-3 text-milk hover:bg-roast-4"
      }`}
    >
      {children}
    </button>
  );
}

export function Call({
  lesson,
  live,
  name,
  camera,
  setCamera,
  onEnd,
}: {
  lesson: ClientLesson;
  live: boolean;
  name: string;
  camera: MediaStream | null;
  setCamera: (s: MediaStream | null) => void;
  onEnd: (post: (number | null)[]) => void;
}) {
  const timeline = useMemo<Item[]>(() => {
    const t: Item[] = [{ kind: "intro" }];
    lesson.concepts.forEach((c, ci) => c.steps.forEach((_, si) => t.push({ kind: "step", ci, si })));
    lesson.quiz.forEach((_, qi) => t.push({ kind: "quiz", qi }));
    t.push({ kind: "outro" });
    return t;
  }, [lesson]);

  const [cursor, setCursor] = useState(0);
  const [answers, setAnswers] = useState<(BoardEntry & { ci: number })[]>([]);
  const [voiceOn, setVoiceOn] = useState(false);
  const [caption, setCaption] = useState<Caption>(null);
  const [cc, setCc] = useState(true);
  const [waitingCheck, setWaitingCheck] = useState<string | null>(null);
  const [asking, setAsking] = useState<Asking>(false);
  const [askError, setAskError] = useState<string | null>(null);
  const [muted, setMuted] = useState(false);
  const [typed, setTyped] = useState("");
  const [thinking, setThinking] = useState(false);
  // without a live voice session, the browser's own speech recognition hears the question
  const [canHear] = useState(() => typeof window !== "undefined" && Boolean(speechRecognition()));
  const [listening, setListening] = useState(false);
  const hearing = useRef<SpeechRecognitionLike | null>(null);
  const [post, setPost] = useState<(number | null)[]>(() => lesson.quiz.map(() => null));
  const [picked, setPicked] = useState<number | null>(null);
  const [picks, setPicks] = useState<Record<string, number>>({});
  const session = useRef<LiveSession | null>(null);
  // bumped whenever a question ends or the call closes, so late async work can tell it's stale
  const askGen = useRef(0);
  const answerCount = useRef(0);
  const postRef = useRef(post);
  const clock = useClock();

  const item = timeline[cursor];
  const useLive = live && !lesson.sample;
  const phase = asking ? "question" : item.kind === "step" ? "presenting" : item.kind === "quiz" ? "check" : item.kind;
  const presenting = phase === "presenting" || phase === "question";
  const conceptIndex =
    item.kind === "step" ? item.ci : item.kind === "intro" ? 0 : lesson.concepts.length - 1;
  const concept = lesson.concepts[conceptIndex];
  const shownSteps = item.kind === "step" ? item.si + 1 : item.kind === "intro" ? 0 : concept.steps.length;

  // the board is derived from where the lesson is, plus anything added while answering
  const entries = useMemo<BoardEntry[]>(
    () => [
      ...concept.steps.slice(0, shownSteps).map((s) => ({ key: s.id, step: s.board })),
      ...answers.filter((a) => a.ci === conceptIndex),
    ],
    [concept, shownSteps, answers, conceptIndex],
  );

  const say = useCallback(
    (seg: string, text: string) => {
      setCaption({ who: "Prof. Mug", text });
      return voice().play(lesson.audio[seg], text);
    },
    [lesson.audio],
  );

  const next = useCallback(() => setCursor((c) => Math.min(c + 1, timeline.length - 1)), [timeline.length]);

  // the lesson runner: plays whatever the cursor points at
  useEffect(() => {
    if (asking) return;
    let cancelled = false;
    (async () => {
      if (item.kind === "intro") {
        if ((await say("intro", lesson.intro)) === "stopped" || cancelled) return;
        await sleep(400);
        if (!cancelled) next();
      } else if (item.kind === "step") {
        const step = lesson.concepts[item.ci].steps[item.si];
        if ((await say(step.id, step.say)) === "stopped" || cancelled) return;
        if (step.board.kind === "check") {
          setPicks((p) => {
            const rest = { ...p };
            delete rest[step.id];
            return rest;
          });
          setWaitingCheck(step.id);
          setCaption({ who: "Prof. Mug", text: "Pick an answer on the board." });
          return;
        }
        await sleep(450);
        if (!cancelled) next();
      } else if (item.kind === "quiz") {
        setPicked(null);
        const q = lesson.quiz[item.qi];
        await say(q.id, q.question);
      } else {
        if ((await say("outro", lesson.outro)) === "stopped" || cancelled) return;
        await sleep(600);
        if (!cancelled) onEnd(postRef.current);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [item, asking, lesson, say, next, onEnd]);

  useEffect(
    () => () => {
      voice().stop();
      hearing.current?.abort();
    },
    [],
  );
  useEffect(
    () => () => {
      askGen.current++;
      session.current?.stop();
    },
    [],
  );

  async function answerCheck(key: string, choice: number) {
    if (key !== waitingCheck || item.kind !== "step") return;
    const step = lesson.concepts[item.ci].steps[item.si];
    if (step.board.kind !== "check") return;
    const correct = choice === step.board.answerIndex;
    setPicks((p) => ({ ...p, [key]: choice }));
    setWaitingCheck(null);
    const gen = askGen.current;
    const lead = correct ? "That's right. " : "Not quite. ";
    setCaption({ who: "Prof. Mug", text: lead + step.board.explanation });
    const r = await voice().play(lesson.audio[stepExplainId(step.id)], lead + step.board.explanation);
    if (r === "ended") {
      await sleep(500);
      if (gen === askGen.current) next();
    }
  }

  function skipCheck() {
    setWaitingCheck(null);
    voice().stop();
    next();
  }

  function answerQuiz(choice: number) {
    if (item.kind !== "quiz" || picked !== null) return;
    setPicked(choice);
    const p = [...postRef.current];
    p[item.qi] = choice;
    postRef.current = p;
    setPost(p);
    voice().stop();
    setTimeout(next, 900);
  }

  function addAnswerToBoard(step: BoardStep) {
    const key = `c${conceptIndex}-ans${answerCount.current++}`;
    setAnswers((prev) => [...prev, { key, step, fromAnswer: true, ci: conceptIndex }]);
  }

  async function startAsking() {
    if (asking) return;
    voice().stop();
    setWaitingCheck(null);
    setAskError(null);
    setTyped("");
    setCaption(null);
    const gen = ++askGen.current;
    if (!useLive) {
      setAsking("open");
      if (!live && canHear) listen();
      return;
    }
    setAsking("connecting");
    try {
      const stepId = item.kind === "step" ? lesson.concepts[item.ci].steps[item.si].id : null;
      const s = await startLiveSession(lesson.id, stepId, {
        onBoard: addAnswerToBoard,
        onTeacherText: (text) => setCaption({ who: "Prof. Mug", text }),
        onStudentText: (text) => setCaption({ who: name || "You", text }),
        onSpeaking: () => {},
        onError: (m) => setAskError(m),
      });
      if (gen !== askGen.current) {
        // the student left or went back while the mic was connecting
        s.stop();
        return;
      }
      session.current = s;
      setMuted(false);
      setVoiceOn(true);
      setAsking("open");
    } catch (e) {
      if (gen !== askGen.current) return;
      setAskError(
        `${e instanceof Error ? e.message : "Voice didn't connect"}. You can type your question instead.`,
      );
      setAsking("open");
    }
  }

  function listen() {
    const Rec = speechRecognition();
    if (!Rec || hearing.current) return;
    // don't let the teacher's own voice get heard as a question
    voice().stop();
    const rec = new Rec();
    rec.lang = navigator.language || "en-IN";
    rec.interimResults = true;
    rec.onresult = (e) => {
      if (hearing.current !== rec) return;
      const r = e.results[e.results.length - 1];
      const text = r[0].transcript.trim();
      setTyped(text);
      if (r.isFinal && text) sendTyped(text);
    };
    rec.onerror = (e) => {
      if (hearing.current !== rec || e.error === "no-speech" || e.error === "aborted") return;
      setAskError(
        e.error === "not-allowed" || e.error === "service-not-allowed"
          ? "Mic is blocked. You can type your question instead."
          : "Couldn't hear that. Try again, or type your question.",
      );
    };
    rec.onend = () => {
      if (hearing.current !== rec) return;
      hearing.current = null;
      setListening(false);
    };
    hearing.current = rec;
    setListening(true);
    try {
      rec.start();
    } catch {
      hearing.current = null;
      setListening(false);
    }
  }

  function stopListening() {
    hearing.current?.abort();
    hearing.current = null;
    setListening(false);
  }

  function backToLesson() {
    stopListening();
    askGen.current++;
    session.current?.stop();
    session.current = null;
    setVoiceOn(false);
    voice().stop();
    setThinking(false);
    setAsking(false);
  }

  async function sendTyped(said?: string) {
    const q = (said ?? typed).trim();
    if (!q) return;
    setTyped("");
    setCaption({ who: name || "You", text: q });
    if (session.current) {
      session.current.sendText(q);
      return;
    }
    setThinking(true);
    const gen = askGen.current;
    try {
      const stepId = item.kind === "step" ? lesson.concepts[item.ci].steps[item.si].id : null;
      const res = await fetch("/api/ask", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ lessonId: lesson.id, stepId, question: q }),
      });
      const body = (await res.json()) as {
        say?: string;
        board?: BoardStep | null;
        clips?: string[];
        audioUrl?: string;
        error?: string;
      };
      if (!res.ok || !body.say) throw new Error(body.error ?? "No answer came back");
      if (gen !== askGen.current) return;
      if (body.board) addAnswerToBoard(body.board);
      setThinking(false);
      setCaption({ who: "Prof. Mug", text: body.say });
      const clips = (body.clips ?? []).filter((c) => lesson.audio[c]);
      if (clips.length && clips.length === body.clips?.length) {
        for (const c of clips) {
          if (gen !== askGen.current) break;
          if ((await voice().play(lesson.audio[c], body.say)) === "stopped") break;
        }
      } else {
        await voice().play(body.audioUrl, body.say);
      }
    } catch (e) {
      if (gen !== askGen.current) return;
      setThinking(false);
      setAskError(e instanceof Error ? e.message : "Couldn't get an answer");
    }
  }

  function toggleMute() {
    if (!asking) return startAsking();
    const m = !muted;
    setMuted(m);
    session.current?.setMuted(m);
  }

  async function toggleCamera() {
    if (camera) {
      camera.getTracks().forEach((t) => t.stop());
      setCamera(null);
    } else {
      try {
        setCamera(await navigator.mediaDevices.getUserMedia({ video: { width: 640, height: 360 } }));
      } catch {
        // stay off
      }
    }
  }

  function endCall() {
    backToLesson();
    voice().stop();
    onEnd(postRef.current);
  }

  const quiz = item.kind === "quiz" ? lesson.quiz[item.qi] : null;
  const pose = phase === "question" ? "listen" : presenting ? "present" : "welcome";
  const ease =
    "transition-[top,right,bottom,left,width,height,opacity,transform] duration-700 ease-[cubic-bezier(0.22,1,0.36,1)]";

  return (
    <div className="flex h-dvh flex-col overflow-hidden bg-roast text-milk">
      <header className="flex h-14 shrink-0 items-center justify-between gap-4 px-4 sm:px-6">
        <div className="flex min-w-0 items-center gap-3 text-[0.95rem]">
          <span className="tabular">{clock}</span>
          <span className="h-4 w-px bg-roast-4" aria-hidden="true" />
          <span className="truncate text-milk-2">{lesson.title}</span>
        </div>
        <div className="flex shrink-0 items-center gap-2 text-sm">
          {lesson.sample && <span className="rounded-full bg-roast-3 px-3 py-1 text-milk-2">Sample lesson</span>}
          {presenting && (
            <span className="hidden rounded-full bg-roast-3 px-3 py-1 font-medium text-milk sm:inline">
              Prof. Mug is presenting
            </span>
          )}
        </div>
      </header>

      <div className="relative mx-3 min-h-0 flex-1 sm:mx-4">
        {/* board */}
        <div
          className={`absolute inset-y-0 left-0 w-full lg:w-[calc(100%-23rem)] ${ease} ${
            presenting ? "opacity-100" : "pointer-events-none scale-[0.985] opacity-0"
          }`}
          aria-hidden={!presenting}
        >
          {concept && (
            <Board
              title={concept.title}
              counter={`Part ${conceptIndex + 1} of ${lesson.concepts.length}`}
              entries={entries}
              activeKey={waitingCheck}
              picks={picks}
              onAnswer={answerCheck}
            />
          )}
        </div>

        {/* teacher */}
        <TeacherTile
          pose={pose}
          className={`absolute z-10 ${ease} ${
            presenting
              ? "bottom-3 right-3 h-28 w-28 lg:bottom-auto lg:right-0 lg:top-0 lg:h-[13rem] lg:w-[22rem]"
              : "right-0 top-0 h-full w-full"
          }`}
        />

        {/* student */}
        <StudentTile
          name={name}
          stream={camera}
          muted={!asking || muted}
          className={`absolute z-20 ${ease} ${
            presenting
              ? "pointer-events-none right-0 top-[14rem] hidden h-[12.4rem] w-[22rem] lg:block"
              : "right-3 top-3 h-24 w-40 sm:right-4 sm:top-4 sm:h-[8.5rem] sm:w-[15rem]"
          }`}
        />

        {/* question panel */}
        {asking && (
          <section
            aria-label="Your question"
            className="rise-in absolute inset-x-0 bottom-0 z-30 flex max-h-[55%] flex-col gap-3 rounded-2xl bg-roast-2 p-4 lg:inset-x-auto lg:right-0 lg:top-[27.4rem] lg:max-h-none lg:w-[22rem]"
          >
            <div className="flex items-center justify-between gap-2">
              <h2 className="font-semibold">
                {asking === "connecting"
                  ? "Connecting your mic..."
                  : voiceOn
                    ? muted
                      ? "You're muted"
                      : "Go ahead, Prof. Mug is listening"
                    : listening
                      ? "Go ahead, Prof. Mug is listening"
                      : "Type your question"}
              </h2>
              {(listening || (voiceOn && !muted)) && (
                <span className="flex items-center gap-1.5 text-sm text-crema-2">
                  <span className="size-2 rounded-full bg-crema" />
                  Live
                </span>
              )}
            </div>
            {askError && <p role="alert" className="text-sm text-negative">{askError}</p>}
            <form
              className="flex gap-2"
              onSubmit={(e) => {
                e.preventDefault();
                stopListening();
                sendTyped();
              }}
            >
              <label htmlFor="typed" className="sr-only">
                Type a question
              </label>
              <input
                id="typed"
                value={typed}
                onChange={(e) => setTyped(e.target.value)}
                placeholder={voiceOn ? "Or type it here" : "Why is it n squared?"}
                className="min-w-0 flex-1 rounded-xl border border-roast-4 bg-roast px-3 py-2.5 text-milk placeholder:text-milk-3 focus:border-milk-2 focus:outline-none"
                autoFocus={!useLive && (live || !canHear)}
                maxLength={500}
              />
              {!live && canHear && (
                <button
                  type="button"
                  onClick={listening ? stopListening : listen}
                  disabled={thinking}
                  aria-label={listening ? "Stop listening" : "Ask out loud"}
                  aria-pressed={listening}
                  className={`flex size-11 shrink-0 items-center justify-center rounded-xl text-xl disabled:opacity-40 ${listening ? "bg-crema text-roast" : "border border-roast-4 text-milk hover:border-milk-3"}`}
                >
                  {listening ? <Mic /> : <MicOff />}
                </button>
              )}
              <button
                type="submit"
                disabled={!typed.trim() || thinking}
                aria-label="Send question"
                className="flex size-11 shrink-0 items-center justify-center rounded-xl bg-milk text-xl text-roast hover:bg-[#e6e6e6] disabled:opacity-40"
              >
                <Send />
              </button>
            </form>
            {thinking && <p className="text-sm text-milk-2">Prof. Mug is thinking...</p>}
            <button
              onClick={backToLesson}
              className="mt-auto rounded-full border border-roast-4 px-4 py-2.5 font-medium hover:border-milk-3"
            >
              Got it, back to the lesson
            </button>
          </section>
        )}

        {/* end-of-lesson check, asked face to face */}
        {quiz && (
          <section
            key={quiz.id}
            aria-label="Check question"
            className="rise-in absolute inset-x-3 bottom-4 z-30 mx-auto max-w-2xl rounded-2xl bg-roast-2 p-5 sm:inset-x-6"
          >
            <p className="text-sm font-medium text-milk-2 tabular">
              Quick check {item.kind === "quiz" ? item.qi + 1 : 0} of {lesson.quiz.length}
            </p>
            <h2 className="mt-1 text-xl font-semibold leading-snug text-balance">{quiz.question}</h2>
            <div className="mt-4 grid gap-2 sm:grid-cols-2">
              {quiz.options.map((o, oi) => (
                <button
                  key={oi}
                  onClick={() => answerQuiz(oi)}
                  disabled={picked !== null}
                  className={`rounded-xl border px-4 py-3 text-left transition-colors ${
                    picked === oi ? "border-milk bg-roast-3" : "border-roast-4 bg-roast-2 enabled:hover:border-milk-3"
                  } disabled:cursor-default`}
                >
                  {o}
                </button>
              ))}
            </div>
          </section>
        )}

        {/* captions */}
        {cc && caption && !quiz && (
          <div
            className={`pointer-events-none absolute bottom-4 z-20 flex justify-center px-4 ${ease} ${
              presenting ? "inset-x-0 bottom-3 pr-32 lg:bottom-4 lg:right-[23rem] lg:pr-4" : "inset-x-0"
            } ${asking ? "max-lg:hidden" : ""}`}
          >
            <p className="line-clamp-4 max-w-3xl rounded-xl bg-roast-2 px-4 py-2.5 text-sm leading-snug sm:text-[1.05rem] lg:line-clamp-none" aria-live="polite">
              <span className="font-semibold text-milk">{caption.who}: </span>
              {caption.text}
            </p>
          </div>
        )}

        {waitingCheck && !asking && (
          <button
            onClick={skipCheck}
            className="absolute bottom-4 left-4 z-30 rounded-full bg-roast-3 px-4 py-2 text-sm font-medium text-milk-2 hover:text-milk"
          >
            Skip this one
          </button>
        )}
      </div>

      <footer className="flex h-20 shrink-0 items-center justify-between gap-3 px-4 sm:px-6">
        <div className="hidden min-w-0 flex-1 truncate text-sm text-milk-2 md:block">
          {phase === "intro" && "Welcome"}
          {presenting && concept && `Part ${conceptIndex + 1} of ${lesson.concepts.length}: ${concept.title}`}
          {phase === "check" && "Quick check"}
          {phase === "outro" && "Wrapping up"}
        </div>
        <div className="flex items-center gap-2.5 sm:gap-3">
          <ControlButton
            label={!asking ? "Ask with your voice" : muted ? "Unmute" : "Mute"}
            onClick={toggleMute}
            off={Boolean(asking) && muted}
            disabled={phase === "check" || phase === "outro" || (Boolean(asking) && !voiceOn)}
          >
            {asking && !muted ? <Mic /> : <MicOff />}
          </ControlButton>
          <ControlButton label={camera ? "Turn off camera" : "Turn on camera"} onClick={toggleCamera} off={!camera}>
            {camera ? <Camera /> : <CameraOff />}
          </ControlButton>
          <ControlButton
            label={asking ? "Back to the lesson" : "Raise hand to ask a question"}
            onClick={asking ? backToLesson : startAsking}
            active={Boolean(asking)}
            wide
            disabled={phase === "check" || phase === "outro"}
          >
            <Hand className="size-5" />
            <span className="hidden sm:inline">{asking ? "Back to lesson" : "Ask"}</span>
          </ControlButton>
          <ControlButton label={cc ? "Turn off captions" : "Turn on captions"} onClick={() => setCc(!cc)} active={cc}>
            <Captions />
          </ControlButton>
          <ControlButton label="Leave call" onClick={endCall} danger>
            <PhoneEnd />
          </ControlButton>
        </div>
        <div className="hidden flex-1 md:block" />
      </footer>
    </div>
  );
}

type SpeechRecognitionLike = {
  lang: string;
  interimResults: boolean;
  onresult: ((e: { results: ArrayLike<{ isFinal: boolean; 0: { transcript: string } }> }) => void) | null;
  onerror: ((e: { error: string }) => void) | null;
  onend: (() => void) | null;
  start(): void;
  abort(): void;
};

function speechRecognition(): (new () => SpeechRecognitionLike) | null {
  if (typeof window === "undefined") return null;
  const w = window as unknown as Record<string, unknown>;
  return (w.SpeechRecognition ?? w.webkitSpeechRecognition ?? null) as (new () => SpeechRecognitionLike) | null;
}
