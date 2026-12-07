import type { Lesson, QuizQuestion, Week } from "../types/learner";
import type { TrackId } from "../types/landing";
import { getWeeks } from "../data/curriculum";
import { getTeachGuide } from "../data/teaching";

/**
 * The programmed course assistant.
 *
 * It answers only from the course that is actually in this application: lesson
 * objectives, taught explanations, terminology, worked examples and the lesson
 * knowledge checks. There is no external model, no API key and no invented
 * curriculum — when the material does not contain an answer, it says so.
 */

export type AssistantAction =
  | "explain"
  | "define"
  | "example"
  | "summarise"
  | "revision"
  | "test";

export interface AssistantArticle {
  id: string;
  trackId: TrackId;
  week: number;
  moduleTitle: string;
  lessonTitle: string;
  lessonId: string;
  objective: string;
  paragraphs: string[];
  terms: { term: string; meaning: string }[];
  example?: { filename: string; code: string };
  quiz?: QuizQuestion;
}

export interface AssistantReply {
  text: string;
  /** The lesson the answer came from, when one matched. */
  lessonId?: string;
  lessonTitle?: string;
  /** False when the course material has no answer for the question. */
  fromCourse: boolean;
  kind: "answer" | "unknown" | "revision";
}

const STOP = new Set([
  "the", "and", "for", "with", "that", "this", "what", "when", "where", "which", "how", "why",
  "does", "have", "from", "your", "you", "can", "could", "would", "should", "about", "into",
  "please", "help", "explain", "tell", "give", "need", "want", "make", "using", "use", "are",
  "was", "were", "is", "a", "an", "of", "to", "in", "on", "it", "do", "i", "me", "my", "we",
  "mean", "means", "definition", "define", "examples", "example", "lesson", "topic", "course",
]);

const TERM_ALIASES: Record<string, string[]> = {
  business: ["organisation", "company", "enterprise", "trade", "commerce"],
  entrepreneurship: ["entrepreneur", "startup", "venture", "founder"],
  marketing: ["market", "customer", "promotion", "advertising", "brand"],
  finance: ["money", "capital", "cost", "revenue", "profit", "budget"],
  revenue: ["income", "sales", "turnover"],
  profit: ["margin", "earnings", "surplus"],
  cost: ["expense", "spending", "overhead"],
  customer: ["client", "buyer", "consumer"],
  "cash flow": ["cashflow", "liquidity", "cash"],
  "break-even": ["breakeven", "break even"],
  "supply chain": ["supplier", "logistics", "procurement"],
  management: ["manager", "leadership", "supervision"],
  stakeholder: ["shareholder", "investor", "owner"],
  ethics: ["ethical", "csr", "responsibility", "sustainability"],
  html: ["markup", "tags", "elements"],
  css: ["style", "stylesheet", "styling"],
  javascript: ["js", "script"],
  function: ["method", "procedure"],
  variable: ["const", "let"],
  database: ["table", "sql", "data"],
  api: ["endpoint", "request", "response"],
  accessibility: ["a11y", "screen reader", "contrast"],
  "ux research": ["user research", "interview", "usability"],
};

function words(text: string): string[] {
  return text
    .toLowerCase()
    .split(/[^a-z0-9+#./-]+/)
    .filter((word) => word.length > 2 && !STOP.has(word));
}

export function normalise(text: string): string {
  return text.toLowerCase().replace(/[^a-z0-9\s]/g, " ").replace(/\s+/g, " ").trim();
}

function paragraphsOf(lesson: Lesson): string[] {
  const out: string[] = [];
  for (const block of lesson.blocks) {
    if (block.type === "text") out.push([block.heading, block.body].filter(Boolean).join(". "));
    else if (block.type === "callout") out.push(`${block.title}. ${block.body}`);
    else if (block.type === "reflect") out.push(block.prompt);
    else if (block.type === "download") out.push(`${block.name}. ${block.note}`);
    else if (block.type === "diagram") out.push(`${block.title}. ${block.caption}`);
  }
  return out;
}

function exampleOf(lesson: Lesson): { filename: string; code: string } | undefined {
  for (const block of lesson.blocks) {
    if (block.type === "code") return { filename: block.filename, code: block.code };
  }
  return undefined;
}

function quizOf(lesson: Lesson, fallback?: QuizQuestion): QuizQuestion | undefined {
  for (const block of lesson.blocks) {
    if (block.type === "quiz") return block.question;
  }
  return fallback;
}

const articleCache = new Map<TrackId, AssistantArticle[]>();

function articlesFor(trackId: TrackId): AssistantArticle[] {
  const cached = articleCache.get(trackId);
  if (cached) return cached;

  const weeks: Week[] = getWeeks(trackId);
  const articles: AssistantArticle[] = [];
  for (const week of weeks) {
    for (const moduleItem of week.modules) {
      // The module stores one knowledge check; every lesson in the module can
      // reference it, and the check lesson owns it directly.
      const quizBlock = moduleItem.lessons
        .flatMap((item) => item.blocks)
        .find((block) => block.type === "quiz");
      const moduleQuiz: QuizQuestion | undefined =
        quizBlock && quizBlock.type === "quiz" ? quizBlock.question : undefined;
      for (const lesson of moduleItem.lessons) {
        const guide = getTeachGuide(trackId, lesson, moduleItem.title);
        const ownQuiz = lesson.blocks.find((block) => block.type === "quiz");
        articles.push({
          id: `${lesson.id}-article`,
          trackId,
          week: week.number,
          moduleTitle: moduleItem.title,
          lessonTitle: lesson.title,
          lessonId: lesson.id,
          objective: lesson.objective,
          paragraphs: [
            ...guide.concept.paragraphs,
            ...paragraphsOf(lesson),
            ...guide.demonstration.paragraphs,
          ],
          terms: guide.terms,
          example: exampleOf(lesson),
          quiz: quizOf(lesson, ownQuiz && ownQuiz.type === "quiz" ? ownQuiz.question : moduleQuiz),
        });
      }
    }
  }
  articleCache.set(trackId, articles);
  return articles;
}

function scoreArticle(article: AssistantArticle, wanted: string[], query: string): number {
  const haystack = normalise(
    [
      article.lessonTitle,
      article.moduleTitle,
      article.objective,
      ...article.paragraphs,
      ...article.terms.map((term) => `${term.term} ${term.meaning}`),
      article.quiz?.prompt ?? "",
    ].join(" "),
  );
  let score = 0;
  for (const word of wanted) {
    if (normalise(article.moduleTitle).includes(word)) score += 4;
    if (normalise(article.lessonTitle).includes(word)) score += 3;
    const hits = haystack.split(word).length - 1;
    if (hits > 0) score += Math.min(hits, 3);
  }
  for (const [term, aliases] of Object.entries(TERM_ALIASES)) {
    if (query.includes(term)) {
      for (const alias of [term, ...aliases]) {
        if (haystack.includes(alias)) score += 2;
      }
    }
  }
  return score;
}

function closestTopics(trackId: TrackId, query: string, limit = 4): AssistantArticle[] {
  const wanted = words(query);
  return [...articlesFor(trackId)]
    .map((article) => ({ article, score: scoreArticle(article, wanted, normalise(query)) }))
    .filter((entry) => entry.score > 0)
    .sort((left, right) => right.score - left.score)
    .slice(0, limit)
    .map((entry) => entry.article);
}

function termMatches(article: AssistantArticle, query: string) {
  const wanted = words(query);
  return article.terms
    .map((term) => {
      const termWords = words(`${term.term} ${term.meaning}`);
      const score = wanted.reduce((total, word) => total + (termWords.includes(word) ? 2 : 0), 0);
      return { term, score };
    })
    .sort((left, right) => right.score - left.score);
}

function formatAnswer(
  article: AssistantArticle,
  sections: { direct: string; explanation: string; example?: string },
): AssistantReply {
  const related = `${article.lessonTitle} (Week ${article.week}, ${article.moduleTitle})`;
  const points = [
    article.objective,
    ...article.terms.slice(0, 3).map((term) => `${term.term}: ${term.meaning}`),
  ];
  const text = [
    `Direct answer\n${sections.direct}`,
    `Simple explanation\n${sections.explanation}`,
    sections.example ? `Example\n${sections.example}` : null,
    `Important points\n${points.map((point) => `• ${point}`).join("\n")}`,
    `Related lesson\n${related}`,
  ]
    .filter(Boolean)
    .join("\n\n");

  return {
    text,
    lessonId: article.lessonId,
    lessonTitle: article.lessonTitle,
    fromCourse: true,
    kind: "answer",
  };
}

function revisionText(article: AssistantArticle): string {
  const quiz = article.quiz;
  if (!quiz) {
    return `There is no revision question stored for ${article.lessonTitle} yet. Read the lesson's key points and try the practical instead.`;
  }
  return [
    `Revision — ${article.moduleTitle} (Week ${article.week})`,
    quiz.prompt,
    quiz.options.map((option, index) => `${String.fromCharCode(65 + index)}. ${option}`).join("\n"),
    `Answer: ${String.fromCharCode(65 + quiz.answer)} — ${quiz.options[quiz.answer]}`,
    `Why: ${quiz.explanation}`,
    `Related lesson: ${article.lessonTitle}`,
  ].join("\n\n");
}

export function askCourseAssistant(
  trackId: TrackId,
  message: string,
  lesson?: Lesson,
): AssistantReply {
  const query = normalise(message);
  const wanted = words(message);
  const articles = articlesFor(trackId);
  const current = lesson
    ? articles.find((article) => article.lessonId === lesson.id) ?? undefined
    : undefined;

  const assessmentAsk = /(answer|answers).{0,24}(assessment|exam|test)/.test(query);
  if (assessmentAsk) {
    return {
      text:
        "I cannot give assessment answers. I can explain the concept, walk through a worked example, or ask you a revision question so you can check your own understanding. Those are the rules that make a pass mean something.",
      fromCourse: true,
      kind: "answer",
    };
  }

  if (wanted.length === 0) {
    return {
      text:
        "Ask me about a topic in your course — for example “What is CSS?”, “Define flexbox”, “Give me an example of a function” or “Summarise this topic”. I answer from the course material only.",
      fromCourse: true,
      kind: "unknown",
    };
  }

  const ranked = articles
    .map((article) => ({ article, score: scoreArticle(article, wanted, query) }))
    .sort((left, right) => right.score - left.score);
  const best = ranked[0];
  // `current` is only a tie-breaker for an on-topic question. An unrelated
  // question must never be answered with whatever lesson happens to be open.
  const article =
    best && best.score >= 3
      ? best.article
      : current && best && best.score >= 2
        ? current
        : undefined;

  if (!article) {
    const nearest = closestTopics(trackId, message);
    return unknownReply(
      nearest.map((item) => `${item.lessonTitle} — Week ${item.week}, ${item.moduleTitle}`),
    );
  }

  const asksDefine = /(what is|what are|define|definition|meaning|mean by|stands for)/.test(query);
  const asksExample = /(example|show me|demonstrate|sample|for instance)/.test(query);
  const asksSummary = /(summar|overview|recap|key points|in short)/.test(query);
  const asksRevision = /(revision|revise|quiz|question|test my|practice question)/.test(query);
  const asksAction = /(explain|help|understand|how does|how do|why)/.test(query);

  if (asksRevision) {
    return {
      text: revisionText(article),
      lessonId: article.lessonId,
      lessonTitle: article.lessonTitle,
      fromCourse: true,
      kind: "revision",
    };
  }

  if (asksDefine) {
    const match = termMatches(article, message).find((entry) => entry.score > 0);
    const term = match?.term ?? article.terms[0];
    if (term) {
      return formatAnswer(article, {
        direct: `${term.term} — ${term.meaning}`,
        explanation: `In this module (${article.moduleTitle}), that definition is the one your lesson and checks use. ${article.objective}`,
        example: article.example
          ? `From the lesson's worked example (${article.example.filename}):\n${article.example.code.slice(0, 700)}`
          : undefined,
      });
    }
  }

  if (asksExample) {
    if (article.example) {
      return formatAnswer(article, {
        direct: `Here is the worked example stored in “${article.lessonTitle}” (${article.example.filename}).`,
        explanation: `Read it in this order: find the input, name what each step changes, then predict the output before you run it. ${article.objective}`,
        example: article.example.code,
      });
    }
    return formatAnswer(article, {
      direct: article.paragraphs[0] ?? article.objective,
      explanation:
        article.paragraphs[1] ??
        "This module teaches the idea through a procedure rather than a code listing. Use the practical workspace to try it step by step.",
    });
  }

  if (asksSummary) {
    return formatAnswer(article, {
      direct: `${article.moduleTitle}: ${article.objective}`,
      explanation: article.paragraphs.slice(0, 2).join("\n\n"),
      example: article.example
        ? `The lesson's worked example is ${article.example.filename}; open it in the lesson and trace the steps.`
        : undefined,
    });
  }

  const relevant = article.paragraphs.find((paragraph) => {
    const lower = paragraph.toLowerCase();
    return wanted.some((word) => lower.includes(word));
  });

  return formatAnswer(article, {
    direct: relevant ?? article.paragraphs[0] ?? article.objective,
    explanation: asksAction
      ? `${article.paragraphs[1] ?? article.objective}\n\nThe lesson builds this in stages: read the key terms, follow the worked example, then change one thing at a time in the practical.`
      : article.objective,
    example: article.example
      ? `A worked ${article.example.filename} example is in the lesson; use it to check your understanding.`
      : undefined,
  });
}

function unknownReply(nearest: string[]): AssistantReply {
  return {
    text: [
      "That is not covered in the course material I have for this track, so I will not invent an answer.",
      nearest.length
        ? `The closest topics that are part of your course:\n${nearest.map((item) => `• ${item}`).join("\n")}\n\nOpen one of those lessons and use the course assistant there.`
        : "Open your Learning Centre and use the course assistant on the lesson that covers the topic. If the topic is not in your track at all, your facilitator can point you to the right resource.",
    ].join("\n\n"),
    fromCourse: false,
    kind: "unknown",
  };
}

/* ------------------------------------------------------------- quick actions */

export function quickAction(
  trackId: TrackId,
  action: AssistantAction,
  lesson?: Lesson,
): AssistantReply {
  const prompts: Record<AssistantAction, string> = {
    explain: lesson ? `Explain ${lesson.title} simply` : "Explain this topic",
    define: lesson ? `Define the key term in ${lesson.title}` : "Define the key term",
    example: lesson ? `Give me an example from ${lesson.title}` : "Give me an example",
    summarise: lesson ? `Summarise ${lesson.title}` : "Summarise this topic",
    revision: lesson ? `Revision questions for ${lesson.title}` : "Give me revision questions",
    test: lesson ? `Test my understanding of ${lesson.title}` : "Test my understanding",
  };
  if (action === "test" && lesson) {
    const article = articlesFor(trackId).find((item) => item.lessonId === lesson.id);
    if (article?.quiz) {
      return {
        text: [
          `Test your understanding — ${article.lessonTitle}`,
          article.quiz.prompt,
          article.quiz.options.map((option, index) => `${String.fromCharCode(65 + index)}. ${option}`).join("\n"),
          "Answer it yourself before you reveal the answer.",
        ].join("\n\n"),
        lessonId: article.lessonId,
        lessonTitle: article.lessonTitle,
        fromCourse: true,
        kind: "revision",
      };
    }
  }
  return askCourseAssistant(trackId, prompts[action], lesson);
}

/* ----------------------------------------------------------- revision store */

export interface RevisionQuestion {
  id: string;
  prompt: string;
  options: string[];
  answer: number;
  explanation: string;
  lessonTitle: string;
  lessonId: string;
  week: number;
}

export function revisionQuestions(trackId: TrackId, week?: number): RevisionQuestion[] {
  const articles = articlesFor(trackId).filter((article) => article.quiz);
  const pool = week ? articles.filter((article) => article.week === week) : articles;
  const source = pool.length >= 3 ? pool : articles;
  return source.slice(0, 12).map((article) => ({
    id: article.id,
    prompt: article.quiz!.prompt,
    options: article.quiz!.options,
    answer: article.quiz!.answer,
    explanation: article.quiz!.explanation,
    lessonTitle: article.lessonTitle,
    lessonId: article.lessonId,
    week: article.week,
  }));
}

export function topicsFor(trackId: TrackId): { week: number; moduleTitle: string; lessonTitle: string; lessonId: string }[] {
  return articlesFor(trackId).map((article) => ({
    week: article.week,
    moduleTitle: article.moduleTitle,
    lessonTitle: article.lessonTitle,
    lessonId: article.lessonId,
  }));
}

const MISSED_KEY = "dilp.assistant.missed.v1";

export function missedIds(trackId: TrackId): string[] {
  try {
    const raw = window.localStorage.getItem(`${MISSED_KEY}.${trackId}`);
    const parsed = raw ? (JSON.parse(raw) as unknown) : [];
    return Array.isArray(parsed) ? parsed.filter((id): id is string => typeof id === "string") : [];
  } catch {
    return [];
  }
}

export function recordMiss(trackId: TrackId, questionId: string) {
  try {
    const current = new Set(missedIds(trackId));
    current.add(questionId);
    window.localStorage.setItem(`${MISSED_KEY}.${trackId}`, JSON.stringify([...current]));
  } catch {
    /* storage can be unavailable */
  }
}

export function clearMiss(trackId: TrackId, questionId: string) {
  try {
    const next = missedIds(trackId).filter((id) => id !== questionId);
    window.localStorage.setItem(`${MISSED_KEY}.${trackId}`, JSON.stringify(next));
  } catch {
    /* non-fatal */
  }
}
