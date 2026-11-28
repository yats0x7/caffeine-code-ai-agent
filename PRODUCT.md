# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

## Users

College students in any subject who are stuck on a topic from their own course notes and want a one-on-one explanation, the way they would go to a professor's office hours. Built first for Caffeine Code (GDG Rishihood University hackathon, EdTech track), where judges will watch a live demo.

## Product Purpose

Office Hours turns a student's own notes into a short one-on-one lesson. The student uploads notes, the app prepares a lesson ahead of time, then runs a video-call style session where an AI teacher presents the lesson on a board and answers spoken questions. A short quiz before and after shows whether the student actually learned it. Success is the post-quiz score going up on the student's own material.

## Positioning

Not a chat-with-your-PDF bot. The lesson is prepared from the student's notes before the call, so the board and voice stay in sync with no waiting, and the student can interrupt like a real call. Learning is measured, not assumed.

## Operating Context

- Used on a laptop in a browser, sometimes a phone. Needs mic for questions; camera is optional.
- Demoed live to hackathon judges in rooms with noise and patchy wifi. Captions and a no-key mock mode matter.
- Call flow: upload, preparing, pre-quiz, lobby, intro, presenting, question, check quiz, summary.

## Capabilities and Constraints

- OpenAI only (text, speech, realtime voice). API key stays on the server; the browser only gets short-lived realtime secrets.
- Lessons are stored on local disk, no accounts, one student per call.
- Our own call page that resembles a video call. No Google Meet name, logo or integration.
- Board shows fixed templates (steps, formula, graph, diagram, quote from notes, example, check question), not freeform AI drawing.

## Brand Commitments

- Name: Office Hours.
- Teacher: an original coffee-mug-headed professor, a still character with a moving mouth and steam. Must not resemble Boardy's box-head character.
- Event tie-in: Caffeine Code.

## Evidence on Hand

No user data, testimonials or metrics yet. Do not invent them. The bundled sample lesson is demo content, labelled as such.

## Product Principles

- The student's own notes are the source; show where an explanation came from.
- Never make the student wait on a model during the lesson.
- Prove learning with the before/after quiz, not with claims.
- The demo must survive bad wifi.

## Accessibility & Inclusion

Captions for everything the teacher says. Works keyboard-only. Questions can be typed when a mic is not available.
