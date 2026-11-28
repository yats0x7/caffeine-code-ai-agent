"use client";

// One place that plays the teacher's voice (prepared audio, browser speech, or the
// live session) and reports a 0..1 loudness the avatar's mouth can follow.

type PlayResult = "ended" | "stopped";

class Voice {
  private ctx: AudioContext | null = null;
  private analyser: AnalyserNode | null = null;
  private data: Uint8Array<ArrayBuffer> | null = null;
  private el: HTMLAudioElement | null = null;
  private elSource: MediaElementAudioSourceNode | null = null;
  private streamSource: MediaStreamAudioSourceNode | null = null;
  private liveAnalyser: AnalyserNode | null = null;
  private finish: ((r: PlayResult) => void) | null = null;
  private synthetic = 0;
  private syntheticOn = false;
  private rate = 1;
  private token = 0;

  unlock() {
    if (typeof window === "undefined") return;
    if (!this.ctx) {
      this.ctx = new AudioContext();
      this.analyser = this.ctx.createAnalyser();
      this.analyser.fftSize = 512;
      this.analyser.smoothingTimeConstant = 0.6;
      this.data = new Uint8Array(new ArrayBuffer(this.analyser.fftSize));
    }
    void this.ctx.resume();
    // ask for the voice list early; Chrome fills it in asynchronously
    if (typeof speechSynthesis !== "undefined") speechSynthesis.getVoices();
    if (!this.el) {
      this.el = new Audio();
      this.el.preload = "auto";
      this.elSource = this.ctx.createMediaElementSource(this.el);
      this.elSource.connect(this.analyser!);
      this.analyser!.connect(this.ctx.destination);
    }
  }

  setRate(rate: number) {
    this.rate = rate;
    if (this.el) this.el.playbackRate = rate;
  }

  preload(urls: string[]) {
    for (const url of urls) {
      const link = document.createElement("link");
      link.rel = "prefetch";
      link.as = "audio";
      link.href = url;
      document.head.appendChild(link);
    }
  }

  // Plays a prepared clip when there is one, otherwise reads the text with the
  // browser's own speech so the no-key demo still talks.
  play(url: string | undefined, text: string): Promise<PlayResult> {
    this.stop();
    this.unlock();
    const token = this.token;
    return new Promise((resolve) => {
      this.finish = resolve;
      if (url && this.el) {
        const el = this.el;
        // onerror and play().catch often both fire for one bad clip: fall back once
        let fellBack = false;
        const fallback = () => {
          if (fellBack) return;
          fellBack = true;
          this.speak(text, token);
        };
        el.src = url;
        el.playbackRate = this.rate;
        el.onended = () => this.done("ended", token);
        el.onerror = fallback;
        el.play().catch(fallback);
      } else {
        this.speak(text, token);
      }
    });
  }

  private speak(text: string, token: number) {
    if (token !== this.token) return;
    const started = performance.now();
    // Some browsers have no voices and "finish" instantly. Hold each line long
    // enough to read the caption so the lesson doesn't race ahead.
    const minMs = Math.max(1400, text.length * 42);
    const end = () => {
      const left = minMs - (performance.now() - started);
      if (left > 0) {
        if (token === this.token) this.syntheticOn = false;
        window.setTimeout(() => this.done("ended", token), left);
      } else this.done("ended", token);
    };
    if (typeof speechSynthesis === "undefined") {
      end();
      return;
    }
    speechSynthesis.cancel();
    const u = new SpeechSynthesisUtterance(text);
    u.voice = pickVoice();
    u.rate = 1.02 * this.rate;
    u.onstart = () => {
      if (token === this.token) this.syntheticOn = true;
    };
    u.onboundary = () => (this.synthetic = 1);
    u.onend = end;
    u.onerror = end;
    speechSynthesis.speak(u);
  }

  private done(r: PlayResult, token = this.token) {
    if (token !== this.token) return;
    this.syntheticOn = false;
    const f = this.finish;
    this.finish = null;
    f?.(r);
  }

  stop() {
    const f = this.finish;
    this.finish = null;
    this.token++;
    this.syntheticOn = false;
    f?.("stopped");
    if (this.el) {
      this.el.onended = null;
      this.el.onerror = null;
      this.el.pause();
    }
    if (typeof speechSynthesis !== "undefined") speechSynthesis.cancel();
  }

  // Live session audio arrives as a stream; we only listen to it for loudness.
  private attached: MediaStream | null = null;

  // stop listening to this stream, unless a newer one has replaced it
  detachStream(stream: MediaStream | null) {
    if (stream && this.attached === stream) this.attachStream(null);
  }

  attachStream(stream: MediaStream | null) {
    this.unlock();
    this.attached = stream;
    this.streamSource?.disconnect();
    this.streamSource = null;
    if (stream && this.ctx) {
      // its own analyser, not wired to the speakers: the <audio> element plays it
      this.liveAnalyser ??= this.ctx.createAnalyser();
      this.liveAnalyser.fftSize = 512;
      this.streamSource = this.ctx.createMediaStreamSource(stream);
      this.streamSource.connect(this.liveAnalyser);
    }
  }

  private rms(a: AnalyserNode | null) {
    if (!a || !this.data) return 0;
    a.getByteTimeDomainData(this.data);
    let sum = 0;
    for (const v of this.data) {
      const d = (v - 128) / 128;
      sum += d * d;
    }
    return Math.min(1, Math.sqrt(sum / this.data.length) * 4);
  }

  level() {
    let real = Math.max(
      this.rms(this.analyser),
      this.streamSource ? this.rms(this.liveAnalyser) : 0,
    );
    if (this.syntheticOn) {
      // browser speech can't be measured, so fake a natural flap
      this.synthetic = Math.max(0.15, this.synthetic * 0.86);
      const t = performance.now() / 90;
      real = Math.max(real, this.synthetic * (0.55 + 0.45 * Math.abs(Math.sin(t))));
    }
    return real;
  }
}

function pickVoice() {
  const voices = speechSynthesis.getVoices();
  return (
    voices.find((v) => v.lang === "en-IN") ??
    voices.find((v) => v.lang === "en-GB") ??
    voices.find((v) => v.lang.startsWith("en")) ??
    null
  );
}

let instance: Voice | null = null;
export function voice() {
  instance ??= new Voice();
  return instance;
}
