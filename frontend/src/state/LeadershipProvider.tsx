import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from "react";
import type { ReactNode } from "react";

import { seedSessions } from "../data/leadership";
import type {
  LeadershipSession,
  SessionNote,
  SessionStatus,
} from "../types/leadership";
import { sessionStatus } from "../types/leadership";
import { useAuth } from "./auth";

const SESSIONS_KEY = "dilp.leadership.sessions.v1";
const NOTES_KEY = "dilp.leadership.notes.v1";
const REMINDERS_KEY = "dilp.leadership.reminders.v1";
const READ_KEY = "dilp.leadership.read.v1";
const NOTIFICATIONS_KEY = "dilp.leadership.notifications.v1";

export interface PlatformNotification {
  id: string;
  title: string;
  body: string;
  kind: "session" | "deadline" | "submission" | "announcement";
  createdAt: string;
  to?: string;
}

export interface LearnerQuestion {
  id: string;
  sessionId: string;
  text: string;
  createdAt: string;
}

function readJson<T>(key: string, fallback: T): T {
  try {
    const raw = window.localStorage.getItem(key);
    if (!raw) return fallback;
    const parsed = JSON.parse(raw) as T;
    return parsed ?? fallback;
  } catch {
    return fallback;
  }
}

function writeJson(key: string, value: unknown): void {
  try {
    window.localStorage.setItem(key, JSON.stringify(value));
  } catch {
    /* storage unavailable: session still works in memory */
  }
}

function scopedKey(base: string, accountId: string): string {
  return `${base}.${accountId}`;
}

interface LeadershipContextValue {
  sessions: LeadershipSession[];
  upcoming: LeadershipSession | null;
  live: LeadershipSession | null;
  previous: LeadershipSession[];
  statusOf: (session: LeadershipSession) => SessionStatus;
  notes: Record<string, SessionNote>;
  noteFor: (sessionId: string) => SessionNote;
  saveNote: (sessionId: string, text: string) => void;
  submitNote: (sessionId: string) => void;
  reminders: string[];
  toggleReminder: (sessionId: string) => void;
  questions: LearnerQuestion[];
  addQuestion: (sessionId: string, text: string) => void;
  notifications: PlatformNotification[];
  unreadCount: number;
  markRead: (id: string) => void;
  markAllRead: () => void;
  sendNotification: (input: Omit<PlatformNotification, "id" | "createdAt">) => void;
  upsertSession: (session: LeadershipSession) => void;
  deleteSession: (sessionId: string) => void;
  setLive: (sessionId: string, live: boolean) => void;
}

const LeadershipContext = createContext<LeadershipContextValue | null>(null);

const emptyNote = (sessionId: string): SessionNote => ({
  sessionId,
  text: "",
  status: "draft",
  updatedAt: new Date().toISOString(),
});

export function LeadershipProvider({ children }: { children: ReactNode }) {
  const { account } = useAuth();
  const accountId = account?.id ?? "guest";

  const [sessions, setSessions] = useState<LeadershipSession[]>(() => {
    const stored = readJson<LeadershipSession[] | null>(SESSIONS_KEY, null);
    if (stored && Array.isArray(stored) && stored.length > 0) return stored;
    const seeded = seedSessions();
    writeJson(SESSIONS_KEY, seeded);
    return seeded;
  });

  const [notes, setNotes] = useState<Record<string, SessionNote>>(() =>
    readJson<Record<string, SessionNote>>(scopedKey(NOTES_KEY, accountId), {}),
  );
  const [reminders, setReminders] = useState<string[]>(() =>
    readJson<string[]>(scopedKey(REMINDERS_KEY, accountId), []),
  );
  const [readIds, setReadIds] = useState<string[]>(() =>
    readJson<string[]>(scopedKey(READ_KEY, accountId), []),
  );
  const [questions, setQuestions] = useState<LearnerQuestion[]>(() =>
    readJson<LearnerQuestion[]>(scopedKey("dilp.leadership.questions.v1", accountId), []),
  );
  const [notifications, setNotifications] = useState<PlatformNotification[]>(() =>
    readJson<PlatformNotification[]>(NOTIFICATIONS_KEY, []),
  );

  useEffect(() => {
    setNotes(readJson<Record<string, SessionNote>>(scopedKey(NOTES_KEY, accountId), {}));
    setReminders(readJson<string[]>(scopedKey(REMINDERS_KEY, accountId), []));
    setReadIds(readJson<string[]>(scopedKey(READ_KEY, accountId), []));
    setQuestions(readJson<LearnerQuestion[]>(scopedKey("dilp.leadership.questions.v1", accountId), []));
  }, [accountId]);

  useEffect(() => writeJson(SESSIONS_KEY, sessions), [sessions]);
  useEffect(() => writeJson(scopedKey(NOTES_KEY, accountId), notes), [notes, accountId]);
  useEffect(() => writeJson(scopedKey(REMINDERS_KEY, accountId), reminders), [reminders, accountId]);
  useEffect(() => writeJson(scopedKey(READ_KEY, accountId), readIds), [readIds, accountId]);
  useEffect(() => {
    writeJson(scopedKey("dilp.leadership.questions.v1", accountId), questions);
  }, [questions, accountId]);
  useEffect(() => writeJson(NOTIFICATIONS_KEY, notifications), [notifications]);

  const published = useMemo(
    () => sessions.filter((session) => session.published),
    [sessions],
  );

  const ordered = useMemo(
    () =>
      [...published].sort(
        (a, b) => new Date(`${b.date}T${b.startTime}`).getTime() - new Date(`${a.date}T${a.startTime}`).getTime(),
      ),
    [published],
  );

  const live = useMemo(
    () => ordered.find((session) => sessionStatus(session) === "live" || session.isLive) ?? null,
    [ordered],
  );

  const upcoming = useMemo(
    () =>
      [...ordered]
        .filter((session) => {
          const status = sessionStatus(session);
          return status === "upcoming" || status === "starting";
        })
        .sort(
          (a, b) =>
            new Date(`${a.date}T${a.startTime}`).getTime() - new Date(`${b.date}T${b.startTime}`).getTime(),
        )[0] ?? null,
    [ordered],
  );

  const previous = useMemo(
    () =>
      ordered
        .filter((session) => sessionStatus(session) === "ended" && session.id !== live?.id)
        .sort(
          (a, b) =>
            new Date(`${b.date}T${b.startTime}`).getTime() - new Date(`${a.date}T${a.startTime}`).getTime(),
        ),
    [ordered, live],
  );

  const statusOf = useCallback((session: LeadershipSession) => sessionStatus(session), []);

  const noteFor = useCallback(
    (sessionId: string) => notes[sessionId] ?? emptyNote(sessionId),
    [notes],
  );

  const saveNote = useCallback((sessionId: string, text: string) => {
    setNotes((current) => {
      const existing = current[sessionId];
      if (existing?.status === "reviewed") return current;
      return {
        ...current,
        [sessionId]: {
          sessionId,
          text,
          status: existing?.status === "submitted" ? "submitted" : "draft",
          updatedAt: new Date().toISOString(),
          submittedAt: existing?.submittedAt,
          feedback: existing?.feedback,
        },
      };
    });
  }, []);

  const submitNote = useCallback((sessionId: string) => {
    setNotes((current) => {
      const existing = current[sessionId] ?? emptyNote(sessionId);
      if (!existing.text.trim()) return current;
      return {
        ...current,
        [sessionId]: {
          ...existing,
          status: "submitted",
          updatedAt: new Date().toISOString(),
          submittedAt: new Date().toISOString(),
        },
      };
    });
  }, []);

  const toggleReminder = useCallback((sessionId: string) => {
    setReminders((current) =>
      current.includes(sessionId)
        ? current.filter((id) => id !== sessionId)
        : [...current, sessionId],
    );
  }, []);

  const addQuestion = useCallback((sessionId: string, text: string) => {
    setQuestions((current) => [
      ...current,
      { id: `q-${Date.now().toString(36)}`, sessionId, text, createdAt: new Date().toISOString() },
    ]);
  }, []);

  const sendNotification = useCallback(
    (input: Omit<PlatformNotification, "id" | "createdAt">) => {
      setNotifications((current) =>
        [
          ...current,
          {
            ...input,
            id: `pn-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`,
            createdAt: new Date().toISOString(),
          },
        ].slice(-80),
      );
    },
    [],
  );

  const markRead = useCallback((id: string) => {
    setReadIds((current) => (current.includes(id) ? current : [...current, id]));
  }, []);

  const markAllRead = useCallback(() => {
    setReadIds(notifications.map((item) => item.id));
  }, [notifications]);

  const upsertSession = useCallback((session: LeadershipSession) => {
    setSessions((current) => {
      const exists = current.some((item) => item.id === session.id);
      return exists
        ? current.map((item) => (item.id === session.id ? session : item))
        : [...current, session];
    });
  }, []);

  const deleteSession = useCallback((sessionId: string) => {
    setSessions((current) => current.filter((session) => session.id !== sessionId));
  }, []);

  const setLive = useCallback(
    (sessionId: string, liveOn: boolean) => {
      setSessions((current) =>
        current.map((session) =>
          session.id === sessionId ? { ...session, isLive: liveOn } : session,
        ),
      );
      const session = sessions.find((item) => item.id === sessionId);
      if (session && liveOn) {
        sendNotification({
          title: `Live now: ${session.title}`,
          body: `${session.speaker.name} has opened the room. Join from Leadership Sessions.`,
          kind: "session",
          to: "/leadership",
        });
      }
    },
    [sessions, sendNotification],
  );

  const unreadCount = notifications.filter((item) => !readIds.includes(item.id)).length;

  const value: LeadershipContextValue = {
    sessions,
    upcoming,
    live,
    previous,
    statusOf,
    notes,
    noteFor,
    saveNote,
    submitNote,
    reminders,
    toggleReminder,
    questions,
    addQuestion,
    notifications,
    unreadCount,
    markRead,
    markAllRead,
    sendNotification,
    upsertSession,
    deleteSession,
    setLive,
  };

  return <LeadershipContext.Provider value={value}>{children}</LeadershipContext.Provider>;
}

export function useLeadership(): LeadershipContextValue {
  const context = useContext(LeadershipContext);
  if (!context) throw new Error("useLeadership must be used inside LeadershipProvider");
  return context;
}
