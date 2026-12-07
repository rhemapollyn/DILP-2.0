import type { NavLink, PipelineStep, Testimonial, Track } from "../types/landing";

export const navLinks: NavLink[] = [
  { label: "Tracks", href: "#tracks" },
  { label: "How It Works", href: "#how-it-works" },
  { label: "Learning Centre", href: "#community" },
];

export const pipeline: PipelineStep[] = [
  { number: 1, label: "Learn" },
  { number: 2, label: "Practise" },
  { number: 3, label: "Build" },
  { number: 4, label: "Submit" },
  { number: 5, label: "Receive Feedback" },
  { number: 6, label: "Progress" },
];

export const tracks: Track[] = [
  {
    id: "frontend",
    name: "Frontend Development",
    weeks: 12,
    blurb: "Build responsive, accessible interfaces with React, TypeScript and modern CSS.",
    summary: "Build the screens people actually use — responsive, accessible and fast.",
    tags: ["HTML/CSS", "React", "UI Engineering"],
    tone: "peach",
  },
  {
    id: "backend",
    name: "Backend Development",
    weeks: 12,
    blurb: "Design APIs and data models with Python, FastAPI and PostgreSQL.",
    summary: "Build the logic, data and APIs that keep an application running.",
    tags: ["Node.js", "Databases", "APIs"],
    tone: "mint",
  },
  {
    id: "data",
    name: "Data Analysis",
    weeks: 12,
    blurb: "Turn raw data into decisions with Python, SQL and clear visual storytelling.",
    summary: "Turn messy data into answers a decision-maker can act on.",
    tags: ["SQL", "Python", "Dashboards"],
    tone: "blue",
  },
  {
    id: "product",
    name: "Product Design",
    weeks: 12,
    blurb: "Research, prototype and test digital products people actually want to use.",
    summary: "Research a real problem, then design the solution end-to-end.",
    tags: ["Figma", "UX Research", "Design Systems"],
    tone: "yellow",
  },
  {
    id: "cyber",
    name: "Cybersecurity & Digital Safety",
    weeks: 12,
    blurb: "Protect people, data and systems with practical, everyday security habits.",
    summary: "Learn how attacks actually happen, then practise defending against them.",
    tags: ["Threat Defense", "Network Security"],
    tone: "sky",
  },
];

export const cohortStats = [
  { label: "Applications", value: "707" },
  { label: "Admitted", value: "44" },
  { label: "Careers", value: "27" },
];

export const testimonials: Testimonial[] = [
  {
    id: "alumnus-one",
    quote:
      "DILP challenged me to think deeper, work smarter and lead with purpose.",
    name: "Programme Alumnus",
    role: "Cohort One",
  },
  {
    id: "cohort-two-data",
    quote: "I came in curious and left with a project I can actually show people.",
    name: "Cohort 2 Participant",
    role: "Track: Data Analytics",
  },
  {
    id: "cohort-two-backend",
    quote:
      "The weekly feedback loops made the difference. I stopped guessing and started shipping.",
    name: "Cohort 2 Participant",
    role: "Track: Backend Development",
  },
  {
    id: "cohort-one-frontend",
    quote:
      "Building in public every week gave me the confidence to apply for real roles.",
    name: "Cohort 1 Participant",
    role: "Track: Frontend Development",
  },
];
