import type { Assessment } from "../types/learner";
import type { TrackId } from "../types/landing";
import { getWeek, quizFor, quizForModule } from "./curriculum";

const cache = new Map<string, Assessment>();

/**
 * One assessment per learning week. Three knowledge questions from the track
 * bank plus a practical task, so the assessment always asks for application.
 */
export function getAssessment(trackId: TrackId, weekNumber: number): Assessment {
  const key = `${trackId}-${weekNumber}`;
  const existing = cache.get(key);
  if (existing) return existing;

  const week = getWeek(trackId, weekNumber);
  // Only ask about the two modules taught this week, so the assessment cannot
  // test a topic the learner has not met yet.
  const fromModules = (week?.modules ?? []).map((moduleItem, index) =>
    quizForModule(trackId, moduleItem.title, weekNumber, index + 1),
  );
  const questions = fromModules.length
    ? fromModules
    : [quizFor(trackId, weekNumber * 5), quizFor(trackId, weekNumber * 5 + 1)];

  const practicalByTrack: Record<TrackId, string> = {
    frontend: `Build a single responsive component that demonstrates ${week?.modules[0].title.toLowerCase()} and ${week?.modules[1].title.toLowerCase()}. Submit the link to your repository or deployed page, plus one sentence on the trade-off you accepted.`,
    backend: `Extend your week ${weekNumber} service with one endpoint that applies ${week?.modules[0].title.toLowerCase()}. Submit the repository link and the command that runs your tests.`,
    data: `Take the cohort dataset and produce one defensible finding using ${week?.modules[0].title.toLowerCase()}. Submit a link to your notebook or sheet and one sentence on what you would not conclude from it.`,
    product: `Produce one artefact that shows ${week?.modules[0].title.toLowerCase()} in practice. Submit a link to your Figma file or document, and explain the decision it records.`,
    cyber: `Write a half-page assessment note on how ${week?.modules[0].title.toLowerCase()} applies to a small organisation. Submit it as a link or pasted text, with your recommendations in priority order.`,
  };

  const assessment: Assessment = {
    weekNumber,
    title: `Week ${weekNumber} assessment — ${week?.theme ?? "Review"}`,
    minutes: 25,
    passMark: 80,
    xp: 200,
    questions,
    practical: {
      prompt: practicalByTrack[trackId],
      requirements: [
        "Answers all three knowledge questions",
        "Practise work is linked or pasted",
        "One sentence of reasoning, not just a submission",
      ],
    },
  };

  cache.set(key, assessment);
  return assessment;
}

export function maxAssessmentScore(assessment: Assessment): number {
  return assessment.questions.length;
}
