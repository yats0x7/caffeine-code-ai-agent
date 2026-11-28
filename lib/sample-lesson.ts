import { fromDraft, speechSegments, type Lesson, type LessonDraft } from "./schema";

// Demo content used when no OpenAI key is set, and as the "try a sample" option.
export const SAMPLE_NOTES = `Sample notes: Data Structures and Algorithms, Week 3. Big-O notation.

Big-O describes how the number of steps an algorithm takes grows as the input size n grows. We ignore constants and smaller terms because for large n only the fastest-growing term matters.

Common classes: O(1) constant, O(log n) logarithmic, O(n) linear, O(n log n) linearithmic, O(n^2) quadratic.

Linear search checks each element once, so it is O(n). Binary search halves the search space each time, so it is O(log n), but it needs a sorted array.

A loop that runs n times is O(n). A loop inside another loop, both running n times, is O(n^2). Two loops one after the other are O(n) + O(n) = O(n).

Merge sort is O(n log n). Bubble sort is O(n^2).`;

const draft: LessonDraft = {
  title: "Big-O: how algorithms grow",
  subject: "Data Structures and Algorithms",
  intro:
    "Hi! I went through your week three notes on Big-O. We'll do three things: what Big-O actually measures, the growth rates you'll see again and again, and how to read Big-O straight off a piece of code. Stop me any time with a question.",
  outro:
    "Nice work. You went from guessing to reading Big-O off the code. If anything still feels shaky, upload the next set of notes and we'll go again.",
  concepts: [
    {
      title: "What Big-O measures",
      steps: [
        {
          say: "Big-O isn't about seconds. It's about how the number of steps grows when the input gets bigger.",
          board: { kind: "heading", text: "Big-O = how steps grow as n grows" },
        },
        {
          say: "Your notes put it like this.",
          board: {
            kind: "quote",
            text: "Big-O describes how the number of steps an algorithm takes grows as the input size n grows.",
            source: "Week 3 notes",
          },
        },
        {
          say: "Picture an attendance sheet with sixty names. To find yours, the worst case is reading all sixty. Double the class, and the work doubles too. That's linear, O of n.",
          board: {
            kind: "example",
            title: "Finding your name on the sheet",
            body: "60 names, worst case 60 checks. 120 names, 120 checks. Work grows in step with n, so it's O(n).",
          },
        },
        {
          say: "Two rules make this easy. Drop the constants, and keep only the fastest-growing term.",
          board: {
            kind: "points",
            items: [
              "Drop constants: 3n becomes n",
              "Keep the biggest term: n² + n becomes n²",
              "Care about large n, not tiny inputs",
            ],
          },
        },
        {
          say: "Quick check. If an algorithm takes three n plus five steps, what's its Big-O?",
          board: {
            kind: "check",
            question: "An algorithm takes 3n + 5 steps. What is its Big-O?",
            options: ["O(3n + 5)", "O(n)", "O(5)", "O(n²)"],
            answerIndex: 1,
            explanation:
              "It's O of n. We drop the three and the plus five, because for big inputs only the n part matters.",
          },
        },
      ],
    },
    {
      title: "The growth rates you'll keep seeing",
      steps: [
        {
          say: "Here are three classes side by side. Watch how fast n squared runs away from the others.",
          board: {
            kind: "graph",
            title: "Steps as input grows",
            xLabel: "input size n",
            yLabel: "steps",
            xMin: 1,
            xMax: 20,
            curves: [
              { expr: "x", label: "O(n)" },
              { expr: "x * log2(x)", label: "O(n log n)" },
              { expr: "x^2", label: "O(n²)" },
            ],
          },
        },
        {
          say: "With real numbers it's even clearer. At a thousand items, n squared is a million steps, while n log n is about ten thousand.",
          board: {
            kind: "table",
            headers: ["n", "O(log n)", "O(n)", "O(n log n)", "O(n²)"],
            rows: [
              ["10", "3", "10", "33", "100"],
              ["100", "7", "100", "664", "10,000"],
              ["1,000", "10", "1,000", "9,966", "1,000,000"],
            ],
          },
        },
        {
          say: "Binary search is the classic log n example. Each step throws away half of what's left, so a thousand items take about ten checks.",
          board: {
            kind: "formula",
            latex: "\\log_2(1000) \\approx 10",
            caption: "Binary search on 1,000 sorted items: about 10 checks",
          },
        },
        {
          say: "Which one would you rather run on a million items: bubble sort or merge sort?",
          board: {
            kind: "check",
            question: "You need to sort 1,000,000 items. Which is faster as n grows?",
            options: ["Bubble sort, O(n²)", "Merge sort, O(n log n)", "They grow the same"],
            answerIndex: 1,
            explanation:
              "Merge sort. n log n grows far slower than n squared, so on a million items it wins by a huge margin.",
          },
        },
      ],
    },
    {
      title: "Reading Big-O off the code",
      steps: [
        {
          say: "Now the useful bit: looking at code and saying its Big-O. Count the loops, and see how they're arranged.",
          board: {
            kind: "flow",
            nodes: ["One loop over n", "O(n)", "Loop inside a loop", "O(n²)", "Loops one after another", "O(n) + O(n) = O(n)"],
          },
        },
        {
          say: "Say you compare every student with every other student to find duplicates. That's a loop inside a loop, so it's n squared.",
          board: {
            kind: "example",
            title: "Finding duplicate roll numbers",
            body: "for each student a:\n  for each student b:\n    if a and b match, flag it\nn × n comparisons, so O(n²).",
          },
        },
        {
          say: "Last one before the quiz. Two separate loops over the list, one after the other. What's the Big-O?",
          board: {
            kind: "check",
            question: "Two loops over the same list, one after the other. Big-O?",
            options: ["O(n²)", "O(2n)", "O(n)", "O(log n)"],
            answerIndex: 2,
            explanation:
              "O of n. Two loops in a row add up to two n, and we drop the constant. Only nested loops multiply.",
          },
        },
      ],
    },
  ],
  quiz: [
    {
      question: "What does Big-O describe?",
      options: [
        "The exact running time in seconds",
        "How the number of steps grows as input grows",
        "How much memory a computer has",
        "How many lines of code a program has",
      ],
      answerIndex: 1,
      explanation: "Big-O is about growth: how steps scale as n gets larger.",
    },
    {
      question: "A loop over n items with another loop over n items inside it is:",
      options: ["O(n)", "O(2n)", "O(n²)", "O(log n)"],
      answerIndex: 2,
      explanation: "Nested loops multiply: n times n is n².",
    },
    {
      question: "Binary search on a sorted array is:",
      options: ["O(1)", "O(log n)", "O(n)", "O(n log n)"],
      answerIndex: 1,
      explanation: "It halves the search space each step, so it's O(log n).",
    },
  ],
};

// Extra lines the no-key demo uses when answering a typed question.
export const SAMPLE_EXTRA_LINES = {
  "ask-again": "Good question. Let's look at this part again.",
  "ask-outside": "Good question. That's a bit outside these notes, so let's keep going and come back to it if it's still unclear.",
};

// Pre-recorded clips live in public/sample-audio (see scripts/record-sample.mts).
export function sampleLesson(id: string, withAudio = false): Lesson {
  const lesson = fromDraft(id, draft, SAMPLE_NOTES, true);
  if (withAudio) {
    for (const seg of [...speechSegments(lesson).map((s) => s.id), ...Object.keys(SAMPLE_EXTRA_LINES)]) {
      lesson.audio[seg] = `/sample-audio/${seg}.mp3`;
    }
  }
  return lesson;
}
