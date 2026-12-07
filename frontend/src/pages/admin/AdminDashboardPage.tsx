import { useMemo, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import {
  BellRing,
  CalendarPlus,
  Check,
  ExternalLink,
  FileText,
  Inbox,
  LogOut,
  Radio,
  Trash2,
  UserRound,
  Video,
  X,
} from "lucide-react";

import { getProjects } from "../../data/projects";
import { trackMeta } from "../../data/tracks";
import { roleLabel, scopeTracks, useAdminAuth } from "../../state/adminAuth";
import { AdminsPanel, RewardsPanel } from "./AdminManagePanels";
import { useLeadership } from "../../state/LeadershipProvider";
import { learnerStorageKey } from "../../state/auth";
import type { LearnerSnapshot } from "../../types/learner";
import type { LeadershipSession } from "../../types/leadership";
import { sessionStatus } from "../../types/leadership";
import type { TrackId } from "../../types/landing";

const ACCOUNTS_KEY = "dilp.accounts.v1";

interface StoredAccount {
  id: string;
  name: string;
  email: string;
  trackId: TrackId;
  cohort: string;
  joined: string;
  plan: "sponsored" | "demo";
}

interface SubmissionRow {
  learner: string;
  accountId: string;
  projectId: string;
  title: string;
  status: string;
  submittedAt?: string;
  link?: string;
  trackName: string;
}

function readAccounts(): StoredAccount[] {
  try {
    const raw = window.localStorage.getItem(ACCOUNTS_KEY);
    const parsed = raw ? (JSON.parse(raw) as StoredAccount[]) : [];
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function readSnapshot(accountId: string): LearnerSnapshot | null {
  try {
    const raw = window.localStorage.getItem(learnerStorageKey(accountId));
    return raw ? (JSON.parse(raw) as LearnerSnapshot) : null;
  } catch {
    return null;
  }
}

const dateInput = new Date();
const defaultDate = new Date(dateInput.getTime() + 7 * 86_400_000).toISOString().slice(0, 10);

const emptyForm = {
  title: "",
  topic: "",
  description: "",
  speakerName: "",
  speakerRole: "",
  speakerBio: "",
  date: defaultDate,
  startTime: "18:00",
  endTime: "19:30",
  meetingUrl: "",
  meetingId: "",
  passcode: "",
  publish: true,
};

export default function AdminDashboardPage() {
  const { session, signOut } = useAdminAuth();
  const { sessions, upsertSession, deleteSession, setLive, notifications, sendNotification } =
    useLeadership();
  const navigate = useNavigate();
  const [tab, setTab] = useState<
    "overview" | "learners" | "sessions" | "submissions" | "notify" | "rewards" | "admins"
  >("overview");
  const [form, setForm] = useState(emptyForm);
  const [formError, setFormError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [refreshKey, setRefreshKey] = useState(0);
  const [noteForm, setNoteForm] = useState({ title: "", body: "", to: "/dashboard" });

  const accounts = useMemo(() => readAccounts(), [refreshKey]);

  const learners = useMemo(
    () =>
      accounts
        .filter((account) => (session ? scopeTracks(session.role).includes(account.trackId) : false))
        .map((account) => {
        const snapshot = readSnapshot(account.id);
        return {
          ...account,
          xp: snapshot?.xp ?? 0,
          streak: snapshot?.streak ?? 0,
          lessons: snapshot?.completedLessons.length ?? 0,
          lastActivity: snapshot?.activityLog?.at(-1)?.at,
        };
      }),
    [accounts, refreshKey],
  );

  const submissions = useMemo<SubmissionRow[]>(() => {
    const rows: SubmissionRow[] = [];
    for (const account of accounts) {
      if (!session || !scopeTracks(session.role).includes(account.trackId)) continue;
      const snapshot = readSnapshot(account.id);
      if (!snapshot) continue;
      for (const project of getProjects(snapshot.trackId)) {
        const progress = snapshot.projects[project.id];
        if (!progress || (progress.status !== "submitted" && progress.status !== "passed")) continue;
        rows.push({
          learner: account.name,
          accountId: account.id,
          projectId: project.id,
          title: project.title,
          status: progress.status,
          submittedAt: progress.submittedAt,
          link: progress.link,
          trackName: trackMeta[snapshot.trackId].name,
        });
      }
    }
    return rows;
  }, [accounts, refreshKey, session]);

  const pendingSubmissions = submissions.filter((row) => row.status === "submitted").length;
  const publishedSessions = sessions.filter((item) => item.published).length;

  const approveSubmission = (row: SubmissionRow) => {
    const snapshot = readSnapshot(row.accountId);
    if (!snapshot) return;
    const existing = snapshot.projects[row.projectId];
    if (!existing) return;
    const updated: LearnerSnapshot = {
      ...snapshot,
      projects: {
        ...snapshot.projects,
        [row.projectId]: { ...existing, status: "passed" },
      },
    };
    try {
      window.localStorage.setItem(learnerStorageKey(row.accountId), JSON.stringify(updated));
      setNotice(`${row.title} marked complete for ${row.learner}.`);
      setRefreshKey((value) => value + 1);
    } catch {
      setNotice("Could not save the review — storage is unavailable.");
    }
  };

  const createSession = () => {
    if (!form.title.trim() || !form.speakerName.trim() || !form.description.trim()) {
      setFormError("Title, speaker and description are required.");
      return;
    }
    const sessionRecord: LeadershipSession = {
      id: `ls-${form.title.toLowerCase().replace(/[^a-z0-9]+/g, "-").slice(0, 40)}-${Date.now()
        .toString(36)
        .slice(-4)}`,
      title: form.title.trim(),
      topic: form.topic.trim() || "Leadership and professional development",
      description: form.description.trim(),
      speaker: {
        name: form.speakerName.trim(),
        role: form.speakerRole.trim() || "Guest speaker",
        bio: form.speakerBio.trim(),
      },
      date: form.date,
      startTime: form.startTime,
      endTime: form.endTime,
      meetingUrl: form.meetingUrl.trim() || undefined,
      meetingId: form.meetingId.trim() || undefined,
      passcode: form.passcode.trim() || undefined,
      isLive: false,
      published: form.publish,
      resources: [],
      createdAt: new Date().toISOString(),
    };
    upsertSession(sessionRecord);
    if (form.publish) {
      sendNotification({
        title: `New leadership session: ${sessionRecord.title}`,
        body: `${sessionRecord.speaker.name} on ${sessionRecord.date} at ${sessionRecord.startTime}.`,
        kind: "session",
        to: "/leadership",
      });
    }
    setForm(emptyForm);
    setFormError(null);
    setNotice(form.publish ? "Session published and learners notified." : "Session saved as a draft.");
  };

  const statusLabel = (item: LeadershipSession) => {
    if (!item.published) return "Draft";
    const status = sessionStatus(item);
    return status.charAt(0).toUpperCase() + status.slice(1);
  };

  return (
    <div className="admin">
      <aside className="admin__side">
        <Link className="admin__brand" to="/admin/dashboard">
          <img src="/brand/dilp-mark.png" alt="" />
          <span>
            <strong>DILP Admin</strong>
            <em>Cedars Productivity Centre</em>
          </span>
        </Link>

        <nav aria-label="Admin sections">
          {[
            { id: "overview" as const, label: "Overview" },
            { id: "learners" as const, label: "Learners" },
            { id: "sessions" as const, label: "Leadership sessions" },
            { id: "submissions" as const, label: "Submissions" },
            { id: "notify" as const, label: "Notifications" },
            { id: "rewards" as const, label: "Coin rewards" },
            { id: "admins" as const, label: "Administrators" },
          ]
            .filter((item) => item.id !== "admins" || session?.role === "super")
            .map((item) => (
            <button
              key={item.id}
              type="button"
              className={tab === item.id ? "admin__nav is-active" : "admin__nav"}
              onClick={() => setTab(item.id)}
            >
              {item.label}
              {item.id === "submissions" && pendingSubmissions > 0 && (
                <span className="admin__badge">{pendingSubmissions}</span>
              )}
            </button>
          ))}
        </nav>

        <div className="admin__side-foot">
          <span>
            {session?.name}
            <em>
              {session ? roleLabel[session.role] : "Administrator"} · {session?.email}
            </em>
          </span>
          <button
            type="button"
            onClick={() => {
              signOut();
              navigate("/admin/login");
            }}
          >
            <LogOut size={15} /> Sign out
          </button>
          <Link to="/">Back to the learner site</Link>
        </div>
      </aside>

      <main className="admin__main">
        <header className="admin__head">
          <div>
            <p className="eyebrow">Administration</p>
            <h1>
              {tab === "overview"
                ? "Programme overview"
                : tab === "learners"
                  ? "Learner management"
                  : tab === "sessions"
                    ? "Leadership sessions"
                    : tab === "submissions"
                      ? "Submission review"
                      : tab === "rewards"
                        ? "Coin reward configuration"
                        : tab === "admins"
                          ? "Administrator accounts"
                          : "Notifications"}
            </h1>
          </div>
          {session && (
            <span className="admin__pill">
              {session.name} · {roleLabel[session.role]} ·{" "}
              {scopeTracks(session.role).length === 5
                ? "all tracks"
                : trackMeta[scopeTracks(session.role)[0]].name}
            </span>
          )}
        </header>

        {notice && (
          <p className="admin-notice" role="status">
            <Check size={15} /> {notice}
            <button type="button" aria-label="Dismiss" onClick={() => setNotice(null)}>
              <X size={14} />
            </button>
          </p>
        )}

        {tab === "overview" && (
          <>
            <div className="admin__kpis">
              <div>
                <strong>{learners.length}</strong>
                <span>Registered learners</span>
              </div>
              <div>
                <strong>{learners.filter((item) => item.xp > 0).length}</strong>
                <span>Active learners</span>
              </div>
              <div>
                <strong>{pendingSubmissions}</strong>
                <span>Awaiting review</span>
              </div>
              <div>
                <strong>{publishedSessions}</strong>
                <span>Published sessions</span>
              </div>
            </div>

            <section className="admin__panel">
              <h2>Recent learner activity</h2>
              {learners.length === 0 ? (
                <p className="admin__muted">No learners have registered in this browser yet.</p>
              ) : (
                <ul className="admin__activity">
                  {learners
                    .slice()
                    .sort((a, b) => (b.lastActivity ?? "").localeCompare(a.lastActivity ?? ""))
                    .slice(0, 6)
                    .map((learner) => (
                      <li key={learner.id}>
                        <span className="admin__avatar-placeholder" aria-hidden="true">
                          <UserRound size={15} />
                        </span>
                        <span>
                          <strong>{learner.name}</strong>
                          <em>
                            {learner.trackId ? trackMeta[learner.trackId].name : "No track"} ·{" "}
                            {learner.lessons} lessons · {learner.xp} XP
                          </em>
                        </span>
                        <span className="admin__when">
                          {learner.lastActivity
                            ? new Date(learner.lastActivity).toLocaleDateString("en-GB")
                            : "No activity"}
                        </span>
                      </li>
                    ))}
                </ul>
              )}
            </section>

            <p className="admin__caveat">
              These figures are read from the learner records stored in this browser. A deployed
              DILP reads the same fields from PostgreSQL through the FastAPI service, with
              administrator permissions checked per request.
            </p>
          </>
        )}

        {tab === "learners" && (
          <section className="admin__panel">
            <div className="admin__panel-head">
              <h2>Registered learners</h2>
              <span className="admin__muted">{learners.length} total</span>
            </div>
            {learners.length === 0 ? (
              <p className="admin__muted">No learners yet.</p>
            ) : (
              <div className="admin__table-wrap">
                <table className="admin__table">
                  <thead>
                    <tr>
                      <th>Learner</th>
                      <th>Track</th>
                      <th>Cohort</th>
                      <th>XP</th>
                      <th>Lessons</th>
                      <th>Streak</th>
                      <th>Account</th>
                    </tr>
                  </thead>
                  <tbody>
                    {learners.map((learner) => (
                      <tr key={learner.id}>
                        <td>
                          <strong>{learner.name}</strong>
                          <em>{learner.email}</em>
                        </td>
                        <td>{trackMeta[learner.trackId]?.name ?? "—"}</td>
                        <td>{learner.cohort}</td>
                        <td>{learner.xp}</td>
                        <td>{learner.lessons}</td>
                        <td>{learner.streak}</td>
                        <td>{learner.plan === "demo" ? "Demo" : "Sponsored"}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
            <p className="admin__caveat">
              Registration is currently automatic, so there is no approval queue to clear. Account
              suspension and track changes are deliberately not exposed here until the API can
              authorise them.
            </p>
          </section>
        )}

        {tab === "sessions" && (
          <>
            <section className="admin__panel">
              <div className="admin__panel-head">
                <h2>
                  <CalendarPlus size={17} aria-hidden="true" /> Create a session
                </h2>
              </div>

              <div className="admin__form">
                <label className="admin-field">
                  <span>Title *</span>
                  <input
                    value={form.title}
                    onChange={(event) => setForm({ ...form, title: event.target.value })}
                    placeholder="Money that works while you sleep"
                  />
                </label>
                <label className="admin-field">
                  <span>Topic</span>
                  <input
                    value={form.topic}
                    onChange={(event) => setForm({ ...form, topic: event.target.value })}
                    placeholder="Personal finance and investing"
                  />
                </label>
                <label className="admin-field admin__span-2">
                  <span>Description *</span>
                  <textarea
                    rows={3}
                    value={form.description}
                    onChange={(event) => setForm({ ...form, description: event.target.value })}
                    placeholder="What the session covers and who it is for."
                  />
                </label>

                <label className="admin-field">
                  <span>Speaker name *</span>
                  <input
                    value={form.speakerName}
                    onChange={(event) => setForm({ ...form, speakerName: event.target.value })}
                  />
                </label>
                <label className="admin-field">
                  <span>Speaker role</span>
                  <input
                    value={form.speakerRole}
                    onChange={(event) => setForm({ ...form, speakerRole: event.target.value })}
                  />
                </label>
                <label className="admin-field admin__span-2">
                  <span>Speaker bio</span>
                  <input
                    value={form.speakerBio}
                    onChange={(event) => setForm({ ...form, speakerBio: event.target.value })}
                  />
                </label>

                <label className="admin-field">
                  <span>Date</span>
                  <input
                    type="date"
                    value={form.date}
                    onChange={(event) => setForm({ ...form, date: event.target.value })}
                  />
                </label>
                <label className="admin-field">
                  <span>Start / end</span>
                  <span className="admin__time">
                    <input
                      type="time"
                      value={form.startTime}
                      onChange={(event) => setForm({ ...form, startTime: event.target.value })}
                    />
                    <input
                      type="time"
                      value={form.endTime}
                      onChange={(event) => setForm({ ...form, endTime: event.target.value })}
                    />
                  </span>
                </label>

                <label className="admin-field admin__span-2">
                  <span>Meeting link</span>
                  <input
                    value={form.meetingUrl}
                    onChange={(event) => setForm({ ...form, meetingUrl: event.target.value })}
                    placeholder="https://zoom.us/j/…"
                  />
                </label>
                <label className="admin-field">
                  <span>Meeting ID</span>
                  <input
                    value={form.meetingId}
                    onChange={(event) => setForm({ ...form, meetingId: event.target.value })}
                  />
                </label>
                <label className="admin-field">
                  <span>Passcode</span>
                  <input
                    value={form.passcode}
                    onChange={(event) => setForm({ ...form, passcode: event.target.value })}
                  />
                </label>

                <label className="admin__check admin__span-2">
                  <input
                    type="checkbox"
                    checked={form.publish}
                    onChange={(event) => setForm({ ...form, publish: event.target.checked })}
                  />
                  Publish immediately and notify learners
                </label>

                {formError && <p className="admin__error admin__span-2">{formError}</p>}

                <div className="admin__actions admin__span-2">
                  <button type="button" className="ls-btn ls-btn--gold" onClick={createSession}>
                    <Check size={15} /> {form.publish ? "Publish session" : "Save draft"}
                  </button>
                  <button
                    type="button"
                    className="ls-btn ls-btn--ghost"
                    onClick={() => {
                      setForm(emptyForm);
                      setFormError(null);
                    }}
                  >
                    Clear form
                  </button>
                </div>
              </div>
            </section>

            <section className="admin__panel">
              <div className="admin__panel-head">
                <h2>All sessions</h2>
                <span className="admin__muted">{sessions.length} record(s)</span>
              </div>
              <div className="admin__table-wrap">
                <table className="admin__table">
                  <thead>
                    <tr>
                      <th>Session</th>
                      <th>Speaker</th>
                      <th>Schedule</th>
                      <th>Status</th>
                      <th>Actions</th>
                    </tr>
                  </thead>
                  <tbody>
                    {sessions.map((item) => (
                      <tr key={item.id}>
                        <td>
                          <strong>{item.title}</strong>
                          <em>{item.topic}</em>
                        </td>
                        <td>
                          {item.speaker.name}
                          <em>{item.speaker.role}</em>
                        </td>
                        <td>
                          {item.date}
                          <em>
                            {item.startTime}–{item.endTime}
                          </em>
                        </td>
                        <td>
                          <span className={`ls-status ls-status--${item.published ? sessionStatus(item) : "draft"}`}>
                            {statusLabel(item)}
                          </span>
                        </td>
                        <td>
                          <div className="admin__row-actions">
                            <button
                              type="button"
                              onClick={() => upsertSession({ ...item, published: !item.published })}
                            >
                              {item.published ? "Unpublish" : "Publish"}
                            </button>
                            <button
                              type="button"
                              onClick={() => setLive(item.id, !item.isLive)}
                              className={item.isLive ? "is-live" : undefined}
                            >
                              <Radio size={12} /> {item.isLive ? "End live" : "Go live"}
                            </button>
                            <a href="/leadership" target="_blank" rel="noopener noreferrer">
                              <ExternalLink size={12} /> View
                            </a>
                            <button
                              type="button"
                              className="is-danger"
                              onClick={() => {
                                if (window.confirm(`Delete "${item.title}"?`)) deleteSession(item.id);
                              }}
                            >
                              <Trash2 size={12} /> Delete
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              <p className="admin__caveat">
                “Go live” flips the learner page into the live workspace with the join button,
                notes and puppy assistant. Ending it returns the page to the normal schedule.
              </p>
            </section>
          </>
        )}

        {tab === "submissions" && (
          <section className="admin__panel">
            <div className="admin__panel-head">
              <h2>
                <Inbox size={17} aria-hidden="true" /> Project submissions
              </h2>
              <span className="admin__muted">{pendingSubmissions} awaiting review</span>
            </div>

            {submissions.length === 0 ? (
              <p className="admin__muted">No project work has been submitted yet.</p>
            ) : (
              <ul className="admin__submissions">
                {submissions.map((row) => (
                  <li key={`${row.accountId}-${row.projectId}`}>
                    <span className="admin__sub-icon" aria-hidden="true">
                      <FileText size={16} />
                    </span>
                    <span className="admin__sub-copy">
                      <strong>{row.title}</strong>
                      <em>
                        {row.learner} · {row.trackName}
                        {row.submittedAt ? ` · submitted ${row.submittedAt}` : ""}
                      </em>
                      {row.link && (
                        <a href={row.link} target="_blank" rel="noopener noreferrer">
                          Open submitted work <ExternalLink size={12} />
                        </a>
                      )}
                    </span>
                    <span className={row.status === "passed" ? "ls-status ls-status--reviewed" : "ls-status ls-status--starting"}>
                      {row.status === "passed" ? "Reviewed" : "Awaiting review"}
                    </span>
                    {row.status !== "passed" && (
                      <button
                        type="button"
                        className="ls-btn ls-btn--gold"
                        onClick={() => approveSubmission(row)}
                      >
                        <Check size={14} /> Mark complete
                      </button>
                    )}
                  </li>
                ))}
              </ul>
            )}

            <p className="admin__caveat">
              Reviewing a submission writes the result back to that learner's record so their
              project status and dashboard update immediately.
            </p>
          </section>
        )}

        {tab === "notify" && (
          <>
            <section className="admin__panel">
              <div className="admin__panel-head">
                <h2>
                  <BellRing size={17} aria-hidden="true" /> Send a notification
                </h2>
              </div>

              <div className="admin__form">
                <label className="admin-field admin__span-2">
                  <span>Title</span>
                  <input
                    value={noteForm.title}
                    onChange={(event) => setNoteForm({ ...noteForm, title: event.target.value })}
                    placeholder="Week 3 materials are live"
                  />
                </label>
                <label className="admin-field admin__span-2">
                  <span>Message</span>
                  <textarea
                    rows={3}
                    value={noteForm.body}
                    onChange={(event) => setNoteForm({ ...noteForm, body: event.target.value })}
                  />
                </label>
                <label className="admin-field">
                  <span>Opens</span>
                  <select
                    value={noteForm.to}
                    onChange={(event) => setNoteForm({ ...noteForm, to: event.target.value })}
                  >
                    <option value="/dashboard">Dashboard</option>
                    <option value="/leadership">Leadership Sessions</option>
                    <option value="/learn">My Learning</option>
                    <option value="/achievements">Achievements</option>
                  </select>
                </label>
                <div className="admin__actions admin__span-2">
                  <button
                    type="button"
                    className="ls-btn ls-btn--gold"
                    onClick={() => {
                      if (!noteForm.title.trim() || !noteForm.body.trim()) return;
                      sendNotification({
                        title: noteForm.title.trim(),
                        body: noteForm.body.trim(),
                        kind: "announcement",
                        to: noteForm.to,
                      });
                      setNoteForm({ title: "", body: "", to: "/dashboard" });
                      setNotice("Notification sent to learners.");
                    }}
                  >
                    <Check size={15} /> Send notification
                  </button>
                </div>
              </div>
            </section>

            <section className="admin__panel">
              <h2>Sent notifications</h2>
              {notifications.length === 0 ? (
                <p className="admin__muted">Nothing has been sent yet.</p>
              ) : (
                <ul className="admin__activity">
                  {[...notifications].reverse().slice(0, 10).map((item) => (
                    <li key={item.id}>
                      <span className="admin__sub-icon" aria-hidden="true">
                        <BellRing size={15} />
                      </span>
                      <span>
                        <strong>{item.title}</strong>
                        <em>{item.body}</em>
                      </span>
                      <span className="admin__when">
                        {new Date(item.createdAt).toLocaleDateString("en-GB")}
                      </span>
                    </li>
                  ))}
                </ul>
              )}
            </section>
          </>
        )}

        {tab === "rewards" && session && <RewardsPanel role={session.role} />}

        {tab === "admins" && <AdminsPanel />}

        {tab === "sessions" && (
          <p className="admin__footnote">
            <Video size={13} aria-hidden="true" /> Zoom links are published to learners as a join
            link; DILP does not embed the meeting stream because consumer Zoom links are not
            designed for embedding.
          </p>
        )}
      </main>
    </div>
  );
}
