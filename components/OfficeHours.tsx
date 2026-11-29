"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import type { ClientLesson } from "@/lib/schema";
import { voice } from "@/lib/voice";
import { Call } from "./call/Call";
import { Lobby } from "./screens/Lobby";
import { PreparingScreen } from "./screens/PreparingScreen";
import { PreQuiz } from "./screens/PreQuiz";
import { Summary } from "./screens/Summary";
import { UploadScreen } from "./screens/UploadScreen";

type Screen =
  | { name: "upload" }
  | { name: "preparing"; id: string }
  | { name: "prequiz"; lesson: ClientLesson }
  | { name: "lobby"; lesson: ClientLesson; pre: (number | null)[] }
  | { name: "call"; lesson: ClientLesson; pre: (number | null)[]; run: number }
  | { name: "summary"; lesson: ClientLesson; pre: (number | null)[]; post: (number | null)[] };

export function OfficeHours() {
  const [screen, setScreen] = useState<Screen>({ name: "upload" });
  const [live, setLive] = useState<boolean | null>(null);
  const [realtime, setRealtime] = useState(false);
  const [name, setName] = useState("");
  const [camera, setCameraState] = useState<MediaStream | null>(null);
  const cameraRef = useRef<MediaStream | null>(null);

  useEffect(() => {
    fetch("/api/config")
      .then((r) => r.json())
      .then((c: { live: boolean; realtime?: boolean }) => {
        setLive(c.live);
        setRealtime(Boolean(c.realtime));
        // /?lesson=<id> reopens a lesson that was prepared earlier
        const id = new URLSearchParams(window.location.search).get("lesson");
        if (id && /^[a-f0-9]{12}$/.test(id)) setScreen({ name: "preparing", id });
      })
      .catch(() => setLive(false));
  }, []);

  const setCamera = useCallback((s: MediaStream | null) => {
    cameraRef.current = s;
    setCameraState(s);
  }, []);

  // camera stays on only while you're in the lobby or the call
  const stopCamera = useCallback(() => {
    cameraRef.current?.getTracks().forEach((t) => t.stop());
    setCamera(null);
  }, [setCamera]);

  const onReady = useCallback((lesson: ClientLesson) => setScreen({ name: "prequiz", lesson }), []);

  const onEnd = useCallback(
    (post: (number | null)[]) => {
      stopCamera();
      setScreen((s) => (s.name === "call" ? { name: "summary", lesson: s.lesson, pre: s.pre, post } : s));
    },
    [stopCamera],
  );

  switch (screen.name) {
    case "upload":
      return (
        <UploadScreen
          live={live}
          onCreated={(id) => {
            window.history.replaceState(null, "", `/?lesson=${id}`);
            setScreen({ name: "preparing", id });
          }}
        />
      );
    case "preparing":
      return (
        <PreparingScreen id={screen.id} onReady={onReady} onBack={() => setScreen({ name: "upload" })} />
      );
    case "prequiz":
      return (
        <PreQuiz
          lesson={screen.lesson}
          onDone={(pre) => setScreen({ name: "lobby", lesson: screen.lesson, pre })}
        />
      );
    case "lobby":
      return (
        <Lobby
          lesson={screen.lesson}
          name={name}
          setName={setName}
          camera={camera}
          setCamera={setCamera}
          onJoin={() => {
            // the click is what lets the browser play sound
            voice().unlock();
            voice().preload(Object.values(screen.lesson.audio));
            setScreen({ name: "call", lesson: screen.lesson, pre: screen.pre, run: Date.now() });
          }}
        />
      );
    case "call":
      return (
        <Call
          key={screen.run}
          lesson={screen.lesson}
          live={realtime}
          name={name}
          camera={camera}
          setCamera={setCamera}
          onEnd={onEnd}
        />
      );
    case "summary":
      return (
        <Summary
          lesson={screen.lesson}
          pre={screen.pre}
          post={screen.post}
          onReplay={() => setScreen({ name: "lobby", lesson: screen.lesson, pre: screen.pre })}
          onNew={() => {
            window.history.replaceState(null, "", "/");
            setScreen({ name: "upload" });
          }}
        />
      );
  }
}
