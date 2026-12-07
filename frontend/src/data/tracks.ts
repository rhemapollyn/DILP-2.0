import type { TrackMeta } from "../types/learner";
import type { TrackId } from "../types/landing";

/** Per-track identity, month names and workspace language used across the app. */
export const trackMeta: Record<TrackId, TrackMeta> = {
  frontend: {
    id: "frontend",
    name: "Frontend Development",
    shortName: "Frontend",
    tone: "peach",
    tagline: "Build the screens people actually use.",
    months: [
      { name: "Foundation", subtitle: "The web platform, styling and interaction" },
      { name: "Development", subtitle: "Components, data, routing and quality" },
      { name: "Mastery", subtitle: "Performance, teamwork and your capstone" },
    ],
    skills: ["HTML/CSS", "React", "UI Engineering"],
    workspace: "Editor + live preview + repository link",
  },
  backend: {
    id: "backend",
    name: "Backend Development",
    shortName: "Backend",
    tone: "mint",
    tagline: "Build the logic, data and APIs behind a product.",
    months: [
      { name: "Foundation", subtitle: "HTTP, Python and clean data models" },
      { name: "Development", subtitle: "APIs, databases and authentication" },
      { name: "Mastery", subtitle: "Testing, deployment and your capstone" },
    ],
    skills: ["Python", "APIs", "Databases"],
    workspace: "Editor + API console + repository link",
  },
  data: {
    id: "data",
    name: "Data Analysis",
    shortName: "Data",
    tone: "blue",
    tagline: "Turn messy data into answers people can act on.",
    months: [
      { name: "Foundation", subtitle: "Clean data, describe it and chart it" },
      { name: "Development", subtitle: "SQL, Python and real analysis" },
      { name: "Mastery", subtitle: "Storytelling, insight and your capstone" },
    ],
    skills: ["SQL", "Python", "Dashboards"],
    workspace: "Dataset + notebook link + dashboard",
  },
  product: {
    id: "product",
    name: "Product Design",
    shortName: "Design",
    tone: "yellow",
    tagline: "Research the problem, then design the solution.",
    months: [
      { name: "Foundation", subtitle: "Research, synthesis and structure" },
      { name: "Development", subtitle: "Visual craft, prototyping and testing" },
      { name: "Mastery", subtitle: "Systems, handoff and your capstone" },
    ],
    skills: ["Figma", "UX Research", "Design Systems"],
    workspace: "Research notes + wireframes + Figma link",
  },
  cyber: {
    id: "cyber",
    name: "Cybersecurity & Digital Safety",
    shortName: "Cyber",
    tone: "sky",
    tagline: "Learn how attacks happen, then practise defending.",
    months: [
      { name: "Foundation", subtitle: "Networks, systems and identity" },
      { name: "Development", subtitle: "Attacks, risk and authorised testing" },
      { name: "Mastery", subtitle: "Response, reporting and your capstone" },
    ],
    skills: ["Threat Defence", "Networks", "Reporting"],
    workspace: "Lab brief + evidence log + assessment report",
  },
};

export const monthNames = ["Foundation", "Development", "Mastery"];

export function getTrackMeta(id: TrackId): TrackMeta {
  return trackMeta[id];
}
