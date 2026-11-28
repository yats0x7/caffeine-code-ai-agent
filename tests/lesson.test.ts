import { describe, expect, it } from "vitest";
import { z } from "zod";
import { answerFromLesson } from "@/lib/ask";
import { SAMPLE_EXTRA_LINES, sampleLesson } from "@/lib/sample-lesson";
import { BoardStepSchema, LessonDraftSchema, normalizeStep, speechSegments } from "@/lib/schema";

describe("sample lesson", () => {
  const lesson = sampleLesson("abcdefabcdef", true);

  it("has a check at the end of every concept and a 3-question quiz", () => {
    for (const c of lesson.concepts) expect(c.steps.at(-1)?.board.kind).toBe("check");
    expect(lesson.quiz).toHaveLength(3);
    for (const q of lesson.quiz) expect(q.answerIndex).toBeLessThan(q.options.length);
  });

  it("gives every spoken segment a unique id and an audio clip", () => {
    const ids = speechSegments(lesson).map((s) => s.id);
    expect(new Set(ids).size).toBe(ids.length);
    for (const id of [...ids, ...Object.keys(SAMPLE_EXTRA_LINES)]) {
      expect(lesson.audio[id]).toBe(`/sample-audio/${id}.mp3`);
    }
  });

  it("every board step parses against the schema", () => {
    for (const c of lesson.concepts) for (const s of c.steps) expect(BoardStepSchema.safeParse(s.board).success).toBe(true);
  });
});

describe("normalizeStep", () => {
  it("clamps a check answer that points past the options", () => {
    const s = normalizeStep({ kind: "check", question: "q", options: ["a", "b"], answerIndex: 5, explanation: "e" });
    expect(s.kind === "check" && s.answerIndex).toBe(1);
  });

  it("fixes a graph with its x range backwards or empty", () => {
    const s = normalizeStep({ kind: "graph", title: null, xLabel: null, yLabel: null, xMin: 5, xMax: 5, curves: [] });
    expect(s.kind === "graph" && [s.xMin, s.xMax]).toEqual([5, 6]);
  });
});

describe("answerFromLesson (no-key answers)", () => {
  const lesson = sampleLesson("abcdefabcdef", true);

  it("points a nested-loop question at the nested-loop example", () => {
    const a = answerFromLesson(lesson, "why is a loop inside a loop n squared?");
    expect(a.clips?.[0]).toBe("ask-again");
    expect(a.board?.kind).not.toBe("check");
    expect(a.say.toLowerCase()).toContain("loop");
  });

  it("admits when the question is outside the notes", () => {
    const a = answerFromLesson(lesson, "what is photosynthesis");
    expect(a.clips).toEqual(["ask-outside"]);
    expect(a.board).toBeNull();
  });
});

describe("structured output schema", () => {
  it("converts to JSON schema with anyOf, not oneOf, for the board union", () => {
    const json = JSON.stringify(z.toJSONSchema(LessonDraftSchema));
    expect(json).toContain("anyOf");
    expect(json).not.toContain("oneOf");
  });
});

describe("graph check", () => {
  it("keeps curves that evaluate and drops ones that don't", async () => {
    const { checkGraph } = await import("@/lib/graph-check");
    const s = checkGraph({
      kind: "graph", title: "Step response", xLabel: "t", yLabel: "speed", xMin: 0, xMax: 10,
      curves: [
        { expr: "1 - exp(-x)", label: "first order" },
        { expr: "1 - exp(-0.5*x)*cos(2*x)", label: "overshoot" },
        { expr: "log(x - 20)", label: "broken" },
        { expr: "x +* 2", label: "syntax" },
      ],
    });
    expect(s.kind === "graph" && s.curves.map((c) => c.label)).toEqual(["first order", "overshoot"]);
  });

  it("turns a graph with nothing drawable into its title", async () => {
    const { checkGraph } = await import("@/lib/graph-check");
    const s = checkGraph({ kind: "graph", title: "Oops", xLabel: null, yLabel: null, xMin: 0, xMax: 1, curves: [{ expr: "y", label: "y" }] });
    expect(s).toEqual({ kind: "heading", text: "Oops" });
  });
});
