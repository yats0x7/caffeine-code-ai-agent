"use client";

import { checkGraph } from "./graph-check";
import { BoardStepSchema, normalizeStep, type BoardStep } from "./schema";
import { voice } from "./voice";

export type LiveHandlers = {
  onBoard: (item: BoardStep) => void;
  onTeacherText: (text: string) => void;
  onStudentText: (text: string) => void;
  onSpeaking: (speaking: boolean) => void;
  onError: (message: string) => void;
};

export type LiveSession = {
  stop: () => void;
  setMuted: (muted: boolean) => void;
  sendText: (text: string) => void;
};

type ServerEvent = {
  type: string;
  delta?: string;
  transcript?: string;
  name?: string;
  call_id?: string;
  arguments?: string;
  error?: { message?: string };
};

// Opens a WebRTC voice session with OpenAI using a short-lived secret from our server.
export async function startLiveSession(
  lessonId: string,
  stepId: string | null,
  h: LiveHandlers,
): Promise<LiveSession> {
  const res = await fetch("/api/realtime", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ lessonId, stepId }),
  });
  const body = (await res.json()) as { secret?: string; error?: string };
  if (!res.ok || !body.secret) throw new Error(body.error ?? "Couldn't start the voice session");

  const mic = await navigator.mediaDevices.getUserMedia({
    audio: { echoCancellation: true, noiseSuppression: true },
  });
  let pc: RTCPeerConnection;
  try {
    pc = new RTCPeerConnection();
  } catch (e) {
    mic.getTracks().forEach((t) => t.stop());
    throw e;
  }
  const out = new Audio();
  out.autoplay = true;

  let remote: MediaStream | null = null;
  pc.ontrack = (e) => {
    remote = e.streams[0];
    out.srcObject = remote;
    voice().attachStream(remote);
  };
  pc.addTrack(mic.getAudioTracks()[0], mic);

  const dc = pc.createDataChannel("oai-events");
  let teacherText = "";

  dc.onmessage = (msg) => {
    let ev: ServerEvent;
    try {
      ev = JSON.parse(msg.data);
    } catch {
      return;
    }
    switch (ev.type) {
      case "response.created":
        teacherText = "";
        break;
      case "response.output_audio_transcript.delta":
        teacherText += ev.delta ?? "";
        h.onTeacherText(teacherText);
        break;
      case "conversation.item.input_audio_transcription.completed":
        if (ev.transcript?.trim()) h.onStudentText(ev.transcript.trim());
        break;
      case "output_audio_buffer.started":
        h.onSpeaking(true);
        break;
      case "output_audio_buffer.stopped":
      case "output_audio_buffer.cleared":
        h.onSpeaking(false);
        break;
      case "response.function_call_arguments.done": {
        if (ev.name === "show_on_board" && ev.call_id) {
          let shown = false;
          try {
            const parsed = BoardStepSchema.safeParse(JSON.parse(ev.arguments ?? "{}").item);
            if (parsed.success) {
              h.onBoard(checkGraph(normalizeStep(parsed.data)));
              shown = true;
            }
          } catch {
            // bad JSON from the model: tell it, keep talking
          }
          send({
            type: "conversation.item.create",
            item: {
              type: "function_call_output",
              call_id: ev.call_id,
              output: JSON.stringify({ shown }),
            },
          });
          send({ type: "response.create" });
        }
        break;
      }
      case "error":
        h.onError(ev.error?.message ?? "The voice session hit an error");
        break;
    }
  };

  function send(event: object) {
    if (dc.readyState === "open") dc.send(JSON.stringify(event));
  }

  pc.onconnectionstatechange = () => {
    if (pc.connectionState === "failed") mic.getTracks().forEach((t) => t.stop());
    if (pc.connectionState === "failed" || pc.connectionState === "disconnected") {
      h.onError("The voice connection dropped. Type your question, or go back and ask again.");
    }
  };

  try {
    const offer = await pc.createOffer();
    await pc.setLocalDescription(offer);
    const sdp = await fetch("https://api.openai.com/v1/realtime/calls", {
      method: "POST",
      body: offer.sdp,
      headers: { Authorization: `Bearer ${body.secret}`, "Content-Type": "application/sdp" },
    });
    if (!sdp.ok) throw new Error("OpenAI didn't accept the voice connection");
    await pc.setRemoteDescription({ type: "answer", sdp: await sdp.text() });
  } catch (e) {
    // never leave the mic on after a failed connect
    mic.getTracks().forEach((t) => t.stop());
    pc.onconnectionstatechange = null;
    pc.close();
    voice().detachStream(remote);
    throw e instanceof Error ? e : new Error("Voice didn't connect");
  }

  return {
    stop() {
      pc.onconnectionstatechange = null;
      try {
        dc.close();
      } catch {}
      pc.close();
      mic.getTracks().forEach((t) => t.stop());
      out.srcObject = null;
      voice().detachStream(remote);
      h.onSpeaking(false);
    },
    setMuted(muted) {
      mic.getAudioTracks().forEach((t) => (t.enabled = !muted));
    },
    sendText(text) {
      send({
        type: "conversation.item.create",
        item: { type: "message", role: "user", content: [{ type: "input_text", text }] },
      });
      send({ type: "response.create" });
    },
  };
}
