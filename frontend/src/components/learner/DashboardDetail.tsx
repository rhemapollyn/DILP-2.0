import { useMemo, useState } from "react";
import {
  BookOpen,
  CalendarDays,
  Check,
  Coins,
  Download,
  Flame,
  Link2,
  Lock,
  Share2,
  Star,
  Target,
  Trophy,
  Zap,
} from "lucide-react";

import { Modal } from "../common/Modal";
import { ShareStudio } from "../gamification/ShareStudio";
import { Button } from "../common/Button";
import { ProgressBar } from "../common/ProgressBar";
import { AnimatedAvatar, avatarVariantFor } from "../common/AnimatedAvatar";
import type { AchievementProgress } from "../../state/LearnerProvider";
import { useLearner } from "../../state/LearnerProvider";
import { useAuth } from "../../state/auth";
import type { ActivityLogEntry, Deadline } from "../../types/learner";

export type StatKind = "days" | "xp" | "coins" | "lessons" | "achievements";

const dayFormat = new Intl.DateTimeFormat("en-GB", {
  weekday: "short",
  day: "numeric",
  month: "short",
});
const longDay = new Intl.DateTimeFormat("en-GB", {
  weekday: "long",
  day: "numeric",
  month: "long",
  year: "numeric",
});

function dayKey(iso: string): string {
  const date = new Date(iso);
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(
    date.getDate(),
  ).padStart(2, "0")}`;
}

function daysAgoKey(offset: number): string {
  const date = new Date();
  date.setDate(date.getDate() - offset);
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(
    date.getDate(),
  ).padStart(2, "0")}`;
}

function startOfWeek(): Date {
  const date = new Date();
  const shift = (date.getDay() + 6) % 7;
  date.setDate(date.getDate() - shift);
  date.setHours(0, 0, 0, 0);
  return date;
}

export function StatDetailModal({ kind, onClose }: { kind: StatKind | null; onClose: () => void }) {
  const { snapshot, activityLog, coinLedger, level, weeks, achievementProgress, track } =
    useLearner();
  const { account } = useAuth();
  const [selectedDay, setSelectedDay] = useState<string | null>(null);
  const [shareTarget, setShareTarget] = useState<AchievementProgress | null>(null);
  const [statShare, setStatShare] = useState(false);

  const byDay = useMemo(() => {
    const map = new Map<string, ActivityLogEntry[]>();
    for (const entry of activityLog) {
      const key = dayKey(entry.at);
      map.set(key, [...(map.get(key) ?? []), entry]);
    }
    return map;
  }, [activityLog]);

  const totals = useMemo(() => {
    const now = new Date();
    const weekStart = startOfWeek().getTime();
    const monthStart = new Date(now.getFullYear(), now.getMonth(), 1).getTime();
    const today = dayKey(now.toISOString());

    return activityLog.reduce(
      (acc, entry) => {
        const at = new Date(entry.at).getTime();
        acc.all += entry.xp;
        acc.coins += entry.coins;
        if (dayKey(entry.at) === today) acc.today += entry.xp;
        if (at >= weekStart) acc.week += entry.xp;
        if (at >= monthStart) acc.month += entry.xp;
        return acc;
      },
      { today: 0, week: 0, month: 0, all: 0, coins: 0 },
    );
  }, [activityLog]);

  const lessonIndex = useMemo(() => {
    const map = new Map<string, { title: string; week: number }>();
    for (const week of weeks) {
      for (const module of week.modules) {
        for (const lesson of module.lessons) {
          map.set(lesson.id, { title: lesson.title, week: week.number });
        }
      }
    }
    return map;
  }, [weeks]);

  const completedLessonRows = snapshot.completedLessons.map((id) => {
    const meta = lessonIndex.get(id);
    const logged = [...activityLog]
      .reverse()
      .find((entry) => entry.kind === "lesson" && entry.label === meta?.title);
    return {
      id,
      title: meta?.title ?? id,
      week: meta?.week,
      date: logged ? new Date(logged.at).toISOString().slice(0, 10) : undefined,
    };
  });

  const earnedAchievements = achievementProgress.filter((item) => item.unlocked);

  const title =
    kind === "days"
      ? "Learning days"
      : kind === "xp"
        ? "XP earned"
        : kind === "coins"
          ? "DILP coins"
          : kind === "lessons"
            ? "Lessons completed"
            : "Achievements";

  const calendar = Array.from({ length: 28 }, (_, index) => {
    const offset = 27 - index;
    const key = daysAgoKey(offset);
    const entries = byDay.get(key) ?? [];
    return {
      key,
      entries,
      xp: entries.reduce((sum, entry) => sum + entry.xp, 0),
      offset,
    };
  });

  const activeDay = selectedDay ?? calendar[calendar.length - 1]?.key ?? null;
  const activeEntries = activeDay ? (byDay.get(activeDay) ?? []) : [];

  const statSharePayload = kind
    ? {
        title:
          kind === "days"
            ? `${snapshot.streak}-day learning streak`
            : kind === "xp"
              ? `${snapshot.xp.toLocaleString("en-GB")} XP earned`
              : kind === "coins"
                ? `${(snapshot.coins ?? 0).toLocaleString("en-GB")} DILP coins`
                : kind === "lessons"
                  ? `${snapshot.completedLessons.length} lessons completed`
                  : `${earnedAchievements.length} achievements unlocked`,
        kicker: "DILP milestone",
        description:
          kind === "days"
            ? `Learning consistently on the ${track.name} track at DILP, Cedars Productivity Centre.`
            : kind === "xp"
              ? `Progress recorded from real completed work on the ${track.name} track.`
              : kind === "coins"
                ? `Coins earned from verified lessons, practice and assessments.`
                : kind === "lessons"
                  ? `Lessons completed and recorded on the ${track.name} track.`
                  : `Badges earned by meeting real, verifiable conditions.`,
        learnerName: snapshot.name,
        trackName: track.name,
        dateLabel: new Date().toLocaleDateString("en-GB", {
          day: "numeric",
          month: "long",
          year: "numeric",
        }),
        photo: account?.photo,
        xp: kind === "xp" ? snapshot.xp : undefined,
        coins: kind === "coins" ? (snapshot.coins ?? 0) : undefined,
        facts: [`Level ${level.level}`],
        path: "/dashboard",
        slug: `stat-${kind}`,
      }
    : null;

  return (
    <>
      <Modal open={Boolean(kind)} onClose={onClose} eyebrow="Your record" title={title}>
        {kind === "days" && (
          <div className="dd dd--fire">
            <div className="dd__facts">
              <div>
                <strong>{snapshot.streak}</strong>
                <span>day streak</span>
              </div>
              <div>
                <strong>{byDay.size}</strong>
                <span>active days recorded</span>
              </div>
              <div>
                <strong>{totals.today}</strong>
                <span>XP today</span>
              </div>
            </div>

            <div className="dd__calendar" role="grid" aria-label="Last four weeks of learning">
              {calendar.map((day) => {
                const hasActivity = day.entries.length > 0;
                const isActive = day.key === activeDay;
                return (
                  <button
                    key={day.key}
                    type="button"
                    role="gridcell"
                    className={[
                      "dd__day",
                      hasActivity ? "has-activity" : "",
                      isActive ? "is-active" : "",
                    ]
                      .filter(Boolean)
                      .join(" ")}
                    aria-label={`${longDay.format(new Date(day.key))}${
                      hasActivity ? `, ${day.entries.length} activities, ${day.xp} XP` : ", no activity"
                    }`}
                    onClick={() => setSelectedDay(day.key)}
                  >
                    <span>{new Date(day.key).getDate()}</span>
                    {hasActivity && <i aria-hidden="true" />}
                  </button>
                );
              })}
            </div>
            <p className="dd__hint">Darker squares are days you earned XP. Pick a day to see what you did.</p>

            <h3 className="dd__sub">
              {activeDay ? longDay.format(new Date(activeDay)) : "No day selected"}
            </h3>
            {activeEntries.length === 0 ? (
              <p className="dd__empty">
                Nothing recorded on this day. {snapshot.streak > 0 ? `Your ${snapshot.streak}-day streak is still live.` : "Start a short lesson to begin a streak."}
              </p>
            ) : (
              <ul className="dd__log">
                {activeEntries.map((entry) => (
                  <li key={entry.id} className={`dd__row dd__row--${entry.kind}`}>
                    <span className="dd__ic" aria-hidden="true">
                      {entry.kind === "lesson" ? <BookOpen size={15} /> : <Zap size={15} />}
                    </span>
                    <span className="dd__copy">
                      <strong>{entry.label}</strong>
                      {entry.detail && <em>{entry.detail}</em>}
                    </span>
                    {entry.xp > 0 && <span className="dd__xp">+{entry.xp} XP</span>}
                  </li>
                ))}
              </ul>
            )}
          </div>
        )}

        {kind === "xp" && (
          <div className="dd dd--fire">
            <div className="dd__facts">
              <div>
                <strong>{snapshot.xp.toLocaleString("en-GB")}</strong>
                <span>total XP</span>
              </div>
              <div>
                <strong>{totals.today}</strong>
                <span>today</span>
              </div>
              <div>
                <strong>{totals.week}</strong>
                <span>this week</span>
              </div>
              <div>
                <strong>{totals.month}</strong>
                <span>this month</span>
              </div>
            </div>

            <div className="dd__level">
              <ProgressBar value={level.percent} label={`Level ${level.level} progress`} tone="gold" />
              <span>
                Level {level.level} · {Math.max(0, level.next - snapshot.xp)} XP to level {level.level + 1}
              </span>
            </div>

            <h3 className="dd__sub">Reward history</h3>
            {activityLog.length === 0 ? (
              <p className="dd__empty">No XP recorded yet. Complete a lesson and it will appear here.</p>
            ) : (
              <ul className="dd__log">
                {[...activityLog]
                  .reverse()
                  .filter((entry) => entry.xp > 0)
                  .slice(0, 12)
                  .map((entry) => (
                    <li key={entry.id} className={`dd__row dd__row--${entry.kind}`}>
                      <span className="dd__copy">
                        <strong>{entry.label}</strong>
                        <em>{dayFormat.format(new Date(entry.at))}</em>
                      </span>
                      <span className="dd__xp">+{entry.xp} XP</span>
                    </li>
                  ))}
              </ul>
            )}
            <p className="dd__hint">
              Totals here are calculated from your recorded activity, not estimated.
            </p>
          </div>
        )}

        {kind === "coins" && (
          <div className="dd dd--fire">
            <div className="dd__facts">
              <div>
                <strong>{snapshot.coins ?? 0}</strong>
                <span>current balance</span>
              </div>
              <div>
                <strong>{totals.coins}</strong>
                <span>coins recorded</span>
              </div>
            </div>
            <h3 className="dd__sub">Where your coins came from</h3>
            {coinLedger.length === 0 ? (
              <p className="dd__empty">No coins earned yet. Lessons, practice and assessments all pay out.</p>
            ) : (
              <ul className="dd__log">
                {[...coinLedger]
                  .reverse()
                  .slice(0, 14)
                  .map((entry) => (
                    <li key={entry.id} className="dd__row">
                      <span className="dd__ic" aria-hidden="true">
                        <Coins size={15} />
                      </span>
                      <span className="dd__copy">
                        <strong>{entry.reason}</strong>
                        <em>
                          {dayFormat.format(new Date(entry.at))} · {entry.activity.replace("-", " ")}
                        </em>
                      </span>
                      <span className="dd__xp">+{entry.amount}</span>
                    </li>
                  ))}
              </ul>
            )}
            <p className="dd__hint">
              Every row is one confirmed ledger entry with a unique key, so a refresh or repeated
              submission cannot pay the same reward twice.
            </p>
          </div>
        )}

        {kind === "lessons" && (
          <div className="dd dd--fire">
            <div className="dd__facts">
              <div>
                <strong>{snapshot.completedLessons.length}</strong>
                <span>lessons completed</span>
              </div>
              <div>
                <strong>{weeks.reduce((sum, week) => sum + week.modules.reduce((n, m) => n + m.lessons.length, 0), 0)}</strong>
                <span>in this track</span>
              </div>
            </div>

            <div className="dd__level">
              <ProgressBar
                value={
                  snapshot.completedLessons.length
                    ? Math.round(
                        (snapshot.completedLessons.length /
                          weeks.reduce(
                            (sum, week) =>
                              sum + week.modules.reduce((n, m) => n + m.lessons.length, 0),
                            0,
                          )) *
                          100,
                      )
                    : 0
                }
                label="Track completion"
                tone="blue"
              />
              <span>{track.name}</span>
            </div>

            <h3 className="dd__sub">Completion record</h3>
            {completedLessonRows.length === 0 ? (
              <p className="dd__empty">No lessons completed yet. Your first one is waiting in My Learning.</p>
            ) : (
              <ul className="dd__log">
                {completedLessonRows.slice(0, 16).map((row) => (
                  <li key={row.id} className="dd__row">
                    <span className="dd__ic" aria-hidden="true">
                      <Check size={15} />
                    </span>
                    <span className="dd__copy">
                      <strong>{row.title}</strong>
                      <em>{row.week ? `Week ${row.week}` : "Track lesson"}</em>
                    </span>
                    {row.date && <span className="dd__xp">{row.date}</span>}
                  </li>
                ))}
              </ul>
            )}
          </div>
        )}

        {kind === "achievements" && (
          <div className="dd dd--fire">
            <p className="dd__hint">
              {earnedAchievements.length} of {achievementProgress.length} unlocked. Sharing builds an
              image on your device — nothing is posted until you confirm it on LinkedIn.
            </p>
            <ul className="dd__badges">
              {achievementProgress.map((achievement) => (
                <li
                  key={achievement.id}
                  className={achievement.unlocked ? "dd__badge is-unlocked" : "dd__badge"}
                >
                  <span className="dd__badge-mark" aria-hidden="true">
                    {achievement.unlocked ? <Trophy size={18} /> : <Lock size={15} />}
                  </span>
                  <span className="dd__badge-copy">
                    <strong>{achievement.name}</strong>
                    <em>{achievement.description}</em>
                    {!achievement.unlocked && (
                      <ProgressBar value={achievement.progress} size="sm" label={achievement.name} />
                    )}
                  </span>
                  {achievement.unlocked && (
                    <button
                      type="button"
                      className="dd__share"
                      onClick={() => setShareTarget(achievement)}
                    >
                      <Share2 size={14} /> Share
                    </button>
                  )}
                </li>
              ))}
            </ul>
            {kind === "achievements" && (
              <p className="dd__hint">
                Open any badge on the Achievements page to reveal its detail and share it.
              </p>
            )}
          </div>
        )}

        <div className="dd__share-row">
          <Button variant="soft" icon={<Share2 size={14} />} onClick={() => setStatShare(true)}>
            Share this milestone
          </Button>
        </div>
      </Modal>

      <Modal open={statShare} onClose={() => setStatShare(false)} eyebrow="Share" title={title}>
        {statSharePayload && <ShareStudio payload={statSharePayload} />}
      </Modal>

      <ShareAchievementModal
        achievement={shareTarget}
        onClose={() => setShareTarget(null)}
        learnerName={snapshot.name}
        trackName={track.name}
        photo={account?.photo}
      />
    </>
  );
}

/* ------------------------------------------------------------- deadline */

export function DeadlineDetailModal({
  deadline,
  completed,
  onClose,
}: {
  deadline: Deadline | null;
  completed?: boolean;
  onClose: () => void;
}) {
  if (!deadline) return null;

  const due = deadline.due ? new Date(`${deadline.due}T23:59:00`) : null;
  const diffMs = due ? due.getTime() - Date.now() : 0;
  const days = Math.ceil(diffMs / 86_400_000);
  const overdue = !completed && due !== null && diffMs < 0;
  const state = completed ? "complete" : overdue ? "overdue" : days <= 1 ? "urgent" : "open";

  return (
    <Modal open onClose={onClose} eyebrow={deadline.course} title={deadline.title}>
      <div className="dd">
        <div className="dd__meta">
          <span className={`dd__pill dd__pill--${state}`}>
            {completed ? "Completed" : overdue ? "Overdue" : days <= 1 ? "Due within 24 hours" : "Open"}
          </span>
          <span className="dd__meta-date">
            <CalendarDays size={14} aria-hidden="true" />
            {due ? longDay.format(due) : deadline.when}
          </span>
        </div>

        <p className="dd__body">{deadline.description ?? deadline.detail}</p>

        <dl className="dd__dl">
          <div>
            <dt>Course</dt>
            <dd>{deadline.course ?? "DILP programme"}</dd>
          </div>
          <div>
            <dt>Module</dt>
            <dd>{deadline.module ?? deadline.detail}</dd>
          </div>
          <div>
            <dt>Status</dt>
            <dd>{completed ? "Completed and saved" : overdue ? `Overdue by ${Math.abs(days)} day(s)` : `${days} day(s) remaining`}</dd>
          </div>
        </dl>

        {deadline.requirements && (
          <>
            <h3 className="dd__sub">Submission requirements</h3>
            <ul className="dd__checks">
              {deadline.requirements.map((requirement) => (
                <li key={requirement}>
                  <Check size={14} aria-hidden="true" />
                  {requirement}
                </li>
              ))}
            </ul>
          </>
        )}

        {deadline.materials && (
          <>
            <h3 className="dd__sub">Materials</h3>
            <ul className="dd__links">
              {deadline.materials.map((material) => (
                <li key={material.label}>
                  <a href={material.to}>{material.label}</a>
                </li>
              ))}
            </ul>
          </>
        )}

        <div className="dd__actions">
          <a className="btn btn--gold btn--block" href={deadline.to}>
            {completed ? "Review submission" : (deadline.action ?? "Open task")}
          </a>
        </div>
      </div>
    </Modal>
  );
}

/* -------------------------------------------------------- share card */

function achievementDate(log: ActivityLogEntry[], rule: string, value: number): string | undefined {
  const pick = (predicate: (entry: ActivityLogEntry) => boolean, threshold: number) => {
    const matching = log.filter(predicate);
    return matching[Math.min(threshold, matching.length) - 1]?.at;
  };

  if (rule === "lessons") return pick((e) => e.kind === "lesson", value);
  if (rule === "activities") return pick((e) => e.kind === "practice", value);
  if (rule === "assessments") return pick((e) => e.kind === "assessment" && e.xp > 0, value);
  if (rule === "bosses") return pick((e) => e.kind === "boss", value);
  if (rule === "projects") return pick((e) => e.kind === "project", value);
  if (rule === "streak") return pick((e) => e.kind === "lesson", 1);

  let running = 0;
  for (const entry of log) {
    running += entry.xp;
    if (running >= value) return entry.at;
  }
  return undefined;
}

const achievementIcons = {
  flame: Flame,
  star: Star,
  trophy: Trophy,
  target: Target,
  rocket: Zap,
  shield: Check,
  book: BookOpen,
  sparkles: Star,
} as const;

export function ShareAchievementModal({
  achievement,
  onClose,
  learnerName,
  trackName,
  photo,
}: {
  achievement: AchievementProgress | null;
  onClose: () => void;
  learnerName: string;
  trackName: string;
  photo?: string;
}) {
  const { activityLog } = useLearner();
  const [status, setStatus] = useState<string | null>(null);

  if (!achievement) return null;

  const earnedAt = achievementDate(
    activityLog,
    achievement.rule.kind,
    "value" in achievement.rule ? achievement.rule.value : 0,
  );
  const dateLabel = earnedAt
    ? new Date(earnedAt).toLocaleDateString("en-GB", { day: "numeric", month: "long", year: "numeric" })
    : new Date().toLocaleDateString("en-GB", { day: "numeric", month: "long", year: "numeric" });

  const shareUrl = `${window.location.origin}/achievements?badge=${achievement.id}`;
  const shareText = `${achievement.name} — ${achievement.description} Earned on the ${trackName} track at DILP, Cedars Productivity Centre.`;

  const buildCanvas = () => {
    const canvas = document.createElement("canvas");
    canvas.width = 1080;
    canvas.height = 1350;
    const ctx = canvas.getContext("2d");
    if (!ctx) return null;

    const gradient = ctx.createLinearGradient(0, 0, 1080, 1350);
    gradient.addColorStop(0, "#071f43");
    gradient.addColorStop(0.6, "#0846a0");
    gradient.addColorStop(1, "#042a63");
    ctx.fillStyle = gradient;
    ctx.fillRect(0, 0, 1080, 1350);

    ctx.strokeStyle = "rgba(255,201,74,0.22)";
    ctx.lineWidth = 2;
    for (let i = 0; i < 12; i += 1) {
      ctx.beginPath();
      ctx.arc(540, 620, 160 + i * 62, 0, Math.PI * 2);
      ctx.stroke();
    }

    ctx.fillStyle = "#ffc94a";
    ctx.fillRect(80, 96, 92, 10);
    ctx.font = "900 34px Nunito, Segoe UI, sans-serif";
    ctx.fillStyle = "#ffffff";
    ctx.fillText("DILP", 80, 176);
    ctx.font = "700 20px Nunito, Segoe UI, sans-serif";
    ctx.fillStyle = "rgba(255,255,255,0.66)";
    ctx.fillText("Digital Innovation & Leadership Program", 80, 206);

    ctx.textAlign = "center";
    ctx.font = "900 26px Nunito, Segoe UI, sans-serif";
    ctx.fillStyle = "#ffc94a";
    ctx.fillText("ACHIEVEMENT UNLOCKED", 540, 470);

    ctx.font = "900 68px Nunito, Segoe UI, sans-serif";
    ctx.fillStyle = "#ffffff";
    const words = achievement.name.split(" ");
    let line = "";
    let y = 570;
    words.forEach((word) => {
      const test = line ? `${line} ${word}` : word;
      if (ctx.measureText(test).width > 860) {
        ctx.fillText(line, 540, y);
        y += 82;
        line = word;
      } else {
        line = test;
      }
    });
    ctx.fillText(line, 540, y);

    ctx.font = "600 28px Nunito, Segoe UI, sans-serif";
    ctx.fillStyle = "rgba(255,255,255,0.78)";
    ctx.fillText(achievement.description, 540, y + 74);

    ctx.font = "900 40px Nunito, Segoe UI, sans-serif";
    ctx.fillStyle = "#ffffff";
    ctx.fillText(learnerName, 540, 930);
    ctx.font = "700 24px Nunito, Segoe UI, sans-serif";
    ctx.fillStyle = "rgba(255,255,255,0.66)";
    ctx.fillText(trackName, 540, 968);
    ctx.fillText(dateLabel, 540, 1006);

    ctx.strokeStyle = "rgba(255,201,74,0.5)";
    ctx.lineWidth = 3;
    ctx.moveTo(240, 1080);
    ctx.lineTo(840, 1080);
    ctx.stroke();

    ctx.font = "700 22px Nunito, Segoe UI, sans-serif";
    ctx.fillStyle = "rgba(255,255,255,0.6)";
    ctx.fillText(`+${achievement.xp} XP  ·  Cedars Productivity Centre`, 540, 1130);

    return canvas;
  };

  const download = () => {
    const canvas = buildCanvas();
    if (!canvas) return;
    canvas.toBlob((blob) => {
      if (!blob) return;
      const url = URL.createObjectURL(blob);
      const link = document.createElement("a");
      link.href = url;
      link.download = `dilp-${achievement.id}.png`;
      link.click();
      URL.revokeObjectURL(url);
      setStatus("Card downloaded.");
    }, "image/png");
  };

  const copyLink = async () => {
    try {
      await navigator.clipboard.writeText(shareUrl);
      setStatus("Link copied. Paste it wherever you like.");
    } catch {
      setStatus("Copy failed — select the link manually.");
    }
  };

  const Icon = achievementIcons[achievement.icon];

  return (
    <Modal open onClose={onClose} eyebrow="Share an achievement" title={achievement.name}>
      <div className="dd">
        <div className="sharecard" aria-hidden="true">
          <span className="sharecard__brand">DILP · Learn. Build. Lead.</span>
          <span className="sharecard__icon">
            <Icon size={26} />
          </span>
          <strong>{achievement.name}</strong>
          <p>{achievement.description}</p>
          <span className="sharecard__who">
            <AnimatedAvatar
              variant={avatarVariantFor("female")}
              size="sm"
              photo={photo}
              name={learnerName}
            />
            <span>
              <strong>{learnerName}</strong>
              <em>{trackName}</em>
            </span>
          </span>
          <span className="sharecard__meta">
            {dateLabel} · +{achievement.xp} XP
          </span>
        </div>

        <div className="dd__actions dd__actions--row">
          <Button variant="primary" icon={<Download size={15} />} onClick={download}>
            Download image
          </Button>
          <Button variant="secondary" icon={<Link2 size={15} />} onClick={copyLink}>
            Copy link
          </Button>
          <Button
            variant="soft"
            icon={<Share2 size={15} />}
            onClick={() =>
              window.open(
                `https://www.linkedin.com/sharing/share-offsite/?url=${encodeURIComponent(shareUrl)}`,
                "_blank",
                "noopener,noreferrer",
              )
            }
          >
            Share to LinkedIn
          </Button>
        </div>

        <label className="dd__post">
          <span>Suggested post</span>
          <textarea readOnly value={shareText} rows={3} />
        </label>

        {status && (
          <p className="dd__status" role="status">
            <Check size={14} /> {status}
          </p>
        )}
        <p className="dd__hint">
          LinkedIn opens its own composer — you review and publish it yourself. DILP never posts
          on your behalf.
        </p>
      </div>
    </Modal>
  );
}
