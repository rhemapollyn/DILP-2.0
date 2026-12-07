import type { Lesson, TrackMeta } from "../types/learner";
import { apiUrl } from "./apiBase";

export interface TutorContext {
  track: TrackMeta;
  lesson: Lesson;
  moduleTitle?: string;
  weekTheme: string;
  resources: { label: string; url: string; note: string }[];
}

export interface TutorMessage {
  role: "learner" | "tutor";
  text: string;
  source?: "ai" | "offline";
}

export interface TutorReply {
  answer: string;
  source: "ai" | "offline";
}

/** Flattens the lesson's own material so both the AI and the fallback can use it. */
export function lessonMaterial(lesson: Lesson): string[] {
  const parts: string[] = [];
  for (const block of lesson.blocks) {
    if (block.type === "text") {
      parts.push([block.heading, block.body].filter(Boolean).join(". "));
    } else if (block.type === "callout") {
      parts.push(`${block.title}. ${block.body}`);
    } else if (block.type === "quiz") {
      parts.push(
        `Question: ${block.question.prompt} Options: ${block.question.options.join("; ")}. Why: ${block.question.explanation}`,
      );
    } else if (block.type === "code") {
      parts.push(`Code (${block.filename}): ${block.code.slice(0, 1200)}${block.caption ? ` — ${block.caption}` : ""}`);
    } else if (block.type === "video") {
      parts.push(`Video: ${block.title} (${block.channel}). ${block.description ?? block.note}`);
    } else if (block.type === "diagram") {
      parts.push(`Diagram: ${block.title}. ${block.caption}`);
    } else if (block.type === "reflect") {
      parts.push(`Reflection prompt: ${block.prompt}`);
    } else if (block.type === "download") {
      parts.push(`Downloadable: ${block.name} — ${block.note}`);
    }
  }
  return parts;
}

const STOP_WORDS = new Set([
  "the", "and", "for", "with", "that", "this", "what", "when", "where", "which", "how", "why",
  "does", "have", "from", "your", "you", "can", "could", "would", "should", "about", "into",
  "please", "help", "explain", "mean", "means", "give", "need", "want", "make", "using", "use",
]);

function keywords(text: string): string[] {
  return text
    .toLowerCase()
    .split(/[^a-z0-9+#./-]+/)
    .filter((word) => word.length > 3 && !STOP_WORDS.has(word));
}

const ASSESSMENT_PATTERNS = [
  /(give|show|tell).{0,20}(answer|answers).{0,20}(assessment|quiz|test|exam)/i,
  /answer(s)? to (the|this) (assessment|quiz|test)/i,
  /what (is|are) the answers/i,
];

/**
 * Honest, lesson-grounded answer used when the AI service is unreachable.
 * It quotes the lesson's own material and never invents course facts.
 */
export function offlineAnswer(context: TutorContext, question: string, deep = false): string {
  if (ASSESSMENT_PATTERNS.some((pattern) => pattern.test(question))) {
    return "I cannot hand you assessment answers — that would break the pass-mark rules. I can explain the concept, point to the part of this lesson that covers it, or help you check your reasoning step by step.";
  }

  const material = lessonMaterial(context.lesson);
  const wanted = keywords(question);
  const scored = material
    .map((paragraph, index) => {
      const lower = paragraph.toLowerCase();
      const score = wanted.reduce((total, word) => total + (lower.includes(word) ? 1 : 0), 0);
      return { paragraph, index, score };
    })
    .sort((left, right) => right.score - left.score || left.index - right.index);

  const best = scored[0]?.score ? scored[0].paragraph : material[0];
  const second = scored[1]?.score ? scored[1].paragraph : undefined;

  const asksForHint = /hint|stuck|try it|practical|exercise|error|fail|bug/i.test(question);
  const asksForResources = /resource|reading|video|learn more|revise|revision/i.test(question);

  if (asksForResources) {
    const resources = context.resources
      .slice(0, 3)
      .map((resource) => `• ${resource.label} — ${resource.note} (${resource.url})`)
      .join("\n");
    return `For this lesson (“${context.lesson.title}”), revise using:\n${resources}\n\nStart with the lesson objective: ${context.lesson.objective}\n\nI am answering offline right now; these links come from your track's own resource list.`;
  }

  const hint = asksForHint
    ? `\n\nNext step for the practical: re-read the lesson objective (“${context.lesson.objective}”), then describe in one sentence what your current attempt does and where it stops matching that objective.`
    : "";

  const extra = deep
    ? material
        .filter((paragraph) => paragraph !== best && paragraph !== second)
        .slice(0, 2)
        .map((paragraph) => `\n\nMore from this lesson:\n\n“${paragraph}”`)
        .join("")
    : "";

  const deepPlan = deep
    ? `\n\nA deeper worked approach:\n1. State the objective in your own words: ${context.lesson.objective}\n2. Identify the smallest example in this lesson that shows it working.\n3. Change one thing at a time and predict the outcome before you run it.\n4. When it breaks, read the first error line and map it back to the lesson section above.`
    : "";

  return `This lesson (“${context.lesson.title}”, week ${context.lesson.weekNumber}, ${context.moduleTitle ?? "module"}) says:\n\n“${best}”${
    second ? `\n\nIt also covers:\n\n“${second}”` : ""
  }${extra}${deepPlan}${hint}\n\nI am answering from the lesson material offline because the AI service is not reachable. No assessment answers are given.`;
}

interface AskInput {
  context: TutorContext;
  message: string;
  history: TutorMessage[];
  /** A store-purchased deep-dive session: a longer, worked explanation. */
  deep?: boolean;
}

/** Asks the backend tutor, falling back to the lesson-grounded answer. */
export async function askTutor({ context, message, history, deep = false }: AskInput): Promise<TutorReply> {
  const body = {
    track: context.track.name,
    track_id: context.track.id,
    week: context.lesson.weekNumber,
    module: context.moduleTitle ?? "",
    week_theme: context.weekTheme,
    lesson_title: context.lesson.title,
    lesson_objective: context.lesson.objective,
    lesson_material: lessonMaterial(context.lesson).join("\n\n").slice(0, 6000),
    resources: context.resources.map((resource) => `${resource.label} — ${resource.url}`),
    message: deep
      ? `${message}\n\nGive a deeper worked explanation with one concrete example, step by step. Do not reveal assessment answers.`
      : message,
    depth: deep ? "deep" : "normal",
    history: history.slice(-8).map((item) => ({ role: item.role, text: item.text })),
  };

  try {
    const controller = new AbortController();
    const timeout = window.setTimeout(() => controller.abort(), 15_000);
    const response = await fetch(apiUrl("/api/v1/tutor"), {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
      signal: controller.signal,
    });
    window.clearTimeout(timeout);
    if (!response.ok) throw new Error(`Tutor responded ${response.status}`);
    const data = (await response.json()) as { answer?: string };
    if (!data.answer) throw new Error("Empty tutor answer");
    return { answer: data.answer, source: "ai" };
  } catch {
    return { answer: offlineAnswer(context, message, deep), source: "offline" };
  }
}
