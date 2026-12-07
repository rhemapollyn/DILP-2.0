/* ==========================================================================
   Leadership sessions
   ========================================================================== */

export type SessionStatus = "upcoming" | "starting" | "live" | "ended";

export type ResourceKind = "slides" | "reading" | "recording" | "worksheet" | "link";

export interface SessionResource {
  id: string;
  label: string;
  kind: ResourceKind;
  /** Only present when the facilitator actually published a file or link. */
  url?: string;
  meta?: string;
}

export interface SessionSpeaker {
  name: string;
  role: string;
  bio: string;
  photo?: string;
}

export interface LeadershipSession {
  id: string;
  title: string;
  topic: string;
  description: string;
  summary?: string;
  speaker: SessionSpeaker;
  /** ISO date, e.g. 2026-12-10. */
  date: string;
  /** 24h clock, e.g. "18:00". */
  startTime: string;
  endTime: string;
  meetingUrl?: string;
  meetingId?: string;
  passcode?: string;
  /** Set by an administrator when they open the room. */
  isLive: boolean;
  published: boolean;
  recordingUrl?: string;
  notesDue?: string;
  resources: SessionResource[];
  createdAt: string;
}

export type NoteStatus = "draft" | "submitted" | "reviewed";

export interface SessionNote {
  sessionId: string;
  text: string;
  status: NoteStatus;
  updatedAt: string;
  submittedAt?: string;
  feedback?: string;
}

export function sessionWindow(session: LeadershipSession): { start: Date; end: Date } {
  const start = new Date(`${session.date}T${session.startTime}:00`);
  const end = new Date(`${session.date}T${session.endTime}:00`);
  return { start, end };
}

/** Current state, derived from the clock unless an admin has opened the room. */
export function sessionStatus(session: LeadershipSession, now = new Date()): SessionStatus {
  if (session.isLive) return "live";
  const { start, end } = sessionWindow(session);
  if (now >= end) return "ended";
  if (now >= start) return "live";
  if (start.getTime() - now.getTime() <= 30 * 60 * 1000) return "starting";
  return "upcoming";
}

export function countdownTo(session: LeadershipSession, now = new Date()): string {
  const { start } = sessionWindow(session);
  const diff = start.getTime() - now.getTime();
  if (diff <= 0) return "Started";
  const days = Math.floor(diff / 86_400_000);
  const hours = Math.floor((diff % 86_400_000) / 3_600_000);
  const minutes = Math.floor((diff % 3_600_000) / 60_000);
  if (days > 0) return `${days}d ${hours}h ${minutes}m`;
  if (hours > 0) return `${hours}h ${minutes}m`;
  return `${minutes}m`;
}
