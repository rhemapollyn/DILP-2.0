import type { LeadershipSession } from "../types/leadership";
import { daysFromNow } from "./gamification";

/**
 * Seed content for Leadership Sessions. Everything here is sample programme
 * material until the Cedars team supplies real speakers; an administrator can
 * replace it from the admin panel without a code change.
 */
export function seedSessions(): LeadershipSession[] {
  return [
    {
      id: "ls-money",
      title: "Money that works while you sleep",
      topic: "Personal finance, investing and the discipline behind it",
      description:
        "A practical session on the money decisions a young professional faces in the first five years of earning: budgeting without deprivation, emergency funds, inflation, and how long-term investing actually works. Expect a worked example and a candid conversation about risk.",
      speaker: {
        name: "Ifeoma Briggs",
        role: "Investment analyst, Port Harcourt",
        bio: "Ten years across retail banking and asset management. Teaches personal finance to early-career professionals across the Niger Delta.",
      },
      date: daysFromNow(6),
      startTime: "18:00",
      endTime: "19:30",
      meetingUrl: "https://zoom.us/j/0000000000",
      meetingId: "000 000 0000",
      passcode: "DILP2026",
      isLive: false,
      published: true,
      notesDue: daysFromNow(8),
      resources: [
        {
          id: "res-money-slides",
          label: "Session slides (published after the session)",
          kind: "slides",
          meta: "Slides unlock once the speaker shares them",
        },
        {
          id: "res-money-reading",
          label: "Pre-reading: compound interest in one page",
          kind: "reading",
          url: "https://www.investor.gov/financial-tools-calculators/calculators/compound-interest-calculator",
          meta: "External reading · 6 min",
        },
      ],
      createdAt: new Date().toISOString(),
    },
    {
      id: "ls-entrepreneurship",
      title: "From a side project to a registered business",
      topic: "Entrepreneurship and customer acquisition",
      description:
        "What changes when a paying customer appears: pricing, bookkeeping, registration and the first hire. A founder walks through the first eighteen months of a services business and the mistakes that nearly ended it.",
      summary:
        "Chidi walked through pricing a service, why he registered the business earlier than he thought he needed to, and how he found his first ten customers through referrals rather than advertising. Key takeaway: charge enough to survive long enough to learn.",
      speaker: {
        name: "Chidi Amadi",
        role: "Founder, Bonny Digital Works",
        bio: "Built a five-person studio serving clients across Rivers State after starting as a freelance designer.",
      },
      date: daysFromNow(-21),
      startTime: "17:00",
      endTime: "18:30",
      isLive: false,
      published: true,
      resources: [
        {
          id: "res-ent-slides",
          label: "Pricing and first-customer slides",
          kind: "slides",
          url: "https://docs.google.com/presentation",
          meta: "PDF · 24 slides",
        },
        {
          id: "res-ent-worksheet",
          label: "First-ten-customers worksheet",
          kind: "worksheet",
          url: "https://docs.google.com/document",
          meta: "One-page worksheet",
        },
        {
          id: "res-ent-recording",
          label: "Session recording",
          kind: "recording",
          meta: "Recording not published yet",
        },
      ],
      createdAt: new Date().toISOString(),
    },
    {
      id: "ls-communication",
      title: "Speaking so a room listens",
      topic: "Communication and presence",
      description:
        "Structure a two-minute update, handle a difficult question, and present work without apologising for it. Includes a short practice round with feedback.",
      summary:
        "Ngozi taught a three-part update structure (point, evidence, ask) and ran a practice round. The cohort's most common fix was removing throat-clearing before the first sentence.",
      speaker: {
        name: "Ngozi Worlu",
        role: "Communications lead, Cedars Productivity Centre",
        bio: "Coaches technical teams on presenting and interviewing.",
      },
      date: daysFromNow(-42),
      startTime: "18:00",
      endTime: "19:00",
      isLive: false,
      published: true,
      resources: [
        {
          id: "res-comms-reading",
          label: "The three-part update, one page",
          kind: "reading",
          url: "https://www.mindtools.com/",
          meta: "External reading · 5 min",
        },
      ],
      createdAt: new Date().toISOString(),
    },
  ];
}
