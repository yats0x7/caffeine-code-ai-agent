import { compile } from "mathjs";
import type { BoardStep, Lesson } from "./schema";

// True when the expression gives finite numbers for most of the x range.
export function curveWorks(expr: string, xMin: number, xMax: number) {
  try {
    const code = compile(expr);
    let ok = 0;
    for (let i = 0; i <= 20; i++) {
      const x = xMin + ((xMax - xMin) * i) / 20;
      const y = Number(code.evaluate({ x }));
      if (Number.isFinite(y)) ok++;
    }
    return ok >= 15;
  } catch {
    return false;
  }
}

// Drops curves the board can't draw. A graph with none left becomes its title,
// so the step still has something to show while the teacher talks.
export function checkGraph(step: BoardStep): BoardStep {
  if (step.kind !== "graph") return step;
  const curves = step.curves.filter((c) => curveWorks(c.expr, step.xMin, step.xMax));
  if (curves.length) return { ...step, curves };
  return { kind: "heading", text: step.title ?? "Graph" };
}

export function checkLessonGraphs(lesson: Lesson): Lesson {
  for (const c of lesson.concepts) for (const s of c.steps) s.board = checkGraph(s.board);
  return lesson;
}
