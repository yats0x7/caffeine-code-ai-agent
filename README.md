# Office Hours

Upload your notes and get a one-on-one lesson on a video call. Prof. Mug, a coffee-mug teacher, reads the notes, prepares a short lesson, then teaches it on a board while talking you through it. Raise your hand any time and ask. Three questions before the call and three after show whether it actually landed.

Built for Caffeine Code (GDG Rishihood University), EdTech track.

## How it works

1. You upload a PDF or paste text.
2. The server turns the notes into a lesson: 3 or 4 concepts, each a few board steps with a spoken line, a check question at the end, and a 3-question quiz. Every spoken line gets recorded to audio right then. Nothing is generated during the call, so the board and the voice never wait on a model.
3. You take the quiz once, cold.
4. You join the call. Prof. Mug opens full screen, then shrinks to a side tile and "presents" the board. Each step writes itself onto the board while its audio plays.
5. Hit Ask. The lesson pauses and a live voice session opens (OpenAI Realtime over WebRTC). The teacher can put a formula, graph or example on the board while answering. Hit "Back to lesson" and it picks up where it stopped.
6. The same 3 questions come back at the end, and the summary shows before against after.
7. The summary has a share link. Only whoever prepares a lesson uses a key; anyone with the link watches it free, so one teacher or one student can prepare it for the whole class.

The same notes uploaded twice don't get prepared twice. The server hashes the extracted text (ignoring case, spacing and page markers) and hands back the lesson it already made, instantly and without using the daily cap. A failed lesson is never reused. Notes that are only similar still get their own lesson, since the point is teaching from your notes, not someone else's.

No OpenAI key? A free Gemini key from Google AI Studio works too (`GEMINI_API_KEY`). Gemini writes the lesson, answers questions and records the voice. If a voice request gets refused on the free tier, that line is read out by the browser instead, so the lesson still plays. Spoken questions are heard by the browser's own speech recognition (Chrome and Edge) and answered by Gemini; the live voice session is OpenAI only.

Without any key the app still runs end to end on a bundled sample lesson (Big-O notation). Its audio was recorded with Kokoro, an open-source voice model, so the no-key demo doesn't sound robotic. Typed questions in that mode get answered from the prepared lesson.

## Run it

Node 22 or newer.

```bash
npm install
```

```bash
cp .env.example .env.local
```

Put your key in `.env.local`, then:

```bash
npm run dev
```

Open http://localhost:3000. Leave the key out to run the sample lesson only.

### Environment

| Variable | Default | What it does |
| --- | --- | --- |
| `OPENAI_API_KEY` | none | Turns on real lessons and live voice. Server side only. |
| `GEMINI_API_KEY` | none | Free key from Google AI Studio. Used when there is no OpenAI key |
| `AI_PROVIDER` | auto | Set to `gemini` to use Gemini even when an OpenAI key is set |
| `GEMINI_TEXT_MODEL` | `gemini-3.6-flash` | Writes the lesson on Gemini |
| `GEMINI_ANSWER_MODEL` | `gemini-3.5-flash-lite` | Typed and spoken answers on Gemini |
| `GEMINI_TTS_MODEL` | `gemini-3.8-flash-tts` | Records the lesson audio on Gemini |
| `GEMINI_TTS_VOICE` | `Kore` | Gemini voice name |
| `OPENAI_TEXT_MODEL` | `gpt-5.6-sol` | Writes the lesson, once per upload |
| `OPENAI_ANSWER_MODEL` | `gpt-5.6-terra` | Typed answers during the call |
| `OPENAI_TTS_MODEL` | `gpt-4o-mini-tts-2025-12-15` | Records the lesson audio |
| `OPENAI_TTS_VOICE` | `marin` | Used for recorded lessons and live answers, so the voice never changes mid-call |
| `OPENAI_REALTIME_MODEL` | `gpt-realtime-2.1` | Live questions. `gpt-realtime-2.1-mini` costs about a third as much |
| `OPENAI_TRANSCRIBE_MODEL` | `gpt-transcribe` | Captions of what the student says |
| `OFFICE_HOURS_MOCK` | unset | Set to `1` to force sample mode even with a key |
| `DAILY_LESSON_CAP` | `40` | New lessons per day across all visitors, `0` for no cap |
| `DAILY_VOICE_CAP` | `150` | Voice questions per day across all visitors |

`npm run models` lists the models your key can use (it never prints the key).

### Cost

Preparing a lesson costs cents. Live voice runs only while a question is open, and the session closes when you go back to the lesson. Set a monthly limit on the key anyway.

### Deploy

`render.yaml` sets up two Render services: the app (a normal Node server, since lessons and their audio are saved to its disk) and the landing page as a static site. On Render, New > Blueprint, pick this repo, paste the OpenAI key (or leave it blank and set `GEMINI_API_KEY`) when it asks, done.

The free plan sleeps after 15 idle minutes and wipes the disk on restart, so the first visit can take close to a minute. The searching lesson in `seed/lessons/` ships with the repo, so `/?lesson=75ee92c6203a` works on a fresh server.

## Code map

- `lib/schema.ts` has the lesson format. The board only shows fixed kinds: heading, points, formula (KaTeX), graph (math.js expression in x), flow, table, quote from the notes, example, check question.
- `lib/prepare.ts` reads the PDF, asks for the lesson as structured output, and records the audio, 4 clips at a time.
- `app/api/realtime/route.ts` creates a short-lived client secret. The browser never sees the API key.
- `lib/live-session.ts` is the WebRTC side of a question, including the `show_on_board` tool call.
- `lib/voice.ts` plays every clip and measures loudness so the teacher's mouth moves with the audio.
- `components/call/Call.tsx` is the call: a small runner that plays whatever the lesson cursor points at, plus the layout states.
- `scripts/record-sample.mts` re-records the sample lesson with Kokoro (`npm run record:sample`).

Lessons are saved to `data/lessons/<id>/` on disk. There is no database and no login. The address bar shows `/?lesson=<id>` once a lesson is made; open that link to reuse it without preparing again.

## Checks

```bash
npm run lint
```

```bash
npx tsc --noEmit
```

```bash
npm test
```

```bash
npm run build
```

## Demo script (about 2 minutes)

1. Problem, 15 s. Students get stuck on their own notes at 11 pm, and office hours are once a week.
2. Upload a real PDF of lecture notes. While it prepares, say what's happening: lesson plan, board steps and audio are all made now.
3. Take the pre-quiz and get one wrong on purpose.
4. Join. Let the intro play, then let the board draw one concept.
5. Raise your hand and ask "why is that n squared?" out loud. Point out the graph or example it adds to the board.
6. Back to the lesson, answer the check, finish the quiz. End on the summary, before against after.

Prepare the demo lesson before your slot and keep its `/?lesson=<id>` link ready, so nothing has to generate in front of the judges. Keep the sample lesson open in a second tab in case the venue wifi dies.

## Credits

- Voice for the sample lesson: [Kokoro-82M](https://huggingface.co/hexgrad/Kokoro-82M) via [kokoro-js](https://www.npmjs.com/package/kokoro-js), Apache-2.0.
- Fonts: Inter and Kalam (Google Fonts, OFL).
