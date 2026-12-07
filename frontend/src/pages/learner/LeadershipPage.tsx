import { useEffect, useMemo, useState } from "react";
import {
  Bell,
  BellRing,
  CalendarDays,
  Check,
  ChevronDown,
  Clock,
  Download,
  ExternalLink,
  FileText,
  Link2,
  MessageSquare,
  Radio,
  Send,
  Video,
} from "lucide-react";

import { AnimatedAvatar, avatarVariantFor } from "../../components/common/AnimatedAvatar";
import { PuppyAssistant } from "../../components/leadership/PuppyAssistant";
import { useLeadership } from "../../state/LeadershipProvider";
import { useAuth } from "../../state/auth";
import { useLearner } from "../../state/LearnerProvider";
import type { LeadershipSession, SessionResource } from "../../types/leadership";
import { countdownTo, sessionStatus, sessionWindow } from "../../types/leadership";

const dateFormat = new Intl.DateTimeFormat("en-GB", {
  weekday: "long",
  day: "numeric",
  month: "long",
  year: "numeric",
});

const shortDay = new Intl.DateTimeFormat("en-GB", { day: "2-digit" });
const shortMonth = new Intl.DateTimeFormat("en-GB", { month: "short" });

const resourceLabel: Record<SessionResource["kind"], string> = {
  slides: "Slides",
  reading: "Reading",
  recording: "Recording",
  worksheet: "Worksheet",
  link: "Link",
};

function useTick(interval = 30_000) {
  const [, force] = useState(0);
  useEffect(() => {
    const timer = window.setInterval(() => force((value) => value + 1), interval);
    return () => window.clearInterval(timer);
  }, [interval]);
}

function Countdown({ session }: { session: LeadershipSession }) {
  useTick();
  return <span className="ls-countdown">{countdownTo(session)}</span>;
}

function downloadCalendar(session: LeadershipSession, speaker: string) {
  const start = new Date(`${session.date}T${session.startTime}:00`);
  const end = new Date(`${session.date}T${session.endTime}:00`);
  const stamp = (date: Date) => `${date.toISOString().replace(/[-:]/g, "").split(".")[0]}Z`;
  const body = [
    "BEGIN:VCALENDAR",
    "VERSION:2.0",
    "PRODID:-//DILP//Leadership Sessions//EN",
    "BEGIN:VEVENT",
    `UID:${session.id}@dilp.local`,
    `DTSTAMP:${stamp(new Date())}`,
    `DTSTART:${stamp(start)}`,
    `DTEND:${stamp(end)}`,
    `SUMMARY:${session.title}`,
    `DESCRIPTION:${session.description.replace(/\n/g, " ")} (Speaker: ${speaker})`,
    "END:VEVENT",
    "END:VCALENDAR",
  ].join("\r\n");

  const blob = new Blob([body], { type: "text/calendar" });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = `${session.id}.ics`;
  link.click();
  URL.revokeObjectURL(url);
}

function SpeakerCard({ session }: { session: LeadershipSession }) {
  return (
    <div className="ls-speaker">
      <AnimatedAvatar
        variant={avatarVariantFor("female")}
        tone="blue"
        size="md"
        name={session.speaker.name}
        photo={session.speaker.photo}
        mood="happy"
      />
      <span>
        <strong>{session.speaker.name}</strong>
        <em>{session.speaker.role}</em>
        <small>{session.speaker.bio}</small>
      </span>
    </div>
  );
}

function ResourceList({ resources }: { resources: SessionResource[] }) {
  if (resources.length === 0) {
    return <p className="ls-muted">No materials have been published for this session yet.</p>;
  }

  return (
    <ul className="ls-resources">
      {resources.map((resource) => (
        <li key={resource.id} className={resource.url ? "ls-resource" : "ls-resource is-pending"}>
          <span className="ls-resource__kind">{resourceLabel[resource.kind]}</span>
          <span className="ls-resource__copy">
            <strong>{resource.label}</strong>
            {resource.meta && <em>{resource.meta}</em>}
          </span>
          {resource.url ? (
            <a
              className="ls-resource__action"
              href={resource.url}
              target="_blank"
              rel="noopener noreferrer"
            >
              Open <ExternalLink size={13} />
            </a>
          ) : (
            <span className="ls-resource__pending">Not published</span>
          )}
        </li>
      ))}
    </ul>
  );
}

function NotesWorkspace({ session }: { session: LeadershipSession }) {
  const { noteFor, saveNote, submitNote } = useLeadership();
  const note = noteFor(session.id);
  const [text, setText] = useState(note.text);
  const [savedAt, setSavedAt] = useState<string | null>(null);

  useEffect(() => {
    setText(noteFor(session.id).text);
    setSavedAt(null);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [session.id]);

  useEffect(() => {
    if (text === noteFor(session.id).text) return;
    const timer = window.setTimeout(() => {
      saveNote(session.id, text);
      setSavedAt(new Date().toLocaleTimeString("en-GB", { hour: "2-digit", minute: "2-digit" }));
    }, 900);
    return () => window.clearTimeout(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [text, session.id]);

  const download = () => {
    const body = `DILP Leadership Session notes\n${session.title}\n${dateFormat.format(
      new Date(`${session.date}T00:00:00`),
    )}\nSpeaker: ${session.speaker.name}\n\n${text}\n`;
    const url = URL.createObjectURL(new Blob([body], { type: "text/plain" }));
    const link = document.createElement("a");
    link.href = url;
    link.download = `dilp-${session.id}-notes.txt`;
    link.click();
    URL.revokeObjectURL(url);
  };

  return (
    <section className="ls-panel ls-notes" aria-labelledby="ls-notes-title">
      <div className="ls-panel__head">
        <div>
          <h3 id="ls-notes-title">Your notes</h3>
          <p>Saves automatically while you type. Submit when you are ready for review.</p>
        </div>
        <span className={`ls-status ls-status--${note.status}`}>
          {note.status === "reviewed" ? "Reviewed" : note.status === "submitted" ? "Submitted" : "Draft"}
        </span>
      </div>

      <textarea
        className="ls-notes__area"
        value={text}
        onChange={(event) => setText(event.target.value)}
        placeholder={`Start with the topic: ${session.topic}\n\n• What I learned\n• What I want to apply this week\n• A question I still have`}
        aria-label={`Notes for ${session.title}`}
        rows={9}
      />

      <div className="ls-notes__foot">
        <span className="ls-muted">
          {savedAt ? `Saved at ${savedAt}` : note.status === "reviewed" ? "Reviewed — locked" : "Autosave on"}
        </span>
        <div className="ls-notes__actions">
          <button type="button" className="ls-btn ls-btn--ghost" onClick={download} disabled={!text.trim()}>
            <Download size={14} /> Download
          </button>
          <button
            type="button"
            className="ls-btn ls-btn--gold"
            onClick={() => submitNote(session.id)}
            disabled={!text.trim() || note.status !== "draft"}
          >
            <Send size={14} /> Submit notes
          </button>
        </div>
      </div>

      {note.feedback && (
        <p className="ls-feedback">
          <MessageSquare size={14} /> <strong>Facilitator feedback:</strong> {note.feedback}
        </p>
      )}
    </section>
  );
}

function LiveWorkspace({ session }: { session: LeadershipSession }) {
  const { addQuestion, questions } = useLeadership();
  const [question, setQuestion] = useState("");
  const mine = questions.filter((item) => item.sessionId === session.id);
  const { start, end } = sessionWindow(session);

  return (
    <div className="ls-live">
      <div className="ls-live__banner">
        <span className="ls-live__dot" aria-hidden="true" />
        <span>Live now</span>
        <span className="ls-live__time">
          Until {end.toLocaleTimeString("en-GB", { hour: "2-digit", minute: "2-digit" })}
        </span>
      </div>

      <section className="ls-panel ls-meeting" aria-labelledby="ls-meeting-title">
        <div className="ls-panel__head">
          <div>
            <h3 id="ls-meeting-title">{session.title}</h3>
            <p>{session.topic}</p>
          </div>
          <span className="ls-status ls-status--live">
            <Radio size={12} /> Live
          </span>
        </div>

        <div className="ls-meeting__player">
          <Video size={34} aria-hidden="true" />
          <strong>Meeting opens in your meeting app</strong>
          <p>
            DILP does not host the meeting stream inside this page. Join securely in Zoom; your
            notes and the puppy assistant stay open here.
          </p>
          {session.meetingUrl ? (
            <a
              className="btn btn--gold"
              href={session.meetingUrl}
              target="_blank"
              rel="noopener noreferrer"
            >
              Join live session <ExternalLink size={15} />
            </a>
          ) : (
            <p className="ls-muted">The facilitator has not published a meeting link yet.</p>
          )}
        </div>

        {(session.meetingId || session.passcode) && (
          <dl className="ls-meeting__details">
            {session.meetingId && (
              <div>
                <dt>Meeting ID</dt>
                <dd>{session.meetingId}</dd>
              </div>
            )}
            {session.passcode && (
              <div>
                <dt>Passcode</dt>
                <dd>{session.passcode}</dd>
              </div>
            )}
            <div>
              <dt>Started</dt>
              <dd>{start.toLocaleTimeString("en-GB", { hour: "2-digit", minute: "2-digit" })}</dd>
            </div>
          </dl>
        )}

        <SpeakerCard session={session} />
      </section>

      <div className="ls-live__grid">
        <NotesWorkspace session={session} />
        <PuppyAssistant session={session} />
      </div>

      <div className="ls-live__grid">
        <section className="ls-panel" aria-labelledby="ls-res-title">
          <div className="ls-panel__head">
            <div>
              <h3 id="ls-res-title">Session resources</h3>
              <p>Only what the facilitator has published.</p>
            </div>
          </div>
          <ResourceList resources={session.resources} />
        </section>

        <section className="ls-panel" aria-labelledby="ls-q-title">
          <div className="ls-panel__head">
            <div>
              <h3 id="ls-q-title">Questions for the speaker</h3>
              <p>Your questions are saved with this session.</p>
            </div>
          </div>
          <form
            className="ls-question"
            onSubmit={(event) => {
              event.preventDefault();
              if (!question.trim()) return;
              addQuestion(session.id, question.trim());
              setQuestion("");
            }}
          >
            <input
              value={question}
              onChange={(event) => setQuestion(event.target.value)}
              placeholder="Ask something specific…"
              aria-label="Your question for the speaker"
            />
            <button type="submit" aria-label="Add question">
              <Send size={15} />
            </button>
          </form>
          {mine.length === 0 ? (
            <p className="ls-muted">No questions yet. Ask one while it is fresh.</p>
          ) : (
            <ul className="ls-questions">
              {mine.map((item) => (
                <li key={item.id}>
                  <span>{item.text}</span>
                  <em>Saved · {new Date(item.createdAt).toLocaleTimeString("en-GB", { hour: "2-digit", minute: "2-digit" })}</em>
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>
    </div>
  );
}

function UpcomingCard({ session }: { session: LeadershipSession }) {
  const { reminders, toggleReminder } = useLeadership();
  const { toast } = useLearner();
  const reminded = reminders.includes(session.id);
  const status = sessionStatus(session);
  const date = new Date(`${session.date}T00:00:00`);

  return (
    <section className="ls-upcoming" aria-labelledby="ls-upcoming-title">
      <div className="ls-upcoming__date" aria-hidden="true">
        <span>{shortMonth.format(date).toUpperCase()}</span>
        <strong>{shortDay.format(date)}</strong>
      </div>

      <div className="ls-upcoming__body">
        <div className="ls-upcoming__top">
          <span className={`ls-status ls-status--${status}`}>
            {status === "starting" ? "Starting soon" : "Upcoming"}
          </span>
          <span className="ls-upcoming__count">
            <Clock size={13} aria-hidden="true" /> starts in <Countdown session={session} />
          </span>
        </div>

        <h2 id="ls-upcoming-title">{session.title}</h2>
        <p className="ls-upcoming__topic">{session.topic}</p>
        <p className="ls-upcoming__desc">{session.description}</p>

        <div className="ls-upcoming__meta">
          <span>
            <CalendarDays size={14} aria-hidden="true" />
            {dateFormat.format(date)}
          </span>
          <span>
            <Clock size={14} aria-hidden="true" />
            {session.startTime} – {session.endTime}
          </span>
          <span>
            <Video size={14} aria-hidden="true" />
            {session.meetingUrl ? "Zoom meeting" : "Meeting link pending"}
          </span>
        </div>

        <SpeakerCard session={session} />

        <div className="ls-upcoming__actions">
          <button
            type="button"
            className={reminded ? "ls-btn ls-btn--soft" : "ls-btn ls-btn--gold"}
            onClick={() => {
              toggleReminder(session.id);
              toast(reminded ? "Reminder removed" : "Reminder saved for this session", "info");
            }}
            aria-pressed={reminded}
          >
            {reminded ? <BellRing size={15} /> : <Bell size={15} />}
            {reminded ? "Reminder set" : "Remind me"}
          </button>
          <button
            type="button"
            className="ls-btn ls-btn--ghost"
            onClick={() => downloadCalendar(session, session.speaker.name)}
          >
            <Download size={15} /> Add to calendar
          </button>
          {session.meetingUrl && (
            <a
              className="ls-btn ls-btn--primary"
              href={session.meetingUrl}
              target="_blank"
              rel="noopener noreferrer"
            >
              Meeting details <ExternalLink size={14} />
            </a>
          )}
        </div>
      </div>
    </section>
  );
}

function PreviousSession({ session }: { session: LeadershipSession }) {
  const [open, setOpen] = useState(false);
  const date = new Date(`${session.date}T00:00:00`);
  const hasRecording = Boolean(session.recordingUrl);

  return (
    <li className={open ? "ls-past is-open" : "ls-past"}>
      <button
        type="button"
        className="ls-past__head"
        onClick={() => setOpen((current) => !current)}
        aria-expanded={open}
      >
        <span className="ls-past__date">
          {shortDay.format(date)} {shortMonth.format(date)}
        </span>
        <span className="ls-past__title">
          <strong>{session.title}</strong>
          <em>
            {session.topic} · {session.speaker.name}
          </em>
        </span>
        <span className={hasRecording ? "ls-tag ls-tag--live" : "ls-tag"}>
          {hasRecording ? "Recording" : "No recording"}
        </span>
        <ChevronDown size={17} className="ls-past__chevron" aria-hidden="true" />
      </button>

      {open && (
        <div className="ls-past__body">
          {session.summary ? (
            <p className="ls-past__summary">{session.summary}</p>
          ) : (
            <p className="ls-muted">No summary was published for this session.</p>
          )}
          <SpeakerCard session={session} />
          <h4>Resources</h4>
          <ResourceList resources={session.resources} />
          <div className="ls-past__actions">
            {session.recordingUrl ? (
              <a
                className="ls-btn ls-btn--primary"
                href={session.recordingUrl}
                target="_blank"
                rel="noopener noreferrer"
              >
                <Video size={14} /> Watch recording
              </a>
            ) : (
              <span className="ls-muted">The recording has not been uploaded.</span>
            )}
            <button type="button" className="ls-btn ls-btn--ghost" onClick={() => setOpen(false)}>
              Close
            </button>
          </div>
          <NotesWorkspace session={session} />
        </div>
      )}
    </li>
  );
}

export default function LeadershipPage() {
  const { live, upcoming, previous, sessions, reminders } = useLeadership();
  const { account } = useAuth();

  const published = sessions.filter((session) => session.published);
  const upcomingReminders = reminders
    .map((id) => published.find((session) => session.id === id))
    .filter((session): session is LeadershipSession => Boolean(session));

  const allResources = useMemo(
    () =>
      published.flatMap((session) =>
        session.resources
          .filter((resource) => resource.url)
          .map((resource) => ({ ...resource, session: session.title })),
      ),
    [published],
  );

  return (
    <div className="ls-page">
      <header className="ls-hero">
        <div className="ls-hero__copy">
          <p className="eyebrow">Leadership &amp; professional development</p>
          <h1>Leadership Sessions</h1>
          <p className="ls-hero__lede">
            Speakers from industry on money, business, communication and career. Join live, take
            notes against the session, and keep every resource in one place.
          </p>
        </div>
        <div className="ls-hero__aside">
          <AnimatedAvatar
            variant={avatarVariantFor(account?.avatarModel ?? account?.gender ?? "female")}
            tone="blue"
            size="lg"
            name={account?.name ?? "Learner"}
            photo={account?.photo}
            mood="cheer"
          />
          <span>
            <strong>{account?.name?.split(" ")[0] ?? "Learner"}</strong>
            <em>{upcomingReminders.length} reminder(s) saved</em>
          </span>
        </div>
      </header>

      {live ? (
        <>
          <UpcomingBanner />
          <LiveWorkspace session={live} />
        </>
      ) : upcoming ? (
        <UpcomingCard session={upcoming} />
      ) : (
        <section className="ls-empty">
          <h2>No session is scheduled right now</h2>
          <p>
            The next Leadership Session will appear here as soon as the programme team publishes
            it. Meanwhile, the professional-development reading below is always open to you.
          </p>
          <ul>
            <li>
              <FileText size={16} aria-hidden="true" />
              Write a one-page reflection on a decision you made this week and what you would change.
            </li>
            <li>
              <FileText size={16} aria-hidden="true" />
              Practise a two-minute update: one point, one piece of evidence, one ask.
            </li>
            <li>
              <FileText size={16} aria-hidden="true" />
              Review your track's resources and pick one to read before the next session.
            </li>
          </ul>
        </section>
      )}

      {upcomingReminders.length > 0 && (
        <section className="ls-panel ls-reminders" aria-labelledby="ls-rem-head">
          <div className="ls-panel__head">
            <div>
              <h3 id="ls-rem-head">Your reminders</h3>
              <p>Saved on this device against your account.</p>
            </div>
          </div>
          <ul>
            {upcomingReminders.map((session) => (
              <li key={session.id}>
                <BellRing size={15} aria-hidden="true" />
                <span>
                  <strong>{session.title}</strong>
                  <em>
                    {dateFormat.format(new Date(`${session.date}T00:00:00`))} · {session.startTime}
                  </em>
                </span>
              </li>
            ))}
          </ul>
        </section>
      )}

      <section className="ls-history" aria-labelledby="ls-history-title">
        <div className="ls-section-head">
          <div>
            <p className="eyebrow">Recordings &amp; notes</p>
            <h2 id="ls-history-title">Previous sessions</h2>
          </div>
          <span className="ls-muted">{previous.length} session(s)</span>
        </div>

        {previous.length === 0 ? (
          <p className="ls-muted">
            No session has finished yet. Once one ends, its summary and any published recording
            appear here.
          </p>
        ) : (
          <ul className="ls-past-list">
            {previous.map((session) => (
              <PreviousSession key={session.id} session={session} />
            ))}
          </ul>
        )}
      </section>

      <section className="ls-panel" aria-labelledby="ls-library-title">
        <div className="ls-panel__head">
          <div>
            <h3 id="ls-library-title">Resource library</h3>
            <p>Everything published across sessions, in one list.</p>
          </div>
          <span className="ls-muted">{allResources.length} item(s)</span>
        </div>
        {allResources.length === 0 ? (
          <p className="ls-muted">No downloadable material has been published yet.</p>
        ) : (
          <ul className="ls-library">
            {allResources.map((resource) => (
              <li key={`${resource.session}-${resource.id}`}>
                <span className="ls-resource__kind">{resourceLabel[resource.kind]}</span>
                <span className="ls-resource__copy">
                  <strong>{resource.label}</strong>
                  <em>{resource.session}</em>
                </span>
                <a
                  className="ls-resource__action"
                  href={resource.url}
                  target="_blank"
                  rel="noopener noreferrer"
                >
                  Open <Link2 size={13} />
                </a>
              </li>
            ))}
          </ul>
        )}
      </section>

      <p className="ls-footnote">
        <Check size={13} aria-hidden="true" />
        Sessions, meeting details and materials are published by the programme team. 6 of 6 sample
        sessions in this prototype are placeholder content until Cedars confirms the real calendar.
      </p>
    </div>
  );
}

function UpcomingBanner() {
  const { upcoming } = useLeadership();
  if (!upcoming) return null;
  return (
    <div className="ls-next-banner">
      <CalendarDays size={16} aria-hidden="true" />
      <span>
        Next: <strong>{upcoming.title}</strong> · {dateFormat.format(new Date(`${upcoming.date}T00:00:00`))}{" "}
        at {upcoming.startTime}
      </span>
    </div>
  );
}
